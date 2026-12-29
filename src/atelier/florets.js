import { botanicalPlan } from './botanical.js';
import { add, blend, fabric, rgb, surface, TAU, unit } from './forms.js';

const { sin,cos,abs,PI,pow }=Math;

function bladeMesh(batch,blade,compact) {
  const { type,p,dir,width,tint,salt }=blade;
  const side=unit([-dir[1],dir[0],.043*sin(salt)]);
  const sword=type==='sword', broad=type==='coin' || type==='ivy';
  const row=type==='fern' ? 7 : type==='oak' ? 14 : sword ? 16 : 10;
  batch.grid(compact ? row : row+4,compact ? 4 : 6,surface.leaf,tint,(u,v)=>{
    const s=sin(u*PI), b=2*v-1;
    let taper=pow(s,broad ? .51 : .83);
    switch(type) {
      case 'sword': taper=pow(s,.77)*(1.56-1.13*u); break;
      case 'ivy': taper*=.81+.34*cos(3.4*PI*u+1.13);break;
      case 'oak': taper*=.86+.19*sin(12*PI*u);break;
      case 'fern': taper*=.94-.51*u;break;
      case 'coin': taper*=1.13;break;
    }
    const arc=(sword ? .93 : .28)*s*sin(salt+1.7*u);
    const a=width*(b*taper+arc);
    const z=width*(.32*abs(b)+b*sin(2.34*u+salt)*.55+.38)*s;
    const q=add(add(p,dir,u),side,a);
    return [q[0],q[1],q[2]+z,.83+.21*u];
  });
}

function sculpt(batch,flower,compact) {
  const {type,p,r,tint,tilt,salt}=flower;
  const c=cos(tilt), s=sin(tilt);
  // Local axes give a seed head its own lean as the posy turns.
  const point=(x,y,z,k=1)=>[p[0]+r*(x*c+y*s),p[1]+r*(y*c-x*s),p[2]+r*z,k];
  const dye=rgb(tint);
  const light=rgb('#ffeed2');
  const dot=(x,y,z,radius,col,sides=5)=>batch.bead(point(x,y,z).slice(0,3),
    [r*radius,r*radius,r*radius],col,sides,compact ? 3 : 4);

  if(type==='grain') {
    batch.grid(compact ? 4 : 6,compact ? 4 : 5,surface.petal,tint,(u,v)=>{
      const a=TAU*v;
      const w=.325*sin(u*PI)**.73*(1.22-u*.58);
      return point(w*cos(a),u*1.49-.66,w*sin(a),.8+.16*cos(a*3));
    });
    return;
  }
  if(type==='pad') {
    // The central depression, radial flutes and a single slit distinguish
    // floating leaves from the conventional folded leaves on other stems.
    batch.grid(8,compact ? 40 : 64,surface.leaf,tint,(u,v)=>{
      const a=.24+v*(TAU-.29)+salt;
      const d=u*(.94+.043*sin(9*a));
      return point(d*cos(a),d*sin(a)*.85,
        .29*u*u+.071*cos(a*12)*u+.28*d*cos(a),.85+.11*sin(a*14));
    });
    dot(0,0,.039,.081,'#b5b66b');
    return;
  }
  if(type==='pod' || type==='plate') {
    const flat=type==='plate';
    batch.grid(9,compact ? 18 : 28,surface.stem,tint,(u,v)=>{
      const a=TAU*v;
      const w=(flat ? .17+.79*u : .69*sin(PI*u)**.61+.33*u)*(1+.052*cos(10*a));
      return point(w*cos(a),1.5*u-.93-w*.43*sin(a),w*sin(a),.62+.56*u);
    });
    batch.grid(6,30,surface.petal,flat ? '#eabd52' : '#ead29b',(u,v)=>{
      const a=v*TAU, w=(flat ? .959 : .638+.081*cos(10*a))*u;
      return point(w*cos(a),.568-w*.43*sin(a)+.083*u*u,w*sin(a),.78+.22*cos(10*a));
    });
    for(let i=0;i<9;i++) {
      const a=i*TAU/9, d=flat ? .679 : .401;
      dot(cos(a)*d,.648-sin(a)*d*.43,sin(a)*d,.095,flat ? '#89572f' : '#ac7d54');
    }
    return;
  }
  if(type==='bud' || type==='lilyBud') {
    const spear=type==='lilyBud';
    for(let k=0;k<5;k++) {
      batch.grid(compact ? 6 : 10,5,surface.petal,k<2 ? '#589149' : tint,(u,v)=>{
        const a=(k*1.2+v*2.46)+u*.63;
        const w=(k<2 ? .693 : 1)*sin(PI*u)**.65*(spear ? .532 : .716);
        const y=k<2 ? u*.93-.61 : u*(spear ? 1.93 : 1.62)-.482;
        return point(w*cos(a),y+.19*sin(v*PI),w*sin(a),.557+.52*u+.17*v);
      });
    }
    return;
  }

  const rings={
    rose:[5,4,1.18],ball:[8,4,.46],daisy:[11,1,.319],orchid:[5,1,.644],
    star:[6,1,.45],cherry:[5,1,.695],aster:[9,2,.395],
  };
  const [petals,layers,breadth]=rings[type];
  const full=type==='rose' || type==='ball';
  const rows=compact ? 4 : type==='cherry' ? 4 : 6;
  const columns=compact || type==='cherry' ? 4 : 6;
  for(let j=0;j<layers;j++) {
    const level=j/Math.max(layers-1,1);
    for(let i=0;i<petals;i++) {
      const angle=TAU*(i+j*.44)/petals+salt;
      const span=(1-.61*level)*(.964+.082*cos(7.12*i+salt));
      const col=blend(dye,light,.056+.179*(.5+.5*sin(salt+2.31*i)));
      batch.grid(rows,columns,surface.petal,col,(u,v)=>{
        const b=v*2-1, f=sin(u*PI);
        const notch=type==='cherry' ? .157*(1-abs(b))*u**5 : 0;
        const arc=angle+u*(type==='rose' ? 1.14 : .161);
        let distance=(u-notch)*span;
        if(type==='rose') distance=span*sin(u*1.94)*.932;
        if(type==='ball') distance=span*(u-.274*u**3);
        const taper=type==='aster' || type==='star' ? .76 : .46;
        const w=b*breadth*span*f**taper*(.68+.42*u);
        const x=cos(arc)*distance-sin(arc)*w;
        const y=sin(arc)*distance+cos(arc)*w;
        const z=full
          ? .24*f+.334*u+.271*level+.166*b*b*f+.116*b*f
          : .146*f+.13*u+.208*b*b*f+.16*level;
        return point(x,y,z+x*.26*sin(salt)+y*.18*cos(salt),.64+.383*u+.07*level);
      });
    }
  }
  if(full) {
    dot(0,0,.69,.127,tint,7);
  } else {
    const honey=type==='daisy' ? '#f3a71e' : type==='aster' ? '#312745' : '#fd9842';
    dot(0,0,.224,type==='daisy' ? .258 : .175,honey,8);
    if((!compact && type!=='cherry' && type!=='daisy') || type==='orchid') {
      for(let i=0;i<6;i++) dot(.143*cos(TAU*i/6),.143*sin(TAU*i/6),.358,.057,'#ffc653',4);
    }
  }
}

// Only the finished batch reaches Three. All the different flower families
// still arrive on the same moving stalk bundle, in one indexed draw.
export function makeBranches(specimen,compact) {
  const {stems,blades,heads}=botanicalPlan(specimen);
  const batch=fabric();
  for(const {path,r,tint} of stems) {
    const twig=r<.012;
    batch.tube(path,u=>r*(1-.37*u),tint,twig ? 3 : 5,twig ? 4 : 12);
  }
  for(const blade of blades) bladeMesh(batch,blade,compact);
  for(const head of heads) sculpt(batch,head,compact);
  return batch.finish();
}
