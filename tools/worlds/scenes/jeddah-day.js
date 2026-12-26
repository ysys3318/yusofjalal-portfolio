// Jeddah in the afternoon, from the coral rocks on the north Corniche. The fountain is out on its own island.
const C = camera({ f: 620, cx: 320, hy: 203, y: 7 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .4; F.seam = .4;
const HZ = 204;
const PALETTE = [
  '#1f78c4', '#2f8ed6', '#48a4e2', '#69b9ea', '#8fcdf0', '#b4dff3', '#d3ecf3', '#e8f3ee', '#f6efdc', '#fbe3bd',
  '#0a4a72', '#0c5f88', '#0f769c', '#178fae', '#25a8bb', '#3fc0c6', '#6fd5cd', '#a5e8d8', '#d8f8ec', '#ffffff',
  '#123c33', '#1c5a41', '#2c7a48', '#4c9a50', '#7dbb59', '#b6d873', '#e2ec9c',
  '#4a3b33', '#6d5848', '#927860', '#b8997a', '#d8bd98', '#eedab6', '#fbf1d9',
  '#5b7488', '#7f9bab', '#a7bfc9', '#c9d9dd', '#1d3d5a', '#2d5c80', '#4a84a8', '#7db2cb',
  '#c9a13d', '#f0cf6a', '#c65f45', '#8b3d36', '#e8edf0', '#93c9c4',
];

/* ---------- Sky ---------- */
sky(S, [[0, '#2f8ed6'], [12, '#2f8ed6'], [55, '#4aa6e3'], [110, '#86c8ee'], [155, '#bfe2f0'], [185, '#e6eee2'], [204, '#f8e8c8']], 10, 4);
const SUN = [548, 68];
for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - SUN[0], y - SUN[1]); S.add(x, y, [90, 74, 34], Math.max(0, 1 - d / 170) ** 2.2); if (d < 15.5) S.put(x, y, d < 13.4 ? '#ffffff' : '#fbf1d9'); }
cloudbank(K, { y0: 8, y1: 88, cover: .40, sx: .0075, sy: .055, seed: 58, light: [.4, -1], cols: [[0, '#b4dff3'], [.35, '#d3ecf3'], [.65, '#ffffff'], [1, '#ffffff']], warp: 40, soft: .10, gain: 4 });
// Fair-weather cumulus: flat bases, lit crowns.
const cumulus = (cx, base, rx, ry, seed) => {
  const r = rng(seed), puffs = Array.from({ length: 80 }, () => { const u = r(-1, 1), t = r() ** .8; return [cx + u * rx, base - t * ry * (1 - u * u) ** .8 * (.55 + .7 * noise(u * 2.4 + 9, 1, seed)), r(.15, .32) * ry]; }).sort((a, b) => a[1] - b[1]);
  for (const [bx, by, b] of puffs) for (let j = Math.floor(by - b); j < Math.min(base, by + b + 1); j++) for (let i = Math.floor(bx - b * 1.35); i <= bx + b * 1.35; i++) {
    const dx = (i - bx) / (b * 1.35), dy = (j - by) / b, d = dx * dx + dy * dy; if (d > 1 - hash(i >> 1, j, seed) * .22) continue;
    const v = .55 + (dx * .55 - dy * .8) * .42 + ((base - j) / ry - .45) * .42;
    K.put(i, j, ramp(['#8fcdf0', '#b4dff3', '#d3ecf3', '#e8f3ee', '#ffffff', '#ffffff'], v, i, j, .5), null, 1);
  }
};
cumulus(96, 168, 92, 62, 3); cumulus(212, 176, 54, 26, 14); cumulus(566, 178, 82, 46, 9); cumulus(420, 164, 44, 18, 21);

/* ---------- Far shore: the city south along the coast, dissolving into dust ---------- */
const far = rng(4);
for (let x = 236; x < W; x++) { const h = 3 + fbm(x * .05, 1, 5, 3) * 5; for (let y = Math.round(HZ - h); y < HZ; y++) M.put(x, y, y > HZ - 2 ? '#a7bfc9' : '#c9d9dd'); }
for (let x = 396; x < W; x += 4 + far(4) | 0) { const w = far(3, 8) | 0, h = (far(5, 13) + (far() < .3 ? far(8, 24) : 0)) * smooth(380, 450, x) | 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) M.put(x + i, HZ - 2 - j, i > w * .62 ? '#a7bfc9' : j === h - 1 ? '#f6efdc' : j % 2 && i % 2 ? '#a7bfc9' : '#c9d9dd'); }
// Port cranes in the haze.
for (const x of [604, 616, 628]) { M.line(x, HZ - 3, x, HZ - 18, '#7f9bab'); M.line(x + 4, HZ - 3, x + 4, HZ - 14, '#7f9bab'); M.line(x - 6, HZ - 15, x + 8, HZ - 15, '#7f9bab'); M.line(x, HZ - 18, x - 6, HZ - 15, '#a7bfc9'); }

/* ---------- The Corniche ---------- */
const GLASS = ['#1d3d5a', '#2d5c80', '#4a84a8', '#7db2cb', '#b4dff3', '#e8f3ee'];
const tower = (x, w, top, style, seed, base = HZ + 3) => {
  const side = Math.max(2, Math.round(w * .3));
  for (let y = top; y < base; y++) for (let i = 0; i < w; i++) {
    const s = i >= w - side, j = y - top, k = hash(i, j >> 1, seed); let c;
    if (j === 0) c = s ? '#d8bd98' : '#ffffff';
    else if (style === 'glass') c = ramp(GLASS, (s ? .12 : .42) + (1 - j / (base - top)) * .28 + (k - .5) * .22 + (j % 3 === 0 ? -.12 : 0), x + i, y, .5);
    else if (style === 'band') c = j % 4 < 2 ? (s ? '#7f9bab' : '#ffffff') : (s ? '#1d3d5a' : k < .2 ? '#7db2cb' : '#2d5c80');
    else { const b = style === 'sand' ? ['#b8997a', '#eedab6'] : style === 'white' ? ['#a7bfc9', '#ffffff'] : ['#927860', '#d8bd98']; c = j % 3 !== 0 && (i + 1) % 3 !== 0 && i > 0 && i < w - 1 && i !== w - side ? (s ? '#4a84a8' : k < .25 ? '#b4dff3' : '#5b7488') : s ? b[0] : b[1]; if (j % 3 === 0 && !s && hash(i, j, seed) < .3) c = '#fbf1d9'; }
    M.put(x + i, y, c);
  }
  if (hash(seed, 3) < .6) { M.rect(x + 2, top - 3, Math.max(2, w >> 2), 3, '#c9d9dd'); M.put(x + 2, top - 4, '#5b7488'); }
};
// Back row in haze, then the front.
const bk = rng(12); for (let x = 0; x < 236;) { const w = bk(7, 15) | 0, h = bk(10, 24) * smooth(250, 120, x) + 8; tower(x, w, Math.round(HZ - h), ['white', 'sand', 'glass'][bk(3) | 0], x + 3); x += w + bk(0, 6) | 0; }
for (let y = 130; y < HZ; y++) for (let x = 0; x < 250; x++) if (M.get(x, y)) M.tint(x, y, '#d3ecf3', .52);
[[2, 15, 172, 'sand', 41], [20, 13, 178, 'band', 42], [36, 18, 184, 'white', 43], [57, 12, 170, 'glass', 45], [71, 16, 182, 'white', 46], [89, 12, 174, 'sand', 47], [103, 18, 186, 'band', 48], [123, 11, 171, 'glass', 49], [136, 15, 183, 'sand', 50], [153, 13, 177, 'white', 51], [168, 18, 187, 'band', 52], [230, 14, 190, 'sand', 53]].forEach(a => tower(...a));
// The headquarters tower: a leaning blue blade with a helipad on its shoulder. Its glass stays pale enough for dark titles to read over it.
{ const x0 = 194, top = 112, bot = HZ + 3, h = bot - top; for (let y = top; y < bot; y++) { const t = (y - top) / h, r = x0 + 13 + Math.round(15 * t ** 1.25), l = x0 + (t < .02 ? 1 : 0), fold = x0 + 8 + Math.round(4 * t); for (let x = l; x <= r; x++) { const s = x > fold; let c = ramp(GLASS, (s ? .44 : .78) + (1 - t) * .16 + (hash(x >> 1, y >> 2, 6) - .5) * .16 - (y % 4 === 0 ? .10 : 0), x, y, .5); if (x === l) c = '#e8f3ee'; if (x === fold) c = '#7db2cb'; if (x === r) c = '#c9d9dd'; M.put(x, y, c); } } for (let i = 0; i < 7; i++) M.line(x0 + i, top - 4 + (i >> 1), x0 + i, top, i < 5 ? '#7db2cb' : '#4a84a8'); M.rect(x0 + 11, top + 4, 3, 6, '#7f9bab'); M.rect(x0 + 7, top + 2, 14, 2, '#e8edf0'); M.rect(x0 + 9, top + 4, 10, 1, '#7f9bab'); }

/* ---------- Trees and the sea wall ---------- */
const FROND = ['#123c33', '#1c5a41', '#2c7a48', '#4c9a50', '#7dbb59', '#b6d873'];
const datePalm = (L, x, y, h, size, seed, z, sway = 70) => { // leaning trunk, full round crown, dead skirt below
  const r = rng(seed), lean = r(-.14, .14) * h;
  for (let i = 0; i <= h; i++) { const t = i / h, px = Math.round(x + lean * t * t), w = size > 16 ? 3 : size > 8 ? 2 : 1; for (let k = 0; k < w; k++) L.put(px + k, y - i, k === 0 && w > 1 ? '#6d5848' : (i % 3 === 0 ? '#927860' : k === w - 1 ? '#d8bd98' : '#b8997a'), SWAY(Math.round(sway * .3 * t * t))); }
  const tx = Math.round(x + lean) + (size > 8 ? 1 : 0), ty = y - h, n = size > 14 ? 21 : size > 8 ? 15 : 11, order = Array.from({ length: n }, (_, k) => k).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
  for (const k of order) {
    const a = Math.PI * (-.24 + 1.48 * k / (n - 1)) + r(-.07, .07), up = Math.sin(a), ca = Math.cos(a), len = size * r(.86, 1.08) * (up > .8 ? .82 : 1), N = Math.ceil(len * 1.6);
    for (let i = 0; i <= N; i++) {
      const t = i / N, fx = tx + ca * len * (t - .08 * t * t), fy = ty - up * len * .82 * t + len * (.42 + .3 * (1 - Math.max(0, up))) * Math.abs(ca) * t * t, leaf = Math.sin(Math.PI * Math.min(1, .12 + t * .88)) * size * .2;
      for (let j = -Math.round(leaf * .35 * Math.max(0, up)); j <= leaf; j++) {
        if (j && size > 8 && (i + (j << 1)) % 3 === 0) continue;
        const v = .78 - j / (leaf + 1) * .45 + up * .22 + ca * .12 - (t < .2 ? .25 : 0);
        L.put(fx + (ca > 0 ? .4 : -.4) * j, fy + j, ramp(FROND, v, Math.round(fx), Math.round(fy) + j, .4), SWAY(Math.round(sway * (.3 + .7 * t))));
      }
    }
  }
};
const shore = x => HZ + 6 + 9 * smooth(250, 30, x); // the promenade comes towards us on the left
for (let x = 0; x < 262; x++) { // garden band and a low hedge line
  const s = shore(x); for (let y = HZ - 1; y < s; y++) M.put(x, y, ramp(FROND, .35 + fbm(x * .22, y * .4, 6, 2) * .7 - (y > s - 3 ? .25 : 0), x, y, .5)); }
const tr = rng(8); for (let k = 0; k < 40; k++) { const x = tr(258), r = tr(3, 6.5), y = shore(x) - tr(3, 8); for (let j = -r; j <= r * .6; j++) for (let i = -r * 1.3; i <= r * 1.3; i++) if ((i / 1.3) ** 2 + j * j < r * r * (1 - hash(Math.round(x + i), Math.round(y + j), 3) * .3)) M.put(x + i, y + j, ramp(FROND, .5 - j / r * .34 + i / r * .12 + (hash(Math.round(x + i) >> 1, Math.round(y + j), 4) - .5) * .3, Math.round(x + i), Math.round(y + j), .5), SWAY(18)); }
const pr = rng(23); for (let x = 250; x > 4; x -= pr(9, 16)) datePalm(M, Math.round(x), Math.round(shore(x)) - 1, Math.round(11 + 12 * smooth(250, 10, x) + pr(-2, 4)), 5 + 5.5 * smooth(240, 10, x), x | 0, 0, 42);
for (let x = 0; x < 262; x++) { // pale stone promenade, railing, rock armour in the water
  const s = Math.round(shore(x)), d = Math.round(3 + 5 * smooth(250, 20, x)); M.put(x, s - 4, x % 3 ? '#c9d9dd' : '#e8edf0'); if (x % 5 === 0) { M.put(x, s - 3, '#c9d9dd'); M.put(x, s - 2, '#c9d9dd'); M.put(x, s - 1, '#c9d9dd'); }
  M.put(x, s, '#ffffff'); M.put(x, s + 1, '#eedab6'); for (let j = 2; j < d; j++) M.put(x, s + j, ramp(['#6d5848', '#927860', '#b8997a', '#d8bd98'], .9 - j / d * .7 + (noise(x * .5, j * .8, 6) - .5) * .8, x, s + j, .4)); }
const lampPost = (x, y, h) => { for (let j = 0; j < h; j++) M.put(x, y - j, '#5b7488'); M.put(x - 1, y - h, '#5b7488'); M.put(x + 1, y - h, '#5b7488'); M.put(x - 2, y - h, '#ffffff'); M.put(x + 2, y - h, '#ffffff'); };
for (const x of [18, 58, 96, 132, 166, 198, 228]) lampPost(x, Math.round(shore(x)), Math.round(15 + 9 * smooth(240, 10, x)));
// White mosque standing in the water on short piles, with a walkway back to the shore.
{ const x = 262, y = HZ + 8, w = '#ffffff', a = '#e8edf0', b = '#c9d9dd', c = '#a7bfc9', g = '#5b7488';
  for (let i = -36; i <= 26; i++) { M.put(x + i, y, a); M.put(x + i, y + 1, c); if ((i + 40) % 4 === 0) for (let j = 2; j < 5; j++) M.put(x + i, y + j, g); }
  for (let i = -36; i < -15; i++) { const k = (i + 36) % 5; M.put(x + i, y - 7, w); M.put(x + i, y - 6, b); if (k === 0) M.rect(x + i, y - 5, 1, 5, w); else if (k === 1 || k === 4) M.put(x + i, y - 5, b); }
  for (let j = 0; j < 14; j++) for (let i = -15; i <= 23; i++) { const s = i > 10; M.put(x + i, y - 1 - j, j === 13 ? w : j === 12 ? c : s ? b : i > -8 ? w : a); }
  for (const i of [-12, -5, 0, 5, 13, 18]) { for (let j = 2; j < 9; j++) M.rect(x + i, y - 1 - j, 2, 1, j === 8 ? '#7db2cb' : '#2d5c80'); M.put(x + i, y - 10, c); M.put(x + i + 1, y - 10, c); }
  for (let j = 0; j < 10; j++) { const k = Math.round(Math.sqrt(100 - (10 - j - .5) ** 2) * 1.15); for (let i = -k; i <= k; i++) M.put(x + 3 + i, y - 25 + j, ramp(['#4a84a8', '#6fd5cd', '#93c9c4', '#d8f8ec', '#ffffff'], .78 - (i + k) / (2 * k + 1) * .7 + (1 - j / 10) * .18, x + i, y - 25 + j, .4)); }
  M.rect(x + 3, y - 29, 1, 4, '#f0cf6a'); for (const i of [-13, 21]) { M.rect(x + i - 1, y - 17, 3, 2, w); M.put(x + i, y - 18, w); }
  for (let j = 0; j < 46; j++) { const k = j < 20 ? 2 : j < 34 ? 1 : j < 41 ? 1 : 0; for (let i = -k; i <= k; i++) M.put(x - 21 + i, y - j, i < 0 ? w : i === 0 && k ? a : k ? c : w); } for (const j of [20, 34]) { M.rect(x - 25, y - j, 9, 1, w); M.rect(x - 24, y - j + 1, 7, 1, c); } M.rect(x - 22, y - 40, 3, 1, c); M.put(x - 21, y - 46, '#f0cf6a'); M.put(x - 21, y - 47, '#f0cf6a'); }

/* ---------- King Fahd's Fountain ---------- */
const FX = 330, FY = HZ + 2, TOP = 30;
for (let x = FX - 52; x < FX + 62; x++) { const e = 1 - Math.abs((x - FX - 5) / 57) ** 2.4; if (e <= 0) continue; const h = Math.round(e * (3 + 5 * fbm(x * .16, 2, 6, 3))); for (let y = FY - h; y <= FY; y++) M.put(x, y, y > FY - 1 ? '#b8997a' : ramp(FROND, .3 + (FY - y) / h * .5 + (hash(x, y, 5) - .5) * .3, x, y, .5)); M.put(x, FY + 1, '#d8bd98'); M.put(x, FY + 2, x % 4 ? '#927860' : '#6d5848'); }
const jet = (x, y) => { // how much water hangs at a point: a hard edge into the wind, a curtain falling away from it
  const t = (FY - 8 - y) / (FY - 8 - TOP); if (t < -.02 || t > 1.05) return 0;
  const d = FX - x, wob = (noise(y * .11, 3, 8) - .5) * 2.2, core = .9 + 3.6 * smooth(.25, .9, t); let v = 0;
  if (d > -core * .55 + wob * t && d < core + 1 && t < .995) v = 1.05 - Math.abs(d - core * .3) / (core + 2) * .22;
  const crown = smooth(.90, 1.0, t) * (1 - smooth(1.0, 1.05, t + (noise(x * .3, 1, 4) - .5) * .06)); if (d > -4 && d < 30) v = Math.max(v, crown * (1 - Math.abs(d - 10) / 22) * 1.05);
  const reach = 88 * Math.max(0, 1 - t) ** .34 + 12 * smooth(1.02, .8, t);
  if (d > 0) { const q = d / reach; if (q < 1) { const vein = noise(x * .24 + (1 - t) * 5, y * .035 + d * .012, 6), wisp = fbm(x * .07 + y * .02, y * .045, 15, 3); v = Math.max(v, (1 - q) ** .75 * (.25 + .95 * vein) * (.5 + .8 * wisp) * (.42 + .75 * t) * (t < .16 ? .45 + t * 3.4 : 1) * 1.15); } }
  return clamp(v);
};
for (let y = TOP - 8; y < FY - 1; y++) for (let x = FX - 104; x < FX + 9; x++) { const v = jet(x, y); if (v <= .07) continue; const k = Math.round((v + (bayer(x, y) - .5) * .30) * 5) / 5; if (k <= .1) continue; const under = M.get(x, y) || (K.a[y * W + x] ? K.get(x, y) : S.get(x, y)); M.put(x, y, mix(under, k > .7 ? '#ffffff' : '#f2fafa', clamp(.16 + k * .82)), SPRAY, 1); }
{ const x = FX, y = FY; [[-2, 5], [-3, 7], [-3, 7], [-1, 3], [-1, 3], [-2, 5], [-3, 7]].forEach(([a, w], j) => { M.rect(x + a, y - 8 + j, w, 1, '#c9a13d'); M.rect(x + a, y - 8 + j, Math.max(1, w >> 1), 1, '#f0cf6a'); }); M.rect(x - 5, y - 1, 11, 2, '#fbf1d9'); }

/* ---------- The Red Sea: pale over the reef, deep blue beyond it ---------- */
const deep = [[0, '#2f7fae'], [.05, '#0c5f88'], [.22, '#0f769c'], [.42, '#178fae'], [.62, '#25a8bb'], [.82, '#3fc0c6'], [1, '#6fd5cd']];
const sea = (x, y) => y >= HZ + 1 && !(x < 262 && y < shore(x) + Math.round(3 + 5 * smooth(250, 20, x)));
const above = new Layer(); for (let i = 0; i < N; i++) { const L = M.a[i] ? M : K.a[i] ? K : S; above.r[i] = L.r[i]; above.g[i] = L.g[i]; above.b[i] = L.b[i]; above.a[i] = 1; }
for (let y = HZ + 1; y < H; y++) for (let x = 0; x < W; x++) {
  if (!sea(x, y) || (M.a[y * W + x] && y < HZ + 14)) continue;
  const z = C.Z(y, 0), X = C.X(x, z), t = clamp((y - HZ) / 118), reef = fbm(X * .012, z * .020, 19, 4), swell = fbm(X * .05, z * .16 + X * .012, 12, 3), chop = noise(x * .10 / (.35 + t), y * .95, 7);
  let c = grade(deep, clamp(t * .86 + (reef - .5) * 1.05 * smooth(.05, .5, t)));
  c = mix(c, '#0a4a72', clamp((.47 - swell) * 2.4) * .55); c = mix(c, '#a5e8d8', clamp((swell - .56) * 3.2) * (.25 + .4 * t));
  if (chop > .74) c = mix(c, '#d3ecf3', .42 * (1 - t * .4)); else if (chop < .2) c = mix(c, '#0a4a72', .25);
  // What stands on the shore, stretched and broken by the ripples
  const edge = x < 262 ? shore(x) + 3 + 5 * smooth(250, 20, x) : HZ + 1, d = y - edge;
  if (d < 78) { const wob = Math.round((noise(x * .08, y * .8, 3) - .5) * (2 + d * .16)), p = above.get(clamp(x + wob, 0, W - 1), Math.round(edge - 1 - d * 1.25)); if (p && chop > .22) c = mix(c, p, .60 * (1 - d / 78) * (x < 300 || Math.abs(x - FX) < 40 ? 1 : .5)); }
  // Sun on the water
  const g = Math.abs(x - SUN[0] + (noise(y * .3, 1, 3) - .5) * 10) / (14 + t * 130); let fx = 150 + 80 * t;
  if (g < 1 && hash(x / (2 + t * 5) | 0, y, 8) < (1 - g) * .52 * (chop > .4 ? 1 : .4)) { c = hash(x >> 2, y, 5) < .7 ? '#ffffff' : '#fbf1d9'; M.put(x, y, c, WATER(230)); continue; }
  if (hash(x / (2 + t * 4) | 0, y, 9) < .012 + .02 * t) { M.put(x, y, '#d8f8ec', WATER(210)); continue; }
  M.put(x, y, c, WATER(fx | 0), 0);
}
for (let x = 0; x < 262; x++) { const y = Math.round(shore(x) + 3 + 5 * smooth(250, 20, x)); if (noise(x * .3, 2, 3) > .32) M.put(x, y, '#ffffff', WATER(120)); if (noise(x * .2, 5, 3) > .55) M.put(x, y + 1, '#a5e8d8', WATER(120)); }
for (let x = FX - 54; x < FX + 64; x++) if (noise(x * .3, 9, 3) > .35) M.put(x, FY + 3, '#d8f8ec', WATER(120));

/* ---------- Boats ---------- */
const sail = (x, y, s, c2 = '#eedab6') => { for (let j = 0; j < s; j++) { const k = Math.round(j * .52); for (let i = 0; i <= k; i++) M.put(x + 1 + i, y - s + j, i < k * .55 ? '#ffffff' : '#c9d9dd'); for (let i = 0; i <= j * .34; i++) M.put(x - 1 - i, y - s + j + 1, c2); M.put(x, y - s + j, '#6d5848'); } const w = Math.round(s * .6); for (let i = -w; i <= w; i++) { M.put(x + i, y, '#ffffff'); if (Math.abs(i) < w) M.put(x + i, y + 1, '#8b3d36'); if (Math.abs(i) < w - 1) M.put(x + i, y + 2, '#0c5f88', WATER(120)); } for (let j = 3; j < s * .8; j++) if (j % 2) M.rect(x - 1 + (j % 4 ? 0 : 1), y + j, 3, 1, '#d3ecf3', WATER(200)); };
sail(446, 224, 22); sail(398, 214, 11, '#ffffff'); sail(546, 212, 9);
{ const x = 470, y = 246; M.rect(x - 11, y, 23, 2, '#ffffff'); M.rect(x - 9, y + 2, 20, 1, '#2d5c80'); M.rect(x - 3, y - 4, 9, 4, '#e8edf0'); M.rect(x - 1, y - 3, 5, 2, '#1d3d5a'); M.rect(x - 4, y - 5, 11, 1, '#ffffff'); for (let i = 12; i < 40; i++) if (hash(i, 1, 4) < .75) M.put(x + i, y + 1 + (i * .12 | 0), '#ffffff', WATER(200)); }
const gull = (x, y, s) => { for (let i = 1; i <= s; i++) { K.put(x - i, y - (i < s ? i >> 1 : (s >> 1) - 1), '#ffffff'); K.put(x + i, y - (i < s ? i >> 1 : (s >> 1) - 1), '#e8f3ee'); } K.put(x, y, '#c9d9dd'); };

/* ---------- Close by: fossil coral, a tide pool, palms ---------- */
const crest = x => 306 + 22 * smooth(60, 250, x) - 40 * smooth(400, 640, x) + (fbm(x * .035, 2, 71, 4) - .5) * 26 + (noise(x * .09, 8, 7) - .5) * 9;
for (let x = 0; x < W; x++) { const t = Math.round(crest(x)); if (noise(x * .2, 3, 4) > .36) for (let j = 1; j < 2 + 3 * noise(x * .2, 3, 4); j++) F.put(x, t - j, j > 2 ? '#a5e8d8' : '#ffffff', WATER(90)); }
const COAST = { seed: 73, tone: .60, light: [.5, -.86], cols: ['#4a3b33', '#4a3b33', '#6d5848', '#927860', '#b8997a', '#d8bd98', '#eedab6', '#fbf1d9'], wet: .22 };
boulders(F, { ...COAST, top: crest, size: 17 });
boulders(F, { ...COAST, top: x => crest(x) + 20 + 9 * fbm(x * .06, 7, 12, 3), size: 30, seed: 79, wet: 0 });
const pool = (cx, cy, rx, ry) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (noise(x * .13, y * .3, 9) - .5) * .5; if (q < 1) F.put(x, y, q > .82 ? '#6d5848' : ramp(['#25a8bb', '#6fd5cd', '#b4dff3', '#ffffff'], .35 + (noise(x * .1, y * .8, 2) - .4) * 1.1, x, y, .5), q > .82 ? null : WATER(70)); } };
pool(214, 343, 40, 6); pool(420, 338, 26, 4);
datePalm(F, 612, 322, 150, 50, 5, 0, 150); datePalm(F, 566, 326, 98, 36, 6, 0, 150);
for (const [cx, cy, r, s] of [[628, 316, 13, 1], [584, 326, 10, 2], [545, 328, 7, 3]]) for (let k = 0; k < 46; k++) { const a = -Math.PI * hash(k, s, 1), l = r * (.5 + .6 * hash(k, s, 2)); for (let i = 0; i < l; i++) F.put(cx + Math.cos(a) * i * 1.2, cy + Math.sin(a) * i + i * i / l * .22, ramp(FROND, .25 + i / l * .6 + (hash(k, s, 3) - .5) * .4, cx + i, cy, .5), SWAY(Math.round(40 * i / l))); }

print(resolve([S, K, M, F], PALETTE, { seam: .85 }), 'colours');
save(arguments[0] + '/jeddah-day', [S, K, M, F]);
