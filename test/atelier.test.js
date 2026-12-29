import assert from 'node:assert/strict';
import test from 'node:test';
import { Euler, Matrix4, Vector3 } from 'three';
import { performance } from 'node:perf_hooks';
import { specimenFor } from '../src/specimen.js';
import { varieties } from '../src/varieties.js';
import { returnAt } from '../src/volley.js';
import { readGift, giftLink } from '../src/gift.js';
import { hand } from '../src/atelier/hand.js';
import { props } from '../src/atelier/studio.js';
import { flex } from '../src/atelier/forms.js';
import { loop } from '../src/atelier/ribbon.js';
import { waist } from '../src/atelier/paper.js';
import { blocking, filmLength, studioLength } from '../src/atelier/choreography.js';

test('the existing bloom enters the shop without a cut and leaves the frame alone', () => {
  assert.equal(returnAt+studioLength,filmLength);
  for (const aspect of [320/720,390/844,1,1.6,844/390,3.2]) {
    const first = blocking(0,aspect);
    assert.deepEqual(first.pieces,{});
    assert.equal(first.reveal,0);
    const [x,y,z,rx,ry,rz,s] = first.root;
    assert.ok(Math.hypot(x,y+1.05*s,z+.19*s) < 1e-8);
    assert.ok(Math.abs(s*.88-1) < 1e-8);
    assert.deepEqual([rx,ry,rz],[0,0,0]);
    const end = blocking(studioLength,aspect);
    assert.equal(end.reveal,1);
    assert.ok(!end.pieces.handL && !end.pieces.handR);
    for (const key of ['posy','stem','back','leftFold','rightFold','bowL','bowR','knot','tailL','tailR']) {
      assert.ok(end.pieces[key]);
      assert.equal(end.pieces[key].progress,1);
    }
  }
});

test('the two wings and ribbon stay in sequence with the hands', () => {
  const data = blocking(6.28,1);
  assert.ok(data.pieces.leftFold.bend > data.pieces.rightFold.bend);
  assert.ok(!data.pieces.knot);
  for (let f=0; f<=studioLength*60; f++) {
    const t = f/60, {root,pieces} = blocking(t,390/844);
    assert.ok(root.every(Number.isFinite) && root[6]>0);
    for (const { pose, bend, progress } of Object.values(pieces)) {
      assert.ok(pose.every(Number.isFinite) && pose[6]>0);
      assert.ok(progress >= 0 && progress <= 1 && bend >= 0 && bend <= 1);
    }
    if (t < 9.15 || t > 10.3) continue;
    for (const [side,sign] of [['L',-1],['R',1]]) {
      const {pose:p,bend} = pieces['bow'+side];
      const [x,y,z] = loop(.5,sign,bend);
      const [a,b,c] = pieces['hand'+side].pose;
      const error = Math.hypot(a-x*p[6],b-(waist+(y-waist)*p[6]),c-(p[2]+z*p[6]));
      assert.ok(error < .052,'Finger and loop separated at '+t);
    }
  }
});

test('the glove is a single closed surface with paired edges in both poses', () => {
  const {vertices,faces} = hand(), edges = new Map();
  assert.ok(vertices.every(v=>v.every(Number.isFinite)));
  for (const face of faces) {
    assert.equal(new Set(face).size,4);
    face.forEach((a,i) => {
      const b = face[(i+1)%4];
      const edge = Math.min(a,b)*vertices.length+Math.max(a,b);
      const list = edges.get(edge) ?? [];
      list.push(a<b ? 1 : -1);
      edges.set(edge,list);
    });
  }
  for (const pair of edges.values()) {
    assert.equal(pair.length,2);
    assert.equal(pair[0]+pair[1],0);
  }
  assert.equal(vertices.length-edges.size+faces.length,2);
});

test('every prop has finite, indexed geometry within the draw budget', () => {
  const build = {};
  for (const compact of [true,false]) {
    const make = props(specimenFor('Ayla','rose'),compact);
    const time = performance.now();
    let total = 0, triangles = 0;
    for (const [name,create] of Object.entries(make)) {
      const {position,uv,dye,index} = create();
      const n = position[0].length/3;
      assert.ok(n>0 && index.length%3===0 && index.every(i=>i<n));
      assert.equal(uv.length,2*n);
      assert.equal(dye.length,4*n);
      assert.ok([uv,dye,...position].every(array=>array.every(Number.isFinite)),name);
      if (position.length > 1) {
        const dst = new Float32Array(3*n);
        assert.deepEqual(flex(position,.5,dst),position[1]);
        assert.deepEqual(flex(position,1,dst),position[2]);
      }
      total += n;
      triangles += index.length/3;
    }
    assert.ok(Object.keys(make).length<=15);
    assert.ok(total < 67000 && triangles < 110000);
    build[compact?'mobile':'desktop']={total,triangles,ms:Math.round(performance.now()-time)};
  }
  assert.ok(build.mobile.total < build.desktop.total);
  console.log('Florist geometry including validation',build);
});

test('the same dedication reproduces its flowers and foliage', () => {
  const posy = name=>props(specimenFor(name,'lotus'),true).posy();
  const a = posy('Noor');
  assert.deepEqual(a,posy(' noor '));
  assert.notDeepEqual(a.position[0].subarray(0,12),posy('Luna').position[0].subarray(0,12));
});

test('gift fragments preserve the nine varieties and keep the name out of requests', () => {
  for (const {id} of varieties) {
    for (const name of ['Zoë + 月 & 🌙','#1 ? / =','مريم','山田','A'.repeat(32)]) {
      const url = new URL(giftLink('https://example.com/Glyphbloom/?classic#old',specimenFor(name,id)));
      assert.equal(url.pathname,'/Glyphbloom/');
      assert.equal(url.search,'');
      assert.deepEqual(readGift(url.hash),{name,flower:id});
    }
  }
  for (const input of ['','#for=Ana','#for=&flower=rose','#for=Iris&flower=bogus','#for=%zz&flower=rose','#for=A&for=B&flower=rose',
    '#for=%ff&flower=lily','#for=%E2%80%8B&flower=poppy','#for='+'a'.repeat(33)+'&flower=rose']) {
    assert.equal(readGift(input),null);
  }
});

test('turning the bouquet keeps the tall foliage and ribbon clear of the frame', () => {
  const compose = ([x,y,z,a,b,c,s]) => new Matrix4()
    .makeRotationFromEuler(new Euler(a,b,c,'YXZ'))
    .scale(new Vector3(s,s,s)).setPosition(x,y,z);
  const specimen = specimenFor('Iris','lily');
  const make = props(specimen,true);
  const points = ['posy','leftFold','rightFold','liningL','liningR','tailL','tailR']
    .map(key=>make[key]().position.at(-1));
  const v = new Vector3();
  let near = 1;
  for (const aspect of [.42,.64,.8,1,2.16]) {
    const caption = Math.min(.906,.45+.74*aspect);
    for (const yaw of [-.62,0,.62]) for (const pitch of [-.255,0,.255]) {
      const matrix = compose(blocking(studioLength,aspect,2.45,yaw,pitch).root);
      for (const set of points) for (let i=0; i<set.length; i+=3) {
        v.fromArray(set,i).applyMatrix4(matrix);
        const scale = 4.4 / ((4.4-v.z)*2.41*Math.max(1,aspect));
        const y = .5 - v.y*scale*aspect;
        near = Math.min(near,.5-Math.abs(v.x)*scale,y,caption-y);
      }
    }
  }
  assert.ok(near>.018,'The bouquet needs breathing room around its edges');
});
