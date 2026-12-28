import { Color, DoubleSide, Group, Mesh, ShaderMaterial } from 'three';
import { heartGeometry, petalGeometry } from './botany.js';
import { duration, volleyFor } from './volley.js';

// These shaders paint in the same sRGB space as the palette and print.
export const rgb = hex => new Color(hex).convertLinearToSRGB();

// The surface and the arriving points use this same deformation. A point
// lands on the moving petal even while its tip is still folded inward.
export const unfold = /* glsl */ `
  vec3 unfold(vec3 p, float age) {
    float curl = 1.0 - smoothstep(-.1, .42, age);
    float reach = length(p.xy);
    float angle = curl * reach * .22;
    p.xy = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * p.xy;
    p.z += curl * reach * reach * .21;
    p.xy *= 1.0 - .13 * curl;
    return p;
  }
`;

const silkVertex = /* glsl */ `
  uniform float elapsed;
  attribute vec2 delivery;
  attribute vec3 traits;
  varying float age;
  varying vec2 blade;
  varying vec3 features, N, viewPos;
  ${unfold}
  void main() {
    age = elapsed - delivery.y;
    vec3 p = unfold(position, age);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    viewPos = view.xyz;
    blade = uv;
    features = traits;
    N = normalMatrix * normal;
    gl_Position = projectionMatrix * view;
  }
`;

const silkFragment = /* glsl */ `
  uniform vec3 shadow, base, light, tip, heart;
  uniform float markings;
  varying float age;
  varying vec2 blade;
  varying vec3 features, N, viewPos;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise(vec2 p) {
    vec2 cell = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(mix(hash(cell), hash(cell + vec2(1,0)), f.x),
               mix(hash(cell + vec2(0,1)), hash(cell + 1.0), f.x), f.y);
  }
  void main() {
    float t = blade.x, v = blade.y, side = abs(v);
    float layer = features.x, salt = features.y, occlusion = features.z;
    // A fragment is born only when its incoming grain reaches this surface.
    if (age < 0.) discard;
    vec3 n = normalize(N);
    vec3 eye = normalize(-viewPos);
    if (!gl_FrontFacing) n *= -1.0;
    vec3 key = normalize(vec3(-.46, .67, .58));
    vec3 fill = normalize(vec3(.73, -.12, .49));

    // Fibre-scale variation follows the petal from base to tip. The main
    // vein branches with a small wave instead of running as straight stripes.
    float fibre = v + .032*sin(7.0*t + 5.0*v + salt*8.0) * sin(t*3.14159)
                    + .025*sin(3.0*v + t*4.0);
    float fold = .5 + .5*cos(fibre*26.0 + salt*14.0);
    float veins = pow(.5 + .5*sin(fibre*63.0 + 2.6*sin(fibre*13.0 + t*6.0)), 12.0);
    vec2 grainUV = vec2(fibre*132.0, t*8.0 + salt*61.0);
    float grain = noise(grainUV) - .5;
    float wisps = noise(grainUV * vec2(.18, .57)) - .5;
    float textureFade = 1.0 - smoothstep(.012, .085, fwidth(v));
    float thread = textureFade * (.15*grain + .19*wisps + .11*veins);
    float pigment = t + thread*.28 + fold*.02 + .068*(salt-.5);
    vec3 albedo = mix(shadow, base, smoothstep(.01, .57, pigment));
    albedo = mix(albedo, light, .93*smoothstep(.45, 1.02, pigment + .14*side + layer*.06));
    albedo = mix(albedo, tip, .92*smoothstep(.85, 1.11, pigment + .13*side));

    if (markings == 1.) {
      // Dark flecks on the orange throat of a lily.
      vec2 spotUV = vec2(v * 8., t * 18.) + salt * 11.;
      vec2 spot = fract(spotUV) - .5;
      float freckle = smoothstep(.53,.87,hash(floor(spotUV))) *
        (1. - smoothstep(.10,.24,length(spot * vec2(1.,.64))));
      albedo = mix(albedo, shadow, freckle * (1.-smoothstep(.25,.64,t)) * .91);
    } else if (markings == 2.) {
      // Ink pools at the base of a poppy and bleeds into the fine veins.
      albedo = mix(shadow * .64, albedo, smoothstep(.17,.34,t + .075*side + thread*.34));
    } else if (markings == 3.) {
      albedo = mix(albedo, tip, .39 * smoothstep(.54,1.,t) * side);
    }

    float facing = max(0.0, dot(eye,n));
    float rim = pow(1.0 - facing, 3.0);
    float diffuse = max(0.0, dot(key,n));
    float secondary = max(0.0, dot(fill,n));
    float sheen = pow(max(0.0,dot(n,normalize(key + eye))), 18.0);
    float scatter = pow(max(0.0, dot(eye, reflect(-fill,n))), 9.0);
    float glow = exp(-t*7.4) * (1.0 - side * .66);
    vec3 color = albedo * (.37 + .56*diffuse + .14*secondary + thread + .05*fold);
    color += tip * (.08*sheen + .20*rim + .08*scatter);
    color += light * (.068*pow(1.0-side, 26.0) + .08*veins*textureFade);
    color *= mix(.32, 1.0, occlusion) * (.86 + .16*layer);
    color *= .76 + .24*smoothstep(.25, .82,t);
    color += heart * glow * (markings == 2. ? .02 : 1.03);
    // The rolled lip catches light, with a very fine pollen dusting inside.
    float edge = 1.0 - smoothstep(.0, max(fwidth(v)*1.35, .016), 1.0 - side);
    color = mix(color, tip, edge * (.49 + .39*diffuse));
    vec2 cell = vec2(v * 31.0, t * 53.0 + salt*13.0);
    float dotMask = smoothstep(.90, .997, hash(floor(cell)));
    float dotShape = 1.0 - smoothstep(.035, .24, length(fract(cell) - .5));
    if (markings == 0.) color += heart * dotShape * dotMask * (1.0-smoothstep(.26, .79, t)) * .88;
    color += (hash(gl_FragCoord.xy)-.5) * .024;
    color += (1.0-smoothstep(.0,.19,age)) * (.46 * tip + .35 * heart);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const heartVertex = /* glsl */ `
  uniform float elapsed;
  attribute vec2 delivery;
  attribute float pigment;
  varying float age;
  varying float value;
  varying vec3 N;
  void main() {
    N = normalMatrix * normal;
    value = pigment;
    age = elapsed - delivery.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const heartFragment = /* glsl */ `
  uniform vec3 heart, shadow;
  varying float age, value;
  varying vec3 N;
  void main() {
    if (age < 0.) discard;
    vec3 n = normalize(N);
    float key = max(0.0, dot(n, vec3(-.57,.58,.58)));
    vec3 color = mix(shadow, heart, smoothstep(.12, .83, value));
    color = mix(color, vec3(1.,.98,.82), smoothstep(.78,1.0,value)*.86);
    color *= (.74 + key*.39);
    color += vec3(1.,.76,.42)*pow(key, 8.)*.41;
    if (value < 0.) color = mix(shadow * .49, heart, -value) * (.54 + .55 * key) + .075 * pow(key, 8.);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function makeFlower(specimen) {
  const plan = volleyFor(specimen);
  const markings = { lily: 1, poppy: 2, lotus: 3 }[specimen.variety] || 0;
  const uniforms = { elapsed: { value: duration }, markings: { value: markings } };
  for (const [name, hex] of Object.entries(specimen.palette)) {
    uniforms[name] = { value: rgb(hex) };
  }
  const surface = petalGeometry(specimen, plan);
  const core = heartGeometry(specimen, plan);
  const group = new Group();
  function add(geometry, vertexShader, fragmentShader) {
    group.add(new Mesh(geometry, new ShaderMaterial({
      uniforms, vertexShader, fragmentShader, side: DoubleSide,
    })));
  }
  add(surface, silkVertex, silkFragment);
  add(core, heartVertex, heartFragment);
  return { group, surface, core, plan, elapsed: uniforms.elapsed };
}
