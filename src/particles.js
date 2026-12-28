import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, LineSegments,
  Mesh, PlaneGeometry, Points, ShaderMaterial,
} from 'three';
import { letters, randomStream } from './specimen.js';
import { rgb, unfold } from './silk.js';
import { firstHit, flight, lastHit } from './volley.js';

// Sample actual shaped glyphs, including kerning, accents, ligatures, joined
// scripts and color emoji. The name never leaves this in-memory canvas.
function letterMask(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 600;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const chars = letters(name);
  const split = Math.ceil(chars.length / 2);
  const lines = chars.length <= 16 ? [name] :
    [chars.slice(0, split).join(''), chars.slice(split).join('')];
  ctx.font = '400 210px "Instrument Serif", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  canvas.dir = 'auto';
  canvas.textContent = name;
  if (CSS.supports('selector(:dir(rtl))')) ctx.direction = canvas.matches(':dir(rtl)') ? 'rtl' : 'ltr';
  const width = Math.max(...lines.map(line => ctx.measureText(line).width));
  const scale = Math.min(1, 1480 / Math.max(1, width));
  ctx.translate(800, 300);
  ctx.scale(scale, scale);
  lines.forEach((line, i) => ctx.fillText(line, 0, 63 + (i - (lines.length - 1) / 2) * 240));
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const dots = [];
  let left = 1600, right = 0, top = 600, bottom = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 96) continue;
    const index = i / 4, x = index % 1600, y = Math.floor(index / 1600);
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
    dots.push(index);
  }
  const unit = Math.min(1.87 / Math.max(1, right - left), .5 / Math.max(1, bottom - top));
  const sample = random => {
    if (!dots.length) return [random() - .5, (random() - .5) * .4];
    const i = dots[Math.floor(random() * dots.length)];
    return [(i % 1600 + random() - .5 - (left + right) / 2) * unit,
      ((top + bottom) / 2 - Math.floor(i / 1600) + random() - .5) * unit];
  };
  // Some fallback fonts have no ink for a valid code point. Do not
  // generate an inverted label rectangle if the sampled mask is empty.
  if (!dots.length) left = right = top = bottom = 0;
  const x0 = (left + right) / 2, y0 = (top + bottom) / 2;
  return { sample, canvas, x0, y0, unit, left, right, top, bottom };
}

// The word, particles and their short exposure trails all fly along the same
// trajectory. Each burst stays legible before the throat pulls it apart.
const streamVertex = /* glsl */ `
  uniform float elapsed, pixels, firstHit, flight, spacing;
  uniform vec3 light, tip, heart;
  attribute vec2 letter;
  attribute vec3 timing;
  attribute vec3 dice;
  varying vec3 tint;
  varying float alpha;
  #ifdef INK
    varying vec2 inkUV;
  #endif
  #ifdef TRAIL
    attribute float lag;
  #endif
  ${unfold}
  mat2 rotate2d(float a) {
    return mat2(cos(a), sin(a), -sin(a), cos(a));
  }
  void main() {
    float now = elapsed;
    #ifdef TRAIL
      now -= lag;
    #endif
    // Both ends of a streak must enter and leave together. Its young tail
    // waits at the launch point instead of connecting to the clip sentinel.
    float t = max(0., (now - timing.x + flight) / flight);
    float age = now - timing.y;
    gl_Position = vec4(2.,2.,2.,1.);
    gl_PointSize = 1.;
    tint = tip;
    alpha = 0.;
    #ifdef INK
      inkUV = uv;
      if (t > .65) return;
    #endif
    if (elapsed <= timing.x - flight || elapsed > timing.y + .24) return;

    float shot = floor((timing.x - firstHit) / spacing + .5);
    vec2 edge = 4.4 / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
    float side = mod(shot,2.) < .5 ? -1. : 1.;
    float lane = -.81 * side * sin((floor(shot*.5)+.5)*2.0943951);
    bool wide = edge.x >= edge.y;
    float zoom = wide ? .335 : .395;
    if (shot < .5) zoom *= 1.15;
    float feed = min(1., t);
    float launch = smoothstep(.0, .18, feed);
    float approach = .26 * feed + .74 * feed * feed;
    vec2 origin = wide
      ? vec2(side * (edge.x + mix(.37,-.47,launch)), lane * (edge.y - .18))
      : vec2(lane * (edge.x - .43), side * (edge.y + mix(.19,-.31,launch)));
    vec2 head = origin * (1. - approach);
    float tilt = (wide ? -side * lane : side * lane) * .18;
    vec2 glyph = rotate2d(tilt) * letter * zoom * (1. - .30*feed);
    vec3 p = vec3(head + glyph, 0.);
    #ifdef INK
      alpha = .90 * smoothstep(0.,.14,t) * (1. - smoothstep(.46,.625,t));
      tint = mix(tip, heart, .22);
    #else
      // Accelerate into a logarithmic spiral, crossing the center at the
      // scheduled hit. Outgoing grains follow bent paths to their own vertices.
      float pull = smoothstep(.46 + dice.y*.11, 1., feed);
      float azimuth = atan(origin.y,origin.x) - pull*(2.2+6.3*pull+dice.x*1.7);
      float r = (length(head) + (dice.z-.5)*.26) * (1. - pull);
      vec2 loop = vec2(cos(azimuth), sin(azimuth)) * max(0.,r);
      vec3 orbit = vec3(loop.x, .63*loop.y + .19*loop.x, .32*loop.y + .22*r);
      p = mix(p, orbit, smoothstep(.0,.66,pull));
      float release = clamp((now - timing.x) / (timing.y - timing.x), 0., 1.);
      if (t >= 1.) {
        vec3 local = timing.z > .5 ? position : unfold(position, age);
        vec3 target = (modelMatrix * vec4(local, 1.)).xyz;
        float curve = sin(release * 3.14159265);
        vec2 across = vec2(-target.y, target.x);
        p = target * release;
        p.xy += (across*(.27+.36*dice.x) + (dice.yz-.5)*.095) * curve;
        p.z += (.06 + dice.z*.17) * curve;
      }
      float glow = sin(release*3.14159265);
      tint = mix(mix(light,tip,dice.z),heart,dice.x);
      tint = mix(tint,tip,.47*(1.-pull));
      alpha = smoothstep(0.,.13,t) * (1. - smoothstep(.0,.21,age));
      // Let a grain go dark for the instant it passes behind the black core.
      alpha *= smoothstep(.006,.095, length(p.xy)) * (.51+.48*dice.y);
      alpha *= mix(.28, .83, smoothstep(.40, .74, feed));
      if (timing.z > .5 && t >= 1.) alpha *= .36;
      #ifdef TRAIL
        alpha *= (1. - smoothstep(0.,.080,lag)) * (.28 + .48*glow);
        alpha *= 1. - smoothstep(-.02,.08,age);
      #else
        float size = 1.55 + dice.z * 1.88 + glow*1.90;
        gl_PointSize = max(1.35, size * pixels * 4.4 / (4.4 - p.z));
      #endif
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
  }
`;

const streamFragment = /* glsl */ `
  varying vec3 tint;
  varying float alpha;
  #ifdef INK
    uniform sampler2D ink;
    varying vec2 inkUV;
  #endif
  void main() {
    float strength = alpha;
    #ifdef INK
      strength *= texture2D(ink,inkUV).a;
    #elif !defined(TRAIL)
      float r = length(2.*gl_PointCoord-1.);
      strength *= 1.-smoothstep(.08,1.,r);
    #endif
    gl_FragColor = vec4(tint,strength);
  }
`;

const diskFragment = /* glsl */ `
  varying vec2 coord;
  uniform vec3 light, base, heart, tip;
  uniform float elapsed, firstHit, lastHit, spacing;
  float hash(vec2 p) {
    vec3 h = fract(p.xyx * vec3(.1031,.1030,.0973));
    h += dot(h, h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float noise(vec2 p) {
    vec2 cell = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
               mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);
  }
  void main() {
    float swell = smoothstep(.015,.295,elapsed) * (1.-smoothstep(lastHit,lastHit+.34,elapsed));
    float radius = mix(.91,.26,smoothstep(firstHit-.18,lastHit-.25,elapsed));
    vec2 p = coord;
    p.y = (p.y - p.x*.19 - p.x*p.x*.055) / .64;
    float d = length(p) / max(.002, radius*swell);
    if (d > 1.27) discard;
    float a = atan(p.y,p.x+.000001);
    float theta = a + elapsed * 2.7 - 2.85 * log(d+.05);
    // Polar turbulence traces a logarithmic spiral. Cartesian noise in this
    // warped space is seamless where the angle wraps from pi back to -pi.
    vec2 flow = vec2(cos(theta), sin(theta)) * (d*1.4+.27);
    float mist = noise(flow*3.) + .52*noise(flow*7.) + .28*noise(flow*17.);
    float arm = .5 + .5*sin(3.*theta + mist*2.3);
    float curl = theta + .083*mist + .059*arm;
    float threads = pow(.5 + .5*cos(curl*23. + d*22.), 9.);
    float filaments = noise(flow*43.) * (.27+.73*threads);
    float gas = (.21 + .82*arm*arm) * (mist*.52 + filaments*.64);
    float rim = exp(-abs(d-.165)*48.);
    float hole = smoothstep(.125,.167,d);
    float cycles = clamp((elapsed-firstHit)/spacing,0.,floor((lastHit-firstHit)/spacing + .5));
    float stamp = firstHit + floor(cycles+.5)*spacing;
    float pulse = exp(-abs(elapsed-stamp)*24.) * rim;
    vec3 color = mix(base*.70,light,gas) + tip * filaments * .32;
    color += heart * (1.06*rim+.65*exp(-d*3.8)) * (.63+.37*mist);
    color = mix(vec3(0.),color,hole);
    color += heart * pulse * .19;
    float alpha = mix(1., .035+gas+rim, hole);
    alpha *= 1.-smoothstep(.22,1.22,d);
    gl_FragColor = vec4(color, clamp(alpha,0.,1.)*swell);
  }
`;

// One point per mesh vertex, including the filaments and pollen. Copy both
// the destination and the two timestamps directly from the flower geometry.
export function makeGrains(bloom, sample, rand) {
  const count = bloom.surface.attributes.position.count + bloom.core.attributes.position.count;
  const cloud = new BufferGeometry();
  for (const [name, size] of Object.entries({ position: 3, letter: 2, timing: 3, dice: 3 })) {
    cloud.setAttribute(name, new Float32BufferAttribute(new Float32Array(count * size), size));
  }
  const dest = cloud.attributes;
  let index = 0;
  for (const geometry of [bloom.surface, bloom.core]) {
    const { position, delivery } = geometry.attributes;
    for (let i = 0; i < position.count; i++, index++) {
      dest.position.copyAt(index, position, i);
      dest.timing.setXYZ(index, delivery.getX(i), delivery.getY(i), geometry === bloom.core ? 1 : 0);
      dest.letter.setXY(index, ...sample(rand));
      dest.dice.setXYZ(index, rand(), rand(), rand());
    }
  }
  return cloud;
}

function makeTrails(cloud, rand, compact) {
  const step = compact ? 16 : 11;
  const count = 2 * Math.ceil(cloud.attributes.position.count / step);
  const tails = new BufferGeometry();
  for (const [name, source] of Object.entries(cloud.attributes)) {
    const attr = new Float32BufferAttribute(new Float32Array(count * source.itemSize), source.itemSize);
    for (let i = 0; i < count; i++) attr.copyAt(i, source, Math.floor(i / 2) * step);
    tails.setAttribute(name, attr);
  }
  const lag = new Float32Array(count);
  for (let i = 1; i < count; i += 2) lag[i] = .045 + rand()*.034;
  tails.setAttribute('lag', new Float32BufferAttribute(lag, 1));
  return tails;
}

function makeWords(mask, plan) {
  const geometry = new BufferGeometry();
  const letter = [], timing = [], uv = [];
  const { canvas, unit, x0, y0, left, right, top, bottom } = mask;
  const corners = [[left-3,bottom+3], [right+3,bottom+3], [right+3,top-3], [left-3,top-3]];
  for (let i = 0; i < plan.shots; i++) {
    for (const corner of [0,1,2,0,2,3]) {
      const [x, y] = corners[corner];
      letter.push((x - x0)*unit, (y0 - y)*unit);
      timing.push(plan.hit(i), plan.hit(i), 0);
      uv.push(x / canvas.width, 1 - y / canvas.height);
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(timing.length), 3));
  geometry.setAttribute('timing', new Float32BufferAttribute(timing, 3));
  geometry.setAttribute('letter', new Float32BufferAttribute(letter, 2));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return geometry;
}

export function makeStreams(specimen, bloom, pixels, compact) {
  const group = new Group();
  const rand = randomStream(specimen.seed ^ 0x71aa);
  const mask = letterMask(specimen.name);
  const ink = new CanvasTexture(mask.canvas);
  const uniforms = {
    elapsed: bloom.elapsed, pixels, ink: { value: ink }, spacing: { value: bloom.plan.spacing },
    firstHit: { value: firstHit }, lastHit: { value: lastHit }, flight: { value: flight },
  };
  for (const [name, hex] of Object.entries(specimen.palette)) uniforms[name] = { value: rgb(hex) };
  const cloud = makeGrains(bloom, mask.sample, rand);
  const motion = {
    uniforms, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
    vertexShader: streamVertex, fragmentShader: streamFragment,
  };
  const points = new Points(cloud, new ShaderMaterial(motion));
  const streaks = new LineSegments(makeTrails(cloud,rand,compact),
    new ShaderMaterial({ ...motion, defines: { TRAIL: 1 } }));
  const words = new Mesh(makeWords(mask,bloom.plan), new ShaderMaterial({ ...motion, defines: { INK: 1 } }));
  const vortex = new Mesh(new PlaneGeometry(3.2,3.2), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 coord; void main(){coord=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: diskFragment,
  }));
  // The incoming words are in world space. Only their destinations rotate.
  // The luminous rim sits in front and masks the moment of impact.
  for (const [i, object] of [streaks, words, points, vortex].entries()) {
    object.frustumCulled = false;
    object.renderOrder = i + 1;
    group.add(object);
  }
  return { group, ink };
}
