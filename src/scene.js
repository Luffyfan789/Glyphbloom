import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { makeFlower } from './silk.js';
import { makeStreams } from './particles.js';
import { makeDust } from './dust.js';

const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => x * x * (3 - 2 * x);
function discard(node) {
  if (!node) return;
  node.removeFromParent();
  node.traverse(child => {
    child.material?.dispose();
    child.geometry?.dispose();
  });
}

export function createScene(canvas, context) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  const scene = new Scene();
  const pixels = { value: 1 }, time = { value: 0 };
  let bloom, previous, streams, dust;
  camera.position.z = 4.4;

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // The flower fills the shorter edge, even on a landscape phone.
    camera.fov = 360 / Math.PI * Math.atan(1.205 / camera.position.z / Math.min(1, camera.aspect));
    camera.updateProjectionMatrix();
    pixels.value = Math.min(width, height) / 760;
  }

  function setFlower(specimen, animate) {
    discard(previous?.group);
    discard(streams?.group);
    const old = bloom;
    bloom = makeFlower(specimen);
    scene.add(bloom.group);
    previous = animate ? old : null;
    if (!animate) discard(old?.group);
    streams = animate ? makeStreams(specimen, bloom.surface, bloom.growth, pixels, canvas.clientWidth < 560) : null;
    if (streams) bloom.group.add(streams.group);
    discard(dust?.field);
    dust = makeDust(specimen, pixels, time);
    scene.add(dust.field);
  }

  function draw({ elapsed, clock, turn, tilt, animated }) {
    if (!bloom) return;
    time.value = clock;
    if (previous) {
      const fade = clamp(elapsed / .55);
      previous.growth.value = 1 - fade;
      previous.group.scale.setScalar(1 - ease(fade));
      if (fade === 1) {
        discard(previous.group);
        previous = null;
      }
    }
    const bloomTime = clamp((elapsed - 2.47) / 1.96);
    const unfolding = 1 - ease(bloomTime);
    bloom.growth.value = bloomTime;
    bloom.arrival.value = Math.min(1.3, (elapsed - 3.61) / .98);
    bloom.group.position.set(0, -.16 * unfolding, -.4 * unfolding);
    const drift = animated ? .1 * Math.sin(clock * .38) : 0;
    const rock = animated ? .075 * Math.sin(clock * .47) : 0;
    bloom.group.rotation.set(-.44 + tilt + rock, -.30 + turn + drift, .14 - .69 * unfolding + drift*.5, 'YXZ');
    if (streams) {
      streams.elapsed.value = elapsed;
      if (elapsed >= 5.05) {
        discard(streams.group);
        streams = null;
      }
    }
    dust.suction.value = ease(clamp((elapsed - .43) / 2.16)) * (1 - ease(clamp((elapsed - 2.59) / 1.59)));
    renderer.render(scene, camera);
  }

  function capture() {
    const { width, height } = canvas;
    const copy = document.createElement('canvas');
    copy.width = copy.height = 1800;
    try {
      resize(1800, 1800);
      renderer.render(scene, camera);
      copy.getContext('2d').drawImage(canvas, 0, 0);
      return copy;
    } finally {
      resize(width, height);
      renderer.render(scene, camera);
    }
  }

  function dispose() {
    discard(previous?.group);
    discard(bloom?.group);
    discard(dust?.field);
    renderer.dispose();
  }
  return { resize, setFlower, draw, capture, dispose };
}
