// Makkah on a clear June morning, looking south across the Haram from the same high window as makkah-night.
// East is on the left. The sun is behind our left shoulder, so shadows fall to the right and away from us.
// Every building stands on the same pixels as at night, because the browser draws the clock's hands at (329, 73).
const C = camera({ f: 600, cx: 329, hy: 222, y: 90 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .26; F.seam = .001;
const TX = 329, BASE = 261, TZ = 1400;

const PALETTE = [
  '#4798d3', '#5ba5d9', '#74b3de', '#93c7e2', '#abd2e4', '#c8dee1', '#dde4da', '#ebe2cb', '#ead5b4',
  '#fff8e8', '#f8e8cb', '#edd3ad', '#dfbd93', '#c9a27b', '#ad8566', '#8a6654', '#674c45', '#473a3e', '#2c2a36',
  '#cdc0b6', '#ab9f9e', '#8a838c', '#6b6a7a', '#4f5468',
  '#ffffff', '#eceee8', '#d2dad9', '#b1bfc7', '#8da0ae',
  '#1c3847', '#2b5764', '#3f7b82', '#64a29f', '#9ccbc0',
  '#fff0c8', '#f8d793', '#e6b96c', '#c69654', '#94682f',
  '#245a33', '#587a4b', '#8da262', '#a85a3c', '#7a3e30', '#c4ae95', '#b09a86', '#5d545f', '#7c6b6c', '#97836f',
];

/* ---------- Sky: deep overhead, bleached by dust where it meets the hills ---------- */
sky(S, [[0, '#4798d3'], [9, '#4798d3'], [48, '#5fa7da'], [92, '#83bcdf'], [134, '#a8d1e5'], [170, '#c9dee0'], [200, '#e2e4d6'], [222, '#ecdfc4'], [244, '#ead5b4']], 12, 3);
for (let y = 0; y < 262; y++) for (let x = 0; x < W; x++) S.add(x, y, [52, 40, 14], Math.max(0, 1 - Math.hypot((x + 40) / 420, (y - 150) / 190)) ** 1.6 * smooth(0, 40, y)); // brighter towards the sun
cloudbank(K, { y0: 22, y1: 116, cover: .36, sx: .0062, sy: .058, seed: 52, light: [-.4, -1], cols: [[0, '#abd2e4'], [.45, '#c8dee1'], [.8, '#eceee8'], [1, '#ffffff']], warp: 46, soft: .12, gain: 3.2 });
cloudbank(K, { y0: 122, y1: 186, cover: .37, sx: .0080, sy: .10, seed: 64, light: [-.4, -1], cols: [[0, '#c8dee1'], [.6, '#dde4da'], [1, '#fff8e8']], warp: 30, soft: .12, gain: 3 });

// Loose scraps of cloud read as dirt. Keep only the real wisps.
const sweep = (L, least) => { const seen = new Uint8Array(N); for (let i = 0; i < N; i++) { if (!L.a[i] || seen[i]) continue; const part = [i]; seen[i] = 1; for (let k = 0; k < part.length; k++) { const x = part[k] % W, y = part[k] / W | 0; for (let v = -1; v <= 1; v++) for (let u = -2; u <= 2; u++) { const j = (y + v) * W + (x + u + W) % W; if (y + v >= 0 && y + v < H && L.a[j] && !seen[j]) { seen[j] = 1; part.push(j); } } } if (part.length < least) for (const j of part) L.a[j] = 0; } };
sweep(K, 90);

/* ---------- Ground, exactly as at night ---------- */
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
  const fall = 1 - smooth(120, 900, z), side = Math.min(1, Math.abs(x) / (z * .5));
  return h + fall * (30 + 26 * side * side) + 4 * fbm(x * .006, z * .006, 8, 2) * smooth(1500, 2400, z);
};

/* ---------- The sun, and the shadows it really casts: maps of how high everything stands ---------- */
const SUN = [-.66, .56, -.50];
const chart = (x0, x1, z0, z1, cell) => {
  const w = Math.ceil((x1 - x0) / cell), d = Math.ceil((z1 - z0) / cell), a = new Float32Array(w * d).fill(-999);
  return {
    x0, z0, cell, w, d, a,
    at: (x, z) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); return i < 0 || j < 0 || i >= w || j >= d ? -999 : a[j * w + i]; },
    stamp: (x, z, bw, bd, yaw, top) => { const c = Math.cos(yaw), s = Math.sin(yaw), r = Math.hypot(bw, bd) / 2; for (let j = Math.max(0, Math.floor((z - r - z0) / cell)); j <= Math.min(d - 1, (z + r - z0) / cell); j++) for (let i = Math.max(0, Math.floor((x - r - x0) / cell)); i <= Math.min(w - 1, (x + r - x0) / cell); i++) { const p = x0 + (i + .5) * cell - x, q = z0 + (j + .5) * cell - z; if (Math.abs(p * c + q * s) <= bw / 2 && Math.abs(q * c - p * s) <= bd / 2) a[j * w + i] = Math.max(a[j * w + i], top); } },
  };
};
const reach = (map, x, y, z, from, far, grow) => { for (let t = from, step = map.cell * .8; t < far; t += step, step *= grow) if (map.at(x + SUN[0] * t, z + SUN[2] * t) > y + SUN[1] * t + .3) return 0; return 1; };
const hills = chart(-5600, 5200, 380, 9200, 36), town = chart(-1000, 1000, 470, 1760, 2);
for (let j = 0; j < hills.d; j++) for (let i = 0; i < hills.w; i++) hills.a[j * hills.w + i] = ground(hills.x0 + (i + .5) * 36, hills.z0 + (j + .5) * 36);
const PX = TZ / C.f, tall = y => C.Y(y, TZ); // metres per pixel at the towers
const BLOCKS = [ // the complex as plain boxes, only for casting shadows: left, right, front, back in pixels and metres, top row
  [-18, 18, 1400, 1480, 60], [-14, 14, 1405, 1470, 47], [-52, -11, 1335, 1400, 149], [22, 62, 1335, 1400, 141], [-88, -53, 1395, 1460, 161], [63, 94, 1395, 1460, 157], [-68, -25, 1262, 1318, 196], [-28, 66, 1318, 1340, 228],
];
for (const [a, b, z0, z1, top] of BLOCKS) town.stamp((a + b + 1) / 2 * PX, (z0 + z1) / 2, (b - a + 1) * PX, z1 - z0, 0, tall(top));
const sunAt = (x, y, z) => (z < 1760 ? reach(town, x, y, z, 3.4, 900, 1.016) : 1) * (z > 1200 ? reach(hills, x, y + 14, z, 60, 1500, 1.05) : 1);

const rock = (x, z, y, n, px, py) => {
  const f = ridged(x * .009, z * .013, 51, 4), g = noise(px * .42, py * .7, 9);
  return mix('#6d5444', '#b8926f', Math.round(clamp(f * 1.5 - .25 + (g - .5) * .5) * 4) / 4);
};
land(M, C, ground, rock, { near: 420 });

/* ---------- Houses: the same streets, by day ---------- */
const PLASTER = ['#d8c6a6', '#c9b391', '#e2d6bd', '#bfae97', '#d3b99a', '#b9a58a', '#cdbfae', '#e8ddc8', '#c4a07c'];
const windows = (seed, base, z, sharp = 0) => {
  const m = C.f / z, gy = Math.max(2, Math.round(3.3 * m)), gx = Math.max(2, Math.round(3.4 * m)), big = m > 1.15;
  const ww = big ? Math.max(2, Math.round(1.4 * m)) : 1, wh = big ? Math.max(2, Math.round(1.7 * m)) : 1, off = 1 + (seed % 2);
  return face => {
    if (face === 'roof') return () => times(base, .98);
    return (ix, iy, q) => {
      if (iy === 0) return times(base, 1.12);
      if (big && iy === 1) return times(base, .8);
      const a = ix - off, b = iy - (big ? 3 : 1), cx = Math.floor(a / gx), cy = Math.floor(b / gy), u = a - cx * gx, v = b - cy * gy;
      if (a >= 0 && b >= 0 && u < ww && v < wh && q.width - ix > 1 && q.height - iy > 1) {
        if (!big) return { c: times(base, z < 900 ? .72 : .58), crisp: sharp };
        return { c: v === 0 ? '#1c3847' : hash(cx + face.length, cy, seed) < .22 ? '#8da0ae' : '#2b5764', crisp: 1, glow: 1 };
      }
      if (big && v === wh && u <= ww && u >= 0 && a >= 0) return times(base, 1.1);
      return times(base, big ? .97 + hash(ix >> 1, iy >> 1, seed) * .05 : 1);
    };
  };
};
const clear = (x, z) => Math.abs(x - 10) < 350 + (z - 900) * .1 && z > 850 && z < 1600;
const build = rng(9), homes = [];
for (let k = 0; k < 13000; k++) {
  const z = 440 + build() ** 1.35 * 4300, x = build(-.64, .62) * z, h = ground(x, z);
  if (clear(x, z)) continue;
  const slope = Math.hypot(ground(x + 14, z) - h, ground(x, z + 14) - h) / 14;
  const limit = 92 + 60 * fbm(x * .003, z * .003, 88, 2) + (z > 2000 ? 40 : 0);
  if (slope > .72 || h > limit * (1 - slope * .3)) continue;
  homes.push([x, z, h, build(11, 19), build(10, 16), z > 1500 && h < 26 && build() < .16 ? build(28, 62) : build(8, 21), build(-.5, .5), k]);
}
homes.sort((a, b) => b[1] - a[1]);
for (const [x, z, h, w, d, up, yaw, k] of homes) { block(M, C, x, z, w, d, h - 6, h + up, yaw, windows(k, PLASTER[k % PLASTER.length], z)); town.stamp(x, z, w, d, yaw, h + up); }
// White water tanks on the roofs that are near enough to show them.
for (const [x, z, h, w, d, up, yaw, k] of homes) if (z < 1150 && hash(k, 4) < .45) block(M, C, x + (hash(k, 5) - .5) * w * .5, z - d * .1, 2.4, 2, h + up, h + up + 2, yaw, () => () => '#f4f4ee');

/* ---------- Jabal Omar: rows of sandstone hotel slabs climbing the western hill ---------- */
const omar = (sx, z, w, up, seed) => {
  const x = (sx - C.cx) * z / C.f, h = ground(x, z) * .4;
  town.stamp(x, z, w, 26, .16, h + up);
  block(M, C, x, z, w, 26, h - 10, h + up, .16, face => face === 'roof' ? () => '#cdb797' : (ix, iy, q) => {
    const edge = ix === 0 || ix === q.width - 1, mid = Math.abs(ix - (q.width - 1) / 2) < 1.2;
    if (iy < 3) return iy === 0 ? '#f6e6c8' : iy === 1 ? '#e0c49c' : '#a88762';
    if (mid && face !== 'left' && iy < q.height - 6) return (iy >> 1) % 2 ? '#5d7f86' : '#7d999b';
    if (edge) return '#dfc39c';
    return iy % 3 === 0 && ix % 2 === 0 ? '#77655a' : '#d3b48c';
  });
};
[[603, 1560, 44, 128, 1], [574, 1540, 40, 142, 2], [622, 1420, 46, 118, 3], [548, 1500, 40, 128, 4], [590, 1390, 42, 104, 5], [522, 1470, 38, 112, 6], [560, 1340, 44, 90, 7]].forEach(a => omar(...a));
// Older hotels: pale stone on the east side, cream with rust-red lattice windows on the west.
const hotel = (sx, z, w, up, paint) => { const x = (sx - C.cx) * z / C.f; block(M, C, x, z, w, 40, 0, up, -.12, paint); town.stamp(x, z, w, 40, -.12, up); };
[[176, 1480, 66, 126, '#b9b3a6', 3], [203, 1440, 54, 118, '#cfc3ac', 8], [149, 1420, 58, 96, '#d6c4a4', 12], [224, 1380, 44, 86, '#c4b39c', 15], [122, 1330, 60, 74, '#e0cba6', 19]].forEach(([sx, z, w, up, base, seed]) => hotel(sx, z, w, up, windows(seed, base, z, 1)));
const lattice = base => face => face === 'roof' ? () => base : (ix, iy, q) => iy === 0 ? '#fff4dc' : iy === 1 ? '#b99d7c' : ix > 0 && ix < q.width - 1 && ix % 4 > 1 && iy > 3 && iy % 5 < 3 ? (ix % 4 === 2 ? '#a85a3c' : '#7a3e30') : base;
[[466, 1500, 64, 104, '#ecd6b2'], [440, 1430, 50, 88, '#f0dcba'], [487, 1420, 62, 78, '#e6cda6']].forEach(([sx, z, w, up, base]) => hotel(sx, z, w, up, lattice(base)));

/* ---------- The Haram's own blocks, so its shadows fall where they should ---------- */
const spot = (sx, z) => (sx - C.cx) * z / C.f, span = (a, b, z, deep, top) => town.stamp((spot(a, z) + spot(b, z)) / 2, z + deep / 2, spot(b, z) - spot(a, z), deep, 0, top);
span(92, 176, 985, 60, 34); span(480, 566, 985, 60, 34); span(170, 486, 960, 90, 38); span(300, 356, 945, 30, 50);
const MINARETS = [[176, 1235, 122], [196, 1235, 122], [402, 1250, 122], [423, 1250, 122], [128, 970, 118], [150, 965, 118], [284, 940, 134], [372, 940, 134], [506, 965, 118], [528, 970, 118]];
for (const [sx, z, up] of MINARETS) town.stamp(spot(sx, z), z, 6, 6, 0, up * .94);

relight(M, C, {
  ambient: (nx, ny, nz) => { const up = clamp(ny * .5 + .5); return [.40 + .05 * up, .44 + .08 * up, .53 + .13 * up]; },
  sun: { d: SUN, c: [1.24, 1.12, .88], shade: sunAt },
});

/* ---------- Abraj Al Bait: sandstone and blue-green glass ---------- */
const st = (x, y, c, fx) => M.putz(TX + x, y, TZ, c, fx);
const SAND = ['#8a6654', '#ad8566', '#c9a27b', '#dfbd93', '#edd3ad', '#f8e8cb', '#fff8e8'], DUSK = ['#473a3e', '#674c45', '#6b6a7a', '#8a838c', '#ab9f9e', '#cdc0b6'];
const GLASS = ['#2b5764', '#3f7b82', '#64a29f', '#9ccbc0', '#c8dee1'], DEEP = ['#1c3847', '#2b5764', '#3f7b82', '#64a29f'];
// How much sun a wall at this pixel gets: 0 in shade, then more the more it faces us or the left.
const sunny = (x, y, z, side) => (side > 0 ? 0 : side < 0 ? .84 : .5) * reach(town, (x + .5) * PX, tall(y), z - 3, 3, 700, 1.02);
const wing = (x0, x1, yl, yr, fold, z) => {
  for (let x = x0; x <= x1; x++) {
    const u = (x - x0) / (x1 - x0), top = Math.round(lerp(yl, yr, u)), side = x < fold[0] ? -1 : x > fold[1] ? 1 : 0, front = !side, n = front ? x - fold[0] : side < 0 ? fold[0] - x : x - fold[1];
    const wide = fold[1] - fold[0], stone = front ? n < 3 || n > wide - 3 || Math.abs(n - wide / 2) < 1.1 : n % 4 === 0;
    for (let y = top; y <= BASE; y++) {
      const j = y - top, sun = sunny(x, Math.max(y, top + 3), z, side), v = sun ? .34 + sun * .52 : .55, cols = sun ? SAND : DUSK;
      if (j < 2) { st(x, y, sun ? (j ? '#f8e8cb' : '#fff8e8') : j ? '#ab9f9e' : '#cdc0b6'); continue; }
      if (j < 6) { st(x, y, j === 5 ? ramp(cols, v - .34, x, y) : n % 3 === 1 && j > 2 ? (sun ? '#674c45' : '#473a3e') : ramp(cols, v, x, y)); continue; }
      if (x === x0 || x === x1) { st(x, y, ramp(cols, v - .1, x, y)); continue; }
      const floor = j % 12;
      if (stone) { st(x, y, ramp(cols, v + (floor === 0 ? -.2 : .02), TX + x, y, .3)); continue; }
      if (floor < 1) { st(x, y, ramp(cols, v - .12, TX + x, y, .3)); continue; }
      const shine = clamp(.62 - j / 150 + (side < 0 ? .2 : 0)), bay = front && n % 3 === 0;
      if (bay) { st(x, y, ramp(cols, v - .10, TX + x, y, .3)); continue; }
      st(x, y, j % 2 ? ramp(sun ? GLASS : DEEP, shine * (sun ? .8 : .6), TX + x, y, .4) : ramp(cols, v - .22, TX + x, y, .3));
    }
    if (front) { const e = Math.abs((n % 6) - 3); if (e < 2) st(x, top - 1, '#edd3ad'); if (e < 1) st(x, top - 2, '#fff8e8'); }
  }
};
wing(-88, -53, 162, 159, [-81, -58], 1395);
wing(63, 94, 155, 159, [64, 84], 1395);
wing(-52, -11, 156, 144, [-40, -15], 1335);
wing(22, 62, 145, 136, [25, 50], 1335);

// The shaft: stone piers with tall strips of glass between them.
for (let y = 110; y <= BASE; y++) for (let x = -18; x <= 18; x++) {
  const n = Math.abs(x), pier = n === 18 || n === 17 || n === 12 || n === 6 || n === 0, band = (y - 110) % 38 < 2, sun = x === 18 ? 0 : sunny(x, y, TZ, 0), cols = sun ? SAND : DUSK, v = (sun ? .60 : .55) + (x < -16 && sun ? .2 : 0);
  if (pier || band) { st(x, y, ramp(cols, v - (band && (y - 110) % 38 ? .25 : 0), TX + x, y, .3)); continue; }
  if (n > 12) { st(x, y, y % 2 && n !== 14 ? (sun ? '#64a29f' : '#2b5764') : ramp(cols, v - .10, TX + x, y, .3)); continue; } // small windows at the corners
  const shine = clamp(.75 - (y - 110) / 190 - (x + 12) / 24 * .18);
  st(x, y, y % 4 === 0 ? ramp(cols, v - .30, TX + x, y, .3) : ramp(sun ? GLASS : DEEP, shine * (sun ? .85 : .6), TX + x, y, .4));
}
// Brown stone fins flare out under the balcony.
for (let y = 95; y < 110; y++) { const hw = 18 + (y < 104 ? 1 : 0); for (let x = -hw; x <= hw; x++) { const fin = (x + 40) % 3 === 0, v = (x < 6 ? .62 : .5) + (x === -hw ? .2 : 0) - (y < 98 ? .3 : 0); st(x, y, y === 95 ? '#473a3e' : fin ? ramp(['#674c45', '#8a6654', '#ad8566', '#c9a27b', '#dfbd93'], v, TX + x, y, .3) : y < 99 || (y > 102 && y < 108) ? '#473a3e' : '#8a6654'); } }
// The balcony, and the brown band with its pale writing.
for (let x = -21; x <= 21; x++) { st(x, 86, '#f8e8cb'); st(x, 87, '#ad8566'); for (let y = 88; y < 93; y++) st(x, y, Math.abs(x) > 19 ? (x < 0 ? '#c9a27b' : '#8a6654') : y === 88 || y === 92 ? '#8a6654' : (hash(x >> 1, y, 5) < .34 && Math.abs(x) < 18) ? '#f8e8cb' : '#674c45'); st(x, 93, '#dfbd93'); st(x, 94, '#674c45'); if (x % 3 === 0) st(x, 85, '#dfbd93'); }
// Clock storey: four corner towers of brown stone and a gold mosaic frame.
const CY = 73;
for (let y = 59; y < 86; y++) for (let x = -18; x <= 18; x++) { const n = Math.abs(x); st(x, y, n > 13 ? (x < 0 ? (n === 18 ? '#dfbd93' : n === 14 ? '#8a6654' : '#c9a27b') : (n === 18 ? '#674c45' : n === 14 ? '#c9a27b' : '#ad8566')) : ((x + y) & 1) ? '#e6b96c' : '#c69654'); if (n > 14 && n < 18 && (y - 62) % 8 < 4) st(x, y, n === 16 ? '#674c45' : x < 0 ? '#ad8566' : '#8a6654'); }
for (let a = -13; a <= 13; a++) for (const [x, y] of [[a, CY - 13], [a, CY + 13], [-13, CY + a], [13, CY + a]]) st(x, y, (a & 1) ? '#c69654' : '#f8d793');
// By day the dial is white, with dark strokes for the hours.
const face = (cx, cy, R) => { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d > R + .35) continue; let c = d > R - .7 ? '#94682f' : '#ffffff'; st(cx + x, cy + y, c); } };
face(0, CY, 11);
for (const [a, b] of [[0, 7], [0, 8], [0, 9], [7, 0], [8, 0], [9, 0], [4, 7], [4, 8], [3, 6], [7, 4], [8, 4], [6, 3]]) for (const u of [-1, 1]) for (const v of [-1, 1]) st(a * u, CY + b * v, '#473a3e');
// The curved panel above each clock carries one word. By day it is dark on white.
for (let x = -14; x <= 14; x++) { const top = Math.round(47 + (x / 14) ** 2 * 7); for (let y = top; y < 60; y++) st(x, y, y === top ? '#f8d793' : y === top + 1 || y === 59 ? '#edd3ad' : '#ffffff'); }
M.sprite(TX - 7, 50, ['............w..', '....w..w....w..', '.....ww..w..w..', '.........w..w..', '..ww..w..w..w..', '.w..w.w..w..w..', '.wwwwwwwww..w..'], { w: '#2c2a36' });
// Corner turrets with gold domes.
for (const [cx, top] of [[-16, 50], [16, 50]]) { for (let y = top + 4; y < 60; y++) for (let x = -2; x <= 2; x++) st(cx + x, y, x < 0 ? '#dfbd93' : x === 0 ? '#c9a27b' : '#8a6654'); for (const [x, y, c] of [[0, -3, '#f8d793'], [0, -2, '#e6b96c'], [-1, 0, '#fff0c8'], [0, 0, '#f8d793'], [1, 0, '#c69654'], [-2, 1, '#fff0c8'], [-1, 1, '#f8d793'], [0, 1, '#e6b96c'], [1, 1, '#c69654'], [2, 1, '#94682f'], [-2, 2, '#f8d793'], [-1, 2, '#e6b96c'], [0, 2, '#c69654'], [1, 2, '#c69654'], [2, 2, '#94682f'], [-1, 3, '#94682f'], [0, 3, '#94682f'], [1, 3, '#674c45'], [0, -1, '#f8d793']]) st(cx + x, top + y, c); }
// Blue-green glass with gold ribs, the gold spire, the crescent.
for (let y = 38; y < 49; y++) { const t = (y - 38) / 10, hw = Math.round(3 + 4.2 * Math.sin(Math.min(1, t * 1.15) * 1.9)); for (let x = -hw; x <= hw; x++) st(x, y, y === 43 || x === 0 && y < 43 ? '#e6b96c' : ramp(['#1c3847', '#2b5764', '#3f7b82', '#64a29f', '#9ccbc0', '#eceee8'], .9 - (x + hw) / (2 * hw + 1) * .95 + ((x + y) & 1 ? .08 : -.08), TX + x, y, .3)); }
for (let y = 13; y < 38; y++) { const hw = y < 17 ? 0 : y < 24 ? 1 : y < 35 ? 1.6 : 3; for (let x = -Math.round(hw); x <= Math.round(hw); x++) st(x, y, y === 17 || y === 24 || y === 30 || y === 35 ? '#fff0c8' : x < 0 ? '#f8d793' : x === 0 ? '#e6b96c' : '#94682f'); }
for (const y of [24, 35]) { st(-3, y, '#f8d793'); st(3, y, '#94682f'); }
M.sprite(TX - 4, 4, ['.g.....d.', 'g.......d', 'gg.....dd', 'lgg...ddd', '.lggdddd.', '..lgggd..', '....l....', '....g....', '....g....'], { l: '#fff0c8', g: '#f8d793', d: '#c69654' });

/* ---------- Podium and the hotel on the plaza ---------- */
for (let x = -28; x <= 66; x++) for (let y = 228; y <= BASE + 2; y++) { const a = (x + 28) % 6, j = (y - 228) % 9, open = a > 1 && j > 3 - (a === 3 || a === 4 ? 1 : 0) && j < 8, sun = sunny(x, y, 1318, 0), cols = sun ? SAND : DUSK; M.putz(TX + x, y, TZ - 20, y === 228 ? (sun ? '#fff8e8' : '#cdc0b6') : j === 0 ? ramp(cols, .85, x, y, .3) : open ? (j < 5 ? (sun ? '#473a3e' : '#2c2a36') : a === 5 && sun ? '#ad8566' : sun ? '#2b5764' : '#1c3847') : ramp(cols, .62, TX + x, y, .3)); }
for (let x = -68; x <= -25; x++) for (let y = 196; y <= BASE + 4; y++) { const side = x > -33, j = y - 196, wx = (x + 68) % 3, wy = j % 4, sun = sunny(x, y, 1262, side ? 1 : 0), cols = sun ? SAND : DUSK, v = sun ? .66 : .6; M.putz(TX + x, y, TZ - 60, j < 2 ? (side ? '#ab9f9e' : j ? '#f8e8cb' : '#fff8e8') : j === 3 ? ramp(cols, v - .25, x, y, .3) : wx === 1 && wy > 1 && j > 4 ? (sun ? (wy === 2 ? '#3f7b82' : '#64a29f') : '#2b5764') : ramp(cols, v + (x === -68 ? .2 : 0), TX + x, y, .3)); }

/* ---------- The Haram: white and grey marble ---------- */
const WHITE = ['#8da0ae', '#b1bfc7', '#d2dad9', '#eceee8', '#ffffff'], ARCH = ['#473a3e', '#674c45', '#8a6654', '#ad8566'];
const onWall = (sx, y, z) => reach(town, C.X(sx, z), C.Y(y, z), z - 2.5, 3, 260, 1.02);
const hall = (sx0, sx1, z, y0, y1, bay, storeys) => { // a marble front with rows of pointed arches, dark inside
  const top = Math.round(C.sy(y1, z)), bot = Math.round(C.sy(y0, z)), hgt = Math.floor((bot - top - 3) / storeys);
  for (let x = sx0; x <= sx1; x++) for (let y = top; y <= bot; y++) {
    const j = y - top, sun = onWall(x, Math.max(y, top + 1), z), v = sun ? .78 : .22; let c;
    if (j === 0) c = (x - sx0) % 3 ? '#ffffff' : null; else if (j === 1) c = '#ffffff'; else if (j === 2) c = sun ? '#b1bfc7' : '#8da0ae';
    else {
      const k = (j - 3) % hgt, a = (x - sx0) % bay, m = Math.abs(a - bay / 2 + .5), open = m < bay / 2 - 1 && k > (m < 1 ? 1 : m < 2 ? 2 : 3) && k < hgt - 1, jamb = open && sun && a - bay / 2 + .5 >= bay / 2 - 2 && k > 4;
      c = k === 0 ? (sun ? '#ffffff' : '#b1bfc7') : jamb ? '#cdc0b6' : open ? ramp(ARCH, .12 + (k / hgt) * .5 - (sun ? 0 : .15), x, y, .3) : ramp(WHITE, v - (a === bay - 1 ? .2 : 0) + (k / hgt) * .12, x, y, .4);
    }
    if (c) M.putz(x, y, z, c);
  }
};
const dome = (sx, y, r, z) => { for (let j = 0; j <= r; j++) { const hw = Math.round(Math.sqrt(Math.max(0, r * r - (r - j) ** 2)) * 1.02); for (let i = -hw; i <= hw; i++) M.putz(sx + i, y - r + j, z, ramp(WHITE, 1.1 - (i + hw) / (2 * hw + 1) * .85 - j / r * .22, sx + i, y - r + j, .3)); } M.putz(sx, y - r - 1, z, '#e6b96c'); M.putz(sx, y - r - 2, z, '#c69654'); };
const minaret = (sx, z, up, y0 = 0) => {
  const top = Math.round(C.sy(up, z)), foot = Math.round(C.sy(y0, z)), h = foot - top, w = up / z > .1 ? 2 : 1, lit = (x, w) => ['#ffffff', '#ffffff', '#eceee8', '#b1bfc7', '#8da0ae'][w > 1 ? x + 2 : w ? [0, 2, 4][x + 1] : 1];
  for (let y = top; y <= foot; y++) {
    const t = (y - top) / h; if (t < .08) { M.putz(sx, y, z, t < .035 ? '#f8d793' : '#c69654'); continue; }
    const hw = t < .14 ? (w > 1 ? 1 : 0) : t < .3 ? w - 1 : t < .62 ? w : w + (t > .9 ? 1 : 0);
    for (let x = -hw; x <= hw; x++) M.putz(sx + x, y, z, hw > 2 ? ['#ffffff', '#ffffff', '#ffffff', '#eceee8', '#d2dad9', '#b1bfc7', '#8da0ae'][x + 3] : lit(x, hw));
  }
  // Two galleries, each with a shadow under its floor.
  for (const t of [.3, .62]) { const y = Math.round(top + h * t), g = w + 2; for (let x = -g; x <= g; x++) { M.putz(sx + x, y, z, x < g - 1 ? '#ffffff' : '#b1bfc7'); if (Math.abs(x) < g) { M.putz(sx + x, y - 1, z, x < 1 ? '#eceee8' : '#8da0ae'); M.putz(sx + x, y + 1, z, x < 1 ? '#b1bfc7' : '#6b6a7a'); } if (Math.abs(x) < w + 1) M.putz(sx + x, y + 2, z, x < 1 ? '#8da0ae' : '#6b6a7a'); } }
};
// Roofs behind, then the front.
for (let y = 246; y < 262; y++) for (let x = 96; x < 566; x++) { const z = C.Z(y, 34); if (z < 960 || z > 1290) continue; const X = C.X(x, z), q = ((X - 20) / 150) ** 2 + ((z - 1130) / 62) ** 2, sun = reach(town, X, 34.5, z, 3, 500, 1.02); M.putz(x, y, z, q < 1 ? (q > .7 && z < 1130 ? '#8da0ae' : '#eceee8') : ramp(WHITE, (sun ? .94 : .30) - (((z - 960) % 92) < 14 ? .22 : 0), x, y, .4)); }
MINARETS.slice(0, 4).forEach(a => minaret(...a));
for (const [x, r] of [[222, 4], [236, 4], [250, 4], [352, 5], [372, 5]]) dome(x, 249, r, 1080);
hall(92, 176, 985, 0, 34, 7, 2);
hall(480, 566, 985, 0, 34, 7, 2);
hall(170, 486, 960, 0, 38, 8, 2);
// The gate: three tall pointed arches in a marble front, bronze doors far inside.
{ const z = 945, x0 = 300, top = Math.round(C.sy(50, z)), bot = Math.round(C.sy(0, z)), DOORS = [[10, 5], [28, 7], [46, 5]];
  for (let i = 0; i <= 56; i++) for (let y = top; y <= bot; y++) {
    const j = y - top, sun = onWall(x0 + i, Math.max(y, top + 1), z); let c = j === 0 ? (i % 4 < 3 ? '#ffffff' : null) : j === 1 ? '#ffffff' : j === 2 ? '#8da0ae' : j === 3 ? '#eceee8' : i === 0 ? '#ffffff' : i === 56 ? '#8da0ae' : sun ? '#eceee8' : '#b1bfc7';
    for (const [cx, hw] of DOORS) { const d = i - cx, a = Math.abs(d), rise = (hw > 5 ? 5 : 7) + Math.round((a / (hw + 1)) ** 1.8 * 7);
      if (a <= hw + 2 && j > 3) c = a === hw + 2 ? '#b1bfc7' : j < rise - 1 ? '#d2dad9' : c;
      if (a <= hw + 1 && j >= rise - 1) c = '#ffffff';
      if (a <= hw && j >= rise) { const k = j - rise; c = d === hw ? '#cdc0b6' : j > 19 ? (d === 0 ? '#473a3e' : j === 20 ? '#c69654' : '#8a6654') : k < 2 ? '#473a3e' : a % 3 === 2 || j === 14 ? '#94682f' : j < 15 ? '#473a3e' : '#674c45'; } }
    if (c) M.putz(x0 + i, y, z, c);
  } }
dome(328, Math.round(C.sy(50, 945)), 7, 945);
MINARETS.slice(4).forEach(a => minaret(...a));
for (let y = 278; y < 292; y++) for (let x = 84; x < 574; x++) { const z = C.Z(y, 0); if (z > 960) continue; const X = C.X(x, z), sun = reach(town, X, .5, z, 3, 300, 1.02); M.putz(x, y, z, ramp(WHITE, (sun ? .88 : .28) - (((z / 14) | 0) % 2 ? .14 : 0), x, y, .3)); }
// Floodlight masts, off until dusk.
for (const [x, y] of [[108, 236], [164, 238], [210, 240], [262, 239], [398, 239], [446, 240], [492, 238], [548, 236]]) { for (let j = y; j < 279; j++) M.putz(x, j, 950, '#8a838c'); for (let i = -2; i <= 2; i++) M.putz(x + i, y, 949, i < 0 ? '#eceee8' : '#8da0ae'); M.putz(x - 1, y - 1, 949, '#8da0ae'); M.putz(x + 1, y - 1, 949, '#6b6a7a'); }
// Masts on the ridges.
for (const [sx, z] of [[69, 2750], [186, 2500], [563, 3050]]) { const g = Math.round(C.sy(ground((sx - C.cx) * z / C.f, z), z)); for (let j = 0; j <= 13; j++) M.putz(sx, g - j, z, (j >> 1) % 3 === 2 ? '#a85a3c' : '#cdc0b6'); }

// Dusty street trees in the gaps below the Haram, a few palms by its corners.
const tree = (sx, y, r, z) => { for (let j = -r; j <= r * .7; j++) for (let i = -r - 1; i <= r + 1; i++) { if ((i / (r + 1)) ** 2 + (j / r) ** 2 > 1.05 - hash(sx + i, y + j, 3) * .3) continue; M.putz(sx + i, y + j, z, i + j * 1.4 < -r * .5 ? '#8da262' : i - j * .4 < r * .35 ? '#587a4b' : '#245a33'); } };
for (const [sx, y, r] of [[13, 266, 3], [21, 267, 3], [29, 266, 2], [47, 268, 3], [83, 269, 2], [89, 270, 3], [212, 279, 2], [218, 280, 2], [420, 279, 2], [427, 280, 2], [574, 270, 2], [580, 271, 3], [588, 270, 3], [610, 267, 3], [618, 268, 2]]) tree(sx, y, r, 430);

/* ---------- Dust in the air: it thickens with distance and leaves the towers crisp ---------- */
for (let i = 0; i < N; i++) if (M.lit[i] && M.z[i] < 900) { const k = .46 * smooth(430, 640, M.z[i]), c = [206, 180, 148]; M.r[i] += (c[0] - M.r[i]) * k; M.g[i] += (c[1] - M.g[i]) * k; M.b[i] += (c[2] - M.b[i]) * k; } // the lanes below the Haram sit back, so the marble leads
haze(M, z => z === TZ || z === TZ - 20 || z === TZ - 60 || z < 940 ? 0 : .10 * smooth(990, 1000, z) + .78 * (1 - Math.exp(-(z - 1000) / 3300)), (x, y) => mix(S.get(x, Math.min(232, y)) || '#ebe2cb', '#e4d8c4', .45));

/* ---------- Rooftops close by ---------- */
const near = rng(27), row = [];
const DROP = { 392: .112, 318: .134, 250: .163, 194: .198, 152: .238 };
for (const [z, n] of [[392, 15], [318, 12], [250, 10], [194, 8], [152, 6]]) for (let k = 0; k < n; k++) row.push([(k + .5 + near(-.24, .24)) / n * z * 1.14 - z * .565, z + near(-20, 20), near(12, 21), k * 5 + z, DROP[z]]);
row.sort((a, b) => b[1] - a[1]);
// One storey of one bay, by kind of house. L window, D dark glass, F frame, S sill, A air conditioner, R rail, M wooden lattice.
const BAYS = [
  ['.......', '.FFFFF.', '.FLLLF.', '.FLLLF.', '.FLLLF.', '.SSSSS.', '..AAa..'],
  ['.......', '..FFF..', '.FLDLF.', '.FLDLF.', '.FLDLF.', '.SSSSS.', '.......'],
  ['.......', '.LLDLL.', '.LLDLL.', '.LLDLL.', 'RRRRRRR', 'r.r.r.r', 'SSSSSSS'],
  ['..MMM..', '.MMMMM.', '.MLMLM.', '.MMMMM.', '.MLMLM.', '.MMMMM.', '..SSS..'],
  ['.......', '..FFF..', '..FLF..', '..FLF..', '..FLF..', '..FSF..', '.......'],
];
const SMALL = [['.....', '.LLL.', '.LLL.', '.SSS.', '..A..'], ['.....', '.LDL.', '.LDL.', 'RRRRR', '.....'], ['.....', '.MMM.', '.MLM.', '.MMM.', '.....'], ['.....', '..L..', '..L..', '..S..', '.....']];
const quarter = (seed, base, z, h) => {
  const set = C.f / z > 2.2 ? BAYS : SMALL, bay = set[seed % set.length], n = bay.length, plain = set[(seed * 3 + 1) % set.length], tone = hash(seed, 5);
  return face => {
    if (face === 'roof') return (x, y, q) => times(base, .90 + fbm(q.X * .5, q.z * .5, seed, 2) * .12);
    return (ix, iy, q) => {
      if (iy === 0) return times(base, 1.14); if (iy === 1) return times(base, 1.02); if (iy === 2) return times(base, .7);
      const pad = (q.width % n) >> 1, a = ix - pad, b = iy - 4, cx = Math.floor(a / n), cy = Math.floor(b / n), inside = a >= 0 && b >= 0 && a < Math.floor(q.width / n) * n;
      const street = 1 - .34 * smooth(6, 40, h - q.Y); // less sky reaches the lower floors
      const wall = times(base, street * (.95 + .08 * fbm(ix * .3, iy * .18, seed, 2)) * (b >= 0 && (b % n) === 0 && tone < .4 ? .86 : 1));
      if (!inside) return wall;
      const id = hash(cx + face.length * 9, cy, seed), k = (id > .62 && tone > .5 ? plain : bay)[b - cy * n][a - cx * n], first = b - cy * n < 3;
      if (id < .05 || k === '.') return wall;
      switch (k) {
        case 'L': return { c: id > .86 ? (first ? '#8a838c' : '#ab9f9e') : first ? '#2b5764' : '#1c3847', crisp: 1, glow: 1 }; // some have a curtain drawn
        case 'D': return { c: '#1c3847', crisp: 1, glow: 1 };
        case 'F': return times(base, 1.12 * street);
        case 'S': return times(base, 1.2 * street);
        case 'A': return times('#f2f2ea', street); case 'a': return times('#9aa0a2', street);
        case 'R': return times('#efeadd', street); case 'r': return times('#77716c', street);
        case 'M': return times('#8a5a42', street * (b % 2 ? 1.1 : .9));
      }
      return wall;
    };
  };
};
const roofs = chart(-270, 270, 100, 440, .5), extras = [];
for (const [x, z, w, k, drop] of row) {
  const side = Math.min(1, Math.abs(x) / (z * .5)), h = C.y - z * (drop - .022 * side * side + near(-.007, .007)), base = PLASTER[(k * 7 + 3) % PLASTER.length], yaw = near(-.34, .34), d = w * near(.8, 1.15);
  const put = (a, b, ww, dd, y0, y1, paint) => { const [X, Z] = at(a, b); block(F, C, X, Z, ww, dd, y0, y1, yaw, paint); roofs.stamp(X, Z, ww, dd, yaw, y1); };
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + a * c - b * s, z + a * s + b * c], m = C.f / z;
  put(0, 0, w, d, h - 90, h, quarter(k * 3 + 1, base, z, h));
  // Every roof here has a parapet, a stair room, white water tanks, a dish.
  const plain = (b, door) => f => f === 'roof' ? () => times(b, 1.06) : (ix, iy, i) => iy === 0 ? times(b, 1.14) : door && f === 'front' && ix > 1 && ix < 5 && iy > 2 ? '#4f5a66' : times(b, 1);
  for (const [a, b, ww, dd] of [[0, d / 2 - .3, w, .6], [-w / 2 + .3, 0, .6, d], [w / 2 - .3, 0, .6, d]]) put(a, b, ww, dd, h, h + 1.1, plain(base));
  const stair = near(-.28, .28); if (near() < .8) put(w * stair, d * .2, w * .32, d * .3, h, h + 2.9, plain(times(base, 1.04), 1));
  for (let t = 0, n = 1 + near(3.4) | 0; t < n; t++) put(w * (stair > 0 ? -.36 : .12) + t * 2.6, d * near(-.25, .1), 1.9, 1.6, h + .6, h + 2.4, f => f === 'roof' ? () => '#ffffff' : (ix, iy) => iy % 4 === 3 ? '#c9ccc8' : '#f6f6f0');
  if (near() < .65) { const [a, b] = at(w * near(-.35, .35), -d * .38); extras.push([Math.round(C.sx(a, b)), Math.round(C.sy(h, b)), Math.max(1, Math.round(.62 * m)), b]); }
  // The night painting hangs lamps here. Skip the same numbers so both hours build the same street.
  if (near() < .7) { near(); near(); near(); near(); } near();
}
relight(F, C, {
  ambient: (nx, ny) => { const up = clamp(ny * .5 + .5); return [.42 + .05 * up, .45 + .07 * up, .54 + .10 * up]; },
  sun: { d: SUN, c: [.93, .81, .60], shade: (x, y, z) => reach(roofs, x, y, z, 1, 130, 1.02) },
});
for (const [sx, sy, r, b] of extras) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + .5) F.putz(sx + i, sy - r - 1 + j, b - 1, i + j < 0 ? '#ffffff' : i + j < r ? '#d2dad9' : '#8da0ae'); F.putz(sx, sy - 1, b - 1, '#6b6a7a'); F.putz(sx, sy, b - 1, '#6b6a7a'); F.putz(sx + 1, sy - r - 2, b - 2, '#473a3e'); }
// A neighbourhood mosque among the roofs.
const local = (sx, foot, h) => { for (let j = 0; j <= h; j++) { const t = j / h, w = t < .5 ? 2 : t < .82 ? 1 : 0; for (let x = -w; x <= w; x++) F.put(sx + x, foot - j, w === 2 ? ['#fff8e8', '#fff8e8', '#f8e8cb', '#cdc0b6', '#ab9f9e'][x + 2] : w ? ['#fff8e8', '#f8e8cb', '#ab9f9e'][x + 1] : '#f8e8cb'); } for (const t of [.5, .82]) for (let x = -3; x <= 3; x++) { F.put(sx + x, foot - Math.round(h * t), x < 2 ? '#fff8e8' : '#cdc0b6'); if (Math.abs(x) < 3) { F.put(sx + x, foot - Math.round(h * t) - 1, x < 1 ? '#edd3ad' : '#ab9f9e'); F.put(sx + x, foot - Math.round(h * t) + 1, x < 1 ? '#ab9f9e' : '#6b6a7a'); } } for (const [y, c] of [[1, '#c69654'], [2, '#e6b96c'], [3, '#f8d793'], [4, '#c69654']]) F.put(sx, foot - h - y, c); };
local(70, 322, 72);
local(566, 330, 66);
// A few signs of life: washing out to dry, plants in tubs, pigeons on the parapets and in the air.
const washing = (x, y, w, cloths) => { for (const i of [0, w]) for (let j = 0; j < 7; j++) F.put(x + i, y - j, '#5d545f'); for (let i = 1; i < w; i++) F.put(x + i, y - 6 + (i > 3 && i < w - 3 ? 1 : 0), '#7c6b6c'); for (const [i, cw, ch, a, b] of cloths) for (let q = 0; q < cw; q++) for (let j = 0; j < ch; j++) F.put(x + i + q, y - 5 + j + (i > 3 ? 0 : -1), q === cw - 1 ? b : a, SWAY(30)); };
washing(541, 331, 21, [[2, 3, 4, '#ffffff', '#b1bfc7'], [6, 2, 3, '#5ba5d9', '#4798d3'], [9, 4, 4, '#ffffff', '#b1bfc7'], [14, 2, 4, '#a85a3c', '#7a3e30'], [17, 3, 3, '#edd3ad', '#c9a27b']]);
washing(52, 357, 17, [[2, 4, 4, '#ffffff', '#b1bfc7'], [7, 2, 4, '#8da262', '#587a4b'], [10, 4, 3, '#ffffff', '#b1bfc7']]);
const tub = (x, y, h) => { F.rect(x, y - 1, 3, 2, '#a85a3c'); F.put(x + 2, y - 1, '#7a3e30'); F.put(x + 2, y, '#7a3e30'); for (let j = 0; j < h; j++) for (let i = -1; i < 4; i++) if (hash(x + i, j, 5) < .78 - (i < 0 || i > 2 ? .35 : 0)) F.put(x + i, y - 2 - j, i < 1 ? '#8da262' : i < 2 ? '#587a4b' : '#245a33', SWAY(25)); };
tub(153, 357, 4); tub(158, 358, 3); tub(577, 332, 4); tub(582, 333, 3); tub(480, 341, 3); tub(30, 334, 3); tub(222, 341, 3); tub(384, 353, 3); tub(389, 354, 4);
const perched = (x, y, left) => { F.put(x, y, '#6b6a7a'); F.put(x + 1, y, '#6b6a7a'); F.put(x + (left ? 0 : 1), y - 1, '#4f5468'); F.put(x + (left ? 2 : -1), y, '#ab9f9e'); };
for (const [x, y, left] of [[173, 296, 1], [178, 296, 0], [186, 296, 1], [190, 296, 1], [398, 299, 0], [403, 299, 1], [409, 299, 1]]) perched(x, y, left);
const flying = (x, y, pose, big) => { const up = pose === 0 ? [[-1, -1], [1, -1]] : pose === 1 ? [[-1, 0], [1, 0]] : [[-1, 1], [1, 1]]; K.put(x, y, '#4f5468'); up.forEach(([i, j], k) => { K.put(x + i, y + j, k ? '#6b6a7a' : '#eceee8'); if (big) K.put(x + i * 2, y + j * 2 - (pose === 1 ? 1 : 0), k ? '#6b6a7a' : '#ffffff'); }); if (big) K.put(x + 1, y + (pose === 2 ? 0 : 1), '#8a838c'); };
[[446, 101, 0, 1], [454, 97, 1, 1], [460, 105, 2, 1], [467, 99, 0, 1], [452, 109, 1, 0], [473, 108, 0, 0], [480, 102, 2, 1], [466, 113, 0, 0], [487, 110, 1, 0], [494, 104, 0, 0], [440, 107, 2, 0], [502, 112, 1, 0]].forEach(a => flying(...a));

print(resolve([S, K, M, F], PALETTE, { seam: .8 }), 'colours');
save(arguments[0] + '/makkah-day', [S, K, M, F]);

/* ---------- What the devices stand on: the same star-inlaid marble, in the sun ---------- */
ledge('makkah-day', ['#8fa3ad', '#aebfc6', '#c8d5d9', '#dbe5e7', '#e8f1f2', '#f4f8f7', '#ffffff', '#94682f', '#c69654', '#e6b96c', '#f8d793', '#fff0c8', '#f0dcb2', '#5f8d92', '#86b0b0', '#b4d0cd'],
  (X, z, x, y) => {
    const w = .52, d = .40, star = (px, py) => { const q = LC.Z(py, 0), k = LC.X(px, q), a = Math.abs(k / w - Math.round(k / w)) * w, v = (q - LZ + .10) / d, b = Math.abs(v - Math.round(v)) * d; return Math.min(Math.max(a, b), (a + b) / 1.414) < .088; };
    const u = X / w, v = (z - LZ + .10) / d, sun = Math.max(0, 1 - Math.hypot((x - 150) / 330, (y - 30) / 90)) * .16, slab = hash(Math.floor(u), Math.floor(v), 6) * .14, vein = Math.abs(fbm(X * 3.1, z * 2.6, 5, 5) - .5), tone = .62 + (y / LEDGE.lip) * .16 + sun;
    if (star(x, y)) { if (!star(x - 1, y) || !star(x + 1, y) || !star(x, y - 1) || !star(x, y + 1)) return '#e6b96c'; const a = offJoint(u, w) + offJoint(v, d); return a < .035 ? '#e6b96c' : grade([[0, '#5f8d92'], [1, '#b4d0cd']], tone - .30); }
    if (offJoint(u, w) < .5 * Math.max(z, Math.abs(X) * z) / LC.f || offJoint(v, d) < .5 * z * z / LC.f) return '#f0dcb2';
    return grade([[0, '#aebfc6'], [.3, '#c8d5d9'], [.55, '#dbe5e7'], [.75, '#f4f8f7'], [1, '#ffffff']], tone + slab - (vein < .006 ? .30 : vein < .014 ? .12 : 0) - .12 - .10 * smooth(.45, .75, fbm(X * 1.3, z * 1.1, 14, 3)));
  }, ['#ffffff', '#fff0c8', '#e6b96c', '#c69654', '#8fa3ad'],
  (x, j) => { // carved limestone: a band of pointed niches
    const a = Math.abs((x % 16) - 7.5), top = 4 + a * .55 + (a > 5 ? 9 : 0); if (j < 2) return '#f4f8f7'; if (j === 2) return '#aebfc6'; if (j < 26 && a < 6.5) return j < top + 1 ? '#dbe5e7' : j < top + 2.5 ? '#aebfc6' : j > 23 ? '#f4f8f7' : '#c8d5d9'; return j === 26 ? '#c8d5d9' : (j - 27) % 9 === 0 || (x + ((j - 27) / 9 | 0) * 13) % 27 === 0 ? '#c8d5d9' : '#e8f1f2'; });
