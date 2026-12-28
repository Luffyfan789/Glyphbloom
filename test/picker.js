import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { varieties } from '../src/varieties.js';
import { specimenFor } from '../src/specimen.js';

export async function checkPicker(browser, site, fallback = false) {
  const page = await browser.newPage({
    viewport: fallback ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    reducedMotion: 'reduce', hasTouch: fallback,
  });
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  if (fallback) await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : context.call(this, kind, ...args);
    };
  });
  await page.goto(site, { waitUntil: 'networkidle' });
  await page.waitForSelector('#submit:enabled');
  const rail = page.locator('.flowers');
  const selected = page.locator('[role="radio"][aria-checked="true"]');
  const stage = page.locator('#stage');
  assert.equal(await stage.getAttribute('data-renderer'), fallback ? 'canvas' : 'webgl');
  assert.equal(await page.getByRole('radio').count(), 9);
  assert.equal(await rail.evaluate(e => e.scrollWidth > 2 * e.clientWidth), true);
  const sprite = await selected.evaluate(async element => {
    const image = new Image();
    const url = getComputedStyle(element, '::after').backgroundImage;
    image.src = url.slice(5, -2);
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  });
  assert.deepEqual(sprite, [900, 100], 'All nine thumbnails must load from the build');

  async function verify(id) {
    await page.waitForFunction(expected => {
      const active = document.querySelector('[aria-checked="true"]');
      if (active?.dataset.variety !== expected) return false;
      const a = active.getBoundingClientRect();
      const b = active.parentElement.getBoundingClientRect();
      return Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 2;
    }, id);
    const title = varieties.find(item => item.id === id).title;
    assert.equal(await page.locator('.variety-name').textContent(), title);
    assert.equal(await page.locator('[role="radio"][tabindex="0"]').count(), 1);
    assert.equal(await selected.getAttribute('tabindex'), '0');
    assert.equal(await selected.getAttribute('aria-label'), title);
  }
  async function checkLayout() {
    const layout = await rail.evaluate(element => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const track = element.getBoundingClientRect();
      const picker = rect('#picker');
      const result = document.body.dataset.view === 'result';
      const before = rect(result ? '#result h1' : '#home h1');
      const after = rect(result ? '.result-actions' : '.entry');
      const icon = getComputedStyle(document.querySelector('[aria-checked="true"]'), '::after');
      return {
        fit: document.documentElement.scrollWidth <= innerWidth + 1 &&
          picker.left >= 0 && picker.right <= innerWidth + 1 &&
          picker.top >= before.bottom - 1 && after.top >= picker.bottom - 1,
        size: [innerWidth, innerHeight],
        pick: [Math.round(picker.left), Math.round(picker.top), Math.round(picker.width), Math.round(picker.height)],
        cell: Math.round(track.width / 5), icon: Math.round(parseFloat(icon.width)),
        bottom: Math.round(after.bottom),
      };
    });
    console.log('Picker bounds', JSON.stringify(layout));
    assert.ok(layout.fit && layout.cell >= 40 && layout.icon >= 30, JSON.stringify(layout));
  }

  await verify('signature');
  await checkLayout();
  await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') });
  const issues = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return violations.map(rule => [rule.id, ...rule.nodes.map(n => n.target)]);
  });
  assert.deepEqual(issues, []);
  await page.locator('#name').fill('Mira');
  const rose = page.getByRole('radio', { name: 'Rose', exact: true });
  if (fallback) await rose.tap();
  else await rose.click();
  await verify('rose');
  assert.equal(await page.locator('#name').inputValue(), 'Mira');
  await rail.hover();
  await page.mouse.wheel(0, 90);
  await verify('sunflower');
  const step = (await rail.boundingBox()).width / 5;
  await page.mouse.wheel(Math.round(step), 0);
  await verify('lily');
  await page.getByRole('button', { name: 'Previous flower' }).click();
  await verify('sunflower');
  await page.getByRole('button', { name: 'Next flower' }).click();
  await verify('lily');
  await selected.press('End');
  await verify('blossom');
  await page.locator('#name').press('Enter');
  await page.waitForSelector('#result:visible');
  await verify('blossom');
  assert.equal(await page.locator('#description').textContent(), '5 petals · 1 layer');
  await checkLayout();
  const samples = [];
  for (const { id } of varieties) {
    await selected.press('ArrowRight');
    await verify(id);
    const shape = specimenFor('Mira', id);
    assert.equal(await page.locator('#dedication').textContent(), 'Mira');
    assert.ok((await stage.getAttribute('aria-label')).includes(shape.label));
    const rect = await stage.boundingBox();
    const crop = { x: rect.x + rect.width / 2 - 80, y: rect.y + rect.height / 2 - 80, width: 160, height: 160 };
    const sample = await page.screenshot({ clip: crop });
    assert.ok(!samples.some(old => old.equals(sample)), 'The flower changed for ' + id);
    samples.push(sample);
  }
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()]);
  assert.equal(download.suggestedFilename(), 'Glyphbloom-Mira-blossom.png');
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  const png = Buffer.concat(chunks);
  assert.equal(png.readUInt32BE(16), 1800);
  assert.equal(png.readUInt32BE(20), 2250);
  if (!fallback) {
    await page.locator('#motion').click();
    await page.locator('#replay').click();
    await page.waitForSelector('#growing:visible');
    assert.ok(await rail.isHidden());
    await page.keyboard.press('Escape');
    await page.waitForSelector('#result:visible');
    await verify('blossom');
    await stage.hover();
    await page.mouse.wheel(0, 90);
    await verify('signature');
    await page.locator('#motion').click();
    await selected.press('ArrowLeft');
    await verify('blossom');
  }
  await page.locator('#again').click();
  await verify('blossom');
  assert.equal(await page.locator('#name').inputValue(), 'Mira');
  if (fallback) {
    for (const [width, height] of [[320,568], [375,667], [430,932], [667,375], [768,1024], [1024,768], [1440,900]]) {
      await page.setViewportSize({ width, height });
      await verify('blossom');
      await checkLayout();
    }
  }
  assert.deepEqual(errors, []);
  console.log('Verified all nine flowers, keyboard, wheel, wrap, print and layout in', fallback ? 'Canvas' : 'WebGL');
  await page.close();
}
