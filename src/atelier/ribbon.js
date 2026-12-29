import { curve, fabric, mix, smooth, surface, unit } from './forms.js';
import { waist } from './paper.js';
import { house } from './collection.js';

const { cos,sin,PI,abs } = Math;

// The fingers and the moving fabric sample the same curve. The first
// loop carries the tension. The smaller loops settle inside that one.
export function loop(t,side,q,d=house,tier=0) {
  const tension=4*q*(1-q);
  const lean = d.id==='poppy' ? .15 : d.id==='lily' ? -.13 : .048;
  const slope = d.id==='lotus' ? 0 : d.id==='poppy' ? -.071 : .061;
  const reach=.38 + (d.reach-.38)*q + .16*tension - lean*side;
  const rise=d.rise + .13*(1-q) - .092*tension + slope*side;
  const nose=[reach, rise*.59, .287-.13*tension];
  const p=t<.5
    ? curve([.02,.018,.357],[.38*reach,rise*.93,.56],[reach*1.07,rise*1.53,.33],nose,2*t)
    : curve(nose,[reach*.97,-.035,.21],[.216,-.127,.29],[.029,-.01,.385],2*t-1);
  let [x,y,z]=p;
  if (tier) {
    const [width,dy,depth]=tier;
    const lobe=sin(t*PI);
    x*=width;
    y=y*width+dy*lobe;
    z+=depth*lobe;
  }
  return [x*side,y+waist,z];
}

export function tiers(d) {
  switch(d.id) {
    case 'rose': return [[.75,.127,.109,.7,d.highlight]];
    case 'sunflower': return [[1.08,.083,.065,.22,d.cord],[.77,.133,.137,.15,d.cord]];
    case 'lily': return [[.695,.137,.091,.26,d.cord]];
    case 'dahlia': return [[.69,.219,.118,.85,d.highlight],[.765,-.22,.139,.76,d.silk]];
    case 'cornflower': return [[.796,.071,.091,.28,d.cord]];
    case 'lotus': return [[.61,.247,.086,.69,d.highlight]];
    case 'blossom': return [[.85,.083,.068,.51,d.cord],[.71,.186,.119,.72,d.highlight]];
    default: return [];
  }
}

export function bow(side,d=house) {
  const batch=fabric(true);
  const dye=side>0 ? d.silk : d.highlight;
  for (const tier of [null,...tiers(d)]) {
    const factor=tier ? tier[3] : d.width;
    const string=factor<.4 || d.id==='blossom';
    batch.grid(tier ? 34 : 48, string ? 6 : 9, surface.silk, tier ? tier[4] : dye, (t,v,q)=>{
      const [x,y,z]=loop(t,side,q,d,tier), b=v*2-1;
      const prev=loop(Math.max(0,t-.003),side,q,d,tier), next=loop(Math.min(1,t+.003),side,q,d,tier);
      const [dx,dy]=unit([next[0]-prev[0],next[1]-prev[1],0]);
      const twist=PI*(.29*sin(2*PI*t)+.7*smooth(.28,.73,t));
      const width=(.046+.066*sin(t*PI)**.65)*factor;
      const r=string ? .072*factor*cos(v*2*PI) : width*b*cos(twist);
      const crimp=(.026*cos(b*3.4)+.007*sin(7*b+t*8))*factor;
      const lip=string ? .072*factor*sin(v*2*PI) : width*b*sin(twist)+crimp;
      return [x-dy*r,y+dx*r,z+lip,.67+.34*sin(t*PI)];
    });
  }
  return batch.finish();
}

// The ends are cut on the bias, fishtailed or corded. Free ends fly
// separately before gravity and the second pull bring them to rest.
export function streamer(side,u,b,q,d=house,strand=0) {
  const loose=1-q, free=smooth(.34,1,u);
  const notch=d.id==='lily' || d.id==='poppy' ? .085*b*side : .108*(1-abs(b));
  const reach=d.drop+d.bias*side;
  const w=(.064+.059*sin(u*2.07))*b*d.width;
  let drape=.37*sin(u*1.62)+.12*sin(u*6.23-.2)+.18*u;
  switch(d.id) {
    case 'rose': drape=.69*sin(u*1.46)+.122*sin(6*u); break;
    case 'sunflower': drape=.79*u+.092*sin(5.7*u); break;
    case 'lily': drape=.61*u+.128*sin(4*u+side*.51); break;
    case 'dahlia': drape=.73*u+.226*sin(u*5); break;
    case 'cornflower': drape=.524*u+.084*sin(8*u); break;
    case 'poppy': drape=.814*u+.144*sin(3.1*u); break;
    case 'lotus': drape=.47*sin(2.29*u)+.032*sin(7*u); break;
    case 'blossom': drape=.61*u+.137*sin(6*u); break;
  }
  const toss=d===house ? .51 : .34;
  let x=.04+drape+toss*loose*free+.108*free*sin(q*PI);
  const lift=d===house ? .36*free : .148*free+.077*sin(u*PI);
  let y=waist-reach*u+loose*lift;
  const twist=.12+.58*sin(7*u+1.26*side)+loose*.78;
  let z=.323+.105*u+.078*sin(7*u+side)+.084*loose*free-.152*loose*sin(u*PI);
  if (strand || d.id==='blossom') {
    const shift=strand===1 ? -.133 : strand===2 ? .127 : 0;
    const emerge=smooth(0,.182,u);
    x+=shift*u + .046*sin(u*7+strand*1.6)*sin(u*PI);
    y+=shift*u*side + (d.id==='cornflower' || d.id==='blossom' ? .093*u : 0);
    z=mix(.373,z+.082+.052*strand+.024*cos(u*8+strand),emerge);
    return [side*x,y,z,.94];
  }
  // Push the free tails over the larger skirt folds as they settle.
  if (d!==house) z+=Math.max(0,d.flare-.235)*u*.89+.052*sin(PI*u);
  return [side*(x+w*cos(twist)),y+notch*u**9+w*.28,z+w*sin(twist)+.015*cos(b*4),
    mix(.67,1,smooth(0,.37,u))];
}

export function cords(d) {
  return ({sunflower:2,blossom:2,cornflower:1,lotus:1})[d.id] || 0;
}

export function tail(side,d=house) {
  const batch=fabric(true);
  const n=cords(d);
  const silk=d===house ? (side>0 ? '#f3ab79' : '#e49a6e') : (side>0 ? d.silk : d.highlight);
  for (let k=0; k<=n; k++) {
    const dye=k===0 ? silk : k===1 ? d.cord : d.id==='blossom' ? d.silk : d.cord;
    const cord=k>0 || d.id==='blossom';
    // Sweep the cord perpendicular to the tangent even when a free end
    // whips sideways. A fixed-axis section would vanish edge-on.
    const sections=[];
    if (cord) for(const q of [0,.5,1]) {
      const rows=[];
      for(let j=0;j<=40;j++) {
        const u=j/40;
        const center=streamer(side,u,0,q,d,k);
        const a=streamer(side,Math.max(0,u-.003),0,q,d,k);
        const b=streamer(side,Math.min(1,u+.003),0,q,d,k);
        const [dx,dy]=unit([b[0]-a[0],b[1]-a[1],0]);
        rows.push({center,dx,dy});
      }
      sections.push(rows);
    }
    batch.grid(40,cord ? 7 : 10,surface.silk,dye,(u,v,q)=>{
      if (!cord) return streamer(side,u,2*v-1,q,d);
      const {center:[x,y,z],dx,dy}=sections[q*2][Math.round(40*u)];
      const r=k ? .014 : .024, across=r*cos(v*2*PI);
      return [x-dy*across,y+dx*across,z+r*sin(v*2*PI),.94];
    });
  }
  return batch.finish();
}
