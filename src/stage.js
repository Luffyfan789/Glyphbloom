import { createIllustration, paintFallback } from './fallback.js';

const duration = 5.08;
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

export async function createStage(host, initial, onFinish, onFallback) {
  let canvas = document.createElement('canvas');
  let scene, illustration, frame, last = 0, active = false, motion = false, drag;
  let specimen = initial;
  const state = { elapsed: duration, clock: 0, turn: 0, tilt: 0, animated: false };
  host.replaceChildren(canvas);

  function draw() {
    if (scene) scene.draw(state);
    else illustration(specimen, state.turn);
  }

  function resize() {
    const scale = Math.min(2, window.devicePixelRatio || 1, 1550 / Math.max(1, host.clientWidth, host.clientHeight));
    const width = Math.max(1, Math.round(host.clientWidth * scale));
    const height = Math.max(1, Math.round(host.clientHeight * scale));
    if (scene) scene.resize(width, height);
    else {
      canvas.width = width;
      canvas.height = height;
    }
    draw();
  }

  function schedule() {
    if (!frame && scene && motion && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    if (!drag) state.clock += dt;
    if (active) {
      state.elapsed = Math.min(duration, state.elapsed + dt);
      if (state.elapsed === duration) return finish();
    }
    draw();
    schedule();
  }
  function finish() {
    const pending = active;
    active = false;
    state.elapsed = duration;
    draw();
    schedule();
    if (pending) onFinish();
  }
  function setMotion(enable) {
    motion = Boolean(enable && scene);
    state.animated = motion;
    if (!motion) {
      cancelAnimationFrame(frame);
      frame = last = 0;
      finish();
    } else schedule();
  }
  function useFallback() {
    scene?.dispose();
    scene = null;
    canvas = document.createElement('canvas');
    host.replaceChildren(canvas);
    host.dataset.renderer = 'canvas';
    illustration = createIllustration(canvas);
    resize();
    setMotion(false);
    onFallback();
  }

  try {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (gl) {
      const { createScene } = await import('./scene.js');
      scene = createScene(canvas, gl);
      scene.setFlower(specimen, false);
      host.dataset.renderer = 'webgl';
      canvas.addEventListener('webglcontextlost', useFallback, { once: true });
    }
  } catch (error) {
    console.warn('Using the illustrated view.', error);
    scene?.dispose();
    scene = null;
  }
  if (!scene) useFallback();
  else resize();
  new ResizeObserver(resize).observe(host);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = last = 0;
    } else schedule();
  });

  function show(next, play) {
    specimen = next;
    active = Boolean(play && scene && motion);
    Object.assign(state, { elapsed: active ? 0 : duration, turn: 0, tilt: 0, clock: 0 });
    drag = null;
    scene?.setFlower(specimen, active);
    draw();
    schedule();
    return active;
  }
  function rotate(horizontal, vertical = 0) {
    if (active) return;
    state.turn += scene || horizontal ? horizontal : vertical;
    if (scene) state.tilt = clamp(state.tilt + vertical, -.9, 1.35);
    draw();
  }
  function reset() {
    if (!active) {
      state.turn = state.tilt = state.clock = 0;
      draw();
    }
  }
  host.addEventListener('pointerdown', e => {
    if (active || !e.isPrimary || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    host.setPointerCapture(e.pointerId);
    host.classList.add('dragging');
  });
  host.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const speed = 4 / Math.max(270, Math.min(host.clientWidth,host.clientHeight));
    rotate((e.clientX - drag.x) * speed, (e.clientY - drag.y) * speed);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  host.addEventListener('lostpointercapture', () => {
    drag = null;
    host.classList.remove('dragging');
  });
  host.addEventListener('keydown', e => {
    if (active) return;
    const movement = {
      ArrowLeft: [-.24], ArrowRight: [.24], ArrowUp: [0, -.2], ArrowDown: [0, .2],
    }[e.key];
    if (movement) rotate(...movement);
    else if (e.key === 'Home' || e.key === 'Enter') reset();
    else return;
    e.preventDefault();
  });

  function capture() {
    if (scene) return scene.capture();
    const artwork = document.createElement('canvas');
    artwork.width = artwork.height = 1800;
    paintFallback(artwork, specimen, state.turn);
    return artwork;
  }
  return { setMotion, show, rotate, reset, capture, finish, get is3D() { return !!scene; } };
}
