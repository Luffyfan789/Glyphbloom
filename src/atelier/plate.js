// Lithographic edition for Canvas 2D. All plant positions, the paper cuts
// and the paths of the actual ties come from the same book as the 3D piece.
import { paintFallback } from '../fallback.js';
import { designFor } from './collection.js';
import { botanicalPlan } from './botanical.js';
import { hem, neckline, waist } from './paper.js';
import { cords, loop, streamer, tiers } from './ribbon.js';
import { TAU } from './forms.js';

const {sin,cos,PI}=Math;
const unit=209, origin=481, belt=origin-waist*unit;
const cache=new WeakMap();
const project=([x,y,z])=>[x*unit,origin-y*unit+z*8];

function tint(hex,k) {
  const ids=hex.slice(1).match(/../g);
  const rgb=ids.map(v=>Math.round(k<0 ? parseInt(v,16)*(1+k) : parseInt(v,16)*(1-k)+255*k));
  return '#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('');
}
function wash(c,x,y,u,v,...tones) {
  const g=c.createLinearGradient(x,y,u,v);
  tones.forEach((tone,i)=>g.addColorStop(i/(tones.length-1),tone));
  return g;
}
function draw(c,path,fill,stroke,width=1) {
  if (typeof path==='string') path=new Path2D(path);
  if (fill) {c.fillStyle=fill;c.fill(path);}
  if (stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path);}
}
function dot(c,x,y,r,paint,stroke,width=1) {
  const path=new Path2D();
  path.arc(x,y,r,0,TAU);
  draw(c,path,paint,stroke,width);
}
function trace(points,close=false) {
  const path=new Path2D();
  path.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)path.lineTo(...points[i]);
  if (close) path.closePath();
  return path;
}
function samples(n,fn) {
  return Array.from({length:n+1},(_,i)=>fn(i/n));
}

function leaf(c,{type,p,dir,width,tint:color,salt}) {
  c.save();
  c.translate(...project(p));
  c.rotate(Math.atan2(-dir[1],dir[0]));
  c.scale(unit*Math.hypot(dir[0],dir[1]),width*unit);
  const edge=(u,sign)=>{
    const r=Math.pow(sin(PI*u),type==='coin' ? .47 : .83);
    const serration=type==='ivy' ? 1+.37*cos(10.8*u+1.13) : type==='oak' ? 1+.26*sin(38*u) : 1;
    return [u,r*(sign*serration+.28*sin(salt+2*u))];
  };
  const blade=trace([...samples(24,u=>edge(u,1)),...samples(24,u=>edge(1-u,-1))],true);
  draw(c,blade,wash(c,0,-1,.4,1,tint(color,.42),color,tint(color,-.53)));
  draw(c,'M0 0 Q.48 -.11 1 0',null,'#fffbc38a',.03);
  c.restore();
}

function floret(c,{p,type,tilt,r,tint:color,salt}) {
  c.save();
  c.translate(...project(p));
  c.scale(unit*r,unit*r);
  c.rotate(tilt);
  const shade=tint(color,-.46),lit=tint(color,.42);
  const pigment=wash(c,-.77,.26,.82,-.67,shade,color,lit);
  if(type==='pad') {
    dot(c,0,0,1,pigment,'#e8edb278',.015);
    for(let i=0;i<14;i++) {
      c.rotate(TAU/14);
      draw(c,'M0 0 Q.47 .11 .99 0',null,'#ecffbc6b',.018);
    }
  } else if(type==='pod' || type==='plate') {
    draw(c,'M0 .94 C-.68 .42 -.94 .26 -.77 -.47 L.78 -.47 Q.81 .61 0 .94Z',pigment);
    c.translate(0,-.47);
    c.scale(1,.49);
    dot(c,0,0,.81,'#e6c579','#ffefb4',.053);
    for(let i=0;i<9;i++)dot(c,.568*sin(i*TAU/9),.568*cos(i*TAU/9),.092,'#75432e');
  } else if(type==='grain') {
    draw(c,'M0 .71 Q-.72 -.04 0 -.91 Q.62 -.17 0 .71Z',pigment,lit,.041);
  } else if(type==='lilyBud'||type==='bud') {
    const tip=type==='lilyBud' ? -1.72 : -1.31;
    draw(c,'M0 .52 Q-1.32 -.03 0 '+tip+' Q1.31 -.13 0 .52Z',pigment,lit,.028);
    draw(c,'M0 .48 Q-.13 -.19 .35 -.86 Q-.49 .12 -.59 -.09 Q-.62 .37 0 .48Z',color);
    draw(c,'M0 .76 Q-.46 .43 -.54 .014 L0 .39 L.53 .19Z','#65894b');
  } else {
    const full=type==='rose'||type==='ball';
    const count=({rose:6,ball:9,daisy:11,aster:9,star:6,cherry:5,orchid:5})[type];
    const breadth=({rose:.87,ball:.41,daisy:.266,aster:.292,star:.41,cherry:.64,orchid:.61})[type];
    c.rotate(salt);
    for(let j=0;j<(full ? 4 : type==='aster' ? 2 : 1);j++) {
      const t=1-j*.183;
      c.rotate(.4);
      for(let i=0;i<count;i++) {
        c.rotate(TAU/count);
        c.save();
        c.scale(t,breadth*t);
        const path=type==='cherry'
          ? 'M0 0 C.4 -1.47 1.25 -.75 .91 0 C1.25 .77 .42 1.53 0 0Z'
          : 'M0 0 C.41 -1.32 1 -.86 1 0 C.96 .82 .431 1.08 0 0Z';
        draw(c,path,wash(c,0,-.26,.986,.39,shade,color,lit),'#fff7d967',.028);
        draw(c,'M.06 0 Q.31 -.06 .76 0',null,'#fffadd84',.022);
        c.restore();
      }
    }
    dot(c,0,0,full ? .115 : .218,full || type==='aster' ? shade : '#eaa438','#ffd988',.02);
  }
  c.restore();
}

// Flaps have a second inner edge, hand-pressed ridges and a narrow foil rule.
function wrapping(c,d) {
  const [left,right,lining,light]=d.paper;
  const base=samples(76,v=>[(2*v-1)*(54+172*d.flare),belt+unit*d.hem*hem(v,1,d)]);
  draw(c,trace([[47,belt-12],[-47,belt-9],...base],true),
    wash(c,-87,belt,89,belt,tint(left,-.5),left,right,tint(right,-.55),left),d.trim,1.6);
  for(const layer of [true,false]) for (const side of [-1,1]) {
    const color=layer ? (side<0 ? lining : light) : side<0 ? left : right;
    const cut=samples(92,t=>{
      const v=t*.96+.04;
      return [side*(v-.245)*(layer ? 461 : 443),origin-unit*neckline(v,side,layer,d)+16];
    });
    const panel=trace([...cut,[side*49,belt+19],[-side*34,belt+19]],true);
    const inks=[-.34,.14,-.15,.063,-.42].map(v=>tint(color,v));
    draw(c,panel,wash(c,0,belt-96,side*241,belt-12,...inks),d.trim,1.54);
    c.save();
    c.clip(panel);
    for (let j=0;j<d.flutes;j++) {
      const i=Math.floor(cut.length*(j+.4)/d.flutes);
      const a=cut[i], b=cut[i+1];
      draw(c,trace([a,b,[14*side,belt]],true),j%2 ? '#1f051f22' : '#fffbef29');
    }
    draw(c,trace(cut.map(([x,y])=>[x,y+11])),null,d.trim,1.52);
    c.restore();
  }
}

function binding(c,d) {
  const pigment=(a,b,x,y)=>wash(c,0,belt,x,y,tint(a,-.38),b,tint(b,.56),a,tint(a,-.32),b);
  for(const side of [-1,1]) {
    const color=side>0 ? d.silk : d.highlight;
    for(let k=0;k<=cords(d);k++) {
      const path=b=>samples(48,u=>project(streamer(side,u,b,1,d,k)));
      if(k || d.id==='blossom') {
        draw(c,trace(path(0)),null,k===1 || d.id==='sunflower' ? d.cord : d.silk,k ? 5 : 10);
      } else {
        draw(c,trace([...path(-1),...path(1).reverse()],true),
          pigment(color,d.highlight,side*136,belt+236),d.cord,1.42);
        draw(c,trace(path(-.74)),null,'#fff8cb79',1.8);
      }
    }
    for(const tier of [null,...tiers(d)]) {
      const col=tier ? tier[4] : color;
      const path=trace(samples(60,u=>project(loop(u,side,1,d,tier))));
      const w=31*(tier ? tier[3] : d.width);
      draw(c,path,null,tint(col,-.55),w+3);
      draw(c,path,null,pigment(col,tint(col,.19),side*145,belt-57),w);
      draw(c,path,null,'#fffbef7d',w*.11);
    }
  }
  const mid=belt+3;
  dot(c,0,mid,29,pigment(d.silk,d.highlight,23,mid+7),d.cord,2);
  if (d.id==='blossom'||d.id==='lotus'||d.id==='dahlia') {
    for(let i=0;i<6;i++)dot(c,18*cos(TAU*i/6),mid+18*sin(TAU*i/6),11,d.cord);
  }
  dot(c,0,mid,14,d.jewel,d.cord,3);
  dot(c,-4,mid-6,3.5,'#fff5d6');
}

function render(c,specimen,d,scale) {
  const { stems,blades,heads }=botanicalPlan(specimen);
  const [a,b,lining,light]=d.paper;
  draw(c,'M-330 371 L-249 218 L-149 290 L93 166 L279 346 L69 659 L-48 634Z',
    wash(c,-272,228,310,451,a,b,a),d.trim,2);
  draw(c,'M-313 323 L-197 287 L-143 215 L37 287 L213 208 L320 377 L25 636 L-62 646Z',
    wash(c,-300,293,280,392,light,lining,light,tint(lining,-.44)));
  for(const {path,r,tint:color} of stems) {
    const [p,b,c1,end]=path.map(project);
    const line=new Path2D();
    line.moveTo(...p);
    line.bezierCurveTo(...b,...c1,...end);
    draw(c,line,null,color,Math.max(1.45,r*unit*1.75));
  }
  for (const item of blades) if(item.p[2]<.26)leaf(c,item);
  for (const item of heads) if(item.p[2]<.23)floret(c,item);

  const head=document.createElement('canvas');
  head.width=head.height=Math.ceil(465*scale);
  paintFallback(head,specimen,0,1);
  c.save();
  c.shadowBlur=16*scale;
  c.shadowOffsetY=9*scale;
  c.shadowColor='#07112ec0';
  c.drawImage(head,-232.5,22,465,465);
  c.restore();

  for (const item of blades) if(item.p[2]>=.26)leaf(c,item);
  for (const item of heads) if(item.p[2]>=.23)floret(c,item);
  wrapping(c,d);
  binding(c,d);
}

// Cache only this specimen. A drag turns one bitmap. Prints are drawn
// independently at full resolution, without retaining a second large canvas.
export function paintPlate(c,specimen,angle,scale) {
  let plate=cache.get(specimen);
  const w=Math.max(1,Math.ceil(800*scale));
  if(!plate || plate.width<w) {
    plate=document.createElement('canvas');
    plate.width=w;
    plate.height=Math.ceil(1000*scale);
    const ink=plate.getContext('2d');
    ink.lineCap=ink.lineJoin='round';
    ink.scale(scale,scale);
    ink.translate(400,0);
    render(ink,specimen,designFor(specimen.variety),scale);
    if(w<1300) cache.set(specimen,plate);
  }
  c.save();
  c.translate(0,500);
  c.rotate(angle*.68);
  c.drawImage(plate,-400,-500,800,1000);
  c.restore();
}
