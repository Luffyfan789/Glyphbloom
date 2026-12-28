import test from 'node:test';
import assert from 'node:assert/strict';
import { firstHit, flight, lastHit, returnAt, duration, volleyFor, petalDelivery } from '../src/volley.js';
import { makeFlower } from '../src/silk.js';
import { makeGrains } from '../src/particles.js';
import { randomStream, specimenFor } from '../src/specimen.js';

test('every burst contributes to a petal for all 21 flower structures', () => {
  for (let petals = 5; petals <= 11; petals++) {
    for (let layers = 2; layers <= 4; layers++) {
      const plan = volleyFor({ petals, layers });
      assert.ok(plan.shots >= 18 && plan.shots <= 22);
      assert.ok(plan.spacing < .21 && flight > 3 * plan.spacing);
      assert.ok(Math.abs(plan.hit(plan.shots - 1) - lastHit) < 1e-6);
      const fired = new Set();
      for (const route of plan.routes) {
        let previous = 0;
        for (let row = 0; row <= 46; row++) {
          const [impact, arrival] = petalDelivery(plan, route, row / 46, .2, .4);
          assert.ok(impact >= firstHit && arrival > impact && arrival > previous);
          assert.ok(arrival + .21 < returnAt && returnAt < duration);
          previous = arrival;
          fired.add(impact);
        }
      }
      assert.equal(fired.size, plan.shots);
    }
  }
});

test('each piece of silk and pollen receives a particle at the same position and time', () => {
  const seed = specimenFor('Mira');
  for (const [petals, layers] of [[5,2], [5,4], [9,4], [11,4]]) {
    const bloom = makeFlower({ ...seed, petals, layers });
    const grains = makeGrains(bloom, r => [r(), r()], randomStream(seed.seed));
    const { position, timing } = grains.attributes;
    const histogram = new Array(bloom.plan.shots).fill(0);
    let k = 0;
    for (const mesh of [bloom.surface, bloom.core]) {
      const dst = mesh.attributes.position, times = mesh.attributes.delivery;
      for (let i = 0; i < dst.count; i++, k++) {
        assert.equal(position.getX(k), dst.getX(i));
        assert.equal(position.getY(k), dst.getY(i));
        assert.equal(position.getZ(k), dst.getZ(i));
        assert.equal(timing.getX(k), times.getX(i));
        assert.equal(timing.getY(k), times.getY(i));
        assert.equal(timing.getZ(k), mesh === bloom.core ? 1 : 0);
        assert.ok(timing.getY(k) > timing.getX(k) && timing.getY(k) < returnAt);
        const shot = Math.round((timing.getX(k) - firstHit) / bloom.plan.spacing);
        assert.ok(Math.abs(timing.getX(k) - bloom.plan.hit(shot)) < .00001);
        histogram[shot]++;
      }
    }
    assert.equal(k, position.count);
    assert.ok(histogram.every(n => n >= 500));
    grains.dispose();
    for (const mesh of bloom.group.children) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});
