// With tools/serve.py running and Playwright available: node tools/audio/browser.cjs
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const origin = process.env.PORTFOLIO || 'http://127.0.0.1:4173';

// Observe the real decoded sources, including rapid reentry and failed loads.
// No testing API is shipped with the site.
function observe() {
  const w = window;
  w.log = { contexts: 0, active: [], hits: [], layers: 0, simultaneous: 0, pending: 0, ready: 0 };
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
        if (node.loop) {
          log.active.push(name);
          log.layers = Math.max(log.layers, log.active.length);
          // WebKit may omit 'ended' when stop and disconnect occur together.
          const stop = node.stop.bind(node);
          node.stop = () => { stop(); log.active.splice(log.active.indexOf(name), 1); };
        } else {
          log.hits.push(name);
          log.simultaneous = Math.max(log.simultaneous, ++log.pending);
          node.addEventListener('ended', () => log.pending--);
        }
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
    const active = async names => {
      try { await p.waitForFunction(expected => window.log.active.slice().sort().join() === expected, [...names].sort().join()); }
      catch (error) {
        console.error('Expected', names, await p.evaluate(() => [document.documentElement.dataset.scene, scrollY, window.context?.state, window.log]), errors, audio);
        throw error;
      }
    };
    const wait = time => p.waitForTimeout(time);
    await p.goto(origin + '/?place=harbour&there=makkah&sky=night&debug');
    await p.waitForSelector('.ready');
    const control = p.getByRole('button', { name: 'Sound', exact: true });
    assert.equal(await control.getAttribute('aria-pressed'), 'false');
    assert.equal((await get()).contexts, 0);
    assert.deepEqual(audio, []);
    if (mobile) await control.tap(); else await control.press('Space');
    await active(['shore', 'roof']);
    await p.waitForFunction(() => window.log.ready === 4);
    assert(!audio.some(url => url.endsWith('/city.mp3')));
    await press('.sound');
    await p.waitForFunction(() => context.state === 'suspended');
    await press('.sound');
    await p.waitForFunction(() => context.state === 'running');
    await active(['shore', 'roof']);
    await p.reload();
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
    assert.equal((await get()).contexts, 0);
    await press('[data-atlas]');
    await active(['shore', 'roof']);
    console.log(engine.name(), 'opt-in, suspension, reload, Mac silent');

    const scenes = { makkah: ['city','air'], riyadh: ['city','roof'], jeddah: ['shore','spray'],
      cove: ['surf','air'], harbour: ['shore','roof'], gardens: ['air','trees'] };
    for (const [place, layers] of Object.entries(scenes)) {
      if (!(await p.isVisible('#atlas'))) await press('[data-atlas]');
      await press('[data-to=' + place + ']');
      await p.waitForFunction(place => document.documentElement.dataset.place === place, place);
      await active(place === "gardens" && await p.getAttribute("html","data-light") === "night" ? ["air"] : layers);
      for (let i = 0; i < 2; i++) {
        const old = await p.getAttribute('html','data-light');
        await press('.sky');
        await p.waitForFunction(old => document.documentElement.dataset.light !== old, old);
        await active(old === 'day' && place === 'gardens' ? ['air'] : layers);
        await wait(750);
      }
      console.log(engine.name(), place, 'both skies');
    }
    if (await p.getAttribute('html','data-light') !== 'night') { await press('.sky'); await wait(900); }
    await at('.fire'); await active(['embers']);
    for (const s of ['.view','.fire','.foot','.view','.foot','.fire','.view','.foot']) { await at(s); await wait(50); }
    await active(scenes[await p.getAttribute('html','data-nextplace')]);
    await at('.awards'); await active([]);
    const medal = '.slot.medal';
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
    await at('#departures'); await wait(1200);
    if (!mobile) await p.locator('.board .to').first().hover();
    assert(!(await get()).hits.includes('board'));
    await press('.board .to');
    await p.waitForURL('**/projects/');
    await wait(850);
    const log = await get();
    assert.equal(log.hits.filter(x => x === 'board').length, 1);
    assert(log.layers <= 4 && log.simultaneous <= 2 && log.contexts === 1);
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'fire, reverse, footer, medal, windows, board, navigation', log);
    await press('.sound'); await p.reload();
    assert.equal(await control.getAttribute('aria-pressed'), 'false');
  } finally { await b.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) if (!process.argv[2] || process.argv[2] === engine.name()) await run(engine);
})().catch(error => { console.error(error); process.exitCode = 1; });
