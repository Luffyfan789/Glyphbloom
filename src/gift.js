import { cleanName, validationMessage } from './specimen.js';
import { varieties } from './varieties.js';

export function readGift(hash) {
  if (!hash || hash.length > 5500) return null;
  if (/%(?![a-f0-9]{2})/i.test(hash)) return null;
  const args = new URLSearchParams(hash.slice(1));
  if (args.getAll('for').length !== 1 || args.getAll('flower').length !== 1) return null;
  const name = args.get('for');
  const flower = args.get('flower');
  if (!name || name.length > 384 || validationMessage(name) || name.includes('\ufffd')) return null;
  if (!varieties.some(item => item.id === flower)) return null;
  return {name:cleanName(name), flower};
}

export function giftLink(base, specimen) {
  const url = new URL(base);
  url.search = '';
  url.hash = new URLSearchParams({ for: specimen.name, flower: specimen.variety }).toString();
  return url.href;
}

// A name stays an unbroken, bidirectional text run whenever there is room.
// Allow two lines on small screens instead of shrinking a long name to a dot.
export function fitName(heading) {
  if (!heading.clientWidth) return;
  const line = heading.firstElementChild;
  line.style.fontSize = '';
  line.style.whiteSpace = 'nowrap';
  const max = parseFloat(getComputedStyle(heading).fontSize);
  const w = heading.clientWidth, h = heading.clientHeight;
  line.style.maxWidth = 'none';
  line.style.width = 'max-content';
  const natural = line.getBoundingClientRect().width;
  line.style.maxWidth = line.style.width = '';
  const single = max * Math.min(1,.98*w / Math.max(1,natural));
  if (single >= Math.min(23,max*.55)) {
    line.style.fontSize = single + 'px';
    return;
  }
  line.style.whiteSpace = 'normal';
  const cap = Math.min(max, h/2.3, single*1.8);
  line.style.fontSize = Math.max(10,cap) + 'px';
  if (line.scrollHeight > h) line.style.fontSize = Math.max(9,cap*h/line.scrollHeight) + 'px';
}
