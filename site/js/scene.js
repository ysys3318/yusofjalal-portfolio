// Paints the pixel places. Every frame is worked out at the art's own size, 640 x 360, twelve times a second,
// so it stays true pixels, costs little and works without WebGL. Only pixels that move are touched.
export const W = 640, H = 360;
const N = W * H, FPS = 12;
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];

const hash = (x, y, s) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0;
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) & 0xffffff) / 0xffffff;
};
// Pixels are packed as 0xAABBGGRR.
const blend = (a, b, t) => {
  const m = (s) => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t);
  return (255 << 24 | m(16) << 16 | m(8) << 8 | m(0)) >>> 0;
};

const pixels = async src => {
  const im = new Image();
  im.src = src;
  await im.decode();
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0);
  return new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer);
};

const worlds = new Map(), KEEP = 5; // each place holds about 7 MB of pixels, so only the last few stay ready
/** The pixels of one plane that move, sorted by how. */
const movers = (px, fx, from = null) => {
  const water = [], light = [], sway = [], spray = [], move = new Uint32Array(N);
  for (let i = 0; i < N; i++) {
    const f = px[i] >>> 24 ? fx[i] : from ? from[i] : 0;
    if (!(f & 0xffffff)) continue;
    move[i] = f;
    const r = f & 255, g = f >> 8 & 255, b = f >> 16 & 255;
    if (b === 253) spray.push(i); else if (r > 40) water.push(i); else if (g > 30) light.push(i); else if (b > 10) sway.push(i);
  }
  const pack = list => Uint32Array.from(list);
  return { move, water: pack(water), light: pack(light), sway: pack(sway), spray: pack(spray) };
};
/** Loads a place once. Its layers arrive stacked in one image: sky, clouds, land, near. */
export const load = id => {
  if (!worlds.has(id)) {
    worlds.set(id, Promise.all([pixels(`/worlds/${id}.png`), pixels(`/worlds/${id}-fx.png`)]).then(([art, fx]) => {
      const layer = (a, k) => a.slice(k * N, (k + 1) * N), sky = layer(art, 0), cloud = layer(art, 1), land = layer(art, 2), near = layer(art, 3), open = [], front = [];
      let cloudy = false;
      for (let i = 0; i < N; i++) {
        if (!(near[i] >>> 24)) near[i] = 0; else front.push(i);
        if (!(cloud[i] >>> 24)) cloud[i] = 0; else cloudy = true;
        if (!(land[i] >>> 24)) { land[i] = 0; open.push(i); }
      }
      return { id, sky, cloud, cloudy, land, near, far: land.slice(), drift: -1, open: Uint32Array.from(open), front: Uint32Array.from(front), a: movers(land, layer(fx, 2), layer(fx, 0)), b: movers(near, layer(fx, 3)) };
    }));
  }
  // The one just asked for goes to the back of the line. The front of it is let go.
  const it = worlds.get(id);
  worlds.delete(id); worlds.set(id, it);
  it.catch(() => worlds.delete(id));
  while (worlds.size > KEEP) worlds.delete(worlds.keys().next().value);
  return it;
};
export const kept = () => [...worlds.keys()];

// The clock tower tells the real time in Makkah.
const CLOCK = [329, 73], HAND = { 'makkah-night': 0xffffffff, 'makkah-day': 0xff362a2c };
const clock = (out, now, hand) => {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hour12: false }).format(now).split(':').map(Number);
  for (const [turn, len] of [[(h % 12 + m / 60) / 12, 4.6], [m / 60, 7.6]]) {
    const dx = Math.sin(turn * 2 * Math.PI), dy = -Math.cos(turn * 2 * Math.PI);
    for (let k = -1; k <= len; k += 0.5) out[Math.round(CLOCK[1] + dy * k) * W + Math.round(CLOCK[0] + dx * k)] = hand;
  }
};

const stir = (w, still, out, { move, water, light, sway, spray }, t) => {
  for (const i of light) {
    const p = hash(i % W, i / W | 0, 3);
    // Most lights hold still. A few go dim for a moment.
    if (out[i] === (still[i] || w.sky[i]) && Math.sin(t * (0.5 + p * 1.7) + p * 40) < -0.72) out[i] = blend(out[i], still[i] ? 0xff302018 : w.sky[i > W ? i - W : i], 0.55);
  }
  for (const i of water) {
    const x = i % W, y = i / W | 0, a = (move[i] & 255) / 150;
    const dx = Math.round((Math.sin(y * 0.6 + t * 1.5) + Math.sin(y * 1.55 - t * 1.05 + x * 0.02)) * a * 0.8), from = i + dx;
    if (dx && x + dx >= 0 && x + dx < W && (move[from] & 255) > 40) out[i] = still[from];
    if (a > 0.9 && hash(x >> 1, y, Math.floor(t * 2.5 + hash(x >> 1, y, 1) * 9)) > 0.9968) out[i] = blend(out[i], 0xffffffff, 0.6);
  }
  for (const i of sway) {
    const x = i % W, y = i / W | 0, b = move[i] >> 16 & 255, dx = Math.round(Math.sin(t * 1.25 + y * 0.075 + x * 0.023) * b / 78), from = i + dx;
    if (dx && x + dx >= 0 && x + dx < W && (move[from] >> 16 & 255) > 10 && still[from]) out[i] = still[from];
  }
  for (const i of spray) {
    const x = i % W, y = i / W | 0, core = x > 325;
    // The jet climbs. What it lets go of drifts down and away.
    if (hash(core ? x : x + Math.floor(t * 5) >> 1, y + Math.floor(t * (core ? -30 : 15)) >> (core ? 0 : 1), 5) < (core ? 0.16 : 0.34)) out[i] = blend(out[i], w.sky[i], core ? 0.35 : 0.5);
  }
};
/** Fills two planes: everything behind, and what's close by. */
const compose = (w, far, near, t) => {
  const drift = w.cloudy ? Math.floor(t * 1.6) % W : 0;
  if (drift !== w.drift) {
    w.drift = drift;
    for (const i of w.open) { const x = i % W; w.far[i] = w.cloud[i - x + (x + drift) % W] || w.sky[i]; }
  }
  far.set(w.far); near.set(w.near);
  stir(w, w.land, far, w.a, t); stir(w, w.near, near, w.b, t);
  if (HAND[w.id]) clock(far, new Date(), HAND[w.id]);
};

/** One view of one place. It can be drawn into several canvases and dissolves when the place changes.
    A canvas marked data-part="far" or "near" gets one plane, so the two can slide apart as the page scrolls. */
export const createView = () => {
  const plane = () => { const image = new ImageData(W, H); return { image, px: new Uint32Array(image.data.buffer) }; };
  const far = plane(), near = plane(), all = plane(), oldFar = new Uint32Array(N), oldNear = new Uint32Array(N);
  let world = null, before = null, started = 0, wanted = 0;
  const view = {
    targets: [], onframe: null,
    get id() { return world?.id; },
    async show(id, { cut = false } = {}) {
      const mine = ++wanted, next = await load(id);
      if (mine !== wanted || world === next) return;
      before = cut ? null : world;
      world = next;
      started = performance.now();
      view.draw(performance.now(), true);
    },
    /** Returns true when a new frame was painted. */
    draw(now, force = false) {
      const live = view.targets.filter(c => force || c.dataset.seen !== '0');
      if (!world || !live.length) return false;
      const t = Math.floor(now / 1000 * FPS) / FPS;
      if (!force && t === view.last && !before) return false;
      view.last = t;
      compose(world, far.px, near.px, t);
      if (before) {
        const k = (now - started) / 620 * 65;
        if (k >= 65) before = null;
        else {
          compose(before, oldFar, oldNear, t);
          for (let i = 0; i < N; i++) if (BAYER[(i / W & 7) << 3 | i % W & 7] >= k) { far.px[i] = oldFar[i]; near.px[i] = oldNear[i]; }
        }
      }
      if (live.some(c => !c.dataset.part)) { all.px.set(far.px); for (let i = 0; i < N; i++) if (near.px[i]) all.px[i] = near.px[i]; }
      for (const c of live) (c.ink ||= c.getContext('2d', { alpha: c.dataset.part === 'near' })).putImageData((c.dataset.part === 'near' ? near : c.dataset.part === 'far' ? far : all).image, 0, 0);
      view.onframe?.(live);
      return true;
    },
  };
  return view;
};
