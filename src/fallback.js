import { centerFor } from './centers.js';
import { bladeFor, bladePoint } from './varieties.js';
import { randomStream } from './specimen.js';

// A static, transparent rendering for machines without WebGL. Coordinates are
// in petal lengths so the same artwork can be painted into an export canvas.
const TAU = 2 * Math.PI;

function petal(ctx, { palette: p, width, curl, twist, point = 0.7, ruffle = 0.8 }, random, layer) {
  const breadth = width * (0.94 + 0.16 * random());
  const bend = twist * 0.65 + (random() - 0.5) * 0.28;
  const phase = random() * TAU;
  const curlTip = 0.02 + 0.05 * curl + 0.03 * layer;
  const lift = 0.085 * Math.cos(phase);
  const samples = [];

  // Each vein follows the same bent, widening blade. A small ripple toward
  // the rim breaks up the silhouette without detaching veins from the edge.
  for (let i = 0; i <= 36; i++) {
    const t = (1 - Math.cos(i / 36 * Math.PI)) / 2;
    const arch = Math.sin(t * Math.PI);
    const span = breadth * (0.52 + 0.77 * t) * arch ** (0.32 + 0.52 * point - 0.1 * curl);
    const offset = bend * t * arch;
    samples.push({ t, arch, span, offset });
  }

  // Reuse the same vertex across all strokes to avoid per-point allocations.
  const vertex = { x: 0, y: 0 };
  function sample({ t, arch, span, offset }, u) {
    const ripple = Math.sin(t * 19 + phase + 2 * u) * t * u * u * ruffle;
    vertex.x = t + (curlTip * u * u + lift * u + 0.021 * ripple) * arch * t;
    vertex.y = offset + span * (u + 0.12 * ripple);
  }

  function blade(from, to) {
    const path = new Path2D();
    for (const row of samples) {
      sample(row, from);
      path.lineTo(vertex.x, vertex.y);
    }
    if (to !== undefined) {
      for (let i = samples.length - 1; i >= 0; i--) {
        sample(samples[i], to);
        path.lineTo(vertex.x, vertex.y);
      }
      path.closePath();
    }
    return path;
  }

  // On a strongly curled petal the side may reach farther than the tip.
  let reach = 1;
  for (const row of samples) {
    for (const edge of [-1, 1]) {
      sample(row, edge);
      reach = Math.max(reach, Math.hypot(vertex.x, vertex.y));
    }
  }
  ctx.scale(1 / reach, 1 / reach);
  const shape = blade(-1, 1);
  const silk = ctx.createLinearGradient(0, 0, 1, 0);
  silk.addColorStop(0, p.heart);
  silk.addColorStop(0.24, p.shadow);
  silk.addColorStop(0.53, p.base);
  silk.addColorStop(0.82, p.light);
  silk.addColorStop(1, p.tip);
  ctx.globalAlpha = 0.3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = p.shadow;
  ctx.lineWidth = 0.032;
  ctx.stroke(shape);
  ctx.globalAlpha = 1;
  ctx.fillStyle = silk;
  ctx.fill(shape);

  // Narrow bands shade the folds. A hairline in each band catches light.
  for (let i = 0; i < 40; i++) {
    const u = i / 20 - 1;
    const fold = 0.48 * Math.sin(6 * u + phase) + 0.34 * Math.cos(10 * u) + 0.18 * u;
    ctx.globalAlpha = 0.04 + Math.abs(fold) * 0.66;
    ctx.fillStyle = fold > 0 ? p.tip : p.shadow;
    ctx.fill(blade(u, u + 0.05));
    ctx.globalAlpha = 0.06 + random() * 0.31;
    ctx.lineWidth = 0.001 + random() * 0.003;
    ctx.strokeStyle = random() > 0.45 ? p.shadow : p.tip;
    ctx.stroke(blade(u + random() * 0.05));
  }

  // Lily freckles follow the lower third of each petal.
  for (let i = 0; i < 28; i++) {
    sample(samples[9 + Math.floor(random() * 8)], random() * 1.55 - 0.775);
    const { x, y } = vertex;
    ctx.globalAlpha = 0.16 + random() * 0.45;
    ctx.fillStyle = i % 3 ? p.shadow : p.heart;
    ctx.beginPath();
    ctx.ellipse(x, y, 0.002 + random() * 0.009, 0.003, y / x, 0, TAU);
    ctx.fill();
  }

  ctx.globalAlpha = 0.68;
  ctx.lineWidth = 0.004;
  ctx.strokeStyle = p.tip;
  ctx.stroke(shape);
  ctx.globalAlpha = 1;
}

function pollen(ctx, color, random) {
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.3);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(-0.3, -0.3, 0.6, 0.6);
  ctx.lineWidth = 0.003;
  ctx.strokeStyle = color;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const gold = ['#fff9db', '#ffbc65', '#ff994b', '#fff8bd'];
  for (let i = 115; i >= 0; i--) {
    const radius = Math.sqrt(i + 1) * (0.009 + random() * 0.014);
    ctx.rotate(goldenAngle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(radius * 0.7, -0.02, radius, 0);
    ctx.stroke();
    ctx.fillStyle = gold[i % gold.length];
    ctx.beginPath();
    ctx.ellipse(radius, 0, 0.005 + random() * 0.009, 0.006, 0.7, 0, TAU);
    ctx.fill();
  }
}

// Use the same cross sections and named centers as the 3D mesh. Paint
// each petal in bands, so its veins follow the taper and the split tips.
function paintVariety(ctx, specimen, angle) {
  const { seed, petals, layers, palette: p, variety } = specimen;
  const random = randomStream(seed ^ 0x4c696c79);
  ctx.scale(1, -1);
  ctx.rotate(-angle);
  const rows = 32, bands = 24;
  for (let ring = 0; ring < layers; ring++) {
    for (let i = 0; i < petals; i++) {
      const b = bladeFor(specimen, ring, i, random);
      ctx.save();
      ctx.rotate(b.angle);
      const silk = ctx.createLinearGradient(0, 0, b.length, 0);
      silk.addColorStop(0, p.shadow);
      silk.addColorStop(.2, variety === 'poppy' ? p.shadow : p.base);
      silk.addColorStop(.48, p.base);
      silk.addColorStop(.84, p.light);
      silk.addColorStop(1, p.tip);
      const lines = [];
      for (let j = 0; j <= bands; j++) {
        const v = j / bands * 2 - 1;
        const line = [];
        for (let row = 0; row <= rows; row++) {
          const [x, y] = bladePoint(b, row / rows, v);
          line.push([x, y]);
        }
        lines.push(line);
      }
      const outline = new Path2D();
      for (const [x, y] of lines[0]) outline.lineTo(x, y);
      for (const line of lines) outline.lineTo(...line.at(-1));
      for (let j = rows; j >= 0; j--) outline.lineTo(...lines[bands][j]);
      outline.closePath();
      ctx.fillStyle = silk;
      ctx.fill(outline);
      for (let j = 0; j < bands; j++) {
        const path = new Path2D();
        for (const [x, y] of lines[j]) path.lineTo(x, y);
        for (let k = rows; k >= 0; k--) path.lineTo(...lines[j + 1][k]);
        const u = (j + .5) / bands;
        const value = .32 * Math.sin(12 * u + b.salt) + .16 * Math.cos(30 * u) - .23 * u;
        ctx.globalAlpha = Math.abs(value);
        ctx.fillStyle = value > 0 ? p.tip : p.shadow;
        ctx.fill(path);
        ctx.globalAlpha = .22;
        ctx.strokeStyle = p.tip;
        ctx.lineWidth = .0018;
        ctx.stroke(path);
      }
      if (variety === 'lily') {
        ctx.fillStyle = p.shadow;
        ctx.globalAlpha = .83;
        for (let j = 0; j < 27; j++) {
          const [x, y] = lines[4 + (j * 5) % 17][5 + (j * 7) % 12];
          ctx.beginPath();
          ctx.ellipse(x, y, .014, .006, 0, 0, TAU);
          ctx.fill();
        }
      }
      ctx.strokeStyle = p.tip;
      ctx.lineWidth = .004;
      ctx.globalAlpha = .76;
      ctx.stroke(outline);
      ctx.restore();
    }
  }
  function bead(x, y, { angle, aspect, radius, tone }) {
    ctx.fillStyle = tone < 0 ? p.shadow : p.heart;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * aspect, radius, angle, 0, TAU);
    ctx.fill();
    ctx.fillStyle = tone < 0 ? p.heart + '66' : '#fff7d7';
    ctx.beginPath();
    ctx.arc(x - radius * .21, y + radius * .21, radius * .38, 0, TAU);
    ctx.fill();
  }
  const { stamens, florets } = centerFor(specimen);
  for (const stamen of stamens) {
    ctx.beginPath();
    for (const [x, y] of stamen.path) ctx.lineTo(x, y);
    ctx.strokeStyle = variety === 'poppy' ? p.shadow : p.heart;
    ctx.lineWidth = stamen.path[0][3] * 1.7;
    ctx.stroke();
    const [x, y] = stamen.path.at(-1);
    bead(x, y, stamen);
  }
  for (const floret of florets) bead(floret.x, floret.y, floret);
}

const aspect = 0.88;

// Cache a face-on drawing for each flower. A drag can then rotate one bitmap
// instead of repainting thousands of individual veins on every pointer event.
export function createIllustration(canvas) {
  const source = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  let last;
  return (specimen, angle) => {
    const size = Math.min(canvas.width, canvas.height);
    if (last !== specimen || source.width !== size) {
      source.width = source.height = size;
      paintFallback(source, specimen, 0, 1);
      last = specimen;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(1, aspect);
    ctx.rotate(angle);
    ctx.drawImage(source, -size / 2, -size / 2);
    ctx.restore();
  };
}

export function paintFallback(canvas, specimen, angle = 0, foreshortening = aspect) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  if (!ctx || !width || !height) return;
  const { petals, layers, twist, palette, rhythm = [0.5] } = specimen;
  const random = randomStream(specimen.seed);
  const radius = Math.min(width, height) * 0.42;
  ctx.save();
  ctx.resetTransform();
  ctx.clearRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  ctx.scale(radius, radius * foreshortening);
  if (specimen.variety && specimen.variety !== 'signature') {
    paintVariety(ctx, specimen, angle);
    ctx.restore();
    return;
  }
  ctx.rotate(angle + (specimen.phase ?? random() * TAU));
  for (let ring = 0; ring < layers; ring++) {
    const layer = ring / Math.max(1, layers - 1);
    ctx.rotate(Math.PI / petals + twist * 0.2);
    for (let i = 0; i < petals; i++) {
      const letter = rhythm[(i + ring) % rhythm.length] ?? 0.5;
      const length = (1 - 0.48 * layer) * (0.89 + 0.08 * letter + 0.05 * random());
      ctx.save();
      ctx.rotate(i * TAU / petals + (random() - 0.5) * 0.11);
      ctx.scale(length, length);
      petal(ctx, specimen, random, layer);
      ctx.restore();
    }
  }
  pollen(ctx, palette.heart, random);
  ctx.restore();
}
