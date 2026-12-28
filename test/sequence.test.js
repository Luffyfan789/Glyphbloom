import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { firstHit, returnAt, duration } from '../src/volley.js';

// Capture the public entry point at the same times on every machine.
const hasBrowser = existsSync(chromium.executablePath()) ||
  ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
    .some(path => existsSync(path));
const faults = [];
let browser, site;

async function check(width, height, folder) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') faults.push(message.text());
  });
  const epoch = Date.UTC(2026, 0, 1);
  await page.clock.install({ time: epoch });
  await page.clock.pauseAt(epoch + 60000);
  await page.goto(site, { waitUntil: 'networkidle' });
  await page.waitForSelector('#submit:enabled');
  await page.evaluate(() => document.fonts.ready);
  await page.clock.fastForward(80);
  assert.equal(await page.locator('#stage').getAttribute('data-renderer'), 'webgl');
  await page.locator('#name').fill('Mira');
  await page.locator('#name').press('Enter');
  const frames = [];
  let time = 0;
  await mkdir(folder, { recursive: true });
  for (const [label, seconds] of [
    ['volley', firstHit - .24], ['impact', firstHit + .64],
    ['petals', firstHit + 1.85], ['bloom', returnAt - .075],
  ]) {
    const ms = Math.round(seconds * 1000);
    while (time < ms) {
      const step = Math.min(90, ms - time);
      await page.clock.fastForward(step);
      time += step;
    }
    assert.equal(await page.locator('body').getAttribute('data-view'), 'growing');
    const png = await page.screenshot({ type: 'png' });
    const stats = await page.evaluate(async data => {
      const source = new Image();
      source.src = 'data:image/png;base64,' + data;
      await source.decode();
      const canvas = document.createElement('canvas');
      const w = canvas.width = source.naturalWidth, h = canvas.height = source.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(source, 0, 0);
      const pixels = ctx.getImageData(0, 0, w, h).data;
      let lit = 0, start = 0, end = 0, border = 0;
      for (let i = 0; i < w * h; i++) {
        const x = (i % w) / w, y = Math.floor(i / w) / h;
        const value = Math.max(pixels[i*4], pixels[i*4+1], pixels[i*4+2]);
        if ((x < .07 || x > .93) && (y < .08 || y > .92)) border = Math.max(border, value);
        if (value < 75) continue;
        const axis = w >= h ? x : y;
        if (axis < .26) start++;
        if (axis > .74) end++;
        lit++;
      }
      return { lit, start, end, border, jpg: canvas.toDataURL('image/jpeg', .9).split(',')[1] };
    }, png.toString('base64'));
    const { jpg, ...counts } = stats;
    console.log(width, label, counts);
    assert.equal(counts.border, 0, 'The creation frame must have pure black corners');
    assert.ok(counts.lit > 500, 'WebGL must draw a visible sequence');
    if (label === 'volley') {
      assert.ok(counts.start > 12 && counts.end > 12, 'The name must fire from opposite edges before impact');
    }
    await writeFile(folder + '/' + label + '.jpg', Buffer.from(jpg, 'base64'));
    frames.push(counts.lit);
  }
  assert.ok(frames[3] > frames[1] && frames[3] > frames[0] * 1.5, 'Impacts build the flower in stages');
  for (; time <= duration * 1000 + 90; time += 90) await page.clock.fastForward(90);
  assert.equal(await page.locator('#dedication').textContent(), 'Mira');
  assert.equal(await page.locator('body').getAttribute('data-view'), 'result');
  assert.deepEqual(faults, []);
  await page.close();
}

test('shots build the flower on a black viewport in landscape and portrait', {
  timeout: 240000,
  skip: !hasBrowser && 'Install Chromium with npx playwright install chromium to run the frame test',
}, async () => {
  const outDir = 'artifacts/sequence-build';
  await build({ build: { outDir }, logLevel: 'warn' });
  const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } });
  site = server.resolvedUrls.local[0];
  try {
    const options = { headless: true };
    if (!existsSync(chromium.executablePath())) options.channel = 'chrome';
    if (process.env.CI) options.args = ['--use-angle=swiftshader'];
    browser = await chromium.launch(options);
    await check(960, 600, 'artifacts/sequence');
    await check(390, 780, 'artifacts/sequence/portrait');
  } finally {
    if (faults.length) console.error(faults);
    await browser?.close();
    await server.close();
  }
});
