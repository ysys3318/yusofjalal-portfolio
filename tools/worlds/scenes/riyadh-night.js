// Riyadh after dark, looking north up Olaya from the same roof as riyadh-day. No moon: the city lights its own dust.
// Kingdom Centre's opening is rimmed in blue, Al Faisaliah carries a gold lantern, and King Fahd Road runs white one way and red the other.
/* ---------- The lie of the land. riyadh-day and riyadh-night share this part line for line ---------- */
const C = camera({ f: 760, cx: 190, hy: 226, y: 52 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = F.seam = .01; // flat clusters on walls and roofs, no dither
const HZ = 226;
const at = (x, z) => (x - C.cx) * z / C.f; // which world X sits under a painting x at distance z

// Everything with a height goes into one list, back to front, and into a map of heights that shadows are cast from.
const boxes = [], CELL = 1.5, MX = -330, MZ = 230, MW = 860, MD = 1100, tall = new Float32Array(MW * MD);
const box = (x, z, w, d, y0, y1, kind, id = 0, base) => {
  boxes.push({ x, z, w, d, y0, y1, kind, id, base });
  for (let j = Math.floor((z - d / 2 - MZ) / CELL); j <= (z + d / 2 - MZ) / CELL; j++) for (let i = Math.floor((x - w / 2 - MX) / CELL); i <= (x + w / 2 - MX) / CELL; i++) if (i >= 0 && j >= 0 && i < MW && j < MD) tall[j * MW + i] = Math.max(tall[j * MW + i], y1);
};
// Streets: King Fahd Road runs away from us to the vanishing point. Side streets keep to its grid.
const ROAD = [95, 185], lot = 62, row = 118;
const street = (x, z) => { // 0 plot, 1 side street, 2 kerb or planting, 3 King Fahd Road
  if (x > ROAD[0] && x < ROAD[1]) { const r = x - ROAD[0]; return (r > 9 && r < 12) || (r > 41 && r < 50) || (r > 78 && r < 81) ? 2 : 3; }
  const a = x < 95 ? ((86 - x) % lot + lot) % lot : (x - 185) % 74, b = ((z - 250) % row + row) % row;
  return a < 9 || b < 9 ? 1 : a < 10.5 || b < 10.5 ? 2 : 0;
};
const LIB = { x0: 212, x1: 334, z0: 418, z1: 560, h: 23 }; // King Fahad National Library
const homes = rng(19), trees = [], palms = [];
const inFrame = (x, z, w) => C.sx(x + w, z) > -12 && C.sx(x - w, z) < W + 12;
// West of the road: villas, two to a block, each with a stair room and water tanks on a flat roof.
for (let j = 0; j < 26; j++) for (let k = 0; k < 24; k++) for (let n = 0; n < 5; n++) for (let side = 0; side < 2; side++) {
  const x = 86 - k * lot - 10.5 - 12.6 - side * 25.4, z = 250 + j * row + 11 + 10.6 + n * 21, id = j * 971 + k * 53 + n * 7 + side;
  if (!inFrame(x, z, 14)) { homes(); continue; }
  const q = homes(), w = homes(17, 22), d = homes(14, 18), big = k === 0 && side === 0, h = big ? homes(13, 21) : homes(7.6, 11.4);
  if (q < .055 && !big) { for (let t = 0; t < 5; t++) trees.push([x + homes(-9, 9), z + homes(-8, 8), homes(3, 5)]); continue; }
  if (Math.abs(x + 62) < 24 && Math.abs(z - 520) < 26) continue; // the mosque's plot
  const dx = homes(-1.5, 1.5); if (z > 820) { if (n % 2 === 0) box(x + dx, z + 9, 24, n === 4 ? 17 : 38, 0, h, 'house', id); if (homes() < .12) trees.push([x + 13, z, homes(3, 5)]); continue; }
  box(x + dx, z, w, d, 0, h, 'house', id);
  if (z < 1500) { const a = homes(-.28, .28) * w, b = homes(-.1, .28) * d; box(x + dx + a, z + b, w * homes(.28, .42), d * homes(.3, .42), h, h + 3, 'stair', id); }
  if (z < 760) for (let t = 0, m = 1 + homes(2.6) | 0; t < m; t++) box(x + dx + homes(-.38, .38) * w, z + homes(-.36, -.1) * d, 2, 1.7, h, h + 1.9, 'tank', id);
  if (homes() < .34) trees.push([x + homes(-11, 11), z - d / 2 - 1.5, homes(2, 3.6)]);
  if (homes() < .2) palms.push([x + homes(-11, 11), z - d / 2 - 2.5, homes(7, 10)]);
}
// East of it: offices and flats, taller along the avenue, with the library's plot and the big towers' plots left open.
const keep = [[LIB.x0 - 8, 470, LIB.z0 - 90, LIB.z1 + 12], [300, 420, 740, 840], [385, 470, 820, 960], [235, 325, 770, 870], [255, 355, 1150, 1300], [200, 262, 1040, 1150]];
for (let j = 0; j < 26; j++) for (let k = 0; k < 24; k++) for (let n = 0; n < 4; n++) for (let side = 0; side < 2; side++) {
  const x = 185 + k * 74 + 11 + 15.5 + side * 32, z = 250 + j * row + 12 + 12 + n * 26.5, id = 4000 + j * 977 + k * 59 + n * 11 + side, w = homes(22, 29), d = homes(18, 24), q = homes(), r = homes(), s = homes();
  if (!inFrame(x, z, 20) || keep.some(([a, b, c, e]) => x + w / 2 > a && x - w / 2 < b && z + d / 2 > c && z - d / 2 < e)) continue;
  const front = k === 0 && side === 0, h = z < 800 && k > 1 ? 9 + q * 9 : front ? 16 + q * 26 : k < 5 ? 11 + q * q * 26 : 8 + q * 7;
  if (r < .07) { for (let t = 0; t < 4; t++) trees.push([x + homes(-10, 10), z + homes(-9, 9), homes(3, 5)]); continue; }
  box(x, z, w, d, 0, h, h > 14 ? 'flats' : 'house', id);
  if (z < 1500) { box(x + (s - .5) * w * .4, z + d * .12, w * .34, d * .4, h, h + 3.4, 'stair', id); if (z < 900) box(x - w * .3, z - d * .2, 3, 2.6, h, h + 2, 'tank', id); }
}
// Beyond two kilometres the city is a flat carpet of roofs.
for (let z = 3300; z < 9500; z *= 1.045) for (let x = at(-20, z); x < at(660, z); x += homes(40, 95)) { const h = homes() < .05 ? homes(24, 44) : homes(7, 17); box(x, z + homes(-60, 60), homes(26, 70), 60, 0, h, 'far', boxes.length); }
// One row of palms down the middle of the avenue, another along the far kerb.
for (let z = 262; z < 2200; z += z < 900 ? 15 : 30) { palms.push([140.5, z, 8.6 + homes(1.8)]); if (z > 300) palms.push([175, z + 7, 7.4 + homes(1.6)]); }
boxes.sort((a, b) => b.z - b.d / 2 - a.z + a.d / 2);

/* The big buildings, measured from photographs and drawn on whole pixels. Each calls ink(part, details) for its colour. */
const plot = (x, y, z, c) => { if (c) M.putz(x, y, z, veil(c.c || c, z, y), c.fx, c.crisp ?? 1); }; // veil() is the air in front of it
const curve = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
// Kingdom Centre, 302 m. The opening faces us square on, because it looks south to Al Faisaliah and north to the desert.
const KC = { x0: 356, x1: 403, top: 71, foot: 258, z: 1226, tip: 128 };
const kingdom = ink => {
  const { x0, x1, top, foot, z, tip } = KC, mid = (x0 + x1) / 2;
  const half = (y, wide, low, high) => y < high || y > low ? -1 : wide * ((low - y) / (low - high)) ** .60; // an upside-down arch
  for (let y = top; y <= foot; y++) for (let x = x0; x <= x1; x++) {
    const n = Math.abs(x - mid), sag = y - top - (n < 16 ? 1 : 0), hole = half(y, 18.6, tip, top + 5), rim = half(y, 21.6, tip + 9, top + 3);
    if (y === top && n < 21) continue; // the roof line dips between its two horns
    if (n <= hole && !(y < top + 8 && n > 17)) continue;
    const u = (x - x0) / (x1 - x0), v = (y - top) / (foot - top);
    if (y < top + 5) plot(x, y, z, ink('bridge', { x, y, u, v, j: y - top, n }));
    else if (n <= rim) plot(x, y, z, ink('rim', { x, y, u, v, n, side: x < mid ? 0 : 1, k: (n - Math.max(0, hole)) / Math.max(1, rim - Math.max(0, hole)), low: smooth(tip - 12, tip + 6, y) }));
    else plot(x, y, z, ink(x === x0 || x === x1 ? 'edge' : 'glass', { x, y, u, v, j: y - top, i: x - x0 }));
  }
};
// Al Faisaliah, 267 m, seen on its corner: four legs that meet at the top, a glass ball held between them.
const AF = { x: 556, top: 41, foot: 271, z: 884, hw: 27, ball: [557, 106, 10.6] };
const LEGS = [[0, 0], [.03, .02], [.08, .11], [.15, .24], [.23, .37], [.33, .575], [.40, .69], [.5, .81], [.61, .90], [.79, .97], [1, 1]];
const faisaliah = ink => {
  const { x: cx, top, foot, z, hw, ball: [bx, by, br] } = AF, H0 = foot - top;
  for (let j = -6; j < 3; j++) plot(cx, top + j, z, ink('mast', { j }));
  for (let y = top + 2; y <= foot; y++) {
    const t = (y - top) / H0, w = curve(LEGS, t) * hw, l = Math.round(cx - w), r = Math.round(cx + w), ridge = cx + 1;
    for (let x = l; x <= r; x++) {
      const face = x < ridge ? 0 : 1, u = face ? (x - ridge) / Math.max(1, r - ridge) : (x - l) / Math.max(1, ridge - l), q = { x, y, t, face, u, j: y - top, lit: face ? 0 : 1 };
      if (x === l || x === r || (x === ridge && t > .09)) { plot(x, y, z - 2, ink('leg', { ...q, which: x === l ? 0 : x === r ? 2 : 1 })); continue; }
      if (t < .095) { plot(x, y, z, ink('lantern', q)); continue; }
      const d = Math.hypot(x - bx, y - by); if (d <= br) { plot(x, y, z, ink('ball', { ...q, dx: (x - bx) / br, dy: (y - by) / br, d: d / br })); continue; }
      if (t < .225) { const f = (y - top - 25) % 6; if (f === 0 || f === 1) plot(x, y, z, ink('deck', { ...q, f })); else if (Math.abs(x - cx) < 2) plot(x, y, z, ink('core', q)); continue; }
      if (t < .335) continue; // open air around the ball
      if (t < .392) { plot(x, y, z, ink('stone', q)); continue; }
      const k = [.392, .580, .786].findIndex(a => t >= a && t < a + .034);
      if (k >= 0) { const m = (y - top) / H0 - [.392, .580, .786][k], h = m / .034, slope = Math.abs(u - .5) * 2; plot(x, y, z, ink(h < .15 || h > .86 || Math.abs(slope - h) < .17 ? 'brace' : 'gap', { ...q, h })); continue; }
      plot(x, y, z, ink('floor', { ...q, f: (y - top) % 3, n: (y - top) / 3 | 0 }));
    }
  }
};
// A flat-sided tower: left face, right face, both to the pixel. roof(i) lifts or lowers the top.
const slab = (name, x0, x1, fold, top, foot, z, ink, roof = () => 0) => {
  for (let x = x0; x <= x1; x++) { const t = Math.round(top + roof(x - x0)); for (let y = t; y <= foot; y++) { const face = x >= fold ? 1 : 0; plot(x, y, z, ink(name, { x, y, face, i: face ? x - fold : x - x0, j: y - t, u: face ? (x - fold) / Math.max(1, x1 - fold) : (x - x0) / Math.max(1, fold - x0), v: (y - t) / (foot - t), w: x1 - x0, last: x === x1 || x === x0 })); } }
};
// Al Anoud: a swordfish's curved back on the left, cross-braced glass on the right.
const anoud = ink => { const x1 = 463, top = 132, foot = 274, z = 830; for (let y = top; y <= foot; y++) { const t = (y - top) / (foot - top), w = Math.max(1, Math.round(29 * (1 - (1 - t) ** 2))), l = x1 - w; for (let x = l; x <= x1; x++) { const a = x - l, bay = (y - top) % 19, wide = Math.min(w, 15), c = x1 - x, k = c / wide; plot(x, y, z, ink('fin', { x, y, t, a, c, back: a < 2, spine: a >= 2 && a < 4, rib: c > wide, brace: c <= wide && (bay === 0 || Math.abs(bay / 19 - k) < .055 || Math.abs(1 - bay / 19 - k) < .055), edge: c === 0 })); } } };
const others = ink => {
  // King Abdullah Financial District, about 9 km off: PIF Tower's cut crystal, the split CMA tower beside it.
  const kz = 5067, kf = 234; [[84, 5, 13], [95, 6, 15], [103, 7, 11], [113, 8, 18], [122, 6, 12], [131, 9, 17], [142, 8, 13], [196, 9, 20], [206, 5, 12], [212, 6, 16], [219, 4, 9]].forEach(([x, w, h], k) => slab('kafd', x, x + w - 1, x + Math.ceil(w * .6), HZ - h, kf, kz + 60 + k, ink));
  slab('cma', 153, 162, 159, HZ - 36, kf, kz + 20, ink, i => i > 5 ? 9 : i * .5); slab('kafd', 163, 169, 167, HZ - 25, kf, kz + 10, ink, i => i * .6);
  for (let y = HZ - 49; y <= kf; y++) { const t = (y - HZ + 49) / 57, w = 3.6 + .5 * Math.sin(t * 9.4 + 4.4) - (t < .05 ? .6 : 0), l = Math.round(177.5 - w), r = Math.round(177.5 + w); for (let x = l; x <= r; x++) plot(x, y, kz, ink('pif', { x, y, t, a: x - l, w: r - l, cut: Math.abs(x - 178.5 - 1.5 * Math.sin(t * 9.4 + 1)) < .6, last: x === r })); }
  slab('kafd', 171, 183, 178, HZ - 17, kf, kz - 20, ink);
  // Along the avenue: two dark blocks, the twisted Majdoul Tower, the quarter-round bank next to Kingdom Centre.
  slab('dark', 247, 255, 252, 163, 246, 2300, ink); slab('dark', 257, 267, 263, 168, 247, 2250, ink, i => i < 3 ? 4 : 0);
  for (let y = 170; y <= 249; y++) { const t = (y - 170) / 79, sway = Math.sin(t * 4.4 + .6), l = Math.round(279 + 1.6 * sway), r = Math.round(292 + 1.6 * Math.sin(t * 4.4 + 2.2)); for (let x = l; x <= r; x++) plot(x, y, 2050, ink('twist', { x, y, t, u: (x - l) / (r - l), a: (x - l + (y * .28 | 0)) % 3, j: y - 170, last: x === l || x === r })); }
  for (let y = 163; y <= 262; y++) { const t = y - 163, r = Math.round(316 + 36 * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - t / 44) ** 2))); for (let x = 316; x <= Math.min(352, Math.max(317, r)); x++) plot(x, y, 1120, ink('round', { x, y, u: (x - 316) / 36, i: x - 316, j: t, rim: x >= r - 1 && t < 46, last: x === 316 })); }
  for (let y = 153; y < 163; y++) plot(317, y, 1120, ink('mast', { j: y }));
  // Tamkeen Tower, and the green glass office with its stepped stone front, just before Al Faisaliah.
  slab('tamkeen', 476, 508, 492, 116, 264, 1180, ink, i => i > 24 ? -4 : 0); slab('cap', 484, 503, 497, 104, 116, 1179, ink, i => (19 - i) * .28); for (let y = 93; y < 106; y++) plot(500, y, 1178, ink('mast', { j: y }));
  slab('green', 499, 546, 527, 178, 276, 806, ink); slab('steps', 504, 542, 527, 188, 276, 798, ink, i => i < 4 || i > 34 ? 22 : i < 8 || i > 30 ? 10 : 0);
  // White flats east of Olaya Street.
  slab('white', 592, 613, 604, 214, 276, 800, ink); slab('white', 617, 645, 633, 197, 279, 790, ink);
};
// The mosque among the villas: a square minaret, a small dome.
const mosque = ink => {
  const x = -62, z = 520; box(x, z + 4, 24, 22, 0, 8.5, 'house', 77, '#f3e8d2'); block(M, C, x, z + 4, 24, 22, 0, 8.5, 0, face => (ix, iy, q) => face === 'roof' ? '#f3e8d2' : iy === 0 ? '#fff8e6' : iy > 3 && iy < 10 && ix % 5 > 1 && ix % 5 < 4 ? pane(ix, 1, 1, z) : '#efdfc0');
  const cx = Math.round(C.sx(x + 2, z)), foot = Math.round(C.sy(8.5, z)), mx = Math.round(C.sx(x - 9, z - 9)), my = Math.round(C.sy(0, z - 9));
  for (let j = 0; j <= 8; j++) { const w = Math.round(Math.sqrt(64 - (8 - j - .3) ** 2)); for (let i = -w; i <= w; i++) plot(cx + i, foot - 9 + j, z - 5, ink('dome', { u: (i + w) / (2 * w + 1), v: j / 8 })); } plot(cx, foot - 10, z - 5, ink('crescent', {})); plot(cx, foot - 11, z - 5, ink('crescent', {}));
  for (let j = 0; j < 54; j++) { const w = j < 36 ? 3 : j < 47 ? 2 : j < 50 ? 1 : 0; for (let i = -w; i <= w; i++) plot(mx + i, my - j, z - 12, ink('minaret', { u: (i + w) / (2 * w + 1), i, j, w })); }
  for (const j of [36, 47]) for (let i = -4 + (j > 40); i <= 4 - (j > 40); i++) plot(mx + i, my - j, z - 13, ink('gallery', { i, j })); plot(mx, my - 54, z - 12, ink('crescent', {})); plot(mx, my - 55, z - 12, ink('crescent', {}));
};
// A footbridge over the avenue: a covered steel tube on two piers.
const bridge = ink => { const z = 655, y0 = Math.round(C.sy(10.5, z)), x0 = Math.round(C.sx(88, z)), x1 = Math.round(C.sx(194, z)); for (let x = x0; x <= x1; x++) { const u = (x - x0) / (x1 - x0), rise = Math.round(2.2 * Math.sin(Math.PI * u)); for (let j = 0; j < 7; j++) plot(x, y0 - rise + j, z, ink('tube', { x, j, u, k: (x - x0) % 8 })); } for (const X of [90, 140.5, 191]) { const x = Math.round(C.sx(X, z)); for (let y = y0 + 4; y < C.sy(0, z); y++) for (let i = 0; i < 2; i++) plot(x + i, y, z + 1, ink('pier', { i })); } };
/* A roof garden close by, bottom left. Its parapet has the stepped crest and small triangular openings of Najdi houses. */
const terrace = (ink, frond, bark, leaf) => {
  const x1 = 146, y0 = 335;
  for (const [x, h, k] of [[22, 60, 1], [70, 44, 2], [118, 52, 3]]) palm(F, x, y0 + 8, h, 90 + k, frond, bark, 110);
  for (const [cx, w, h, s] of [[46, 22, 11, 1], [96, 20, 9, 2], [3, 14, 12, 3], [138, 10, 10, 4]]) for (let j = -h; j < 4; j++) for (let i = -w; i <= w; i++) { const d = (i / w) ** 2 + (j / h) ** 2, bit = hash((cx + i) >> 1, j >> 1, s); if (d > 1 - bit * .34) continue; F.putz(cx + i, y0 + j, 80, leaf(clamp(.52 - j / h * .42 - i / w * .16 + (bit - .5) * .42 - .3 * (j > 0)), hash((cx + i) / 2 | 0, j / 2 | 0, s + 9) > .93 && j < -1), SWAY(14)); }
  for (let x = 0; x < x1; x++) { const k = x % 12, a = Math.abs(k - 5.5), step = a < 1 ? 5 : a < 2 ? 4 : a < 3 ? 3 : a < 4 ? 2 : a < 5 ? 1 : 0;
    for (let y = y0 - step; y < H; y++) { const j = y - y0, t1 = j - 11, t2 = j - 18, a2 = Math.abs((x + 6) % 12 - 5.5); F.putz(x, y, 70, ink(j < -step + 1 && step ? 'crest' : j < 1 ? 'merlon' : j === 1 || j === 2 ? 'coping' : j === 3 ? 'under' : t1 >= 0 && t1 < 5 && a < t1 * .8 + .6 ? 'hole' : t1 === 5 && a < 4.6 ? 'sill' : t2 >= 0 && t2 < 5 && a2 < t2 * .8 + .6 ? 'hole' : t2 === 5 && a2 < 4.6 ? 'sill' : 'wall', { x, y, j, right: k > 5 })); } }
  for (let x = x1; x < x1 + 5; x++) for (let y = y0 - (x - x1 < 4 ? 1 : 0); y < H; y++) F.putz(x, y, 70, ink('side', { x, y, j: y - y0 }));
};
/* ---------- Walls and roofs. pane() decides what a window looks like at this hour ---------- */
const PLASTER = ['#e6cfa6', '#d9bb8c', '#efdfc0', '#cfae84', '#e9d6b4', '#d6b893', '#f3e8d2', '#c9a47a', '#e2c79c', '#dcc4a4'], OFFICE = ['#efe6d6', '#e2cfae', '#d6b893', '#f1ebe0', '#cdb592', '#dfd6c8'];
const facade = b => {
  const s = C.f / (b.z - b.d / 2), id = b.id, set = b.kind === 'flats' ? OFFICE : PLASTER, base = set[(hash(id, 7) * set.length) | 0], gy = Math.max(2, Math.round(3.5 * s)), gx = Math.max(2, Math.round((b.kind === 'flats' ? 3.3 : 4.4) * s)), type = hash(id, 9);
  if (b.kind === 'tank') return face => (ix, iy, q) => face === 'roof' ? '#fbf6ea' : times('#efe9dc', face === 'front' ? 1.02 - ix / Math.max(2, q.width) * .22 : .9);
  if (b.kind === 'far') return face => (ix, iy, q) => { if (face !== 'roof' && ix % 3 === 1 && iy === 1) { const p = pane(id * 31 + ix, 0, 0, b.z); if (p) return p; } return times(base, face === 'roof' ? 1.05 : .93); };
  const ww = Math.max(1, Math.round((type < .35 ? 1.5 : 1.15) * s)), wh = Math.max(1, Math.round((type > .8 ? 2.4 : 1.6) * s)), near = s > 1.25;
  return face => {
    if (face === 'roof') return (x, y, q) => { // a pale screed roof inside its parapet
      const a = Math.abs(q.X - b.x), c = q.z - b.z, edge = near && (a > b.w / 2 - .6 || c > b.d / 2 - 1.1 || c < -b.d / 2 + .5); return times(base, edge ? 1.12 : b.kind === 'stair' ? 1.02 : .93 + (hash(id, 3) - .5) * .12);
    };
    const fid = face === 'front' ? 0 : 500;
    return (ix, iy, q) => {
      if (iy === 0) return times(base, 1.14); if (near && iy === 1) return times(base, .82);
      if (b.kind === 'stair') return near && face === 'front' && ix > 1 && ix < 2 + s && iy > 2 ? '#6d5a49' : base;
      const cols = Math.max(1, Math.floor((q.width - 2) / gx)), pad = (q.width - cols * gx) >> 1, a = ix - pad, r = iy - (near ? 3 : 1), cx = Math.floor(a / gx), cy = Math.floor(r / gy), u = a - cx * gx - ((gx - ww) >> 1), v = r - cy * gy;
      const band = b.kind === 'flats' && type > .6; // some offices have long strip windows
      if (a >= 0 && r >= 0 && cx < cols && v >= 0 && v < wh && q.height - iy > 1 && (band || (u >= 0 && u < ww)) && hash(cx + fid, cy, id) > (b.kind === 'flats' ? .02 : .2) && (s > .9 || b.kind === 'flats')) return pane(id * 17 + cx * 5 + cy * 131 + fid, v, face === 'front', b.z, u);
      if (near && v === wh && u >= -1 && u <= ww && a >= 0 && cx < cols && !band && r >= 0) return times(base, 1.1);
      if (b.kind === 'flats' && type < .3 && v === gy - 1) return times(base, .88);
      return base;
    };
  };
};
/* ---------- Palms, trees, cars ---------- */
const palm = (L, x, y, h, z, frond, bark, sway = 60) => { // x, y is the foot, h its height in pixels
  const r = rng(Math.round(x * 7 + y * 13)), size = Math.max(1.6, h * .40), ty = Math.round(y - h); x = Math.round(x);
  for (let i = 0; i < h; i++) { L.putz(x, y - i, z, bark(0, i)); if (h > 17) L.putz(x + 1, y - i, z, bark(1, i)); if (h > 40) L.putz(x - 1, y - i, z, bark(0, i + 1)); }
  if (h < 7) { for (const [a, b, v] of [[0, -1, .9], [-1, 0, .7], [1, 0, .45], [0, 0, .5], [-2, 1, .5], [2, 1, .25]]) if (h > 4 || Math.abs(a) < 2) L.putz(x + a, ty + b, z, frond(v), SWAY(20)); return; }
  const n = h > 17 ? 15 : 11;
  for (let q = 0; q < n; q++) {
    const k = q % 2 ? n - 1 - (q >> 1) : q >> 1, a = Math.PI * (-.22 + 1.44 * k / (n - 1)) + r(-.08, .08), ca = Math.cos(a), sa = Math.sin(a), len = size * r(.9, 1.1), steps = Math.ceil(len * 1.5);
    for (let i = 0; i <= steps; i++) { const t = i / steps, px = x + (h > 17 ? .5 : 0) + ca * len * t, py = ty - sa * len * .8 * t + len * .55 * Math.abs(ca) * t * t, d = h > 17 ? 1 + Math.round(1.4 * Math.sin(Math.PI * t)) : t > .15 && t < .8 ? 1 : 0; for (let j = 0; j <= d; j++) { if (j && (i + j) % 3 === 0) continue; L.putz(Math.round(px), Math.round(py + j), z, frond(.68 + sa * .22 - ca * .26 - j * .2 - (t < .2 ? .2 : 0)), SWAY(Math.round(sway * (.25 + .75 * t)))); } }
  }
};
const tree = (L, x, z, r, leaf) => { const s = C.f / z, R = Math.max(1, r * s), cx = C.sx(x, z), cy = C.sy(r * 1.1, z); for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R * 1.15); i <= R * 1.15; i++) { const d = (i / 1.15) ** 2 + j * j, px = Math.round(cx + i), py = Math.round(cy + j); if (d > R * R * (1 - hash(px, py, 5) * .28)) continue; L.putz(px, py, z, leaf(clamp(.5 - j / R * .34 - i / R * .22 + (R > 3 ? (hash(px >> 1, py >> 1, 4) - .5) * .4 : 0))), SWAY(10)); } };
// Southbound traffic comes towards us on the left, northbound leaves on the right, as Saudi drivers do.
const cars = [], jam = rng(77);
for (const [x0, dir] of [[98, 1], [101.5, 1], [110, 1], [114, 1], [118, 1], [122.5, 1], [127, 1], [153, -1], [157.5, -1], [162, -1], [166.5, -1], [170.5, -1], [178, -1], [182, -1]]) for (let z = 262 + jam(22); z < 2600; z += jam(9, x0 < 104 || x0 > 176 ? 60 : 34) * (1 + z / 2600)) cars.push([x0 + jam(-.4, .4), z, dir, jam()]);
for (let i = cars.length; i--;) if (cars[i][1] > 700 && cars[i][3] > .55) cars.splice(i, 1); // further off, only the bright ones show
cars.sort((a, b) => b[1] - a[1]);
/* ---------- Lamp masts down the middle of the avenue, taller than the palms ---------- */
const masts = ink => { for (let z = 255 + 36 * 18; z > 250; z -= 36) { const x = Math.round(C.sx(140.5, z)), y0 = Math.round(C.sy(0, z)), y1 = Math.round(C.sy(14, z)), arm = Math.max(1, Math.round(1.5 * C.f / z)); for (let y = y1; y < y0; y++) M.putz(x, y, z - 5, ink('pole', y - y1)); for (let i = -arm; i <= arm; i++) M.putz(x + i, y1, z - 5, ink('arm', i)); for (const i of [-arm, arm]) { const c = ink('head', i); M.putz(x + i, y1, z - 6, c.c || c, c.fx); if (arm > 2) M.putz(x + i - Math.sign(i), y1, z - 6, c.c || c, c.fx); } } };
/* ---------- The library: storeys of pale fabric diamonds, with an eye-shaped gap above each one ---------- */
const library = ink => {
  const { x0, x1, z0, z1, h } = LIB, awning = side => (ix, iy, q) => {
    const m = side ? z1 - q.z : q.X - x0, up = q.Y - 3; if (up < 0) return ink('base', { m, side, z: q.z }); if (q.Y > h - .9) return ink('cap', { side });
    const cw = 7.4, ch = 6.4, r = Math.round(up / (ch / 2)); let best = 9, bu = 0, bv = 0;
    for (const k of [r - 1, r, r + 1]) { const c = (k & 1) * .5, i = Math.round(m / cw - c), du = (m - (i + c) * cw) / (cw * .42), dv = (up - k * ch / 2) / (ch * .23), d = Math.abs(du) ** 1.5 + Math.abs(dv + (Math.abs(du) - .4) * .35); if (d < best) { best = d; bu = du; bv = dv; } }
    return ink('awning', { side, d: best, du: bu, dv: bv, up });
  };
  wall(M, C, x0, z1, x0, z0, 0, h, awning(1)); wall(M, C, x0, z0, x1, z0, 0, h, awning(0));
  deck(M, C, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], h, (px, py, q) => ink('roof', q));
};
const SKY = ['#091728', '#0d1d33', '#15233f', '#20284a', '#2f2d50', '#403350', '#563c51', '#6f4a4d', '#8a5a49', '#a66f4b', '#ffffff', '#c6dcff', '#566684'];
const PALETTE = [
  '#08121f', '#0d1b2c', '#15283d', '#1f3850', '#304e68',
  '#1b1626', '#2a2038', '#3c2c49', '#523a55', '#6b4a58',
  '#241a1c', '#372625', '#50362c', '#704b34', '#95653c', '#bd8548', '#dea757', '#f6c976', '#ffe5ab', '#fff6dc', '#ffffff',
  '#9c5e4e', '#b8744c', '#8a7a78',
  '#16309a', '#2a5cff', '#6d9bff', '#c6dcff', '#1c7fb0', '#56c4e0',
  '#5a1822', '#b02a30', '#ff5d4a', '#0c231f', '#17392d', '#2b5a3a', '#527f43', '#5b2fb0', '#a878f0',
];
/* ---------- Sky: blue black overhead, then plum, then copper where the lamps light the dust ---------- */
sky(S, [[0, '#091728'], [12, '#091728'], [52, '#101f37'], [92, '#1d2745'], [128, '#2b2c4c'], [160, '#40334f'], [186, '#573c4f'], [206, '#704a4c'], [220, '#8a5a49'], [230, '#a56e4a']], 9, 4);
for (let y = 60; y < HZ + 4; y++) for (let x = 0; x < W; x++) { const a = Math.max(0, 1 - Math.hypot((x - 430) / 330, (y - 232) / 120)) ** 1.6, i = y * W + x; S.r[i] += 34 * a; S.g[i] += 17 * a; S.b[i] += 2 * a; }
stars(S, 60, 104, 31, ['#ffffff', '#c6dcff', '#ffffff'], (x, y) => y > 3);
// Low rags of dust and cloud, lit from beneath.
{ const d = new Float32Array(N), r = rng(57);
  for (const [cx, cy, len, n, tilt] of [[150, 128, 220, 9, .02], [470, 66, 180, 7, -.03], [600, 150, 200, 9, .015], [330, 156, 170, 7, .02], [40, 78, 150, 5, -.02]]) for (let k = 0; k < n; k++) {
    const ox = cx + r(-.4, .4) * len, oy = cy + (r() + r() - 1) * 9, l = len * r(.35, .9), w = r(.8, 2.4), id = r(99) | 0;
    for (let i = 0; i < l; i++) { const t = i / l, x = Math.round(ox + i - l / 2), yy = oy + tilt * (i - l / 2), e = Math.sin(Math.PI * t) * (.4 + .8 * noise(i * .03, id, 6)), th = w * (.3 + Math.sin(Math.PI * t)); for (let y = Math.floor(yy - th - 1); y <= yy + th + 1; y++) d[y * W + (x + 2 * W) % W] += e * Math.max(0, 1 - Math.abs(y - yy) / (th + .6)); }
  }
  for (let y = 0; y < 200; y++) for (let x = 0; x < W; x++) { const v = Math.min(1.5, d[y * W + x]) - .36 + (bayer(x, y) - .5) * .12; if (v > 0) K.put(x, y, mix(S.get(x, y), y < 100 ? '#8a5a49' : '#c08a55', v > .5 ? .40 : v > .22 ? .26 : .14), null, 1); }
  for (let pass = 0; pass < 2; pass++) for (let i = W; i < N - W; i++) if (K.a[i] && K.a[i - 1] + K.a[i + 1] + K.a[i - W] + K.a[i + W] < 2) K.a[i] = 0; }

const GLOW = ['#ffe5ab', '#f6c976', '#fff6dc', '#dea757', '#ffe5ab', '#c6dcff', '#fff6dc'];
const dust = z => z < 420 ? 0 : .80 * (1 - Math.exp(-(z - 420) / 2600));
const veil = (c, z, y) => z < 700 ? c : mix(c, z > 4000 ? mix('#4d3a55', '#86564a', smooth(196, 232, y)) : '#4b3756', z > 4000 ? .46 : dust(z) * .42);
const pane = (id, v, front, z, u) => {
  const k = hash(id, 3), on = k < (z > 1500 ? .22 : .30); if (!on) return z > 1200 ? null : { c: v === 0 ? '#0d1b2c' : '#15283d', crisp: 1, glow: 1 };
  const c = hex(GLOW[hash(id, 5) * GLOW.length | 0]); return { c: v > 1 ? times(c, .84) : c, crisp: 1, glow: 1, fx: hash(id, 8) > .92 ? LIGHT(60) : null };
};
/* ---------- Street lamps ---------- */
const lamps = [], dots = [], lampAt = (x, z, c, r, p, up = 8, size = 1) => { if (!inFrame(x, z, 30)) return; lamps.push({ x, y: up, z, c, r, p }); if (size) dots.push([x, up, z, c]); }, L0 = rng(3);
const AMBER = '#ffa648', PALE = '#ffe0ae';
for (let k = 0; k < 20; k++) for (let z = 262 + L0(20); z < 3000; z += z < 900 ? 34 : 52) lampAt(86 - k * lot - 4.5 + L0(-3, 3), z + L0(-4, 4), L0() < .8 ? AMBER : PALE, 27 + z * .006, 1.9);
for (let j = 0; j < 24; j++) for (let x = -760; x < 90; x += 40) lampAt(x + L0(-5, 5), 254.5 + j * row, L0() < .8 ? AMBER : PALE, 28, 1.8);
for (let k = 1; k < 16; k++) for (let z = 262 + L0(20); z < 3000; z += z < 900 ? 34 : 52) lampAt(189.5 + k * 74 + L0(-2, 2), z + L0(-4, 4), k === 4 ? PALE : AMBER, k === 4 ? 40 : 27, k === 4 ? 2.6 : 1.8);
for (let j = 0; j < 24; j++) for (let x = 196; x < 1300; x += 42) lampAt(x + L0(-5, 5), 254.5 + j * row, L0() < .7 ? AMBER : PALE, 28, 1.8);
for (let z = 255; z < 3200; z += 36) { lampAt(140.5, z, '#ffb45e', 74, 1.55, 14, z > 255 + 36 * 18 ? 1 : 0); lampAt(98, z + 18, '#ffb45e', 34, 1.1, 9, 0); }
for (const [x, z] of [[232, 408], [262, 408], [292, 408], [322, 408], [352, 408], [204, 450], [204, 490], [204, 530]]) lampAt(x, z, '#ffd694', 40, 1.5, 6, 0);

/* ---------- Ground ---------- */
for (let y = HZ + 3; y < H; y++) for (let x = 0; x < W; x++) {
  const z = C.Z(y, 0), X = C.X(x, z), k = street(X, z), s = C.f / z; let c;
  if (z > 5200) continue;
  if (k === 3) { const r = X - ROAD[0], lane = s > 1 && [17.2, 21, 25.2, 29.8, 34.4, 60.2, 64.7, 69.2, 73.6].some(a => Math.abs(r - a) < .5 / s + .1) && (z % 12) < 6; c = lane ? '#d8cbb8' : r < 9 || r > 81 ? '#7d6f68' : '#5f555a'; }
  else if (k === 2) c = X > ROAD[0] && X < ROAD[1] ? (Math.abs(X - 140.5) < 3.6 ? (noise(X * .5, z * .1, 3) > .5 ? '#4f7a3c' : '#2f5c36') : '#b8a684') : '#c2ad8c';
  else if (k === 1) c = '#8b7d74';
  else c = mix('#b09a76', '#c6b18c', noise(X * .05, z * .05, 8));
  M.put(x, y, c, null, 0); const i = y * W + x; M.z[i] = z; mark(M, i, X, 0, 0, 1, 0);
}
mosque((p, q) => p === 'crescent' ? '#fff6dc' : p === 'dome' ? ramp(['#50362c', '#8a7a78', '#fff6dc', '#ffffff'], .95 - q.u * .75, 0, 0, .1) : p === 'gallery' ? (q.i < 1 ? '#ffffff' : '#f6c976') : q.i > 0 && q.w ? '#95653c' : q.i === 0 && q.j % 12 > 7 && q.j < 34 ? '#704b34' : q.j > 40 ? '#fff6dc' : '#ffe5ab');
bridge((p, q) => p === 'pier' ? (q.i ? '#372625' : '#704b34') : q.j === 0 ? '#304e68' : q.j === 6 ? '#1f3850' : q.j < 3 ? '#304e68' : q.k === 0 ? '#304e68' : q.k % 4 === 2 ? '#fff6dc' : '#c6dcff');
for (const b of boxes) block(M, C, b.x, b.z, b.w, b.d, b.y0, b.y1, 0, facade(b));
library((part, q) => part === 'roof' ? (Math.hypot(q.X - 276, (q.z - 495) * .8) < 13 ? { c: '#56c4e0', crisp: 1, glow: 1 } : (q.X - 212) % 18 < 1.2 ? '#8f8a94' : '#a9a2a8') : { crisp: 1, glow: 1, c: part === 'cap' ? '#bd8548' : part === 'base' ? (q.m % 7.4 < 1.2 ? '#95653c' : '#ffe5ab') : q.d < .62 ? '#704b34' : q.dv < 0 && q.d < 1.25 ? '#bd8548' : q.up > 15 ? '#dea757' : q.up > 6 ? '#f6c976' : '#ffe5ab' });
relight(M, C, { lamps, cell: 50, ambient: (nx, ny, nz, x, y, z) => { const up = clamp(ny * .5 + .5), k = z > 1400 ? 1.25 : 1; return [(.155 + .085 * up) * k, (.145 + .085 * up) * k, (.24 + .20 * up) * k]; } });

/* ---------- Trees ---------- */
const FROND = ['#0c231f', '#17392d', '#2b5a3a', '#527f43'], frond = v => ramp(FROND, v * .85, 0, 0, .1), warm = v => ramp(['#0c231f', '#17392d', '#2b5a3a', '#527f43', '#bd8548'], 1.05 - v * .8, 0, 0, .1), bark = (side, i) => side ? '#372625' : i % 3 ? '#704b34' : '#95653c';
for (const [x, z, r] of trees) tree(M, x, z, r, v => ramp(FROND, v * .7, 0, 0, .1));
for (const [x, z, h] of palms.sort((a, b) => b[1] - a[1])) palm(M, C.sx(x, z), Math.round(C.sy(0, z)), h * C.f / z, z - 1, warm, bark);
for (let i = 0; i < N; i++) if (M.a[i]) { const k = dust(M.z[i]) * (M.crisp[i] ? .5 : 1); M.r[i] += (150 - M.r[i]) * k; M.g[i] += (92 - M.g[i]) * k; M.b[i] += (78 - M.b[i]) * k; }
/* ---------- Lamps, drawn once everything can hide them ---------- */
masts(p => p === 'head' ? { c: '#fff6dc', fx: LIGHT(40) } : '#6b4a58');
for (const [x, y, z] of dots) if (z < 560) { const px = Math.floor(C.sx(x, z)); for (let j = Math.floor(C.sy(y, z)) + 1; j < C.sy(0, z); j++) M.putz(px, j, z - 4, '#1b1626'); }
for (const [x, y, z, c] of dots) { const px = Math.floor(C.sx(x, z)), py = Math.floor(C.sy(y, z)); M.putz(px, py, z - 4, z < 700 ? '#fff6dc' : z < 1700 ? (c === AMBER ? '#f6c976' : '#ffe5ab') : hash(px, py, 4) < .6 ? '#dea757' : '#f6c976', hash(px, py, 6) > .86 ? LIGHT(45) : null); }
const far = rng(88); for (let k = 0; k < 900; k++) { const z = 2700 + far() ** 1.5 * 7600, line = far() < .5, X = line ? (Math.round(at(far(W), z) / 260) * 260) : at(far(W), z); M.putz(C.sx(X, z), C.sy(line ? 9 : 14, z), z - 80, far() < .62 ? '#dea757' : far() < .6 ? '#f6c976' : '#ffe5ab', far() > .85 ? LIGHT(60) : null); }
/* ---------- Traffic: headlamps coming, tail lamps going, each drawing a short streak along its lane ---------- */
for (const [x, z, dir, q] of cars) {
  const s = C.f / z, w = Math.max(1, Math.round(1.9 * s)), cols = dir > 0 ? ['#ffffff', '#ffe5ab', '#dea757', '#95653c'] : ['#ff5d4a', '#b02a30', '#b02a30', '#5a1822'], run = 9 + q * 11;
  for (let t = run; t >= 0; t -= .35 / s * Math.max(1, z / 420)) { const Z = z + t * dir, e = t / run, c = cols[e < .10 ? 0 : e < .38 ? 1 : e < .7 ? 2 : 3], k = C.f / Z, y = C.sy(.8, Z); if (Z < 240) continue; M.putz(C.sx(x, Z), y, Z - 2, c, e < .1 ? LIGHT(40) : null); if (w > 2) M.putz(C.sx(x + 1.6, Z), y, Z - 2, c, e < .1 ? LIGHT(40) : null); }
  if (w < 3) continue;
  const px = Math.round(C.sx(x, z)), py = Math.round(C.sy(.7, z)), h = Math.max(2, Math.round(1.4 * s)); if (dir > 0) for (let i = 0; i < w; i++) for (let j = 1; j <= h; j++) M.putz(px + i, py - j, z - 3, j === h ? '#6b4a58' : '#1b1626'); else for (let i = 0; i < w; i++) for (let j = 1; j <= h; j++) M.putz(px + i, py - j, z - 3, j === h ? '#6b4a58' : i && i < w - 1 && j === 1 ? '#5a1822' : '#1b1626');
}
// Far down the avenue the lanes close up into two ribbons.
for (let z = 1000; z < 5200; z += 9) for (const [x, c, d] of [[118, '#ffe5ab', '#fff6dc'], [162, '#b02a30', '#ff5d4a']]) if (hash(z, x) < .8) M.putz(C.sx(x + (hash(z, 2) - .5) * 16, z), C.sy(1, z), z - 2, hash(z, x, 3) < .5 ? c : d, hash(z, x, 5) > .8 ? LIGHT(50) : null);

/* ---------- The towers ---------- */
const lit = (q, chance, seed, cols = GLOW) => hash(q.x, q.y, seed) < chance ? { c: cols[hash(q.x, q.y, seed + 1) * cols.length | 0], fx: hash(q.x, q.y, seed + 2) > .9 ? LIGHT(60) : null } : null;
const BODY = ['#08121f', '#0d1b2c', '#15283d', '#2a2038', '#3c2c49', '#523a55', '#6b4a58'];
kingdom((p, q) => {
  if (p === 'rim') { const v = 1 - q.k; return { c: q.low > .55 ? (v > .3 ? '#ffffff' : '#c6dcff') : v > .62 ? '#c6dcff' : v > .25 ? '#6d9bff' : '#2a5cff' }; }
  if (p === 'bridge') return q.j === 0 ? '#2a5cff' : q.j === 1 ? '#6d9bff' : q.j === 2 ? (q.n < 16 && q.x % 2 ? '#ffffff' : '#c6dcff') : q.j === 3 ? (q.n < 17 ? '#6d9bff' : '#2a5cff') : q.n < 17 ? '#2a5cff' : '#16309a';
  if (p === 'edge') return q.u < .5 ? ramp(['#523a55', '#9c5e4e', '#dea757'], q.v, 0, 0, .1) : '#1f3850';
  // Warm city light climbs the glass from below; most floors are dark by now.
  const halo = .15 * (1 - Math.abs(q.u - .5)) * smooth(110, 40, q.j), v = .52 - q.u * .42 + q.v * .24 + (q.v > .7 ? (noise(q.x * .32, q.y * .12, 5) - .5) * .5 * smooth(.7, .85, q.v) : 0);
  const cell = Math.floor((q.i + (q.j % 2)) / 3), on = q.j > 62 && q.j % 3 === 0 && (q.i + (q.j % 2)) % 3 < 2; if (on && hash(cell, q.j, 6) < (q.j === 66 || q.j === 69 ? .62 : q.j < 110 ? .16 : .26)) return { c: ['#f6c976', '#ffe5ab', '#dea757'][hash(cell, q.j, 7) * 3 | 0], fx: hash(cell, q.j, 8) > .9 ? LIGHT(60) : null };
  return ramp(BODY, v + halo, q.x, q.y, .3);
});
// The rim throws a little of its blue onto the glass beside it.
{ const near = []; for (let y = 76; y < 140; y++) for (let x = KC.x0 + 1; x < KC.x1; x++) { const c = M.get(x, y); if (!c || c[2] > 140) continue; for (let r = 1; r < 4; r++) { const a = M.get(x + r, y), b = M.get(x - r, y); if ((a && a[2] > 200 && a[2] > a[0] * 1.15) || (b && b[2] > 200 && b[2] > b[0] * 1.15)) { near.push([x, y, r]); break; } } } for (const [x, y, r] of near) if (r < 3 || bayer(x, y) < .5) M.putz(x, y, KC.z, '#16309a'); }
faisaliah((p, q) => {
  const sun = q.face ? 0 : 1;
  switch (p) {
    case 'mast': return q.j === -6 ? { c: '#ff5d4a', fx: LIGHT(220) } : '#dea757';
    case 'leg': return q.t < .1 ? '#fff6dc' : q.t < .34 ? (q.which === 1 ? '#ffe5ab' : '#f6c976') : q.which === 2 ? '#95653c' : q.which === 1 ? '#ffe5ab' : '#f6c976';
    case 'lantern': return { c: q.t > .07 ? '#ffe5ab' : '#ffffff', fx: LIGHT(40) };
    case 'deck': return q.f ? '#bd8548' : sun ? '#ffe5ab' : '#f6c976';
    case 'core': return '#dea757';
    case 'ball': { if (q.d > .93) return '#704b34'; if (Math.abs(q.dy - .30) < .06) return hash(q.x, 3) < .75 ? '#ffe5ab' : '#bd8548'; const v = .50 - q.dy * .55 - Math.abs(q.dx + .15) * .45 + (hash(q.x >> 1, q.y >> 1, 4) - .5) * .20; return ramp(['#241a1c', '#50362c', '#704b34', '#bd8548', '#f6c976', '#ffe5ab'], v, 0, 0, .1); }
    case 'stone': return q.u * 26 % 5 < 1 ? (sun ? '#704b34' : '#50362c') : sun ? '#95653c' : '#704b34';
    case 'brace': return sun ? '#fff6dc' : '#ffe5ab';
    case 'gap': return q.h < .5 ? '#dea757' : '#bd8548';
    case 'floor': { if (q.f === 0) return sun ? '#8a7a78' : '#6b4a58'; if (q.f === 2) return sun ? '#2a2038' : '#1b1626'; const run = hash(Math.floor(q.u * 7) + q.face * 9, q.n, 12), a = hash(q.x, q.n, 13); return run < .62 && a < .86 ? { c: a < .3 ? '#fff6dc' : a < .62 ? '#ffe5ab' : '#f6c976', fx: a > .84 ? LIGHT(60) : null } : run < .8 ? '#704b34' : '#15283d'; }
  }
});
anoud((p, q) => q.back ? (q.y % 3 === 0 ? '#c6dcff' : '#56c4e0') : q.spine ? '#1c7fb0' : q.rib ? (q.y % 4 === 0 ? '#304e68' : '#15283d') : q.brace ? '#1c7fb0' : q.edge ? '#56c4e0' : lit(q, .02, 31) || '#0d1b2c');
others((p, q) => {
  const f = q.face;
  switch (p) {
    case 'kafd': return q.j === 0 ? '#6b4a58' : (q.x + q.y) % 2 && lit(q, .22, 41, ['#f6c976', '#ffe5ab', '#c6dcff']) || (f ? '#1b1626' : '#2a2038');
    case 'cma': return f ? '#1b1626' : (q.x + q.y) % 3 ? '#523a55' : '#8a7a78';
    case 'pif': return q.y < HZ - 47 && q.a % 4 === 1 ? { c: '#fff6dc', fx: LIGHT(120) } : q.cut ? '#08121f' : q.y % 6 < 2 && q.y < HZ - 6 ? (hash(q.x, q.y, 6) < .8 ? '#dea757' : '#bd8548') : '#2a2038';
    case 'dark': return q.j === 0 ? '#523a55' : q.i % 2 && q.y % 3 === 0 && lit(q, .5, 51, ['#ffe5ab', '#c6dcff', '#f6c976']) || (f ? '#08121f' : '#1b1626');
    case 'twist': return q.last ? '#304e68' : q.a === 0 && q.y % 2 ? '#c6dcff' : '#1f3850';
    case 'round': return q.last || q.rim ? (q.y % 3 ? '#5a1822' : '#ff5d4a') : q.j < 20 && q.i < 22 ? (q.j % 3 ? '#2a2038' : '#5a1822') : q.j % 4 === 0 && lit(q, .22, 61) || (q.j % 4 === 0 ? '#17392d' : '#0c231f');
    case 'mast': return q.j === 93 || q.j === 153 ? { c: '#ff5d4a', fx: LIGHT(210) } : '#6b4a58';
    case 'tamkeen': return q.j < 3 ? '#a878f0' : q.j < 5 ? '#5b2fb0' : q.j % 4 === 1 && hash(q.x >> 2, q.j, 71) < (f ? .3 : .5) ? (hash(q.x, q.j, 72) < .8 ? (f ? '#dea757' : '#ffe5ab') : '#704b34') : f ? '#15283d' : q.j % 4 === 0 ? '#523a55' : '#2a2038';
    case 'cap': return q.j === 0 ? '#a878f0' : f ? '#2a2038' : q.j < 6 ? '#3c2c49' : '#5b2fb0';
    case 'green': return q.j < 2 ? '#2b5a3a' : q.j % 5 === 2 && lit(q, .10, 81) || (f ? '#0c231f' : q.j % 5 === 0 ? '#2b5a3a' : '#17392d');
    case 'steps': { const low = q.v; return q.j === 0 ? '#ffe5ab' : q.i % 3 === 1 && q.j % 4 > 1 ? (hash(q.x, q.y >> 2, 91) < .22 ? '#ffffff' : '#50362c') : ramp(['#704b34', '#95653c', '#bd8548', '#dea757', '#f6c976'], (f ? .22 : .50) + low * .42, 0, 0, .1); }
    case 'white': return q.j < 2 ? '#8a7a78' : q.i % (f ? 4 : 5) === 2 && q.j % 5 > 1 ? (hash(q.x, q.j / 5 | 0, 95) < .42 ? GLOW[hash(q.x, q.j / 5 | 0, 96) * 7 | 0] : '#15283d') : f ? '#3c2c49' : ramp(['#3c2c49', '#523a55', '#6b4a58', '#95653c'], q.v, 0, 0, .1);
  }
});
/* ---------- The roof garden: lamplight behind the parapet shows through its triangles ---------- */
terrace((p, q) => {
  switch (p) {
    case 'crest': return '#8a7a78';
    case 'merlon': return q.right ? '#2a2038' : '#3c2c49';
    case 'coping': return '#6b4a58';
    case 'under': return '#1b1626';
    case 'hole': return q.right ? '#dea757' : '#ffe5ab';
    case 'sill': return '#95653c';
    case 'side': return '#1b1626';
  }
  const g2 = Math.min(Math.abs(q.j - 13), Math.abs(q.j - 20)); return g2 < 4 ? '#50362c' : q.j > 25 && q.j % 9 === 0 ? '#241a1c' : '#372625';
}, v => ramp(['#0c231f', '#17392d', '#2b5a3a', '#527f43'], 1 - v * .95, 0, 0, .1), bark, (v, bloom) => bloom ? '#b02a30' : ramp(['#527f43', '#2b5a3a', '#17392d', '#0c231f'], v, 0, 0, .1));
// A string of bulbs between the palms.
for (const [a, b, ya, yb] of [[22, 70, 312, 314], [70, 118, 314, 311], [118, 146, 311, 326], [-26, 22, 314, 312]]) for (let x = a; x <= b; x++) { const t = (x - a) / (b - a), y = Math.round(lerp(ya, yb, t) + 9 * 4 * t * (1 - t) * .8); if ((x - a) % 6 === 3) { F.put(x, y, '#ffffff', LIGHT(50)); F.put(x, y + 1, '#f6c976'); } else F.put(x, y, '#1b1626'); }

/* ---------- Glow ---------- */
bloom([S, M], [S, K], { over: 205, r: 8, k: .55 });
bloom([M], [M], { over: 215, r: 4, k: .22 });
bloom([F], [F, M], { over: 200, r: 4, k: .22 });
print(resolve([S, K], SKY, { seam: .85 }) + resolve([M, F], PALETTE, { seam: .1 }), 'colours');
save(arguments[0] + '/riyadh-night', [S, K, M, F]);

/* The same terrace after dark. One lantern on the left: the stone runs from blue in the shade to amber beside it */
ledge('riyadh-night', ['#071420', '#0b1f2e', '#13293a', '#1f3443', '#30404a', '#474a4b', '#64574a', '#87694a', '#b08749', '#dcae60', '#fbdc9a', '#4a2a28', '#7c412f', '#b5653f', '#071b28', '#0a2230', '#0f2938'],
  (X, z, x, y) => {
    const stone = [[0, '#0b1f2e'], [.18, '#13293a'], [.34, '#1f3443'], [.48, '#30404a'], [.60, '#474a4b'], [.72, '#64574a'], [.86, '#87694a'], [1, '#b08749']];
    const w = .62, d = .52, u = X / w, v = (z - LZ) / d, band = z - LZ - .15, tri = .115, id = hash(Math.floor(u + .5), Math.floor(v + .5), 6), px = z * z / LC.f;
    const lamp = Math.max(0, 1 - Math.hypot((x - 120) / 340, (y - 34) / 120)) ** 1.3, light = .14 + lamp * .62 + (id - .5) * .10 + (y / LEDGE.lip) * .12 + (fbm(X * 5, z * 5, 3, 2) - .5) * .16;
    if (band > -px * .8 && band < px * .8 || Math.abs(band - .44) < px * .8) return { c: lamp > .5 ? '#fbdc9a' : lamp > .22 ? '#dcae60' : lamp > .06 ? '#b08749' : '#87694a', crisp: 1 };
    if (band > 0 && band < .44) { const up = band > .22, h = (up ? band - .22 : band) / .22, k = X / tri + (up ? .5 : 0), a = Math.abs(k - Math.round(k)) * 2; return { c: h > .12 && h < .9 && a < (1 - (h - .12) / .78) * .84 ? (lamp > .42 ? '#b5653f' : lamp > .12 ? '#7c412f' : '#4a2a28') : lamp > .42 ? '#87694a' : lamp > .20 ? '#64574a' : lamp > .06 ? '#474a4b' : '#30404a', crisp: 1 }; }
    if (seamAt(X, z, w, d)) return { c: light > .62 ? '#30404a' : light > .4 ? '#13293a' : '#071420', crisp: 1 };
    return grade(stone, light);
  }, ['#dcae60', '#87694a', '#474a4b', '#13293a', '#071420'],
  (x, j, t) => {
    const a = Math.abs((x % 20) - 9.5), lamp = Math.max(0, 1 - Math.abs(x - 120) / 380), hole = j > 6 && j < 15 && a < (j - 6) * .72; if (j < 3) return j === 2 ? '#071420' : '#13293a'; if (hole) return j < 9 ? '#071420' : lamp > .62 ? '#b08749' : lamp > .3 ? '#87694a' : '#64574a'; if (j === 15 && a < 7) return '#1f3443';
    return j < 18 ? '#0f2938' : (j - 18) % 9 === 0 || (x + ((j - 18) / 9 | 0) * 17) % 34 === 0 ? '#071420' : j < 27 ? '#0a2230' : '#071b28'; });
