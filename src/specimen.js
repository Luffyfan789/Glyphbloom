import { chooseVariety } from './varieties.js';

// Pigments are sRGB stops from the throat of a petal to its outer edge.
// The last stop is the warm reflected light from the anthers.
const pigments = [
  ['Amethyst', 271, '#220749', '#68248b', '#e589e0', '#ffe9d8', '#ffbf77'],
  ['Damask', 340, '#470929', '#b5215b', '#ff849c', '#fff1db', '#ffbe6a'],
  ['Moonstone', 220, '#121f50', '#365eae', '#93c4ff', '#faf5ff', '#ffe3a1'],
  ['Wild honey', 31, '#520d31', '#db3940', '#ffac56', '#fff1b6', '#ffe7a7'],
  ['Opaline', 166, '#0a2540', '#19797d', '#8be5ce', '#fff6e5', '#ffc28c'],
  ['Peach silk', 14, '#5e0c42', '#d54962', '#ffab8b', '#fff3d9', '#ffce69'],
  ['Orchid', 300, '#330d55', '#a03ca6', '#f393de', '#fff4ff', '#ffc474'],
  ['Rose quartz', 327, '#49144a', '#b94987', '#ffc0cd', '#fff1f9', '#ffd277'],
  ['Blue violet', 242, '#210839', '#6236a3', '#d497ff', '#ffd3dd', '#ffc768'],
  ['Pomegranate', 354, '#36082d', '#a00c37', '#fa465f', '#ffc1ac', '#ffd991'],
  ['Iris mist', 263, '#25144c', '#77549e', '#dbc0f6', '#fff4ec', '#ffd08a'],
  ['Cerulean', 200, '#161640', '#20589b', '#61c8ef', '#e9fffa', '#ffcc70'],
];

export const nameLimit = 32;
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;

export function letters(text) {
  return segmenter ? Array.from(segmenter.segment(text), part => part.segment) : Array.from(text);
}

export function cleanName(text) {
  // Keep internal joiners for Arabic, Indic scripts and composed emoji.
  return text.normalize('NFC').replace(/\p{Bidi_Control}|\u200B|\uFEFF/gu, '')
    .trim().replace(/\s+/gu, ' ');
}

export function validationMessage(text) {
  const name = cleanName(text);
  if (!/[^\p{C}\p{Z}\p{M}]/u.test(name)) return 'Enter a name to grow a flower.';
  if (letters(name).length > nameLimit) return 'Choose a name of 32 characters or fewer.';
  return '';
}

export function seedOf(text) {
  let seed = 2166136261;
  for (const letter of text) seed = Math.imul(seed ^ letter.codePointAt(0), 16777619);
  return seed >>> 0;
}

// Independent streams let geometry, dust and lettering vary without one
// renderer's sample count changing the shape of the next petal.
export function randomStream(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let next = Math.imul(state ^ state >>> 15, 1 | state);
    next ^= next + Math.imul(next ^ next >>> 7, 61 | next);
    return ((next ^ next >>> 14) >>> 0) / 4294967296;
  };
}

export function specimenFor(text, variety = 'signature') {
  const name = cleanName(text);
  const key = name.toLowerCase().normalize('NFC');
  const seed = seedOf(key);
  const random = randomStream(seed);
  const [label, hue, shadow, base, light, tip, heart] = pigments[Math.floor(random() * pigments.length)];
  const petals = 5 + Math.floor(random() * 7);
  const layers = 2 + Math.floor(random() * 3);
  // A letter's fingerprint recurs in the curl and reach of successive petals.
  const rhythm = Array.from(key, char => randomStream(seedOf(char))());
  return chooseVariety({
    name, seed, label, hue, petals, layers, rhythm,
    palette: { shadow, base, light, tip, heart },
    width: Math.min(0.6, (2.72 + random() * 1.54) / petals),
    curl: random(),
    twist: (random() - 0.5) * 1.1,
    point: 0.4 + 0.62 * random(),
    ruffle: 0.2 + 0.8 * random(),
    phase: random() * 2 * Math.PI,
  }, variety);
}
