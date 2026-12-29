import { makePosy, makeStem } from './arrangement.js';
import { backStock, knot, sash, wing } from './paper.js';
import { bow, tail } from './ribbon.js';
import { glove } from './gloves.js';

export function props(specimen, compact) {
  return {
    stem: makeStem, posy: () => makePosy(specimen, compact),
    handL: () => glove(-1, compact), handR: () => glove(1, compact),
    back: backStock,
    liningL: () => wing(-1,true), liningR: () => wing(1,true),
    leftFold: () => wing(-1,false), rightFold: () => wing(1,false),
    sash, tailL: () => tail(-1), tailR: () => tail(1),
    bowL: () => bow(-1), bowR: () => bow(1), knot,
  };
}
