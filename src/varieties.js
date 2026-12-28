// The first option is the original, fully name-derived flower. Every other
// option has its own silhouette and a narrow range of natural pigments.
export const varieties = [
  { id: 'signature', title: 'Signature' },
  { id: 'rose', title: 'Rose', petals: 6, layers: 5, width: .64,
    colors: ['38051c 94062d e83453 ff9d9d ffd594', '410722 a00b4c f75185 ffb6c5 ffd692'] },
  { id: 'sunflower', title: 'Sunflower', petals: 16, layers: 2, width: .113,
    colors: ['32130f d27507 ffc424 fff39c f8a23b', '34160e e18a0d ffdb20 fff7bd ffbb55'] },
  { id: 'lily', title: 'Tiger lily', petals: 3, layers: 2, width: .208,
    colors: ['521831 e95415 ff9d2a ffe596 ffbe44', '651225 ef4923 ff8e49 ffd59b ffe589'] },
  { id: 'dahlia', title: 'Dahlia', petals: 11, layers: 4, width: .226,
    colors: ['560c2f d8334c ff9568 ffd5a3 ffb969', '430e32 ba1853 ff7383 ffd7ae ffc761'] },
  { id: 'cornflower', title: 'Cornflower', petals: 9, layers: 2, width: .30,
    colors: ['120b3d 2830ac 546aff a7cfff a59bff', '161245 1643b2 408bff c7efff cbc9fc'] },
  { id: 'poppy', title: 'Poppy', petals: 4, layers: 2, width: .609,
    colors: ['1c0c25 bb1414 f43516 ff9770 ffb346', '210728 bc092d ff3540 ffa08d ffd665'] },
  { id: 'lotus', title: 'Lotus', petals: 8, layers: 3, width: .31,
    colors: ['733963 ffb6ca fff3e2 fd699c ffc956', '553553 e8c9ef fff4f0 ec78bd ffcd5b'] },
  { id: 'blossom', title: 'Cherry blossom', petals: 5, layers: 1, width: .437,
    colors: ['8e304a ef7e96 ffd0c8 fff3e6 ffe68c', '8d3356 f499bf ffdeed fffdf7 ffe897'] },
];

function tint([from, to], t) {
  const a = from.split(' '), b = to.split(' ');
  const mix = (x, y) => Math.round(parseInt(x, 16) * (1 - t) + parseInt(y, 16) * t)
    .toString(16).padStart(2, '0');
  const colors = a.map((c, i) => '#' + c.match(/../g).map((x, j) =>
    mix(x, b[i].slice(2 * j, 2 * j + 2))).join(''));
  const [shadow, base, light, tip, heart] = colors;
  return { shadow, base, light, tip, heart };
}

export function chooseVariety(shape, id) {
  const type = varieties.find(entry => entry.id === id);
  if (!type?.colors) return { ...shape, variety: 'signature' };
  const { title: label, petals, layers, width } = type;
  return {
    ...shape, variety: id, label, petals, layers,
    width: width * (.96 + .08 * shape.curl),
    palette: tint(type.colors, shape.point - .2),
  };
}

// Shared by the 3D mesh and the illustrated view. A blade is expressed in a
// local frame where x points away from the flower's heart and y spans its rim.
const { sin, cos, PI, exp, abs, sqrt } = Math;
const shortening = {
  rose: .78, sunflower: .13, lily: .085, dahlia: .60,
  cornflower: .39, poppy: .22, lotus: .34, blossom: 0,
};

export function bladeFor(shape, ring, index, random) {
  const { variety: kind, rhythm, petals, layers, phase, width, curl, twist, ruffle } = shape;
  const layer = ring / Math.max(1, layers - 1);
  const glyph = rhythm[(ring * petals + index) % rhythm.length];
  const length = (.912 + .09 * glyph + .045 * random()) * (1 - shortening[kind] * layer);
  const angle = phase + (index + ring * (kind === 'rose' ? .395 : .5) +
    .065 * (random() - .5)) * 2 * PI / petals;
  return {
    kind, length, angle, layer, salt: random(), breadth: length * width * (.93 + .13 * glyph),
    twist: twist * (.2 + .24 * glyph), curl, ruffle, tilt: (random() - .5) * .11,
  };
}

export function bladePoint(b, t, v) {
  const { kind, layer, salt, length, breadth, ruffle, tilt, curl, twist } = b;
  const arch = Math.max(0, sin(PI * t));
  const rim = v * v;
  const wave = sin(4 * v + 5 * t + 8 * salt);
  const pleat = .6 * sin(14 * v + 3 * t + 5 * salt) + .4 * sin(22 * v - 4 * t);
  const root = kind === 'sunflower' ? .18 : .026;
  let x = root + (length - root) * t;
  let y = breadth * v;
  let z = tilt * t + .016 * arch * pleat * ruffle;
  let sweep = twist * (t - .25);

  switch (kind) {
    case 'rose': {
      // A nested spiral. Inner petals stand upright and wrap around the bud.
      const wrap = .4 + .63 * layer;
      y *= arch ** .48 * (.55 + 1.01 * t);
      x -= y * y * (.63 + .44 * layer);
      sweep += wrap * (.85 * t - .55) + v * .145 * arch;
      z += (.05 + .52 * layer) * t + (.235 + .072 * curl) * arch
        + (.16 * rim + .21 * v + .04 * wave) * arch * (1 - .55 * layer)
        - .14 * t ** 4 * (1 - layer);
      break;
    }
    case 'sunflower':
      y *= arch ** .55 * (1.17 - .38 * t);
      z += layer * .085 + arch * (.07 + .054 * rim + .026 * wave) - t ** 4 * (.04 + .09 * curl);
      sweep *= .46;
      break;
    case 'lily':
      y *= arch ** .72 * (.87 + .32 * t) * (1 + .055 * wave);
      sweep += (.035 + .05 * salt) * arch;
      z += (.23 + .1 * curl) * arch + .105 * layer * t - (.18 + .19 * curl) * t ** 4
        + (.11 * rim + .05 * v) * arch;
      x -= .065 * t ** 5;
      break;
    case 'dahlia':
      // The two sides of the tube roll toward one another at the seam.
      y = breadth * arch ** .65 * sin(1.96 * v) * (.84 + .36 * t);
      z += (.38 * layer - .09) * t + (.126 + .048 * curl) * rim * arch
        + .106 * arch + .046 * v * arch;
      sweep += .28 * t + .1 * layer;
      break;
    case 'cornflower':
      y *= .81 * arch ** .74 + .62 * t;
      x -= .12 * t ** 3 * (.5 + .5 * cos(4 * PI * v)) + .03 * rim * t;
      z += .19 * layer * t + (.12 + .08 * curl) * arch * rim + .058 * pleat * t;
      break;
    case 'poppy':
      y *= arch ** .42 * (.76 + .66 * t) * (1 + .055 * wave);
      x += .043 * pleat * arch * t - .23 * y * y;
      z += (.046 + .27 * layer) * t + (.085 * rim + .134 * v) * arch
        + .039 * wave * arch + .028 * pleat * t * arch * ruffle;
      sweep += .135 * t;
      break;
    case 'lotus':
      y *= arch ** .88 * (1.09 - .23 * t);
      z += (.04 + .64 * layer) * t + (.115 * rim + .055 * v) * arch
        - .082 * sin(2 * PI * t) * curl;
      sweep *= .45;
      break;
    case 'blossom':
      y *= arch ** .43 * (.59 + .87 * t);
      // Carve the cleft between the two rounded lobes at the tip.
      x -= .15 * t ** 5 * exp(-((y / .086) ** 2)) + .15 * y * y;
      z += .055 * t + (.089 * rim + .065 * v) * arch + .025 * wave * arch;
      sweep *= .48;
      break;
  }
  const scale = Math.min(1, 1.055 / sqrt(x * x + y * y + z * z));
  const c = cos(sweep), s = sin(sweep);
  return [(x * c - y * s) * scale, (x * s + y * c) * scale, z * scale];
}
