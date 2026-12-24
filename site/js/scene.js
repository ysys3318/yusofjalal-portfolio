// Paints the pixel places. Every frame is worked out at the art's own size, 416 x 234, twelve times a second,
// so it stays true pixels, costs almost nothing and works without WebGL.
export const W = 416, H = 234;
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

const worlds = new Map();
/** Loads a place once. Its layers arrive stacked in one image: sky, clouds, land, near. */
export const load = id => {
  if (!worlds.has(id)) {
    worlds.set(id, Promise.all([pixels(`/worlds/${id}.png`), pixels(`/worlds/${id}-fx.png`)]).then(([art, fx]) => {
      const sky = art.slice(0, N), cloud = art.slice(N, 2 * N), front = art.slice(2 * N, 3 * N), move = new Uint32Array(N);
      const open = [], water = [], light = [], sway = [], spray = [];
      let cloudy = false;
      for (let i = 0; i < N; i++) {
        let f = fx[2 * N + i];
        if (art[3 * N + i] >>> 24) { front[i] = art[3 * N + i]; f = fx[3 * N + i]; }
        if (!(front[i] >>> 24)) { front[i] = 0; open.push(i); f = fx[i]; }
        if (cloud[i] >>> 24) cloudy = true; else cloud[i] = 0;
        move[i] = f;
        const r = f & 255, g = f >> 8 & 255, b = f >> 16 & 255;
        if (b === 253) spray.push(i); else if (r > 40) water.push(i); else if (g > 30) light.push(i); else if (b > 10 && b < 250) sway.push(i);
      }
      return { id, sky, cloud, cloudy, front, move, open: Uint32Array.from(open), water: Uint32Array.from(water), light: Uint32Array.from(light), sway: Uint32Array.from(sway), spray: Uint32Array.from(spray) };
    }));
  }
  return worlds.get(id);
};

// The clock tower tells the real time in Makkah.
const HAND = 0xff485f0a;
const clock = (out, now) => {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hour12: false }).format(now).split(':').map(Number);
  for (const [turn, len] of [[(h % 12 + m / 60) / 12, 6], [m / 60, 9]]) {
    const dx = Math.sin(turn * 2 * Math.PI), dy = -Math.cos(turn * 2 * Math.PI);
    for (let k = 0; k <= len; k += 0.5) out[Math.round(57 + dy * k) * W + Math.round(214 + dx * k)] = HAND;
  }
};

const compose = (w, out, t) => {
  const { sky, cloud, front, move } = w;
  out.set(front);
  const drift = Math.floor(t * 1.6) % W;
  for (const i of w.open) {
    const x = i % W, c = w.cloudy ? cloud[i - x + (x + drift) % W] : 0;
    out[i] = c || sky[i];
  }
  for (const i of w.light) {
    const x = i % W, y = i / W | 0, p = hash(x, y, 3);
    // Most lights hold still. A few go dim for a moment.
    if (Math.sin(t * (0.5 + p * 1.7) + p * 40) < -0.72) out[i] = blend(out[i], front[i] ? 0xff302018 : sky[i > W ? i - W : i], 0.55);
  }
  for (const i of w.water) {
    const x = i % W, y = i / W | 0, a = (move[i] & 255) / 150;
    const dx = Math.round((Math.sin(y * 0.9 + t * 1.5) + Math.sin(y * 2.3 - t * 1.05 + x * 0.03)) * a * 0.62);
    const from = i + dx;
    if (dx && x + dx >= 0 && x + dx < W && (move[from] & 255) > 40) out[i] = front[from] || sky[from];
    if (a > 0.9 && hash(x >> 1, y, Math.floor(t * 2.5 + hash(x >> 1, y, 1) * 9)) > 0.9965) out[i] = blend(out[i], 0xffffffff, 0.6);
  }
  for (const i of w.sway) {
    const x = i % W, y = i / W | 0, b = move[i] >> 16 & 255;
    const dx = Math.round(Math.sin(t * 1.25 + y * 0.11 + x * 0.035) * b / 95);
    const from = i + dx;
    if (dx && x + dx >= 0 && x + dx < W && (move[from] >> 16 & 255) > 10 && front[from]) out[i] = front[from];
  }
  for (const i of w.spray) {
    const x = i % W, y = i / W | 0;
    if (hash(x, y + Math.floor(t * (x < 194 ? -20 : 11)), 5) < (Math.abs(x - 193) < 3 ? 0.14 : 0.42)) out[i] = blend(out[i], w.sky[i], 0.62);
  }
  if (w.id === 'makkah') clock(out, new Date());
};

/** One view of one place. It can be drawn into several canvases and dissolves when the place changes. */
export const createView = () => {
  const frame = new ImageData(W, H), out = new Uint32Array(frame.data.buffer), old = new Uint32Array(N), mix = new Uint32Array(N);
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
      compose(world, out, t);
      if (before) {
        const k = (now - started) / 620 * 65;
        if (k >= 65) before = null;
        else {
          compose(before, old, t);
          for (let i = 0; i < N; i++) mix[i] = BAYER[(i / W & 7) << 3 | i % W & 7] < k ? out[i] : old[i];
          out.set(mix);
        }
      }
      for (const c of live) (c.ink ||= c.getContext('2d', { alpha: false })).putImageData(frame, 0, 0);
      view.onframe?.();
      return true;
    },
  };
  return view;
};
