import { randomStream } from './specimen.js';

const ink = '#0e0b15';
const paper = '#fff2df';
const tau = Math.PI * 2;
const display = 'italic 400 218px "Instrument Serif", Georgia, serif';
const caption = '500 29px "DM Sans Variable", sans-serif';

function ground(ctx, { seed, palette, petals, layers }) {
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1800, 2250);
  const halo = ctx.createRadialGradient(900, 880, 0, 900, 880, 1150);
  halo.addColorStop(0, palette.light + '56');
  halo.addColorStop(0.55, palette.base + '35');
  halo.addColorStop(1, palette.shadow + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 1800, 2250);

  // A small, seeded grain tile breaks up banding without reading back the print.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 47;
  const random = randomStream(seed);
  const texture = tile.getContext('2d');
  const grain = texture.createImageData(tile.width, tile.height);
  for (let i = 0; i < grain.data.length; i += 4) {
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = random() * 255;
    grain.data[i + 3] = 3;
  }
  texture.putImageData(grain, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, 1800, 2250);

  // One fine engraving per whorl, divided according to the flower's symmetry.
  ctx.save();
  ctx.translate(900, 880);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#fcd8bd4a';
  ctx.fillStyle = '#fcd8bda8';
  for (let i = 0; i < petals; i++) {
    ctx.rotate(tau / petals);
    for (let j = 0; j < layers; j++) {
      const gap = Math.min(0.025 + j * 0.055, 0.4 * tau / petals);
      ctx.beginPath();
      ctx.arc(0, 0, 785 + 8 * j, -Math.PI / 2 + gap, -Math.PI / 2 + tau / petals - gap);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -773);
    ctx.quadraticCurveTo(0, -785, 7, -793);
    ctx.quadraticCurveTo(0, -799, 0, -817);
    ctx.quadraticCurveTo(0, -799, -7, -793);
    ctx.quadraticCurveTo(0, -785, 0, -773);
    ctx.fill();
  }
  ctx.restore();
}

function lettering(ctx, { name, label }) {
  ctx.textAlign = 'center';
  ctx.font = display;
  ctx.fillStyle = paper;
  // Fit the actual ink, including italic overhangs, diacritics and fallback glyphs.
  // Keep the string intact so the browser can shape joined scripts and emoji.
  ctx.canvas.dir = 'auto';
  ctx.canvas.textContent = name;
  if (CSS.supports('selector(:dir(rtl))')) {
    ctx.direction = ctx.canvas.matches(':dir(rtl)') ? 'rtl' : 'ltr';
  }
  const { actualBoundingBoxLeft: left, actualBoundingBoxRight: right,
    actualBoundingBoxAscent: top, actualBoundingBoxDescent: bottom } = ctx.measureText(name);
  const scale = Math.min(1, 1540 / Math.max(1, left + right), 218 / Math.max(1, top + bottom));
  ctx.save();
  ctx.translate(900, 1840);
  ctx.scale(scale, scale);
  ctx.fillText(name, (left - right) / 2, (top - bottom) / 2);
  ctx.restore();

  ctx.direction = 'ltr';
  ctx.font = caption;
  ctx.fillStyle = '#edd4c1';
  ctx.letterSpacing = '7px';
  const variety = label.toUpperCase();
  ctx.fillText(variety, 900, 2025);
  const offset = ctx.measureText(variety).width / 2 + 38;
  ctx.fillStyle = '#fcd8bd6e';
  ctx.fillRect(900 + offset, 2014, 95, 2);
  ctx.fillRect(900 - offset - 95, 2014, 95, 2);
  ctx.font = '400 43px "Instrument Serif", Georgia, serif';
  ctx.letterSpacing = '0px';
  ctx.fillStyle = '#c4afa5';
  ctx.fillText('Glyphbloom', 900, 2160);
}

/** Compose the local, 4:5 keepsake from a transparent, square bloom canvas. */
export async function makePrint(artwork, specimen) {
  const print = document.createElement('canvas');
  print.width = 1800;
  print.height = 2250;
  const ctx = print.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Unable to create a print canvas.');
  ground(ctx, specimen);
  // Copy the current WebGL frame before yielding to the browser.
  ctx.drawImage(artwork, 0, -20, 1800, 1800);
  await Promise.allSettled([
    document.fonts.load(display, specimen.name),
    document.fonts.load(caption, specimen.label.toUpperCase()),
    document.fonts.load('400 43px "Instrument Serif"', 'Glyphbloom'),
  ]);
  lettering(ctx, specimen);
  return new Promise((resolve, reject) => {
    print.toBlob(blob => {
      print.width = print.height = 1;
      if (blob) resolve(blob);
      else reject(new Error('Unable to encode the PNG.'));
    }, 'image/png');
  });
}
