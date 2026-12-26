// The parts of the page that carry on by themselves: the street's 47 windows, and the desk's printer, micro:bit and LED.
// Each painting has two halves: how it rests, and what changes. Everything is drawn in the painting's own pixels.
const W = 640, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const scene = () => document.documentElement.dataset.land;

/** Runs a drawing loop only while the thing can be seen, twelve pictures a second. */
const whileSeen = (box, frame, { calm, near }) => {
  let seen = false, running = false, last = 0;
  const step = now => { if (!seen || document.hidden || !box.isConnected) { running = false; return; } if (now - last > 80) { last = now; frame(now); } if (calm.matches) { running = false; return; } requestAnimationFrame(step); };
  const wake = () => { if (!running && seen) { running = true; requestAnimationFrame(step); } };
  const soon = new IntersectionObserver(([e]) => { if (e.isIntersecting) { soon.disconnect(); near?.(); } }, { rootMargin: '900px' });
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { threshold: 0.25 });
  soon.observe(box); watch.observe(box); document.addEventListener('visibilitychange', wake);
  return { wake, get seen() { return seen; }, close() { soon.disconnect(); watch.disconnect(); document.removeEventListener('visibilitychange', wake); seen = false; } };
};

/* ---------- The street ---------- */
export const createStreet = (box, { calm, tell, cue }) => {
  const H = 250, place = box.querySelector('i'), canvas = document.createElement('canvas'), g = canvas.getContext('2d'), button = document.querySelector('[data-lights]'), count = document.querySelector('[data-awake]');
  canvas.width = W; canvas.height = H; canvas.setAttribute('aria-hidden', 'true');
  let art = null, lit = [], due = [], begun = false, dirty = true, showing = '', all = 47;
  /** Every pixel that changes belongs to the window nearest to it, so each window brings its own light. */
  const read = async id => {
    const [img, spots] = await Promise.all([picture(`/worlds/street-${id}.png`), fetch(`/worlds/street-${id}.json`).then(r => r.json())]);
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), k = c.getContext('2d', { willReadFrequently: true });
    k.drawImage(img, 0, -H);
    const from = new Uint32Array(k.getImageData(0, 0, W, H).data.buffer), windows = [], own = new Int16Array(W * H).fill(-1);
    for (let i = 0; i < spots.length; i += 4) windows.push({ x: spots[i], y: spots[i + 1], w: spots[i + 2], h: spots[i + 3], cx: spots[i] + spots[i + 2] / 2, cy: spots[i + 1] + spots[i + 3] / 2 });
    for (let o = 0; o < own.length; o++) if (from[o]) {
      const x = o % W, y = o / W | 0; let best = 1e9;
      windows.forEach((q, n) => { const d = (q.cx - x) ** 2 + (q.cy - y) ** 2; if (d < best) { best = d; own[o] = n; } });
    }
    return { from, own, windows };
  };
  const wave = to => {
    const now = performance.now(), order = art.windows.map((q, n) => [n, q.cx + ((n * 37) % 11) * 13]).sort((a, b) => a[1] - b[1]);
    due = []; order.forEach(([n], i) => { if (lit[n] !== to) due.push({ n, to, at: calm.matches ? 0 : now + i * 46 }); });
    loop.wake();
  };
  const frame = now => {
    if (!art) return;
    if (!begun) { begun = true; wave(true); }
    if (due.length) { due = due.filter(d => { if (d.at > now) return true; lit[d.n] = d.to; dirty = true; return false; }); }
    if (!dirty) return;
    dirty = false;
    const image = g.createImageData(W, H), px = new Uint32Array(image.data.buffer), { from, own } = art;
    for (let o = 0; o < px.length; o++) if (own[o] >= 0 && lit[own[o]]) px[o] = from[o];
    g.putImageData(image, 0, 0);
    const up = lit.filter(Boolean).length;
    if (count && !count.dataset.done) { count.textContent = up; if (up === all) { count.dataset.done = '1'; count.style.minWidth = ''; } }
    if (button) button.textContent = up > all / 2 || due.some(d => d.to) ? 'Lights out' : 'Wake them up';
  };
  const dress = async () => {
    const id = scene(); if (id === showing) return; showing = id;
    try {
      const next = await read(id); if (id !== showing) return;
      art = next; all = art.windows.length; if (lit.length !== all) lit = Array(all).fill(false);
      dirty = true; place.classList.add('live'); if (!canvas.isConnected) place.append(canvas);
      if (count && !begun) { count.style.minWidth = `${count.offsetWidth}px`; }
      loop.wake();
    } catch { /* the painting underneath already shows them lit */ }
  };
  const loop = whileSeen(box, frame, { calm, near: dress });
  canvas.addEventListener('click', e => {
    if (!art) return;
    const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
    let best = 18, hit = -1; art.windows.forEach((q, n) => { const d = Math.hypot(Math.max(0, Math.abs(q.cx - x) - q.w / 2), Math.max(0, Math.abs(q.cy - y) - q.h / 2)); if (d < best) { best = d; hit = n; } });
    if (hit < 0) return;
    cue('window');
    due = due.filter(d => d.n !== hit); lit[hit] = !lit[hit]; dirty = true; loop.wake();
  });
  if (button) button.onclick = () => { if (!art) return; const to = lit.filter(Boolean).length <= all / 2; button.textContent = to ? 'Lights out' : 'Wake them up'; wave(to); cue('window'); tell(to ? `All ${all} windows are lit.` : 'The street is asleep.'); };
  return { dress: () => showing && dress(), close: () => { loop.close(); if (count) count.textContent = all; }, get state() { return { lit: lit.filter(Boolean).length, due: due.length }; } };
};

/* ---------- The desk ---------- */
const LEDS = [['.#.#.', '#####', '#####', '.###.', '..#..'], ['.....', '.#.#.', '.###.', '..#..', '.....'], ['.....', '.#.#.', '.....', '#...#', '.###.'], ['#...#', '.#.#.', '..#..', '..#..', '..#..'], ['..###', '...#.', '...#.', '#..#.', '.##..'], ['.###.', '#.#.#', '#####', '#####', '#.#.#'], ['.##..', '###..', '.####', '.###.', '.....']];
const NAMES = ['a heart', 'a heart', 'a smile', 'a Y', 'a J', 'a ghost', 'a duck'];
// What the printer makes, 45 wide and 30 tall: 1, 2 and 3 are the plastic in shade, in the open and catching light.
const PRINTS = (() => {
  const make = f => Array.from({ length: 31 }, (_, b) => Array.from({ length: 45 }, (_, a) => f(a, b)));
  const leaf = [[0, 30], [3, 25], [6, 27], [5, 19], [10, 23], [11, 20], [17, 21], [15, 16], [18, 14], [10, 9], [11, 6], [1.2, 8], [1.2, 4], [-1.2, 4], [-1.2, 8], [-11, 6], [-10, 9], [-18, 14], [-15, 16], [-17, 21], [-11, 20], [-10, 23], [-5, 19], [-6, 27], [-3, 25]];
  const inside = (x, y, P) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) on = !on; return on; };
  const stand = (a, b) => b < 4 && Math.abs(a - 22) < 15 - b ? (b === 3 ? 3 : b === 0 ? 1 : 2) : 0;
  const maple = make((a, b) => stand(a, b) || (inside(a - 22, b, leaf) ? !inside(a - 23, b, leaf) || !inside(a - 22, b + 1, leaf) ? 3 : !inside(a - 21, b, leaf) || !inside(a - 22, b - 1, leaf) ? 1 : 2 : 0));
  const palm = make((a, b) => {
    const s = stand(a, b); if (s) return s;
    const x = a - 22, lean = Math.round(Math.sin(b * 0.09) * 2); if (b < 20 && Math.abs(x - lean) < 2) return x < lean ? 3 : b % 3 ? 2 : 1;
    for (const [l, up] of [[-17, -1], [-15, 5], [-8, 9], [2, 10], [9, 8], [15, 4], [17, -2]]) { const t = (x - 2) / (l - 2); if (t >= 0 && t <= 1) { const y = 20 + up * 2.1 * t * (1.25 - t) - 5 * t * t; if (Math.abs(b - y) < 1.9 - t) return b > y + 0.4 ? 3 : (a + b) % 3 ? 2 : 1; } }
    return Math.hypot(x - 2, b - 19) < 2.6 ? 1 : 0;
  });
  return [null, maple, palm];
})();
const PRINTED = ['a boat', 'a maple leaf', 'a palm tree'];
export const createBench = (box, { calm, tell }) => {
  const H = 300, canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H; canvas.setAttribute('aria-hidden', 'true'); g.imageSmoothingEnabled = false;
  let art = null, showing = '', pattern = 0, chosen = -9e9, shape = 0, began = null;
  const LAYERS = 31, SECONDS = 26, REST = 9;
  const read = async id => {
    const img = await picture(`/worlds/desk-${id}.png`), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), k = c.getContext('2d', { willReadFrequently: true });
    k.drawImage(img, 0, -H);
    const at = (x, y) => `rgb(${[...k.getImageData(x, y, 1, 1).data].slice(0, 3).join()})`;
    return { moving: c, tube: at(551, 24), led: at(377, 204), plastic: [at(520, 172), at(530, 176), at(520, 170)] };
  };
  const frame = now => {
    if (!art) return;
    began ??= now;
    let t = (now - began) / 1000;
    // Printing, then a rest with the finished piece, then the next one.
    if (t > SECONDS + REST) { began = now; shape = (shape + 1) % 3; t = 0; }
    const done = calm.matches ? 1 : clamp(t / SECONDS), layer = Math.min(LAYERS, Math.floor(done * (LAYERS + 0.999))), busy = done < 1;
    const row = (done * (LAYERS + 1)) % 1, dx = busy ? Math.round((Math.floor(row * 2) % 2 ? 1 - (row * 2) % 1 : (row * 2) % 1) * 34 - 26) : 0;
    const rise = busy ? 33 - Math.round(layer * 33 / LAYERS) : 0; // how far below its resting height the head is
    const M = art.moving;
    g.clearRect(0, 0, W, H);
    // The print, from the bed up
    if (shape === 0) g.drawImage(M, 505, 181 - layer, 50, layer, 505, 181 - layer, 50, layer);
    else for (let b = 0; b < layer; b++) for (let a = 0; a < 45; a++) { const v = PRINTS[shape][b][a]; if (v) { g.fillStyle = art.plastic[v - 1]; g.fillRect(508 + a, 180 - b, 1, 1); } }
    // Gantry, head and the filament feeding it
    g.drawImage(M, 464, 116, 62, 17, 464, 116 + rise, 62, 17); g.drawImage(M, 552, 116, 43, 17, 552, 116 + rise, 43, 17);
    g.drawImage(M, 490, 120, 26, 8, 526, 120 + rise, 26, 8);
    g.drawImage(M, 526, 98, 26, 50, 526 + dx, 98 + rise, 26, 50);
    g.fillStyle = art.tube; let px = 9e9, py = 0;
    for (let a = 0; a <= 1; a += 0.008) { const u = 1 - a, x = Math.floor(u * u * 551 + 2 * u * a * (586 + dx * 0.3) + a * a * (538 + dx)), y = Math.floor(u * u * 24 + 2 * u * a * (62 + rise * 0.3) + a * a * (98 + rise)); if (x !== px || y !== py) g.fillRect(x, y, 1, 1); px = x; py = y; }
    // The micro:bit's heart beats until someone asks for something else
    const own = now - chosen < 9000, p = own ? pattern : calm.matches ? 0 : Math.floor(now / 520) % 3 === 2 ? 1 : 0;
    g.fillStyle = art.led; LEDS[p].forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') g.fillRect(377 + i * 3, 201 + j * 3, 2, 2); }));
    if (calm.matches || Math.floor(now / 700) % 2) g.drawImage(M, 427, 233, 9, 9, 427, 233, 9, 9);
  };
  const dress = async () => {
    const id = scene(); if (id === showing) return; showing = id;
    try { const next = await read(id); if (id !== showing) return; art = next; box.classList.add('live'); if (!canvas.isConnected) box.prepend(canvas); loop.wake(); } catch { /* the still painting stays */ }
  };
  const loop = whileSeen(box, frame, { calm, near: dress });
  const bit = box.querySelector('[data-bit]'), printer = box.querySelector('[data-print]');
  if (bit) bit.onclick = () => { pattern = performance.now() - chosen > 9000 || pattern === LEDS.length - 1 ? 2 : pattern + 1; chosen = performance.now(); tell(`The micro:bit shows ${NAMES[pattern]}.`); loop.wake(); };
  if (printer) printer.onclick = () => { shape = (shape + 1) % 3; began = performance.now(); tell(`Printing ${PRINTED[shape]}.`); loop.wake(); };
  return { dress: () => showing && dress(), close: loop.close, get state() { return { shape, began, pattern }; }, set at(s) { began = performance.now() - s * 1000; } };
};
