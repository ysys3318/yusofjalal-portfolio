// Halifax Public Gardens on a warm July night, from the same spot as gardens-day. Everything stands where it does by day.
// The moon is over Spring Garden Road, so leaves are lit along their tops. Lamps and the bandstand do the rest: the warm
// light is worked out on the lawn in metres, and colour comes back to flowers and grass only where it reaches.
const C = camera({ f: 520, cx: 320, hy: 214, y: 5 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .4; F.seam = .4; K.seam = .5;
const PALETTE = [
  '#0a1028', '#101a3c', '#1a2752', '#293a6c', '#41507f', '#65688f', '#978aa4', '#cfc3c4', '#f4f0e0',
  '#060d18', '#0a1824', '#0f2630', '#16383e', '#20504f', '#346c62', '#558b78', '#86af95',
  '#1d3a24', '#30562a', '#4f7a32', '#7e9c3c', '#b3b74e', '#e3d878',
  '#3a1d16', '#653019', '#9a4f20', '#cf7d2e', '#94623f', '#c9955a', '#f3ab47', '#ffcf73', '#ffe9ad', '#fffbe8',
  '#251a2e', '#40283a', '#653a40', '#8690ab', '#b9c2d3',
  '#2b2358', '#4a3a86', '#7a63b8', '#b09adf', '#8e1f3a', '#c93a54', '#f47a8a', '#ffc0c0', '#ff5a45',
  '#0b2036', '#14374f', '#225668',
];
const MOON = [506, 56], BX = -8.4, BZ = 43;
const COOL = ['#060d18', '#0a1824', '#0f2630', '#16383e', '#20504f', '#346c62', '#558b78', '#86af95'], WARM = ['#1d3a24', '#30562a', '#4f7a32', '#7e9c3c', '#b3b74e', '#e3d878'];
const PLUM = ['#060d18', '#251a2e', '#40283a', '#40283a', '#653a40', '#65688f'], RUST = ['#40283a', '#653019', '#9a4f20', '#cf7d2e'];

/* ---------- Sky: indigo, a little plum where the city lights the haze ---------- */
sky(S, [[0, '#0a1028'], [14, '#0a1028'], [58, '#101a3c'], [108, '#1a2752'], [150, '#293a6c'], [184, '#41507f'], [214, '#65688f'], [236, '#978aa4']], 10, 4);
for (let y = 0; y < 236; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - MOON[0], y - MOON[1]); S.add(x, y, [66, 84, 124], Math.max(0, 1 - d / 120) ** 2.4 * .8 * smooth(3, 34, y)); }
{ const r = rng(12); for (let k = 0; k < 92; k++) { const x = r(W) | 0, y = 3 + r() ** 1.4 * 145 | 0, q = r(); if (Math.hypot(x - MOON[0], y - MOON[1]) > 46 && Math.hypot(x - 425, y - 98) > 52) S.put(x, y, q < .45 ? '#41507f' : q < .80 ? '#8690ab' : q < .93 ? '#cfc3c4' : '#fffbe8', q > .45 ? LIGHT(150) : null); } }
{ const R = 12, seas = [[-2, -4, 5, 4], [4, -3, 3.4, 3], [-3, 3, 4, 3], [6, 2, 2.4, 3]]; // waxing, a few days short of full: lit on the right, as it is from here in the evening
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d > R + .2) continue; const edge = -Math.sqrt(Math.max(0, R * R + 2 - y * y)) * .62; let v = 1.02 - d / R * .10 + (fbm(x * .3 + 9, y * .3, 6, 2) - .5) * .18; for (const [a, b, p, q] of seas) { const k = ((x - a) / p) ** 2 + ((y - b) / q) ** 2; if (k < 1) v -= .42 * (1 - k) ** .4; } if (x < edge + 4) v -= (edge + 4 - x) * .13;
    S.put(MOON[0] + x, MOON[1] + y, x < edge - 1 ? '#293a6c' : x < edge ? '#65688f' : ramp(['#978aa4', '#cfc3c4', '#f4f0e0', '#fffbe8'], v, x, y, .3)); } }
// Thin cloud. Painted in greys first, then given the night's blues, paler towards the moon.
const GREY = [[0, '#000000'], [1, '#ffffff']];
cloudbank(K, { y0: 20, y1: 104, cover: .43, sx: .0062, sy: .058, seed: 74, light: [.3, -1], cols: GREY, warp: 46, soft: .10, gain: 3.6 });
cloudbank(K, { y0: 104, y1: 178, cover: .42, sx: .0080, sy: .080, seed: 38, light: [.3, -1], cols: GREY, warp: 34, soft: .10, gain: 3.6 });
{ const seen = new Uint8Array(N); for (let i = 0; i < N; i++) { if (!K.a[i] || seen[i]) continue; const all = [i]; seen[i] = 1; for (let k = 0; k < all.length; k++) for (const j of [all[k] - 1, all[k] + 1, all[k] - W, all[k] + W, all[k] - W - 1, all[k] - W + 1, all[k] + W - 1, all[k] + W + 1]) if (j >= 0 && j < N && K.a[j] && !seen[j]) { seen[j] = 1; all.push(j); } if (all.length < 90) for (const j of all) K.a[j] = 0; } } // no loose scraps
for (let y = 0; y < 180; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!K.a[i]) continue; const d = Math.hypot(x - MOON[0], y - MOON[1]); if (d < 12) { K.a[i] = 0; continue; } K.put(x, y, ramp(['#1a2752', '#1a2752', '#293a6c', '#41507f', '#65688f', '#8690ab', '#b9c2d3'], K.r[i] / 255 * .34 + y / 180 * .30 + Math.max(0, 1 - d / 100) ** 1.5 * .55, x, y, .5)); }

/* ---------- What the lamps reach ---------- */
const lampAt = (x, y, h) => { const z = C.Z(y, 0); return { x, y, h, X: C.X(x, z), z }; }, LAMPS = [lampAt(344, 262, 42), lampAt(414, 302, 62), lampAt(112, 266, 44)];
const ringOf = (X, z) => Math.hypot(X - BX, z - BZ);
/** Warm light on the ground, about 0 to 1.3. */
const warmth = (X, z) => {
  let w = 0; for (const l of LAMPS) w += .95 * (1 + ((X - l.X) ** 2 + (z - l.z) ** 2) / 15) ** -1.5;
  const r = ringOf(X, z), a = Math.atan2(X - BX, BZ - z), spoke = Math.abs(((a / (Math.PI / 4) + 8.5) % 1) - .5) * Math.PI / 4 * r; // the posts throw spokes of shadow
  w += 1.06 * (1 + (Math.max(0, r - 5.4) / 6.8) ** 2) ** -1.6 * (r > 6 ? 1 - .5 * smooth(.42, .08, spoke) * smooth(21, 9, r) : 1);
  if (z < BZ - 4) { const q = Math.abs(X - BX - .1) / (1.0 + (BZ - 4 - z) * .22); w += .34 * smooth(1.2, .5, q) * smooth(17, 3, BZ - 4 - z); } // down the steps
  return w;
};
// The same lights as seen on leaves and other upright things: x, y, reach, strength.
const GLOW = [[215, 224, 128, 1.15], [344, 215, 62, .95], [414, 235, 66, .8], [112, 217, 60, .95]];
const glowOn = (x, y, nx, ny) => { let w = 0; for (const [a, b, r, p] of GLOW) { const dx = a - x, dy = b - y, d = Math.hypot(dx, dy) + .01; if (d < r) w += p * (1 - d / r) ** 1.5 * clamp(.34 + .80 * (nx * dx + ny * dy) / d); } return w; };

/* ---------- Spring Garden Road, above the trees ---------- */
{ const x = 396, top = 104, w = 74; // the Lord Nelson with some of its guests still up
  for (let y = top; y < 230; y++) for (let i = 0; i < w; i++) { const s = i > w * .74, wing = Math.abs(i - w * .37) > 17 && y < top + 9; if (wing) continue; const j = y - top, band = j < 3 || j > 9 && j < 12 || j > 66;
    let c = band ? (s ? '#65688f' : '#653a40') : ramp(s ? ['#40283a', '#41507f'] : ['#251a2e', '#40283a', '#653a40'], (s ? .30 : .34 + j / 200) + (hash(i >> 1, j, 3) - .5) * .10, x + i, y, .2);
    if (j > 13 && j % 6 > 1 && j % 6 < 5 && i % 5 > 1 && i % 5 < 4) { const a = i / 5 | 0, b = j / 6 | 0, k = hash(a, b, 41), on = hash(a >> 1, b, 9) * .5 + k * .5 < (s ? .30 : .47); c = !on ? (j % 6 === 2 ? '#293a6c' : '#101a3c') : k < .10 ? '#cf7d2e' : k < .26 ? (j % 6 === 2 ? '#cf7d2e' : '#ffcf73') : k < .36 ? '#ffe9ad' : j % 6 === 4 ? '#f3ab47' : '#ffcf73'; if (on && k > .40 && k < .43) { M.put(x + i, y, c, LIGHT(60)); continue; } }
    M.put(x + i, y, c); }
  M.rect(x - 1, top + 8, w + 2, 1, '#978aa4'); M.rect(x + 17, top - 1, 22, 1, '#978aa4');
  // The red sign on its frame. Too far off to read.
  for (let i = -3; i < 46; i += 6) M.rect(x + 5 + i, top - 3, 1, i > 8 && i < 34 ? 3 : 11, '#251a2e'); M.rect(x + 2, top - 3, 49, 1, '#251a2e');
  for (const [a, n] of [[0, 4], [15, 6], [36, 4]]) for (let k = 0; k < n; k++) for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) M.put(x + 5 + a + k * 3 + i, top - 8 + j, i + j === 1 + ((a + k) * 5) % 4 ? '#c93a54' : '#ff5a45'); }
for (const [x, w, top] of [[486, 22, 150], [512, 30, 166]]) for (let y = top; y < 230; y++) for (let i = 0; i < w; i++) { const j = y - top, side = i > w * .7, on = hash(i >> 2, j / 5 | 0, x) < .34; M.put(x + i, y, j === 0 ? '#978aa4' : side ? '#293a6c' : j % 5 < 2 ? '#41507f' : i % 4 === 0 ? '#293a6c' : on ? (hash(i >> 2, j / 5 | 0, 5) < .4 ? '#f3ab47' : '#ffcf73') : '#1a2752'); }

/* ---------- Trees: leaves in clumps, the moon on their tops, lamplight on their undersides ---------- */
const moonward = (x, y) => { const dx = MOON[0] - x, dy = MOON[1] - 60 - y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
const leaves = (L, cx, cy, rx, ry, seed, { n = 130, size = [.16, .30], cool = COOL, warm = WARM, tone = 0, sway = 34, z = 80, airy = .12, glow = 1 } = {}) => {
  const r = rng(seed), s = Math.min(rx, ry), sun = moonward(cx, cy), clumps = Array.from({ length: n }, () => { const a = r(Math.PI * 2), d = Math.sqrt(r()) * .94; return [cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry * (Math.sin(a) > 0 ? .82 : 1), r(size[0], size[1]) * s * (1.15 - d * .35)]; }).sort((p, q) => p[1] - q[1] + (hash(p[0], p[1], seed) - .5) * ry * .9);
  for (const [bx, by, b] of clumps) {
    const nx = (bx - cx) / rx, ny = (by - cy) / ry, g = (nx * sun[0] + ny * sun[1]) * .36;
    for (let j = Math.floor(-b - 2); j <= b + 2; j++) for (let i = Math.floor(-b * 1.2 - 2); i <= b * 1.2 + 2; i++) {
      const x = Math.round(bx + i), y = Math.round(by + j), dx = i / (b * 1.2), dy = j / b, d = dx * dx + dy * dy, bit = hash(x >> 1, y >> 1, seed);
      if (d > 1.05 - bit * .55 && !(d < 1.5 && bit < airy)) continue;
      const leaf = hash((x + (y >> 1)) >> 1, y >> 1, seed + 7) - .5, v = .38 + tone + g + (dx * sun[0] + dy * sun[1]) * .40 + leaf * .26, w = glow && glowOn(x, y, nx * .45 + dx * .75, ny * .45 + dy * .75) * glow * (1 + leaf * .7);
      L.putz(x, y, z, w > .15 ? ramp(warm, (w - .15) * 1.05 + leaf * .1, x, y, .3) : ramp(cool, v, x, y, .3), SWAY(sway));
    }
  }
};
for (let x = 0; x < W; x++) for (let y = 206; y < 252; y++) M.put(x, y, ramp(['#060d18', '#0a1824', '#0f2630', '#16383e'], .62 - (y - 206) / 70 + (fbm(x * .08, y * .16, 62, 3) - .5) * .8, x, y, .3), null, 0);
for (let x = -16; x < W + 20; x += 25) if (x < 385 || x > 480) leaves(M, x, 196 - 14 * fbm(x * .013, 1, 4, 3), 25, 24, x + 500, { n: 34, cool: ['#101a3c', '#0b2036', '#14374f', '#14374f', '#225668'], glow: 0, sway: 0, size: [.2, .34], z: 90 });
const trunk = (x, y0, y1, w, lean = 0) => { for (let y = y0; y <= y1; y++) { const t = (y - y0) / (y1 - y0), hw = w * (.6 + .4 * t + (t > .9 ? (t - .9) * 4 : 0)), cx = x + lean * (1 - t); for (let i = -Math.round(hw); i <= Math.round(hw); i++) { const g = glowOn(cx + i, y, i / hw, 0) * 1.2; M.put(cx + i, y, g > .22 ? ramp(['#3a1d16', '#653019', '#9a4f20', '#cf7d2e'], g, x + i, y, .3) : ramp(['#060d18', '#251a2e', '#251a2e', '#40283a'], .35 + i / hw * .4 * Math.sign(MOON[0] - x) + (noise(i * .8, y * .2, 5) - .5) * .5, x + i, y, .3)); } } };
const LIMEY = { tone: .10 }, DARK = { tone: -.06 }, COPPER = { cool: PLUM, warm: RUST, tone: .06 };
[[18, 204, 52, 40, DARK, 3], [104, 210, 42, 34, {}, 3], [170, 204, 36, 36, LIMEY, 2], [292, 184, 44, 50, {}, 4], [352, 170, 44, 64, DARK, 5], [430, 206, 36, 32, LIMEY, 3], [492, 188, 38, 46, COPPER, 4], [556, 160, 52, 70, {}, 5], [634, 180, 40, 60, DARK, 4]].forEach(([x, y, rx, ry, o, w]) => { trunk(x, Math.round(y + ry * .5), 250, w); leaves(M, x, y, rx, ry, x + 7, o); });
const cone = (x, y, h, seed) => { for (let j = 0; j < h; j++) { const w = (h - j) * .26 * (.86 + .2 * ((j / 4 | 0) % 2)) + 1; for (let i = -w; i <= w; i++) if (hash(x + i | 0, y - j, seed) < .94) { const g = glowOn(x + i, y - j, i / w, -.2), leaf = hash(x + i >> 1, y - j >> 1, seed) - .5; M.put(x + i, y - j, g > .17 ? ramp(WARM, (g - .15) * .9 + leaf * .3 - (j % 5 === 0 ? .1 : 0), x + i | 0, y - j, .3) : ramp(COOL, .30 + i / w * .22 - (j % 5 === 0 ? .14 : 0) + leaf * .3, x + i | 0, y - j, .3), SWAY(10)); } } };
cone(246, 250, 58, 1); cone(262, 251, 44, 2); cone(66, 252, 46, 3); cone(462, 250, 40, 4);
// Street lamps on South Park and Spring Garden, seen between the trunks.
for (const [x, y] of [[322, 238], [329, 240], [372, 237], [385, 239], [404, 238], [447, 240], [455, 237], [473, 239], [523, 240], [532, 238]]) { M.put(x, y, '#ffcf73', LIGHT(50)); for (const [i, j] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) M.put(x + i, y + j, '#653019'); }
const shrub = rng(88); for (let k = 0; k < 74; k++) { const x = shrub(-6, W + 6), y = 247 + shrub(-3, 5), r = shrub(6, 13), o = [{}, DARK, LIMEY, {}, COPPER][shrub(5) | 0]; leaves(M, x, y - r * .5, r * 1.25, r * .8, k + 900, { ...o, n: 16, size: [.32, .5], sway: 14, z: 75 }); if (shrub() < .5) for (let i = 0; i < 14; i++) { const a = x + shrub(-r, r), b = y - shrub(0, r), q = shrub(2) | 0, lit = glowOn(a, b, 0, 0) > .12; M.put(a, b, (lit ? [['#ffc0c0', '#f47a8a'], ['#fffbe8', '#ffe9ad'], ['#b09adf', '#7a63b8']] : [['#7a63b8', '#4a3a86'], ['#b9c2d3', '#8690ab'], ['#7a63b8', '#4a3a86']])[k % 3][q], SWAY(14)); } }

for (let x = 158; x < 274; x++) for (let y = 222; y < 254; y++) M.put(x, y, ramp(['#0a1824', '#1d3a24', '#30562a'], .8 - Math.abs(x - 215) / 90 + (noise(x * .2, y * .3, 8) - .5) * .5, x, y, .2)); // laurels behind the bandstand
for (const [x, y, rx, ry] of [[172, 236, 26, 17], [206, 233, 28, 19], [240, 235, 26, 18], [268, 238, 20, 15]]) leaves(M, x, y, rx, ry, x + 90, { n: 46, size: [.26, .44], sway: 14, z: 70, glow: 1.5, cool: ['#0a1824', '#1d3a24', '#1d3a24', '#30562a', '#30562a', '#4f7a32'] });

/* ---------- Ground ---------- */
const pathMid = z => 5.6 + 5.0 * Math.sin((z - 16) * .072) - 3.6 * smooth(30, 14, z), pathHalf = z => 1.55 + smooth(24, 12, z) * .5;
const PX = 14.2, PZ = 33, inPond = (X, z) => { const a = (X - PX) / 9.4, b = (z - PZ) / 6.9; return a * a + b * b + .10 * Math.sin(X * .9) + .08 * Math.sin(z * 1.3 + 2) + .10 * Math.sin(X * .45 + z * .5) < 1; };
const LAWN = [[0, '#1d3a24'], [.16, '#1d3a24'], [.36, '#30562a'], [.56, '#4f7a32'], [.80, '#7e9c3c'], [1.02, '#b3b74e'], [1.3, '#e3d878']], GRAVEL = [[0, '#41507f'], [.12, '#653a40'], [.30, '#94623f'], [.52, '#c9955a'], [.76, '#ffcf73'], [1.02, '#ffe9ad']];
for (let y = 246; y < H; y++) for (let x = 0; x < W; x++) {
  const z = C.Z(y, 0), X = C.X(x, z), d = X - pathMid(z), h = pathHalf(z), r = ringOf(X, z); if (y < 247 + 3 * fbm(x * .06, 2, 8, 2)) continue;
  const w = warmth(X, z), shade = fbm(X * .15 + 3, z * .10, 9, 3), moon = (.28 + .72 * smooth(.62, .48, shade)) * (.35 + .65 * smooth(52, 36, z)); // open lawn between the trees' shadows
  if ((Math.abs(d) < h || (r > 6.6 && r < 8.7)) && !inPond(X, z)) { const e = Math.min(1, Math.abs(d) < h ? (h - Math.abs(d)) / .22 : Math.min(r - 6.6, 8.7 - r) / .22), g = (hash(x >> 1, y, 6) - .5) * .10; M.put(x, y, w > .11 ? grade(GRAVEL, w * (e < 1 ? .55 : 1) + g) : e < 1 ? '#1a2752' : ramp(['#1a2752', '#293a6c', '#41507f', '#65688f', '#8690ab'], .22 + moon * .50 + g, x, y, .3), null, 0); continue; }
  const mow = Math.floor((X * .8 + z * .6) / 1.5) & 1, blade = hash(x, y >> 1, 3) - .5, k = w * (.88 + mow * .20) + blade * .07 * Math.min(1, w * 3);
  const cool = ramp(COOL, .21 + moon * .34 + mow * .055 + blade * .07 + (fbm(X * .5, z * .3, 12, 2) - .5) * .14, x, y, .3), t = smooth(.0, .17, w);
  M.put(x, y, t ? mix(cool, grade(LAWN, k), t) : cool, null, 0);
}
/* Griffin's Pond, still enough to hold the hotel's windows */
{ const src = new Layer(); for (let i = 0; i < N; i++) { const L = M.a[i] ? M : K.a[i] ? K : S; src.r[i] = L.r[i]; src.g[i] = L.g[i]; src.b[i] = L.b[i]; src.a[i] = 1; } const bank = x => { for (let y = 247; y < H; y++) { const z = C.Z(y, 0); if (inPond(C.X(x, z), z)) return y; } return 999; };
  for (let x = 330; x < W; x++) { const e = bank(x); if (e > 900) continue; let end = e; for (let y = e; y < H; y++) { const z = C.Z(y, 0); if (inPond(C.X(x, z), z)) end = y; } for (let y = e; y < H; y++) { const z = C.Z(y, 0), X = C.X(x, z), w = warmth(X, z); if (y > end) { for (let j = 0; j < 3 && y + j < H; j++) { const q = .85 - j * .3 + (noise(x * .4, j, 4) - .5) * .7; M.put(x, y + j, w > .16 ? ramp(['#3a1d16', '#9a4f20', '#f3ab47', '#ffe9ad'], q * (.5 + w * .5), x, y, .3) : ramp(['#101a3c', '#293a6c', '#65688f', '#8690ab'], q, x, y, .3)); } break; }
    const d = y - e, chop = noise(x * .09, y * .9, 7), wob = Math.round((noise(x * .06, y * .8, 3) - .5) * (3 + d * .16)), p = src.get(clamp(x + wob, 0, W - 1), Math.round(428 - y - (noise(x * .05, y * .7, 13) - .5) * 5));
    const lum = (p[0] + p[1] + p[2]) / 765; let c = mix(grade([[0, '#14374f'], [.5, '#0b2036'], [1, '#0b2036']], clamp(d / 40)), p, lum > .5 ? .95 : lum > .3 ? .42 : .30); if (chop > .77) c = '#293a6c'; if (w > .16 && chop > .60 && hash(x / 5 | 0, y, 3) < w * 1.4) c = chop > .72 ? '#f3ab47' : '#cf7d2e';
    const g = Math.abs(x - MOON[0] + (noise(y * .5, 1, 3) - .5) * 8) / (5 + d * .34); if (g < 1 && hash(x / 3 | 0, y, 8) < (1 - g) * .8) { M.put(x, y, hash(x / 3 | 0, y, 5) < .5 ? '#f4f0e0' : '#b9c2d3', WATER(200)); continue; }
    M.put(x, y, c, WATER(90 + d), 1); }
    for (let j = 1; j < 3; j++) { const z = C.Z(e, 0), w = warmth(C.X(x, z), z), q = .4 + j * .16 + (noise(x * .5, j, 9) - .5) * .7; M.put(x, e - j, w > .16 ? ramp(['#653019', '#cf7d2e', '#ffcf73'], q, x, e - j, .3) : ramp(['#1a2752', '#41507f', '#65688f', '#8690ab'], q, x, e - j, .3)); } } }
{ const r = rng(5); for (let k = 0; k < 44; k++) { const z = r(27.5, 39), X = PX + r(-8.6, 8.6), x = C.sx(X, z), y = C.sy(0, z); if (!inPond(X - .8, z) || !inPond(X + .8, z) || !inPond(X, z - .8)) continue; const w = 2 + (z < 32 ? 1 : 0), lit = warmth(X, z) > .16; M.rect(x - w, y, w * 2 + 1, 1, lit ? '#7e9c3c' : '#346c62', WATER(50)); M.rect(x - w + 1, y + 1, w * 2 - 1, 1, lit ? '#1d3a24' : '#0f2630', WATER(50)); if (r() < .4) { M.put(x, y - 1, lit ? '#ffc0c0' : '#b9c2d3'); M.put(x + 1, y - 1, lit ? '#f47a8a' : '#8690ab'); } } }
// The stone bridge, pale under the moon.
{ const cx = 516, w = 45, y0 = 262, hi = '#b9c2d3', mid = '#8690ab'; for (let i = -w; i <= w; i++) { const u = i / w, rise = Math.round(11 * (1 - u * u)), yd = y0 - rise - 5; for (let y = yd; y <= y0 + 3; y++) { const arch = 13 * Math.sqrt(Math.max(0, 1 - (u / .74) ** 2)); if (y > y0 + 3 - arch) { if (y > yd + 3) M.put(cx + i, y, ramp(['#060d18', '#0a1824', '#0b2036', '#14374f'], (y - yd) / 18, cx + i, y, .3)); continue; } M.put(cx + i, y, y === yd ? '#cfc3c4' : y === yd + 1 ? '#41507f' : ramp(['#1a2752', '#293a6c', '#41507f', '#65688f'], .80 - (y - yd) / 24 + (hash((cx + i) >> 2, y >> 1, 4) - .5) * .18, cx + i, y, .3)); } const post = Math.abs(i) % 22 < 3 || Math.abs(i) > w - 3; for (let j = 1; j <= 7; j++) if (post) M.put(cx + i, yd - j, i % 22 === 0 || Math.abs(i) === w ? mid : '#65688f'); else if (j === 7) M.put(cx + i, yd - j, hi); else if (j === 6) M.put(cx + i, yd - j, '#41507f'); else if (i & 1) M.put(cx + i, yd - j, j === 3 || j === 2 ? mid : '#65688f'); else if (j === 2) M.put(cx + i, yd - j, '#65688f'); if (post && Math.abs(i) % 22 === 1) { M.put(cx + i, yd - 8, '#cfc3c4'); M.put(cx + i, yd - 9, hi); } }
  M.rect(cx - 9, y0 - 3, 17, 7, '#65688f'); for (let j = 0; j < 5; j++) M.rect(cx - 10 + j * 2, y0 - 4 - j, 19 - j * 4, 1, j > 2 ? '#653a40' : '#40283a'); for (const i of [-7, -3, 1, 5]) M.rect(cx + i, y0 - 1, 2, 2, '#101a3c'); M.rect(cx - 9, y0 + 3, 17, 1, '#8690ab'); }
// The pond's fountain, turned off for the night. The near lamp catches its left side.
{ const x = 452, y = 285; for (const [w, j, h] of [[9, 0, 2], [3, -7, 7], [7, -9, 2], [2, -14, 5], [4, -15, 1], [1, -19, 4]]) for (let a = 0; a < h; a++) for (let i = -w; i <= w; i++) M.put(x + i, y + j + a, i < -w * .3 ? (i === -w ? '#ffcf73' : '#c9955a') : ramp(['#40283a', '#41507f', '#8690ab', '#b9c2d3'], .28 + i / w * .5, x + i, y + j + a, .3)); }

/* ---------- The bandstand, 1887: lit from inside, bulbs along every edge ---------- */
const BULBS = [], bulb = (x, y, c = '#fffbe8') => { x = Math.round(x); y = Math.round(y); BULBS.push([x, y]); M.put(x, y, c, hash(x, y, 3) < .16 ? LIGHT(110) : null); };
{ const at = (r, k, y) => { const a = (k + .5) * Math.PI / 4; return [BX + Math.sin(a) * r, y, BZ - Math.cos(a) * r]; }, P = p => [C.sx(p[0], p[2]), C.sy(p[1], p[2])], cx = Math.round(C.sx(BX, BZ));
  const face = (r0, y0, r1, y1, paint) => { for (let k = 0; k < 8; k++) facet(M, C, [at(r0, k, y0), at(r0, k + 1, y0), at(r1, k + 1, y1), at(r1, k, y1)], (x, y, q) => paint(x, y, q, clamp(.34 + q.n[0] * .62 + q.n[1] * .24), k)); };
  const post = (k, r, y0, y1) => { const p = at(r, k, 0), x = Math.round(C.sx(p[0], p[2])), a = Math.round(C.sy(y1, p[2])), b = Math.round(C.sy(y0, p[2])), front = p[2] < BZ, w = front ? 2 : 1, inner = x < cx ? 1 : 0; for (let y = a; y < b; y++) for (let i = 0; i < w; i++) M.putz(x + i, y, p[2], front ? (i === inner ? (y < a + 18 ? '#ffe9ad' : '#ffcf73') : y < a + 12 ? '#9a4f20' : '#653019') : y < a + 20 ? '#fffbe8' : '#ffe9ad'); };
  // The lit air inside, the floor, and the far side with the light full on it.
  for (let y = 212; y < 250; y++) for (let x = 164; x < 268; x++) { const g = Math.hypot((x - cx) * .62, (y - 219) * 1.2) + (bayer(x, y) - .5) * 2.4; if (g < 14) M.put(x, y, g < 6.5 ? '#ffe9ad' : g < 10 ? '#ffcf73' : mix(M.get(x, y), '#e3d878', .6)); }
  facet(M, C, Array.from({ length: 8 }, (_, k) => at(4.6, k, 1.3)), (x, y, q) => ({ c: ramp(['#cf7d2e', '#f3ab47', '#ffcf73', '#ffe9ad'], 1.05 - Math.hypot(q.X - BX, q.z - BZ) / 5.2, x, y, .3), crisp: 1 }));
  face(4.5, 1.3, 4.5, 2.35, (x, y, q) => q.n[2] > 0 ? null : (x & 1) ? '#ffcf73' : q.Y > 2.2 ? '#ffe9ad' : null);
  for (let k = 0; k < 8; k++) post(k, 4.5, 1.3, 5.1);
  M.rect(cx - 52, 213, 105, 3, '#ffe9ad'); M.rect(cx - 50, 216, 101, 2, '#ffcf73'); M.rect(cx - 46, 218, 93, 1, '#f3ab47');
  M.rect(cx, 216, 1, 5, '#653019'); M.sprite(cx - 4, 220, ['..www..', '.wwwww.', 'wwwwwww', '.wwwww.', '..yyy..'].map(r => ' ' + r), { w: '#fffbe8', y: '#ffcf73' }); // the lantern in the middle
  // Base: boards lit from the lawn and the eaves, then the rail with light coming through its panels.
  const BOARD = ['#40283a', '#653a40', '#9a4f20', '#cf7d2e', '#f3ab47', '#ffcf73'];
  face(4.9, 0, 4.9, 1.2, (x, y, q, v) => { const u = Math.round(q.Y * 12), front = -q.n[2]; return u > 12 ? '#ffcf73' : u < 2 ? '#3a1d16' : ramp(BOARD, .22 + front * .36 + q.Y * .16 - ((x + u) % 4 === 0 || (x - u + 400) % 4 === 0 ? .20 : 0), x, y, .1); });
  face(5.05, 1.2, 5.05, 1.36, (x, y, q) => -q.n[2] > .6 ? '#ffe9ad' : '#f3ab47');
  face(4.85, 1.36, 4.85, 2.4, (x, y, q) => { const u = Math.round((q.Y - 1.36) * 12.1), t = x % 6, f = -q.n[2] > .6; if (u >= 11) return '#ffe9ad'; if (u <= 0) return f ? '#ffcf73' : '#cf7d2e'; if (u === 10) return '#653019'; const o = (t - 2.5) ** 2 + ((u - 5) * .8) ** 2; return o < 1.4 ? '#9a4f20' : o < 6.4 ? null : f ? '#cf7d2e' : '#9a4f20'; });
  for (let k = 0; k < 7; k++) { const x = 217, y = Math.round(C.sy(1.25, BZ - 4.6)) + k * 2; M.rect(x - (k >> 1), y, 20 + (k >> 1) * 2, 1, k < 5 ? '#ffe9ad' : '#ffcf73'); M.rect(x - (k >> 1), y + 1, 20 + (k >> 1) * 2, 1, '#9a4f20'); }
  // Fretwork: dark against the light behind it.
  face(4.75, 4.2, 4.75, 5.05, (x, y, q, v, k) => { const p = at(4.75, k, 0), p2 = at(4.75, k + 1, 0), a = C.sx(p[0], p[2]), b = C.sx(p2[0], p2[2]), u = Math.abs((x - a) / (b - a) * 2 - 1), drop = (q.Y - 4.2) / .85; if (drop > .74) return (x & 1) ? '#9a4f20' : null; return drop > 1 - u ** 2.6 * 1.05 + .06 && !((x + y) % 3 === 0 && drop < .6) ? '#cf7d2e' : null; });
  // Roof: slate-dark shingles, moon on the right-hand faces.
  const SH = ['#0a1028', '#101a3c', '#1a2752', '#293a6c', '#41507f', '#65688f', '#978aa4'], shingle = (x, y, q, v) => ramp(SH, v * 1.06 + .02 + (Math.round(q.Y * 12) % 3 === 0 ? -.13 : .03) + (hash(x >> 1, Math.round(q.Y * 4), 3) - .5) * .12, x, y, .2);
  face(5.95, 4.95, 5.95, 5.16, (x, y, q) => (x % 3 === 0) ? '#9a4f20' : -q.n[2] > .6 ? '#f3ab47' : '#cf7d2e'); face(6.0, 5.16, 5.95, 5.28, () => '#653019');
  [[5.95, 5.28, 4.2, 5.86], [4.2, 5.86, 2.7, 6.62], [2.7, 6.62, 1.75, 7.32]].forEach(a => face(...a, shingle));
  face(1.8, 7.3, 1.75, 7.8, (x, y, q) => (x % 4 === 0) ? '#653019' : -q.n[2] > .6 ? '#ffcf73' : '#f3ab47'); face(1.95, 7.78, 1.95, 7.9, () => '#cf7d2e');
  [[1.95, 7.9, 1.75, 8.35], [1.75, 8.35, 1.2, 8.8], [1.2, 8.8, .35, 9.1]].forEach(a => face(...a, shingle));
  for (let y = Math.round(C.sy(10.7, BZ)); y < C.sy(9.0, BZ); y++) M.put(cx, y, '#cfc3c4'); M.rect(cx - 1, Math.round(C.sy(9.5, BZ)), 3, 1, '#f3ab47'); M.put(cx, Math.round(C.sy(10.7, BZ)) - 1, '#ffcf73');
  // Bulbs: along the eaves, up the ridges to the drum, round the drum.
  for (const [r, Y, step] of [[6.02, 5.24, 5], [1.98, 7.86, 4]]) for (let k = 0; k < 8; k++) { const a = at(r, k, Y), b = at(r, k + 1, Y); if (a[2] + b[2] > 2 * BZ + .1) continue; const [ax, ay] = P(a), [bx, by] = P(b), n = Math.max(1, Math.round(Math.abs(bx - ax) / step)); for (let i = 0; i < n; i++) bulb(lerp(ax, bx, i / n), lerp(ay, by, i / n)); }
  for (const k of [5, 6, 7, 0, 1]) { const L = [[5.95, 5.36], [4.2, 5.94], [2.7, 6.70], [1.8, 7.36]].map(([r, Y]) => P(at(r, k, Y))); for (let s = 0; s < 3; s++) { const [a, b] = [L[s], L[s + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let i = s ? 0 : 1; i < n; i++) bulb(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), '#ffe9ad'); } } }

/* ---------- Planting: the day's beds, coloured only by the light that finds them ---------- */
const FLOWER = { // by moonlight, in the edge of a pool, in full lamplight
  red: ['#251a2e', '#653a40', '#8e1f3a', '#c93a54', '#c93a54', '#f47a8a'], pink: ['#7a63b8', '#b09adf', '#c93a54', '#f47a8a', '#f47a8a', '#ffc0c0'], white: ['#8690ab', '#b9c2d3', '#cfc3c4', '#ffe9ad', '#ffe9ad', '#fffbe8'], orange: ['#40283a', '#65688f', '#94623f', '#c9955a', '#cf7d2e', '#f3ab47'], gold: ['#65688f', '#978aa4', '#c9955a', '#f3ab47', '#f3ab47', '#ffcf73'],
  violet: ['#2b2358', '#4a3a86', '#4a3a86', '#7a63b8', '#7a63b8', '#b09adf'], lilac: ['#4a3a86', '#7a63b8', '#7a63b8', '#b09adf', '#b09adf', '#ffc0c0'], plum: ['#251a2e', '#40283a', '#40283a', '#8e1f3a', '#8e1f3a', '#c93a54'], silver: ['#346c62', '#86af95', '#7e9c3c', '#b3b74e', '#b3b74e', '#ffe9ad'], leaf: ['#16383e', '#20504f', '#30562a', '#7e9c3c', '#4f7a32', '#b3b74e'],
};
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
for (const [X, z, kind, h, q] of plants) { if (inPond(X, z)) continue; const x = Math.round(C.sx(X, z)), y = Math.round(C.sy(0, z)), t = Math.max(1, Math.round(h * C.f / z)), w = warmth(X, z), lit = w > .075 + q * .03, big = z < 30, c = FLOWER[kind].slice(w > .22 + q * .04 ? 4 : lit ? 2 : 0), G = lit ? WARM : COOL, up = lit ? w * 2.2 - .6 : .6;
  for (let j = 0; j < t; j++) { M.put(x + (j & 1 && q > .5 ? 1 : 0), y - j, G[clamp(up + j / t * 2.2 + q * 1.1 | 0, 0, 5)], SWAY(12)); if (big) M.put(x + 1, y - j, G[clamp(up - .6 + j / t * 2 + q * 1.6 | 0, 0, 5)], SWAY(12)); }
  if (kind === 'leaf' ? q < .7 : q < .86) { M.put(x, y - t, c[1], SWAY(14)); M.put(x + 1, y - t, q < .5 ? c[1] : c[0], SWAY(14)); if (big) M.put(x, y - t + 1, c[0], SWAY(14)); if (big && q < .4) M.put(x + 1, y - t + 1, c[0], SWAY(14)); } }
// Urns, the goddess, a bench.
const STONE = ['#293a6c', '#41507f', '#8690ab', '#b9c2d3'];
const urn = (x, y) => { const s = x < 215 ? 1 : -1; for (const [w, j, h] of [[3, 0, 5], [4, -1, 1], [1, -3, 2], [3, -6, 3], [4, -8, 2], [5, -9, 1]]) for (let a = 0; a < h; a++) for (let i = -w; i <= w; i++) M.put(x + i, y - 5 + j + a, ramp(['#41507f', '#653a40', '#94623f', '#c9955a', '#ffcf73', '#ffe9ad'], .5 + i * s / (w + .5) * .5, x + i, y + j + a, .1)); leaves(M, x, y - 18, 8, 5, x, { n: 18, size: [.4, .6], sway: 20, z: 1, glow: 2.4 }); for (let i = 0; i < 12; i++) M.put(x - 7 + hash(i, x, 1) * 15, y - 22 + hash(i, x, 2) * 9, i % 3 ? '#c93a54' : '#ffc0c0', SWAY(20)); };
urn(142, 288); urn(286, 283);
{ const x = 306, y = 268; for (let j = 0; j < 13; j++) for (let i = -4; i <= 4; i++) if (j < 2 || j > 10 || Math.abs(i) < 4) M.put(x + i, y - j, ['#ffe9ad', '#ffcf73', '#c9955a', '#c9955a', '#94623f', '#653a40', '#65688f', '#65688f', '#c9955a'][i + 4]); M.sprite(x - 4, y - 36, ['...ww....', '..wwws...', '..wwsm...', '...sm....', '..wssmm..', '.wwssmms.', '.w.wsmm.m', 'ww.wssm.m', 'w..wssmmm', 'w..wssm..', '...wssm..', '..wwssmm.', '..wwssmm.', '..wwssmm.', '..wwssmm.', '..wwssmm.', '..wwssmm.', '.wwwssmmm', '.wwwssmmm', '.wwwssmmm', '.wwwssmmm', '.wwwssmmm', '.wwwssmmm'], { w: '#ffe9ad', s: '#978aa4', m: '#b9c2d3' }); }
const lamp = ({ x, y, h }) => { for (let j = 0; j < h; j++) { M.put(x, y - j, j > h - 12 ? '#653019' : '#0a1824'); if (j < 5) { M.put(x - 1, y - j, '#0a1824'); M.put(x + 1, y - j, '#653019'); } }
  M.rect(x - 1, y - h - 1, 3, 2, '#3a1d16'); M.rect(x - 2, y - h - 2, 5, 1, '#9a4f20');
  ['.yWy.', 'yWWWy', 'WWWWW', 'yWWWy', '.yWy.'].forEach((row, j) => [...row].forEach((k, i) => { if (k !== '.') M.put(x - 2 + i, y - h - 7 + j, k === 'W' ? '#fffbe8' : '#ffe9ad'); })); M.put(x, y - h - 8, '#9a4f20'); };
LAMPS.forEach(lamp);
{ const x = 376, y = 268; for (const j of [0, 2, 4]) M.rect(x, y - 9 + j, 24, 1, j ? '#653019' : '#cf7d2e'); M.rect(x - 1, y - 3, 26, 2, '#9a4f20'); for (const i of [0, 23]) { M.rect(x + i, y - 9, 1, 13, '#0a1824'); M.rect(x + i - 2, y - 1, 1, 5, '#0a1824'); } }
const duck = (x, y) => { const fx = WATER(50); M.rect(x - 4, y, 9, 2, '#251a2e', fx); M.rect(x - 3, y - 1, 7, 1, '#65688f', fx); M.rect(x - 2, y - 2, 3, 1, '#8690ab', fx); M.rect(x - 3, y + 2, 7, 1, '#060d18', fx); M.rect(x - 6, y + 3, 13, 1, '#41507f', fx); }; // asleep, heads tucked in
duck(535, 296); duck(548, 301);
// The willow, silver on the side the moon is on.
{ const cx = 596, top = 126; trunk(cx, top + 26, 268, 5, 10); leaves(M, cx + 4, top + 22, 56, 26, 91, { n: 110, size: [.22, .4], tone: .10, sway: 40, z: 1 }); const r = rng(17), LINE = ['#0a1824', '#0f2630', '#16383e', '#20504f', '#346c62', '#558b78', '#86af95']; for (let k = 0; k < 300; k++) { const u = r(-1, 1), x = cx + 4 + u * 62, y0 = top + 14 + u * u * 22 + r(-4, 14), ln = r(48, 116) * (1 - .26 * u * u), s = r(); for (let j = 0; j < ln; j++) { if (hash(x | 0, j, k) < .14) continue; const t = j / ln, v = .42 - u * .24 + (s - .5) * .5 - t * .20; M.put(x + Math.sin(j * .06 + k) * 1.2, y0 + j, ramp(LINE, v, x | 0, j, .3), SWAY(Math.round(30 + 130 * t))); if (j % 5 === k % 5) M.put(x + (s > .5 ? 1 : -1) + Math.sin(j * .06 + k) * 1.2, y0 + j, ramp(LINE, v + .12, x | 0, j, .3), SWAY(Math.round(30 + 130 * t))); } } }

/* ---------- Light in the air ---------- */
const halo = (x, y, r, k, c) => { for (const L of [S, K, M]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / r; if (d < 1) L.add(x + i, y + j, c, k * (1 - d) ** 2 * (L.at(x + i, y + j) >= 0 && L.crisp[L.at(x + i, y + j)] ? .35 : 1)); } };
for (const l of LAMPS) halo(l.x, l.y - l.h - 5, 17, .62, [230, 130, 50]);
for (const L of [S, K]) for (let y = 66; y < 126; y++) for (let x = 366; x < 486; x++) { const d = Math.hypot(Math.max(0, Math.abs(x - 425) - 21), (y - 98) * 1.15), k = Math.exp(-d / 10) + (bayer(x, y) - .5) * .16; if (k > .20 && L.a[y * W + x]) L.put(x, y, k > .74 ? '#8e1f3a' : k > .50 ? '#653a40' : k > .33 ? '#40283a' : '#2b2358'); } // the sign on the night air
bloom([M], [S, K, M], { over: 205, r: 5, k: .34 });

/* ---------- Right in front: the hedge and its flowers ---------- */
const hedge = x => 326 - 18 * smooth(190, 0, x) - 16 * smooth(450, 640, x) + (fbm(x * .04, 3, 14, 3) - .5) * 26;
const hedgeGlow = (x, d) => (.85 * Math.exp(-(((x - 414) / 62) ** 2)) + .62 * Math.exp(-(((x - 214) / 92) ** 2)) + .22 * Math.exp(-(((x - 112) / 50) ** 2))) * Math.exp(-Math.max(0, d) / 15); // light from behind it, along the top
for (let x = 0; x < W; x++) for (let y = Math.round(hedge(x)); y < H; y++) { const d = y - hedge(x), leaf = (noise(x * .30, y * .34, 3) - .5) * .8 + (hash(x >> 1, y >> 1, 3) - .5) * .30, w = hedgeGlow(x, d) * (1 + leaf * 1.3); F.put(x, y, w > .24 ? ramp(WARM, (w - .2) * 1.1, x, y, .3) : ramp(COOL, .42 - d / 170 + leaf * .56 + (d < 3 ? .16 : 0), x, y, .3), SWAY(34)); }
const bl = rng(3), blooms = []; for (let k = 0; k < 210; k++) { const x = bl(W); blooms.push([x, hedge(x) + bl(-7, 34), bl(2.4, 5.6), bl(6) | 0]); }
const DUSK = [['#251a2e', '#40283a', '#653a40'], ['#4a3a86', '#7a63b8', '#978aa4'], ['#41507f', '#65688f', '#978aa4'], ['#4a3a86', '#7a63b8', '#b09adf'], ['#65688f', '#8690ab', '#b9c2d3'], ['#2b2358', '#2b2358', '#4a3a86']], LIT = [['#8e1f3a', '#c93a54', '#f47a8a'], ['#c93a54', '#f47a8a', '#ffc0c0'], ['#cf7d2e', '#f3ab47', '#ffcf73'], ['#7a63b8', '#b09adf', '#ffc0c0'], ['#ffcf73', '#ffe9ad', '#fffbe8'], ['#8e1f3a', '#c93a54', '#c93a54']];
blooms.sort((a, b) => a[1] - b[1]);
for (const [x, y, r, k] of blooms) { const w = hedgeGlow(x, y - hedge(x)), lit = w > .20, c = (lit ? LIT : DUSK)[k], up = lit ? [Math.sign((x < 300 ? 214 : 414) - x) * .4, -.8] : moonward(x, y); for (let j = 0; j < 12; j++) if (y + j < H) F.put(x, y + j, lit ? '#30562a' : '#16383e', SWAY(40)); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j * 1.15) / r, a = Math.atan2(j, i); if (d > 1 - .20 * Math.abs(Math.sin(a * 4))) continue; const v = .5 + (i * up[0] + j * up[1]) / r * .5 + (Math.sin(a * 8 + d * 5) > 0 ? .16 : -.12); F.put(x + i, y + j, d < .24 ? c[0] : ramp(c, v, x + i | 0, y + j | 0, .3), SWAY(44)); } }
for (const [x, h, k] of [[34, 62, 0], [48, 48, 1], [588, 58, 1], [604, 46, 0], [22, 44, 1]]) { const y = hedge(x) + 8; for (let j = 0; j < h; j++) { const t = j / h, sway = SWAY(Math.round(40 + 40 * t)); F.put(x, y - j, '#20504f', sway); if (t > .3 && j % 3 !== 0) { const w = Math.round(3.4 * (1 - (t - .3) / .75)), s = x < 300 ? 1 : -1; for (let i = -w; i <= w; i++) F.put(x + i, y - j, (k ? ['#4a3a86', '#7a63b8', '#b09adf'] : ['#40283a', '#7a63b8', '#978aa4'])[clamp(1 + Math.sign(i * s) * (Math.abs(i) > 1 ? 1 : 0), 0, 2)], sway); } } }
// Fireflies over the dark grass, moths at the lamps.
for (const [x, y, a] of [[72, 262, 1], [88, 284, 0], [57, 296, 1], [302, 298, 0], [331, 312, 1], [362, 289, 0], [476, 268, 1], [566, 262, 0], [588, 246, 1], [612, 276, 0], [148, 306, 0], [20, 268, 1]]) { M.tint(x - 1, y, '#e3d878', .35); M.tint(x + 1, y, '#e3d878', .35); M.tint(x, y - 1, '#e3d878', .35); M.tint(x, y + 1, '#e3d878', .35); M.put(x, y, a ? '#e3d878' : '#ffe9ad', LIGHT(240)); }
for (const [x, y] of [[338, 209], [351, 219], [405, 228], [421, 243], [105, 212], [118, 224]]) M.put(x, y, '#ffe9ad', SWAY(120));
print(resolve([S, K, M, F], PALETTE, { seam: .85 }), 'colours');
save(arguments[0] + '/gardens-night', [S, K, M, F]);

/* ---------- The ledge: the same sandstone flags, cool in the moon, warm where a lamp stands to the left ---------- */
ledge('gardens-night', ['#080f20', '#0c1629', '#111f35', '#182b42', '#223a50', '#304c5e', '#466372', '#6d8790', '#a9b9ba', '#2a2a2a', '#2a2f22', '#4a4338', '#726246', '#9c8457', '#c9ab74', '#39434a', '#5a625c', '#16302c', '#23483a', '#7a63b8', '#0e1a2e'],
  (X, z, x, y) => {
    const px = z / LC.f, s = .30, row = (z - LZ) / .26 + .2 * noise(X * 2, 1, 2), k = Math.floor(row), size = s * (.8 + .7 * hash(k, 2, 3)), u = X / size + hash(k, 4, 1), id = hash(Math.floor(u + .5), k, 7), joint = offJoint(u, size) < px * .8 || offJoint(row, .26) < px * .9;
    const w = Math.max(0, 1 - Math.hypot((x - 120) / 300, (y - 2) / 92)) ** 1.5 * .9, shade = smooth(.50, .60, fbm(X * 2.2, z * 2.4, 31, 3)) * .22;
    if (joint) return w > .34 ? (noise(X * 14, z * 14, 5) > .5 ? '#2a2f22' : '#2a2a2a') : noise(X * 14, z * 14, 5) > .45 ? '#16302c' : '#0c1629';
    const v = .50 + (id - .5) * .36 + (fbm(X * 12, z * 12, 3, 3) - .5) * .34 + (y / LEDGE.lip) * .10 - shade;
    return mix(grade([[0, '#111f35'], [.3, '#182b42'], [.55, '#223a50'], [.8, '#304c5e'], [1, '#466372']], v), grade([[0, '#2a2a2a'], [.3, '#4a4338'], [.6, '#726246'], [.85, '#9c8457'], [1, '#c9ab74']], v + w * .22), clamp(w * 1.25));
  }, ['#a9b9ba', '#6d8790', '#304c5e', '#182b42', '#080f20'],
  (x, j) => { const k = j / 12 | 0, a = (x + k * 29) % 58; return j % 12 === 0 || a === 0 ? (hash(x >> 1, j, 3) < .5 ? '#16302c' : '#080f20') : j % 12 === 1 ? '#223a50' : hash(x >> 1, j >> 1, 9) < .10 ? '#0e1a2e' : '#111f35'; });
