import { house, stemEnd } from './collection.js';
import { makeBranches } from './florets.js';
import { randomStream } from '../specimen.js';
import { add, blend, curve, fabric, rgb, surface, TAU, unit } from './forms.js';

const { PI, sin, cos, pow } = Math;
const sage = ['#81a287','#71977e','#5e9379','#5b8474','#84ae9f','#96a479'];
const greens = ['#38664b','#45673c','#3e7958','#355e4c','#577344','#446c50'];

// A folded blade has its own midrib, cup, asymmetrical twist and serration.
function leaf(batch, base, direction, width, color, salt, round, rows) {
  const side = unit([-direction[1], direction[0], .026 * sin(salt)]);
  const cup = unit([-.19 * direction[2], .08, 1]);
  batch.grid(rows, 6, surface.leaf, color, (u,v) => {
    const f = sin(u*PI), a = v*2-1;
    const taper = pow(f, round ? .48 : .91) * (round ? .82+.41*u : 1.16-.4*u);
    const w = width * (a*taper + .27*f*sin(salt+3*u));
    const fold = width * (.29*Math.abs(a) + .44*a*sin(salt+2*u) + .36) * f;
    return add(add(add(base, direction, u), side, w), cup, fold);
  });
}

export function makeStem(d=house) {
  const batch = fabric();
  // Keep the grip close to the center line. Above the hand the species
  // diverge, from wiry meadow stems to the broad stalk of the sunflower.
  const [gauge,bend,color]=({
    rose:[.023,-.136,'#425737'],sunflower:[.044,.106,'#799138'],
    lily:[.029,.17,'#508458'],dahlia:[.035,-.11,'#744547'],
    cornflower:[.017,.21,'#87a377'],poppy:[.018,-.215,'#79915f'],
    lotus:[.037,.045,'#5d9179'],blossom:[.022,.31,'#754b3d'],
  })[d.id] || [.024,.14,'#638045'];
  const path = [[.038,d===house ? -1.93 : stemEnd(d.id),-.04],
    [bend*-.4,-.75,.01],[bend,.56,-.087],[0,1.05,.19]];
  batch.tube(path, u => gauge+.014*u,color,10,23);
  if (d!==house && d.id!=='lotus') {
    const long=d.id==='lily', woody=d.id==='blossom';
    for(let i=0;i<(long ? 3 : 2);i++) {
      const at=curve(...path,.54+.093*i), s=i%2 ? 1 : -1;
      const twig=woody ? add(at,[s*.221,.254,-.061]) : at;
      if(woody) batch.tube([at,add(at,[s*.14,.059,0]),add(twig,[0,-.071,0]),twig],.009,color);
      leaf(batch,twig,[s*(long ? .457 : .326),long ? .695 : .248,-.06],
        d.id==='sunflower' ? .176 : .067,greens[i],i*1.81,d.id==='sunflower',10);
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = k*TAU/6;
    leaf(batch, [0,.922,.113], [.31*cos(a),.15+.24*sin(a),-.081],.076,
      greens[k], a, false, 8);
  }
  return batch.finish();
}

// Each branch actually ends at its flower or leaf. The subsidiary blooms
// are small low-poly whorls authored here, not copies of the main specimen.
export function makePosy(specimen, compact) {
  if (specimen.variety !== 'signature') return dress(makeBranches(specimen,compact));
  const rand = randomStream(specimen.seed ^ 0x6f6c6976);
  const batch = fabric();
  const pick = colors => colors[Math.floor(rand()*colors.length)];
  const jitter = n => (rand() - .5)*n;
  const main = rgb(specimen.palette.light);
  const champagne = rgb('#f6dbb3'), cream = rgb('#fff1ce');
  const tint = blend(main, cream, .52);

  function stem(end, radius, z = 0) {
    const x = end[0], y = end[1], d = end[2];
    const points = [[jitter(.19),-1.96+rand()*.29,jitter(.16)],
      [-x*.22,-.89,z], [x*.5+jitter(.35),y*.84-.18,d*.48],end];
    batch.tube(points, u => radius*(1-.55*u), '#537351', 5, 12);
    return u => curve(...points,u);
  }
  function sprig(x,y,z,round) {
    const along = stem([x,y,z],.013);
    const outward = Math.sign(x);
    const count = round ? 5 : 6;
    for (let j = 0; j < count; j++) {
      const u = .5 + j*.091;
      const p = along(u);
      const sign = j % 2 ? outward : -outward;
      const len = (.25+.14*rand())*(1 - j*.056);
      const direction = [(x*.58+sign*.78)*len, (.88+jitter(.9))*len, jitter(.17)];
      leaf(batch,p,direction, len*(round ? .39 : .202),
        pick(round ? sage : greens),rand()*6,round,compact ? 6 : 10);
    }
    leaf(batch,along(.94),[x*.088,.163,jitter(.12)],round ? .069 : .038,pick(sage),x,round,7);
  }
  for (const [x,y,z,round] of [
    [-1.19,1.13,-.36,0],[-.86,1.68,-.42,1],[-.52,1.96,-.34,0],[-.12,1.85,-.34,1],
    [.49,1.88,-.44,0],[.83,1.50,-.32,0],[1.03,1.43,-.36,1],[1.14,.93,-.16,0],
    [-1.02,.87,.11,1],[1.031,.822,.104,1],[-.64,.46,.36,0],[.676,.436,.34,0],
  ]) sprig(x+jitter(.08),y+jitter(.095),z,round);

  function cosmos(p, size, tint, petals, layers, turn) {
    stem(p,.018);
    const bend = jitter(.68), pitch = jitter(.46);
    for (let ring = 0; ring < layers; ring++) {
      const level = ring / Math.max(1,layers-1);
      for (let k = 0; k < petals; k++) {
        const theta = turn + (k+ring*.43+jitter(.1))*TAU/petals;
        const len = (1.03 + jitter(.22) - .53*level) * size;
        const width = len * (3.64 / petals);
        const color = blend(tint,cream,rand()*.34);
        batch.grid(compact ? 5 : 7, compact ? 4 : 6, surface.petal, color, (u,v) => {
          const b = v*2-1, s = Math.pow(sin(u*PI), .49);
          const wide = width * b * (.72+.49*u)*s;
          const along = u*len;
          const a = theta + u*.32;
          const x = along*cos(a) - wide*sin(a), y = along*sin(a) + wide*cos(a);
          const z = size * (.14*s + .44*level*u + .22*b*b*s + b*.15*s);
          return [x+p[0],y+p[1],p[2]+z+bend*x+pitch*y,.75+.21*u+.14*level];
        });
      }
    }
    for (let j = 0; j < 23; j++) {
      const a = j*2.39996, d = size*.18*rand(), r = size*(.039+.032*rand());
      const center = [p[0]+cos(a)*d,p[1]+sin(a)*d,p[2]+size*(.21+.084*rand())];
      const color = pick(['#f9c271','#b36c28','#ffe69e']);
      if (!compact || j%2 === 0) batch.bead(center,[r,r,r],color,5,3);
    }
  }
  cosmos([-.571,.538,.402], .32, cream, 8, 3, .33);
  cosmos([.613,.597,.33], .29, tint, 7, 3, .8);
  cosmos([.903,1.04,-.079], .205, cream, 6, 2, .12);
  cosmos([-.866,1.218,-.092], .155, tint, 6, 2, .42);
  cosmos([.215,.289,.5], .173, champagne, 7, 2, .23);
  cosmos([-.869,.713,.251], .169, champagne, 6, 2, 1.68);

  // Forking baby's breath, each end carrying a tiny star of warm ivory.
  function mist(x,y,z,scale) {
    const base = stem([x,y,z], .009);
    for (let i = 0; i < 9; i++) {
      const start = base(.744+.23*rand());
      const end = [x+jitter(.45)*scale,y+jitter(.51)*scale,z+jitter(.19)];
      const mid = blend(start, end, .5);
      mid[0] += jitter(.15);
      batch.tube([start,mid,add(mid,[0,.04,0]),end],.0033,'#a4a16b',3,4);
      const scaleB = (.019 + .019*rand())*scale;
      for (let j = 0; j < 4; j++) {
        const a = j*1.57, r = scaleB*(.5+.24*rand());
        const color = pick([cream,champagne,tint]);
        if (!compact || j%2 === 0) batch.bead(add(end,[cos(a),sin(a),.4],r*.86),[r,r,r*.8],color,5,3);
      }
      batch.bead(add(end,[0,0,1],scaleB),[.009,.009,.01],'#eda54c',4,3);
    }
  }
  mist(-1.10,.917,.12,1.2);
  mist(-.68,1.635,-.18,1.);
  mist(.814,1.48,.04,.95);
  mist(1.11,.78,.15,.9);
  mist(.52,.256,.55,1.04);
  mist(-.32,.24,.56,1.17);
  // The low front foliage turns over the paper collar.
  for (let i = 0; i < 8; i++) {
    const s = i%2 ? 1 : -1;
    const f = i/8;
    leaf(batch,[s*(.072+f*.22),.20+f*.333,.471-f*.213],
      [s*(.25+.23*f),jitter(.34)-.025,.083],.115,pick(sage),i*5,false,9);
  }
  return dress(batch.finish());
}

function dress(mesh) {
  // Dress the lowest leaves upwards into the collar. Lift the outer tips
  // instead of clipping them, so the posy can be seen pulled clear of it.
  const p = mesh.position[0];
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i+1];
    if (y < -.55 || y > 1.28) continue;
    const d = Math.hypot(p[i], p[i+2]/.864);
    const lift = Math.max(0, d - .066 - .612*(y+.89));
    p[i+1] += lift * 1.66 * Math.min(1,(1.28-y)*2.7);
  }
  return mesh;
}
