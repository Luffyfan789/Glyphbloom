import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanName, letters, randomStream, specimenFor, validationMessage } from '../src/specimen.js';
import { heartGeometry, petalGeometry } from '../src/botany.js';

test('equivalent names share a specimen, preserving the entered display case', () => {
  const typed = specimenFor('  RÉne\u0301e \t  Li  ');
  const canonical = specimenFor('rénée li');
  assert.equal(typed.name, 'RÉnée Li');
  assert.deepEqual({ ...typed, name: canonical.name }, canonical);
  assert.notEqual(typed.seed, specimenFor('renee li').seed);
  assert.equal(cleanName('A\u200b\u202eB'), 'AB');
});

test('validate graphemes without rejecting international names', () => {
  for (const name of ['  ', '', '\u2060\u200b', '\u200c', '\u0301']) {
    assert.match(validationMessage(name), /Enter a name/);
  }
  for (const name of ['عبد الله', 'José', '京子', 'હર્ષ', 'Nguyễn', 'Å', '🌸', '👨‍👩‍👧‍👦', 'A-B']) {
    assert.equal(validationMessage(name), '');
  }
  assert.equal(letters('🌺👩‍🌾').length, 2);
  assert.equal(validationMessage('👩‍🌾'.repeat(32)), '');
  assert.match(validationMessage('👩‍🌾'.repeat(33)), /32/);
});

test('seeded streams are local, repeatable and bounded', () => {
  const a = randomStream(123), b = randomStream(123);
  for (let i = 0; i < 1000; i++) {
    const n = a();
    assert.equal(n, b());
    assert.ok(n >= 0 && n < 1);
  }
});

test('a change in letter order affects form as well as the displayed name', () => {
  const left = specimenFor('Mira'), right = specimenFor('Rima');
  assert.notEqual(left.seed, right.seed);
  assert.notEqual(left.curl, right.curl);
  assert.notEqual(left.twist, right.twist);
  assert.deepEqual(left.rhythm, [right.rhythm[2], right.rhythm[1], right.rhythm[0], right.rhythm[3]]);
  assert.deepEqual(specimenFor('Luna'), specimenFor('Luna'));
});

test('the full garden stays inside parameter bounds', () => {
  const collection = Array.from({ length: 500 }, (_, i) => specimenFor('Botany ' + i));
  assert.equal(new Set(collection.map(s => s.label)).size, 12);
  assert.equal(new Set(collection.map(s => s.seed)).size, collection.length);
  for (const s of collection) {
    assert.ok(s.petals >= 5 && s.petals <= 11 && s.layers >= 2 && s.layers <= 4);
    assert.ok(s.width >= .22 && s.width <= .6);
    assert.ok(Math.abs(s.twist) <= .55);
    for (const color of Object.values(s.palette)) assert.match(color, /^#[a-f0-9]{6}$/i);
  }
});

test('surface positions repeat exactly, including after an intervening name', () => {
  const a = petalGeometry(specimenFor('Luna'));
  const b = petalGeometry(specimenFor('Noor'));
  const c = petalGeometry(specimenFor('luna'));
  assert.deepEqual(a.attributes.position.array, c.attributes.position.array);
  assert.notDeepEqual(a.attributes.position.array, b.attributes.position.array);
  for (const geometry of [a,b,c]) geometry.dispose();
});

test('surface and stamen triangles are finite and indexed correctly at extreme counts', () => {
  for (const name of ['Aria', 'Stella', 'Layla', '小花']) {
    const shape = specimenFor(name);
    for (const build of [petalGeometry, heartGeometry]) {
      const geo = build(shape);
      assert.ok(geo.index.count > 0 && geo.index.count % 3 === 0);
      const count = geo.attributes.position.count;
      assert.ok(geo.index.array.every(i => i < count));
      for (const attribute of Object.values(geo.attributes)) {
        assert.equal(attribute.count, count);
        assert.ok(attribute.array.every(Number.isFinite));
      }
      geo.computeBoundingSphere();
      assert.ok(geo.boundingSphere.radius > 0 && geo.boundingSphere.radius < 1.25);
      geo.dispose();
    }
  }
});
