// Halifax Public Gardens on a July morning. The bandstand, carpet beds, Griffin's Pond and the stone bridge.
const C = camera({ f: 520, cx: 320, hy: 214, y: 5 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .4; F.seam = .4;
const PALETTE = [
  '#3f8fd0', '#5aa6de', '#7dbfe8', '#a3d5f0', '#c8e8f5', '#e6f4f2', '#fbf4dc', '#ffffff',
  '#0f2b2a', '#173f37', '#215741', '#2f7347', '#47924b', '#6cb053', '#99ca61', '#c6e07c', '#e9f2ae',
  '#3b7a72', '#5f9d8a', '#8fbf9e', '#bcd9b4',
  '#3a1c2b', '#5d2a3a', '#87404a', '#b3645a', '#d99577', '#f0c3a0',
  '#2e2523', '#4a3a34', '#6a5447', '#8f7661', '#b59d80', '#d7c4a3', '#efe3c8',
  '#c22e4a', '#e8506a', '#ff8fa6', '#ffd0d8', '#f07a2c', '#ffb83f', '#ffe27a', '#6a45b0', '#9a78dc', '#cdb6f5',
  '#1f5f6c', '#2f8791', '#58aeb0', '#93d0c8', '#8fb3a0', '#6d8b80', '#c9d3cf',
];
const SUN = [.52, -.78], LEAF = ['#0f2b2a', '#173f37', '#215741', '#2f7347', '#47924b', '#6cb053', '#99ca61', '#c6e07c'], DEEP = ['#0f2b2a', '#0f2b2a', '#173f37', '#215741', '#2f7347', '#47924b', '#6cb053'], LIME = ['#215741', '#2f7347', '#47924b', '#6cb053', '#99ca61', '#c6e07c', '#e9f2ae'], BEECH = ['#3a1c2b', '#3a1c2b', '#5d2a3a', '#87404a', '#b3645a', '#d99577'], FAR = ['#3b7a72', '#5f9d8a', '#8fbf9e', '#bcd9b4'];

/* ---------- Sky ---------- */
sky(S, [[0, '#5aa6de'], [14, '#5aa6de'], [60, '#66afe2'], [120, '#97cfee'], [170, '#cdeaf4'], [215, '#fbf4dc']], 10, 4);
for (let y = 0; y < 220; y++) for (let x = 0; x < W; x++) S.add(x, y, [66, 52, 20], Math.max(0, 1 - Math.hypot(x - 590, y - 70) / 270) ** 2);
cloudbank(K, { y0: 4, y1: 62, cover: .40, sx: .0075, sy: .06, seed: 51, light: [.4, -1], cols: [[0, '#a3d5f0'], [.35, '#c8e8f5'], [.65, '#ffffff'], [1, '#ffffff']], warp: 36, soft: .10, gain: 4 });
const cumulus = (cx, base, rx, ry, seed) => {
  const r = rng(seed), puffs = Array.from({ length: 84 }, () => { const u = r(-1, 1), t = r() ** .8; return [cx + u * rx, base - t * ry * (1 - u * u) ** .8 * (.55 + .7 * noise(u * 2.4 + 9, 1, seed)), r(.15, .32) * ry]; }).sort((a, b) => a[1] - b[1]);
  for (const [bx, by, b] of puffs) for (let j = Math.floor(by - b); j < Math.min(base, by + b + 1); j++) for (let i = Math.floor(bx - b * 1.35); i <= bx + b * 1.35; i++) { const dx = (i - bx) / (b * 1.35), dy = (j - by) / b, d = dx * dx + dy * dy; if (d > 1 - hash(i >> 1, j, seed) * .22) continue; K.put(i, j, ramp(['#7dbfe8', '#a3d5f0', '#c8e8f5', '#e6f4f2', '#ffffff', '#ffffff'], .55 + (dx * .55 - dy * .8) * .42 + ((base - j) / ry - .45) * .42, i, j, .5), null, 1); }
};
cumulus(118, 150, 78, 46, 21); cumulus(350, 96, 62, 30, 26); cumulus(604, 160, 66, 44, 28); cumulus(236, 176, 46, 22, 33);

/* ---------- Spring Garden Road, above the trees ---------- */
{ const x = 396, top = 104, w = 74; // the Lord Nelson: brick, pale stone at base and crown
  for (let y = top; y < 230; y++) for (let i = 0; i < w; i++) { const s = i > w * .74, wing = Math.abs(i - w * .37) > 17 && y < top + 9; if (wing) continue; const j = y - top, band = j < 3 || j > 9 && j < 12 || j > 66; let c = band ? (s ? '#b59d80' : '#efe3c8') : ramp(['#87404a', '#b3645a', '#d99577', '#f0c3a0'], (s ? .18 : .58) + (hash(i >> 1, j, 3) - .5) * .16, x + i, y, .4); if (j > 13 && j % 6 > 1 && j % 6 < 5 && i % 5 > 1 && i % 5 < 4) c = j % 6 === 2 ? '#c9d3cf' : hash(i / 5 | 0, j / 6 | 0, 4) < .3 ? '#c8e8f5' : s ? '#1f5f6c' : '#2f8791'; if (j % 6 === 5 && i % 5 > 1 && i % 5 < 4 && j > 13) c = '#efe3c8'; M.put(x + i, y, c); }
  M.rect(x - 1, top + 8, w + 2, 1, '#efe3c8'); M.rect(x + 17, top - 1, 22, 1, '#ffffff'); }
for (const [x, w, top] of [[486, 22, 150], [512, 30, 166]]) for (let y = top; y < 230; y++) for (let i = 0; i < w; i++) M.put(x + i, y, i > w * .7 ? '#8fb3a0' : (y - top) % 5 < 2 ? '#ffffff' : i % 4 === 0 ? '#c9d3cf' : '#7dbfe8');

/* ---------- Trees around the lawn ---------- */
for (let x = 0; x < W; x++) for (let y = 206; y < 252; y++) M.put(x, y, ramp(DEEP, .55 - (y - 206) / 60 + (fbm(x * .08, y * .16, 62, 3) - .5) * .9, x, y, .5), null, 0);
for (let x = -16; x < W + 20; x += 25) if (x < 385 || x > 480) crown(M, x, 196 - 14 * fbm(x * .013, 1, 4, 3), 25, 24, FAR, x + 500, { n: 34, sun: SUN, sway: 0, size: [.2, .34], z: 90 });
const trunk = (x, y0, y1, w, lean = 0) => { for (let y = y0; y <= y1; y++) { const t = (y - y0) / (y1 - y0), hw = w * (.6 + .4 * t + (t > .9 ? (t - .9) * 4 : 0)), cx = x + lean * (1 - t); for (let i = -Math.round(hw); i <= Math.round(hw); i++) M.put(cx + i, y, ramp(['#2e2523', '#4a3a34', '#6a5447', '#8f7661'], .35 + i / hw * .42 + (noise(i * .8, y * .2, 5) - .5) * .5, x + i, y, .4)); } };
[[18, 204, 52, 40, DEEP, 3], [104, 210, 42, 34, LEAF, 3], [170, 204, 36, 36, LIME, 2], [292, 184, 44, 50, LEAF, 4], [352, 170, 44, 64, DEEP, 5], [430, 206, 36, 32, LIME, 3], [492, 188, 38, 46, BEECH, 4], [556, 160, 52, 70, LEAF, 5], [634, 180, 40, 60, DEEP, 4]].forEach(([x, y, rx, ry, cols, w]) => { trunk(x, Math.round(y + ry * .5), 250, w); crown(M, x, y, rx, ry, cols, x + 7, { n: 130, sun: SUN, sway: 34, z: 80 }); });
const cone = (x, y, h, cols, seed) => { for (let j = 0; j < h; j++) { const w = (h - j) * .26 * (.86 + .2 * ((j / 4 | 0) % 2)) + 1; for (let i = -w; i <= w; i++) if (hash(x + i | 0, y - j, seed) < .94) M.put(x + i, y - j, ramp(cols, .42 + i / w * .30 - ((j % 5) === 0 ? .2 : 0) + (hash(x + i >> 1, y - j >> 1, seed) - .5) * .4, x + i | 0, y - j, .4), SWAY(10)); } };
cone(246, 250, 58, DEEP, 1); cone(262, 251, 44, LEAF, 2); cone(66, 252, 46, DEEP, 3); cone(462, 250, 40, DEEP, 4);
const shrub = rng(88); for (let k = 0; k < 74; k++) { const x = shrub(-6, W + 6), y = 247 + shrub(-3, 5), r = shrub(6, 13); crown(M, x, y - r * .5, r * 1.25, r * .8, [LEAF, DEEP, LIME, LEAF, BEECH][shrub(5) | 0], k + 900, { n: 16, size: [.32, .5], sun: SUN, sway: 14, z: 75 }); if (shrub() < .5) for (let i = 0; i < 14; i++) M.put(x + shrub(-r, r), y - shrub(0, r), [['#ffd0d8', '#ff8fa6'], ['#ffffff', '#e6f4f2'], ['#cdb6f5', '#9a78dc']][k % 3][shrub(2) | 0], SWAY(14)); }

/* ---------- Ground ---------- */
const BX = -8.4, BZ = 43, pathMid = z => 5.6 + 5.0 * Math.sin((z - 16) * .072) - 3.6 * smooth(30, 14, z), pathHalf = z => 1.55 + smooth(24, 12, z) * .5;
const PX = 14.2, PZ = 33, inPond = (X, z) => { const a = (X - PX) / 9.4, b = (z - PZ) / 6.9; return a * a + b * b + .10 * Math.sin(X * .9) + .08 * Math.sin(z * 1.3 + 2) + .10 * Math.sin(X * .45 + z * .5) < 1; };
const ring = (X, z) => Math.hypot(X - BX, z - BZ);
for (let y = 246; y < H; y++) for (let x = 0; x < W; x++) {
  const z = C.Z(y, 0), X = C.X(x, z), d = X - pathMid(z), h = pathHalf(z), r = ring(X, z); if (y < 247 + 3 * fbm(x * .06, 2, 8, 2)) continue;
  const shade = fbm(X * .16 + 3, z * .11, 9, 3), dapple = smooth(.50, .64, shade) * smooth(24, 48, z) + (z > 56 ? .4 : 0) + smooth(.56, .66, fbm(X * .22, z * .2, 29, 3)) * smooth(26, 14, z) * .8;
  if ((Math.abs(d) < h || (r > 6.6 && r < 8.7)) && !inPond(X, z)) { const e = Math.min(1, Math.abs(d) < h ? (h - Math.abs(d)) / .22 : Math.min(r - 6.6, 8.7 - r) / .22), g = hash(x, y, 6); M.put(x, y, e < 1 ? '#8f7661' : ramp(['#8f7661', '#b59d80', '#d7c4a3', '#efe3c8', '#fbf4dc'], .80 - dapple * .55 + (g - .5) * .22 + (noise(x * .2, y * .5, 7) - .5) * .2, x, y, .5), null, 0); continue; }
  const mow = Math.floor((X * .8 + z * .6) / 1.5) & 1, blade = hash(x, y >> 1, 3) - .5;
  M.put(x, y, ramp(['#173f37', '#215741', '#2f7347', '#47924b', '#6cb053', '#99ca61', '#c6e07c'], .66 + mow * .07 - dapple * .46 + blade * .12 + (fbm(X * .5, z * .3, 12, 2) - .5) * .25, x, y, .5), null, 0);
}
/* Griffin's Pond */
{ const src = new Layer(); src.r.set(M.r); src.g.set(M.g); src.b.set(M.b); src.a.set(M.a); const bank = x => { for (let y = 247; y < H; y++) { const z = C.Z(y, 0); if (inPond(C.X(x, z), z)) return y; } return 999; };
  for (let x = 330; x < W; x++) { const e = bank(x); if (e > 900) continue; for (let y = e; y < H; y++) { const z = C.Z(y, 0), X = C.X(x, z); if (!inPond(X, z)) { for (let j = 0; j < 3 && y + j < H; j++) M.put(x, y + j, ramp(['#4a3a34', '#8f7661', '#b59d80', '#d7c4a3'], .85 - j * .3 + (noise(x * .4, j, 4) - .5) * .7, x, y, .4)); break; }
    const d = y - e, chop = noise(x * .09, y * .9, 7), wob = Math.round((noise(x * .07, y * .8, 3) - .5) * (2 + d * .1)), p = src.get(clamp(x + wob, 0, W - 1), Math.round(e - 2 - d * 1.7)) || S.get(x, 60); let c = mix(grade([[0, '#1f5f6c'], [.5, '#2f8791'], [1, '#58aeb0']], clamp(d / 60)), p, .52 - d * .002); if (chop > .76) c = mix(c, '#c8e8f5', .5); if (hash(x / 4 | 0, y, 5) < .02) c = '#ffffff'; M.put(x, y, c, WATER(110 + d), 0); }
    for (let j = 1; j < 3; j++) M.put(x, e - j, ramp(['#6a5447', '#b59d80', '#d7c4a3', '#efe3c8'], .4 + j * .16 + (noise(x * .5, j, 9) - .5) * .7, x, e - j, .4)); } }
{ const r = rng(5); for (let k = 0; k < 44; k++) { const z = r(27.5, 39), X = PX + r(-8.6, 8.6), x = C.sx(X, z), y = C.sy(0, z); if (!inPond(X - .8, z) || !inPond(X + .8, z) || !inPond(X, z - .8)) continue; const w = 2 + (z < 32 ? 1 : 0); M.rect(x - w, y, w * 2 + 1, 1, '#6cb053', WATER(50)); M.rect(x - w + 1, y + 1, w * 2 - 1, 1, '#2f7347', WATER(50)); if (r() < .4) { M.put(x, y - 1, '#ffd0d8'); M.put(x + 1, y - 1, '#ff8fa6'); } } }
// The stone bridge: a flat arch, urn-shaped balusters, posts with caps. A model house sits under it.
{ const cx = 516, w = 45, y0 = 262; for (let i = -w; i <= w; i++) { const u = i / w, rise = Math.round(11 * (1 - u * u)), yd = y0 - rise - 5; for (let y = yd; y <= y0 + 3; y++) { const arch = 13 * Math.sqrt(Math.max(0, 1 - (u / .74) ** 2)); if (y > y0 + 3 - arch) { if (y > yd + 3) M.put(cx + i, y, ramp(['#0f2b2a', '#173f37', '#1f5f6c'], (y - yd) / 18, cx + i, y)); continue; } M.put(cx + i, y, y === yd ? '#ffffff' : y === yd + 1 ? '#b59d80' : ramp(['#8f7661', '#b59d80', '#d7c4a3', '#efe3c8'], .74 - (y - yd) / 26 + (hash((cx + i) >> 2, y >> 1, 4) - .5) * .18, cx + i, y, .4)); } const post = Math.abs(i) % 22 < 3 || Math.abs(i) > w - 3; for (let j = 1; j <= 7; j++) if (post) M.put(cx + i, yd - j, i % 22 === 0 || Math.abs(i) === w ? '#efe3c8' : '#d7c4a3'); else if (j === 7) M.put(cx + i, yd - j, '#ffffff'); else if (j === 6) M.put(cx + i, yd - j, '#b59d80'); else if (i & 1) M.put(cx + i, yd - j, j === 3 || j === 2 ? '#efe3c8' : '#d7c4a3'); else if (j === 2) M.put(cx + i, yd - j, '#d7c4a3'); if (post && Math.abs(i) % 22 === 1) { M.put(cx + i, yd - 8, '#ffffff'); M.put(cx + i, yd - 9, '#efe3c8'); } }
  M.rect(cx - 9, y0 - 3, 17, 7, '#ffffff'); for (let j = 0; j < 5; j++) M.rect(cx - 10 + j * 2, y0 - 4 - j, 19 - j * 4, 1, '#87404a'); for (const i of [-7, -3, 1, 5]) M.rect(cx + i, y0 - 1, 2, 2, '#1f5f6c'); M.rect(cx - 9, y0 + 3, 17, 1, '#c9d3cf'); }
// Tiered fountain in the pond.
{ const x = 452, y = 285; for (const [w, j, h] of [[9, 0, 2], [3, -7, 7], [7, -9, 2], [2, -14, 5], [4, -15, 1], [1, -19, 4]]) for (let a = 0; a < h; a++) for (let i = -w; i <= w; i++) M.put(x + i, y + j + a, ramp(['#8f7661', '#d7c4a3', '#efe3c8', '#ffffff'], .5 + i / w * .45, x + i, y + j + a, .4)); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { M.put(x + s * (1 + i * .55), y - 21 + i * i * .16, '#ffffff', SPRAY); M.put(x + s * (4 + i * .7), y - 14 + i * i * .16, '#e6f4f2', SPRAY); } for (let j = 0; j < 4; j++) M.put(x, y - 20 - j, '#ffffff', SPRAY); for (let i = -13; i < 14; i++) if (i & 1) M.put(x + i, y + 2 + (i % 3 === 0), '#ffffff', WATER(120)); }

/* ---------- The bandstand, 1887 ---------- */
{ const W1 = '#ffffff', W2 = '#e6f4f2', SG = '#8fb3a0', SD = '#6d8b80', at = (r, k, y) => { const a = (k + .5) * Math.PI / 4; return [BX + Math.sin(a) * r, y, BZ - Math.cos(a) * r]; };
  const face = (r0, y0, r1, y1, paint) => { for (let k = 0; k < 8; k++) facet(M, C, [at(r0, k, y0), at(r0, k + 1, y0), at(r1, k + 1, y1), at(r1, k, y1)], (x, y, q) => paint(x, y, q, clamp(.5 + q.n[0] * .62 + q.n[1] * .30 - q.n[2] * .12), k)); };
  for (let y = 262; y < 292; y++) for (let x = 130; x < 330; x++) { const z = C.Z(y, 0), X = C.X(x, z), e = ((X - BX + 2.4) / 7.4) ** 2 + ((z - BZ + .8) / 5.6) ** 2; if (e < 1 && M.get(x, y)) M.tint(x, y, '#173f37', e < .8 ? .55 : .3); }
  const post = (k, r, y0, y1) => { const p = at(r, k - .5 + .5, 0), x = Math.round(C.sx(p[0], p[2])), a = Math.round(C.sy(y1, p[2])), b = Math.round(C.sy(y0, p[2])), w = p[2] < BZ ? 2 : 1; for (let y = a; y < b; y++) for (let i = 0; i < w; i++) { const t = (y - a) / (b - a); M.putz(x + i, y, p[2], t > .74 && t < .78 || t < .04 ? '#c22e4a' : t > .78 ? SG : i ? '#c9d3cf' : W1); } };
  // Inside: the far rail and the ceiling's shade.
  face(4.5, 1.3, 4.5, 2.35, (x, y, q) => q.n[2] > 0 ? null : (x & 1) ? '#c9d3cf' : null);
  for (let k = 0; k < 8; k++) post(k, 4.5, 1.3, 5.1);
  facet(M, C, Array.from({ length: 8 }, (_, k) => at(5.6, k, 5.0)), (x, y) => ({ c: (x + y) % 3 ? '#4a3a34' : '#6a5447', crisp: 1 }));
  // Base: white boards with sage battens, then the rail with its cut-out panels.
  face(4.9, 0, 4.9, 1.2, (x, y, q, v) => { const u = Math.round(q.Y * 12); return u > 12 ? SD : u < 2 ? '#8f7661' : (x + u) % 4 === 0 || (x - u + 400) % 4 === 0 ? (v > .5 ? SG : SD) : v > .62 ? W1 : v > .4 ? W2 : '#c9d3cf'; });
  face(5.05, 1.2, 5.05, 1.36, (x, y, q, v) => v > .4 ? W1 : '#c9d3cf');
  face(4.85, 1.36, 4.85, 2.4, (x, y, q, v) => { const u = Math.round((q.Y - 1.36) * 12.1), t = x % 6; if (u >= 11) return W1; if (u <= 0) return W1; if (u === 10) return SG; const o = (t - 2.5) ** 2 + ((u - 5) * .8) ** 2; return o < 1.4 ? SG : o < 6.4 ? null : v > .5 ? W1 : '#c9d3cf'; });
  // Steps on the sunny side.
  for (let k = 0; k < 7; k++) { const x = 226 - 9, y = Math.round(C.sy(1.25, BZ - 4.6)) + k * 2; M.rect(x - (k >> 1), y, 20 + (k >> 1) * 2, 1, W1); M.rect(x - (k >> 1), y + 1, 20 + (k >> 1) * 2, 1, '#b59d80'); }
  // Brackets and the fretwork under the eaves.
  face(4.75, 4.2, 4.75, 5.05, (x, y, q, v, k) => { const p = at(4.75, k, 0), p2 = at(4.75, k + 1, 0), a = C.sx(p[0], p[2]), b = C.sx(p2[0], p2[2]), u = Math.abs((x - a) / (b - a) * 2 - 1), drop = (q.Y - 4.2) / .85; if (drop > .74) return (x & 1) ? W1 : SG; return drop > 1 - u ** 2.6 * 1.05 + .06 && !((x + y) % 3 === 0 && drop < .6) ? (v > .5 ? W1 : '#c9d3cf') : null; });
  // Roof: dark shingles sweeping up to a drum, then a small dome.
  const SH = ['#2e2523', '#3a1c2b', '#4a3a34', '#6a5447', '#8f7661', '#b59d80'], shingle = (x, y, q, v) => ramp(SH, v * 1.05 - .16 + ((Math.round(q.Y * 12) % 3) === 0 ? -.18 : .03) + (hash(x >> 1, Math.round(q.Y * 4), 3) - .5) * .18, x, y, .3);
  face(5.95, 4.95, 5.95, 5.16, (x, y, q, v) => (x % 3 === 0) ? SD : v > .4 ? W1 : '#c9d3cf');
  face(6.0, 5.16, 5.95, 5.28, (x, y, q, v) => v > .5 ? SG : SD);
  [[5.95, 5.28, 4.2, 5.86], [4.2, 5.86, 2.7, 6.62], [2.7, 6.62, 1.75, 7.32]].forEach(a => face(...a, shingle));
  face(1.8, 7.3, 1.75, 7.8, (x, y, q, v) => (x % 4 === 0) ? W1 : (x % 4 === 2) ? SD : '#1f5f6c'); face(1.95, 7.78, 1.95, 7.9, () => W1);
  [[1.95, 7.9, 1.75, 8.35], [1.75, 8.35, 1.2, 8.8], [1.2, 8.8, .35, 9.1]].forEach(a => face(...a, shingle));
  const x = Math.round(C.sx(BX, BZ)); for (let y = Math.round(C.sy(10.7, BZ)); y < C.sy(9.0, BZ); y++) M.put(x, y, '#efe3c8'); M.rect(x - 1, Math.round(C.sy(9.5, BZ)), 3, 1, '#ffb83f'); M.put(x, Math.round(C.sy(10.7, BZ)) - 1, '#ffb83f'); }

/* ---------- Planting: every bed is rows of real plants, back to front ---------- */
const FLOWER = { red: ['#c22e4a', '#e8506a'], pink: ['#ff8fa6', '#ffd0d8'], white: ['#ffffff', '#e6f4f2'], orange: ['#f07a2c', '#ffb83f'], gold: ['#ffb83f', '#ffe27a'], violet: ['#6a45b0', '#9a78dc'], lilac: ['#9a78dc', '#cdb6f5'], plum: ['#5d2a3a', '#87404a'], silver: ['#c9d3cf', '#bcd9b4'], leaf: ['#47924b', '#99ca61'] };
const plants = [], bed = (X, z, rx, rz, rows, tall, seed) => { const r = rng(seed); for (let b = -rz; b <= rz; b += .16) for (let a = -rx; a <= rx; a += .17) { const u = a + r(-.06, .06), v = b + r(-.05, .05), d = Math.hypot(u / rx, v / rz); if (d > 1) continue; const k = rows[Math.min(rows.length - 1, Math.floor((1 - d) * rows.length * 1.06))]; plants.push([X + u, z + v, k, (.16 + tall * (1 - d) ** .8) * r(.8, 1.2), r()]); } };
bed(-16.5, 34, 4.6, 2.2, ['silver', 'red', 'red', 'gold', 'plum'], .55, 1);
bed(-6.6, 32.5, 3.7, 1.7, ['white', 'orange', 'gold', 'red', 'red', 'leaf'], .55, 2);
bed(1.0, 41, 2.5, 1.7, ['white', 'violet', 'lilac', 'pink'], .5, 3);
bed(-20.5, 44, 3.4, 2, ['lilac', 'violet', 'white', 'pink'], .5, 4);
bed(-12.4, 25, 3.9, 1.7, ['silver', 'lilac', 'violet', 'white', 'pink', 'plum'], .55, 5);
bed(-1.6, 24.5, 2.6, 1.3, ['leaf', 'gold', 'orange', 'red'], .5, 6);
bed(4.5, 58, 4, 2, ['white', 'red', 'red', 'gold'], .5, 7); bed(12.5, 52, 4.5, 2, ['silver', 'pink', 'white', 'violet'], .5, 8);
for (const s of [-1, 1]) for (let z = 40; z > 17; z -= .3) plants.push([pathMid(z) + s * (pathHalf(z) + .35), z, ['white', 'pink', 'violet', 'white'][z / 1.4 & 3], .2, hash(z * 10, s)]);
plants.sort((a, b) => b[1] - a[1]);
for (const [X, z, kind, h, q] of plants) { if (inPond(X, z)) continue; const x = Math.round(C.sx(X, z)), y = Math.round(C.sy(0, z)), t = Math.max(1, Math.round(h * C.f / z)), c = FLOWER[kind], big = z < 30; for (let j = 0; j < t; j++) { M.put(x + (j & 1 && q > .5 ? 1 : 0), y - j, LEAF[clamp(1 + (j / t * 3.4) + q * 1.2 | 0, 0, 5)], SWAY(12)); if (big) M.put(x + 1, y - j, LEAF[clamp(j / t * 3 + q * 2 | 0, 0, 5)], SWAY(12)); } if (kind === 'leaf' ? q < .7 : q < .86) { M.put(x, y - t, c[1], SWAY(14)); M.put(x + 1, y - t, q < .5 ? c[1] : c[0], SWAY(14)); if (big) M.put(x, y - t + 1, c[0], SWAY(14)); if (big && q < .4) M.put(x + 1, y - t + 1, c[0], SWAY(14)); } }
// Urns, a goddess on her pedestal, lamps, a bench.
const urn = (x, y, s = 1) => { for (const [w, j, h] of [[3, 0, 5], [4, -1, 1], [1, -3, 2], [3, -6, 3], [4, -8, 2], [5, -9, 1]]) for (let a = 0; a < h; a++) for (let i = -w; i <= w; i++) M.put(x + i, y - 5 + j + a, ramp(['#8f7661', '#b59d80', '#d7c4a3', '#efe3c8', '#ffffff'], .5 + i / w * .42, x + i, y + j + a, .4)); crown(M, x, y - 18, 8, 5, LEAF, x, { n: 18, size: [.4, .6], sun: SUN, sway: 20 }); for (let i = 0; i < 12; i++) M.put(x - 7 + hash(i, x, 1) * 15, y - 22 + hash(i, x, 2) * 9, i % 3 ? '#e8506a' : '#ffd0d8', SWAY(20)); };
urn(142, 288); urn(286, 283);
{ const x = 306, y = 268; for (let j = 0; j < 13; j++) for (let i = -4; i <= 4; i++) if (j < 2 || j > 10 || Math.abs(i) < 4) M.put(x + i, y - j, ramp(['#8f7661', '#d7c4a3', '#efe3c8', '#ffffff'], .5 + i / 9, x + i, y - j, .4)); M.sprite(x - 4, y - 36, ['...ww....', '..wwws...', '..wwws...', '...ws....', '..wwwws..', '.wwwwwss.', '.w.wwws.s', 'ww.wwws.s', 'w..wwwsss', 'w..wwws..', '...wwws..', '..wwwwss.', '..wwwwss.', '..wwwwss.', '..wwwwss.', '..wwwwss.', '..wwwwss.', '.wwwwwsss', '.wwwwwsss', '.wwwwwsss', '.wwwwwsss', '.wwwwwsss', '.wwwwwsss'], { w: '#ffffff', s: '#c9d3cf' }); }
const lamp = (x, y, h) => { for (let j = 0; j < h; j++) { M.put(x, y - j, '#173f37'); if (j < 5) { M.put(x - 1, y - j, '#0f2b2a'); M.put(x + 1, y - j, '#215741'); } }
  M.rect(x - 1, y - h - 1, 3, 2, '#173f37'); M.rect(x - 2, y - h - 2, 5, 1, '#215741');
  // An opal globe, lit from the upper left like everything else.
  ['.WWW.', 'WWWWE', 'WWWEE', 'WWEEG', '.EGG.'].forEach((row, j) => [...row].forEach((k, i) => { if (k !== '.') M.put(x - 2 + i, y - h - 7 + j, { W: '#ffffff', E: '#e6f4f2', G: '#a9cfc4' }[k]); }));
  M.put(x, y - h - 8, '#215741'); };
lamp(344, 262, 42); lamp(414, 302, 62); lamp(112, 266, 44);
{ const x = 376, y = 268; for (const j of [0, 2, 4]) M.rect(x, y - 9 + j, 24, 1, j ? '#6a5447' : '#b59d80'); M.rect(x - 1, y - 3, 26, 2, '#8f7661'); for (const i of [0, 23]) { M.rect(x + i, y - 9, 1, 13, '#173f37'); M.rect(x + i - 2, y - 1, 1, 5, '#173f37'); } }
const duck = (x, y, f, drake) => { const fx = WATER(60); M.rect(x - 4, y, 9, 2, '#8f7661', fx); M.rect(x - 3, y - 1, 6, 1, '#b59d80', fx); M.rect(x - 3, y + 2, 7, 1, '#4a3a34', fx); M.rect(f > 0 ? x + 4 : x - 6, y - 3, 3, 3, drake ? '#2f7347' : '#6a5447', fx); M.put(f > 0 ? x + 7 : x - 7, y - 2, '#ffb83f', fx); if (drake) M.rect(f > 0 ? x + 4 : x - 5, y, 2, 1, '#ffffff', fx); M.rect(x - 7, y + 3, 15, 1, '#c8e8f5', fx); };
duck(492, 298, 1, 1); duck(512, 303, 1); duck(556, 290, -1, 1);
// The willow over the pond.
{ const cx = 596, top = 126; trunk(cx, top + 26, 268, 5, 10); crown(M, cx + 4, top + 22, 56, 26, ['#215741', '#2f7347', '#47924b', '#6cb053', '#99ca61', '#c6e07c', '#e9f2ae'], 91, { n: 110, size: [.22, .4], sun: SUN, sway: 40 }); const r = rng(17); for (let k = 0; k < 300; k++) { const u = r(-1, 1), x = cx + 4 + u * 62, y0 = top + 14 + u * u * 22 + r(-4, 14), ln = r(48, 116) * (1 - .26 * u * u), s = r(); for (let j = 0; j < ln; j++) { if (hash(x | 0, j, k) < .14) continue; const t = j / ln, v = .60 + u * .16 + (s - .5) * .5 - t * .22; M.put(x + Math.sin(j * .06 + k) * 1.2, y0 + j, ramp(LIME, v, x | 0, j, .3), SWAY(Math.round(36 + 160 * t))); if (j % 5 === k % 5) M.put(x + (s > .5 ? 1 : -1) + Math.sin(j * .06 + k) * 1.2, y0 + j, ramp(LIME, v + .12, x | 0, j, .3), SWAY(Math.round(36 + 160 * t))); } } }

/* ---------- Right in front: dahlias, foxgloves and a branch ---------- */
const hedge = x => 326 - 18 * smooth(190, 0, x) - 16 * smooth(450, 640, x) + (fbm(x * .04, 3, 14, 3) - .5) * 26;
for (let x = 0; x < W; x++) for (let y = Math.round(hedge(x)); y < H; y++) { const d = y - hedge(x), v = .46 - d / 90 + (noise(x * .30, y * .34, 3) - .5) * .8 + (hash(x >> 1, y >> 1, 3) - .5) * .35; F.put(x, y, ramp(LEAF, v, x, y, .3), SWAY(34)); }
const bl = rng(3), blooms = []; for (let k = 0; k < 210; k++) { const x = bl(W); blooms.push([x, hedge(x) + bl(-7, 34), bl(2.4, 5.6), [['#c22e4a', '#e8506a', '#ff8fa6'], ['#e8506a', '#ff8fa6', '#ffd0d8'], ['#f07a2c', '#ffb83f', '#ffe27a'], ['#9a78dc', '#cdb6f5', '#ffffff'], ['#c9d3cf', '#ffffff', '#ffffff'], ['#5d2a3a', '#c22e4a', '#e8506a']][bl(6) | 0]]); }
blooms.sort((a, b) => a[1] - b[1]);
for (const [x, y, r, c] of blooms) { for (let j = 0; j < 12; j++) if (y + j < H) F.put(x, y + j, '#2f7347', SWAY(40)); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j * 1.15) / r, a = Math.atan2(j, i); if (d > 1 - .20 * Math.abs(Math.sin(a * 4))) continue; const v = .5 + (i * SUN[0] + j * SUN[1]) / r * .5 + (Math.sin(a * 8 + d * 5) > 0 ? .16 : -.12); F.put(x + i, y + j, d < .24 ? c[0] : ramp(c, v, x + i | 0, y + j | 0, .3), SWAY(44)); } }
for (const [x, h, k] of [[34, 62, 0], [48, 48, 1], [588, 58, 1], [604, 46, 0], [22, 44, 1]]) { const y = hedge(x) + 8; for (let j = 0; j < h; j++) { const t = j / h, sway = SWAY(Math.round(40 + 40 * t)); F.put(x, y - j, '#47924b', sway); if (t > .3 && j % 3 !== 0) { const w = Math.round(3.4 * (1 - (t - .3) / .75)); for (let i = -w; i <= w; i++) F.put(x + i, y - j, (k ? ['#9a78dc', '#cdb6f5', '#ffffff'] : ['#e8506a', '#ff8fa6', '#ffd0d8'])[clamp(1 + Math.sign(i) * (Math.abs(i) > 1 ? 1 : 0), 0, 2)], sway); } } }
print(resolve([S, K, M, F], PALETTE, { seam: .85 }), 'colours');
save(arguments[0] + '/gardens-day', [S, K, M, F]);
