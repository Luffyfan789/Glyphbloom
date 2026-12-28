import test from 'node:test';
import assert from 'node:assert/strict';
import { varieties } from '../src/varieties.js';
import { specimenFor } from '../src/specimen.js';
import { petalGeometry, heartGeometry } from '../src/botany.js';
import { returnAt, volleyFor } from '../src/volley.js';

test('nine flower choices preserve the signature and distinct silhouettes for one name', () => {
  assert.equal(varieties.length, 9);
  assert.equal(new Set(varieties.map(v => v.id)).size, varieties.length);
  assert.deepEqual(specimenFor('Mira'), specimenFor('Mira', 'signature'));
  assert.deepEqual(specimenFor('Mira', 'unknown'), specimenFor('Mira'));
  const forms = new Set();
  for (const { id } of varieties) {
    const a = specimenFor('Luna', id);
    const b = specimenFor('  LUNA ', id);
    assert.deepEqual(a, { ...b, name: a.name });
    assert.equal(a.variety, id);
    assert.notDeepEqual(a.rhythm, specimenFor('Luan', id).rhythm);
    for (const color of Object.values(a.palette)) assert.match(color, /^#[0-9a-f]{6}$/);
    const first = petalGeometry(a), again = petalGeometry(b);
    const other = petalGeometry(specimenFor('Luan', id));
    const position = first.attributes.position.array;
    assert.deepEqual(position, again.attributes.position.array);
    assert.notDeepEqual(position, other.attributes.position.array);
    forms.add(Array.from(position.slice(1800, 1830)).join(','));
    for (const mesh of [first, again, other]) mesh.dispose();
  }
  assert.equal(forms.size, varieties.length);
});

test('single-layer blossoms and dense whorls use every shot and finish before the camera moves', () => {
  for (const { id } of varieties) {
    const shape = specimenFor('さくら', id);
    const plan = volleyFor(shape);
    assert.equal(plan.routes.filter(Boolean).length, shape.petals * shape.layers);
    const hits = new Set();
    for (const generate of [petalGeometry, heartGeometry]) {
      const geo = generate(shape, plan);
      const { position, delivery } = geo.attributes;
      for (const attr of Object.values(geo.attributes)) {
        assert.equal(attr.count, position.count);
        assert.ok(attr.array.every(Number.isFinite), id);
      }
      assert.ok(geo.index.count > 0 && geo.index.array.every(index => index < position.count));
      for (let k = 0; k < position.count; k++) {
        const hit = delivery.getX(k), time = delivery.getY(k);
        assert.ok(hit < time && time + .21 < returnAt, id);
        if (generate === petalGeometry) hits.add(hit);
      }
      assert.equal(hits.size, plan.shots, id);
      geo.computeBoundingSphere();
      assert.ok(geo.boundingSphere.radius > 0 && geo.boundingSphere.radius < 1.25, id);
      geo.dispose();
    }
  }
});
