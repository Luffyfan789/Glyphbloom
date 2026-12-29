import {
  BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, PlaneGeometry,
  ShaderMaterial, TextureLoader, Vector3,
} from 'three';
import { rgb } from '../silk.js';
import { designFor } from './collection.js';
import { props } from './studio.js';
import { flex } from './forms.js';
import { blocking } from './choreography.js';
import { clothVertex, clothFragment, stageVertex, stageFragment } from './materials.js';

function pose(node, [x,y,z,rx,ry,rz,s]) {
  node.position.set(x,y,z);
  node.rotation.set(rx,ry,rz,'YXZ');
  node.scale.setScalar(s);
}

function makePart({ position, uv, dye, index }, contacts) {
  const geo = new BufferGeometry();
  const xyz = new BufferAttribute(position.length > 1 ? position[0].slice() : position[0],3);
  geo.setAttribute('position',xyz);
  geo.setAttribute('uv',new BufferAttribute(uv,2));
  geo.setAttribute('dye',new BufferAttribute(dye,4));
  geo.setIndex(new BufferAttribute(index,1));
  geo.computeVertexNormals();
  const progress = { value: 1 };
  const mesh = new Mesh(geo, new ShaderMaterial({
    vertexShader: clothVertex, fragmentShader: clothFragment,
    uniforms: { progress, ...contacts }, side: DoubleSide,
  }));
  mesh.frustumCulled = mesh.visible = false;
  let previous = 0;
  function move(state) {
    mesh.visible = Boolean(state);
    if (!state) return;
    pose(mesh,state.pose);
    progress.value = state.progress;
    if (position.length > 1 && previous !== state.bend) {
      flex(position,state.bend,xyz.array);
      xyz.needsUpdate = true;
      geo.computeVertexNormals();
      previous = state.bend;
    }
  }
  return { mesh, move };
}

// Keep the original blossom under the same camera as the florist. At the
// splice point the root transform exactly cancels the stem's attachment.
export function makeAtelier(specimen, compact) {
  const root = new Group();
  const design = designFor(specimen.variety);
  const uniforms = {
    t: { value: 0 }, aspect: { value: 1 }, ready: { value: 0 }, reveal: { value: 0 },
    accent: { value: rgb(specimen.palette.light) }, shop: { value: null },
  };
  const texture = new TextureLoader().load(new URL('atelier.webp', document.baseURI).href,
    () => { uniforms.ready.value = 1; }, undefined,
    () => { uniforms.ready.value = 0; }); // A lit cyclorama also works offline.
  uniforms.shop.value = texture;
  const wall = new Mesh(new PlaneGeometry(2,2), new ShaderMaterial({
    uniforms, vertexShader: stageVertex, fragmentShader: stageFragment,
    depthTest: false, depthWrite: false,
  }));
  wall.renderOrder = -100;
  wall.frustumCulled = wall.visible = false;
  const contacts = { pattern: { value: design.pattern }, pinchL: { value: new Vector3() }, pinchR: { value: new Vector3() } };
  const make = props(specimen,compact), queue = Object.keys(make);
  const parts = new Map();
  function prepare(key) {
    if (!parts.has(key)) {
      const part = makePart(make[key](),contacts);
      root.add(part.mesh);
      parts.set(key,part);
    }
  }
  function prime() {
    // Spread the CPU work across the incoming volley. A skip or still view
    // can also build just the meshes it actually needs on the first draw.
    if (queue.length) prepare(queue.shift());
  }
  function frame(t,aspect,idle,turn,tilt,bloom) {
    const { root: mount, pieces, reveal } = blocking(t,aspect,idle,turn,tilt,design);
    wall.visible = true;
    uniforms.t.value = t;
    uniforms.aspect.value = aspect;
    uniforms.reveal.value = reveal;
    pose(root,mount);
    bloom.position.set(0,1.05,.19);
    bloom.scale.setScalar(.88);
    for (const side of ['L','R']) {
      const grip = contacts['pinch'+side].value;
      const hand = pieces['hand'+side];
      if (hand) grip.fromArray(hand.pose);
      else grip.set(7,7,7);
    }
    for (const key in pieces) prepare(key);
    for (const [key,part] of parts) part.move(pieces[key]);
  }
  return { root, wall, texture, frame, prime };
}
