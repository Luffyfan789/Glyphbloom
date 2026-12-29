import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial } from 'three';
import { randomStream } from './specimen.js';
import { rgb } from './silk.js';

// Warm glints follow a loosely wound spiral, with larger defocused flecks
// near the camera. The same field accelerates during the vacuum sequence.
export function makeDust({ seed, palette }, pixels, time, cinema = false) {
  const uniforms = {
    pixels, time, dim: { value: cinema ? .35 : 1 }, suction: { value: 0 },
    ember: { value: rgb(palette.heart) }, haze: { value: rgb(palette.light) },
  };
  const random = randomStream(seed ^ 0xb33);
  const geometry = new BufferGeometry(), orbits = [], motes = [];
  for (let i = 0; i < (cinema ? 185 : 1650); i++) {
    const a = random() * Math.PI * 2;
    const arc = (i % 3) * 2.0944;
    const clustered = !cinema && i < 980;
    const azimuth = clustered ? arc + a * .44 : a;
    const r = clustered ? .54 + a * .117 + (random() - .5) * .35 : .12 + random() * 1.49;
    orbits.push(r, azimuth, (random() - .6) * 1.14);
    motes.push(random(), random(), random());
  }
  geometry.setAttribute('position', new Float32BufferAttribute(orbits, 3));
  geometry.setAttribute('mote', new Float32BufferAttribute(motes, 3));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 mote;
      uniform float pixels, time, suction, dim;
      uniform vec3 ember, haze;
      varying vec3 tint;
      varying float alpha, blur;
      void main() {
        float a = position.y + time*(.031 + mote.y*.019) - suction*(4.+mote.x*3.);
        float r = position.x * (1.-.94*suction);
        vec3 p = vec3(cos(a)*r, sin(a)*r*.92 + cos(a)*.15*r, position.z);
        p.y = mix(p.y, p.y*.61-.16,suction);
        p.z += .18*sin(time*.28 + mote.x*8.);
        float blink = .65 + .35*sin(mote.z*43. + time*(.45 + mote.y));
        float fade = 1.0-smoothstep(.98,1.31,length(p.xy)+p.z*.15);
        blur = smoothstep(.965,1.,mote.x);
        tint = mix(haze,ember,smoothstep(.15,.52,mote.y));
        alpha = dim * blink * fade * (.17 + .78 * mote.z) * (1.-blur*.71) * (1.-smoothstep(.76,1.,suction));
        gl_PointSize = max(1.25,pixels*(1.4 + 5.5*pow(mote.z,6.) + blur*17.));
        gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 tint;
      varying float alpha, blur;
      void main() {
        float r = length(gl_PointCoord*2.-1.);
        float falloff = .74*exp(-12.*r*r) + .26*exp(-3.8*r*r);
        gl_FragColor = vec4(tint, alpha*mix(falloff, exp(-5.*r*r), blur));
      }
    `,
  });
  const field = new Points(geometry, material);
  field.frustumCulled = false;
  return { field, suction: uniforms.suction };
}
