// Pages are plain HTML at real URLs. This keeps the devices alive while you move between them.
import { createView, load, W, H } from './scene.js';
import { desktop } from './desktop.js';
import { createGlobe } from './globe.js';
import { createBench, createStreet } from './living.js';
import { createSplit } from './split.js';
import { createAtlas } from './atlas.js';
import { createBoard } from './board.js';
import { createTrend } from './trend.js';
import { calm, debugging, noGL } from './prefs.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, where = window.where;
const tip = Object.assign(document.createElement('div'), { className: 'tip', hidden: true, for: null });
tip.append(''); tip.setAttribute('aria-hidden', 'true'); document.body.append(tip);
// A failed or unsupported audio module must never hold up navigation.
const cue = detail => document.dispatchEvent(new CustomEvent('sound-cue', { detail }));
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
  put('[data-clock=here]', time(where.home));
  put('[data-name=place]', where.PLACES[where.place(where.home)].name);
  put('[data-name=otherplace]', where.PLACES[where.place(where.other)].name);
  for (const id in where.HOMES) put(`[data-clock=${id}]`, time(id));
  $$('[data-pin]').forEach(n => n.setAttribute('aria-pressed', String(n.dataset.pin === where.home)));
  const place = where.PLACES[where.place(where.other)].name, home = where.HOMES[where.other].name;
  $$('.slot[data-act=swap]').forEach(n => { n.dataset.tip = place.includes(home) || home === 'Saudi Arabia' ? `Go to ${place}` : `Go to ${place}, ${home}`; });
  if (!tip.hidden) tip.firstChild.data = tip.for?.dataset.tip || '';
  atlas?.dress();
  put('[data-gap]', `${NUMBER[gap()]} hours`);
  const night = where.light(where.home) === 'night';
  $('[data-act=sky]').setAttribute('aria-label', night ? 'Switch to day' : 'Switch to night');
  $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--top').trim();
};

/* ---------- The paintings ---------- */
const here = createView(), there = createView();
const small = Object.assign(document.createElement('canvas'), { width: W, height: H });
const picture = Object.assign(document.createElement('canvas'), { width: 832, height: 540 }), ink = picture.getContext('2d', { alpha: false });
const seen = new IntersectionObserver(list => { for (const e of list) e.target.dataset.seen = e.isIntersecting ? '1' : '0'; brush(); }, { rootMargin: '80px' });
let stage = null, display = null;
const updateDisplay = now => {
  if (display?.draw(now, calm.matches, stage?.macSeen)) stage?.picture();
};
small.dataset.seen = '1';
// The Mac's screen: the other home, with its own time. Each place is framed again for it, closer in and on whole pixels.
there.onframe = live => {
  if (display || !live.includes(small)) return;
  ink.setTransform(2 / 3, 0, 0, 2 / 3, 0, 0);
  ink.imageSmoothingEnabled = false;
  ink.drawImage(small, ...where.frame(there.id).crop, 416, 270, 0, 0, 1248, 810);
  const light = there.id.endsWith('night'), [place] = there.id.split('-'), home = where.homeOf(place);
  ink.font = '560 78px Handjet'; ink.textBaseline = 'alphabetic';
  // Pale on the night sky, dark by day, because white disappears into a cloud.
  ink.fillStyle = light ? '#fff7e6' : home === 'saudi' ? '#062a3c' : '#10301f'; ink.shadowColor = light ? '#000a' : '#ffffffd0'; ink.shadowBlur = light ? 18 : 26;
  ink.fillText(where.PLACES[place].name, 54, 106); ink.fillText(time(home), 54, 174);
  ink.shadowBlur = 0;
  stage?.picture();
};
let globe = null, split = null, alive = [];
const hang = () => {
  globe?.close(); split?.close(); alive.forEach(a => a.close()); globe = split = null;
  const screen = $('main [data-display]');
  display = screen && desktop(picture, screen);
  if (display) updateDisplay(performance.now());
  else small.dataset.seen = '1';
  const world = $('[data-globe]');
  if (world) globe = createGlobe(world, { calm });
  if (debugging) window.globe = globe;
  const outing = $('[data-split]');
  if (outing) split = createSplit(outing, { calm, tell: say });
  const street = $('.street'), bench = $('.bench'), board = $('[data-board]'), trend = $('[data-trend]');
  alive = [street && createStreet(street, { calm, tell: say, cue }), bench && createBench(bench, { calm, tell: say }), board && createBoard(board, { calm }), trend && createTrend(trend, { calm, tell: say })].filter(Boolean);
  if (debugging) window.alive = alive;
  const top = $$('main .view canvas'), foot = $('.foot canvas');
  seen.disconnect();
  here.targets = top; there.targets = display ? [foot] : [foot, small];
  for (const c of [...top, foot]) { c.dataset.seen = '1'; seen.observe(c); }
  here.draw(performance.now(), true); there.draw(performance.now(), true);
};
let brushing = false;
const brush = () => {
  if (brushing || document.hidden) return;
  brushing = true;
  const step = now => {
    small.dataset.seen = stage?.macSeen ? '1' : '0';
    if (display && stage?.macSeen) updateDisplay(now);
    here.draw(now); there.draw(now);
    const any = [...here.targets, ...there.targets].some(c => c.dataset.seen !== '0');
    const animating = stage?.macSeen && display?.playing;
    if ((!any && !animating) || document.hidden || calm.matches) { brushing = false; return; }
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
/** Go to a scene. step is what changes in where.js, once the next painting and its light are ready. */
const change = async (next, step, { lid = true, sound } = {}) => {
  if (busy) return;
  busy = true;
  if (sound) cue(sound);
  try {
    await Promise.all([load(next), stage?.preload(next)]);
    const shut = lid && stage?.macSeen;
    if (shut) await stage.lid(0);
    step();
    if (lid) stage?.spin('phone');
    await repaint();
    if (shut) await wait(calm.matches ? 0 : 260);
    stage?.lid(1);
  } finally { busy = false; }
};
const arrived = () => say(`Now in ${where.PLACES[where.place(where.home)].name}, ${where.HOMES[where.home].name}.`);
const swap = async () => { await change(where.scene(where.other), () => where.swap(), { sound: 'place' }); arrived(); };
const atlas = createAtlas({
  where, button: $('[data-atlas]'),
  async pick(place) {
    const home = where.homeOf(place), far = home !== where.home;
    if (!far && place === where.place(home)) { where.pick(home, place); speak(); return; }
    await change(where.scene(home, place), () => { if (far) where.swap(); where.pick(home, place); }, { lid: far, sound: 'place' });
    arrived();
  },
  auto() { for (const home in where.HOMES) where.pick(home, null); speak(); say('Each visit starts somewhere new.'); },
  mood(sky) {
    if (sky === where.sky) return;
    const was = where.sky; where.sky = sky; const next = where.scene(where.home); where.sky = was;
    if (next === where.scene(where.home)) { where.setSky(sky); speak(); } else change(next, () => where.setSky(sky), { lid: false, sound: 'button' });
  },
});
/* While you stay put, the Mac's screen moves on to another place in the other home, unless you've picked one there. */
let moved = performance.now(), toured = moved;
addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
const tour = async () => {
  const at = performance.now(), foot = $('.foot canvas');
  if (display || calm.matches || busy || document.hidden || !stage?.macSeen || where.picks[where.other] || foot.dataset.seen !== '0' || !tip.hidden || at - moved < 2500 || at - toured < 15000) return;
  toured = at;
  const home = where.other, all = where.HOMES[home].places, next = all[(all.indexOf(where.place(home)) + 1) % all.length];
  await load(where.scene(home, next));
  if (display || busy || where.other !== home || where.picks[home] || !stage?.macSeen || moved > at || document.hidden) return;
  where.turnTo(home, next); there.show(where.scene(home), { cut: true }); speak();
};
const acts = {
  sky: () => { const place = where.place(where.home), to = where.light(where.home) === 'day' ? 'night' : 'day'; change(`${place}-${to}`, () => where.flip(), { sound: 'button' }); },
  swap: async b => {
    const foot = b.closest('.foot');
    if (foot) scrollTo({ top: 0, behavior: 'instant' });
    await swap();
  },
  pin: async b => {
    const to = b.dataset.pin;
    globe?.look(to);
    if (to === where.home) return;
    await swap();
  },
  browse: () => {
    if (!display || !stage || root.classList.contains('mac-failed')) {
      $('.story').scrollIntoView({ block: 'center' });
      return;
    }
    const now = performance.now();
    say(display.browse(now, calm.matches));
    updateDisplay(now); brush();
  },
  turn: () => { if (stage) { stage.turn(); cue('medal'); } },
  tap: () => { const i = stage?.tap(); if (i != null) say(['Talatna: hangouts', 'Talatna: purchases', 'Talatna: who pays who'][i]); },
};
/* ---------- A device says what it does ---------- */
// The label sits above the 3D layer and follows the device itself: under it, or over it when there's no room below.
const label = r => {
  if (!r) { tip.style.visibility = 'hidden'; return; }
  const w = tip.offsetWidth, h = tip.offsetHeight, bottom = scrollY + innerHeight, below = r.bottom + 14;
  const up = below + h > bottom - 8, over = r.top - h - 14, tight = up && over < scrollY + 76;
  tip.dataset.side = tight ? 'on' : up ? 'over' : 'under';
  const x = Math.min(Math.max((r.left + r.right) / 2, w / 2 + 10), root.clientWidth - w / 2 - 10);
  tip.style.translate = `${Math.round(x - w / 2)}px ${Math.round(tight ? Math.min(r.bottom, bottom) - h - 24 : up ? over : below)}px`;
  tip.style.visibility = 'visible';
};
const name = slot => {
  const to = slot && stage && slot.dataset.tip ? slot : null;
  if (tip.for === to) return;
  tip.for = to; tip.hidden = !to;
  if (to) tip.firstChild.data = to.dataset.tip;
  stage?.label(to?.dataset.object || null);
};
document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') name(e.target.closest?.('.slot') || (document.activeElement?.matches?.('.slot:focus-visible') ? document.activeElement : null)); });
document.addEventListener('focusin', e => { if (e.target.matches?.('.slot:focus-visible')) name(e.target); });
document.addEventListener('focusout', e => { if (e.target === tip.for) name(null); });
document.documentElement.addEventListener('pointerleave', () => name(null));
const status = Object.assign(document.createElement('p'), { className: 'hidden' });
status.setAttribute('role', 'status');
document.body.append(status);
const say = text => { status.textContent = text; };
document.addEventListener('click', e => {
  const link = e.target.closest?.('a[data-object]');
  if (link?.dataset.dragged && e.detail) { e.preventDefault(); delete link.dataset.dragged; }
  const b = e.target.closest?.('[data-act]');
  if (b && (!b.dataset.dragged || e.detail === 0)) acts[b.dataset.act](b);
  if (b) delete b.dataset.dragged;
  if (e.target.closest?.('[data-bit], [data-print]')) cue('button');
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
// The other home has its own links, and the bar would pass over its sky.
new IntersectionObserver(([e]) => root.classList.toggle('ending', e.isIntersecting), { rootMargin: '0px 0px -88% 0px' }).observe($('.foot'));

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
let visit = 0, shown = location.pathname, going = null;
/** You asked for another page, then changed your mind before it arrived. */
const stay = () => { if (going) { visit++; going = null; veil(false, 200); } };
/** The part of the page a link points at. If it's folded, it opens. */
const target = hash => { const t = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null, d = t?.querySelector(':scope > details'); if (d) d.open = true; return t; };
const jump = (hash, y = 0) => {
  const t = target(hash);
  if (t) t.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: y, behavior: 'instant' });
};
/* Pages are fetched as soon as you point at a link, along with the place they stand in. */
const pages = new Map();
const page = url => {
  const key = url.split('#')[0];
  if (!pages.has(key)) {
    const got = fetch(key).then(r => { if (!r.ok && r.status !== 404) throw new Error(r.status); return r.text(); }).then(async html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      await scenery(doc.documentElement.dataset.page);
      return html;
    });
    pages.set(key, got);
    got.catch(() => pages.delete(key));
  }
  return pages.get(key);
};
/** Runs f as if we were on another page. */
const asOn = (id, f) => { const was = where.page; where.page = id; try { return f(); } finally { where.page = was; } };
const scenery = id => { const [a, b] = asOn(id, () => [where.scene(where.home), where.scene(where.other)]); return Promise.allSettled([load(a), load(b), stage?.preload(a)]); }; // a picture that won't load never holds up a page
const open = async (url, { y = 0, push = true } = {}) => {
  const n = ++visit, main = $('main');
  going = new URL(url, location).pathname;
  name(null); atlas.close();
  try {
    const [html] = await Promise.all([page(url), veil(true, 260)]);
    if (n !== visit) return;
    const doc = new DOMParser().parseFromString(html, 'text/html'), id = doc.documentElement.dataset.page;
    await scenery(id);
    if (n !== visit) return;
    if (push) history.pushState({ y: 0 }, '', url);
    document.title = doc.title; root.dataset.page = id; shown = location.pathname; going = null;
    const fresh = document.adoptNode($('main', doc));
    main.replaceWith(fresh);
    $('.bar nav').replaceWith(document.adoptNode($('.bar nav', doc)));
    root.classList.remove('past', 'reading');
    // Each page stands somewhere else in the same home, under the same sky.
    where.page = id; where.dress();
    hang(); speak();
    jump(location.hash, y);
    await Promise.allSettled([here.show(where.scene(where.home), { cut: true }), there.show(where.scene(where.other), { cut: true }), stage?.dress(where.scene(where.home))]);
    stage?.settle();
    veil(false, 420);
    const h = $('h1', fresh);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    brush();
  } catch (e) { if (n !== visit) return; console.warn(e); location.href = url; }
};
const inside = a => a && !a.target && a.origin === location.origin && !/\.\w+$/.test(a.pathname) && a.pathname !== location.pathname;
for (const kind of ['pointerover', 'focusin']) document.addEventListener(kind, e => { const a = e.target.closest?.('a[href]'); if (inside(a) && !navigator.connection?.saveData) page(a.href).catch(() => {}); });
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || /\.\w+$/.test(a.pathname)) return;
  if (a.pathname === going) { e.preventDefault(); return; }
  if (a.pathname === location.pathname) {
    stay(); target(a.hash);
    if (!a.hash) { e.preventDefault(); scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }); }
    return;
  }
  if (a.matches('[data-board] .to')) cue('board');
  e.preventDefault(); keep(); open(a.href);
});
addEventListener('popstate', e => { if (location.pathname !== shown) open(location.href, { y: e.state?.y || 0, push: false }); else { stay(); jump(location.hash, e.state?.y || 0); } });
let soon;
addEventListener('scroll', () => { clearTimeout(soon); soon = setTimeout(keep, 150); }, { passive: true });

/* ---------- Curtain up ---------- */
const flat = () => root.classList.add('flat');
speak(); hang();
jump(location.hash, history.state?.y || 0);
const firstScreen = there.show(where.scene(where.other), { cut: true }).catch(() => {});
Promise.all([here.show(where.scene(where.home), { cut: true }), firstScreen]).then(() => { root.classList.add('painted'); brush(); });
setInterval(() => { speak(); tour(); if (here.id && (where.scene(where.home) !== here.id || where.scene(where.other) !== there.id) && !busy) { where.dress(); repaint(); } }, 4000);
document.fonts.load('560 66px Handjet').then(() => there.draw(performance.now(), true));
(async () => {
  if (noGL) return flat();
  try {
    const { createStage } = await import('./stage.js');
    const clip = Object.assign(document.createElement('div'), { id: 'stage' }), canvas = document.createElement('canvas');
    clip.setAttribute('aria-hidden', 'true');
    const refreshScreen = () => {
      if (display) { updateDisplay(performance.now()); brush(); return; }
      small.dataset.seen = '1';
      there.draw(performance.now(), true);
      brush();
    };
    const s = await createStage({ canvas, clip, firstScreen, refreshScreen, macPicture: picture, onlabel: label, cue, screens: ['/talatna/home.webp', '/talatna/purchases.webp', '/talatna/fair-share.webp'] });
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
