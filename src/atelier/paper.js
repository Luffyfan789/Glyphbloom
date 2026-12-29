import { fabric, mix, smooth, TAU, surface } from './forms.js';

const { abs, sin, cos, PI } = Math;
export const waist = -.89;

// Each fold occupies its own layer on one continuous, pleated cone.
// Keeping every radius in the same angular frame prevents the tissue from
// breaking through the heavy paper where the two front sheets overlap.
function fold(y, a, offset, shade) {
  const h = y - waist;
  const flute = .032*sin(7*a+.5*h) + .022*cos(11*a+.85*h) + .009*sin(18*a-h);
  const r = .214 + (h > 0 ? .654 : .314)*abs(h) + flute*(.16+.6*abs(h)) + offset;
  return [r*sin(a), y, r*.864*cos(a), shade];
}

export function backStock() {
  const batch = fabric();
  for (let layer = 0; layer <= 1; layer++) {
    batch.grid(32, 63, layer ? surface.tissue : surface.wrap, layer ? '#ffe6c5' : '#296058', (u,v) => {
      const a = PI * (.46 + v*1.08);
      const cut = .986 + .39 * (1 - abs(v*2-1)) - .12 * abs(v-.68) + .174*sin(11.7*v+.74)
        - layer*.048;
      const y = mix(-1.868 + .087*sin(9*v),cut,u);
      return fold(y, a, -.014-.025*layer, .68+.28*u);
    });
  }
  return batch.finish();
}

export function paperPoint(side, lining, u, v, bend) {
  const upper = -.5 + 1.536*v + .102*side + (lining ? .153 + .069*sin(11*v+.6) : .048*sin(5*v))
    + .23*(.5-abs(v-.71));
  const bottom = -1.79 - .18*v - .055*side + .076*cos(5*v) + (lining ? .073 : 0);
  const y = mix(bottom,upper,u);
  const h = y - waist;
  const spread = (1-bend)*(.29+1.34*(1-v))*(.54+.46*smooth(0,.68,abs(h)));
  const a = mix(-1.19+.83*(u-.5),1.74,v)+spread;
  const shade = .84+.143*u+.066*sin(v*13+u) - .17*(1-smooth(.01,.22,abs(h)));
  const offset = (lining ? -.082 : .022) + side*.018;
  return fold(y+(1-bend)*.128*(1-v)*h, side*a, offset, shade);
}

export function wing(side, lining) {
  const batch = fabric(true);
  const color = lining ? (side > 0 ? '#fbe3ca' : '#f5d4c1') : side > 0 ? '#195455' : '#29726b';
  batch.grid(44, 48, lining ? surface.tissue : surface.wrap, color, (u,v,bend) =>
    paperPoint(side,lining,u,v,bend));
  return batch.finish();
}

// Fine ribbon tucked under the paper. The winding travels around the back
// and returns to a knot at the front, then the free ends are pulled through.
export function sash() {
  const batch = fabric();
  for (const side of [-1,1]) {
    batch.grid(42, 10, surface.silk, '#efad7d', (u,v) => {
      const a = side*PI*(1-u), d = v-.5;
      const y = waist+.177*d+.028*sin(a)+side*.004;
      const offset = .033+.028*smooth(-1.17,-.71,a)+.008*cos(11*d+a)+.004*cos(15*d-a);
      return fold(y,a,offset,.84+.14*u);
    });
  }
  return batch.finish();
}

export function knot() {
  const batch = fabric();
  batch.grid(20, 24, surface.silk, '#efaa77', (u,v) => {
    const a = u * TAU, d = v*2-1;
    const r = .115 + .008*sin(10*d+u*3) + .014*d*d;
    return [.114*d + .025*cos(a),waist+r*cos(a),.385+r*.81*sin(a) + .021*cos(3*d)];
  });
  return batch.finish();
}
