import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
import { checkCinema, checkRecipient, checkCollection } from './cinema.js';
import { preview } from 'vite';
import { specimenFor } from '../src/specimen.js';

// Run against dist/ by default. SITE_URL exercises the same flows after deployment.
const server = process.env.SITE_URL ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } });
const site = new URL(process.env.SITE_URL || server.resolvedUrls.local[0]);
const classic = new URL('?classic',site).href;
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const options = { headless: true, timeout: 120000 };
if (process.env.BROWSER_EXECUTABLE) options.executablePath = process.env.BROWSER_EXECUTABLE;
else if (engine === chromium && !existsSync(chromium.executablePath())) options.channel = 'chrome';
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const faults = [];
let browser;

async function open({ width = 1280, height = 800, still = false, fallback = false } = {}) {
  const page = await browser.newPage({
    viewport: { width, height }, reducedMotion: still ? 'reduce' : 'no-preference',
  });
  page.setDefaultTimeout(90000);
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') faults.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) faults.push(response.status() + ' ' + response.url());
  });
  page.on('request', request => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol) &&
        (request.method() !== 'GET' || url.origin !== site.origin || (url.search && (request.resourceType() !== 'document' || url.href !== classic)) || !url.pathname.startsWith(site.pathname))) {
      faults.push('Unexpected network request ' + request.url());
    }
  });
  if (fallback) {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind === 'webgl2' ? null : getContext.call(this, kind, ...args);
      };
    });
  }
  await page.goto(classic);
  await page.waitForSelector('#submit:enabled');
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('#stage').getAttribute('data-renderer'), fallback ? 'canvas' : 'webgl');
  return page;
}

async function audit(page, name) {
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return result.violations.map(rule => [rule.id, ...rule.nodes.map(n => n.target)]);
  });
  assert.deepEqual(violations, [], 'Accessibility violations on ' + name + ' ' + JSON.stringify(violations));
  console.log('✓ axe · ' + name);
}

async function enter(page, name) {
  await page.getByLabel('Enter a name').fill(name);
  await page.getByLabel('Enter a name').press('Enter');
}
async function centeredSequence(page) {
  await page.waitForSelector('#growing:visible');
  await page.waitForFunction(() => {
    const box = document.querySelector('#stage canvas').getBoundingClientRect();
    const centered = Math.abs(box.left + box.width / 2 - innerWidth / 2) < 2 &&
      Math.abs(box.top + box.height / 2 - innerHeight / 2) < 2;
    return centered || document.body.dataset.view === 'result';
  });
  assert.equal(await page.locator('body').getAttribute('data-view'), 'growing', 'The vortex reached the center');
  assert.ok(await page.locator('#skip').isVisible());
  assert.ok(await page.locator('#controls').isHidden());
  const creation = await page.evaluate(() => {
    const style = selector => getComputedStyle(document.querySelector(selector));
    return [
      style('#stage canvas').backgroundColor, style('.wash').display,
      style('.brand').visibility, style('#skip').opacity, style('#motion').opacity,
    ];
  });
  assert.deepEqual(creation, ['rgb(0, 0, 0)', 'none', 'hidden', '0', '0']);
}

async function result(page, name) {
  await page.waitForSelector('#result:visible');
  const s = specimenFor(name);
  assert.equal(await page.locator('#dedication').textContent(), s.name);
  assert.equal(await page.locator('#description').textContent(),
    s.label + ' · ' + s.petals * s.layers + ' petals · ' + s.layers + ' layers');
  assert.equal(page.url(), classic);
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
}

async function downloadPrint(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()]);
  assert.match(download.suggestedFilename(), /^Glyphbloom-.+\.png$/u);
  const data = [];
  for await (const part of await download.createReadStream()) data.push(part);
  const png = Buffer.concat(data);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 1800);
  assert.equal(png.readUInt32BE(20), 2250);
  console.log('✓ PNG · ' + download.suggestedFilename() + ' · 1800 × 2250');
}

async function desktop() {
  const page = await open();
  await audit(page, 'home');
  await page.locator('#about').click();
  await audit(page, 'dialog');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#about-dialog', { state: 'hidden' });
  await page.locator('#about:focus').waitFor();
  await enter(page, '   ');
  assert.match(await page.locator('#error').textContent(), /Enter a name/);
  await enter(page, '🌷'.repeat(33));
  assert.match(await page.locator('#error').textContent(), /32/);
  await page.evaluate(() => {
    window.samples = [];
    requestAnimationFrame(function sample(t) {
      window.samples.push(t);
      if (document.body.dataset.view !== 'result') requestAnimationFrame(sample);
    });
  });
  await enter(page, '  Mira  ');
  await centeredSequence(page);
  await result(page, 'Mira');
  const frames = await page.evaluate(() => window.samples);
  assert.ok(frames.length >= 48, 'The full sequence should render at least 48 frames');
  const seconds = (frames.at(-1) - frames[0]) / 1000;
  console.log('✓ WebGL sequence · ' + frames.length + ' animation frames in ' + seconds.toFixed(2) + ' s');
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)));
  await audit(page, 'result');

  const stage = page.locator('#stage');
  await page.locator('#motion').click();
  assert.ok(await page.locator('#replay').isHidden());
  // Compare only the artwork, excluding focus outlines and the reset control.
  const box = await stage.boundingBox();
  const clip = { x: box.x + box.width / 2 - 120, y: box.y + box.height / 2 - 120, width: 240, height: 240 };
  const shot = () => page.screenshot({ clip, type: 'jpeg', quality: 80 });
  const initial = await shot();
  await stage.press('ArrowRight');
  assert.ok(await page.locator('#reset').isVisible());
  assert.ok(!initial.equals(await shot()), 'Turning changes the rendered canvas');
  await stage.press('Home');
  assert.ok(await page.locator('#reset').isHidden());
  await page.locator('#left').click();
  await page.locator('#right').click();
  await page.locator('#reset').click();
  const rect = await stage.boundingBox();
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * .7, rect.y + rect.height * .6, { steps: 4 });
  await page.mouse.up();
  assert.ok(await page.locator('#reset').isVisible());
  await downloadPrint(page);
  await page.locator('#motion').click();
  await page.locator('#replay').click();
  await page.locator('#skip').click();
  await result(page, 'Mira');
  await page.locator('#replay').click();
  await page.waitForSelector('#growing:visible');
  await page.keyboard.press('Escape');
  await result(page, 'Mira');
  await page.locator('#again').click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'name');
  await page.locator('#surprise').click();
  await page.waitForSelector('#growing:visible');
  await page.locator('#motion').press('Enter');
  await page.waitForSelector('#result:visible');
  assert.notEqual(await page.locator('#dedication').textContent(), 'Mira');
  assert.ok(await page.locator('#replay').isHidden());
  console.log('✓ validation, rotation, replay, skip, surprise and pause');

  const lost = await page.evaluate(() => {
    const ext = document.querySelector('#stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
    ext?.loseContext();
    return !!ext;
  });
  if (lost) {
    await page.waitForSelector('#stage[data-renderer="canvas"]');
    assert.ok(await page.locator('#motion').isHidden());
    console.log('✓ WebGL context loss switched to the illustration');
  }
  await page.close();
}

async function mobile() {
  const page = await open({ width: 390, height: 844, still: true });
  assert.equal(await page.locator('#motion').getAttribute('aria-label'), 'Enable motion');
  const sizes = [[320,568], [375,667], [390,844], [768,1024], [844,390], [1024,768], [1440,900]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const name = width === 320 ? 'W'.repeat(32) : width === 375 ? 'محمد علي' : 'ひかり';
    const checkSize = async () => {
      const errors = await page.evaluate(() => {
        const selectors = ['header', '#stage', '#dedication', '#name', '#submit', '#save'];
        return selectors.filter(sel => {
          const rect = document.querySelector(sel).getBoundingClientRect();
          return rect.left < -1 || rect.right > innerWidth + 1;
        }).concat(document.documentElement.scrollWidth > innerWidth + 1 ? ['overflow'] : []);
      });
      assert.deepEqual(errors, [], 'Viewport ' + width + ' × ' + height + ' ' + errors);
    };
    await checkSize();
    await page.getByLabel('Enter a name').fill(name);
    await page.locator('#submit').click();
    assert.ok(await page.locator('#growing').isHidden());
    assert.ok(await page.locator('#replay').isHidden());
    await result(page, name);
    await checkSize();
    if (width === 375) await audit(page, 'mobile · right-to-left name');
    await page.locator('#again').click();
  }
  // A very short phone can scroll. Its viewport and page centers differ.
  await page.setViewportSize({ width: 320, height: 480 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForSelector('#motion[aria-label="Pause motion"]');
  await enter(page, 'Iris');
  await page.evaluate(() => window.scrollTo(0, 0));
  await centeredSequence(page);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  assert.ok(await page.evaluate(() => scrollY > 0));
  await centeredSequence(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await result(page, 'Iris');
  assert.ok(await page.locator('#replay').isHidden());
  console.log('✓ eight viewports · scroll, reduced motion, Unicode and live preference changes');
  await page.close();
}

async function illustration() {
  const page = await open({ width: 390, height: 844, fallback: true });
  assert.ok(await page.locator('#motion').isHidden());
  await enter(page, 'Zoë');
  await result(page, 'Zoë');
  assert.ok(await page.locator('#replay').isHidden());
  const image = () => page.locator('#stage canvas').evaluate(canvas => canvas.toDataURL());
  const before = await image();
  await page.locator('#right').click();
  assert.ok(before !== await image(), 'The illustrated flower rotates');
  await page.locator('#reset').click();
  assert.ok(before === await image(), 'Reset restores the cached illustration');
  await downloadPrint(page);
  await page.locator('#about').click();
  await page.locator('#about-dialog a[href="./flower.html"]').click();
  await page.waitForSelector('.garden');
  assert.ok(page.url().endsWith('/flower.html'));
  await page.locator('#motion').click();
  await page.waitForSelector('body.still');
  assert.equal(await page.locator('.flower__line:visible').count(), 3);
  await audit(page, 'original garden');
  await page.locator('nav a').click();
  await page.waitForSelector('#submit:enabled');
  assert.equal(page.url(), site.href);
  console.log('✓ illustrated fallback and the original garden round trip');
  await page.close();
}

try {
  browser = await engine.launch(options);
  console.log(engine.name(), browser.version(), site.href);
  await checkCinema(browser,site.href);
  await checkCinema(browser,site.href,true);
  await checkRecipient(browser,site.href);
  await checkRecipient(browser,site.href,true);
  await checkCollection(browser,site.href);
  await checkCollection(browser,site.href,true);
  await desktop();
  await mobile();
  await illustration();
  assert.deepEqual(faults, []);
  console.log('✓ no unexpected requests, script errors or HTTP failures');
} finally {
  if (faults.length) console.error(faults);
  await browser?.close();
  await server?.close();
}
