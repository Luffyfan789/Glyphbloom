import { curve, fabric, mix, smooth, surface, unit } from './forms.js';
import { waist } from './paper.js';

const { cos,sin,PI,abs } = Math;

export function loop(t, side, q) {
  // The loop first lifts, is pulled wide under tension and then relaxes.
  const tension = 4*q*(1-q);
  const reach = .38 + .28*q + .16*tension - .048*side;
  const rise = .31 + .13*(1-q) - .092*tension + .061*side;
  const nose = [reach, rise*.59, .287-.13*tension];
  const start = [.02,.018,.357];
  const p = t < .5
    ? curve(start,[.38*reach,rise*.93,.56],[reach*1.07,rise*1.53,.33],nose,2*t)
    : curve(nose,[reach*.97,-.035,.21],[.216,-.127,.29],[.029,-.01,.385],2*t-1);
  return [p[0]*side,p[1]+waist,p[2]];
}

export function bow(side) {
  const batch = fabric(true);
  batch.grid(48, 9, surface.silk, side > 0 ? '#efa478' : '#ffc191', (t,v,q) => {
    const [x,y,z] = loop(t,side,q), b = v*2-1;
    const prev = loop(Math.max(0,t-.003),side,q), next = loop(Math.min(1,t+.003),side,q);
    const [dx,dy] = unit([next[0]-prev[0],next[1]-prev[1],0]);
    const twist = PI * (.29*sin(2*PI*t) + .7*smooth(.28,.73,t));
    const width = .046 + .066*sin(t*PI)**.65;
    const r = width*b*cos(twist);
    const crimp = .026*cos(b*3.4) + .007*sin(7*b+t*8);
    return [x-dy*r,y+dx*r,z+width*b*sin(twist)+crimp,.67+.34*sin(t*PI)];
  });
  return batch.finish();
}

export function tail(side) {
  const batch = fabric(true);
  batch.grid(40, 10, surface.silk, side > 0 ? '#f3ab79' : '#e49a6e', (u,v,q) => {
    const b = v*2 - 1, loose = 1 - q;
    const reach = 1.05 + .13*side;
    const free = smooth(.34,1,u), notch = .108 * (1-abs(b)) * u ** 9;
    const w = (.064 + .059*sin(u*2.07))*b;
    const x = .04 + .37*sin(u*1.62) + .12*sin(u*6.23-.2) + .18*u +
      .51*loose*free + .12*free*sin(q*PI);
    const y = waist - reach*u + notch + .36*loose*free + w*.28;
    const twist = .12 + .58*sin(7*u + 1.26*side) + loose*.78;
    const z = .323 + .105*u + .078*sin(7*u+side) + .084*loose*free - .152*loose*sin(u*PI);
    return [side*(x+w*cos(twist)),y,z+w*sin(twist)+.015*cos(b*4),mix(.67,1,smooth(0,.37,u))];
  });
  return batch.finish();
}
