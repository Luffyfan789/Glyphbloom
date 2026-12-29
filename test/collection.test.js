import test from 'node:test';
import assert from 'node:assert/strict';
import { Euler, Matrix4, Vector3 } from 'three';
import { varieties } from '../src/varieties.js';
import { specimenFor } from '../src/specimen.js';
import { botanicalPlan } from '../src/atelier/botanical.js';
import { designFor } from '../src/atelier/collection.js';
import { blocking, studioLength } from '../src/atelier/choreography.js';
import { props } from '../src/atelier/studio.js';
import { flex } from '../src/atelier/forms.js';

const ids=varieties.map(v=>v.id);
const matrix=([x,y,z,rx,ry,rz,s])=>new Matrix4()
  .makeRotationFromEuler(new Euler(rx,ry,rz,'YXZ')).scale(new Vector3(s,s,s)).setPosition(x,y,z);

test('each florist has different geometry even before applying the dyes',()=>{
  const shapes=['stem','posy','handL','leftFold','liningR','tailR','bowL'];
  const prints=new Map(shapes.map(key=>[key,new Set()]));
  const patterns=new Set();
  for(const id of ids) {
    const design=designFor(id);
    assert.equal(design.id,id);
    patterns.add(design.pattern);
    const make=props(specimenFor('Luna',id),true);
    for(const key of shapes) {
      const {position}=make[key]();
      const xyz=position.at(-1);
      const sample=Array.from({length:80},(_,k)=>xyz[Math.floor(k*xyz.length/80)].toFixed(4));
      prints.get(key).add(sample.join(','));
    }
  }
  for(const [key,values] of prints) assert.equal(values.size,ids.length,key);
  assert.equal(patterns.size,ids.length);
});

test('both resolutions and the illustrated edition share a deterministic planting plan',()=>{
  for(const id of ids.slice(1)) {
    const plan=botanicalPlan(specimenFor('Luna',id));
    assert.deepEqual(plan,botanicalPlan(specimenFor('  LUNA ',id)));
    assert.notDeepEqual(plan,botanicalPlan(specimenFor('Luan',id)));
    assert.ok(plan.stems.length>6 && plan.blades.length>=8 && plan.heads.length>=4);
    const p=specimenFor('Luna',id);
    for(const mobile of [true,false]) {
      const make=props(p,mobile);
      let vertices=0, faces=0;
      for(const [key,part] of Object.entries(make)) {
        const {position,index,uv,dye}=part();
        const count=position[0].length/3;
        const label=id+' '+key;
        assert.ok(count>0 && position.every(array=>array.length===count*3 && array.every(Number.isFinite)),label);
        assert.ok(dye.length===count*4 && dye.every(Number.isFinite),label);
        assert.ok(uv.length===count*2 && uv.every(Number.isFinite),label);
        assert.ok(index.length%3===0 && index.every(i=>i<count),label);
        vertices+=count;
        faces+=index.length/3;
      }
      assert.ok(vertices < (mobile ? 58000 : 67000),id+' vertex count '+vertices);
      assert.ok(faces < (mobile ? 97000 : 110000),id+' triangles '+faces);
    }
  }
});

// Find a point directly on the animated triangles, independently of the
// parametric surface used to author them. The high pleats are a stress case.
function triangleAt(mesh,u,v,bend) {
  const {uv,index,position}=mesh;
  const px=flex(position,bend,new Float32Array(position[0].length));
  const out=new Vector3(), pt=new Vector3();
  for(let i=0;i<index.length;i+=3) {
    const a=index[i], b=index[i+1], c=index[i+2];
    const x=uv[2*a], y=uv[2*a+1];
    const bx=uv[2*b]-x, by=uv[2*b+1]-y, cx=uv[2*c]-x, cy=uv[2*c+1]-y;
    const d=bx*cy-by*cx;
    const f=((u-x)*cy-(v-y)*cx)/d, g=((v-y)*bx-(u-x)*by)/d;
    if(f<-.00001 || g<-.00001 || f+g>1.00001) continue;
    out.fromArray(px,a*3).multiplyScalar(1-f-g);
    return out.addScaledVector(pt.fromArray(px,b*3),f).addScaledVector(pt.fromArray(px,c*3),g);
  }
  assert.fail('No triangle for this grip');
}

test('the hands track each folded sheet and the moving noses of all nine bows',()=>{
  for(const id of ids) {
    const d=designFor(id), make=props(specimenFor('Iris',id),true);
    for(const [side,sign,fold] of [['L',-1,'leftFold'],['R',1,'rightFold']]) {
      const sheet=make[fold](), ribbon=make['bow'+side]();
      for(const t of [5.28,5.52,5.86,6.12,6.38,6.46,6.58,9.16,9.28,9.61,9.93,10.21]) {
        const {pieces}=blocking(t,.47,0,0,0,d);
        const hand=new Vector3().fromArray(pieces['hand'+side].pose);
        const tying=t>9;
        const item=pieces[tying?'bow'+side:fold];
        const f=item.bend;
        const contact=tying
          ? triangleAt(ribbon,.5,.5,f)
          : triangleAt(sheet,.951-.084*f,.377-.012*sign-.017*f,f)
            .add(new Vector3(-.012*sign,-.018,.046));
        contact.applyMatrix4(matrix(item.pose));
        const error=hand.distanceTo(contact);
        assert.ok(error<(tying ? .081 : .0001),id+' '+side+' '+t+' grip error '+error);
      }
    }
  }
});

test('the turned bouquets leave room on tall phones and above the dedication',()=>{
  const v=new Vector3();
  for(const id of ids) {
    const make=props(specimenFor('Iris',id),true);
    const clouds=['posy','back','leftFold','rightFold','liningL','liningR','tailL','tailR']
      .map(key=>make[key]().position.at(-1));
    let room=1, inscription=1;
    for(const aspect of [.42,.633,1.6]) {
      const caption=Math.min(.906,.45+.82*aspect);
      for(const yaw of [-.62,-.31,0,.31,.62]) for(const pitch of [-.255,-.14,0,.14,.255]) {
        const m=matrix(blocking(studioLength,aspect,2.45,yaw,pitch,designFor(id)).root);
        for(const points of clouds) for(let i=0;i<points.length;i+=3) {
          v.fromArray(points,i).applyMatrix4(m);
          const k=4.4/((4.4-v.z)*2.41*Math.max(1,aspect));
          const y=.5-v.y*k*aspect;
          room=Math.min(room,.5-Math.abs(k*v.x),y);
          inscription=Math.min(inscription,caption-y);
        }
      }
    }
    assert.ok(room>.016,id+' edge clearance '+room);
    assert.ok(inscription>.04,id+' dedication clearance '+inscription);
  }
});
