import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, Group, LineSegments,
  Mesh, PlaneGeometry, Points, ShaderMaterial,
} from 'three';
import { letters, randomStream } from './specimen.js';
import { rgb, unfold } from './silk.js';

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
  return random => {
    if (!dots.length) return [random() - .5, (random() - .5) * .4];
    const i = dots[Math.floor(random() * dots.length)];
    return [(i % 1600 + random() - .5 - (left + right) / 2) * unit,
      ((top + bottom) / 2 - Math.floor(i / 1600) + random() - .5) * unit];
  };
}

const streamVertex = /* glsl */ `
  uniform float elapsed, growth, pixels;
  uniform vec3 light, tip, heart;
  attribute vec2 letter, landing;
  attribute vec3 dice;
  varying vec3 tint;
  varying float alpha;
  #ifdef TRAIL
    attribute float lag;
  #endif
  ${unfold}
  void main() {
    float clock = elapsed;
    #ifdef TRAIL
      clock -= lag;
    #endif
    float capture = .93 + abs(letter.x)*.52 + .46*dice.x;
    float pull = smoothstep(capture, capture + 1.05, clock);
    float emerge = smoothstep(2.40 + .21*dice.y, 3.15 + .55*dice.z, clock);

    // A changing radius and angular velocity bend ink into the funnel. The
    // outer lip is nearest the eye and its narrow throat recedes into depth.
    vec3 source = vec3(letter + vec2(0., .14), .16);
    vec2 delta = source.xy + vec2(.001, .29);
    float angle = atan(delta.y,delta.x) - pull*(3.0 + 11.8*pull + dice.y*2.9) - 5.0*emerge;
    float r = (length(delta)*.67 + .32 + dice.z*.22) * (1.0 - pull) + .028;
    float lift = sin(angle) * r;
    vec3 orbit = vec3(cos(angle)*r, .53*lift + .14*cos(angle)*r, .66*lift + r*.71 - .62);
    orbit.y += -.16 + .14*r*r + (dice.y-.5)*r*.15;
    vec3 p = mix(source, orbit, smoothstep(.0,.43,pull));
    vec3 landingPoint = unfold(position, landing.x, landing.y, growth);
    vec3 destination = (modelMatrix * vec4(landingPoint,1.)).xyz;
    float burst = sin(emerge*3.14159);
    float theta = atan(position.y+.0001, position.x+.0001) + (1.-emerge)*4.3;
    vec3 arc = vec3(cos(theta), sin(theta), dice.x-.18);
    arc *= (.08 + dice.y*.44) * burst;
    p = mix(p,destination,emerge) + arc;
    vec4 eye = viewMatrix * vec4(p,1.);
    gl_Position = projectionMatrix * eye;
    float size = (2.65 + dice.z*2.4) * mix(1., .74, pull) + 1.34*burst;
    gl_PointSize = max(1.4, size * pixels * 4.4 / -eye.z);
    tint = mix(mix(light,tip,dice.z),heart,dice.x*dice.x);
    alpha = smoothstep(.32,.58,clock) * (1.0 - smoothstep(3.92,4.38 + .62*dice.x,clock));
    alpha *= 1.0 - smoothstep(.78,.99,pull) * (1.0 - smoothstep(.0,.30,emerge));
    alpha *= 1.0 - .57*smoothstep(.02,.46,pull)*(1.0-emerge);
    #ifdef TRAIL
      alpha *= (1.0 - lag*18.) * (.23 + .52*dice.z) * (sin(pull*3.14159)+burst);
    #else
      alpha *= .58 + .37*dice.y;
    #endif
  }
`;

const streamFragment = /* glsl */ `
  varying vec3 tint;
  varying float alpha;
  void main() {
    float strength = alpha;
    #ifndef TRAIL
      float r = length(2.*gl_PointCoord-1.);
      strength *= 1.-smoothstep(.08,1.,r);
    #endif
    gl_FragColor = vec4(tint,strength);
  }
`;

const diskFragment = /* glsl */ `
  varying vec2 coord;
  uniform vec3 light, base, heart, tip;
  uniform float elapsed;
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
    float swell = smoothstep(.48,1.46,elapsed) * (1.-smoothstep(2.52,3.32,elapsed));
    vec2 p = coord;
    p.y = (p.y + .16 - p.x*.14 - p.x*p.x*.075) / .61;
    float d = length(p) / max(.015,swell);
    if (d > 1.27) discard;
    float a = atan(p.y,p.x);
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
    float pulse = exp(-abs(elapsed-2.64)*8.5) * exp(-d*3.);
    vec3 color = mix(base*.70,light,gas) + tip * filaments * .32;
    color += heart * (1.06*rim+.65*exp(-d*3.8)) * (.63+.37*mist);
    color = mix(vec3(.02,.005,.035),color,hole);
    color += (heart+tip) * pulse*1.3;
    float alpha = mix(1., .04+gas+rim, hole) + pulse*.62;
    alpha *= 1.-smoothstep(.22,1.22,d);
    gl_FragColor = vec4(color, clamp(alpha,0.,1.)*swell);
  }
`;

export function makeStreams(specimen, surface, growth, pixels, compact) {
  const group = new Group();
  const rand = randomStream(specimen.seed ^ 0x71aa);
  const sample = letterMask(specimen.name);
  const uniforms = { elapsed: { value: 0 }, growth, pixels };
  for (const [name, hex] of Object.entries(specimen.palette)) uniforms[name] = { value: rgb(hex) };
  const count = compact ? 3000 : 7600;
  const { position, uv, traits } = surface.attributes;
  const fields = { position: 3, letter: 2, landing: 2, dice: 3 };
  const cloud = new BufferGeometry(), tails = new BufferGeometry();
  for (const [key, size] of Object.entries(fields)) {
    cloud.setAttribute(key, new Float32BufferAttribute(new Float32Array(count * size), size));
    tails.setAttribute(key, new Float32BufferAttribute(new Float32Array(count / 2 * size), size));
  }
  const lag = new Float32Array(count / 2);
  for (let i = 0; i < count; i++) {
    const slot = Math.floor(rand() * position.count);
    cloud.attributes.position.copyAt(i, position, slot);
    cloud.attributes.landing.setXY(i, traits.getX(slot), uv.getX(slot));
    cloud.attributes.letter.setXY(i, ...sample(rand));
    cloud.attributes.dice.setXYZ(i, rand(), rand(), rand());
    if (i % 4 !== 0) continue;
    for (const field in fields) {
      const attr = tails.attributes[field];
      attr.copyAt(i / 2, cloud.attributes[field], i);
      attr.copyAt(i / 2 + 1, cloud.attributes[field], i);
    }
    lag[i / 2 + 1] = .034 + rand() * .019;
  }
  tails.setAttribute('lag', new Float32BufferAttribute(lag, 1));
  const motion = {
    uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: streamVertex, fragmentShader: streamFragment,
  };
  const points = new Points(cloud, new ShaderMaterial(motion));
  const streaks = new LineSegments(tails, new ShaderMaterial({ ...motion, defines: { TRAIL: 1 } }));
  const vortex = new Mesh(new PlaneGeometry(3.4, 3.4), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 coord; void main(){coord=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(position.xy,-.4,1.);}',
    fragmentShader: diskFragment,
  }));
  vortex.renderOrder = 1;
  streaks.renderOrder = 2;
  points.renderOrder = 3;
  group.add(points, streaks, vortex);
  return { group, elapsed: uniforms.elapsed };
}
