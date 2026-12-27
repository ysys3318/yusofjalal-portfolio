// With tools/serve.py running and Playwright available: node tools/audio/browser.cjs
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const origin = process.env.PORTFOLIO || 'http://127.0.0.1:4173';

// Observe the real decoded sources, including unexpected starts during passive browsing.
// No testing API is shipped with the site.
function observe() {
  const w = window;
  w.log = { contexts: 0, hits: [], loops: 0, simultaneous: 0, pending: 0, ready: 0 };
  const names = new WeakMap(), reads = new WeakMap(), read = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function () {
    const data = await read.call(this);
    reads.set(data, this.url.split('/').pop().split('.')[0]);
    return data;
  };
  w.AudioContext = class extends AudioContext {
    constructor(...a) { super(...a); w.log.contexts++; w.context = this; }
    async decodeAudioData(data) {
      const name = reads.get(data), buffer = await super.decodeAudioData(data);
      names.set(buffer, name);
      if (buffer.duration < 1) w.log.ready++;
      return buffer;
    }
    createBufferSource() {
      const node = super.createBufferSource(), start = node.start.bind(node);
      node.start = (...args) => {
        const name = names.get(node.buffer), log = w.log;
        if (node.loop) log.loops++;
        log.hits.push(name);
        log.simultaneous = Math.max(log.simultaneous, ++log.pending);
        node.addEventListener('ended', () => log.pending--);
        start(...args);
      };
      return node;
    }
  };
}

async function run(engine) {
  const mobile = engine === webkit;
  const b = await engine.launch(mobile ? {} : { channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] });
  try {
    const p = await b.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      isMobile: mobile, hasTouch: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference' });
    const errors = [], audio = [];
    p.setDefaultTimeout(15000);
    p.on('pageerror', e => errors.push(e.message));
    p.on('request', r => { if (/\/audio\/|\/mixer.js/.test(r.url())) audio.push(r.url()); });
    await p.addInitScript(observe);
    const press = sel => mobile ? p.locator(sel).first().tap() : p.locator(sel).first().click();
    const get = () => p.evaluate(() => window.log);
    const at = sel => p.locator(sel).first().evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
    const wait = time => p.waitForTimeout(time);
    await p.goto(origin + '/?place=harbour&there=makkah&sky=night&debug');
    await p.waitForSelector('.ready');
    const control = p.getByRole('button', { name: 'Sound', exact: true });
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
    assert.equal((await get()).contexts, 0);
    assert.deepEqual(audio, []);
    // Let the Mac tour advance, then traverse every section without a click.
    if (!mobile) await p.waitForFunction(() => document.documentElement.dataset.nextplace !== 'makkah', null, {timeout: 26000});
    else await wait(2000);
    await p.evaluate(async () => {
      const end = document.documentElement.scrollHeight - innerHeight;
      for (const direction of [1, -1]) {
        for (let y = 0; y <= end; y += innerHeight / 3) {
          scrollTo({top: direction === 1 ? y : end - y, behavior: 'instant'});
          await new Promise(requestAnimationFrame);
        }
      }
      scrollTo({top: 0, behavior: 'instant'});
    });
    for (const sel of ['.fire', '.street', '#departures', '.foot', '.view']) {
      await at(sel); await wait(sel === '.street' ? 2500 : 800);
    }
    if (!mobile) await p.locator('.sky').hover();
    assert.deepEqual((await get()).hits, []);
    console.log(engine.name(), 'idle, full scroll, automatic animations and reversal silent');
    assert.deepEqual(audio, []);
    await press('.sky'); await wait(1500);
    await p.waitForFunction(() => window.log.ready === 5);
    const expected = ['board','button','medal','place','window'];
    assert.deepEqual(audio.filter(x => x.includes('/audio/')).map(x => x.split('/').pop()).sort(), expected.map(x => x + '.mp3'));


    assert.deepEqual((await get()).hits, ['button']);
    await press('.sound');
    await p.waitForFunction(() => context.state === 'suspended');
    await press('.sky'); await wait(1400);
    assert.deepEqual((await get()).hits, ['button']);
    await press('.sound');
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
    await p.reload();
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
    assert.equal((await get()).contexts, 0);
    await press('[data-atlas]');
    assert.deepEqual((await get()).hits, []);
    await press('[data-to=makkah]');
    await p.waitForFunction(() => document.documentElement.dataset.place === 'makkah');
    await wait(1100);
    assert.deepEqual((await get()).hits, ['place']);
    await at('.awards');
    const medal = '.slot.medal';
    assert.equal(await p.locator(medal).evaluate(el => getComputedStyle(el).webkitTapHighlightColor), 'rgba(0, 0, 0, 0)');
    await press(medal);
    await wait(920);
    if (!mobile) {
      const rect = await p.locator(medal).boundingBox();
      await p.mouse.move(rect.x + rect.width/2, rect.y + rect.height/2);
      await p.mouse.down(); await p.mouse.move(rect.x, rect.y + 120, {steps: 12}); await p.mouse.up();
    }
    await at('.street'); await wait(2400);
    const before = (await get()).hits;
    assert.equal(before.filter(x => x === 'medal').length, mobile ? 1 : 2);
    assert(!before.includes('window'));
    const points = await p.evaluate(async () => {
      const a = await (await fetch('/worlds/street-'+document.documentElement.dataset.land+'.json')).json();
      const b = document.querySelector('.street canvas').getBoundingClientRect(), list = [];
      for(let i=0;i<a.length;i+=4) {
        const x=b.left+(a[i]+a[i+2]/2)*b.width/640, y=b.top+(a[i+1]+a[i+3]/2)*b.height/250;
        if (document.elementFromPoint(x,y)?.matches('.street canvas')) list.push([x,y]);
      }
      return list;
    });
    assert(points.length >= 2);
    for (const xy of points.slice(0,2)) {
      if (mobile) await p.touchscreen.tap(...xy); else await p.mouse.click(...xy);
      await wait(430);
    }
    assert.equal((await get()).hits.filter(x => x === 'window').length, 2);
    await p.evaluate(() => { for(let i=0;i<50;i++) document.querySelector('[data-lights]').click(); });
    await wait(400);
    assert.equal((await get()).hits.filter(x => x === 'window').length, 3);
    assert(!((await get()).hits.includes('button')));
    await at('.bench'); await wait(500);
    await press('[data-bit]');
    await wait(500);
    await press('[data-print]');
    await wait(500);
    assert.equal((await get()).hits.filter(x => x === 'button').length, 2);
    await at('#departures'); await wait(1200);
    if (!mobile) await p.locator('.board .to').first().hover();
    assert(!(await get()).hits.includes('board'));
    await press('.board .to');
    await p.waitForURL('**/projects/');
    await wait(850);
    const log = await get();
    assert.equal(log.hits.filter(x => x === 'board').length, 1);
    assert(log.loops === 0 && log.simultaneous <= 2 && log.contexts === 1);
    assert.equal(log.hits.at(-1), 'board');
    assert.equal(log.hits.filter(x => x === 'button').length, 2);
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'interaction-only playback', log);
    await press('.sound'); await p.reload();
    assert.equal(await control.getAttribute('aria-pressed'), 'false');
  } finally { await b.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) if (!process.argv[2] || process.argv[2] === engine.name()) await run(engine);
})().catch(error => { console.error(error); process.exitCode = 1; });
