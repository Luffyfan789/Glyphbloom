import { BufferGeometry, Float32BufferAttribute } from 'three';
import { centerFor } from './centers.js';
import { bladeFor, bladePoint } from './varieties.js';
import { randomStream } from './specimen.js';
import { petalDelivery, pollenDelivery, volleyFor } from './volley.js';

const { sin, cos, PI, abs, sqrt } = Math;
const TAU = 2 * PI;
const rows = 46;
const columns = 24;

// A low-resolution height field bakes soft contact shadows where one whorl
// overlaps the next. It stays attached to the blossom as the viewer turns it.
function occlude(positions, traits) {
  const side = 64;
  const heights = new Float32Array(side * side).fill(-2);
  const cell = (x, y) => Math.round(31 + x * 26) + side * Math.round(31 + y * 26);
  for (let i = 0; i < positions.length; i += 3) {
    const at = cell(positions[i], positions[i + 1]);
    heights[at] = Math.max(heights[at], positions[i + 2]);
  }
  for (let i = 0; i < positions.length; i += 3) {
    const at = cell(positions[i], positions[i + 1]);
    let shade = 0;
    for (let x = -2; x <= 2; x++) {
      for (let y = -2; y <= 2; y++) {
        const lift = heights[at + x + side * y] - positions[i + 2];
        shade += Math.min(1, Math.max(0, (lift - 0.022) * 10));
      }
    }
    traits[i + 2] = 1 - shade * 0.028;
  }
}

// Retain the original flower and random sequence for existing dedications.
function signatureBlade(shape, ring, petal, rand) {
  const { petals, layers, phase, rhythm, width, twist, curl, ruffle, point } = shape;
  const layer = ring / (layers - 1);
  const glyph = rhythm[(ring * petals + petal) % rhythm.length];
  const angle = phase + TAU * (petal + ring * 0.48 + 0.07 * (rand() - 0.5)) / petals;
  const length = (0.85 + 0.15 * glyph + 0.087 * rand()) * (1 - 0.48 * layer);
  const breadth = width * length * (0.59 + 0.16 * rand() + layer * 0.13);
  const sweep = twist * (0.46 + 0.44 * glyph) + 0.11 * (rand() - 0.5);
  const tilt = (rand() - 0.52) * 0.145;
  const salt = rand();
  const roll = 0.18 + 0.21 * rand() + curl * 0.16;
  function row(t) {
    const arch = sin(t * PI);
    const radius = 0.039 + (length - 0.039) * t;
    const turn = angle + sweep * (t - 0.28) + 0.055 * sin(PI * t + salt);
    const envelope = breadth * (0.60 + 0.72 * t) * Math.max(0.0001, arch) ** (point * 0.76 + .025);
    const lift = (-0.055 + layer * 0.412 + tilt) * sin(t * 1.51)
      + arch * (0.064 + 0.082 * curl) - t ** 4 * curl * (0.13 - layer * 0.09);
    return v => {
      const rim = v * v;
      const ripple = sin(t * 14 + v * 2 + salt * 9) + 0.41 * cos(t * 24 - v * 5);
      const pleat = sin(14 * v + 0.7 * cos(t * 5 + salt * 6));
      const across = envelope * v * (1 + 0.048 * rim * ruffle * ripple);
      const along = radius - 0.19 * across ** 2 + arch * rim * 0.035 * cos(t * 8 + salt * 4);
      const cup = envelope * (roll * rim + v * (0.215 + tilt + 0.125 * sin(t * 5 + salt))
        + 0.105 * ruffle * rim * ripple * t + 0.039 * pleat * (0.3 + rim)
        - 0.038 * Math.exp(-abs(v) * 12));
      return [along * cos(turn) - across * sin(turn),
        along * sin(turn) + across * cos(turn), lift + cup];
    };
  }
  return { row, salt, layer };
}

function varietyBlade(shape, ring, index, random) {
  const blade = bladeFor(shape, ring, index, random);
  const c = cos(blade.angle), s = sin(blade.angle);
  return {
    layer: blade.layer, salt: blade.salt,
    row: t => v => {
      const [x, y, z] = bladePoint(blade, t, v);
      return [x * c - y * s, y * c + x * s, z];
    },
  };
}

export function petalGeometry(shape, plan = volleyFor(shape)) {
  const { seed, petals, layers } = shape;
  const makeBlade = !shape.variety || shape.variety === 'signature' ? signatureBlade : varietyBlade;
  const rand = randomStream(seed ^ 0x4c696c79);
  const position = [], uv = [], traits = [], indices = [], delivery = [];
  for (let ring = 0; ring < layers; ring++) {
    for (let petal = 0; petal < petals; petal++) {
      const route = plan.routes[ring * petals + petal];
      const { row, layer, salt } = makeBlade(shape, ring, petal, rand);
      const first = position.length / 3;
      for (let i = 0; i <= rows; i++) {
        // Concentrate vertices at the tip and throat to soften their silhouettes.
        const t = 0.5 - 0.5 * cos(PI * i / rows);
        const sample = row(t);
        for (let j = 0; j <= columns; j++) {
          const v = j / columns * 2 - 1;
          position.push(...sample(v));
          uv.push(t, v);
          traits.push(layer, salt, 1);
          delivery.push(...petalDelivery(plan, route, t, v, salt));
          if (i < rows && j < columns) {
            const a = first + i * (columns + 1) + j, b = a + columns + 1;
            indices.push(a, b, a + 1, a + 1, b, b + 1);
          }
        }
      }
    }
  }
  occlude(position, traits);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setAttribute('delivery', new Float32BufferAttribute(delivery, 2));
  geometry.setAttribute('traits', new Float32BufferAttribute(traits, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Each filament is a curved, tapered tube carrying its own ellipsoidal
// anther. Bake them together with the central spiral of florets in one draw.
export function heartGeometry(shape, plan = volleyFor(shape)) {
  const { seed, petals, twist } = shape;
  const rand = randomStream(seed ^ 0xa4be);
  const position = [], pigment = [], indices = [], delivery = [];
  let component = 0;
  function section(x, y, z, radius, sides, tone, join, angle = 0, aspect = 1) {
    const start = position.length / 3;
    for (let j = 0; j < sides; j++) {
      const u = cos(TAU * j / sides) * radius * aspect, v = sin(TAU * j / sides) * radius;
      position.push(x + u * cos(angle) - v * sin(angle), y + u * sin(angle) + v * cos(angle), z);
      pigment.push(tone);
      delivery.push(...pollenDelivery(plan, component, z));
      if (join) {
        const a = start + j, b = start + (j + 1) % sides;
        indices.push(a - sides, b - sides, a, b - sides, b, a);
      }
    }
  }
  function bead(x, y, z, r, angle, aspect, tone) {
    for (let k = 0; k <= 5; k++) {
      const a = k * PI / 5;
      section(x, y, z - r * cos(a), r * sin(a), 7, tone, k > 0, angle, aspect);
    }
  }
  if (shape.variety && shape.variety !== 'signature') {
    const { stamens, florets } = centerFor(shape);
    for (const { path, tone, angle, radius, aspect } of stamens) {
      const [x, y, z] = path.at(-1);
      path.forEach(([sx, sy, sz, r], i) =>
        section(sx, sy, sz, r, 5, tone < 0 && shape.variety !== 'lily' ? tone : .22 + .08 * i, i > 0));
      bead(x, y, z, radius, angle, aspect, tone);
      component++;
    }
    for (const { x, y, z, radius, angle, aspect, tone } of florets) {
      bead(x, y, z, radius, angle, aspect, tone);
      component++;
    }
  } else {
    const count = 64 + petals * 3;
    for (let i = 0; i < count; i++) {
      component = i;
      const a = i * 2.3999632 + rand() * 0.07;
      const length = 0.105 + 0.16 * (i / count) ** 1.5;
      const height = 0.235 + rand() * 0.11 - length * 0.29;
      const bend = twist + (rand() - 0.5) * 0.4;
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const radius = 0.027 + (length - 0.027) * t ** 1.65;
        const angle = a + bend * (1 - t);
        section(radius * cos(angle), radius * sin(angle), 0.046 + t * height + 0.046 * sin(t * PI),
          0.0044 - t * 0.0027, 4, 0.06 + t * 0.83, k > 0);
      }
      bead(length * cos(a), length * sin(a), 0.046 + height, 0.005 + rand() * 0.006,
        a + 1.1 + rand(), 1.9, 0.52 + 0.47 * rand());
    }
    for (let i = 0; i < 256; i++) {
      component = count + i;
      const a = i * 2.3999632;
      const r = 0.11 * sqrt(i / 256);
      bead(r * cos(a), r * sin(a), 0.15 + 0.15 * sqrt(1 - (r / 0.13) ** 2) + rand() * 0.01,
        0.008 + rand() * 0.004, a, 1.04, 0.25 + 0.63 * rand());
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('pigment', new Float32BufferAttribute(pigment, 1));
  geometry.setAttribute('delivery', new Float32BufferAttribute(delivery, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
