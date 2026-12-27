// Riyadh in the early afternoon, looking north up Olaya from a roof just west of King Fahd Road. The sun is behind us, over the left shoulder.
// Left to right: the Financial District in the haze, Kingdom Centre, Al Anoud, Al Faisaliah. Distances are squeezed, order and heights are real.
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
const SKY = ['#4797d8', '#56a1dc', '#69aee1', '#84c0e7', '#a0d0ea', '#bcdeea', '#d3e5e4', '#e6e6d6', '#f1e3c6', '#ecd8b4', '#ffffff'];
const PALETTE = [
  '#b7dae8', '#d3e5e4', '#e6e6d6', '#f1e3c6', '#ffffff',
  '#33261f', '#523d2f', '#745842', '#957455', '#b38f69', '#caa87d', '#dcc095', '#ebd6ae', '#f6e9cb', '#fff8e6',
  '#6c6167', '#8c7f7e', '#aca098', '#cabfb1', '#ddd4c4', '#4b434b', '#2f2a33',
  '#12304f', '#1f4a72', '#336a96', '#5690b8', '#86b5d0', '#b0d0dc',
  '#17352a', '#26523a', '#3f7142', '#6a934a', '#9db560', '#1d5550', '#33786c', '#6aa594',
  '#9a6a1c', '#d59a35', '#ffd873', '#b5402f', '#6d2a26',
];
/* ---------- Sky: deep overhead, bleached by dust at the horizon ---------- */
sky(S, [[0, '#4797d8'], [10, '#4797d8'], [38, '#57a2dc'], [68, '#6bafe1'], [104, '#86c1e7'], [140, '#a4d2ea'], [172, '#c0e0ea'], [200, '#dde6db'], [218, '#efe1c5'], [232, '#ecd8b4']], 8, 4);
// Cirrus: a few combed-out bundles of ice, very high and thin.
{ const d = new Float32Array(N), r = rng(91);
  for (const [cx, cy, len, n, tilt] of [[470, 34, 250, 15, -.10], [250, 24, 150, 8, -.07], [80, 58, 170, 9, -.09], [600, 92, 190, 10, -.08], [330, 104, 130, 6, -.06]]) for (let k = 0; k < n; k++) {
    const ox = cx + r(-.36, .36) * len, oy = cy + (r() + r() - 1) * 15, l = len * r(.3, .8), w = r(.7, 2.3), p = r(.5, 1.15), bend = r(-3, 5), id = r(99) | 0;
    for (let i = 0; i < l; i++) { const t = i / l, x = Math.round(ox + i - l / 2), yy = oy + tilt * (i - l / 2) + bend * (t - .3) ** 2, e = Math.sin(Math.PI * t ** .7) * p * (.45 + .8 * noise(i * .035, id, 6)), th = w * (.35 + .9 * Math.sin(Math.PI * t)); for (let y = Math.floor(yy - th - 1); y <= yy + th + 1; y++) if (y > 2 && y < H) d[y * W + (x + 2 * W) % W] += e * Math.max(0, 1 - Math.abs(y - yy) / (th + .6)); }
  }
  for (let y = 0; y < 150; y++) for (let x = 0; x < W; x++) { const v = Math.min(1.7, d[y * W + x]) - .34 + (bayer(x, y) - .5) * .13; if (v > 0) K.put(x, y, v > .84 ? '#ffffff' : v > .52 ? '#d3e5e4' : v > .24 ? '#b7dae8' : y < 44 ? '#6babdd' : '#92c5e6'); }
  for (let pass = 0; pass < 2; pass++) for (let i = W; i < N - W; i++) if (K.a[i] && K.a[i - 1] + K.a[i + 1] + K.a[i - W] + K.a[i + W] < 2) K.a[i] = 0; }

const SUN = (() => { const v = [-.50, .74, -.52], k = Math.hypot(...v); return v.map(q => q / k); })();
const shade = (x, y, z) => { // is anything between this point and the sun?
  const run = Math.hypot(SUN[0], SUN[2]), dx = SUN[0] / run, dz = SUN[2] / run, up = SUN[1] / run;
  for (let t = 1.4; t < 60; t += 1.2) { const i = (x + dx * t - MX) / CELL | 0, j = (z + dz * t - MZ) / CELL | 0; if (i < 0 || j < 0 || i >= MW || j >= MD) return 1; if (tall[j * MW + i] > y + up * t + .5) return 0; }
  return 1;
};
// Dust in the air, thicker with distance until the last streets dissolve into the sky.
const dust = z => z < 380 ? 0 : .95 * (1 - Math.exp(-(z - 380) / 2300));
const veil = (c, z, y) => z < 700 || z === KC.z ? c : mix(c, z > 4000 ? mix('#d9e2d9', '#eedcbc', smooth(196, 232, y)) : '#dbe2dc', z > 4000 ? .74 : dust(z) * (z > 1500 ? .95 : .58));
const pane = (id, v, front, z) => { const k = hash(id, 3); return z > 1500 ? '#8c7f7e' : v === 0 ? '#2f2a33' : k < .2 ? '#5690b8' : k < .5 ? '#336a96' : '#1f4a72'; };
/* ---------- Ground ---------- */
for (let y = HZ + 3; y < H; y++) for (let x = 0; x < W; x++) {
  const z = C.Z(y, 0), X = C.X(x, z), k = street(X, z), s = C.f / z; let c;
  if (z > 5200) continue;
  if (k === 3) { const r = X - ROAD[0], lane = s > 1 && [17.2, 21, 25.2, 29.8, 34.4, 60.2, 64.7, 69.2, 73.6].some(a => Math.abs(r - a) < .5 / s + .1) && (z % 12) < 6; c = lane ? '#b5a9a4' : r < 9 || r > 81 ? '#a09690' : '#857a7c'; }
  else if (k === 2) c = X > ROAD[0] && X < ROAD[1] ? (Math.abs(X - 140.5) < 3.6 ? (noise(X * .5, z * .1, 3) > .5 ? '#6a934a' : '#3f7142') : '#d8c6a4') : '#e2d3b6';
  else if (k === 1) c = '#a39b98';
  else c = mix('#d6bd92', '#e6d2ac', noise(X * .05, z * .05, 8));
  M.put(x, y, c, null, 0); const i = y * W + x; M.z[i] = z; mark(M, i, X, 0, 0, 1, 0);
}
mosque((p, q) => p === 'crescent' ? '#ffd873' : p === 'dome' ? ramp(['#8c7f7e', '#cabfb1', '#fff8e6', '#ffffff'], .95 - q.u * .8 - q.v * .1, 0, 0, .1) : p === 'gallery' ? (q.i < 1 ? '#ffffff' : '#cabfb1') : q.i > 0 && q.w ? '#aca098' : q.i === 0 && q.j % 12 > 7 && q.j < 34 ? '#745842' : '#fff8e6');
bridge((p, q) => p === 'pier' ? (q.i ? '#8c7f7e' : '#ddd4c4') : q.j === 0 ? '#ffffff' : q.j === 6 ? '#8c7f7e' : q.j < 3 ? '#b0d0dc' : q.k === 0 ? '#ddd4c4' : '#5690b8');
for (const b of boxes) block(M, C, b.x, b.z, b.w, b.d, b.y0, b.y1, 0, facade(b));
library((part, q) => part === 'roof' ? (Math.hypot(q.X - 276, (q.z - 495) * .8) < 13 ? '#a9cbd6' : (q.X - 212) % 18 < 1.2 ? '#cfc6b4' : '#ded5c4') : { crisp: 1, glow: 1, c: part === 'cap' ? '#ffffff' : part === 'base' ? (q.m % 7.4 < 1.2 ? '#ddd4c4' : '#2f2a33') : q.d < .62 ? '#523d2f' : q.dv < 0 && q.d < 1.25 ? (q.side ? '#dcc095' : '#caa87d') : q.side ? '#fff8e6' : '#f6e9cb' });
relight(M, C, { ambient: (nx, ny, nz) => { const up = clamp(ny * .5 + .5); return [.50 + .08 * up + (nx < 0 ? .02 : 0), .53 + .09 * up, .62 + .12 * up]; }, sun: { d: SUN, c: [.74, .62, .44], shade: (x, y, z) => z < 1800 ? shade(x, y, z) : 1 } });

/* ---------- Trees, traffic ---------- */
const FROND = ['#17352a', '#26523a', '#3f7142', '#6a934a', '#9db560'], frond = v => ramp(FROND, v, 0, 0, .1), bark = (side, i) => side ? '#745842' : i % 3 ? '#957455' : '#b38f69';
for (const [x, z, r] of trees) tree(M, x, z, r, v => ramp(FROND, v * .9, 0, 0, .1));
for (const [x, z, d, q] of cars) {
  const s = C.f / z, px = Math.round(C.sx(x, z)), py = Math.round(C.sy(0, z)), w = Math.max(1, Math.round(1.9 * s)), body = q < .5 ? '#ffffff' : q < .7 ? '#cabfb1' : q < .84 ? '#4b434b' : q < .93 ? '#8c7f7e' : '#b5402f';
  if (s < .9) { if (q < .75) M.putz(px, py, z, q < .6 ? '#ffffff' : '#4b434b'); continue; }
  const h = Math.max(2, Math.round(1.5 * s)), roof = Math.max(1, Math.round(4.6 * s * 52 / z)); // its roof runs away from us
  for (let i = 0; i < w; i++) { for (let j = 0; j < h; j++) M.putz(px + i, py - j, z - 3, j === 0 ? '#2f2a33' : j >= h - Math.max(1, h >> 1) && w > 2 && i > 0 && i < w - 1 ? '#1f4a72' : body); for (let j = 0; j < roof; j++) M.putz(px + i, py - h - j, z - 3, body); if (w > 2) M.putz(px + i + 1, py + (i ? 0 : 1), z - 3, '#6c6167'); }
}
for (const [x, z, h] of palms.sort((a, b) => b[1] - a[1])) palm(M, C.sx(x, z), Math.round(C.sy(0, z)), h * C.f / z, z - 1, frond, bark);
masts(p => p === 'head' ? '#fff8e6' : p === 'arm' ? '#cabfb1' : '#aca098');
for (let i = 0; i < N; i++) if (M.a[i]) { const k = dust(M.z[i]); M.r[i] += (238 - M.r[i]) * k; M.g[i] += (221 - M.g[i]) * k; M.b[i] += (190 - M.b[i]) * k; }
/* ---------- The towers ---------- */
const GLASS = ['#12304f', '#1f4a72', '#336a96', '#5690b8', '#86b5d0', '#b0d0dc', '#d3e5e4'], STEEL = ['#6c6167', '#8c7f7e', '#aca098', '#cabfb1', '#ddd4c4', '#ffffff'];
const g = (v, q, k = .35) => ramp(GLASS, v, q.x, q.y, k);
kingdom((p, q) => {
  const round = .80 - Math.abs(q.u - .26) * .74; // the plan is an ellipse, so light slides around it
  if (p === 'edge') return q.u < .5 ? '#ffffff' : '#86b5d0';
  if (p === 'bridge') return q.j < 2 ? (q.u < .85 ? '#ffffff' : '#cabfb1') : q.j === 2 ? '#ddd4c4' : q.n < 16 ? (q.x % 3 ? '#336a96' : '#86b5d0') : '#cabfb1';
  if (p === 'rim') return ramp(STEEL, (q.side ? 1.0 : .42) - q.k * .16 + q.low * (q.side ? 0 : .5), q.x, q.y, .4); // the reveal: its right side faces the sun
  return g(round * 1.0 - .10 + (q.v - .5) * .14 + (q.v > .62 ? (noise(q.x * .3, q.y * .10, 5) - .5) * .4 * smooth(.62, .8, q.v) : 0), q);
});
faisaliah((p, q) => {
  const sun = q.face ? 0 : 1;
  switch (p) {
    case 'mast': return q.j < -3 ? '#8c7f7e' : '#ddd4c4';
    case 'leg': return q.which === 2 ? '#cabfb1' : q.which === 1 ? '#ffffff' : '#fff8e6';
    case 'lantern': return ramp(['#33786c', '#6aa594', '#b0d0dc', '#ffffff'], sun ? .75 : .3, q.x, q.y, .3);
    case 'deck': return q.f ? (sun ? '#6c6167' : '#4b434b') : sun ? '#ffffff' : '#cabfb1';
    case 'core': return '#8c7f7e';
    case 'ball': { if (q.d > .93) return '#523d2f'; const v = .56 - q.dx * .42 - q.dy * .50 + (((q.x + q.y) & 3) === 0 ? .06 : 0); return v > 1.02 ? '#fff8e6' : ramp(['#33261f', '#523d2f', '#745842', '#9a6a1c', '#d59a35', '#ffd873'], v, q.x, q.y, .3); }
    case 'stone': return q.u * 26 % 5 < 1 ? (sun ? '#dcc095' : '#957455') : sun ? '#ebd6ae' : '#b38f69';
    case 'brace': return sun ? '#ffffff' : '#cabfb1';
    case 'gap': return sun ? '#6c6167' : '#4b434b';
    case 'floor': return q.f === 0 ? (sun ? '#ffffff' : '#cabfb1') : q.f === 1 ? (sun ? '#cabfb1' : '#6c6167') : sun ? '#336a96' : '#12304f';
  }
});
anoud((p, q) => q.back ? '#ffffff' : q.spine ? '#86b5d0' : q.rib ? (q.y % 4 === 0 ? '#5690b8' : g(.62 - q.a * .02, q)) : q.brace ? '#b0d0dc' : q.edge ? '#86b5d0' : g(.22 + (1 - q.t) * .16, q));
others((p, q) => {
  const f = q.face;
  switch (p) {
    case 'kafd': return q.j === 0 ? '#d3e5e4' : f ? '#336a96' : (q.j % 3 ? '#86b5d0' : '#5690b8');
    case 'cma': return f ? '#336a96' : (q.x + q.y) % 3 ? '#b0d0dc' : '#5690b8';
    case 'pif': return q.cut || q.last ? '#1f4a72' : g(.70 - q.a / q.w * .45, q);
    case 'dark': return q.j === 0 ? '#8c7f7e' : f ? '#2f2a33' : (q.i % 3 === 1 ? '#6c6167' : '#4b434b');
    case 'twist': return q.last ? '#5690b8' : q.a === 0 ? '#d3e5e4' : g(.68 - q.u * .4, q);
    case 'round': return q.rim || q.last ? '#ddd4c4' : q.j < 20 && q.i < 22 ? (q.j % 4 === 0 ? '#957455' : '#b38f69') : q.j % 4 === 0 ? '#336a96' : ramp(['#17352a', '#1d5550', '#33786c', '#6aa594'], .62 - q.u * .5, q.x, q.y, .4);
    case 'mast': return '#aca098';
    case 'tamkeen': return q.j < 2 ? '#fff8e6' : f ? (q.j % 4 === 0 ? '#6c6167' : '#4b434b') : q.j % 4 === 0 ? '#fff8e6' : q.j % 4 === 1 ? '#cabfb1' : '#8c7f7e';
    case 'cap': return q.j === 0 ? '#ffffff' : f ? '#8c7f7e' : '#ddd4c4';
    case 'green': return q.j < 2 ? '#6aa594' : f ? (q.j % 5 === 0 ? '#1d5550' : '#17352a') : q.j % 5 === 0 ? '#1d5550' : '#33786c';
    case 'steps': return q.j === 0 ? '#fff8e6' : q.i % 3 === 1 && q.j % 4 > 1 ? (f ? '#523d2f' : '#745842') : f ? '#b38f69' : '#ebd6ae';
    case 'white': return q.j < 2 ? '#ffffff' : f ? (q.i % 4 === 2 && q.j % 5 > 1 ? '#4b434b' : '#aca098') : q.i % 5 === 2 && q.j % 5 > 1 ? '#336a96' : q.i % 5 === 3 && q.j % 5 > 1 ? '#cabfb1' : '#f6e9cb';
  }
});
/* ---------- The roof garden ---------- */
terrace((p, q) => {
  switch (p) {
    case 'crest': case 'coping': return '#fff8e6';
    case 'merlon': return q.right ? '#dcc095' : '#f6e9cb';
    case 'under': return '#957455';
    case 'hole': return q.right ? '#745842' : '#523d2f';
    case 'sill': return '#fff8e6';
    case 'side': return q.j < 1 ? '#cabfb1' : '#8c7f7e';
  }
  return q.j > 25 && q.j % 9 === 0 ? '#dcc095' : '#ebd6ae';
}, frond, bark, (v, bloom) => bloom ? '#b5402f' : ramp(FROND, v, 0, 0, .1));


print(resolve([S, K], SKY, { seam: .8 }) + resolve([M, F], PALETTE, { seam: .1 }), 'colours');
save(arguments[0] + '/riyadh-day', [S, K, M, F]);

/* The terrace the devices stand on: honed Riyadh limestone, with a band of small Najdi triangles inlaid between brass lines */
ledge('riyadh-day', ['#8f7a5e', '#b39a74', '#cdb48b', '#dcc8a3', '#e6d7b8', '#efe4cb', '#f7f0de', '#ffffff', '#a65a3c', '#c47e58', '#6d5a49', '#c39a4a', '#ede9da', '#e0d9c6', '#e9edea', '#d9dfda', '#e8f1f2'],
  (X, z, x, y) => {
    const w = .62, d = .52, u = X / w, v = (z - LZ) / d, band = z - LZ - .15, tri = .115, id = hash(Math.floor(u + .5), Math.floor(v + .5), 6);
    const light = .56 + (id - .5) * .20 + (y / LEDGE.lip) * .14 + (fbm(X * 7, z * 7, 3, 3) - .5) * .34, shell = noise(X * 46, z * 40, 8) > .88 ? -.16 : 0;
    const px = z * z / LC.f;
    if (band > -px * .8 && band < px * .8 || Math.abs(band - .44) < px * .8) return '#c39a4a';
    if (band > 0 && band < .44) { // two rows of triangles, the upper row standing between the lower
      const up = band > .22, h = (up ? band - .22 : band) / .22, k = X / tri + (up ? .5 : 0), a = Math.abs(k - Math.round(k)) * 2; return h > .12 && h < .9 && a < (1 - (h - .12) / .78) * .84 ? (up ? '#a65a3c' : '#c47e58') : light > .56 ? '#f7f0de' : '#efe4cb'; }
    if (seamAt(X, z, w, d)) return '#cdb48b';
    return grade([[0, '#cdb48b'], [.3, '#dcc8a3'], [.55, '#e6d7b8'], [.8, '#efe4cb'], [1, '#f7f0de']], light + shell);
  }, ['#ffffff', '#f7f0de', '#e6d7b8', '#cdb48b', '#8f7a5e'],
  (x, j, t) => { // coursed stone that pales into the page
    const a = Math.abs((x % 20) - 9.5), hole = j > 6 && j < 15 && a < (j - 6) * .72; if (j < 3) return j === 2 ? '#dcc8a3' : '#efe4cb'; if (hole) return j < 9 ? '#b39a74' : '#cdb48b'; if (j === 15 && a < 7) return '#ffffff';
    if (j < 17) return '#e6d7b8'; const k = (j - 17) / 9 | 0, joint = (j - 17) % 9 === 0 || (x + k * 17) % 34 === 0; return [['#efe4cb', '#dcc8a3'], ['#ede9da', '#e0d9c6'], ['#e9edea', '#d9dfda']][k] ? [['#efe4cb', '#dcc8a3'], ['#ede9da', '#e0d9c6'], ['#e9edea', '#d9dfda']][k][+joint] : '#e8f1f2'; });
