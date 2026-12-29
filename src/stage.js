import { createIllustration, paintFallback } from './fallback.js';
import { inscription, paintKeepsake } from './keepsake.js';
import { filmLength } from './atelier/choreography.js';
import { duration, returnAt } from './volley.js';

const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

export async function createStage(host, initial, onFinish, onFallback) {
  let canvas = document.createElement('canvas');
  let scene, illustration, observer, frame, last = 0, active = false, motion = false, drag;
  let specimen = initial, cinema = false, end = duration;
  let slowFrames = 0, economical = false;
  const state = { elapsed: duration, clock: 0, turn: 0, tilt: 0, animated: false, frame: null };
  host.replaceChildren(canvas);

  function draw() {
    if (active && !cinema && scene && state.elapsed >= returnAt) {
      // The normal viewer retains its layout even when its canvas fills the
      // viewport. Re-read it for the short return trip in case the user scrolled.
      const box = host.getBoundingClientRect();
      const view = canvas.getBoundingClientRect();
      state.frame = {
        x: .5 - (box.left + box.width / 2 - view.left) / view.width,
        y: .5 - (box.top + box.height / 2 - view.top) / view.height,
        scale: Math.min(box.width,box.height) / Math.min(view.width,view.height),
      };
    }
    if (scene) {
      try { scene.draw(state); }
      catch { useFallback(); }
    } else if (cinema) paintKeepsake(canvas,specimen,{ angle: state.turn });
    else illustration(specimen, state.turn);
  }

  function resize() {
    const w = Math.max(1,canvas.clientWidth), h = Math.max(1,canvas.clientHeight);
    const scale = Math.min(2, window.devicePixelRatio || 1, (economical && active && cinema ? 1040 : 1550) / Math.max(w,h));
    const width = Math.max(1, Math.round(w * scale));
    const height = Math.max(1, Math.round(h * scale));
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
    // Keep the resting portrait economical without slowing down a replay.
    if (cinema && !active && now-last < 32) return schedule();
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    if (!drag) state.clock += dt;
    if (active) {
      state.elapsed = Math.min(end, state.elapsed + dt);
      if (state.elapsed === end) return finish();
      if (cinema && !economical) {
        slowFrames = Math.max(0, slowFrames + (dt > .045 ? 1 : -1));
        if (slowFrames > 13) {
          economical = true;
          resize();
          return schedule();
        }
      }
    }
    draw();
    schedule();
  }
  function finish() {
    const pending = active;
    active = false;
    state.frame = null;
    state.elapsed = end;
    host.classList.remove('creating');
    if (pending) {
      onFinish();
      resize();
    } else draw();
    schedule();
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
    if (illustration) return;
    if (scene) observer?.unobserve(canvas);
    scene?.dispose();
    scene = null;
    canvas = document.createElement('canvas');
    host.replaceChildren(canvas);
    host.classList.remove('creating');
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
  observer = new ResizeObserver(resize);
  observer.observe(host);
  if (scene) observer.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = last = 0;
    } else schedule();
  });

  function show(next, play, bouquet = false) {
    specimen = next;
    cinema = bouquet;
    end = cinema ? filmLength : duration;
    slowFrames = 0;
    host.classList.toggle('presenting', cinema);
    active = Boolean(play && scene && motion);
    Object.assign(state, { elapsed: active ? 0 : end, turn: 0, tilt: 0, clock: 0, frame: null });
    drag = null;
    host.classList.toggle('creating', active);
    try { scene?.setFlower(specimen, active, cinema); }
    catch { useFallback(); }
    resize();
    schedule();
    return active;
  }
  function rotate(horizontal, vertical = 0) {
    if (active) return;
    if (cinema) {
      const limit = scene ? .62 : .135;
      state.turn = clamp(state.turn + (horizontal || (!scene ? vertical : 0)), -limit, limit);
      state.tilt = clamp(state.tilt + vertical,-.255,.255);
    } else {
      state.turn += (scene || horizontal) ? horizontal : vertical;
      if (scene) state.tilt = clamp(state.tilt + vertical, -.9, 1.35);
    }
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
    if (scene) {
      try {
        const canvas = scene.capture();
        if (cinema) inscription(canvas.getContext('2d'),specimen.name);
        return canvas;
      } catch {
        // A device may allow a small live frame but no large drawing buffer.
      }
    }
    const artwork = document.createElement('canvas');
    if (cinema) {
      paintKeepsake(artwork,specimen,{angle:clamp(state.turn,-.135,.135),paper:true});
      return artwork;
    }
    artwork.width = artwork.height = 1800;
    paintFallback(artwork, specimen, state.turn);
    return artwork;
  }
  return { setMotion, show, rotate, reset, capture, finish, get is3D() { return !!scene; } };
}
