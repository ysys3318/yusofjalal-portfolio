// Makkah at night, looking south across the Haram. East is on the left.
// 1 pixel is about 2.3 m at the Clock Tower. Heights and widths there were measured from photographs.
const C = camera({ f: 600, cx: 329, hy: 222, y: 90 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .34; F.seam = .4;
const TX = 329, BASE = 261, TZ = 1400;

const PALETTE = [
  '#040a15', '#071120', '#0a192c', '#0d2338', '#112f46', '#173d54', '#214e62', '#316471', '#4a7f83', '#6f9f99', '#a3c4b8',
  '#130f12', '#1f1716', '#2f211b', '#443022', '#5e432b', '#7d5a36', '#a17544', '#c69654', '#e6b96c', '#f8d793', '#fff0c8',
  '#18202a', '#26313a', '#39464c', '#525e60', '#747b76', '#9c9c90', '#c5c0ae', '#e9e5d8', '#ffffff',
  '#4e2513', '#83401a', '#c0641f', '#f08c33', '#ffb861',
  '#052a1e', '#0a4c31', '#118048', '#25b862', '#7ff0a4', '#dcffe6', '#8a5a4a', '#5d3b38', '#1a1830',
];

/* ---------- Sky: the Haram's own light above it, sodium light everywhere else ---------- */
sky(S, [[0, '#040a15'], [10, '#050c18'], [60, '#081a2d'], [120, '#0e2b40'], [165, '#1a4254'], [200, '#315a63'], [222, '#5d6a5f'], [240, '#7d6a4c']], 16, 3);
for (let y = 0; y < 262; y++) for (let x = 0; x < W; x++) {
  const d = Math.hypot((x - TX) / 250, (y - 250) / 150), i = y * W + x, a = Math.max(0, 1 - d) ** 1.7, e = smooth(120, 330, Math.abs(x - TX)) * smooth(130, 236, y);
  S.r[i] += 60 * a; S.g[i] += 98 * a; S.b[i] += 92 * a;
  S.r[i] += 74 * e; S.g[i] += 34 * e; S.b[i] -= 8 * e;
}
stars(S, 95, 150, 12, ['#ffffff', '#cfe6ff', '#ffeccc']);
cloudbank(K, { y0: 18, y1: 132, cover: .425, sx: .0075, sy: .062, seed: 41, light: [.3, 1], cols: [[0, '#0c2236'], [.4, '#173a4e'], [.7, '#2c5863'], [1, '#5f7f78']], warp: 34, soft: .06 });
cloudbank(K, { y0: 138, y1: 204, cover: .44, sx: .010, sy: .10, seed: 77, light: [0, 1], cols: [[0, '#2a5260'], [.5, '#527169'], [1, '#a08c62']], warp: 26, soft: .07 });

/* ---------- Ground ---------- */
const PEAKS = [ // x, z, half width, half depth, height, seed
  [-3700, 6700, 1500, 1100, 560, 1], [-1900, 7200, 1300, 900, 470, 2], [200, 7600, 1500, 900, 390, 3], [2300, 6900, 1300, 1000, 500, 4], [4300, 6600, 1500, 1100, 600, 5],
  [-1230, 2750, 640, 480, 372, 6], [-700, 2600, 420, 420, 232, 7], [-1900, 2900, 700, 600, 320, 8], [1330, 3050, 700, 520, 322, 9], [800, 2700, 430, 420, 205, 10], [2100, 3000, 700, 600, 380, 11],
  [-560, 1420, 210, 230, 152, 12], [640, 1500, 260, 210, 92, 13],
];
const ground = (x, z) => {
  let h = 0;
  for (const [cx, cz, rx, rz, top, s] of PEAKS) {
    const a = (x - cx) / rx, b = (z - cz) / rz, q = a * a + b * b;
    if (q > 5) continue;
    const e = Math.exp(-q * 1.25), n = ridged(x / rx * 1.5 + s * 9, z / rz * 1.5, s, 5);
    h = Math.max(h, top * e * (.55 + .75 * n));
  }
  h += (fbm(x * .02, z * .02, 31, 3) - .5) * Math.min(30, h * .22);
  // The near slope falls away from the viewer towards the Haram.
  const fall = 1 - smooth(120, 900, z), side = Math.min(1, Math.abs(x) / (z * .5));
  return h + fall * (30 + 26 * side * side) + 4 * fbm(x * .006, z * .006, 8, 2) * smooth(1500, 2400, z);
};
const rock = (x, z, y, n, px, py) => {
  const f = ridged(x * .009, z * .013, 51, 4), g = noise(px * .42, py * .7, 9);
  return mix('#54443a', '#b3967a', Math.round(clamp(f * 1.5 - .25 + (g - .5) * .5) * 4) / 4);
};
land(M, C, ground, rock, { near: 420 });

/* ---------- Streets and lamps ---------- */
const lamps = [], lampAt = (x, z, c, r, p, up = 8, size = 0) => { const y = ground(x, z) + up; lamps.push({ x, y, z, c, r, p }); dots.push([x, y, z, c, size]); }, dots = [];
const road = (pts, gap, c, r = 60, p = 2.6) => {
  const D = rng(pts.length * 31 + pts[0][0]);
  for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c1, d] = pts[i + 1], n = Math.ceil(Math.hypot(c1 - a, d - b) / gap); for (let k = 0; k < n; k++) lampAt(lerp(a, c1, k / n) + D(-4, 4), lerp(b, d, k / n) + D(-4, 4), D() < .16 ? '#fff0d0' : c, r, p, 9, 1); }
};
const AMBER = '#ffa24a';
road([[-1500, 1900], [-900, 1750], [-420, 1800], [150, 1950], [700, 1850], [1500, 2000]], 30, AMBER);
road([[-260, 1800], [-420, 2300], [-300, 3000], [-600, 3900], [-300, 5200]], 45, AMBER, 90);
road([[420, 1900], [380, 2500], [620, 3300], [420, 4300], [900, 5600]], 45, AMBER, 90);
road([[-760, 1150], [-560, 1080], [-400, 1000], [-330, 900], [-380, 720], [-300, 560]], 24, AMBER, 48);
road([[860, 1200], [640, 1120], [470, 1010], [400, 880], [430, 700], [330, 540]], 24, AMBER, 48);
road([[-1700, 3900], [-900, 4300], [200, 4700], [1500, 4400], [2700, 4700]], 70, AMBER, 130);
const scatter = rng(5);
for (let k = 0; k < 900; k++) {
  const z = 560 + scatter() ** 1.6 * 5200, x = scatter(-.62, .6) * z, h = ground(x, z);
  if (h > 95 + z * .016 || (Math.abs(x) < 420 && z > 880 && z < 1560)) continue;
  lampAt(x, z, scatter() < .72 ? AMBER : scatter() < .5 ? '#ffe2b0' : '#cfe4ff', 34 + z * .012, 1.9, 6, scatter() < .4 ? 1 : 0);
}
// The Haram lights everything that faces it.
for (const [x, z, p] of [[-260, 1010, .75], [0, 1010, .9], [260, 1010, .75], [0, 1180, .8]]) lamps.push({ x, y: 75, z, c: '#dcefff', r: 620, p });

/* ---------- Houses ---------- */
const PLASTER = ['#d8c6a6', '#c9b391', '#e2d6bd', '#bfae97', '#d3b99a', '#b9a58a', '#cdbfae', '#e8ddc8', '#c4a07c'];
const GLOW = ['#ffd68a', '#ffb861', '#f8d793', '#fff0c8', '#ffe2b0', '#dfeeff', '#ffffff'];
const windows = (seed, base, z, chance) => {
  const m = C.f / z, gy = Math.max(2, Math.round(3.3 * m)), gx = Math.max(2, Math.round(3.4 * m)), big = m > 1.15;
  const ww = big ? Math.max(2, Math.round(1.4 * m)) : 1, wh = big ? Math.max(2, Math.round(1.7 * m)) : 1, off = 1 + (seed % 2);
  return face => {
    if (face === 'roof') return () => times(base, .82);
    const shade = face === 'left' ? .8 : face === 'right' ? .72 : 1, id = face.length * 7 + seed;
    return (ix, iy, q) => {
      if (iy === 0) return times(base, shade * 1.18);
      if (big && iy === 1) return times(base, shade * .7);
      const a = ix - off, b = iy - (big ? 3 : 1), cx = Math.floor(a / gx), cy = Math.floor(b / gy), u = a - cx * gx, v = b - cy * gy;
      if (a >= 0 && b >= 0 && u < ww && v < wh && q.width - ix > 1 && q.height - iy > 1) {
        const k = hash(cx + id, cy, seed);
        if (k < chance) { const c = hex(GLOW[hash(cx, cy + id, seed + 3) * GLOW.length | 0]); return { c: big && v === 0 ? times(c, .82) : c, crisp: 1, glow: 1, fx: hash(cx, cy, seed + 8) > .9 ? LIGHT(70) : null }; }
        return big ? { c: v === 0 ? '#0d2338' : '#112f46', crisp: 1, glow: 1 } : times(base, shade * .5);
      }
      if (big && v === wh && u <= ww && u >= 0 && a >= 0) return times(base, shade * 1.12);
      return times(base, shade * (big ? .94 + hash(ix >> 1, iy >> 1, seed) * .1 : 1));
    };
  };
};
const clear = (x, z) => Math.abs(x - 10) < 350 + (z - 900) * .1 && z > 850 && z < 1600;
const build = rng(9), homes = [];
for (let k = 0; k < 13000; k++) {
  const z = 440 + build() ** 1.35 * 4300, x = build(-.64, .62) * z, h = ground(x, z);
  if (clear(x, z)) continue;
  const slope = Math.hypot(ground(x + 14, z) - h, ground(x, z + 14) - h) / 14;
  // People build up to where the rock gets too steep. The crests stay bare.
  const limit = 92 + 60 * fbm(x * .003, z * .003, 88, 2) + (z > 2000 ? 40 : 0);
  if (slope > .72 || h > limit * (1 - slope * .3)) continue;
  homes.push([x, z, h, build(11, 19), build(10, 16), z > 1500 && h < 26 && build() < .16 ? build(28, 62) : build(8, 21), build(-.5, .5), k]);
}
homes.sort((a, b) => b[1] - a[1]);
for (const [x, z, h, w, d, up, yaw, k] of homes) block(M, C, x, z, w, d, h - 6, h + up, yaw, windows(k, PLASTER[k % PLASTER.length], z, up > 26 ? .34 : .27));

/* ---------- Jabal Omar: rows of sandstone hotel slabs climbing the western hill ---------- */
const omar = (sx, z, w, up, seed) => {
  const x = (sx - C.cx) * z / C.f, h = ground(x, z) * .4;
  block(M, C, x, z, w, 26, h - 10, h + up, .16, face => face === 'roof' ? () => '#8f7a60' : (ix, iy, q) => {
    const k = face === 'left' ? .62 : 1, edge = ix === 0 || ix === q.width - 1, mid = Math.abs(ix - (q.width - 1) / 2) < 1.2;
    if (iy < 3) return { c: iy === 0 ? '#e6b96c' : '#c69654', crisp: 1, glow: 1 };
    if (mid && iy < q.height - 6) return hash(seed, iy >> 1, 4) < .3 ? { c: '#f8d793', crisp: 1, glow: 1 } : times('#4b4a44', k);
    if (edge) return times('#d9bd93', k);
    if (iy % 3 === 0 && ix % 2 === 0) return hash(ix, iy, seed) < .42 ? { c: GLOW[hash(ix, iy, seed + 1) * 5 | 0], crisp: 1, glow: 1 } : times('#8a7355', k);
    return times('#cbaa80', k * (1 - iy / q.height * .15));
  });
  for (let i = -30; i <= 30; i += 20) lamps.push({ x: x + i, y: h + 8, z: z - 30, c: '#ffd9a0', r: 95, p: 1.0 });
};
[[603, 1560, 44, 128, 1], [574, 1540, 40, 142, 2], [622, 1420, 46, 118, 3], [548, 1500, 40, 128, 4], [590, 1390, 42, 104, 5], [522, 1470, 38, 112, 6], [560, 1340, 44, 90, 7]].forEach(a => omar(...a));
// Al Safwah and the older hotels on the east side.
const hotel = (sx, z, w, up, base, seed, chance = .4) => { const x = (sx - C.cx) * z / C.f; block(M, C, x, z, w, 40, 0, up, -.12, windows(seed, base, z, chance)); };
[[176, 1480, 66, 126, '#8d8a80', 3], [203, 1440, 54, 118, '#a59a86', 8], [149, 1420, 58, 96, '#b09f84', 12], [224, 1380, 44, 86, '#9a8d78', 15], [122, 1330, 60, 74, '#c0ab88', 19]].forEach(a => hotel(...a));
[[466, 1500, 64, 104, '#c08a58', 22, .55], [440, 1430, 50, 88, '#cf9a62', 25, .6], [487, 1420, 62, 78, '#b88350', 29, .55]].forEach(a => { hotel(...a); const x = (a[0] - C.cx) * a[1] / C.f; for (const i of [-24, 0, 24]) lamps.push({ x: x + i, y: 14, z: a[1] - 44, c: '#ffb768', r: 90, p: 1.0 }); });

relight(M, C, { lamps, ambient: (nx, ny, nz) => { const up = clamp(ny * .5 + .5), side = nx > 0 ? .02 : 0; return [.10 + .05 * up + side, .125 + .085 * up, .16 + .13 * up]; } });

/* ---------- Abraj Al Bait ---------- */
const st = (x, y, c, fx) => M.putz(TX + x, y, TZ, c, fx), WARM = ['#443022', '#5e432b', '#7d5a36', '#a17544', '#c69654'];
// A tower of the complex: stone piers with green glass between them, lit from the plaza below.
const wing = (x0, x1, yl, yr, fold, seed, tone = 1) => {
  for (let x = x0; x <= x1; x++) {
    const u = (x - x0) / (x1 - x0), top = Math.round(lerp(yl, yr, u)), front = x >= fold[0] && x <= fold[1], n = front ? x - fold[0] : x < fold[0] ? fold[0] - x : x - fold[1];
    const wide = fold[1] - fold[0], stone = front ? n < 3 || n > wide - 3 || Math.abs(n - wide / 2) < 1.1 : n % 4 === 0;
    for (let y = top; y <= BASE; y++) {
      const j = y - top, low = smooth(BASE - 84, BASE - 6, y), crown = 1 - smooth(5, 26, j), v = ((front ? .40 : .10) + low * (front ? .42 : .26) + crown * (front ? .16 : .06)) * tone;
      if (x === x0 || x === x1) { st(x, y, front ? '#5e432b' : '#0a192c'); continue; }
      if (j < 2) { st(x, y, front ? '#e6b96c' : '#7d5a36'); continue; }
      if (j < 6) { st(x, y, front ? (n % 3 === 1 && j > 2 ? '#1f1716' : '#a17544') : '#2f211b'); continue; }
      if (stone) { st(x, y, ramp(['#1f1716', '#2f211b', '#443022', '#5e432b', '#7d5a36', '#a17544', '#c69654'], v + (j % 12 === 0 ? -.12 : .06), TX + x, y, .6)); continue; }
      if (j % 12 < 1) { st(x, y, ramp(['#1f1716', '#443022', '#7d5a36', '#a17544'], v, TX + x, y, .5)); continue; }
      const k = hash(x, y >> 1, seed);
      if (j % 2 && k < (front ? .12 : .09)) { st(x, y, GLOW[hash(x, y, seed + 5) * GLOW.length | 0], hash(x, y, 2) > .85 ? LIGHT(60) : null); continue; }
      st(x, y, j % 2 ? ramp(['#040a15', '#0a192c', '#112f46', '#173d54', '#214e62', '#316471', '#4a7f83'], v * .85, TX + x, y, .6) : ramp(['#071120', '#18202a', '#26313a', '#39464c', '#525e60', '#747b76'], v * .8, TX + x, y, .6));
    }
    if (front) { const e = Math.abs((n % 6) - 3); if (e < 2) st(x, top - 1, '#c69654'); if (e < 1) st(x, top - 2, '#f8d793'); }
  }
};
wing(-88, -53, 162, 159, [-81, -58], 11, .8);
wing(63, 94, 155, 159, [64, 84], 12, .8);
wing(-52, -11, 156, 144, [-40, -15], 13);
wing(22, 62, 145, 136, [25, 50], 14);

// The shaft
const shaft = (y0, y1, hw) => {
  for (let y = y0; y <= y1; y++) for (let x = -hw; x <= hw; x++) {
    const u = (x + hw) / (2 * hw), low = smooth(200, BASE, y), hi = 1 - smooth(110, 150, y), n = Math.abs(x), pier = n === hw || n === hw - 1 || n === 12 || n === 6 || n === 0, band = (y - 110) % 38 < 2;
    const v = (u < .34 ? .40 : u < .7 ? .32 : .16) + low * .36 + hi * .16;
    if (pier || band) { st(x, y, ramp(['#130f12', '#1f1716', '#2f211b', '#443022', '#5e432b', '#7d5a36', '#a17544'], v + .1, TX + x, y, .7)); continue; }
    const k = hash(x, y >> 1, 71);
    if (y % 2 && k < .11) st(x, y, ['#ffe2b0', '#f8d793', '#ffffff', '#e9e5d8', '#ffb861'][hash(x, y, 72) * 5 | 0], hash(x, y, 73) > .85 ? LIGHT(60) : null);
    else st(x, y, y % 2 ? ramp(['#040a15', '#071120', '#0a192c', '#0d2338', '#112f46'], v * 1.2, TX + x, y, .6) : ramp(['#130f12', '#1f1716', '#2f211b'], v * 1.3, TX + x, y, .6));
  }
};
shaft(110, BASE, 18);
// Stone fins flare out under the balcony.
for (let y = 95; y < 110; y++) { const hw = 18 + (y < 104 ? 1 : 0); for (let x = -hw; x <= hw; x++) { const fin = (x + 40) % 3 === 0, v = (x < 6 ? .55 : .3) + (110 - y) / 15 * .25; st(x, y, y === 95 ? '#1f1716' : fin ? ramp(['#443022', '#5e432b', '#7d5a36', '#a17544'], v, TX + x, y) : y < 99 || (y > 102 && y < 108) ? '#130f12' : '#2f211b'); } }
// The balcony, and the green band of writing around it.
for (let x = -21; x <= 21; x++) { st(x, 86, '#c69654'); st(x, 87, '#7d5a36'); for (let y = 88; y < 93; y++) st(x, y, Math.abs(x) > 19 ? '#5e432b' : y === 88 || y === 92 ? '#118048' : (hash(x >> 1, y, 5) < .34 && Math.abs(x) < 18) ? '#dcffe6' : '#25b862'); st(x, 93, '#a17544'); st(x, 94, '#443022'); if (x % 3 === 0) st(x, 85, '#a17544'); }
// Clock storey: four stone corner towers and a gold frame.
const CY = 73;
for (let y = 59; y < 86; y++) for (let x = -18; x <= 18; x++) { const n = Math.abs(x); st(x, y, n > 13 ? ramp(['#443022', '#7d5a36', '#a17544', '#c69654', '#e6b96c'], (x < 0 ? .72 : .42) - (n === 18 ? .18 : 0) + (n === 14 ? -.25 : 0) + (y - 59) / 27 * .3, TX + x, y, .6) : '#0a4c31'); if (n > 14 && n < 18 && (y - 62) % 8 < 4) st(x, y, n === 16 ? '#1f1716' : '#5e432b'); }
for (let a = -13; a <= 13; a++) for (const [x, y] of [[a, CY - 13], [a, CY + 13], [-13, CY + a], [13, CY + a]]) st(x, y, (a & 1) ? '#c69654' : '#f8d793');
const face = (cx, cy, R) => { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d > R + .35) continue; let c = d > R - .7 ? '#dcffe6' : d > R - 1.7 ? '#118048' : '#25b862'; const a = Math.atan2(y, x) / Math.PI * 6, t = Math.abs(a - Math.round(a)); if (d <= R - 1.7 && d > R - 4.8 && t * d * .52 < .5) c = '#ffffff'; st(cx + x, cy - 0 + y, c); } };
face(0, CY, 11);
// The curved panel above each clock carries one word, in white on green.
for (let x = -14; x <= 14; x++) { const top = Math.round(47 + (x / 14) ** 2 * 7); for (let y = top; y < 60; y++) st(x, y, y === top ? '#f8d793' : y === top + 1 || y === 59 ? '#118048' : '#25b862'); }
M.sprite(TX - 7, 50, ['............w..', '....w..w....w..', '.....ww..w..w..', '.........w..w..', '..ww..w..w..w..', '.w..w.w..w..w..', '.wwwwwwwww..w..'], { w: '#ffffff' });
// Corner turrets with gold domes.
for (const [cx, top] of [[-16, 50], [16, 50]]) { for (let y = top + 4; y < 60; y++) for (let x = -2; x <= 2; x++) st(cx + x, y, x < 0 ? '#c69654' : x === 0 ? '#a17544' : '#5e432b'); for (const [x, y, c] of [[0, -3, '#f8d793'], [0, -2, '#e6b96c'], [-1, 0, '#fff0c8'], [0, 0, '#f8d793'], [1, 0, '#a17544'], [-2, 1, '#f8d793'], [-1, 1, '#f8d793'], [0, 1, '#e6b96c'], [1, 1, '#c69654'], [2, 1, '#7d5a36'], [-2, 2, '#e6b96c'], [-1, 2, '#e6b96c'], [0, 2, '#c69654'], [1, 2, '#a17544'], [2, 2, '#7d5a36'], [-1, 3, '#7d5a36'], [0, 3, '#7d5a36'], [1, 3, '#443022'], [0, -1, '#f8d793']]) st(cx + x, top + y, c); }
// Blue glass, gold spire, crescent.
for (let y = 38; y < 49; y++) { const t = (y - 38) / 10, hw = Math.round(3 + 4.2 * Math.sin(Math.min(1, t * 1.15) * 1.9)); for (let x = -hw; x <= hw; x++) st(x, y, y === 43 || x === 0 && y < 43 ? '#c69654' : ramp(['#0d2338', '#112f46', '#214e62', '#316471', '#6f9f99', '#a3c4b8'], .9 - (x + hw) / (2 * hw + 1) * .95 + ((x + y) & 1 ? .1 : -.1), TX + x, y, .3)); }
for (let y = 13; y < 38; y++) { const hw = y < 17 ? 0 : y < 24 ? 1 : y < 35 ? 1.6 : 3; for (let x = -Math.round(hw); x <= Math.round(hw); x++) st(x, y, y === 17 || y === 24 || y === 30 || y === 35 ? '#fff0c8' : x < 0 ? '#f8d793' : x === 0 ? '#e6b96c' : '#7d5a36'); }
for (const y of [24, 35]) { st(-3, y, '#e6b96c'); st(3, y, '#a17544'); }
M.sprite(TX - 4, 4, ['.g.....d.', 'g.......d', 'gg.....dd', 'lgg...ddd', '.lggdddd.', '..lgggd..', '....l....', '....g....', '....g....'], { l: '#fff0c8', g: '#f8d793', d: '#c69654' });

/* ---------- Podium, plaza hotels ---------- */
const arches = (x0, x1, y0, y1, z, tone) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const a = (x - x0) % 6, j = (y - y0) % 9, open = a > 1 && j > 3 - (a === 3 || a === 4 ? 1 : 0) && j < 8; const v = tone + (y - y0) / (y1 - y0) * .35; M.putz(TX + x, y, z, y === y0 ? '#e9e5d8' : j === 0 ? '#c5c0ae' : open ? (hash((x - x0) / 6 | 0, (y - y0) / 9 | 0, 6) < .7 ? ramp(['#c69654', '#e6b96c', '#f8d793', '#fff0c8'], (j - 3) / 5, TX + x, y) : '#5e432b') : ramp(['#5e432b', '#7d5a36', '#a17544', '#c5c0ae', '#e9e5d8'], v, TX + x, y, .7), open && hash(x, y, 8) > .93 ? LIGHT(50) : null); } };
arches(-28, 66, 228, BASE + 2, TZ - 20, .2);
for (let x = -68; x <= -25; x++) for (let y = 196; y <= BASE + 4; y++) { const side = x > -33, j = y - 196, v = (side ? .1 : .34) + smooth(215, BASE, y) * .45, wx = (x + 68) % 3, wy = j % 4; M.putz(TX + x, y, TZ - 60, j < 2 ? (side ? '#7d5a36' : '#e6b96c') : wx === 1 && wy > 1 && j > 4 ? (hash(x, j >> 2, 44) < .4 ? GLOW[hash(x, j >> 2, 45) * 5 | 0] : '#26313a') : ramp(['#2f211b', '#443022', '#5e432b', '#7d5a36', '#a17544', '#c69654', '#e6b96c'], v, TX + x, y, .7)); }

/* ---------- The Haram ---------- */
const WHITE = ['#525e60', '#747b76', '#9c9c90', '#c5c0ae', '#e9e5d8', '#ffffff'];
const hall = (sx0, sx1, z, y0, y1, bay, storeys, tone = 0) => { // a marble front with rows of pointed arches
  const top = Math.round(C.sy(y1, z)), bot = Math.round(C.sy(y0, z)), hgt = Math.floor((bot - top - 3) / storeys);
  for (let x = sx0; x <= sx1; x++) for (let y = top; y <= bot; y++) {
    const j = y - top; let c, fx = null;
    if (j === 0) c = (x - sx0) % 3 ? '#ffffff' : null; else if (j === 1) c = '#ffffff'; else if (j === 2) c = '#c5c0ae';
    else {
      const k = (j - 3) % hgt, a = (x - sx0) % bay, m = Math.abs(a - bay / 2 + .5), open = m < bay / 2 - 1 && k > (m < 1 ? 1 : m < 2 ? 2 : 3) && k < hgt - 1, n = (x - sx0) / bay | 0;
      c = k === 0 ? '#e9e5d8' : open ? ramp(['#5e432b', '#a17544', '#c69654', '#e6b96c', '#f8d793', '#fff0c8'], (k / hgt) * .75 + hash(n, (j - 3) / hgt | 0, 3) * .3, x, y, .6) : ramp(WHITE, .56 + k / hgt * .22 + tone - (a === bay - 1 ? .2 : 0), x, y, .5);
      if (open && hash(x, y, 14) > .95) fx = LIGHT(50);
    }
    if (c) M.putz(x, y, z, c, fx);
  }
};
const dome = (sx, y, r, z, lit = 1) => { for (let j = 0; j <= r; j++) { const hw = Math.round(Math.sqrt(Math.max(0, r * r - (r - j) ** 2)) * 1.02); for (let i = -hw; i <= hw; i++) M.putz(sx + i, y - r + j, z, ramp(WHITE, (.86 - (i + hw) / (2 * hw + 1) * .5 - j / r * .1) * lit, sx + i, y - r + j, .5)); } M.putz(sx, y - r - 1, z, '#f8d793'); M.putz(sx, y - r - 2, z, '#f8d793'); };
const minaret = (sx, z, up, y0 = 0) => {
  const top = Math.round(C.sy(up, z)), foot = Math.round(C.sy(y0, z)), h = foot - top, w = up / z > .1 ? 2 : 1;
  const lit = (x, v) => ramp(WHITE, v - (x + w) / (2 * w + 1) * .45, sx + x, top, .3);
  for (let y = top; y <= foot; y++) {
    const t = (y - top) / h; if (t < .08) { M.putz(sx, y, z, t < .035 ? '#fff0c8' : '#f8d793'); continue; }
    const hw = t < .14 ? (w > 1 ? 1 : 0) : t < .3 ? w - 1 : t < .62 ? w : w + (t > .9 ? 1 : 0);
    for (let x = -hw; x <= hw; x++) M.putz(sx + x, y, z, lit(x, .85 + t * .3));
  }
  // Two galleries, washed in green.
  for (const t of [.3, .62]) { const y = Math.round(top + h * t), g = w + 2; for (let x = -g; x <= g; x++) { M.putz(sx + x, y, z, '#ffffff'); if (Math.abs(x) < g) { M.putz(sx + x, y + 1, z, '#c5c0ae'); M.putz(sx + x, y - 1, z, x < 1 ? '#dcffe6' : '#7ff0a4'); M.putz(sx + x, y + 2, z, '#25b862'); } } if (w > 1) for (let x = -w; x <= w; x++) M.putz(sx + x, y + 3, z, '#7ff0a4'); }
};
// Roofs behind, then the front.
for (let y = 246; y < 262; y++) for (let x = 96; x < 566; x++) { const z = C.Z(y, 34); if (z < 960 || z > 1290) continue; const X = C.X(x, z), open = ((X - 20) / 150) ** 2 + ((z - 1130) / 62) ** 2 < 1; M.putz(x, y, z, open ? '#ffffff' : ramp(WHITE, .66 + .25 * (1 - Math.abs(x - TX) / 260) - (((X + 2000) % 34) < 2.4 ? .22 : 0) - (((z - 960) % 46) < 9 ? .12 : 0), x, y, .6)); }
[[176, 1235, 122], [196, 1235, 122], [402, 1250, 122], [423, 1250, 122]].forEach(a => minaret(...a));
for (const [x, r] of [[222, 4], [236, 4], [250, 4], [352, 5], [372, 5]]) dome(x, 249, r, 1080, .9);
hall(92, 176, 985, 0, 34, 7, 2, -.08);
hall(480, 566, 985, 0, 34, 7, 2, -.08);
hall(170, 486, 960, 0, 38, 8, 2);
hall(300, 356, 945, 0, 50, 14, 1, .05);
dome(328, Math.round(C.sy(50, 945)), 7, 945);
[[128, 970, 118], [150, 965, 118], [284, 940, 134], [372, 940, 134], [506, 965, 118], [528, 970, 118]].forEach(a => minaret(...a));
for (let y = 278; y < 292; y++) for (let x = 84; x < 574; x++) { const z = C.Z(y, 0); if (z > 960) continue; M.putz(x, y, z, ramp(WHITE, .82 - (y - 278) * .05 - Math.abs(x - TX) / 900 + (hash(x >> 1, y, 4) - .5) * .12, x, y, .7)); if (hash(x, y, 91) < .05) M.putz(x, y, z, hash(x, y, 92) < .5 ? '#39464c' : '#18202a'); }
// Floodlight masts
const flood = [[108, 236], [164, 238], [210, 240], [262, 239], [398, 239], [446, 240], [492, 238], [548, 236]];
for (const [x, y] of flood) { for (let j = y; j < 279; j++) M.putz(x, j, 950, '#747b76'); for (const [i, j, c] of [[0, 0, '#ffffff'], [-1, 0, '#ffffff'], [1, 0, '#ffffff'], [0, -1, '#ffffff'], [0, 1, '#ffffff'], [-2, 0, '#a3c4b8'], [2, 0, '#a3c4b8'], [0, -2, '#a3c4b8']]) M.putz(x + i, y + j, 949, c); }

// Masts on the ridges.
for (const [sx, z] of [[69, 2750], [186, 2500], [563, 3050]]) { const g = Math.round(C.sy(ground((sx - C.cx) * z / C.f, z), z)); for (let j = 0; j < 13; j++) M.putz(sx, g - j, z, '#2f211b'); M.putz(sx, g - 13, z, '#f08c33', LIGHT(200)); M.putz(sx, g - 7, z, '#c0641f', LIGHT(120)); }

/* ---------- Street lights, drawn after everything so buildings hide them properly ---------- */
for (const [x, y, z, c, size] of dots) if (size) { const px = Math.floor(C.sx(x, z)), py = Math.floor(C.sy(y, z)); M.putz(px, py, z - 6, z < 2600 ? mix(c, '#ffffff', .25) : c, hash(px, py, 6) > .8 ? LIGHT(45) : null); }
haze(M, z => z < 1500 ? 0 : .78 * (1 - Math.exp(-(z - 1500) / 3600)), (x, y) => mix(S.get(x, Math.min(226, y)) || '#5d6a5f', '#7d6a4c', .35));

/* ---------- Rooftops close by ---------- */
const near = rng(27), row = [], nearLamps = [];
const DROP = { 392: .112, 318: .134, 250: .163, 194: .198, 152: .238 };
for (const [z, n] of [[392, 15], [318, 12], [250, 10], [194, 8], [152, 6]]) for (let k = 0; k < n; k++) row.push([(k + .5 + near(-.24, .24)) / n * z * 1.14 - z * .565, z + near(-20, 20), near(12, 21), k * 5 + z, DROP[z]]);
row.sort((a, b) => b[1] - a[1]);
// One storey of one bay, by kind of house. L lit glass, D dark glass, F frame, S sill, A air conditioner, R rail, C curtain, M wooden lattice.
const BAYS = [
  ['.......', '.FFFFF.', '.FLLLF.', '.FLLLF.', '.FLLLF.', '.SSSSS.', '..AAa..'],
  ['.......', '..FFF..', '.FLDLF.', '.FLDLF.', '.FLDLF.', '.SSSSS.', '.......'],
  ['.......', '.LLDLL.', '.LLDLL.', '.LLDLL.', 'RRRRRRR', 'r.r.r.r', 'SSSSSSS'],
  ['..MMM..', '.MMMMM.', '.MLMLM.', '.MMMMM.', '.MLMLM.', '.MMMMM.', '..SSS..'],
  ['.......', '..FFF..', '..FLF..', '..FLF..', '..FLF..', '..FSF..', '.......'],
];
const SMALL = [['.....', '.LLL.', '.LLL.', '.SSS.', '..A..'], ['.....', '.LDL.', '.LDL.', 'RRRRR', '.....'], ['.....', '.MMM.', '.MLM.', '.MMM.', '.....'], ['.....', '..L..', '..L..', '..S..', '.....']];
const quarter = (seed, base, z) => {
  const set = C.f / z > 2.2 ? BAYS : SMALL, bay = set[seed % set.length], n = bay.length, plain = set[(seed * 3 + 1) % set.length], tone = hash(seed, 5);
  return face => {
    if (face === 'roof') return (x, y, q) => times(base, .78 + fbm(q.X * .5, q.Z || q.z * .5, seed, 2) * .3);
    const shade = face === 'front' ? 1 : .68;
    return (ix, iy, q) => {
      if (iy === 0) return times(base, shade * 1.25); if (iy === 1) return times(base, shade * 1.05); if (iy === 2) return times(base, shade * .62);
      const pad = (q.width % n) >> 1, a = ix - pad, b = iy - 4, cx = Math.floor(a / n), cy = Math.floor(b / n), inside = a >= 0 && b >= 0 && a < Math.floor(q.width / n) * n;
      const wall = times(base, shade * (.9 + .16 * fbm(ix * .3, iy * .18, seed, 2)) * (b >= 0 && (b % n) === 0 && tone < .4 ? .84 : 1));
      if (!inside) return wall;
      const id = hash(cx + face.length * 9, cy, seed), k = (id > .62 && tone > .5 ? plain : bay)[b - cy * n][a - cx * n];
      if (id < .05 || k === '.') return wall;
      const on = hash(cx, cy + face.length, seed + 4) < .30, glow = GLOW[hash(cx, cy, seed + 6) * GLOW.length | 0];
      switch (k) {
        case 'L': return on ? { c: (b - cy * n) < 3 ? glow : times(glow, .86), crisp: 1, glow: 1, fx: id > .93 ? LIGHT(60) : null } : { c: (b - cy * n) < 3 ? '#173d54' : '#0d2338', crisp: 1, glow: 1 };
        case 'D': return on ? { c: times(glow, .55), crisp: 1, glow: 1 } : '#1a2a38';
        case 'F': return times(base, shade * 1.22);
        case 'S': return times(base, shade * 1.3);
        case 'A': return times('#e9e5d8', shade); case 'a': return times('#8c8f8c', shade);
        case 'R': return times('#d8d2c2', shade * 1.1); case 'r': return times('#6b6a66', shade);
        case 'M': return times('#7a5238', shade * (((a + b) & 1) ? 1.25 : .85));
      }
      return wall;
    };
  };
};
for (const [x, z, w, k, drop] of row) {
  const side = Math.min(1, Math.abs(x) / (z * .5)), h = C.y - z * (drop - .022 * side * side + near(-.007, .007)), base = PLASTER[(k * 7 + 3) % PLASTER.length], yaw = near(-.34, .34), d = w * near(.8, 1.15);
  block(F, C, x, z, w, d, h - 90, h, yaw, quarter(k * 3 + 1, base, z));
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + a * c - b * s, z + a * s + b * c], m = C.f / z;
  // Every roof here has a parapet, a stair room, white water tanks, a dish.
  const plain = (b, door) => f => f === 'roof' ? () => times(b, 1.02) : (ix, iy, i) => iy === 0 ? times(b, 1.25) : door && f === 'front' && ix > 1 && ix < 5 && iy > 2 ? '#26313a' : times(b, f === 'front' ? .95 : .66);
  for (const [a, b, ww, dd] of [[0, d / 2 - .3, w, .6], [-w / 2 + .3, 0, .6, d], [w / 2 - .3, 0, .6, d]]) { const [X, Z] = at(a, b); block(F, C, X, Z, ww, dd, h, h + 1.1, yaw, plain(base)); }
  const stair = near(-.28, .28); if (near() < .8) { const [a, b] = at(w * stair, d * .2); block(F, C, a, b, w * .32, d * .3, h, h + 2.9, yaw, plain(times(base, 1.04), 1)); }
  for (let t = 0, n = 1 + near(3.4) | 0; t < n; t++) { const [a, b] = at(w * (stair > 0 ? -.36 : .12) + t * 2.6, d * near(-.25, .1)); block(F, C, a, b, 1.9, 1.6, h + .6, h + 2.4, yaw, f => f === 'roof' ? () => '#fbf7ea' : (ix, iy, i) => iy % 4 === 3 ? '#aeb2ac' : times('#e9e5d8', f === 'front' ? 1.05 - ix / i.width * .35 : .62)); }
  if (near() < .65) { const [a, b] = at(w * near(-.35, .35), -d * .38), sx = Math.round(C.sx(a, b)), sy = Math.round(C.sy(h, b)), r = Math.max(1, Math.round(.62 * m)); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + .5) F.putz(sx + i, sy - r - 1 + j, b - 1, i + j < 0 ? '#c5c0ae' : '#747b76'); F.putz(sx, sy - 1, b - 1, '#39464c'); F.putz(sx, sy, b - 1, '#39464c'); F.putz(sx + 1, sy - r - 2, b - 2, '#18202a'); }
  if (near() < .7) nearLamps.push({ x: x + near(-w, w) * .6, y: h - near(5, 16), z: z - d * .5 - near(3, 7), c: near() < .8 ? '#ffb25e' : '#cfe0f2', r: 24, p: 1.35 });
  if (near() < .45) { const [a, b] = at(w * stair, 0); nearLamps.push({ x: a, y: h + 2.4, z: b, c: '#ffd08a', r: 11, p: 1.5 }); }
}
relight(F, C, { lamps: [...nearLamps, { x: 0, y: 60, z: 900, c: '#cfe6f2', r: 900, p: .62 }], cell: 40, ambient: (nx, ny) => { const up = clamp(ny * .5 + .5); return [.10 + .08 * up, .13 + .13 * up, .19 + .18 * up]; } });
// A neighbourhood mosque among the roofs.
const local = (sx, foot, h) => { for (let j = 0; j <= h; j++) { const t = j / h, w = t < .5 ? 2 : t < .82 ? 1 : 0; for (let x = -w; x <= w; x++) F.put(sx + x, foot - j, ramp(['#39464c', '#747b76', '#c5c0ae', '#e9e5d8'], .75 - (x + w) / (2 * w + 1) * .6, sx + x, foot - j, .4)); } for (const t of [.5, .82]) for (let x = -3; x <= 3; x++) { F.put(sx + x, foot - Math.round(h * t), '#e9e5d8'); if (Math.abs(x) < 3) { F.put(sx + x, foot - Math.round(h * t) - 1, '#7ff0a4'); F.put(sx + x, foot - Math.round(h * t) + 1, '#118048'); } } for (const [y, c] of [[1, '#25b862'], [2, '#7ff0a4'], [3, '#dcffe6'], [4, '#25b862']]) F.put(sx, foot - h - y, c, LIGHT(60)); };
local(70, 322, 72);
local(566, 330, 66);

/* ---------- Glow, then the palette ---------- */
bloom([S, M], [S, K], { over: 200, r: 10, k: .8 });
bloom([M], [M], { over: 215, r: 7, k: .16 });
bloom([F], [F], { over: 180, r: 3, k: .30 });
for (let y = 40; y < 104; y++) for (let x = TX - 46; x < TX + 46; x++) { const d = Math.hypot(x - TX, (y - 72) * 1.05), k = Math.max(0, 1 - Math.max(0, d - 12) / 32) ** 2; for (const L of [S, K]) L.add(x, y, [4, 74, 40], k * .8); }
print(resolve([S, K, M, F], PALETTE, { seam: .8 }), 'colours');
save(arguments[0] + '/makkah-night', [S, K, M, F]);
