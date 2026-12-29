import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { makeAtelier } from './atelier/atelier.js';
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
  let bloom, streams, dust, pitch, yaw, studio, lastFrame;
  let shaderFailed = false;
  renderer.debug.onShaderError = () => { shaderFailed = true; };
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

  function clearFlower() {
    clearStreams();
    discard(bloom?.group);
    discard(dust?.field);
    discard(studio?.root);
    discard(studio?.wall);
    studio?.texture.dispose();
    studio = dust = bloom = null;
  }
  function setFlower(specimen, animate, cinema = false) {
    clearFlower();
    // The lily's recurved tips and the inner walls of the rose read best
    // from a slightly higher viewpoint. Preserve a consistent reset pose.
    const frontal = specimen.variety === 'lily' || specimen.variety === 'rose';
    pitch = frontal ? -.26 : -.44;
    yaw = frontal ? -.17 : -.30;
    bloom = makeFlower(specimen);
    if (cinema) {
      studio = makeAtelier(specimen,canvas.clientWidth < 560);
      scene.add(studio.root,studio.wall);
    }
    (studio?.root ?? scene).add(bloom.group);
    if (animate) {
      streams = makeStreams(specimen, bloom, pixels, canvas.clientWidth < 560);
      bloom.group.add(streams.group);
    }
    dust = makeDust(specimen, pixels, time, cinema);
    scene.add(dust.field);
  }

  function draw(state) {
    if (!bloom) return;
    lastFrame = state;
    const { elapsed, clock, turn, tilt, animated, frame } = state;
    time.value = clock;
    bloom.elapsed.value = elapsed;
    dust.field.visible = elapsed >= duration;
    if (studio && elapsed > .16 && elapsed < returnAt) studio.prime();
    const drift = animated ? .1 * Math.sin(clock * .38) : 0;
    const rock = animated ? .075 * Math.sin(clock * .47) : 0;
    bloom.group.rotation.set(pitch + (studio ? 0 : tilt) + rock,
      yaw + (studio ? 0 : turn) + drift, .14 + drift*.5, 'YXZ');
    if (elapsed >= returnAt) clearStreams();

    // Once all grains have settled, pan the finished blossom back into the
    // regular viewer. The camera is centered for the entire firing sequence.
    if (studio && elapsed >= returnAt) {
      studio.frame(elapsed - returnAt,camera.aspect,animated ? clock : 0,turn,tilt,bloom.group);
    } else if (frame && elapsed >= returnAt) {
      const t = Math.min(1, (elapsed - returnAt) / (duration - returnAt));
      const amount = t * t * (3 - 2 * t);
      const { width, height } = canvas;
      camera.zoom = 1 + (frame.scale - 1) * amount;
      camera.setViewOffset(width, height, frame.x * width * amount, frame.y * height * amount, width, height);
    }
    renderer.render(scene, camera);
    if (shaderFailed || context.isContextLost()) throw new Error('WebGL unavailable');
  }

  function capture() {
    const { width, height } = canvas;
    const copy = document.createElement('canvas');
    copy.width = 1800;
    copy.height = studio ? 2250 : 1800;
    try {
      resize(copy.width,copy.height);
      if (studio) {
        camera.zoom = .95;
        camera.updateProjectionMatrix();
      }
      draw(lastFrame);
      copy.getContext('2d').drawImage(canvas, 0, 0);
      return copy;
    } finally {
      resize(width, height);
      draw(lastFrame);
    }
  }

  function dispose() {
    clearFlower();
    renderer.dispose();
  }
  return { resize, setFlower, draw, capture, dispose };
}
