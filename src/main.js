import { makePicker } from './picker.js';
import { createStage } from './stage.js';
import { cleanName, letters, specimenFor, validationMessage } from './specimen.js';
import { makePrint } from './print.js';

const get = id => document.getElementById(id);
const form = document.querySelector('form');
const input = get('name');
const host = get('stage');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const examples = ['Iris', 'Jasmine', 'Noor', 'Lily', 'Mira', 'Ayla', 'Florence', 'Amara', 'Theo', 'Maya', 'Vera', 'Lyra'];

let current = specimenFor('Luna');
let motion = !preference.matches;
let stage, picker, entrance;

function view(next) {
  document.body.dataset.view = next;
  document.querySelector('meta[name="theme-color"]').content = next === 'growing' ? '#000000' : '#100b16';
  get('home').hidden = next !== 'home';
  get('growing').hidden = next !== 'growing';
  // Reserve the exact result layout during the pan back, including long
  // names. Its content remains invisible and inert until the final frame.
  get('result').hidden = next === 'home';
  get('result').inert = next === 'growing';
  const before = next === 'home' ? form : document.querySelector('.result-actions');
  if (before.previousElementSibling !== get('picker')) before.before(get('picker'));
  if (next !== 'growing') picker.align();
  get('controls').hidden = next === 'growing';
  host.tabIndex = next === 'growing' ? -1 : 0;
  if (next !== 'home') get(next).querySelector('h1').focus({ preventScroll: true });
}

function describe(includeLabel = true) {
  const noun = current.layers === 1 ? ' layer' : ' layers';
  const counts = current.petals * current.layers + ' petals · ' + current.layers + noun;
  return includeLabel ? current.label + ' · ' + counts : counts;
}

function updateDescription() {
  get('description').textContent = describe(current.variety === 'signature');
}

function prepareResult() {
  const title = get('dedication');
  title.textContent = current.name;
  const count = letters(current.name).length;
  title.className = count > 16 ? 'longer' : count > 8 ? 'long' : '';
  updateDescription();
}

function present() {
  get('status').textContent = 'Flower ready. ' + describe() + '.';
  view('result');
}

function describeArt() {
  document.documentElement.style.setProperty('--base', current.palette.base);
  document.documentElement.style.setProperty('--light', current.palette.light);
  host.setAttribute('aria-label', current.name + ' — ' + describe() + '. Use the arrow keys to rotate and Home to reset.');
}

function fallback() {
  document.body.dataset.motion = 'off';
  get('motion').hidden = true;
  get('replay').hidden = true;
  get('motion-info').textContent = 'This browser is showing a still illustration. Use the left and right arrows to rotate the flower.';
}

function changeMotion(enable) {
  motion = enable && stage.is3D;
  document.body.dataset.motion = motion ? 'on' : 'off';
  if (!motion) entrance?.cancel();
  stage.setMotion(motion);
  const text = motion ? 'Pause motion' : 'Enable motion';
  get('motion').setAttribute('aria-label', text);
  get('motion').title = text;
  get('motion').querySelector('use').setAttribute('href', motion ? '#pause' : '#play');
  get('replay').hidden = !motion;
}

function toggleReset(show) {
  get('rotate-help').hidden = show;
  get('reset').hidden = !show;
}

function changeFlower(variety) {
  if (document.body.dataset.view === 'growing') return;
  current = specimenFor(current.name, variety);
  toggleReset(false);
  get('save-status').textContent = '';
  describeArt();
  stage.show(current, false);
  if (document.body.dataset.view === 'result') updateDescription();
  entrance?.cancel();
  if (motion) {
    entrance = host.querySelector('canvas').animate(
      [{ opacity: .48, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }],
      { duration: 240, easing: 'cubic-bezier(.17,.78,.24,1)' });
  }
}

function grow(name) {
  const error = validationMessage(name);
  get('error').textContent = error;
  if (error) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  current = specimenFor(name, picker.selection());
  prepareResult();
  entrance?.cancel();
  input.blur();
  get('save-status').textContent = '';
  toggleReset(false);
  describeArt();
  if (stage.show(current, motion)) {
    get('status').textContent = 'Repeated shots of ' + current.name + ' are building the flower. Tap or press Escape to skip.';
    view('growing');
  } else present();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (stage) grow(input.value);
});
input.addEventListener('input', () => {
  input.removeAttribute('aria-invalid');
  get('error').textContent = '';
});
get('surprise').onclick = () => {
  const choices = examples.filter(name => name !== current.name);
  input.value = choices[Math.floor(Math.random() * choices.length)];
  input.dispatchEvent(new Event('input'));
  grow(input.value);
};
get('again').onclick = () => {
  view('home');
  input.focus();
  input.select();
};
get('skip').onclick = () => stage.finish();
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.dataset.view === 'growing') stage.finish();
});
get('replay').onclick = () => grow(current.name);
get('about').onclick = () => get('about-dialog').showModal();
get('close-about').onclick = () => get('about-dialog').close();
get('about-dialog').addEventListener('close', () => get('about').focus({ preventScroll: true }));
get('about-dialog').addEventListener('click', event => {
  if (event.target !== event.currentTarget) return;
  const rect = event.currentTarget.getBoundingClientRect();
  if (event.clientX < rect.x || event.clientX > rect.right ||
      event.clientY < rect.y || event.clientY > rect.bottom) event.currentTarget.close();
});
get('save').onclick = async () => {
  const button = get('save');
  picker.selection(); // Settle an in-progress swipe before capturing the frame.
  const selected = current;
  try {
    button.disabled = true;
    button.querySelector('span').textContent = 'Preparing…';
    get('save-status').textContent = '';
    const png = await makePrint(stage.capture(), selected);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(png);
    const filename = cleanName(selected.name).replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    const suffix = selected.variety === 'signature' ? '' : '-' + selected.variety;
    link.download = 'Glyphbloom-' + (Array.from(filename).slice(0, 45).join('') || selected.label) + suffix + '.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } catch {
    get('save-status').textContent = 'Couldn’t create your print. Please try saving again.';
  } finally {
    button.querySelector('span').textContent = 'Save flower';
    button.disabled = false;
  }
};

async function start() {
  describeArt();
  stage = await createStage(host, current, present, fallback);
  changeMotion(motion);
  get('picker').hidden = false;
  picker = makePicker(get('picker'), host, changeFlower);
  preference.addEventListener('change', event => changeMotion(!event.matches));
  get('motion').onclick = () => changeMotion(!motion);
  get('left').onclick = () => { stage.rotate(-.36); toggleReset(true); };
  get('right').onclick = () => { stage.rotate(.36); toggleReset(true); };
  get('reset').onclick = () => { stage.reset(); toggleReset(false); host.focus({ preventScroll: true }); };
  host.addEventListener('pointermove', e => { if (e.buttons && host.hasPointerCapture(e.pointerId)) toggleReset(true); });
  host.addEventListener('keydown', e => {
    if (e.key.startsWith('Arrow')) toggleReset(true);
    else if (e.key === 'Home' || e.key === 'Enter') toggleReset(false);
  });
  get('submit').disabled = get('surprise').disabled = false;
}
start();
