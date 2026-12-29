import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { filmLength } from '../src/atelier/choreography.js';
import { varieties } from '../src/varieties.js';
import { designFor } from '../src/atelier/collection.js';
import { readGift } from '../src/gift.js';

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

function observe(page, site) {
  const errors = [];
  const root = new URL(site);
  page.setDefaultTimeout(30000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('response', r => { if (r.status()>=400) errors.push(r.status()+' '+r.url()); });
  page.on('request', r => {
    const url = new URL(r.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return;
    if (r.method() !== 'GET' || url.origin !== root.origin || url.search ||
        !url.pathname.startsWith(root.pathname)) errors.push('Unexpected request '+url.pathname);
  });
  return errors;
}

async function audit(page) {
  if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({path:axe});
  const issues = await page.evaluate(async () => {
    const result = await window.axe.run(document,{
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},
    });
    return result.violations.map(rule=>[rule.id, ...rule.nodes.map(n=>n.target)]);
  });
  assert.deepEqual(issues,[]);
}

async function ready(page,url) {
  await page.goto(url,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>!document.querySelector('#submit').disabled);
  await page.evaluate(()=>document.fonts.ready);
}

async function fill(page,name) {
  await page.getByLabel('Enter a name').fill(name);
  await page.locator('#name').press('Enter');
}
async function view(page, expected) {
  assert.equal(await page.locator('body').getAttribute('data-view'),expected);
}
async function option(page, id) {
  await page.getByRole('button',{name:'Bouquet options',exact:true}).press('Enter');
  await page.locator('#'+id).press('Enter');
}

// Read compositor screenshots, including HTML overlays. A canvas-only test
// would miss maker UI or a white page painted over a good WebGL frame.
async function frame(page, folder, label) {
  // A paused film clock leaves the dedication at the start of its CSS fade.
  const png = await page.screenshot({ animations: label==='gift'?'disabled':'allow' });
  const result = await page.evaluate(async data=>{
    const source = new Image();
    source.src = 'data:image/png;base64,'+data;
    await source.decode();
    const c = document.createElement('canvas');
    const w = c.width = source.width, h = c.height = source.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(source,0,0);
    const pixels = ctx.getImageData(0,0,w,h).data;
    let peak=0, lit=0, dark=0, sides=0, paper=0, copper=0, corners=0;
    for (let i=0; i<w*h; i++) {
      const x = i%w/w, y = Math.floor(i/w)/h;
      const r = pixels[i*4], g = pixels[i*4+1], b = pixels[i*4+2];
      const m = Math.max(r,g,b);
      peak = Math.max(peak,m);
      if (m > 80) lit++;
      if (m === 0) dark++;
      if (Math.abs(x-.5) > .4 && m > 49) sides++;
      if (Math.abs(x-.5) > .43 && Math.abs(y-.5) > .42) corners = Math.max(corners,m);
      if (r<69 && g>33 && g>r*1.55 && b>r*1.39 && Math.abs(x-.5)<.19) paper++;
      if (r>158 && g>81 && r>b*1.48 && Math.abs(x-.5)<.21 && y>.4 && y<.8) copper++;
    }
    return {peak,lit,dark,sides,paper,copper,corners,jpg:c.toDataURL('image/jpeg',.88).split(',')[1]};
  },png.toString('base64'));
  const {jpg,...stats} = result;
  console.log(label,stats);
  await writeFile(folder+'/'+label+'.jpg',Buffer.from(jpg,'base64'));
  return stats;
}

// Keep the proof small enough to view directly from a CI log. The source
// images here are the fixed test dedications, never opened links or input.
async function contactSheet(page, folder, labels, mobile, prefix='') {
  const {readFile}=await import('node:fs/promises');
  const images=await Promise.all(labels.map(label=>readFile(folder+'/'+label+'.jpg','base64')));
  const data=await page.evaluate(async ({images,mobile})=>{
    const w=mobile?138:262, h=mobile?299:164, cols=mobile && images.length>9 ? 4 : 3;
    const c=document.createElement('canvas');
    c.width=cols*w;
    c.height=Math.ceil(images.length/cols)*h;
    const ctx=c.getContext('2d');
    for(const [index,src] of images.entries()) {
      const img=new Image();
      img.src='data:image/jpeg;base64,'+src;
      await img.decode();
      ctx.drawImage(img,index%cols*w,Math.floor(index/cols)*h,w,h);
    }
    return c.toDataURL('image/webp',.73);
  },{images,mobile});
  if(data.startsWith('data:image/webp')) {
    await writeFile(folder+'/frames.webp',Buffer.from(data.split(',')[1],'base64'));
    if(process.env.GITHUB_ACTIONS) console.log('Glyphbloom frames '+prefix+(mobile?'mobile':'desktop'),data);
  }
}

async function portrait(page) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#print-gift').press('Enter'),
  ]);
  assert.ok(download.suggestedFilename().endsWith('-bouquet.png'));
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  const png = Buffer.concat(chunks);
  assert.equal(png.readUInt32BE(16),1800);
  assert.equal(png.readUInt32BE(20),2250);
  const bands = await page.evaluate(async data=>{
    const img = new Image();
    img.src='data:image/png;base64,'+data;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width=180; canvas.height=225;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img,0,0,180,225);
    return [[12,87],[100,79],[191,30]].map(([y,h])=>{
      const px=ctx.getImageData(15,y,150,h).data;
      let marks=0;
      for(let i=0;i<px.length;i+=4) if(Math.max(px[i],px[i+1],px[i+2])>135) marks++;
      return marks;
    });
  },png.toString('base64'));
  console.log('PNG flower, bow and dedication pixels',bands);
  assert.ok(bands.every(v=>v>5));
}

export async function checkCinema(browser,site,mobile=false) {
  const width=mobile?390:960, height=mobile?844:600;
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,reducedMotion:'no-preference'});
  const errors=observe(page,site);
  const folder='artifacts/film/'+(mobile?'mobile':'desktop');
  await mkdir(folder,{recursive:true});
  // Count draw calls without exposing diagnostics in the public app.
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype;
    window.drawCount=0;
    for(const method of ['drawElements','drawArrays']){
      const draw=gl[method];
      gl[method]=function(...args){ window.drawCount++; return draw.apply(this,args); };
    }
  });
  const epoch=Date.UTC(2026,0,1);
  await page.clock.install({time:epoch});
  await page.clock.pauseAt(epoch+60000);
  await ready(page,site);
  await page.clock.fastForward(80);
  const stage=page.locator('#stage');
  assert.equal(await stage.getAttribute('data-renderer'),'webgl');
  const name=mobile?'Iris':'Luna';
  if (mobile) {
    const next=page.getByRole('button',{name:'Next flower'});
    for (let i=0;i<3;i++) await next.press('Enter');
    await page.clock.fastForward(500);
  }
  await fill(page,name);
  const labels=[];
  let time=0,draws=0,steps=0;
  const start=performance.now();
  for(const [label,seconds] of [
    ['clear',0],['volley',.75],['building',2.6],['flower',5.1],
    ['shop',7.12],['gather',8.92],['paper',10.89],['fold',12.34],
    ['knot',14.17],['bow',15.21],['withdraw',16.54],['gift',filmLength+.2],
  ]) {
    const target=Math.round(seconds*1000);
    while(time<target) {
      const dt=Math.min(target-time,98);
      await page.clock.fastForward(dt);
      steps++;
      time+=dt;
    }
    await view(page,label==='gift'?'gift':'growing');
    assert.equal(await stage.getAttribute('data-renderer'),'webgl');
    assert.ok(await page.locator('#picker').isHidden());
    assert.ok(await page.locator('#controls').isHidden());
    const box=await page.locator('#stage canvas').boundingBox();
    assert.ok(Math.abs(box.x)+Math.abs(box.y)+Math.abs(box.width-width)+Math.abs(box.height-height)<3);
    const stats=await frame(page,folder,label);
    labels.push(label);
    if (label==='clear') assert.equal(stats.peak,0);
    else assert.ok(stats.lit>450,label+' should be visible');
    if(seconds<5.3) assert.equal(stats.corners,0);
    if(label==='shop') assert.ok(stats.sides>500,'Shop lights and window');
    if(label==='fold'||label==='gift') assert.ok(stats.paper>300,mobile?'Midnight paper':'Emerald paper');
    if(label==='bow') assert.ok(stats.copper>500,'Satin bow');
    const sinceLast=await page.evaluate(()=>{const n=window.drawCount;window.drawCount=0;return n;});
    draws+=sinceLast;
  }
  await contactSheet(page,folder,labels,mobile);
  assert.ok(draws>steps && draws<steps*24);
  console.log('Film frame steps, draws, wall ms including captures',width,steps,draws,Math.round(performance.now()-start));
  assert.equal(await page.locator('#recipient').textContent(),name);
  assert.equal(await page.locator('[aria-checked=true]').getAttribute('data-variety'),mobile?'lily':'signature');
  assert.equal(await page.locator('header').isVisible(),false);
  assert.equal(await page.getByRole('button').count(),1);
  await stage.press('ArrowRight');
  await stage.press('Home');
  for(const skip of ['tap','escape']) {
    await option(page,'play-gift');
    await view(page,'growing');
    await page.clock.fastForward(100);
    if(skip==='tap' && mobile) await page.touchscreen.tap(140,290);
    else if(skip==='tap') await page.mouse.click(80,110);
    else await page.keyboard.press('Escape');
    await view(page,'gift');
  }
  if (mobile) {
    await option(page,'play-gift');
    // Turn a phone while the wrapping is in progress, then take away GL.
    for(let i=0;i<113;i++) await page.clock.fastForward(98);
    await page.setViewportSize({width:844,height:390});
    await page.clock.fastForward(98);
    await view(page,'growing');
    const lost = await page.evaluate(()=>{
      const ext=document.querySelector('#stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
      ext?.loseContext();
      return Boolean(ext);
    });
    if(lost) {
      await page.waitForSelector('#stage[data-renderer=canvas]');
      await view(page,'gift');
      assert.equal(await page.locator('#recipient').textContent(),name);
    }
  } else {
    await option(page,'play-gift');
    await page.clock.fastForward(95);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.clock.fastForward(100);
    await page.waitForSelector('body[data-view="gift"] #gift h1:visible');
    assert.equal(await page.locator('#recipient').textContent(),name);
    assert.ok(await page.locator('#play-gift').evaluate(node=>node.hidden));
  }
  assert.deepEqual(errors,[]);
  await page.close();
}

export async function checkRecipient(browser,site,fallback=false) {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=observe(page,site);
  if (fallback) await withoutWebGL(page);
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
      if(window.denyCopy)throw new Error('Unavailable');
      window.clipboardText=text;
    }}});
  });
  await ready(page,site+'#for=Bad&flower=missing');
  await view(page,'home');
  const name=fallback?'ليلى':'Zoë & 月';
  await page.getByRole('button',{name:'Next flower'}).click();
  await fill(page,name);
  await view(page,'gift');
  assert.equal(await page.locator('#stage').getAttribute('data-renderer'),fallback?'canvas':'webgl');
  await audit(page);
  await option(page,'copy-gift');
  const link=await page.evaluate(()=>window.clipboardText);
  assert.deepEqual(readGift(new URL(link).hash),{name,flower:'rose'});
  assert.equal(new URL(link).search,'');
  await page.evaluate(()=>{ window.denyCopy=true; });
  await page.locator('#copy-gift').click();
  assert.equal(await page.locator('#gift-link').inputValue(),link);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement.id==='options');
  await page.locator('#options').press('Enter');
  await audit(page);
  await portrait(page);
  // A fresh navigation must build the gift with no picker click or form fill.
  await page.goto('about:blank');
  await ready(page,link);
  await view(page,'gift');
  assert.equal(await page.locator('#recipient').textContent(),name);
  await option(page,'new-gift');
  await view(page,'home');
  assert.equal(new URL(page.url()).hash,'');
  assert.equal(await page.locator('#name').inputValue(),name);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'name');
  assert.equal(await page.locator('[aria-checked=true]').getAttribute('data-variety'),'rose');
  for(const [width,height] of [[320,480],[844,390],[1240,780]]) {
    await page.setViewportSize({width,height});
    await fill(page,'W'.repeat(32));
    await view(page,'gift');
    const layout=await page.evaluate(()=>{
      const line=document.querySelector('#gift h1 span');
      const r=line.getBoundingClientRect();
      return [r.left>=-1,r.right<=innerWidth+1,r.bottom<=innerHeight+1,line.scrollWidth<=innerWidth];
    });
    assert.ok(layout.every(Boolean),width+'px dedication: '+layout);
    await option(page,'new-gift');
  }
  if(!fallback) {
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForSelector('#motion[aria-label="Pause motion"]');
    await fill(page,'Ayla');
    await page.evaluate(()=>{location.hash='for=Ivy&flower=lotus';});
    await page.waitForFunction(()=>document.querySelector('#recipient').textContent==='Ivy');
    const times=await page.evaluate(async ()=>{
      const result=[];
      let t=performance.now();
      for(let j=0;j<12;j++) {
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const now=performance.now();
        result.push(Math.round(now-t));
        t=now;
      }
      return result.sort((a,b)=>a-b);
    });
    console.log('Chrome frame intervals in ms (median, max)',times[6],times.at(-1));
    const loss=await page.evaluate(()=>{
      const ext=document.querySelector('#stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
      ext?.loseContext();
      return !!ext;
    });
    if(loss) {
      await page.waitForSelector('#stage[data-renderer=canvas]');
      await view(page,'gift');
      assert.equal(await page.locator('#recipient').textContent(),'Ivy');
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Recipient, PNG, disabled clipboard, layout and axe checks',fallback?'illustration':'WebGL');
  await page.close();
}

async function withoutWebGL(page) {
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args) {
      return kind==='webgl2'?null:get.call(this,kind,...args);
    };
  });
}

// Select every bouquet from the real flower strip, returning to the maker
// through the gift menu each time. Each saved picture must include all
// three bands, not just the HTML heading floating over a blank canvas.
export async function checkCollection(browser,site,fallback=false) {
  const mode=fallback?'canvas':'webgl';
  const sizes=[{width:960,height:600},{width:390,height:844}];
  const page=await browser.newPage({viewport:sizes[0],reducedMotion:'reduce'});
  const errors=observe(page,site), labels=varieties.map(item=>item.id);
  const folders=['desktop','mobile'].map(key=>'artifacts/collection/'+mode+'/'+key);
  for(const folder of folders) await mkdir(folder,{recursive:true});
  if(fallback) await withoutWebGL(page);
  await ready(page,site);
  const stage=page.locator('#stage'), visibleCounts=[new Set(),new Set()];
  for(const [i,id] of labels.entries()) {
    if(i) await page.getByRole('button',{name:'Next flower'}).press('Enter');
    assert.equal(await page.locator('[aria-checked=true]').getAttribute('data-variety'),id);
    await fill(page,'Luna');
    await view(page,'gift');
    assert.equal(await page.locator('#recipient').textContent(),'Luna');
    assert.ok((await stage.getAttribute('aria-label')).includes(designFor(id).description));
    assert.equal(await page.getByRole('button').count(),1);
    for(const [j,size] of sizes.entries()) {
      await page.setViewportSize(size);
      await page.waitForFunction(()=>{
        const canvas=document.querySelector('#stage canvas');
        return canvas.width===innerWidth && canvas.height===innerHeight;
      });
      assert.equal(await stage.getAttribute('data-renderer'),mode);
      const stats=await frame(page,folders[j],id);
      assert.ok(stats.lit>3000 && stats.peak>175,id+' finished bouquet');
      visibleCounts[j].add(stats.lit);
    }
    await stage.press('ArrowRight');
    await stage.press('Home');
    await page.getByRole('button',{name:'Bouquet options',exact:true}).press('Enter');
    await portrait(page);
    await page.locator('#new-gift').press('Enter');
    await view(page,'home');
    assert.equal(await page.locator('#name').inputValue(),'Luna');
  }
  for(const [j,set] of visibleCounts.entries()) {
    assert.ok(set.size>=8,'The collection should not repeat a single image');
    await contactSheet(page,folders[j],labels,j===1,mode+'-');
  }
  assert.deepEqual(errors,[]);
  await page.close();
}
