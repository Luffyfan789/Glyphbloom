import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { makeFlower } from './silk.js';
import { makeStreams } from './particles.js';
import { makeDust } from './dust.js';
import { duration, returnAt } from './volley.js';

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
  let bloom, streams, dust, pitch, yaw;
  camera.position.z = 4.4;

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.zoom = 1;
    camera.fov = 360 / Math.PI * Math.atan(1.205 / camera.position.z / Math.min(1, camera.aspect));
    camera.clearViewOffset();
    pixels.value = Math.min(width, height) / 760;
  }

  function clearStreams() {
    if (!streams) return;
    streams.ink.dispose();
    discard(streams.group);
    streams = null;
  }

  function setFlower(specimen, animate) {
    clearStreams();
    discard(bloom?.group);
    discard(dust?.field);
    // The lily's recurved tips and the inner walls of the rose read best
    // from a slightly higher viewpoint. Preserve a consistent reset pose.
    const frontal = specimen.variety === 'lily' || specimen.variety === 'rose';
    pitch = frontal ? -.26 : -.44;
    yaw = frontal ? -.17 : -.30;
    bloom = makeFlower(specimen);
    scene.add(bloom.group);
    if (animate) {
      streams = makeStreams(specimen, bloom, pixels, canvas.clientWidth < 560);
      bloom.group.add(streams.group);
    }
    dust = makeDust(specimen, pixels, time);
    scene.add(dust.field);
  }

  function draw({ elapsed, clock, turn, tilt, animated, frame }) {
    if (!bloom) return;
    time.value = clock;
    bloom.elapsed.value = elapsed;
    dust.field.visible = elapsed >= duration;
    const drift = animated ? .1 * Math.sin(clock * .38) : 0;
    const rock = animated ? .075 * Math.sin(clock * .47) : 0;
    bloom.group.rotation.set(pitch + tilt + rock, yaw + turn + drift, .14 + drift*.5, 'YXZ');
    if (elapsed >= returnAt) clearStreams();

    // Once all grains have settled, pan the finished blossom back into the
    // regular viewer. The camera is centered for the entire firing sequence.
    if (frame && elapsed >= returnAt) {
      const t = Math.min(1, (elapsed - returnAt) / (duration - returnAt));
      const amount = t * t * (3 - 2 * t);
      const { width, height } = canvas;
      camera.zoom = 1 + (frame.scale - 1) * amount;
      camera.setViewOffset(width, height, frame.x * width * amount, frame.y * height * amount, width, height);
    }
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
    clearStreams();
    discard(bloom?.group);
    discard(dust?.field);
    renderer.dispose();
  }
  return { resize, setFlower, draw, capture, dispose };
}
