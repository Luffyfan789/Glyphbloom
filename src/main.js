import { designFor } from './atelier/collection.js';
import { readGift, giftLink, fitName } from './gift.js';
import { makePicker } from './picker.js';
import { createStage } from './stage.js';
import { cleanName, letters, specimenFor, validationMessage } from './specimen.js';
import { makePrint } from './print.js';

const get = id => document.getElementById(id);
const form = document.querySelector('form');
const input = get('name');
const cinema = !new URLSearchParams(location.search).has('classic');
const menu = get('gift-menu');
const heading = get('gift').querySelector('h1');
const host = get('stage');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const examples = ['Iris', 'Jasmine', 'Noor', 'Lily', 'Mira', 'Ayla', 'Florence', 'Amara', 'Theo', 'Maya', 'Vera', 'Lyra'];

let current = specimenFor('Luna');
let motion = !preference.matches;
let stage, picker, entrance;

function view(next) {
  document.body.dataset.view = next;
  document.querySelector('meta[name="theme-color"]').content = next === 'growing' ? '#000000' : '#100b16';
  const gift = next === 'gift';
  if (gift) document.querySelector('meta[name="theme-color"]').content = '#050a0e';
  get('gift').hidden = !gift;
  get('home').hidden = next !== 'home';
  get('growing').hidden = next !== 'growing';
  // Reserve the exact result layout during the pan back, including long
  // names. Its content remains invisible and inert until the final frame.
  get('result').hidden = cinema || next === 'home';
  get('result').inert = next === 'growing';
  const before = cinema || next === 'home' ? form : document.querySelector('.result-actions');
  if (before.previousElementSibling !== get('picker')) before.before(get('picker'));
  if (next === 'home' || next === 'result') picker.align();
  get('controls').hidden = next === 'growing' || gift;
  host.setAttribute('aria-describedby', gift ? 'gift-help' : 'rotate-help');
  if (gift) {
    fitName(heading);
    document.fonts.ready.then(() => fitName(heading));
  }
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
  get('recipient').textContent = current.name;
  get('gift-link').value = '';
  if (cinema) return;
  const title = get('dedication');
  title.textContent = current.name;
  const count = letters(current.name).length;
  title.className = count > 16 ? 'longer' : count > 8 ? 'long' : '';
  updateDescription();
}

function present() {
  get('status').textContent = (cinema ? 'Bouquet ready. ' : 'Flower ready. ') + describe() + '.';
  if (cinema) host.setAttribute('aria-label', 'Bouquet for ' + current.name + ' with a ' + current.label + ' centerpiece, ' + designFor(current.variety).description + '.');
  view(cinema ? 'gift' : 'result');
}

function describeArt() {
  document.documentElement.style.setProperty('--base', current.palette.base);
  document.documentElement.style.setProperty('--light', current.palette.light);
  host.setAttribute('aria-label', current.name + ' — ' + describe() + '. Use the arrow keys to rotate and Home to reset.');
}

function fallback() {
  motion = false;
  document.body.dataset.motion = 'off';
  get('play-gift').hidden = get('gift-motion').hidden = true;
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
  get('replay').hidden = get('play-gift').hidden = !motion;
  get('gift-motion').querySelector('span').textContent = text;
  get('gift-motion').querySelector('use').setAttribute('href', motion ? '#pause' : '#play');
}

function toggleReset(show) {
  get('rotate-help').hidden = show;
  get('reset').hidden = !show;
}

function changeFlower(variety) {
  if (!['home','result'].includes(document.body.dataset.view)) return;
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

function grow(name, variety) {
  const error = validationMessage(name);
  get('error').textContent = error;
  if (error) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  current = specimenFor(name, variety || picker.selection());
  prepareResult();
  entrance?.cancel();
  input.blur();
  get('save-status').textContent = '';
  toggleReset(false);
  describeArt();
  if (stage.show(current, motion, cinema)) {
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
get('again').onclick = get('new-gift').onclick = () => {
  if (menu.open) menu.close();
  if (cinema && readGift(location.hash)) history.replaceState(null,'',location.pathname + location.search);
  view('home');
  if (cinema) {
    describeArt();
    stage.show(current,false);
    picker.select(current.variety);
  }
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
get('save').onclick = get('print-gift').onclick = async event => {
  const button = event.currentTarget;
  const status = get(cinema ? 'gift-status' : 'save-status');
  if (!cinema) picker.selection(); // Settle an in-progress swipe before capturing the frame.
  const selected = current;
  try {
    button.disabled = true;
    button.querySelector('span').textContent = 'Preparing…';
    status.textContent = '';
    let png;
    if (cinema) {
      await Promise.allSettled([document.fonts.load('italic 400 181px "Instrument Serif"', 'For ' + selected.name)]);
      if (current !== selected || document.body.dataset.view !== 'gift') return;
      const artwork = stage.capture();
      png = await new Promise(resolve => artwork.toBlob(resolve,'image/png'));
      if (!png) throw new Error('PNG encoding failed');
    } else png = await makePrint(stage.capture(), selected);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(png);
    const filename = cleanName(selected.name).replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    const suffix = (selected.variety === 'signature' ? '' : '-' + selected.variety) + (cinema ? '-bouquet' : '');
    link.download = 'Glyphbloom-' + (Array.from(filename).slice(0, 45).join('') || selected.label) + suffix + '.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } catch {
    status.textContent = 'Couldn’t create your print. Please try saving again.';
  } finally {
    button.querySelector('span').textContent = cinema ? 'Save bouquet' : 'Save flower';
    button.disabled = false;
  }
};

get('options').onclick = () => {
  get('gift-link').hidden = true;
  get('gift-status').textContent = '';
  menu.showModal();
};
get('close-gift').onclick = () => menu.close();
menu.addEventListener('close', () => {
  if (!menu.open && document.body.dataset.view === 'gift' &&
      document.activeElement !== host) get('options').focus({preventScroll:true});
});
menu.addEventListener('click', e => {
  if (e.target !== menu) return;
  const rect = menu.getBoundingClientRect();
  if (e.clientX < rect.x || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) menu.close();
});
get('play-gift').onclick = () => {
  menu.close();
  grow(current.name,current.variety);
};
get('gift-motion').onclick = () => changeMotion(!motion);
for (const [key,amount] of [['left',-.32],['center',0],['right',.32]]) {
  get('gift-'+key).onclick = () => {
    menu.close();
    if (amount) stage.rotate(amount);
    else stage.reset();
    host.focus({ preventScroll: true });
  };
}
get('copy-gift').onclick = async () => {
  const selected = current;
  const text = giftLink(location.href,selected);
  const field = get('gift-link');
  try {
    await navigator.clipboard.writeText(text);
    if (current === selected && menu.open) get('gift-status').textContent = 'Gift link copied.';
  } catch {
    if (current !== selected || !menu.open) return;
    field.value = text;
    field.hidden = false;
    field.focus();
    field.select();
    get('gift-status').textContent = 'Copy the selected link to share your bouquet.';
  }
};
new ResizeObserver(() => fitName(heading)).observe(heading);

function openGift() {
  const gift = cinema && readGift(location.hash);
  if (!gift) return;
  if (menu.open) menu.close();
  if (get('about-dialog').open) get('about-dialog').close();
  input.value = gift.name;
  picker.select(gift.flower);
  grow(gift.name,gift.flower);
}

async function start() {
  if (!cinema) {
    document.querySelector('#home .intro').textContent = 'Choose a flower. Your name shapes the petals.';
    get('story-info').textContent = 'Enter a name and choose Bloom. Keep browsing to compare flowers or save a personal print.';
    get('edition').href = './';
    get('edition').firstChild.textContent = 'Visit the flower shop ';
  }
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
  window.addEventListener('hashchange',openGift);
  delete document.documentElement.dataset.opening;
  openGift();
}
start();
