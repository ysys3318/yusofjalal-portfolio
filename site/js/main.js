// Pages are plain HTML at real URLs. This keeps one stage alive while you move between them.
import { createStage } from './stage.js';
import { clamp, smooth } from './math.js';
import { HOMES, memory, otherHome, SCENES } from './scenes.js';
import { calm, debugging, noGL } from './prefs.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const root = document.documentElement;

/* ---------- Furniture that stays put between pages ---------- */
const canvas = el('canvas', { id: 'stage' });
canvas.setAttribute('aria-hidden', 'true');
const phoneUI = el('div', { id: 'phone', role: 'group', ariaLabel: 'Talatna on the phone' });
const say = el('p', { className: 'hidden', role: 'status' });
const placeName = el('b'), placeWhen = el('span'), placeThumb = el('img', { alt: '', width: 96, height: 60 });
const placeButton = el('button', { id: 'place', type: 'button', ariaHasPopup: 'dialog' }, placeThumb, el('span', {}, placeName, placeWhen));
document.body.prepend(canvas);
document.body.append(phoneUI, placeButton, say);

/* ---------- Scene changes ---------- */
const dress = s => {
  root.dataset.ink = s.ink;
  root.dataset.scene = s.id;
  root.style.setProperty('--accent', s.accent);
  root.style.setProperty('--deep', s.deep);
  root.style.setProperty('--veil', s.veil);
  $('meta[name=theme-color]')?.setAttribute('content', s.deep);
  placeName.textContent = s.name;
  placeWhen.textContent = HOMES[s.home];
  placeThumb.src = `/worlds/${s.id}-thumb.png`;
  placeButton.ariaLabel = `Change the scenery. Now ${s.name}, ${HOMES[s.home]}`;
  $$('[data-other-home]').forEach(n => { n.textContent = HOMES[otherHome(s.home)]; });
  $$('#picker button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scene === s.id)));
};
let current = memory.scene();

let stage = null;
try {
  stage = noGL ? null : createStage(canvas, {
    scene: s => { current = s; dress(s); say.textContent = `Now in ${s.name}, ${HOMES[s.home]}.`; },
    frame: () => placePhone(),
    lost: () => flat(),
  });
} catch (e) { console.error(e); }

// Without WebGL the painted scene still fills the page.
const flat = () => { root.classList.add('flat'); root.style.setProperty('--flat', `url(/worlds/${current.id}-flat.png)`); };
const choose = s => {
  if (stage && !root.classList.contains('flat')) stage.goTo(s);
  else { current = s; memory.visit(s); dress(s); flat(); }
};

/* ---------- Place picker ---------- */
const picker = el('dialog', { id: 'picker', ariaLabel: 'Choose the scenery' });
for (const home of Object.keys(HOMES)) {
  const list = el('ul');
  for (const s of SCENES.filter(x => x.home === home)) {
    const b = el('button', { type: 'button' }, el('img', { src: `/worlds/${s.id}-thumb.png`, alt: '', width: 96, height: 60, loading: 'lazy' }), el('b', { textContent: s.name }), el('span', { textContent: s.when }));
    b.dataset.scene = s.id;
    b.addEventListener('pointerenter', () => stage?.preload(s));
    b.addEventListener('focus', () => stage?.preload(s));
    b.addEventListener('click', () => { picker.close(); choose(s); });
    list.append(el('li', {}, b));
  }
  picker.append(el('section', {}, el('h2', { textContent: HOMES[home] }), list));
}
document.body.append(picker);
placeButton.addEventListener('click', () => { picker.showModal(); $('[aria-pressed=true]', picker)?.focus(); });
picker.addEventListener('close', () => placeButton.focus({ preventScroll: true }));
picker.addEventListener('click', e => { if (e.target === picker) picker.close(); });

/* ---------- The app's own controls, laid over the phone's screen in its own points ---------- */
const spots = [
  ['app0', [16, 583, 386, 126], 'Open Friday outing', 'app1'],
  ['app1', [20, 61, 46, 46], 'Back to hangouts', 'app0'],
  ['app1', [290, 330, 133, 58], 'Fair Share', 'app2'],
  ['app2', [20, 61, 46, 46], 'Back to hangouts', 'app0'],
  ['app2', [154, 330, 131, 58], 'Purchases', 'app1'],
].map(([on, [x, y, w, h], name, to]) => {
  const b = el('button', { type: 'button', ariaLabel: name });
  Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  b.addEventListener('click', () => {
    const a = acts.find(n => n.dataset.pose === to);
    if (!a) return;
    stage.nudge((x + w / 2) / 220 - 1, (y + h / 2) / 478 - 1);
    scrollTo({ top: a.offsetTop + 4, behavior: calm.matches ? 'auto' : 'smooth' });
  });
  phoneUI.append(b);
  return { on, b };
});
let phoneLive = null;
const placePhone = () => {
  const { m, usable } = stage.phoneMatrix();
  if (usable) phoneUI.style.transform = `matrix3d(${[...m].map(v => v.toFixed(6)).join()})`;
  if (usable !== phoneLive) { phoneLive = usable; phoneUI.inert = !usable; phoneUI.classList.toggle('on', usable); }
};

/* ---------- Scrolling between acts ---------- */
let acts = [], stops = [], at = 0;
const act = () => acts[Math.round(at)];
const measure = () => {
  acts = $$('main .act');
  stops = acts.map(a => { const top = a.offsetTop; return [top, Math.max(top, top + a.offsetHeight - innerHeight)]; });
  scrolled();
};
const scrolled = () => {
  if (!acts.length) return;
  const y = scrollY;
  let i = 0;
  while (i < acts.length - 1 && y >= stops[i + 1][0]) i++;
  let t = 0;
  if (i < acts.length - 1 && y > stops[i][1]) t = clamp((y - stops[i][1]) / (stops[i + 1][0] - stops[i][1]));
  const before = act();
  at = i + t;
  const still = calm.matches ? Math.round(t) : t;
  acts.forEach((a, k) => {
    const d = k - (i + still), show = d > 0 ? smooth(0.13, 0.01, d) : smooth(0.18, 0.03, -d);
    const c = a.firstElementChild;
    c.style.opacity = show;
    c.style.setProperty('--d', calm.matches ? 0 : clamp(d, -1, 1).toFixed(3));
    c.classList.toggle('off', show < 0.5);
  });
  const next = acts[Math.min(i + 1, acts.length - 1)];
  stage?.aim(acts[i].dataset.pose, next.dataset.pose, still);
  if (act() !== before) entered(act());
  root.classList.toggle('scrolled', y > 40);
};
const entered = a => {
  root.dataset.stage = /^(logo|app|fan)/.test(a.dataset.pose) && stage ? 'talatna' : 'home';
  spots.forEach(({ on, b }) => { b.hidden = on !== a.dataset.pose; });
};
addEventListener('scroll', scrolled, { passive: true });
addEventListener('resize', measure);
// Tabbing to a link inside a faded act brings that act on stage.
document.addEventListener('focusin', e => {
  const a = e.target.closest?.('.act');
  if (a && a !== act() && e.target.matches(':focus-visible')) scrollTo({ top: a.offsetTop, behavior: calm.matches ? 'auto' : 'smooth' });
});
const glide = id => { const a = document.getElementById(id); if (a) { scrollTo({ top: a.offsetTop, behavior: calm.matches ? 'auto' : 'smooth' }); a.querySelector('h1,h2')?.focus({ preventScroll: true }); } };

/* ---------- Page setup ---------- */
const wire = () => {
  $$('[data-other-home]').forEach(n => { n.textContent = HOMES[otherHome(current.home)]; });
  $$('main h1, main h2').forEach(h => { h.tabIndex = -1; });
  $$('[data-travel]').forEach(b => b.addEventListener('click', () => (stage && !root.classList.contains('flat') ? stage.travel() : choose(memory.last(otherHome(current.home))))));
  measure();
  entered(act());
};

/* ---------- Moving between pages without dropping the world ---------- */
history.scrollRestoration = 'manual';
const keep = () => history.replaceState({ y: scrollY }, '');
let visit = 0;
const open = async (url, { y = 0, push = true } = {}) => {
  const n = ++visit, main = $('main');
  try {
    const [html] = await Promise.all([
      fetch(url).then(r => { if (!r.ok && r.status !== 404) throw new Error(r.status); return r.text(); }),
      calm.matches ? 0 : main.animate({ opacity: [1, 0] }, { duration: 180, fill: 'forwards' }).finished,
    ]);
    if (n !== visit) return;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (push) { history.pushState({ y: 0 }, '', url); }
    document.title = doc.title;
    shown = location.pathname;
    const fresh = document.adoptNode($('main', doc));
    main.replaceWith(fresh);
    $$('.bar a').forEach(a => {
      const to = new URL(a.href), here = to.origin === location.origin && to.pathname !== '/' && location.pathname.startsWith(to.pathname);
      if (here) a.setAttribute('aria-current', to.pathname === location.pathname ? 'page' : 'true'); else a.removeAttribute('aria-current');
    });
    at = 0;
    stage?.rebase();
    wire();
    scrollTo(0, y || document.getElementById(location.hash.slice(1))?.offsetTop || 0);
    scrolled(); entered(act());
    if (fresh.dataset.from) stage?.from(fresh.dataset.from);
    if (!calm.matches) fresh.animate({ opacity: [0, 1] }, { duration: 420, easing: 'ease-out' });
    fresh.querySelector('h1')?.focus({ preventScroll: true });
  } catch { location.href = url; }
};
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || a.hasAttribute('download')) return;
  e.preventDefault();
  if (a.pathname === location.pathname) {
    if (a.hash) { keep(); history.pushState({ y: scrollY }, '', a.hash); glide(a.hash.slice(1)); } else scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
    return;
  }
  keep();
  open(a.href);
});
let shown = location.pathname;
addEventListener('popstate', e => {
  if (location.pathname !== shown) { open(location.href, { y: e.state?.y || 0, push: false }); return; }
  scrollTo(0, e.state?.y ?? document.getElementById(location.hash.slice(1))?.offsetTop ?? 0);
});
let saveSoon;
addEventListener('scroll', () => { clearTimeout(saveSoon); saveSoon = setTimeout(keep, 160); }, { passive: true });

/* ---------- Curtain up ---------- */
root.classList.add('js');
root.style.setProperty('--flat', `url(/worlds/${current.id}-flat.png)`);
dress(current);
wire();
const back = history.state?.y;
if (back) scrollTo(0, back); else if (location.hash) scrollTo(0, document.getElementById(location.hash.slice(1))?.offsetTop || 0);
scrolled();
if (stage) {
  const from = $('main').dataset.from;
  if (from && !scrollY && current.home !== from) { current = memory.last(from); dress(current); }
  stage.start(current).then(() => { stage.settle(); root.classList.add('ready'); performance.mark('stage-ready'); }).catch(e => { console.error(e); flat(); });
  if (debugging) window.stage = stage;
} else flat();
