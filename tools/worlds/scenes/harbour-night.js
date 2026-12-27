// Halifax Harbour under a full moon, from the granite on the Dartmouth shore, looking west.
// Left is south: Georges Island and its lighthouse. Right is north: the Macdonald Bridge.
const HZ = 214, C = camera({ f: 640, cx: 320, hy: 212, y: 9 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .4; F.seam = .38;
const PALETTE = [
  '#03060f', '#050b1a', '#081226', '#0b1a34', '#102443', '#163053', '#1f3f68', '#2d5480', '#43709c', '#6a95ba', '#9dbdd6', '#d3e3f0', '#ffffff',
  '#0c1016', '#151b24', '#222a36', '#343d4b', '#4c5665', '#6b7585', '#9099a6', '#bcc3c8',
  '#22161a', '#3a2320', '#5a3426', '#85492c', '#b86b34', '#e8963f', '#ffc062', '#ffe09a', '#fff4d0',
  '#0a1a1a', '#10272a', '#193a38', '#275348', '#3f6f52', '#6d8f5a',
  '#0b4a3f', '#1c8a63', '#5fd39a', '#c9ffdf', '#8e2f2c', '#d9503f', '#1a1836', '#2b2850',
];

/* ---------- Sky and moon ---------- */
sky(S, [[0, '#050b1a'], [8, '#050b1a'], [70, '#07132a'], [130, '#0c2040'], [175, '#163053'], [202, '#26415f'], [216, '#4a4a55']], 12, 5);
const MOON = [470, 52];
for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - MOON[0], y - MOON[1]); S.add(x, y, [74, 104, 150], Math.max(0, 1 - d / 150) ** 2.6 * .9); const c = Math.max(0, 1 - Math.hypot((x - 300) / 300, (y - 214) / 60)) ** 1.6; S.add(x, y, [92, 58, 26], c * .8); }
stars(S, 150, 176, 21, ['#ffffff', '#bcd2ff', '#ffe9c4'], (x, y) => Math.hypot(x - MOON[0], y - MOON[1]) > 34);
{ const R = 20; // seas and craters where they are on the real one
  const seas = [[-6, -8, 7, 6], [2, -7, 5, 4], [7, -3, 5, 4], [-11, 0, 5, 8], [-5, 7, 5, 4], [10, 2, 3, 4], [13, -6, 2, 3]], pits = [[1, 14], [-3, 10], [-9, -2], [5, 9]];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d > R + .3) continue; let v = .92 - d / R * .16 + (fbm(x * .22 + 9, y * .22, 6, 3) - .5) * .35; for (const [a, b, p, q] of seas) { const k = ((x - a) / p) ** 2 + ((y - b) / q) ** 2; if (k < 1.1) v -= .30 * (1.1 - k) ** .5; } for (const [a, b] of pits) if (Math.hypot(x - a, y - b) < 1.6) v += .3; S.put(MOON[0] + x, MOON[1] + y, ramp(['#43709c', '#6a95ba', '#9dbdd6', '#d3e3f0', '#ffffff'], v, x, y, .5), null, 1); } }
const moonlit = [[0, '#081226'], [.35, '#102443'], [.6, '#1a3359'], [.84, '#2d5480'], [1, '#43709c']];
cloudbank(K, { y0: 14, y1: 96, cover: .47, sx: .0070, sy: .050, seed: 33, light: [.35, -.9], cols: moonlit, warp: 44, soft: .05, gain: 4.4 });
cloudbank(K, { y0: 96, y1: 188, cover: .46, sx: .0085, sy: .075, seed: 91, light: [.3, -1], cols: [[0, '#0b1a34'], [.5, '#163053'], [.8, '#2d5480'], [1, '#43709c']], warp: 34, soft: .06 });
for (let y = 0; y < 190; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (K.a[i]) { const d = Math.hypot(x - MOON[0], y - MOON[1]), k = Math.max(0, 1 - d / 130) ** 1.7; K.add(x, y, [80, 108, 136], k * .7); if (d < 19) K.a[i] = 0; } }

/* ---------- The peninsula ---------- */
const ridge = x => 9 + 24 * Math.exp(-(((x - 266) / 62) ** 2)) + 8 * Math.exp(-(((x - 420) / 90) ** 2)) + (fbm(x * .03, 1, 3, 3) - .5) * 5; // Citadel Hill behind downtown
for (let x = 0; x < W; x++) { const far = 6 + fbm(x * .018, 5, 9, 4) * 15; for (let y = Math.round(HZ - far); y < HZ; y++) M.put(x, y, ramp(['#081226', '#0b1a34', '#102443'], .8 - (HZ - y) / 60 + (fbm(x * .2, y * .3, 4, 2) - .5) * .4, x, y), null, 0); if (hash(x, 1, 6) < .30) M.put(x, HZ - 1 - hash(x, 2, 6) * far * .7, hash(x, 3, 6) < .6 ? '#b86b34' : '#ffc062', LIGHT(50)); }
for (let x = 90; x < 560; x++) { const h = ridge(x) * smooth(90, 150, x) * smooth(560, 500, x); for (let y = Math.round(HZ - h); y < HZ; y++) M.put(x, y, ramp(['#0a1a1a', '#10272a', '#193a38', '#275348', '#3f6f52'], .62 - (y - HZ + h) / 40 + (fbm(x * .18, y * .3, 14, 2) - .5) * .5, x, y, .6), null, 0); }
// The Citadel: low star-shaped ramparts, flag mast, floodlights. The Old Town Clock below it.
{ const y = Math.round(HZ - ridge(266)); for (let x = 232; x < 302; x++) { const k = Math.abs(x - 267), h = k < 26 ? 5 : k < 34 ? 3 : 0; for (let j = 0; j < h; j++) M.put(x, y + 2 - j, ramp(['#5a3426', '#85492c', '#b86b34', '#e8963f', '#ffc062'], .75 - j / 9 + (hash(x >> 1, j, 4) - .5) * .3 + ((x / 9 | 0) % 2 ? .1 : -.12), x, y - j, .4)); } M.rect(256, y - 6, 20, 3, '#85492c'); for (let x = 257; x < 275; x += 3) M.put(x, y - 5, '#ffe09a'); M.rect(255, y - 7, 22, 1, '#343d4b'); for (let j = 0; j < 14; j++) M.put(266, y - 8 - j, '#9099a6'); M.put(267, y - 20, '#d9503f'); M.put(268, y - 20, '#d9503f'); M.put(267, y - 19, '#d3e3f0'); }

const LAMP = ['#ffc062', '#ffe09a', '#ffc062', '#fff4d0', '#e8963f', '#ffe09a', '#d3e3f0'];
// Downtown. kinds: glass offices, concrete slabs, brick, and wooden wharf buildings.
const tower = (x, w, top, kind, seed, lit = .42, base = HZ + 1) => {
  const side = Math.max(1, Math.round(w * .28)), pal = { glass: ['#081226', '#102443', '#1f3f68', '#2d5480'], stone: ['#151b24', '#222a36', '#343d4b', '#4c5665', '#6b7585'], brick: ['#22161a', '#3a2320', '#5a3426', '#85492c'], pale: ['#222a36', '#4c5665', '#6b7585', '#9099a6'] }[kind];
  for (let y = top; y < base; y++) for (let i = 0; i < w; i++) {
    const s = i >= w - side, j = y - top, low = smooth(30, 0, base - y); let v = (s ? .06 : .28) + low * .42 + (hash(seed, 1) - .5) * .16, c = ramp(pal, v, x + i, y, .5);
    if (j === 0) c = kind === 'glass' ? '#43709c' : pal[pal.length - 1];
    else if (j > 1 && y < base - 1 && i > 0 && i < w - 1 && i !== w - side) {
      const win = kind === 'glass' ? j % 2 === 0 : kind === 'pale' ? j % 3 !== 0 && i % 3 !== 0 : j % 3 === 1 && i % 2 === 1, floor = hash(j >> (kind === 'glass' ? 2 : 1), seed, 9);
      if (win && hash(i >> (kind === 'glass' ? 1 : 0), j, seed) < lit * (floor < .16 ? 1.9 : floor > .7 ? .5 : 1) * (s ? .7 : 1)) { const q = hash(seed, j >> 2, 12); M.put(x + i, y, kind === 'glass' && q < .35 ? '#9dbdd6' : LAMP[hash(i, j, seed + 2) * LAMP.length | 0], hash(i, j, 7) > .93 ? LIGHT(60) : null); continue; }
      if (win) c = '#0b1a34';
    }
    M.put(x + i, y, c, null, 0);
  }
};
const back = rng(44); for (let x = 122; x < 492;) { const w = back(6, 11) | 0, h = (15 + back(4, 22) + ridge(x) * .6) * smooth(116, 180, x) * smooth(500, 430, x); if (Math.abs(x - 263) > 38) tower(x, w, Math.round(HZ - h), ['stone', 'brick', 'stone', 'pale'][back(4) | 0], x, .34); x += w; }
for (let y = 150; y < HZ; y++) for (let x = 110; x < 500; x++) if (Math.abs(x - 266) > 42 || y > 204) M.tint(x, y, '#102443', M.crisp[y * W + x] ? .28 : .42);
[[166, 14, 176, 'stone', 1], [182, 11, 168, 'pale', 2], [196, 17, 181, 'brick', 3], [214, 13, 172, 'glass', 4], [306, 16, 170, 'stone', 5], [324, 12, 160, 'pale', 6], [338, 19, 176, 'brick', 7], [378, 12, 164, 'glass', 9], [392, 16, 174, 'stone', 10], [410, 12, 170, 'pale', 11], [424, 18, 184, 'brick', 12], [444, 13, 181, 'stone', 13]].forEach(a => tower(...a));
// Purdy's Wharf: two green-crowned glass towers standing over the water, and the Maritime Centre behind.
tower(357, 20, 156, 'stone', 21, .5); M.rect(357, 155, 20, 1, '#6b7585');
for (const [x, w, top] of [[454, 17, 160], [474, 19, 150]]) { tower(x, w, top, 'glass', x, .55); for (let i = 0; i < w; i++) { M.put(x + i, top, '#5fd39a'); M.put(x + i, top - 1, i > 1 && i < w - 2 ? '#1c8a63' : null || '#0b4a3f'); } M.rect(x + 3, top - 4, w - 6, 3, '#0b4a3f'); M.rect(x + 4, top - 5, w - 8, 1, '#5fd39a'); }
for (const [x, y] of [[366, 153], [463, 153], [483, 143], [330, 158]]) { M.line(x, y - 5, x, y, '#4c5665'); M.put(x, y - 6, '#d9503f', LIGHT(200)); }
// The Old Town Clock: three round tiers and a copper dome, lit white.
{ const x = 292, y = 190; [[-4, 9, 7], [-3, 7, 4], [-2, 5, 5]].reduce((yy, [a, w, h]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) M.put(x + a + i, yy - j, i > w * .66 ? '#9099a6' : j === h - 1 ? '#ffffff' : i % 2 && w > 5 ? '#bcc3c8' : '#d3e3f0'); return yy - h; }, y); M.put(x, y - 12, '#ffe09a'); M.put(x - 1, y - 12, '#ffffff'); M.put(x, y - 13, '#ffffff'); M.rect(x - 2, y - 16, 5, 1, '#275348'); M.rect(x - 1, y - 17, 3, 1, '#3f6f52'); M.put(x, y - 18, '#ffc062'); }

/* ---------- Waterfront: gabled wharf sheds, boardwalk lamps, ferry terminal ---------- */
const WOOD = [['#5a3426', '#85492c'], ['#8e2f2c', '#5a3426'], ['#4c5665', '#6b7585'], ['#275348', '#193a38'], ['#85492c', '#b86b34'], ['#343d4b', '#4c5665'], ['#6b7585', '#9099a6']];
const shed = (x, w, h, k) => { const y = HZ + 1, [a, b] = WOOD[k % WOOD.length], ap = Math.round(w / 2); for (let i = 0; i < w; i++) { const up = Math.max(0, Math.round((ap - Math.abs(i - ap + .5)) * .8)); for (let j = 0; j < h + up; j++) { const roof = j >= h + up - 1; M.put(x + i, y - j, roof ? '#222a36' : ramp([a, b, b], .7 - j / (h + up) * .5 + (i % 2 ? .1 : 0), x + i, y - j, .4)); } } for (let j = 2; j < h; j += 4) for (let i = 2; i < w - 2; i += 3) if (hash(x + i, j, 5) < .72) { M.put(x + i, y - j, LAMP[hash(i, j, x) * 3 | 0]); M.put(x + i, y - j - 1, '#ffc062'); if (w > 10) M.put(x + i + 1, y - j, '#ffc062'); } };
const wr = rng(61); for (let x = 150, k = 0; x < 446; k++) { const w = wr(8, 16) | 0; if (!(x > 352 && x < 376)) shed(x, w, wr(5, 9) | 0, wr(7) | 0); x += w + (wr() < .3 ? wr(2, 5) | 0 : 0); }
{ M.rect(352, HZ - 5, 26, 6, '#4c5665'); M.rect(352, HZ - 6, 26, 1, '#9dbdd6'); for (let x = 353; x < 377; x += 2) M.put(x, HZ - 3, x % 3 ? '#fff4d0' : '#9dbdd6'); }
for (let x = 140; x < 500; x++) { M.put(x, HZ + 1, x % 2 ? '#5a3426' : '#3a2320'); M.put(x, HZ + 2, '#22161a'); if (x % 4 === 0) M.put(x, HZ + 3, '#0c1016'); if (x % 9 === 4) { M.put(x, HZ - 1, '#ffe09a', LIGHT(40)); M.put(x, HZ, '#e8963f'); } }
// Masts at the museum wharf: CSS Acadia and a schooner.
for (const [x, h] of [[232, 26], [240, 30], [247, 24]]) { for (let j = 0; j < h; j++) M.put(x, HZ + 1 - j, j % 5 ? '#6b7585' : '#9099a6'); M.line(x, HZ + 1 - h, x - 7, HZ - 3, '#343d4b'); M.line(x, HZ + 1 - h, x + 7, HZ - 3, '#343d4b'); M.line(x - 3, HZ - h * .6, x + 3, HZ - h * .6, '#6b7585'); M.put(x, HZ - h, '#ffe09a'); }
for (let i = 0; i < 34; i++) { M.rect(224 + i, HZ + (i < 2 || i > 31 ? 0 : 1), 1, 3, i % 4 === 1 ? '#ffe09a' : '#0c1016'); M.put(224 + i, HZ, '#6b7585'); }
// A Dartmouth ferry crossing.
{ const x = 408, y = 228; M.rect(x - 13, y, 27, 3, '#1f3f68'); M.rect(x - 12, y - 1, 25, 1, '#ffffff'); M.rect(x - 10, y - 4, 21, 3, '#d3e3f0'); for (let i = -9; i < 10; i += 2) M.rect(x + i, y - 3, 1, 1, '#ffc062'); M.rect(x - 6, y - 7, 13, 3, '#9dbdd6'); for (let i = -5; i < 6; i += 2) M.put(x + i, y - 6, '#ffe09a'); M.rect(x - 2, y - 9, 5, 2, '#ffffff'); M.put(x, y - 11, '#ffffff', LIGHT(120)); M.put(x - 13, y - 2, '#d9503f'); M.put(x + 13, y - 2, '#5fd39a'); }

/* ---------- Angus L. Macdonald Bridge ---------- */
{ const deck = x => 190 - 5 * (1 - ((x - 566) / 70) ** 2) + smooth(620, 660, x) * 3, T = [530, 602], top = 146, cable = x => { const [a, b] = T; if (x < a) return lerp(196, top, smooth(0, 1, (x - 478) / (a - 478)) ** 1.1); if (x > b) return lerp(top, 194, ((x - b) / 52) ** .9); const u = (x - a) / (b - a) * 2 - 1; return lerp(183, top, u * u); };
  for (let x = 470; x < W; x++) { const y = Math.round(x < 486 ? lerp(HZ - 8, deck(486), (x - 470) / 16) : deck(x)); M.put(x, y, '#6b7585'); M.put(x, y + 1, '#275348'); M.put(x, y + 2, x % 4 < 2 ? '#193a38' : '#0b1a34'); M.put(x, y + 3, '#193a38'); if (x > 478) { const c = Math.round(cable(x)); if (c < y) { M.put(x, c, '#5fd39a'); if (x % 4 === 0) for (let j = c + 1; j < y; j++) if (j % 2) M.put(x, j, '#275348'); } } if (x % 7 === 3) { M.put(x, y - 2, '#4c5665'); M.put(x, y - 3, '#ffe09a', LIGHT(30)); M.put(x, y - 1, '#e8963f'); } }
  for (const x of T) { for (let y = top - 2; y < HZ + 2; y++) { const w = 4 + Math.round((y - top) / 34); for (const s of [-1, 1]) { M.put(x + s * w, y, s < 0 ? '#c9ffdf' : '#5fd39a'); M.put(x + s * w - s, y, '#1c8a63'); } const k = (y - top) % 12, u = Math.round(k / 12 * w * 2) - w; if (Math.abs(u) < w) { M.put(x + u, y, '#1c8a63'); M.put(x - u, y, '#1c8a63'); } if (k === 0) for (let i = -w; i <= w; i++) M.put(x + i, y, '#5fd39a'); } M.put(x, top - 4, '#d9503f', LIGHT(200)); M.rect(x - 8, HZ, 17, 3, '#6b7585'); }
  for (const x of [488, 506, 626]) for (let y = Math.round(deck(x)) + 3; y < HZ + 1; y++) { M.put(x, y, '#275348'); M.put(x + 2, y, '#193a38'); } }

/* ---------- Georges Island ---------- */
{ const hill = x => 2 + 21 * Math.max(0, 1 - ((x - 82) / 58) ** 2) ** .8 + (fbm(x * .08, 3, 5, 3) - .5) * 3;
  for (let x = 26; x < 148; x++) { const h = Math.round(hill(x)), y = HZ + 9; if (h < 1) continue; for (let j = 0; j < h; j++) M.put(x, y - j, ramp(['#0a1a1a', '#10272a', '#193a38', '#275348', '#3f6f52', '#6d8f5a'], .22 + j / h * .48 + (fbm(x * .16, j * .3, 8, 3) - .5) * .7 + (j === h - 1 ? .14 : 0), x, y - j, .5), null, 0); for (let j = 0; j < 3; j++) M.put(x, y + j, ramp(['#0c1016', '#222a36', '#4c5665', '#6b7585'], .7 - j * .26 + (noise(x * .6, j, 4) - .5) * .8, x, y, .4)); }
  M.rect(66, HZ - 11, 26, 3, '#343d4b'); M.rect(66, HZ - 12, 26, 1, '#6b7585'); for (let x = 68; x < 92; x += 5) M.put(x, HZ - 10, '#0c1016');
  const x = 126, y = HZ + 7; for (let j = 0; j < 27; j++) { const w = 4 - Math.round(j / 12); for (let i = -w; i <= w; i++) M.put(x + i, y - j, i < -w * .2 ? '#ffffff' : i < w * .5 ? '#d3e3f0' : '#6a95ba'); if (j > 4 && j < 21) M.put(x + w - 1, y - j, '#8e2f2c'); }
  M.rect(x - 4, y - 28, 9, 1, '#9099a6'); M.rect(x - 4, y - 30, 9, 1, '#343d4b'); M.rect(x - 2, y - 32, 5, 4, '#fff4d0', LIGHT(110)); M.put(x, y - 31, '#ffffff'); M.rect(x - 3, y - 33, 7, 1, '#d9503f'); M.rect(x - 2, y - 34, 5, 1, '#d9503f'); M.rect(x - 1, y - 35, 3, 1, '#8e2f2c');
  M.rect(x + 7, y - 6, 11, 6, '#bcc3c8'); M.rect(x + 6, y - 8, 13, 2, '#8e2f2c'); M.put(x + 10, y - 3, '#ffc062'); M.put(x + 11, y - 3, '#ffc062'); }

/* ---------- Water: long broken streaks under every light, and the moon's road ---------- */
bloom([M], [S, K], { over: 150, r: 8, k: .55 }); bloom([M], [M], { over: 170, r: 3, k: .22 });
const up = new Layer(), glowR = [0, 1, 2].map(() => new Float32Array(N));
for (let i = 0; i < N; i++) { const L = M.a[i] ? M : K.a[i] ? K : S; up.r[i] = L.r[i]; up.g[i] = L.g[i]; up.b[i] = L.b[i]; up.a[i] = 1; }
const line = x => x > 24 && x < 150 ? HZ + 12 : HZ + 4;
const streak = Array.from({ length: W }, (_, x) => { let r = 0, g = 0, b = 0, n = 0; for (let y = HZ - 72; y < HZ + 4; y++) { const i = y * W + x; if (!M.a[i]) continue; const m = Math.max(M.r[i], M.g[i], M.b[i]); if (m > 150) { const q = (m / 255) ** 2; r += M.r[i] * q; g += M.g[i] * q; b += M.b[i] * q; n++; } } return [r / 9, g / 9, b / 9]; });
for (let y = HZ + 1; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, e = line(x); if (M.a[i] && y < e + 18) continue; if (y < e) continue;
  const t = clamp((y - HZ) / 130), d = y - e, z = C.Z(y, 0), X = C.X(x, z), swell = fbm(X * .05, z * .12, 12, 3), chop = noise(x * .085 / (.4 + t), y * .9, 7), wob = (noise(x * .05, y * .7, 3) - .5) * (3 + d * .10);
  let c = mix(grade([[0, '#163053'], [.12, '#0b1a34'], [.5, '#081226'], [1, '#050b1a']], t), '#1f3f68', clamp((swell - .5) * 2.2) * (.55 - t * .2));
  const m = up.get(clamp(Math.round(x + wob), 0, W - 1), Math.round(e - 1 - d * 1.15)); if (m && d < 70) c = mix(c, m, .40 * (1 - d / 70));
  const s = streak[clamp(Math.round(x + wob * .8), 0, W - 1)], s2 = streak[clamp(Math.round(x - wob * 1.2), 0, W - 1)], fall = (1 - smooth(8, 116, d)) * (chop > .40 ? 1 : .22) * .62;
  c = [c[0] + (s[0] + s2[0] * .4) * fall, c[1] + (s[1] + s2[1] * .4) * fall, c[2] + (s[2] + s2[2] * .4) * fall]; const mx = Math.max(...c); if (mx > 250) c = times(c, 250 / mx);
  // moon road
  const g = Math.abs(x - MOON[0] + (noise(y * .28, 1, 3) - .5) * 9) / (9 + t * 66), hit = hash(x / (3 + t * 6) | 0, y, 8);
  if (g < 1.5) { const p = clamp(1.15 - g) * (chop > .36 ? 1 : .35); if (hit < p * .66) { M.put(x, y, hit < p * .30 ? '#ffffff' : hit < p * .5 ? '#d3e3f0' : '#9dbdd6', WATER(220)); continue; } c = mix(c, '#2d5480', clamp(1.3 - g) * .5); }
  if (hash(x / (3 + t * 4) | 0, y, 19) < .02 + .02 * t) c = mix(c, '#43709c', .6);
  M.put(x, y, c, WATER(120 + 100 * t | 0), 0);
}

/* ---------- Our side: granite, spruce, wild roses ---------- */
const shore = x => 356 - 74 * smooth(170, 0, x) - 22 * Math.exp(-(((x - 250) / 64) ** 2)) - 58 * smooth(500, 640, x) + (fbm(x * .03, 4, 8, 4) - .5) * 24;
for (let x = 0; x < W; x++) { const t = Math.round(shore(x)); for (let j = 1; j < 4; j++) if (noise(x * .16, 3, 4) > .30 + j * .1) F.put(x, t - j, j === 1 ? '#9dbdd6' : '#2d5480', WATER(100)); }
const GRANITE = { squash: .56, seed: 18, tone: .40, light: [.52, -.85], rough: .22, cols: ['#03060f', '#0c1016', '#151b24', '#222a36', '#343d4b', '#4c5665', '#6b7585', '#9099a6'], moss: { at: .69, cols: ['#0a1a1a', '#0a1a1a', '#10272a', '#193a38', '#275348', '#3f6f52'] }, wet: .2 };
boulders(F, { ...GRANITE, top: shore, size: 25 });
boulders(F, { ...GRANITE, top: x => shore(x) + 17 + 12 * fbm(x * .05, 7, 12, 3), size: 44, seed: 25, wet: 0 });
const spruce = (x, y, h, seed, tone = 0) => { // boughs in tiers, each drooping at the tip and catching the moon on the right
  const r = rng(seed); for (let j = 0; j < h; j++) F.put(x, y - j, j % 3 ? '#0c1016' : '#22161a', SWAY(Math.round(j / h * 20)));
  for (let j = Math.round(h * .08); j < h; j += h > 70 ? 3 : 2) { const t = j / h, ln = h * .215 * (1 - t) ** .82 * r(.72, 1.16) + 1.5; for (const s of [-1, 1]) { const l = ln * r(.8, 1.1); for (let i = 0; i <= l; i++) { const u = i / l, yy = y - j + u * u * ln * .32 - Math.sin(u * 3) * .8; for (let k = 0; k < 2 + (1 - u) * (h > 70 ? 4 : 2.4); k++) { if (k > 1 && hash(x + i * s, yy + k | 0, seed) < .34) continue; const v = .20 + tone + (s > 0 ? .20 : -.04) + u * .22 - k * .10 + (hash(i, j, seed) - .5) * .22 + (k === 0 ? .14 : 0); F.put(x + i * s, yy + k, ramp(['#03060f', '#050b1a', '#0a1a1a', '#10272a', '#193a38', '#275348'], v, x + i, Math.round(yy) + k, .4), SWAY(Math.round(16 + 50 * t))); } } } }
  F.put(x, y - h, '#193a38', SWAY(60)); F.put(x, y - h - 1, '#10272a', SWAY(60)); };
spruce(-4, 318, 176, 1); spruce(56, 306, 104, 2, .03); spruce(20, 312, 214, 3, .02); spruce(88, 318, 66, 4, .05); spruce(118, 330, 44, 6, .06); spruce(632, 312, 96, 5, -.02); spruce(606, 322, 54, 7, .02);
const br = rng(71); for (let k = 0; k < 70; k++) { const x = br() < .7 ? br(-6, 170) : br(560, W), y = shore(clamp(x, 0, W - 1)) + br(-2, 26), s = br(4, 9); for (let i = 0; i < 26; i++) { const a = br(Math.PI), d = br(s); F.put(x + Math.cos(a) * d * 1.3, y - Math.sin(a) * d, ramp(['#0a1a1a', '#10272a', '#193a38', '#275348', '#3f6f52'], .25 + d / s * .5 + br(-.2, .2), x + i, y, .5), SWAY(20)); } if (br() < .35) { F.put(x + br(-4, 4), y - s * .6, '#d9503f'); F.put(x + br(-4, 4), y - s * .4, '#8e2f2c'); } }
print(resolve([S, K, M, F], PALETTE, { seam: .8 }), 'colours');
save(arguments[0] + '/harbour-night', [S, K, M, F]);
