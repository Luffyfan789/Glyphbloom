import { paintPlate } from './atelier/plate.js';
import { paintFallback } from './fallback.js';
import { randomStream } from './specimen.js';

const tau = Math.PI * 2;
const heads = new WeakMap();
const foil = '#f3ce90';
const cream = '#fff2d8';

function ramp(gradient, colors) {
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

function silk(c, x, y, endX, endY, ...colors) {
  return ramp(c.createLinearGradient(x, y, endX, endY), colors);
}

function shape(c, d, paint, edge, weight = 1) {
  const path = new Path2D(d);
  if (paint) {
    c.fillStyle = paint;
    c.fill(path);
  }
  if (edge) {
    c.lineWidth = weight;
    c.strokeStyle = edge;
    c.stroke(path);
  }
}

function bead(c, x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}

// Rotate the two halves of a leaf together so the fine veins track the stem.
function leaf(c, x, y, tilt, length, breadth, eucalyptus) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(length / 100, breadth / 40);
  const [base, mid, rim] = eucalyptus
    ? ['#124541', '#578e80', '#bbd4b7'] : ['#193c28', '#67864c', '#d6d58b'];
  const blade = eucalyptus
    ? 'M0 0 C19 -55 108 -45 100 -7 C98 31 24 51 0 0Z'
    : 'M0 0 Q34 -65 100 -7 Q47 55 0 0Z';
  shape(c, blade, silk(c, 0, 32, 45, -45, base, mid, rim), '#c9dba64a', 1);
  shape(c, 'M1 0 Q39 -8 98 -7 Q44 12 1 0Z', '#11372c47');
  shape(c, 'M1 0 Q39 -8 99 -7 M26 -4 Q34 -6 49 -24 M44 -6 Q57 3 67 13 M58 -7 L76 -20',
    null, '#f0efb888', 1.4);
  c.restore();
}

function spray(c, random, x, y, bend, round) {
  const root = x * .09;
  const bx = x * .68 + bend;
  const by = y + (670 - y) * .24;
  c.beginPath();
  c.moveTo(root, 670);
  c.quadraticCurveTo(bx, by, x, y);
  c.lineWidth = round ? 3.5 : 2;
  c.strokeStyle = '#899761';
  c.stroke();
  const count = round ? 7 : 10;
  for (let i = 0; i <= count; i++) {
    const t = .39 + .61 * i / count, u = 1 - t;
    const a = Math.atan2((by - 670) * u + (y - by) * t, (bx - root) * u + (x - bx) * t);
    const angle = i === count ? a : a + (i % 2 ? -1 : 1) * (.6 + .6 * random());
    const length = (35 + 28 * random()) * (1.64 - .73 * t);
    const width = length * (round ? .38 : .13) * (.78 + random() * .4);
    leaf(c, u * u * root + 2 * u * t * bx + t * t * x, u * u * 670 + 2 * u * t * by + t * t * y,
      angle, length, width, round);
  }
}

// Airy sprays of ivory florets on hair-thin, forked pedicels.
function breath(c, random, x, y, tilt, size) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(size, size);
  shape(c, 'M0 135 Q8 36 0 0', null, '#9fba89', 2.2);
  for (let i = 0; i < 9; i++) {
    const dx = (i % 2 ? -1 : 1) * (11 + 52 * random());
    const dy = i * 12 - 60 + 30 * random();
    const twig = new Path2D();
    twig.moveTo(2, dy + 83);
    twig.quadraticCurveTo(dx * .15, dy + 16, dx, dy);
    c.strokeStyle = '#c6c992';
    c.lineWidth = 1.3;
    c.stroke(twig);
    for (let j = 0; j < 3; j++) {
      const px = dx + 19 * (random() - .5), py = dy - 15 * random();
      c.beginPath();
      c.moveTo(dx, dy);
      c.lineTo(px, py);
      c.stroke();
      const r = 1.6 + 2.2 * random();
      bead(c, px, py + 1, r * 1.6, '#78613b');
      for (let k = 0; k < 5; k++) {
        const a = k * tau / 5;
        bead(c, px + r * Math.cos(a), py + r * Math.sin(a), r * .9, k < 2 ? '#f0dab1' : '#fffbed');
      }
      bead(c, px, py, r * .55, '#e6ad5d');
    }
  }
  c.restore();
}

function bud(c, p, x, y, tilt, size) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(size, size);
  shape(c, 'M0 22 Q7 99 -13 173', null, '#668051', 4);
  shape(c, 'M-8 32 Q-42 0 -19 -34 Q-5 -55 21 -41 Q43 -8 13 31Z',
    silk(c, -25, 10, 20, -32, p.shadow, p.base, p.light, p.tip));
  shape(c, 'M-12 29 Q-47 16 -31 -37 Q7 -17 17 25 L0 36Z',
    silk(c, -37, -5, 12, -24, p.base, p.light, p.tip), p.tip, .85);
  shape(c, 'M-15 29 Q-3 -8 36 -29 Q41 13 7 34Z',
    silk(c, 1, -6, 20, 28, p.tip, p.light, p.base, p.shadow));
  shape(c, 'M-30 -34 Q-19 -12 -23 7 Q-40 -13 -30 -34Z M31 -23 Q23 5 8 25 Q27 8 31 -23Z',
    '#fffce078');
  shape(c, 'M-9 -35 Q4 -27 20 -40 M-11 21 Q2 3 33 -27', null, p.tip, 1.8);
  shape(c, 'M0 42 Q-24 22 -30 6 L-7 26 L-6 7 L5 26 L32 4 Q23 33 0 42Z',
    silk(c, -24, 30, 32, 4, '#245640', '#9fb76f', '#204a30'));
  c.restore();
}

// Back sheets sit behind the greenery. The crossed front sheets cover the stems.
function tissue(c) {
  shape(c, 'M-329 381 L-244 243 L-35 326 L197 189 L347 343 L140 613 L0 722Z',
    silk(c, -320, 245, 302, 445, '#24655e', '#0d3834', '#092a29', '#327369'), foil, 1.8);
  shape(c, 'M-260 501 L-323 278 L-228 304 L-159 202 L58 409 L255 228 L295 430 L60 663Z',
    silk(c, -317, 276, 257, 315, cream, '#b99974', '#fff7dd', '#c09b71', cream));
  shape(c, 'M-323 278 L-228 304 L-177 487Z M255 228 L202 428 L295 430Z', '#fff8e6a8');
  shape(c, 'M-254 483 L-286 356 L-246 329 L-155 504Z M111 446 L253 255 L224 473Z',
    '#4b3b2766');
  shape(c, 'M-237 391 L-140 169 L168 163 L271 402 L10 587Z',
    silk(c, 87, 110, 120, 494, '#30604a', '#112e27', '#173c31'));
  shape(c, 'M3 584 Q-53 419 -152 286 M-23 591 Q-49 463 34 187 M4 587 Q88 387 220 250',
    null, '#6a9258', 5);
}

function wrap(c, random) {
  // Glimpses of cut stems below the skirt.
  for (let i = 0; i < 12; i++) {
    const x = i * 9 - 40 + random() * 10, y = 843 + random() * 83;
    c.beginPath();
    c.moveTo(x * .37, 693);
    c.lineTo(x, y);
    c.strokeStyle = i % 2 ? '#788652' : '#425c39';
    c.lineWidth = 6 + 5 * random();
    c.stroke();
    bead(c, x, y, 3.7, '#b6ad78');
  }
  shape(c, 'M-44 685 L41 674 L105 867 L43 885 L18 864 L-88 888Z',
    silk(c, -75, 832, 86, 810, '#17443f', '#216058', '#082b2a', '#236760', '#0b3935'), foil, 1.4);
  shape(c, 'M-21 721 L15 852 L-88 888Z', '#09252298');
  shape(c, 'M-30 685 L20 702 L82 876 L47 858 L-10 885 L-52 848Z',
    silk(c, -37, 810, 60, 798, '#b79a70', cream, '#c9ae88', '#fff6df'));
  shape(c, 'M-10 885 L-7 731 L47 858Z', '#79513b35');

  // Rolled tissue and the two sharply turned corners of the outer paper.
  shape(c, 'M-352 340 L-222 404 L-177 389 L-21 541 L189 379 L233 395 L313 318 L293 449 L62 698 L-54 692Z',
    silk(c, -320, 404, 302, 384, '#e1cba5', '#fff9e6', '#be9c77', '#f6e9cf', '#b79673', cream));
  shape(c, 'M-222 404 L-72 615 L-177 389Z M-21 541 L18 609 L189 379Z M233 395 L313 318 L153 543Z',
    '#fffdf2a1');
  shape(c, 'M-352 340 L-205 512 L-222 404Z M-177 389 L-21 541 L-19 612Z M189 379 L150 524 L233 395Z',
    '#7d523535');
  shape(c, 'M-350 384 Q-220 475 -156 456 L103 632 L39 713 L-47 725 L-246 527Z',
    silk(c, -308, 414, -71, 609, '#297269', '#06443f', '#1c655c', '#083532'), foil, 2);
  shape(c, 'M-350 384 L-156 456 L-202 505Z',
    silk(c, -310, 409, -213, 480, '#103632', '#387c70'));
  shape(c, 'M-246 527 L-202 505 L-27 694Z', '#042527ac');
  shape(c, 'M-303 421 L-205 515 L-88 634 M-169 458 L46 637', null, '#f3ce90aa', 1.2);
  shape(c, 'M-73 670 L150 470 L329 380 L245 536 L45 719 L-45 714Z',
    silk(c, 77, 520, 191, 636, '#267269', '#094842', '#186159', '#092d2d'), foil, 2);
  shape(c, 'M329 380 L135 522 L150 470Z',
    silk(c, 189, 443, 205, 484, '#3f8677', '#12534a', '#0a3e38'));
  shape(c, 'M245 536 L135 522 L-34 706Z', '#092c284d');
  shape(c, 'M-64 676 L155 477 L299 405 M304 418 L236 530 L64 689', null, '#ffdc9fb0', 1.35);
  shape(c, 'M-75 665 Q-31 690 82 673 L54 722 Q-6 737 -61 709Z',
    silk(c, -64, 685, 67, 706, '#ba6546', '#ffe9bc', '#d08765', '#a65d48'));
}

function bow(c) {
  c.save();
  c.translate(0, 699);
  c.rotate(-.085);
  const wine = '#883e35', copper = '#cc7155', rose = '#faa780', gold = '#ffdab0';
  // The two tails cross, fold back on themselves and finish with open V cuts.
  shape(c, 'M-3 -7 C-20 103 -121 90 -155 248 L-117 222 L-93 263 C-94 138 54 95 33 3Z',
    silk(c, -76, 83, -18, 137, copper, gold, rose, '#b75e48', gold, copper), '#ffdca995');
  shape(c, 'M-92 130 Q-45 99 -8 47 Q-42 136 -116 183Z', '#8b372e66');
  shape(c, 'M-134 228 C-103 126 -6 88 6 24', null, '#fff5d290', 2);
  shape(c, 'M4 -3 C62 32 68 96 145 128 C168 140 165 206 213 250 L162 235 L146 298 C108 199 111 172 76 153 Q13 117 -16 7Z',
    silk(c, 53, 168, 147, 89, copper, '#ffd3a0', rose, '#ab4c3c', gold, copper), '#ffd6a785');
  shape(c, 'M76 153 Q104 143 145 128 C137 154 161 203 170 216 Q123 159 76 153Z',
    silk(c, 122, 130, 112, 174, wine, copper, rose));
  shape(c, 'M155 275 Q122 159 91 156 Q28 126 0 34 M198 236 Q164 205 150 150',
    null, '#fff7d4aa', 2);

  for (const side of [-1, 1]) {
    c.save();
    c.scale(-side, side < 0 ? 1 : .93);
    c.rotate(side * .16);
    shape(c, 'M-9 22 C-55 30 -157 72 -185 14 Q-199 -13 -183 -44 Q-102 -52 -9 4Z',
      silk(c, -173, -66, -161, 41, wine, '#6a352c', copper, gold, rose), '#9a5444');
    shape(c, 'M-169 -38 C-157 -67 -71 2 -24 6 Q-171 62 -169 -38Z',
      silk(c, -160, 0, -53, -33, '#b85d48', '#68272b', wine));
    shape(c, 'M-11 -15 C-69 -28 -126 -122 -169 -84 Q-201 -55 -187 9 C-156 -64 -64 24 -11 14Z',
      silk(c, -138, -91, -164, -4, rose, '#ffe8bf', '#fcb58a', copper, gold), '#ffd09e');
    shape(c, 'M-180 -25 C-140 -75 -62 -6 -21 2 Q-133 -37 -180 -25Z', '#fff4d388');
    shape(c, 'M-174 -68 Q-133 -120 -24 -14 M-176 20 Q-135 48 -38 16', null, '#ffe9c59c', 2);
    shape(c, 'M-83 -26 Q-37 -6 -8 -7 L-12 8Z', '#8d40324d');
    c.restore();
  }
  shape(c, 'M-32 -23 Q-9 -41 22 -25 Q15 -1 30 25 Q5 44 -24 32 Q-37 8 -32 -23Z',
    silk(c, -32, 9, 25, -6, wine, rose, '#fff0cc', gold, copper, wine), '#ed9e79');
  shape(c, 'M-17 -24 Q-18 11 -3 32 Q-25 14 -17 -24Z', '#fff9dda6');
  c.restore();
}

function bouquet(c, specimen, angle, scale) {
  const random = randomStream(specimen.seed ^ 0x912ee1);
  const p = specimen.palette;
  tissue(c);
  for (const twig of [
    [-201, 62, -33, false], [101, 66, 37, false], [210, 98, 28, true],
    [-281, 150, 21, true], [-329, 280, 58, false], [312, 226, -30, false],
    [286, 305, 42, true], [-277, 342, -32, true],
    [-121, 114, 15, true], [78, 176, 12, true], [-223, 256, -41, true],
  ]) spray(c, random, ...twig);
  breath(c, random, 175, 97, .44, .93);
  breath(c, random, -143, 76, -.44, .78);
  breath(c, random, -260, 205, -.38, 1.12);
  breath(c, random, 273, 306, .83, .86);
  bud(c, p, 243, 173, .44, 1.03);
  bud(c, p, -258, 278, -.61, 1.16);
  bud(c, p, -202, 126, -.53, .69);
  leaf(c, -9, 530, -2.25, 150, 40, true);
  leaf(c, 5, 525, -1.17, 144, 32, true);
  leaf(c, 17, 526, -1.55, 150, 30, false);
  leaf(c, -32, 535, -2.6, 125, 27, true);

  // Keep the original drawing and turn it inside the bouquet. Only the
  // flower needs an offscreen bitmap, including on the high-resolution print.
  const size = Math.max(1, Math.ceil(548 * scale));
  let head = heads.get(specimen);
  if (!head || head.width < size) {
    head = document.createElement('canvas');
    head.width = head.height = size;
    paintFallback(head, specimen, 0, 1);
    heads.set(specimen, head);
  }
  c.save();
  c.translate(-8, 237);
  c.rotate(-.115);
  c.scale(1, .93);
  c.rotate(angle);
  c.shadowColor = '#061b18bd';
  c.shadowBlur = scale * 16;
  c.shadowOffsetY = scale * 11;
  c.drawImage(head, -274, -274, 548, 548);
  c.restore();

  leaf(c, -77, 480, -2.8, 143, 38, true);
  leaf(c, -26, 486, -2.45, 105, 30, true);
  leaf(c, 25, 486, -.74, 101, 28, true);
  leaf(c, 45, 495, -.35, 142, 22, false);
  breath(c, random, -21, 476, -.17, .79);
  leaf(c, 96, 458, -.68, 129, 32, false);
  bud(c, p, 191, 368, .69, 1.23);
  bud(c, { ...p, light: '#ffd7b3', tip: cream }, -121, 414, -.51, .93);
  breath(c, random, -221, 369, -.6, .92);
  breath(c, random, 123, 414, .36, 1.05);
  wrap(c, random);
  bow(c);
}

function backdrop(c) {
  c.fillStyle = ramp(c.createRadialGradient(740, 840, 0, 860, 1010, 1510),
    ['#23504a', '#0b3232', '#04191e']);
  c.fillRect(0, 0, 1800, 2250);
  c.fillStyle = ramp(c.createRadialGradient(804, 635, 0, 804, 635, 886),
    ['#efb06182', '#ec9d4c29', '#ed914100']);
  c.fillRect(0, 0, 1800, 2250);
}

export function inscription(c, name) {
  // Isolate the entire name, preserving joined glyphs and the English prefix
  // even when the name starts with right-to-left text or contains emoji.
  const line = 'For \u2068' + name + '\u2069';
  c.save();
  c.font = 'italic 400 181px "Instrument Serif", Georgia, serif';
  c.direction = 'ltr';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const metrics = c.measureText(line);
  const left = metrics.actualBoundingBoxLeft ?? metrics.width / 2;
  const right = metrics.actualBoundingBoxRight ?? metrics.width / 2;
  const rise = metrics.actualBoundingBoxAscent ?? 142;
  const fall = metrics.actualBoundingBoxDescent ?? 40;
  const fit = Math.min(1, 1510 / Math.max(1, left + right), 163 / Math.max(1, rise + fall));
  c.translate(900, 2016);
  c.scale(fit, fit);
  c.fillStyle = cream;
  c.fillText(line, (left - right) / 2, (rise - fall) / 2);
  c.restore();

  // A hand-drawn fleuron between two tapered sprays.
  c.save();
  c.translate(900, 2165);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    shape(c, 'M35 0 Q92 8 185 -2 M66 2 Q80 -13 110 -13 Q92 -1 66 2Z M103 2 Q120 17 150 13 Q133 1 103 2Z M143 1 Q165 -14 197 -11 Q171 -1 143 1Z',
      null, foil, 1.5);
    bead(c, 210, -3, 2.8, foil);
    c.restore();
  }
  for (let i = 0; i < 7; i++) {
    c.rotate(tau / 7);
    shape(c, 'M0 -4 Q-11 -18 0 -30 Q11 -18 0 -4Z', null, foil, 1.6);
  }
  bead(c, 0, 0, 3, foil);
  c.restore();
}

/** Paint a transparent portrait in the existing canvas, or a complete 4:5 print. */
export function paintKeepsake(canvas, specimen, { angle = 0, paper = false } = {}) {
  if (paper) {
    canvas.width = 1800;
    canvas.height = 2250;
  }
  const { width, height } = canvas;
  if (!width || !height) return;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('A 2D canvas is required to draw the bouquet.');
  c.save();
  c.resetTransform();
  c.clearRect(0, 0, width, height);
  c.lineJoin = c.lineCap = 'round';
  if (paper) backdrop(c);
  const scale = Math.min(width * .86 / 800, height * .82 / 1000);
  c.save();
  c.translate(width / 2, height * .44 - 500 * scale);
  c.scale(scale, scale);
  if (specimen.variety === 'signature') bouquet(c, specimen, angle, scale);
  else paintPlate(c, specimen, angle, scale);
  c.restore();
  if (paper) inscription(c, specimen.name);
  c.restore();
}
