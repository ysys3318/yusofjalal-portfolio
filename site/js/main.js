// Pages are plain HTML at real URLs. This keeps the devices alive while you move between them.
import { createView, load, W, H } from './scene.js';
import { createGlobe } from './globe.js';
import { createBench, createStreet } from './living.js';
import { createSplit } from './split.js';
import { calm, debugging, noGL } from './prefs.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, where = window.where;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Words that depend on where you are ---------- */
const time = (home, now = new Date()) => new Intl.DateTimeFormat('en-US', { timeZone: where.HOMES[home].zone, hour: 'numeric', minute: '2-digit' }).format(now).toLowerCase();
const gap = () => {
  const at = z => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric' }).formatToParts(new Date()).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour); };
  return Math.round((at('Asia/Riyadh') - at('America/Halifax')) / 36e5);
};
const NUMBER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const speak = () => {
  const put = (sel, text) => $$(sel).forEach(n => { if (n.textContent !== text) n.textContent = text; });
  put('[data-name=other]', where.HOMES[where.other].name);
  put('[data-clock=other]', time(where.other));
  for (const id in where.HOMES) put(`[data-clock=${id}]`, time(id));
  $$('[data-pin]').forEach(n => n.setAttribute('aria-pressed', String(n.dataset.pin === where.home)));
  $$('.slot[data-act=swap]').forEach(n => { n.dataset.tip = `Go to ${where.HOMES[where.other].name}`; });
  put('[data-gap]', `${NUMBER[gap()]} hours`);
  const night = where.light(where.home) === 'night';
  $('[data-act=sky]').setAttribute('aria-label', night ? 'Switch to day' : 'Switch to night');
  $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--top').trim();
};

/* ---------- The paintings ---------- */
const here = createView(), there = createView();
const small = Object.assign(document.createElement('canvas'), { width: W, height: H });
const picture = Object.assign(document.createElement('canvas'), { width: 1248, height: 810 }), ink = picture.getContext('2d', { alpha: false });
const seen = new IntersectionObserver(list => { for (const e of list) e.target.dataset.seen = e.isIntersecting ? '1' : '0'; brush(); }, { rootMargin: '80px' });
let stage = null;
small.dataset.seen = '1';
// Each place is framed again for the smaller screen: closer in, on whole pixels, around what makes it that place.
const CROP = { makkah: [121, 0], jeddah: [50, 12], harbour: [206, 14], gardens: [140, 62] };
// The Mac's screen: the other home, with its own time.
there.onframe = () => {
  ink.imageSmoothingEnabled = false;
  ink.drawImage(small, ...CROP[there.id], 416, 270, 0, 0, 1248, 810);
  const light = /makkah|harbour/.test(there.id);
  ink.font = '560 78px Handjet'; ink.textBaseline = 'alphabetic';
  ink.fillStyle = light ? '#fff7e6' : '#ffffff'; ink.shadowColor = light ? '#000a' : '#0a3a5acc'; ink.shadowBlur = 18;
  ink.fillText(where.HOMES[where.other].name, 54, 106); ink.fillText(time(where.other), 54, 174);
  ink.shadowBlur = 0;
  stage?.picture();
};
let globe = null, split = null, alive = [];
const hang = () => {
  globe?.close(); split?.close(); alive.forEach(a => a.close()); globe = split = null;
  const world = $('[data-globe]');
  if (world) globe = createGlobe(world, { calm });
  if (debugging) window.globe = globe;
  const outing = $('[data-split]');
  if (outing) split = createSplit(outing, { calm, tell: say });
  const street = $('.street'), bench = $('.bench');
  alive = [street && createStreet(street, { calm, tell: say }), bench && createBench(bench, { calm, tell: say })].filter(Boolean);
  if (debugging) window.alive = alive;
  const top = $$('main .view canvas'), foot = $('.foot canvas');
  seen.disconnect();
  here.targets = top; there.targets = [foot, small];
  for (const c of [...top, foot]) { c.dataset.seen = '1'; seen.observe(c); }
  here.draw(performance.now(), true); there.draw(performance.now(), true);
};
let brushing = false;
const brush = () => {
  if (brushing || document.hidden) return;
  brushing = true;
  const step = now => {
    small.dataset.seen = stage?.macSeen ? '1' : '0';
    here.draw(now); there.draw(now);
    const any = [...here.targets, ...there.targets].some(c => c.dataset.seen !== '0');
    if (!any || document.hidden || calm.matches) { brushing = false; return; }
    setTimeout(() => requestAnimationFrame(step), 1000 / 13);
  };
  requestAnimationFrame(step);
};
document.addEventListener('visibilitychange', brush);
addEventListener('scroll', brush, { passive: true });

/* ---------- Changing home, changing sky ---------- */
const repaint = async () => {
  const cut = { cut: calm.matches };
  await Promise.all([here.show(where.scene(where.home), cut), there.show(where.scene(where.other), cut), stage?.dress(where.scene(where.home))]);
  speak(); brush(); alive.forEach(a => a.dress());
};
let busy = false;
const change = async to => {
  if (busy) return;
  busy = true;
  try {
    // Have the next painting and its light ready before the lid goes down.
    const { day, night } = where.HOMES[where.home], next = to === 'sky' ? (where.light(where.home) === 'day' ? night : day) : where.scene(where.other);
    await Promise.all([load(next), stage?.preload(next)]);
    if (stage?.macSeen) await stage.lid(0);
    if (to === 'sky') where.flip(); else where.swap();
    stage?.spin('phone');
    await repaint();
    if (stage) { await wait(calm.matches ? 0 : 260); stage.lid(1); }
  } finally { busy = false; }
};
const acts = {
  sky: () => change('sky'),
  swap: async b => {
    const foot = b.closest('.foot');
    if (foot) scrollTo({ top: 0, behavior: 'instant' });
    await change('home');
    say(`Now in ${where.HOMES[where.home].name}.`);
  },
  pin: async b => {
    const to = b.dataset.pin;
    globe?.look(to);
    if (to === where.home) return;
    await change('home');
    say(`Now in ${where.HOMES[where.home].name}.`);
  },
  turn: () => stage?.turn(),
  tap: () => { if (stage) say(['Talatna: hangouts', 'Talatna: purchases', 'Talatna: who pays who'][stage.tap()]); },
};
const status = Object.assign(document.createElement('p'), { className: 'hidden' });
status.setAttribute('role', 'status');
document.body.append(status);
const say = text => { status.textContent = text; };
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-act]');
  if (b && !b.dataset.dragged) acts[b.dataset.act](b);
  const tint = e.target.closest?.('[data-tint-to]');
  if (tint) {
    tint.closest('[data-tint]').dataset.tint = tint.dataset.tintTo;
    $$('[data-tint-to]').forEach(n => n.setAttribute('aria-pressed', String(n === tint)));
  }
});

/* ---------- A closer look at a certificate ---------- */
const viewer = Object.assign(document.createElement('dialog'), { className: 'viewer' });
viewer.innerHTML = '<button type="button">Close</button><img>';
viewer.addEventListener('click', e => { if (e.target !== $('img', viewer)) viewer.close(); });
viewer.addEventListener('close', () => { $('img', viewer).removeAttribute('src'); });
document.body.append(viewer);
document.addEventListener('click', e => {
  const a = e.target.closest?.('[data-proof]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  const { w, h } = a.dataset, img = $('img', viewer), alt = $('img', a).alt;
  Object.assign(img, { width: w, height: h, alt, src: a.href });
  viewer.style.setProperty('--ratio', w / h);
  viewer.setAttribute('aria-label', 'Certificate');
  viewer.showModal();
});

/* ---------- The bar steps aside while you read ---------- */
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY, past = y > 60;
  root.classList.toggle('past', past);
  if (Math.abs(y - lastY) > 6) { root.classList.toggle('reading', past && y > lastY); lastY = y; }
}, { passive: true });

/* ---------- Between pages, the page dissolves in the same pixels as the paintings ---------- */
const veil = (() => {
  const canvas = Object.assign(document.createElement('canvas'), { className: 'veil', hidden: true }), g = canvas.getContext('2d');
  canvas.setAttribute('aria-hidden', 'true'); document.body.append(canvas);
  const B = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  let turn = 0;
  /** Closes from the bottom up, or opens the same way. */
  return (close, ms) => {
    if (calm.matches) return Promise.resolve();
    const mine = ++turn, dot = Math.max(3, Math.round(innerWidth / 320)), w = canvas.width = Math.ceil(innerWidth / dot), h = canvas.height = Math.ceil(innerHeight / dot);
    canvas.style.width = `${w * dot}px`; canvas.style.height = `${h * dot}px`; canvas.hidden = false;
    const n = parseInt(getComputedStyle(root).getPropertyValue('--page').trim().slice(1), 16), color = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0, image = g.createImageData(w, h), px = new Uint32Array(image.data.buffer);
    return new Promise(done => {
      let start = 0;
      const step = now => {
        if (mine !== turn) return done();
        start ||= now;
        const p = Math.min(1, (now - start) / ms) * 1.6;
        for (let y = 0, o = 0; y < h; y++) { const k = (p - (1 - y / h) * 0.6) * 64; for (let x = 0; x < w; x++, o++) px[o] = (B[(y & 7) << 3 | x & 7] < k) === close ? color : 0; }
        g.putImageData(image, 0, 0);
        if (p < 1.6) requestAnimationFrame(step); else { if (!close) canvas.hidden = true; done(); }
      };
      requestAnimationFrame(step);
      // A hidden tab stops animating, and the next page shouldn't wait for it.
      setTimeout(() => { if (mine === turn && !close) canvas.hidden = true; done(); }, ms + 300);
    });
  };
})();

/* ---------- Moving between pages without dropping the devices ---------- */
history.scrollRestoration = 'manual';
const keep = () => history.replaceState({ y: scrollY }, '');
let visit = 0, shown = location.pathname;
/** The part of the page a link points at. If it's folded, it opens. */
const target = hash => { const t = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null, d = t?.querySelector(':scope > details'); if (d) d.open = true; return t; };
const jump = (hash, y = 0) => {
  const t = target(hash);
  if (t) t.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: y, behavior: 'instant' });
};
const open = async (url, { y = 0, push = true } = {}) => {
  const n = ++visit, main = $('main');
  try {
    const [html] = await Promise.all([
      fetch(url).then(r => { if (!r.ok && r.status !== 404) throw new Error(r.status); return r.text(); }),
      veil(true, 260),
    ]);
    if (n !== visit) return;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (push) history.pushState({ y: 0 }, '', url);
    document.title = doc.title; root.dataset.page = doc.documentElement.dataset.page; shown = location.pathname;
    const fresh = document.adoptNode($('main', doc));
    main.replaceWith(fresh);
    $('.bar nav').replaceWith(document.adoptNode($('.bar nav', doc)));
    root.classList.remove('past', 'reading');
    hang(); speak();
    jump(location.hash, y);
    stage?.settle();
    veil(false, 420);
    const h = $('h1', fresh);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    brush();
  } catch { location.href = url; }
};
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || /\.\w+$/.test(a.pathname)) return;
  if (a.pathname === location.pathname) {
    target(a.hash);
    if (!a.hash) { e.preventDefault(); scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }); }
    return;
  }
  e.preventDefault(); keep(); open(a.href);
});
addEventListener('popstate', e => { if (location.pathname !== shown) open(location.href, { y: e.state?.y || 0, push: false }); else jump(location.hash, e.state?.y || 0); });
let soon;
addEventListener('scroll', () => { clearTimeout(soon); soon = setTimeout(keep, 150); }, { passive: true });

/* ---------- Curtain up ---------- */
const flat = () => root.classList.add('flat');
speak(); hang();
jump(location.hash, history.state?.y || 0);
Promise.all([here.show(where.scene(where.home), { cut: true }), there.show(where.scene(where.other), { cut: true })]).then(() => { root.classList.add('painted'); brush(); });
setInterval(() => { speak(); if (here.id && where.scene(where.home) !== here.id && !busy) { where.dress(); repaint(); } }, 4000);
document.fonts.load('560 66px Handjet').then(() => there.draw(performance.now(), true));
(async () => {
  if (noGL) return flat();
  try {
    const { createStage } = await import('./stage.js');
    const clip = Object.assign(document.createElement('div'), { id: 'stage' }), canvas = document.createElement('canvas');
    clip.setAttribute('aria-hidden', 'true');
    const s = await createStage({ canvas, clip, macPicture: picture, screens: ['/talatna/home.webp', '/talatna/purchases.webp', '/talatna/fair-share.webp'] });
    await s.dress(where.scene(where.home));
    document.body.append(clip);
    stage = s;
    if (debugging) window.stage = s;
    small.dataset.seen = '1'; there.draw(performance.now(), true);
    s.settle({ first: true });
    root.classList.add('ready');
    s.lid(1); s.picture(); brush();
    performance.mark('devices');
  } catch (e) { console.error(e); flat(); }
})();
