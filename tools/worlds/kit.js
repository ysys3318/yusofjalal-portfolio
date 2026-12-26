// The painting engine. Runs in macOS's own JavaScript shell (jsc), so there is nothing to install.
//
// A place is real geometry seen through a camera: terrain, walls, water, lamps. It is worked out at the size of the
// finished picture, one sample per pixel, with windows and trims placed on whole pixels. Then every pixel is resolved
// into the place's own short palette. No photographs go in.
var W = 640, H = 360, N = W * H;
const OUT = arguments[0]; // the folder build.py collects from

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => typeof h !== 'string' ? h : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { a = hex(a); b = hex(b); t = clamp(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const times = (c, k) => { c = hex(c); return [c[0] * k, c[1] * k, c[2] * k]; };

const hash = (x, y = 0, s = 0) => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041) | 0;
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) & 0xffffff) / 0x1000000;
};
const rng = seed => { let k = 0; return (a = 1, b) => { const v = hash(k++, seed, 77); return b === undefined ? v * a : a + v * (b - a); }; };
const noise = (x, y, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c + (d - c) * fx - a - (b - a) * fx) * fy;
};
const fbm = (x, y, s = 0, o = 4) => { let v = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { v += a * noise(x, y, s + i * 17); t += a; a *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; } return v / t; };
const ridged = (x, y, s = 0, o = 5) => { let v = 0, a = .5, t = 0, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(2 * noise(x, y, s + i * 17) - 1); n *= n * w; w = clamp(n * 1.6); v += a * n; t += a; a *= .5; x = x * 2.07 + 3.1; y = y * 2.07 + 7.9; } return v / t; };

const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const bayer = (x, y) => (B8[(y & 7) << 3 | x & 7] + .5) / 64;
/** A colour from a list, 0 to 1, in whole steps with a dithered seam. */
const ramp = (cols, v, x, y, seam = .6) => {
  const n = cols.length - 1, f = clamp(v) * n, i = Math.min(n - 1, Math.floor(f));
  return hex((f - i - .5) / seam + .5 > bayer(x, y) ? cols[i + 1] : cols[i]);
};
/** A smooth colour from [position, colour] stops. */
const grade = (stops, v) => {
  if (v <= stops[0][0]) return hex(stops[0][1]);
  for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return hex(stops[stops.length - 1][1]);
};

/* fx: what the site may move. water 0-255 strength, light 0-255, sway 0-255, or spray (253 in the sway channel). */
const WATER = k => [k, 0, 0], LIGHT = k => [0, k, 0], SWAY = k => [0, 0, k], SPRAY = [0, 0, 253];

class Layer {
  constructor(w = W, h = H) {
    this.w = w; this.h = h; const n = w * h;
    this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n);
    this.a = new Uint8Array(n); this.fx = new Uint8Array(n * 3); this.crisp = new Uint8Array(n);
    this.z = new Float32Array(n).fill(1e9);
    // World position and facing, kept for lighting after everything is placed.
    this.wx = new Float32Array(n); this.wy = new Float32Array(n); this.nx = new Float32Array(n); this.ny = new Float32Array(n); this.nz = new Float32Array(n); this.lit = new Uint8Array(n);
  }
  at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? (y | 0) * this.w + (x | 0) : -1; }
  /** crisp pixels skip dithering: windows, lamps, trims, anything placed by hand. */
  put(x, y, c, fx, crisp = 1) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    c = hex(c); const i = y * this.w + x;
    this.r[i] = c[0]; this.g[i] = c[1]; this.b[i] = c[2]; this.a[i] = 1; this.crisp[i] = crisp; this.lit[i] = 0;
    if (fx) { this.fx[i * 3] = fx[0]; this.fx[i * 3 + 1] = fx[1]; this.fx[i * 3 + 2] = fx[2]; } else this.fx[i * 3] = this.fx[i * 3 + 1] = this.fx[i * 3 + 2] = 0;
  }
  /** Same, but hidden behind anything nearer than z. */
  putz(x, y, z, c, fx, crisp = 1) { const i = this.at(x, y); if (i >= 0 && z <= this.z[i]) { this.put(x, y, c, fx, crisp); this.z[i] = z; } }
  get(x, y) { const i = this.at(x, y); return i >= 0 && this.a[i] ? [this.r[i], this.g[i], this.b[i]] : null; }
  tint(x, y, c, k) { const i = this.at(x, y); if (i < 0 || !this.a[i]) return; c = hex(c); this.r[i] += (c[0] - this.r[i]) * k; this.g[i] += (c[1] - this.g[i]) * k; this.b[i] += (c[2] - this.b[i]) * k; }
  add(x, y, c, k) { const i = this.at(x, y); if (i < 0 || !this.a[i]) return; this.r[i] += c[0] * k; this.g[i] += c[1] * k; this.b[i] += c[2] * k; }
  rect(x, y, w, h, c, fx) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c, fx); }
  line(x0, y0, x1, y1, c, fx) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.put(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c, fx); }
  /** Rows of letters. Each letter is looked up in key; a space or dot leaves the pixel alone. */
  sprite(x, y, rows, key, fx) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (key[row[i]]) this.put(x + i, y + j, key[row[i]], typeof fx === 'function' ? fx(row[i]) : fx); }); }
}

/** Upright camera: walls stay vertical, which is what pixel art wants. Metres in, pixels out. */
const camera = ({ f, cx = W / 2, hy, y, x = 0 }) => ({
  f, cx, hy, y, x,
  sx: (X, Z) => cx + f * (X - x) / Z, sy: (Y, Z) => hy - f * (Y - y) / Z,
  X: (px, Z) => (px + .5 - cx) * Z / f + x, Y: (py, Z) => (hy - py - .5) * Z / f + y,
  /** Where the ray through a pixel meets the level plane Y. */
  Z: (py, Y = 0) => f * (y - Y) / (py + .5 - hy),
});

const mark = (L, i, X, Y, nx, ny, nz) => { L.wx[i] = X; L.wy[i] = Y; L.nx[i] = nx; L.ny[i] = ny; L.nz[i] = nz; L.lit[i] = 1; };

/** An upright wall from A to B (left to right as seen). paint(px, py, info) returns a colour, or null to leave a gap. */
const wall = (L, C, ax, az, bx, bz, y0, y1, paint, top) => {
  if (az < 1 || bz < 1) return;
  const sa = C.sx(ax, az), sb = C.sx(bx, bz), x0 = Math.round(sa), x1 = Math.round(sb);
  if (x1 <= x0 || x1 < 0 || x0 > L.w) return;
  const ln = Math.hypot(bx - ax, bz - az), nx = (bz - az) / ln, nz = -(bx - ax) / ln, width = x1 - x0;
  for (let px = Math.max(0, x0); px < Math.min(L.w, x1); px++) {
    const s = clamp((px + .5 - sa) / (sb - sa)), iz = (1 - s) / az + s / bz, z = 1 / iz, u = s / bz / iz, X = ax + (bx - ax) * u;
    const yt = top ? y1 + top(u) : y1, t0 = Math.round(C.sy(yt, z)), t1 = Math.round(C.sy(y0, z));
    for (let py = Math.max(0, t0); py < Math.min(L.h, t1); py++) {
      const i = py * L.w + px;
      if (z >= L.z[i]) continue;
      const Y = C.Y(py, z), c = paint(px - x0, py - t0, { u, v: (Y - y0) / (yt - y0), X, Y, z, width, height: t1 - t0, px, py, nx, nz, ln });
      if (!c) continue;
      L.put(px, py, c.c || c, c.fx, c.crisp || 0); L.z[i] = z;
      if (!c.glow) mark(L, i, X, Y, nx, 0, nz);
    }
  }
};
/** A level patch at height Y, given as corners in order. */
const deck = (L, C, pts, Y, paint) => {
  const P = pts.map(([x, z]) => [C.sx(x, z), C.sy(Y, z)]);
  const y0 = Math.max(0, Math.floor(Math.min(...P.map(p => p[1])))), y1 = Math.min(L.h - 1, Math.ceil(Math.max(...P.map(p => p[1]))));
  const x0 = Math.max(0, Math.floor(Math.min(...P.map(p => p[0])))), x1 = Math.min(L.w - 1, Math.ceil(Math.max(...P.map(p => p[0]))));
  const inside = (x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; };
  for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
    if (!inside(px + .5, py + .5)) continue;
    const z = C.Z(py, Y), i = py * L.w + px;
    if (!(z > 0) || z >= L.z[i]) continue;
    const X = C.X(px, z), c = paint(px, py, { X, Y, z });
    if (!c) continue;
    L.put(px, py, c.c || c, c.fx, c.crisp || 0); L.z[i] = z; if (!c.glow) mark(L, i, X, Y, 0, Y < C.y ? 1 : -1, 0);
  }
};
/** A block standing on y0, turned by yaw. paint(face) gets 'left', 'right' or 'roof' and returns a painter for it. */
const block = (L, C, x, z, w, d, y0, y1, yaw, paint) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]);
  if (P.some(p => p[1] < 4)) return;
  const names = ['front', 'right', 'back', 'left'];
  for (let k = 0; k < 4; k++) { const A = P[k], B = P[(k + 1) % 4]; wall(L, C, A[0], A[1], B[0], B[1], y0, y1, paint(names[k])); }
  if (C.y > y1) deck(L, C, P, y1, paint('roof'));
};

/** Walks every column outward and fills the ground it meets. height(x, z), then colour(x, z, y, normal, px, py). */
const land = (L, C, height, colour, { near = 60, far = 12000, grow = 1.0035, min = .6, eps = .8 } = {}) => {
  for (let px = 0; px < L.w; px++) {
    const dx = (px + .5 - C.cx) / C.f; let low = L.h;
    for (let z = near; z < far && low > 0; z = Math.max(z + min, z * grow)) {
      const x = dx * z + C.x, h = height(x, z), sy = C.sy(h, z);
      if (sy >= low) continue;
      const top = Math.max(0, Math.ceil(sy - .5)), e = Math.max(1, eps * z / C.f);
      if (top >= low) continue;
      const gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e), k = 1 / Math.hypot(gx, 1, gz);
      for (let py = low - 1; py >= top; py--) {
        const i = py * L.w + px;
        if (z >= L.z[i]) continue;
        const c = colour(x, z, h, [-gx * k, k, -gz * k], px, py);
        L.put(px, py, c.c || c, c.fx, 0); L.z[i] = z; mark(L, i, x, h, -gx * k, k, -gz * k);
      }
      low = top;
    }
  }
};

/** Lamps light whatever is near them. Colours stay as albedo until this runs. */
const relight = (L, C, { ambient, sun, lamps = [], cell = 60, only }) => {
  const grid = new Map(), K = (a, b, c) => a * 73856093 ^ b * 19349663;
  for (const l of lamps) { l.c = hex(l.c); const r = Math.ceil(l.r / cell), a = Math.floor(l.x / cell), b = Math.floor(l.z / cell); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const k = K(a + i, b + j); (grid.get(k) || grid.set(k, []).get(k)).push(l); } }
  const none = [];
  for (let i = 0; i < L.a.length; i++) {
    if (!L.lit[i]) continue;
    const x = L.wx[i], y = L.wy[i], z = L.z[i], nx = L.nx[i], ny = L.ny[i], nz = L.nz[i];
    let [r, g, b] = ambient(nx, ny, nz, x, y, z);
    if (sun) { const d = Math.max(0, nx * sun.d[0] + ny * sun.d[1] + nz * sun.d[2]) * (sun.shade ? sun.shade(x, y, z) : 1); r += sun.c[0] * d; g += sun.c[1] * d; b += sun.c[2] * d; }
    for (const l of grid.get(K(Math.floor(x / cell), Math.floor(z / cell))) || none) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z, q = dx * dx + dy * dy + dz * dz;
      if (q > l.r * l.r) continue;
      const d = Math.sqrt(q) + .01, f = 1 - d / l.r, n = clamp((nx * dx + ny * dy + nz * dz) / d * .8 + .2) * f * f * l.p;
      r += l.c[0] / 255 * n; g += l.c[1] / 255 * n; b += l.c[2] / 255 * n;
    }
    L.r[i] *= r; L.g[i] *= g; L.b[i] *= b;
  }
};
/** Air between you and it. */
const haze = (L, amount, colour) => { for (let i = 0; i < L.a.length; i++) if (L.a[i] && L.z[i] < 1e8) { const k = amount(L.z[i], i / L.w | 0, i % L.w); if (k <= 0) continue; const c = hex(typeof colour === 'function' ? colour(i % L.w, i / L.w | 0) : colour), q = L.crisp[i] ? k * .55 : k; L.r[i] += (c[0] - L.r[i]) * q; L.g[i] += (c[1] - L.g[i]) * q; L.b[i] += (c[2] - L.b[i]) * q; } };

/** Soft light spilling out of bright pixels, before the palette turns it into steps. */
const blur = (src, w, h, r) => { let a = src, b = new Float32Array(a.length); for (let pass = 0; pass < 3; pass++) { for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / (2 * r + 1); } } const c = new Float32Array(a.length); for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) c[y * w + x] = s / (2 * r + 1); } } a = c; } return a; };
const bloom = (sources, onto, { over = 170, r = 6, k = .8, mask } = {}) => {
  const { w, h } = onto[0], e = [0, 1, 2].map(() => new Float32Array(w * h));
  for (let i = 0; i < w * h; i++) for (let s = sources.length - 1; s >= 0; s--) { const L = sources[s]; if (!L.a[i]) continue; const m = Math.max(L.r[i], L.g[i], L.b[i]); if (m > over) { const q = (m - over) / (255 - over); e[0][i] = L.r[i] * q; e[1][i] = L.g[i] * q; e[2][i] = L.b[i] * q; } break; }
  const [R, G, B] = e.map(c => blur(c, w, h, r));
  for (const L of onto) for (let i = 0; i < w * h; i++) if (L.a[i]) { const q = k * (mask ? mask(i % w, i / w | 0) : 1) * (L.crisp[i] ? .3 : 1); L.r[i] += R[i] * q; L.g[i] += G[i] * q; L.b[i] += B[i] * q; }
};

/* ---------- Palette ---------- */
const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const lab = (r, g, b) => {
  r = lin[clamp(Math.round(r), 0, 255)]; g = lin[clamp(Math.round(g), 0, 255)]; b = lin[clamp(Math.round(b), 0, 255)];
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, (1.9779984951 * l - 2.428592205 * m + .4505937099 * s) * 1.25, (.0259040371 * l + .7827717662 * m - .808675766 * s) * 1.25];
};
/** Every pixel becomes one of the palette's colours. In between two of them, a dither pattern. */
const resolve = (layers, palette, { seam = .75, tidy = true } = {}) => {
  const cols = [...new Set(palette.map(c => hex(c).map(Math.round).join()))].map(s => s.split(',').map(Number)), P = cols.map(c => lab(...c)), memo = new Map(), n = P.length;
  const pair = (r, g, b) => {
    const k = clamp(r | 0, 0, 255) >> 1 << 14 | clamp(g | 0, 0, 255) >> 1 << 7 | clamp(b | 0, 0, 255) >> 1; let m = memo.get(k); if (m) return m;
    const q = lab(r, g, b); let a = 0, da = 9, s = 0, ds = 9;
    for (let i = 0; i < n; i++) { const p = P[i], d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < da) { da = d; a = i; } }
    const p = P[a], t = [2 * q[0] - p[0], 2 * q[1] - p[1], 2 * q[2] - p[2]];
    for (let i = 0; i < n; i++) { if (i === a) continue; const o = P[i], d = (o[0] - t[0]) ** 2 + (o[1] - t[1]) ** 2 + (o[2] - t[2]) ** 2; if (d < ds) { ds = d; s = i; } }
    const o = P[s], v = [o[0] - p[0], o[1] - p[1], o[2] - p[2]], len = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, at = ((q[0] - p[0]) * v[0] + (q[1] - p[1]) * v[1] + (q[2] - p[2]) * v[2]) / len;
    memo.set(k, m = [a, s, len < .03 ? clamp(at) : 0]); return m;
  };
  const used = new Set();
  for (const L of layers) {
    const id = new Int16Array(L.a.length).fill(-1);
    const sm = L.seam ?? seam; // a layer can ask for flatter shapes
    for (let i = 0; i < id.length; i++) if (L.a[i]) { const [a, s, t] = pair(L.r[i], L.g[i], L.b[i]); id[i] = !L.crisp[i] && (t - .5) / sm + .5 > bayer(i % L.w, i / L.w | 0) ? s : a; }
    // One stray pixel in a flat field is noise, not a decision.
    if (tidy) { const was = id.slice(), w = L.w; for (let i = w; i < id.length - w; i++) { if (id[i] < 0 || L.crisp[i] || L.keep?.[i]) continue; const u = was[i - w]; if (u >= 0 && u !== was[i] && u === was[i + w] && u === was[i - 1] && u === was[i + 1] && u === was[i - w - 1] && u === was[i + w + 1] && u === was[i - w + 1] && u === was[i + w - 1]) id[i] = u; } }
    for (let i = 0; i < id.length; i++) if (id[i] >= 0) { const c = cols[id[i]]; L.r[i] = c[0]; L.g[i] = c[1]; L.b[i] = c[2]; used.add(id[i]); }
  }
  return used.size;
};
/** steps between colours, for building palettes */
const steps = (a, b, n) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));

/* ---------- Skies ---------- */
const sky = (L, stops, wobble = 0, seed = 1) => { for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) L.put(x, y, grade(stops, y + (wobble ? (fbm(x * .006, y * .03, seed, 3) - .5) * wobble : 0)), null, 0); };
const stars = (L, n, low, seed, cols, free = () => true) => { const r = rng(seed); for (let k = 0; k < n; k++) { const x = r(L.w) | 0, y = r() ** 1.5 * low | 0; if (!free(x, y)) continue; const c = cols[r(cols.length) | 0], m = r(); L.put(x, y, mix(L.get(x, y), c, m < .5 ? .4 : m < .85 ? .65 : 1), LIGHT(150)); if (m > .97) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.put(x + i, y + j, mix(L.get(x + i, y + j), c, .35)); } };
/** Billowing or streaked cloud, shaded by how much of it lies towards the light. Wraps at the sides so it can drift. */
const cloudbank = (L, { y0, y1, cover, sx, sy, seed, light = [-.5, -1], cols, warp = 30, detail = 5, lift = 4, gain = 5, soft = .05, fade = .25, alpha }) => {
  const { w, h } = L, d = new Float32Array(w * h), den = (x, y) => { const q = fbm(x * .011, y * .03, seed + 5, 2) * warp; return fbm((x + q) * sx, y * sy + (fbm(x * sx * .6, 3, seed + 9, 2) - .5) * 1.2, seed, detail); };
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = 0; x < w; x++) { let v = den(x, y); const e = smooth(w - 130, w, x); if (e) v = v * (1 - e) + den(x - w, y) * e; const m = smooth(y0, y0 + (y1 - y0) * fade, y) * (1 - smooth(y1 - (y1 - y0) * fade, y1, y)); d[y * w + x] = v - (1 - cover) - (1 - m) * .3; }
  const at = (x, y) => d[clamp(Math.round(y), 0, h - 1) * w + (Math.round(x) + w) % w];
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = 0; x < w; x++) {
    const v = d[y * w + x]; if (v <= 0 || (v < soft && v / soft < bayer(x, y))) continue;
    const s = .4 + (v - at(x + light[0] * lift, y + light[1] * lift)) * gain + (v - at(x + light[0] * lift * 3, y + light[1] * lift * 3)) * gain * .45;
    L.put(x, y, grade(cols, clamp(s)), null, 0); if (alpha) L.alpha && (L.alpha[y * w + x] = alpha);
  }
};

/* ---------- Out ---------- */
/** Four layers and their movement, as raw bytes for build.py. */
const save = (path, layers) => {
  const n = layers[0].w * layers[0].h, art = new Uint8Array(n * 4 * layers.length), fx = new Uint8Array(n * 3 * layers.length);
  layers.forEach((L, k) => { for (let i = 0; i < n; i++) if (L.a[i]) { const o = (k * n + i) * 4; art[o] = clamp(Math.round(L.r[i]), 0, 255); art[o + 1] = clamp(Math.round(L.g[i]), 0, 255); art[o + 2] = clamp(Math.round(L.b[i]), 0, 255); art[o + 3] = 255; for (let c = 0; c < 3; c++) fx[(k * n + i) * 3 + c] = L.fx[i * 3 + c]; } });
  writeFile(path + '.art', art); writeFile(path + '.fx', fx);
  print(JSON.stringify({ name: path.split('/').pop(), w: layers[0].w, h: layers[0].h, layers: layers.length }));
};

/** Piled boulders. Each has a sunlit top, a worn shoulder and a dark gap where it meets its neighbours. */
const boulders = (L, { top, bottom = H, size, squash = .62, seed, cols, light = [-.55, -.83], tone = .5, wet = 0, moss, fx, rough = .16 }) => {
  for (let x = 0; x < L.w; x++) { const t = Math.round(top(x)); for (let y = Math.max(0, t); y < bottom; y++) {
    const s = size, u = x / s + (noise(x * .11, y * .11, seed + 1) - .5) * .35, v = y / (s * squash) + (noise(x * .11, y * .11, seed + 2) - .5) * .35, iu = Math.floor(u), iv = Math.floor(v);
    let a = 9, b = 9, ca = 0, cb = 0, dx = 0, dy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = u - iu - i - .15 - .7 * hash(iu + i, iv + j, seed), q = v - iv - j - .15 - .7 * hash(iu + i, iv + j, seed + 5), d = Math.max(Math.abs(p) * .92, Math.abs(q)) * .55 + Math.hypot(p, q) * .5; if (d < a) { b = a; a = d; ca = iu + i; cb = iv + j; dx = p; dy = q; } else if (d < b) b = d; }
    const id = hash(ca, cb, seed + 9), gap = b - a, plane = Math.sign(dx + (id - .5) * .6) * light[0] * .16;
    let k = tone + (id - .5) * .30 + (dx * light[0] + dy * light[1]) * .72 + plane + (noise(x * .55, y * .6, seed + 3) - .5) * rough;
    if (dy < -.22 && gap > .10) k += .16; if (gap < .05) k = Math.min(k, .02); else if (gap < .11) k -= .26; if (y - t < 1) k += .12;
    if (wet) k -= wet * smooth(6, 0, y - t);
    const m = moss && k > .1 && noise(x * .09, y * .13, seed + 21) > moss.at ? moss.cols : cols;
    L.put(x, y, ramp(m, k, x, y, .4), typeof fx === 'function' ? fx(x, y) : fx, 0);
  } }
};

/** A flat face in space from three or four points [x, y, z]. paint(px, py, {Y, z, n}) like the others. */
const facet = (L, C, pts, paint) => {
  const [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const k = Math.hypot(...n) || 1; n = n.map(q => q / k);
  if (n[0] * (a[0] - C.x) + n[1] * (a[1] - C.y) + n[2] * a[2] > 0) n = n.map(q => -q);
  for (let t = 0; t + 2 < pts.length; t++) {
    const T = [pts[0], pts[t + 1], pts[t + 2]], P = T.map(p => [C.sx(p[0], p[2]), C.sy(p[1], p[2]), 1 / p[2]]), D = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
    if (Math.abs(D) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), x1 = Math.min(L.w - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0]))), y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), y1 = Math.min(L.h - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const e = ((P[1][0] - x - .5) * (P[2][1] - y - .5) - (P[2][0] - x - .5) * (P[1][1] - y - .5)) / D, f = ((P[2][0] - x - .5) * (P[0][1] - y - .5) - (P[0][0] - x - .5) * (P[2][1] - y - .5)) / D, g = 1 - e - f;
      if (e < -1e-4 || f < -1e-4 || g < -1e-4) continue;
      const z = 1 / (e * P[0][2] + f * P[1][2] + g * P[2][2]), i = y * L.w + x; if (z > L.z[i] + .001) continue;
      const q = paint(x, y, { Y: C.Y(y, z), X: C.X(x, z), z, n }); if (!q) continue;
      L.put(x, y, q.c || q, q.fx, q.crisp ?? 1); L.z[i] = z;
    }
  }
};

/** A tree crown: overlapping clumps of leaves, each lit from the sun's side, with loose leaves at the rim. */
const crown = (L, cx, cy, rx, ry, cols, seed, { n = 90, size = [.16, .30], sun = [.5, -.8], sway = 30, leaf = 2, z = 1, airy = .12 } = {}) => {
  const r = rng(seed), s = Math.min(rx, ry), clumps = Array.from({ length: n }, () => { const a = r(Math.PI * 2), d = Math.sqrt(r()) * .94; return [cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry * (Math.sin(a) > 0 ? .82 : 1), r(size[0], size[1]) * s * (1.15 - d * .35)]; }).sort((p, q) => p[1] - q[1] + (hash(p[0], p[1], seed) - .5) * ry * .9);
  for (const [bx, by, b] of clumps) {
    const g = ((bx - cx) / rx * sun[0] + (by - cy) / ry * sun[1]) * .34;
    for (let j = Math.floor(-b - 2); j <= b + 2; j++) for (let i = Math.floor(-b * 1.2 - 2); i <= b * 1.2 + 2; i++) {
      const x = Math.round(bx + i), y = Math.round(by + j), dx = i / (b * 1.2), dy = j / b, d = dx * dx + dy * dy, bit = hash(x / leaf | 0, y >> 1, seed);
      if (d > 1.05 - bit * .55 && !(d < 1.5 && bit < airy)) continue;
      const v = .43 + g + (dx * sun[0] + dy * sun[1]) * .40 + (hash((x + (y >> 1)) / leaf | 0, y >> 1, seed + 7) - .5) * .34;
      L.putz(x, y, z, ramp(cols, v, x, y, .3), SWAY(sway));
    }
  }
};

/* ---------- Ledges ---------- */
/** What the devices stand on, 640 x 112: a level surface in true perspective, its lip, then a front that dissolves into the page. */
const LEDGE = { h: 112, lip: 64, face: 69 };
const LC = camera({ f: 640, cx: 320, hy: -74, y: 1 }); // the horizon is well above the top edge: we look down at it
const LZ = LC.Z(LEDGE.lip, 0); // how far away the lip is
const offJoint = (v, w) => Math.abs(v - Math.round(v)) * w; // distance to the closest joint, in metres
/** Does a joint between slabs pass through this pixel? size of a slab, and where one starts. Lines stay unbroken at any slant. */
const seamAt = (X, z, w, d, shift = 0) => offJoint(X / w + shift, w) < .5 * Math.max(z, Math.abs(X) * z) / LC.f || offJoint((z - LZ) / d, d) < .5 * z * z / LC.f;
/** surface(X, z, px, py) and front(px, rowsBelowTheLip, t) return colours. lip is five colours, top to bottom. Saves <id>-ledge. */
const ledge = (id, palette, surface, lip, front) => {
  W = 640; H = LEDGE.h; N = W * H;
  const L = new Layer(W, H); L.seam = .5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y < LEDGE.lip) { const z = LC.Z(y, 0), X = LC.X(x, z); let c = surface(X, z, x, y); if (y < 1) c = mix(c.c || c, lip[0], .4); L.put(x, y, c.c || c, null, c.crisp || 0); }
    else if (y < LEDGE.face) L.put(x, y, lip[Math.min(lip.length - 1, y - LEDGE.lip)]);
    else { const t = (y - LEDGE.face) / (H - LEDGE.face), gone = clamp((t - .30) / .70); if (gone > bayer(x, y) * .98 + .01) continue; L.put(x, y, front(x, y - LEDGE.face, t), null, 0); }
  }
  // A soft shade under the lip gives it thickness.
  for (let x = 0; x < W; x++) for (let j = 0; j < 3; j++) L.tint(x, LEDGE.face + j, lip[lip.length - 1], .6 - j * .2);
  resolve([L], palette, { seam: .6 }); save(`${OUT}/${id}-ledge`, [L]);
};
