import { varieties } from './varieties.js';

// Five slots fit the filmstrip. Three decorative copies on each end let the
// user swipe across the seam while keeping just nine keyboard choices.
export function makePicker(container, host, onChange) {
  const rail = container.querySelector('.flowers');
  const caption = container.querySelector('.variety-name');
  const count = container.querySelector('.variety-count');
  const n = varieties.length, copies = 3;
  const wrap = i => (i % n + n) % n;
  const buttons = [];
  let selected = 0, timer, target, wheel = 0, lastWheel = 0;
  const active = () => ['home','result'].includes(document.body.dataset.view) && rail.clientWidth > 0;

  for (let slot = -copies; slot < n + copies; slot++) {
    const index = wrap(slot);
    const { id, title } = varieties[index];
    const copy = index !== slot;
    const item = document.createElement(copy ? 'span' : 'button');
    item.className = 'variety';
    item.dataset.slot = slot;
    item.title = title;
    item.style.setProperty('--offset', (index / (n - 1)) * 100 + '%');
    if (copy) item.setAttribute('aria-hidden', 'true');
    else {
      item.type = 'button';
      item.setAttribute('role', 'radio');
      item.setAttribute('aria-label', title);
      item.dataset.variety = id;
      buttons.push(item);
    }
    rail.append(item);
  }

  function paint() {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-checked', String(i === selected));
      button.tabIndex = i === selected ? 0 : -1;
    });
    caption.textContent = varieties[selected].title;
    count.textContent = String(selected + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
  }

  function center(index, animate) {
    clearTimeout(timer);
    target = index;
    const smooth = animate && document.body.dataset.motion === 'on';
    const left = (index + copies - 2) * rail.clientWidth / 5;
    rail.scrollTo({ left, behavior: smooth ? 'smooth' : 'instant' });
  }
  function choose(index, focus = false, animate = true) {
    if (!active()) return;
    const next = wrap(index);
    const changed = selected !== next;
    selected = next;
    paint();
    if (focus) buttons[next].focus({ preventScroll: true });
    // A seamless wrap lands on the matching original, never a long reverse scroll.
    center(next, animate && next === index);
    if (changed) onChange(varieties[next].id);
  }
  function settle() {
    clearTimeout(timer);
    if (!active()) return;
    const index = Math.round(rail.scrollLeft * 5 / rail.clientWidth) + 2 - copies;
    if (target != null && index !== target) return;
    target = null;
    if (index !== selected) choose(index, rail.contains(document.activeElement), false);
  }
  function manualScroll() {
    target = null;
  }

  rail.addEventListener('pointerdown', manualScroll, { passive: true });
  rail.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(settle, 125);
  }, { passive: true });
  rail.addEventListener('scrollend', settle);
  rail.addEventListener('click', event => {
    const item = event.target.closest('[data-slot]');
    if (item) choose(Number(item.dataset.slot), true);
  });
  rail.addEventListener('keydown', event => {
    const index = { ArrowLeft: selected - 1, ArrowUp: selected - 1,
      ArrowRight: selected + 1, ArrowDown: selected + 1, Home: 0, End: n - 1 }[event.key];
    if (typeof index !== 'number') return;
    event.preventDefault();
    choose(index, true);
  });
  function wheelStep(event) {
    if (event.ctrlKey || !active()) return;
    if (event.currentTarget === host && document.documentElement.scrollHeight > innerHeight + 1) return;
    if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
      if (event.currentTarget === rail) manualScroll();
      return;
    }
    const delta = event.deltaY * (event.deltaMode ? 32 : 1);
    if (event.timeStamp - lastWheel > 180 || Math.sign(delta) !== Math.sign(wheel)) wheel = 0;
    lastWheel = event.timeStamp;
    event.preventDefault();
    wheel += delta;
    if (Math.abs(wheel) >= 48) {
      choose(selected + Math.sign(wheel), rail.contains(document.activeElement));
      wheel = 0;
    }
  }
  rail.addEventListener('wheel', wheelStep, { passive: false });
  host.addEventListener('wheel', wheelStep, { passive: false });
  container.querySelector('.previous').onclick = () => choose(selected - 1);
  container.querySelector('.next').onclick = () => choose(selected + 1);

  function align() {
    if (active()) center(selected, false);
  }
  paint();
  align();
  new ResizeObserver(align).observe(rail);
  return {
    align,
    select(id) {
      const index = varieties.findIndex(item => item.id === id);
      if (index >= 0) {
        selected = index;
        paint();
        align();
      }
    },
    selection() {
      // If Bloom or Save follows a swipe before scrollend, use the visible flower.
      if (target == null) settle();
      return varieties[selected].id;
    },
  };
}
