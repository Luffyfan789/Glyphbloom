import { returnAt } from '../volley.js';
import { blend, clamp, mix, smooth } from './forms.js';
import { house } from './collection.js';
import { loop } from './ribbon.js';
import { paperPoint, waist } from './paper.js';

export const studioLength = 12.78;
export const filmLength = returnAt + studioLength;

// Time, then local position and YXZ Euler pose. The two hands are tracked
// at the point of contact between the thumb and index finger, not the wrist.
function marks(t, keys) {
  for (let i = 1; i < keys.length; i++) {
    const before = keys[i-1], after = keys[i];
    if (t <= after[0]) return blend(before.slice(1),after.slice(1),smooth(before[0],after[0],t));
  }
  return keys.at(-1).slice(1);
}
const left = [
  [0,-4,-2,-.32,-.34, .28, .23,0],
  [ .65,-2.48,-1.7,-.26,-.32, .19, .24,.08],
  [1.7,.017,-.61,.022,-.12, .30, .23,.16],
  [1.99,.062,-.57,.035,-.08, .28, .18,1],
  [3.31,.052,-.58,.041,-.08, .27, .14,1],
  [4.26,.021,-.66, .08,-.08, .29, .17,.87],
  [4.81,-.34,-.75, .24,-.14, .27, .21,.17],
  [5.59,-.86, .013, .23,-.24,.25,.38,.11],
  [6.62,-.16,-.43,.434,-.24,.34,-.06,.85],
  [7.33,-.21,-.66,.31,-.23,.13,-.12,.34],
  [7.88,-.43,-.92,.34,-.14,.16,-.05,.03],
  [8.58,-.045,waist,.436,-.12,.10,.14,1],
  [9.34,-.224,waist+.078,.42,-.24,.29,.27,.9],
  [9.93,-.73,waist+.14,.21,-.24,.21,.19,.93],
  [10.4,-.597,waist+.13,.286,-.18,.27,.16,.81],
  [10.86,-.91,waist+.04,.23,-.25,.22,.21,.24],
  [12.3,-5.6,-2.67,-.46,-.09,.05,.27,0],
];
const right = [
  [0,5.8,-1.24,-.32,-.23,-.28,-.1,1],
  [1.87,3.45,.12,-.12,-.16,-.05,.19,1],
  [2.62,.811,-.072,.14,-.07,-.3,.24,1],
  [3.43,.021,-.245,.115,-.18,-.21,.39,1],
  [3.98,.025,-.284,.113,-.16,-.24,.37,.89],
  [4.59,.86,-.056,.16,-.43,-.28,.42,.12],
  [5.39,1.27,-.28,.04,-.25,-.22,.25,.18],
  [5.97,.739,-.03,.176,-.3,-.31,.07,.19],
  [7.16,.077,-.41,.423,-.21,-.37,.31,.84],
  [7.51,.226,-.63,.31,-.26,-.21,.32,.22],
  [8.13,.462,-.79,.242,-.27,-.07,.02,.18],
  [8.66,.084,waist-.054,.392,-.28,-.17,.19,.98],
  [9.28,.195,waist+.102,.474,-.35,-.21,.49,.94],
  [9.93,.643,waist+.143,.206,-.26,-.135,.39,.98],
  [10.41,.526,waist+.18,.241,-.25,-.23,.23,.88],
  [10.9,.89,waist+.16,.18,-.34,-.27,.08,.11],
  [12.29,5.56,-2.9,-.29,-.26,-.2,-.08,0],
];

function attach(hand, [x,y,z,rx,ry,rz], [a,b,c], weight) {
  const { sin,cos } = Math;
  const u = a*cos(rz)-b*sin(rz), v = a*sin(rz)+b*cos(rz);
  const d = v*sin(rx)+c*cos(rx);
  hand[0] = mix(hand[0],x + u*cos(ry) + d*sin(ry),weight);
  hand[1] = mix(hand[1],y + v*cos(rx)-c*sin(rx),weight);
  hand[2] = mix(hand[2],z - u*sin(ry) + d*cos(ry),weight);
}
const origin = [0,0,0,0,0,0,1];
const item = (pose = origin, bend = 1, progress = 1) => ({ pose, bend, progress });
export function blocking(t, aspect, idle = 0, turn = 0, tilt = 0, d = house) {
  const w = 2.41*Math.max(1,aspect), h = 2.41*Math.max(1,1/aspect);
  const fit = (width, height) => Math.min(w / width, h / height);
  const open = smooth(0,1.84,t), reveal = smooth(10.41,studioLength,t);
  const breathe = .039*Math.sin(idle*.64);
  const [x,y,z,rx,ry,rz,scale] = marks(t,[
    [0,0,1.05,.19,0,0,0,1/.88],
    [1.91,-.1,.497,0,.14,-.25,.116,fit(3.8,3.42)],
    [3.56,.025,.339,0,.055,.14,-.07,fit(3.74,4.21)],
    [5.86,.04,.031,0,.14,.25,-.12,fit(4.02,4.71)],
    [7.29,0,-.48,.12,.049,-.28,.052,fit(3.35,3.96)],
    [8.81,.03,-.731,.23,-.098,-.177,.058,fit(2.05,1.98)],
    [10.07,-.01,-.73,.21,-.057,.066,-.034,fit(2.46,2.11)],
    [11.24,0,-.2,0,.11,.185,-.105,fit(3.05,3.86)],
    [studioLength,0,0,0,.124,.015,-.046,fit(3.54,5.58)],
  ]);
  // Give the tall tips room when turning the arrangement toward the lens.
  const margin = reveal * (.055*(turn/.62)**2 + .032*(tilt/.255)**2);
  const root = [-x*scale, -y*scale + reveal*(.051*h + .016*breathe), -z*scale,
    rx+tilt*reveal, ry+(turn+breathe)*reveal, rz+.22*breathe*reveal, scale*(1-margin)];
  const pieces = {};
  if (t > .02) {
    const growth = smooth(.02,.92,t);
    pieces.stem = item([0,1.05*(1-growth),.19*(1-growth),0,0,0,growth]);
  }
  if (t > 1.63) {
    const [px,py,pz,tx,ty,tz] = marks(t, [
      [1.63,5.3,.74,-.52,-.28,-.37,-.92],
      [1.87,3.32,.36,-.32,-.19,-.31,-.73],
      [2.62,.925,.255,.046,-.096,-.18,-.39],
      [3.43,.021,.055,.01,.035,.066,.056],
      [4.05,0,0,0,0,0,0],
    ]);
    pieces.posy = item([px,py,pz,tx,ty,tz,1]);
  }
  if (t > 4.04) {
    const feed = smooth(4.04,5.77,t);
    const paper = [0,-4.8*(1-feed),-.38*(1-feed),-.16*(1-feed),0,-.08*(1-feed),1];
    pieces.back = item(paper);
    pieces.liningL = item(paper, smooth(5.02,6.35,t));
    pieces.liningR = item(paper, smooth(5.54,6.86,t));
    pieces.leftFold = item(paper,smooth(5.37,6.68,t));
    pieces.rightFold = item(paper,smooth(5.95,7.19,t));
  }
  if (t > 7.22) pieces.sash = item(origin,1,smooth(7.22,8.5,t));
  for (const s of [-1,1]) {
    const suffix = s < 0 ? 'L' : 'R';
    const wind = smooth(8.16+.096*s,9.14+.096*s,t);
    const through = smooth(8.68+.054*s,9.76+.054*s,t);
    const tension = smooth(9.02,10.62,t);
    if (wind > 0) pieces['tail'+suffix] = item(origin,smooth(8.86,10.86+.17*s,t),wind);
    if (through > 0) {
      pieces['bow'+suffix] = item([0,waist*(1-through),.367*(1-through),0,0,0,through],tension);
    }
    if (t > .17 && t < 12.27) {
      const p = marks(t,s === -1 ? left : right);
      if (s > 0 && pieces.posy && t < 4.67) {
        attach(p,pieces.posy.pose,[.012,-.334,.121],1-smooth(3.86,4.59,t));
      }
      if (pieces.back && t > 4.51 && t < 7.54) {
        // Each hand follows one point on the moving fold, then slides
        // toward the waist before releasing its edge to take the ribbon.
        const sheet = s < 0 ? pieces.leftFold : pieces.rightFold;
        const weight = smooth(4.73,5.11,t) * (1-smooth(6.92+s*.29,7.25+s*.29,t));
        const [a,b,c] = paperPoint(s,false,.951-.084*sheet.bend,
          .377-.012*s-.017*sheet.bend,sheet.bend,d);
        attach(p,sheet.pose,[a-.012*s,b-.018,c+.046],weight);
        p[6] = mix(p[6],.86,weight);
      }
      // Keep both clamps attached to the actual noses of the loops as
      // they are drawn out of the knot, stretched and finally let go.
      const grip = smooth(8.72,9.11,t)*(1-smooth(10.32,10.82,t));
      if (grip > 0) {
        const [a,b,c] = loop(.5,s,tension,d);
        p[0] = mix(p[0],-s*.019+a*through,grip);
        p[1] = mix(p[1],mix(waist,b,through)-.021,grip);
        p[2] = mix(p[2],mix(.367,c,through)+.034,grip);
      }
      pieces['hand'+suffix] = item([...p.slice(0,6),1],p[6]);
    }
  }
  if (t > 8.31) {
    const q = smooth(8.31,8.99,t) * (1 - .12*smooth(9.24,9.89,t));
    pieces.knot = item([0,waist*(1-q),.385*(1-q),0,0,.055*q,q]);
  }
  return { root, pieces, open, reveal, time: clamp(t/studioLength)*studioLength };
}
