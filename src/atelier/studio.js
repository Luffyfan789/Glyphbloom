import { makePosy, makeStem } from './arrangement.js';
import { backStock, knot, sash, wing } from './paper.js';
import { bow, tail } from './ribbon.js';
import { designFor } from './collection.js';
import { glove } from './gloves.js';

export function props(specimen, compact) {
  const d=designFor(specimen.variety);
  return {
    stem: () => makeStem(d), posy: () => makePosy(specimen, compact),
    handL: () => glove(-1, compact, d), handR: () => glove(1, compact, d),
    back: () => backStock(d),
    liningL: () => wing(-1,true,d), liningR: () => wing(1,true,d),
    leftFold: () => wing(-1,false,d), rightFold: () => wing(1,false,d),
    sash: () => sash(d), tailL: () => tail(-1,d), tailR: () => tail(1,d),
    bowL: () => bow(-1,d), bowR: () => bow(1,d), knot: () => knot(d),
  };
}
