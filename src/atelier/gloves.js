import { hand } from './hand.js';
import { house } from './collection.js';
import { add, cross, fabric, mix, smooth, surface, TAU, unit } from './forms.js';

const { cos, sin } = Math;

// Width and padding change the cut of the glove around the knuckles.
// The seam tapers to zero at the pinch and the shared wrist opening.
function tailor(d) {
  const pad=({rose:-.045,sunflower:.112,lily:-.089,dahlia:.044,
    cornflower:.035,poppy:-.072,lotus:-.026,blossom:-.06})[d.id] || 0;
  const template=hand();
  if (!pad) return template;
  const {faces,vertices}=template;
  const fit=(x,y,z)=>{
    const t=smooth(.048,.264,x)*(1-smooth(.52,.77,x))*pad;
    return [x,y+(y+.34*x)*t,z+(z+.024)*t];
  };
  return {faces,vertices:vertices.map(([x,y,z,u,v,w])=>[...fit(x,y,z),...fit(u,v,w)])};
}

// The cuff turns back on itself at the opening.
// Each tuple is distance along the forearm, radius and gathered fullness.
const styles={
  rose:       [[.016,.224],[.085,.228],[.135,.295,.16],[.187,.277,.21],[.229,.241,.08],[.27,.283,.064]],
  sunflower:  [[.018,.243],[.133,.27],[.23,.3],[.24,.325],[.295,.33],[.328,.289],[.347,.298]],
  lily:       [[.018,.209],[.079,.214],[.222,.234],[.3,.244],[.412,.266],[.44,.284]],
  dahlia:     [[.019,.238],[.057,.272,.14],[.131,.331,.21],[.195,.273,.122],[.228,.231],[.27,.324,.152]],
  cornflower: [[.014,.207],[.039,.216],[.062,.263,.19],[.116,.25,.21],[.215,.256,.12],[.277,.314,.06]],
  poppy:      [[.021,.217],[.04,.23],[.092,.235],[.114,.207],[.181,.218],[.217,.239],[.26,.284]],
  lotus:      [[.018,.212],[.079,.216],[.114,.22],[.165,.238],[.206,.247],[.229,.374,.057],[.273,.38,.043]],
  blossom:    [[.014,.222],[.074,.237],[.129,.223],[.184,.272,.105],[.237,.321,.09],[.29,.328,.052]],
};
const buttons=[
  [.011,.221],[.021,.223],[.037,.224],[.044,.224],[.223,.237],[.232,.238],[.242,.24],[.274,.304,.064],
];

export function glove(side,compact,d=house) {
  const shape=fabric(true);
  shape.gloveMesh(tailor(d),side,d.cloth);
  const up=unit([.46,1,0]), out=unit(cross([1,-.46,-.41],up));
  function point(t,r,v,gather=0) {
    const a=TAU*v;
    const w=r*(1+gather*(.48*sin(a*9+t*5)+.52*cos(a*7-t*3)));
    const p=[.78+t,-.292-.46*t-.161*t*t,-.026-.41*t];
    const [x,y,z]=add(add(p,up,w*cos(a)),out,w*.85*sin(a));
    return [side*x,y,z,.93+.07*sin(a)];
  }
  const facing=styles[d.id] || buttons;
  const profile=[
    [-.063,.08],[-.067,.162],[-.055,.19],[.004,.201],
    ...facing,
    [.51,d.id==='lotus' ? .402 : .327,.089],[.65,.333,.097],[.75,.338,.09],
    [1,.36,.08],[1.39,.394,.07],[1.93,.434,.072],[2.62,.485,.065],
    [3.25,.51,.07],[4.08,.536,.06],[5.6,.598,.077],
  ];
  for(let j=1;j<profile.length;j++) {
    const [a,r,g=0]=profile[j-1], [b,w,f=0]=profile[j];
    const gold=d===house ? [5,7,9].includes(j) : j===4 || (j===5 && d.id==='lily');
    const kind=j<=3 ? surface.glove : gold ? surface.gilt : surface.velvet;
    const fabricColor=j<=3 ? (d===house ? '#f6e4bd' : d.cloth) :
      gold ? d.trim : j<3+facing.length ? d.cuff : d.coat;
    const gathered=['rose','dahlia','cornflower'].includes(d.id);
    const samples=gathered ? (compact ? 27 : 36) : (compact ? 18 : 32);
    shape.grid(1,samples,kind,fabricColor,
      (u,v)=>point(mix(a,b,u),mix(r,w,u),v,mix(g,f,u)));
  }

  function bracelet(t,r,gauge,color,skew=0) {
    shape.grid(compact ? 24 : 40,7,surface.gilt,color,(v,u)=>
      point(t+gauge*sin(TAU*u)+skew*sin(TAU*v),r+gauge*cos(TAU*u),v));
  }
  function stud(t,r,v,size,color,kind=surface.gilt) {
    const p=point(t,r,v).slice(0,3);
    shape.bead(p,[size,size,size*.9],color,compact ? 6 : 8,5,kind);
  }
  function pearls(t,r,n,color) {
    for(let j=0;j<n;j++) stud(t,r,j/n,.025,color,surface.bead);
  }
  switch(d.id) {
    case 'rose':
      bracelet(.212,.273,.012,d.trim);
      pearls(.054,.235,24,'#fff6da');
      break;
    case 'sunflower':
      bracelet(.241,.325,.012,'#eda95e');
      stud(.115,.275,.237,.047,'#be7831');
      stud(.115,.309,.237,.018,'#ffd085');
      break;
    case 'lily':
      for(let j=0;j<4;j++) bracelet(.121+j*.07,.231+.012*j,.012,d.trim,.079);
      break;
    case 'dahlia':
      bracelet(.217,.252,.019,d.trim);
      bracelet(.04,.264,.01,'#ffc7b6');
      for(let j=0;j<6;j++) stud(.224,.257,.12+.048*j,.025,'#fa8784',surface.bead);
      break;
    case 'cornflower':
      bracelet(.18,.267,.009,d.trim);
      stud(.156,.255,.22,.035,'#4163bd',surface.bead);
      break;
    case 'poppy':
      bracelet(.047,.235,.009,d.trim);
      bracelet(.174,.227,.014,'#c42326',-.037);
      bracelet(.221,.251,.009,d.trim,.012);
      break;
    case 'lotus':
      bracelet(.062,.244,.028,'#51be9c');
      bracelet(.12,.231,.015,d.trim);
      bracelet(.17,.249,.018,d.trim);
      break;
    case 'blossom':
      pearls(.066,.243,26,'#ffece1');
      bracelet(.14,.236,.011,d.trim);
      for(let j=0;j<5;j++) {
        const a=j*TAU/5;
        stud(.134+.039*sin(a),.254,.215+.031*cos(a),.025,'#ff96ac',surface.bead);
      }
      stud(.134,.272,.215,.022,d.trim);
      break;
    default:
      for(const t of [.075,.133,.191]) stud(t,.229+.059*t,.211,.019,d.trim);
  }
  return shape.finish();
}
