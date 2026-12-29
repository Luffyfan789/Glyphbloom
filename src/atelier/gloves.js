import { hand } from './hand.js';
import { add, cross, fabric, mix, surface, TAU, unit } from './forms.js';

const { cos, sin } = Math;

export function glove(side, compact) {
  const shape = fabric(true);
  shape.gloveMesh(hand(),side,'#f0dabf');

  // Cut the facing, two lines of gilt and the gathered sleeve on one
  // continuous profile, including the turned in edge at the wrist.
  const trim = '#e5b565', ink = '#143f40';
  const up = unit([.46,1,0]), out = unit(cross([1,-.46,-.41],up));
  function point(t,r,v,gather=0) {
    const a = TAU*v;
    const w = r*(1+gather*(.48*sin(a*9+t*5) + .52*cos(a*7-t*3)));
    const p = [.78+t,-.292-.46*t-.161*t*t,-.026-.41*t];
    const [x,y,z] = add(add(p,up,w*cos(a)),out,w*.85*sin(a));
    return [side*x,y,z,.93+.07*sin(a)];
  }
  const profile = [
    [-.063,.08],[-.067,.162],[-.055,.19],[.004,.201],
    [.011,.221],[.021,.223],[.037,.224],[.044,.224],
    [.223,.237],[.232,.238],[.242,.24],[.274,.304,.064],
    [.344,.316,.09],[.43,.317,.09],[.54,.328,.094],[.75,.338,.09],
    [1,.36,.08],[1.39,.394,.07],[1.93,.434,.072],[2.62,.485,.065],
    [3.25,.51,.07],[4.08,.536,.06],[5.6,.598,.077],
  ];
  for (let j=1; j<profile.length; j++) {
    const [a,r,g=0] = profile[j-1], [b,d,f=0] = profile[j];
    const gilt = [5,7,9].includes(j);
    const kind = j<=3 ? surface.glove : gilt ? surface.gilt : surface.velvet;
    shape.grid(1,compact ? 18 : 32,kind,j<=3 ? '#f6e4bd' : gilt ? trim : ink,
      (u,v) => point(mix(a,b,u),mix(r,d,u),v,mix(g,f,u)));
  }
  for (const offset of [.075,.133,.191]) {
    const p = point(offset,.229+.059*offset,.211).slice(0,3);
    shape.bead(p,[.019,.02,.018],trim,10,6,surface.gilt);
  }
  return shape.finish();
}
