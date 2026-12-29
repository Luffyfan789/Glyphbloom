import { fabric, flex, mix, smooth, TAU, surface } from './forms.js';
import { house } from './collection.js';

const { abs, sin, cos, PI } = Math;
export const waist = -.89;
const peak = (v,center,width) => Math.max(0,1-abs(v-center)/width);

// The cuts are measured on the flat paper. The tissue follows the same
// outline on its own radius, leaving a lit lip above the front fold.
export function neckline(v, side, lining, d) {
  let cut;
  switch (d.id) {
    case 'rose': // two round, overlapping petals
      cut = -.605 + 1.58*v + .215*sin(PI*(v+.02)) + .138*side*cos(3*v);
      break;
    case 'sunflower': // kraft corners, dog-eared at alternate heights
      cut = -.313 + .98*v + .38*peak(v,.62+.092*side,.19) - .087*side;
      break;
    case 'lily': // an offset spear with one shoulder pulled low
      cut = -.555 + 1.386*v + side*(.34*v-.054) + .259*peak(v,.81,.214);
      break;
    case 'dahlia':
      cut = -.51 + 1.31*v + .168*sin(PI*v) + .175*abs(sin(5*PI*v+.62*side)) + .04*side;
      break;
    case 'cornflower':
      cut = -.412 + 1.395*v + .102*peak(v,.51,.29) + .108*side - .145*abs(sin(7*PI*v));
      break;
    case 'poppy':
      cut = -.352 + .935*v + .425*peak(v,.6-.15*side,.32) - .26*peak(v,.18,.22) - .16*side;
      break;
    case 'lotus': // folded calyx, with the inner layer offset by half a petal
      cut = -.372 + .93*v + .431*sin(3*PI*v+(lining ? 1.5 : 0))**4 + .08*side;
      break;
    case 'blossom':
      cut = -.49 + 1.14*v + .542*peak(v,.77+.14*side,.19) - .155*side
        + .255*peak(v,.405-.05*side,.11);
      break;
    default:
      return -.5 + 1.536*v + .102*side + (lining ? .153 + .069*sin(11*v+.6) : .048*sin(5*v))
        + .23*(.5-abs(v-.71));
  }
  return Math.min(1.234,cut + (lining ? .176+.056*sin(v*17) : 0));
}

export function hem(v, side, d) {
  const t = v*2-1;
  switch(d.id) {
    case 'rose': return .83+.21*(1-t*t);
    case 'sunflower': return .94+.12*side*t;
    case 'lily': return .93+.19*t*side;
    case 'dahlia': return .89+.159*abs(sin(5*PI*v+.62*side));
    case 'cornflower': return .96+.095*cos(5*PI*v);
    case 'poppy': return .91-.3*t*side;
    case 'lotus': return .87+.19*sin(3*PI*v)**2;
    default: return .81+.34*peak(v,.633,.33);
  }
}

// Common radial coordinates keep adjacent pleats nested while the two
// wings cross. Preserve the original florist's cone for Signature.
function fold(y,a,offset,shade,d) {
  const h = y - waist;
  const crease = d.flutes*a+.5*h;
  const flute = d === house
    ? .032*sin(crease) + .022*cos(11*a+.85*h) + .009*sin(18*a-h)
    : d.pleat*(.045*sin(crease) + .012*cos(2*crease-.32*h));
  const r = .214 + (h > 0 ? (d===house ? .654 : .632) : d.flare)*abs(h) + flute*(.16+.6*abs(h)) + offset;
  return [r*sin(a),y,r*.864*cos(a),shade];
}

export function backStock(d=house) {
  const batch = fabric();
  for (let layer = 0; layer <= 1; layer++) {
    const dye = d===house ? (layer ? '#ffe6c5' : '#296058') : d.paper[layer ? 3 : 0];
    batch.grid(32,63,layer ? surface.tissue : surface.wrap,dye,(u,v) => {
      const a = PI * (.46 + v*1.08);
      let cut = .986 + .39*(1-abs(v*2-1)) - .12*abs(v-.68) + .174*sin(11.7*v+.74);
      let base = -1.868 + .087*sin(9*v);
      if (d!==house) {
        const shoulder = v<.5 ? 1 : -1;
        cut = mix(neckline(1,shoulder,false,d),cut,smooth(0,.31,Math.min(v,1-v)));
        if (d.id==='lotus') cut = .82 + .409*sin(4*PI*v)**4;
        if (d.id==='poppy') cut = .78 + .635*peak(v,.44,.46);
        base = waist-d.hem*(.98+.052*cos(9*v));
      }
      return fold(mix(base,cut-layer*.048,u),a,-.014-.025*layer,.68+.28*u,d);
    });
  }
  return batch.finish();
}

export function paperPoint(side, lining, u, v, bend, d=house) {
  const upper = neckline(v,side,lining,d);
  const edge = d===house ? -1.79-.18*v-.055*side+.076*cos(5*v) : waist-d.hem*hem(v,side,d);
  const y = mix(edge+(lining ? .073 : 0),upper,u);
  const h = y-waist;
  const spread = (1-bend)*(.29+1.34*(1-v))*(.54+.46*smooth(0,.68,abs(h)));
  const a = mix(-1.19+.83*(u-.5),1.74,v)+spread;
  const shade = .84+.143*u+.066*sin(v*13+u) - .17*(1-smooth(.01,.22,abs(h)));
  const offset = (lining ? -.082 : .022) + side*.018;
  return fold(y+(1-bend)*.128*(1-v)*h,side*a,offset,shade,d);
}

const rows=44, columns=48;

// The animated sheet is made of triangles between three sampled bends.
// Follow the exact triangle under the pinch, including high-frequency
// pleats that move away from the analytic surface between samples.
export function gripPoint(side,bend,d=house) {
  const u=(.951-.084*bend)*rows, v=(.377-.012*side-.017*bend)*columns;
  const row=Math.floor(u), col=Math.floor(v);
  const vertex=(i,j)=>{
    const poses=[0,.5,1].map(t=>paperPoint(side,false,i/rows,j/columns,t,d));
    return flex(poses,bend,[0,0,0]);
  };
  const f=u-row, g=v-col;
  const a=vertex(row+1,col), b=vertex(row,col+1);
  const lower=f+g<=1;
  const c=lower ? vertex(row,col) : vertex(row+1,col+1);
  return c.map((n,k)=>n+(a[k]-n)*(lower ? f : 1-g)+(b[k]-n)*(lower ? g : 1-f));
}

export function wing(side,lining,d=house) {
  const batch = fabric(true);
  const color = d.paper[(lining ? 2 : 0) + (side>0 ? 1 : 0)];
  batch.grid(rows,columns,lining ? surface.tissue : surface.wrap,color,(u,v,bend) =>
    paperPoint(side,lining,u,v,bend,d));
  return batch.finish();
}

export function sash(d=house) {
  const batch = fabric();
  for (const side of [-1,1]) {
    batch.grid(42,10,surface.silk,d===house ? '#efad7d' : d.silk,(u,v) => {
      const a = side*PI*(1-u), b = v-.5;
      const y = waist+.177*b*(.58+.42*d.width)+.028*sin(a)+side*.004;
      const offset = .033+.028*smooth(-1.17,-.71,a)+.008*cos(11*b+a)+.004*cos(15*b-a);
      return fold(y,a,offset,.84+.14*u,d);
    });
  }
  return batch.finish();
}

// A pin sewn to the front of the knot comes through with the knot itself.
// Petals, the metal setting and the stone share its transform and draw call.
function pin(batch,d) {
  const { id,cord,jewel }=d;
  if (id==='sunflower' || id==='cornflower') return;
  const petalCount = { blossom:5,dahlia:8,lotus:6,poppy:9 }[id] || 0;
  const eccentric = id==='rose' ? 1.31 : id==='lily' ? 1.36 : 1;
  const radius = petalCount ? .064 : .09;
  const metal = id==='poppy' ? '#cf9157' : cord;
  if (petalCount) {
    for (let i=0; i<petalCount; i++) {
      const a=i*TAU/petalCount+.35;
      batch.grid(7,6,surface.gilt,id==='blossom' ? '#ffe8ce' : metal,(u,v) => {
        const t=v*2-1, reach=.028+u*.099, w=t*.052*sin(u*PI)**.58;
        return [cos(a)*reach-sin(a)*w,waist+sin(a)*reach+cos(a)*w,.501+.022*t*t+.016*sin(PI*u)];
      });
    }
  }
  batch.tube(u=>{
    const a=TAU*u, r=id==='lily' ? radius/(abs(cos(a))+abs(sin(a))) : radius;
    return [cos(a)*r,waist+sin(a)*r*eccentric,.531];
  },.011,metal,6,32,surface.gilt);
  if (id==='lily') {
    batch.grid(4,8,surface.bead,jewel,(u,v)=>{
      const a=TAU*v,r=.94*radius*(1-u)/(abs(cos(a))+abs(sin(a)));
      return [cos(a)*r,waist+sin(a)*r*eccentric,.531+u*.043];
    });
  } else batch.bead([0,waist,.531],[radius*.89,radius*eccentric*.89,.035],jewel,12,8);
}

export function knot(d=house) {
  const batch=fabric();
  batch.grid(20,24,surface.silk,d===house ? '#efaa77' : d.silk,(u,v)=>{
    const a=u*TAU, b=v*2-1;
    const r=.115+.008*sin(10*b+u*3)+.014*b*b;
    return [(d===house ? .114 : .101)*b+.025*cos(a),waist+r*cos(a),.385+r*.81*sin(a)+.021*cos(3*b)];
  });
  if (d!==house) pin(batch,d);
  return batch.finish();
}
