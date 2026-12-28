import { randomStream } from './specimen.js';

// Stamen count, outer radius, height, anther size and aspect, followed by
// floret count, disk radius and height. Both renderers use the same layout.
const centers = {
  rose:       [12, .061, .36, .009, 1.4,  46, .04, .37],
  sunflower:  [78, .343, .17, .014, 1.4, 590, .34, .16],
  lily:       [ 7, .265, .53, .022, 3.1,  16, .03, .12],
  dahlia:     [38, .135, .36, .012, 1.7, 122, .11, .37],
  cornflower: [47, .193, .33, .009, 2.4, 140, .14, .25],
  poppy:      [86, .238, .19, .014, 1.8, 180, .109, .21],
  lotus:      [60, .172, .29, .012, 1.7, 110, .135, .32],
  blossom:    [34, .23,  .22, .012, 1.5,  75, .065, .14],
};

export function centerFor({ variety, seed, phase, twist }) {
  const [count, span, height, size, aspect, seeds, width, rise] = centers[variety];
  const random = randomStream(seed ^ 0xa4be);
  const stamens = [], florets = [];
  const lily = variety === 'lily', sunflower = variety === 'sunflower', poppy = variety === 'poppy';
  for (let i = 0; i < count; i++) {
    const pistil = lily && i === 6;
    const a = phase + (lily ? i * Math.PI / 3 : i * 2.39996323);
    const outer = sunflower || lily;
    const radius = pistil ? .025 : span * (outer ? .94 + .1 * random() : .43 + .59 * random());
    const length = height * (pistil ? 1.27 : .86 + .23 * random());
    const base = lily ? .008 : .0037;
    const path = [];
    for (let j = 0; j <= 8; j++) {
      const t = j / 8;
      const dist = radius * ((sunflower ? .8 : .13) + (sunflower ? .2 : .87) * t ** 1.73);
      const angle = a + (1 - t) * (sunflower ? .08 : .28 + twist * .4);
      const z = .045 + (length - .045) * t + .032 * Math.sin(Math.PI * t);
      path.push([dist * Math.cos(angle), dist * Math.sin(angle), z, base * (1 - .49 * t)]);
    }
    const tone = poppy ? -.07 : lily && !pistil ? -.31 : .55 + .4 * random();
    stamens.push({ path, angle: a + 1.18, tone,
      radius: size * (.78 + .43 * random()), aspect: pistil ? 1 : aspect });
  }
  for (let i = 0; i < seeds; i++) {
    const a = phase + i * 2.39996323;
    const s = Math.sqrt((i + .5) / seeds);
    const h = rise + .069 * Math.sqrt(1 - s * s) + random() * .012;
    const size = width / Math.sqrt(seeds) * (1.05 + .22 * random());
    let tone = .53 + .44 * random();
    if (sunflower) tone = -(.016 + .12 * random() + .28 * s ** 7);
    if (poppy) tone = i % 9 ? -.11 : .48;
    if (variety === 'cornflower') tone = -.04 - random() * .44;
    florets.push({ x: width * s * Math.cos(a), y: width * s * Math.sin(a), z: h,
      radius: size, angle: a, aspect: 1.04, tone });
  }
  return { stamens, florets };
}
