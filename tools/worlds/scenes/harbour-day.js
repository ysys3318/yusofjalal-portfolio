// Halifax Harbour on a bright, breezy July morning, from the granite on the Dartmouth shore, looking west.
// The same view as harbour-night, pixel for pixel. The sun is high behind our left shoulder, so walls that face us are lit
// and the north side of everything (its right) is in cool shade. The wind blows from the left.
const HZ = 214, C = camera({ f: 640, cx: 320, hy: 212, y: 9 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .4; F.seam = .38; K.seam = .5;
const PALETTE = [
  '#4a9ad8', '#6db3e4', '#94cbec', '#bfe0ef', '#dfeef0', '#ffffff', '#9dbbd6', '#c6dae8', '#f3f6ec',
  '#0d2f52', '#134470', '#1b5a8a', '#2a74a4', '#4590bb', '#76b2d0', '#a9d4ea',
  '#10251f', '#1a3b2c', '#295638', '#437440', '#659349', '#93b45a', '#c4d27e',
  '#5d8a96', '#84aeb8',
  '#24292f', '#41474d', '#63696c', '#888c8a', '#adafa7', '#d0cec2', '#edeadd',
  '#43211f', '#74372b', '#a2523c', '#c67b59', '#e2ae88', '#6b5a24', '#a3893a',
  '#1f5560', '#3d8a8f', '#86c3bf', '#2f6f55', '#5da480',
  '#c22f33', '#ea5a48', '#f4b92f', '#14275a', '#e46a98', '#f8b4c8', '#a899e0',
];
const GRASS = ['#1a3b2c', '#295638', '#437440', '#659349', '#93b45a', '#c4d27e'], ROCK = ['#24292f', '#41474d', '#63696c', '#888c8a', '#adafa7', '#d0cec2', '#edeadd'];

/* ---------- Sky: fair-weather cumulus, smaller and paler towards the horizon ---------- */
sky(S, [[0, '#4a9ad8'], [14, '#4a9ad8'], [66, '#6db3e4'], [122, '#94cbec'], [168, '#bfe0ef'], [200, '#dfeef0'], [216, '#f3f6ec']], 9, 4);
cloudbank(K, { y0: 6, y1: 70, cover: .345, sx: .0066, sy: .062, seed: 47, light: [-.4, -1], cols: [[0, '#94cbec'], [.4, '#bfe0ef'], [.75, '#dfeef0'], [1, '#ffffff']], warp: 40, soft: .12, gain: 3.4 });
{ const seen = new Uint8Array(N); for (let i = 0; i < N; i++) { if (!K.a[i] || seen[i]) continue; const all = [i]; seen[i] = 1; for (let k = 0; k < all.length; k++) for (const j of [all[k] - 1, all[k] + 1, all[k] - W, all[k] + W, all[k] - W - 1, all[k] - W + 1, all[k] + W - 1, all[k] + W + 1]) if (j >= 0 && j < N && K.a[j] && !seen[j]) { seen[j] = 1; all.push(j); } if (all.length < 240) for (const j of all) K.a[j] = 0; } } // no loose scraps
for (let y = 0; y < 80; y++) for (let x = 330; x < 530; x++) K.a[y * W + x] = 0; // the big cloud stands clear
const cumulus = (cx, base, rx, ry, seed, far = 0) => { // piled spheres on one flat base, lit from the upper left
  const r = rng(seed), balls = Array.from({ length: 70 }, () => { const u = r(-1, 1), t = r() ** .7, e = (1 - Math.abs(u) ** 2.4) * (.5 + .75 * noise(u * 2.1 + 7, 2, seed)); return [cx + u * rx, base - t * ry * e, ry * r(.16, .34) * (1.1 - t * .35) + 1, r(-.4, .4) * ry]; });
  const cols = far ? ['#94cbec', '#bfe0ef', '#c6dae8', '#dfeef0', '#dfeef0', '#ffffff'] : ['#9dbbd6', '#c6dae8', '#dfeef0', '#f3f6ec', '#ffffff', '#ffffff', '#ffffff'];
  for (let y = Math.floor(base - ry * 1.6); y < base; y++) for (let x = Math.floor(cx - rx * 1.4); x <= cx + rx * 1.4; x++) {
    let top = -1e9, n = null; const rag = 1 + (noise(x * .35, y * .35, seed) - .5) * .30 + (noise(x * .12, y * .12, seed + 3) - .5) * .30;
    for (const [bx, by, b, bz] of balls) { const dx = (x - bx) / 1.3, dy = y - by, q = (b * rag) ** 2 - dx * dx - dy * dy; if (q <= 0) continue; const z = Math.sqrt(q) + bz; if (z > top) { top = z; n = [dx / b, dy / b, Math.sqrt(q) / b]; } }
    if (!n) continue;
    const up = (base - y) / ry, v = .36 + Math.max(0, -n[0] * .46 - n[1] * .70 + n[2] * .42) * .56 + (up - .5) * .34 - smooth(.26, 0, up) * .22;
    K.put((x + W) % W, y, ramp(cols, v, x, y, .45), null, 1);
  }
};
cumulus(418, 104, 86, 52, 11); cumulus(596, 132, 62, 36, 5); cumulus(112, 128, 64, 25, 23); cumulus(276, 150, 40, 17, 31);
cumulus(500, 160, 34, 12, 41, 1); cumulus(196, 171, 36, 10, 53, 1); cumulus(20, 168, 34, 12, 47, 1); cumulus(362, 172, 30, 8, 61, 1); cumulus(606, 176, 38, 9, 67, 1);

/* ---------- The far shore: spruce ridge and north-end houses in sea air ---------- */
const farTop = x => 6 + fbm(x * .018, 5, 9, 4) * 15;
for (let x = 0; x < W; x++) { const h = farTop(x); for (let y = Math.round(HZ - h); y < HZ + 2; y++) M.put(x, y, ramp(['#5d8a96', '#84aeb8', '#84aeb8', '#a9d4ea'], .25 + (HZ - y) / h * .5 + (noise(x * .35, y * .5, 4) - .5) * .5, x, y, .4), null, 0); }
{ const r = rng(6); for (let x = 500; x < W; x += r(4, 9)) { const h = r(1, farTop(x | 0) * .62) | 0, w = r(3, 6) | 0, y = HZ - h; if (x > 524 && x < 538 || x > 594 && x < 610) continue; M.rect(x | 0, y - 2, w, 3, ['#f3f6ec', '#dfeef0', '#d0cec2', '#e2ae88', '#c6dae8'][r(5) | 0]); M.rect(x | 0, y - 3, w, 1, r() < .4 ? '#c67b59' : '#888c8a'); M.put((x | 0) + 1, y - 1, '#5d8a96'); } }

for (let x = 0; x < W; x++) for (let j = 0; j < 4; j++) M.put(x, HZ + j, ['#84aeb8', '#adafa7', '#888c8a', '#5d8a96'][j]);

/* ---------- Citadel Hill: mown slopes, star ramparts, barracks, the flag ---------- */
const ridge = x => 9 + 24 * Math.exp(-(((x - 266) / 62) ** 2)) + 8 * Math.exp(-(((x - 420) / 90) ** 2)) + (fbm(x * .03, 1, 3, 3) - .5) * 5;
for (let x = 90; x < 560; x++) { const h = ridge(x) * smooth(90, 150, x) * smooth(560, 500, x), slope = (ridge(x + 3) - ridge(x - 3)) / 6; for (let y = Math.round(HZ - h); y < HZ; y++) { const d = y - HZ + h; M.put(x, y, ramp(GRASS, .74 + slope * .42 - d / 60 + (fbm(x * .09, y * .34, 14, 2) - .5) * .30 + (d < 1 ? .12 : 0), x, y, .4), null, 0); } }
{ const y = Math.round(HZ - ridge(266)), arms = [[230, 242, 3, 3], [242, 254, 4, 1], [254, 268, 5, 0], [268, 280, 5, 0], [280, 292, 4, 1], [292, 303, 3, 3]]; // each arm of the star turns a lit or a shaded face to us
  arms.forEach(([a, b, h, low], k) => { for (let x = a; x < b; x++) { const f = y + 2 + low; for (let j = 0; j < h; j++) M.put(x, f - j, j === h - 1 ? (k % 2 ? '#659349' : '#c4d27e') : k % 2 ? (j === 0 || (x + j * 2) % 6 === 0 ? '#41474d' : '#63696c') : (x + j * 3) % 6 === 0 ? '#888c8a' : '#adafa7'); for (let q = f + 1; q < HZ - ridge(x); q++) M.put(x, q, k % 2 ? '#437440' : '#93b45a'); } });
  for (let i = 0; i < 20; i++) { M.put(256 + i, y - 4, i % 3 === 1 ? '#43211f' : '#c67b59'); M.put(256 + i, y - 5, i % 3 === 1 ? '#43211f' : '#e2ae88'); M.put(256 + i, y - 6, '#c67b59'); } M.rect(255, y - 7, 22, 1, '#63696c'); M.rect(258, y - 9, 2, 2, '#a2523c'); M.rect(273, y - 9, 2, 2, '#a2523c');
  for (let j = 0; j < 14; j++) M.put(266, y - 8 - j, '#f3f6ec'); M.sprite(267, y - 21, ['rwwr', 'rwwr', 'rwwr'], { r: '#c22f33', w: '#ffffff' }, SWAY(60));
  for (let i = 0; i < 26; i++) { const x = 300 - i, yy = Math.round(y + 7 + i * .34); M.put(x, yy, '#d0cec2'); } } // the path up from the clock

/* ---------- Downtown: concrete, brick, glass ---------- */
const KIND = { // wall, trim, window, then the same three in shade
  stone: ['#d0cec2', '#edeadd', '#5d8a96', '#888c8a', '#adafa7', '#41474d'], pale: ['#edeadd', '#ffffff', '#4590bb', '#9dbbd6', '#c6dae8', '#2a74a4'],
  brick: ['#a2523c', '#e2ae88', '#43211f', '#74372b', '#a2523c', '#43211f'], sand: ['#e2ae88', '#edeadd', '#74372b', '#a2523c', '#c67b59', '#43211f'],
  glass: ['#76b2d0', '#dfeef0', '#4590bb', '#1b5a8a', '#4590bb', '#134470'], dark: ['#63696c', '#adafa7', '#24292f', '#41474d', '#63696c', '#24292f'],
};
const tower = (x, w, top, kind, seed, base = HZ + 1) => {
  const side = Math.max(1, Math.round(w * .28)), P = KIND[kind];
  for (let y = top; y < base; y++) for (let i = 0; i < w; i++) {
    const s = i >= w - side ? 3 : 0, j = y - top; let c = P[s];
    if (kind === 'glass') { // sky and a passing cloud, broken by the floors
      const v = .74 - j / (base - top) * .62 + (fbm((x + i) * .10 + seed, j * .10 - i * .09, seed, 2) - .5) * 1.1; c = s ? ramp(['#134470', '#1b5a8a', '#2a74a4'], v, x + i, y, .2) : ramp(['#2a74a4', '#4590bb', '#76b2d0', '#a9d4ea', '#dfeef0'], v, x + i, y, .2); if (j % 4 === 3) c = P[s + 2]; if (!s && i % 4 === 0) c = '#a9d4ea';
    } else if (j > 1 && y < base - 1 && i > 0 && i < w - 1 && i !== w - side) {
      if (kind === 'pale') { if (j % 3 !== 0 && i % 3 !== 0) c = P[s + 2]; } else if (kind === 'dark') { if (j % 3 !== 0) c = P[s + 2]; } else if (j % 3 === 1 && i % 2 === 1) c = P[s + 2]; else if (j % 3 === 2 && i % 2 === 1 && kind === 'sand') c = P[s + 2];
      if (c === P[2] && !s && hash(i >> 2, j / 6 | 0, seed) < .24) c = kind === 'brick' || kind === 'sand' ? '#9dbbd6' : '#bfe0ef'; // blinds up, sky in the pane
    }
    if (j === 0) c = P[s + 1];
    if (i === w - side && j > 0 && kind !== 'glass') c = P[4];
    M.put(x + i, y, c, null, 1);
  }
};
const back = rng(44); for (let x = 122; x < 492;) { const w = back(6, 11) | 0, h = (15 + back(4, 22) + ridge(x) * .6) * smooth(116, 180, x) * smooth(500, 430, x); if (Math.abs(x - 263) > 38) tower(x, w, Math.round(HZ - h), ['stone', 'brick', 'stone', 'pale'][back(4) | 0], x); else back(4); x += w; }
for (let y = 150; y < HZ; y++) for (let x = 110; x < 500; x++) if (Math.abs(x - 266) > 42 && M.get(x, y)) { M.tint(x, y, '#bfe0ef', .50); M.crisp[y * W + x] = 1; } // the back rows sit in the air
const roof = (x, w, y, c = '#d0cec2', s = '#888c8a') => { M.rect(x, y - 3, w, 3, c); M.rect(x + w - 2, y - 3, 2, 3, s); M.rect(x, y - 4, w, 1, '#edeadd'); };
[[166, 14, 176, 'stone', 1], [182, 11, 168, 'pale', 2], [196, 17, 181, 'brick', 3], [214, 13, 172, 'glass', 4], [306, 16, 170, 'stone', 5], [324, 12, 160, 'pale', 6], [338, 19, 176, 'brick', 7], [378, 12, 164, 'glass', 9], [392, 16, 174, 'sand', 10], [410, 12, 170, 'pale', 11], [424, 18, 184, 'brick', 12], [444, 13, 181, 'dark', 13]].forEach(a => tower(...a));
roof(169, 6, 176); roof(199, 7, 181, '#c67b59', '#74372b'); roof(309, 6, 170); roof(343, 7, 176, '#c67b59', '#74372b'); roof(396, 6, 174);
tower(357, 20, 156, 'stone', 21); roof(362, 9, 156); // the Maritime Centre
for (let y = 162; y < HZ; y++) for (let i = 0; i < 14; i++) if (i % 3 !== 0 && (y - 156) % 3 !== 0) M.put(357 + i, y, '#63696c'); // its deep-set ribbon windows
for (const [x, y] of [[366, 152], [330, 159]]) { M.line(x, y - 6, x, y, '#888c8a'); M.put(x, y - 7, '#c22f33'); }
// Purdy's Wharf: two towers with cut-off corners, pale ribs over blue-green glass, standing on piles in the harbour.
for (const [x, w, top] of [[454, 17, 160], [474, 19, 150]]) {
  for (let y = top - 1; y < HZ + 3; y++) for (let i = 0; i < w; i++) {
    const j = y - top, cut = Math.max(0, 2 - j); if (i < cut || i >= w - cut) continue;
    const L = i < 3, R = i >= w - 5, f = L ? 1 : R ? -1 : 0, rib = L ? i === 0 : R ? (w - 1 - i) % 2 === 0 : (i - 3) % 3 === 0, v = .80 - j / (HZ - top) * .55 + (fbm(x * .3 + i * .10, j * .085 - i * .05, 8, 2) - .5) * .9;
    let c = R ? ramp(['#10251f', '#1f5560', '#2f6f55'], v, x + i, y, .2) : ramp(['#1f5560', '#3d8a8f', '#3d8a8f', '#86c3bf', '#bfe0ef'], v + f * .16, x + i, y, .2);
    if (j % 5 === 4 && !R) c = '#3d8a8f'; if (rib) c = R ? '#888c8a' : L ? '#ffffff' : '#edeadd';
    if (j < 3) c = R ? '#888c8a' : j === 1 ? '#86c3bf' : '#f3f6ec';
    if (y > HZ - 5) c = rib ? (R ? '#63696c' : '#d0cec2') : y > HZ - 3 ? '#134470' : '#24292f';
    M.put(x + i, y, c);
  }
  M.rect(x + 3, top - 4, w - 6, 3, '#edeadd'); M.rect(x + w - 6, top - 4, 3, 3, '#888c8a'); M.rect(x + 4, top - 3, w - 11, 1, '#3d8a8f'); M.rect(x + 4, top - 5, w - 8, 1, '#5da480');
}
for (const [x, y] of [[463, 154], [483, 144]]) { M.line(x, y - 6, x, y, '#888c8a'); M.put(x, y - 7, '#c22f33'); }
// The Old Town Clock: white base, a round of columns, the clock, a copper dome with a gilt ball.
{ const x = 292, y = 190; M.rect(x - 7, y - 4, 15, 5, '#ffffff'); M.rect(x + 4, y - 4, 4, 5, '#c6dae8'); for (const i of [-5, -2, 1]) M.put(x + i, y - 2, '#1b5a8a'); M.rect(x - 8, y - 5, 17, 1, '#888c8a');
  for (let j = 6; j < 10; j++) for (let i = -3; i < 4; i++) M.put(x + i, y - j, j === 9 ? '#f3f6ec' : i % 2 ? (i > 1 ? '#c6dae8' : '#ffffff') : '#5d8a96');
  for (let j = 10; j < 15; j++) for (let i = -2; i < 3; i++) M.put(x + i, y - j, i > 1 ? '#c6dae8' : '#ffffff'); M.rect(x - 1, y - 13, 2, 2, '#14275a');
  M.rect(x - 3, y - 15, 7, 1, '#c6dae8'); M.rect(x - 2, y - 16, 5, 1, '#5da480'); M.rect(x - 1, y - 17, 3, 1, '#5da480'); M.put(x + 1, y - 17, '#2f6f55'); M.put(x + 2, y - 16, '#2f6f55'); M.put(x, y - 18, '#f4b92f'); }

/* ---------- The waterfront: Historic Properties' gables, the terminal, the boardwalk ---------- */
const tree = (x, y, r) => { for (let j = -r; j <= r * .7; j++) for (let i = -r * 1.2; i <= r * 1.2; i++) if ((i / 1.2) ** 2 + j * j < r * r * (1.05 - hash(Math.round(x + i), y + j | 0, 3) * .3)) M.put(x + i, y + j, ramp(GRASS, .50 - i / r * .22 - j / r * .30, Math.round(x + i), Math.round(y + j), .3), SWAY(26)); };
for (const [x, r] of [[158, 4], [173, 3], [222, 4], [259, 5], [299, 5], [386, 5], [446, 5]]) tree(x, HZ - r - 3, r);
const WOOD = [['#888c8a', '#63696c', '#41474d'], ['#a2523c', '#74372b', '#41474d'], ['#ffffff', '#c6dae8', '#74372b'], ['#437440', '#295638', '#24292f'], ['#c67b59', '#a2523c', '#41474d'], ['#63696c', '#41474d', '#24292f'], ['#edeadd', '#adafa7', '#2f6f55']];
const shed = (x, w, h, k) => { // a gable end towards us: boards, eaves catching the sun, dark roof edge, square windows
  const [a, b, c] = WOOD[k % 7], y = HZ + 1, mid = (w - 1) / 2, pale = k % 7 === 2 || k % 7 === 6;
  for (let i = 0; i < w; i++) { const up = Math.max(0, Math.round((mid - Math.abs(i - mid)) * .8)); for (let j = 0; j < h + up; j++) M.put(x + i, y - j, j === h + up - 1 ? (i <= mid ? '#d0cec2' : c) : i > w - 3 ? b : j === 0 ? b : a); }
  for (let j = 2; j < h - 1; j += 4) for (let i = 2; i < w - 2; i += 3) { M.put(x + i, y - j, pale ? '#2a74a4' : '#24292f'); M.put(x + i, y - j - 1, pale ? '#1b5a8a' : '#a9d4ea'); }
};
const store = (x, w, h, [a, b], [c, d], gables = 0) => { // a long warehouse, its roof slope facing us
  const y = HZ + 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) M.put(x + i, y - j, i > w - 3 ? b : j === 0 ? b : a); for (let j = 2; j < h - 1; j += 3) for (let i = 2; i < w - 2; i += 3) { M.put(x + i, y - j, '#24292f'); M.put(x + i, y - j - 1, '#9dbbd6'); }
  for (let j = 0; j < 4; j++) for (let i = j; i < w - j; i++) M.put(x + i, y - h - j, j === 3 ? c : i > w - 4 - j ? '#24292f' : j ? c : d); for (let g = 0; g < gables; g++) { const gx = x + Math.round((g + .5) * w / gables); for (let j = 0; j < 4; j++) for (let i = -3 + j; i <= 3 - j; i++) M.put(gx + i, y - h - j - 1, i === 3 - j ? d : i === -3 + j ? '#edeadd' : a); }
};
const wr = rng(61); for (let x = 150; x < 446;) { const w = wr(8, 16) | 0, h = wr(5, 9) | 0, k = wr(7) | 0; if (x < 340 && !(x > 262 && x < 300)) shed(x, w, h, k); x += w + (wr() < .3 ? wr(2, 5) | 0 : 0); }
store(262, 36, 9, ['#888c8a', '#63696c'], ['#41474d', '#24292f']); // the Privateers' Warehouse, ironstone
store(192, 24, 8, ['#a2523c', '#74372b'], ['#63696c', '#41474d']); shed(302, 11, 7, 3); shed(314, 13, 7, 2);
store(330, 20, 7, ['#edeadd', '#adafa7'], ['#74372b', '#43211f']);
store(392, 50, 11, ['#e2ae88', '#a2523c'], ['#3d8a8f', '#1f5560'], 4); // the waterfront hotel under its sea-green roofs
M.rect(352, HZ - 5, 26, 6, '#c6dae8'); M.rect(351, HZ - 6, 28, 1, '#ffffff'); for (let x = 353; x < 377; x++) M.rect(x, HZ - 4, 1, 3, x % 4 === 0 ? '#ffffff' : '#1b5a8a'); M.rect(353, HZ - 5, 24, 1, '#2a74a4');
for (let x = 140; x < 500; x++) { M.put(x, HZ + 1, x % 9 === 0 ? '#adafa7' : '#edeadd'); M.put(x, HZ + 2, '#888c8a'); M.put(x, HZ + 3, x % 4 === 0 ? '#63696c' : '#24292f'); if (x % 18 === 4 && Math.abs(x - 463) > 12 && Math.abs(x - 484) > 12) M.rect(x, HZ - 3, 1, 4, '#41474d'); }
for (const [x, c, d] of [[208, '#ea5a48', '#c22f33'], [215, '#f4b92f', '#a3893a'], [322, '#ffffff', '#c6dae8'], [329, '#ea5a48', '#c22f33'], [404, '#f4b92f', '#a3893a']]) { M.rect(x - 2, HZ - 2, 3, 1, c); M.rect(x + 1, HZ - 2, 2, 1, d); M.put(x, HZ - 3, c); M.rect(x, HZ - 1, 1, 2, '#63696c'); } // awnings on the boardwalk
// CSS Acadia and a schooner at the museum wharf.
for (const [x, h] of [[232, 26], [240, 30], [247, 24]]) { for (const s of [-1, 1]) for (let j = 1; j < h - 5; j += 2) M.put(x + s * Math.round(j / (h - 4) * 7), HZ + 1 - h + j, '#41474d'); for (let j = 0; j < h; j++) M.put(x, HZ + 1 - j, j > h * .6 ? '#e2ae88' : '#a3893a'); M.line(x - 3, Math.round(HZ - h * .6), x + 3, Math.round(HZ - h * .6), '#74372b'); }
{ const y = HZ + 1; M.rect(224, y, 34, 2, '#24292f'); M.rect(222, y - 1, 37, 1, '#24292f'); M.rect(223, y - 2, 35, 1, '#ffffff'); M.rect(229, y - 5, 15, 3, '#ffffff'); M.rect(241, y - 5, 3, 3, '#c6dae8'); for (let i = 230; i < 241; i += 2) M.put(i, y - 4, '#1b5a8a'); M.rect(235, y - 11, 3, 6, '#f4b92f'); M.rect(237, y - 11, 1, 6, '#a3893a'); M.rect(235, y - 11, 3, 1, '#24292f'); M.rect(224, y + 2, 33, 1, '#c22f33'); }

/* ---------- Angus L. Macdonald Bridge, with a grey frigate alongside the Dockyard below it ---------- */
{ const y = HZ + 1; M.rect(498, y - 3, 30, 3, '#888c8a'); M.rect(495, y - 4, 33, 1, '#dfeef0'); M.rect(500, y - 1, 28, 1, '#41474d'); M.rect(499, y - 6, 4, 2, '#adafa7'); M.rect(496, y - 6, 3, 1, '#63696c');
  M.rect(509, y - 8, 15, 4, '#c6dae8'); M.rect(521, y - 8, 3, 4, '#888c8a'); M.rect(510, y - 11, 6, 3, '#dfeef0'); M.rect(510, y - 10, 5, 1, '#41474d'); M.rect(519, y - 12, 3, 4, '#adafa7'); M.rect(519, y - 12, 3, 1, '#41474d'); M.rect(516, y - 16, 2, 6, '#888c8a'); M.rect(516, y - 19, 1, 3, '#888c8a'); M.rect(515, y - 17, 3, 2, '#dfeef0'); }
{ const deckY = x => 190 - 5 * (1 - ((x - 566) / 70) ** 2) + smooth(620, 660, x) * 3, T = [530, 602], top = 146, cable = x => { const [a, b] = T; if (x < a) return lerp(196, top, smooth(0, 1, (x - 478) / (a - 478)) ** 1.1); if (x > b) return lerp(top, 194, ((x - b) / 52) ** .9); const u = (x - a) / (b - a) * 2 - 1; return lerp(183, top, u * u); };
  for (const x of [488, 506, 626]) for (let y = Math.round(deckY(x)) + 3; y < HZ + 1; y++) { M.put(x, y, '#5da480'); M.put(x + 2, y, '#2f6f55'); if ((y & 3) === 0) M.put(x + 1, y, '#2f6f55'); }
  for (let x = 470; x < W; x++) { const y = Math.round(x < 486 ? lerp(HZ - 8, deckY(486), (x - 470) / 16) : deckY(x)); if (x > 478) { const c = Math.round(cable(x)); if (c < y) { if (x % 4 === 0) for (let j = c + 1; j < y; j++) M.tint(x, j, '#2f6f55', .34) || (M.get(x, j) || M.put(x, j, mix(K.a[j * W + x] ? K.get(x, j) : S.get(x, j), '#2f6f55', .34))); M.put(x, c, '#2f6f55'); } }
    M.put(x, y - 1, x % 3 ? '#dfeef0' : '#888c8a'); M.put(x, y, '#adafa7'); M.put(x, y + 1, '#5da480'); M.put(x, y + 2, x % 4 < 2 ? '#2f6f55' : '#10251f'); M.put(x, y + 3, '#2f6f55'); }
  for (const x of T) { for (let y = top - 2; y < HZ + 2; y++) { const w = 4 + Math.round((y - top) / 34), k = (y - top) % 12, u = Math.round(k / 12 * w * 2) - w; if (Math.abs(u) < w) { M.put(x + u, y, '#5da480'); M.put(x - u, y, '#2f6f55'); } if (k === 0) for (let i = -w; i <= w; i++) M.put(x + i, y, '#5da480'); for (const s of [-1, 1]) { M.put(x + s * w, y, s < 0 ? '#86c3bf' : '#2f6f55'); M.put(x + s * w - s, y, s < 0 ? '#5da480' : '#5da480'); } } M.rect(x - 5, top - 3, 11, 1, '#86c3bf'); M.put(x, top - 4, '#c22f33'); M.rect(x - 8, HZ, 17, 3, '#d0cec2'); M.rect(x + 4, HZ, 5, 3, '#888c8a'); M.rect(x - 8, HZ + 2, 17, 1, '#63696c'); }
  for (const [x, c] of [[497, '#c22f33'], [519, '#ffffff'], [545, '#f4b92f'], [560, '#ffffff'], [579, '#14275a'], [590, '#ffffff'], [617, '#c22f33']]) M.rect(x, Math.round(deckY(x)) - 1, 2, 1, c); } // morning traffic

/* ---------- Georges Island: the fort under its turf, and the light ---------- */
{ const hill = x => 2 + 21 * Math.max(0, 1 - ((x - 82) / 58) ** 2) ** .8 + (fbm(x * .08, 3, 5, 3) - .5) * 3, y = HZ + 9;
  for (let x = 26; x < 148; x++) { const h = Math.round(hill(x)); if (h < 1) continue; const slope = (hill(x + 4) - hill(x - 4)) / 8; for (let j = 0; j < h; j++) M.put(x, y - j, ramp(GRASS, .50 + slope * .55 + j / h * .20 + (fbm(x * .11, j * .24, 8, 3) - .5) * .62 + (j === h - 1 ? .16 : 0), x, y - j, .35), null, 0); for (let j = 0; j < 3; j++) M.put(x, y + j, ramp(['#41474d', '#888c8a', '#d0cec2', '#edeadd'], .92 - j * .34 + (noise(x * .6, j, 4) - .5) * .8, x, y, .3)); }
  M.rect(66, HZ - 11, 26, 3, '#888c8a'); M.rect(66, HZ - 12, 26, 1, '#93b45a'); M.rect(84, HZ - 11, 8, 3, '#63696c'); for (let x = 68; x < 92; x += 5) M.put(x, HZ - 10, '#24292f'); for (let j = 0; j < 12; j++) M.put(77, HZ - 13 - j, '#dfeef0'); M.rect(75, HZ - 22, 5, 1, '#dfeef0');
  M.rect(52, HZ - 3, 9, 4, '#a2523c'); M.rect(51, HZ - 4, 11, 1, '#43211f'); M.rect(59, HZ - 3, 2, 4, '#74372b'); M.put(54, HZ - 1, '#ffffff'); M.put(57, HZ - 1, '#ffffff'); // the old barrack
  for (const [x, r] of [[40, 3], [101, 3], [108, 2]]) tree(x, HZ + 2 - Math.round(hill(x) * .3), r);
  const x = 126, b = HZ + 7; for (let j = 0; j < 27; j++) { const w = 4 - Math.round(j / 12); for (let i = -w; i <= w; i++) M.put(x + i, b - j, i < w * .3 ? '#ffffff' : i < w * .8 ? '#dfeef0' : '#9dbbd6'); if (j > 4 && j < 21) M.put(x + w - 1, b - j, '#ea5a48'); } M.put(x - 1, b - 1, '#41474d'); M.put(x - 1, b - 2, '#41474d'); M.put(x - 1, b - 14, '#41474d');
  M.rect(x - 4, b - 28, 9, 1, '#ffffff'); for (let i = -4; i <= 4; i += 2) M.put(x + i, b - 29, '#888c8a'); M.rect(x - 4, b - 30, 9, 1, '#63696c'); M.rect(x - 2, b - 32, 5, 3, '#76b2d0'); M.rect(x - 2, b - 32, 1, 3, '#c22f33'); M.rect(x + 2, b - 32, 1, 3, '#c22f33'); M.put(x, b - 31, '#ffffff'); M.rect(x - 3, b - 33, 7, 1, '#ea5a48'); M.rect(x - 2, b - 34, 5, 1, '#ea5a48'); M.rect(x + 1, b - 34, 2, 1, '#c22f33'); M.rect(x - 1, b - 35, 3, 1, '#c22f33'); M.put(x, b - 36, '#c22f33');
  M.rect(x + 7, b - 6, 11, 6, '#ffffff'); M.rect(x + 15, b - 6, 3, 6, '#9dbbd6'); M.rect(x + 6, b - 8, 13, 2, '#c22f33'); M.rect(x + 6, b - 8, 9, 1, '#ea5a48'); M.rect(x + 10, b - 4, 2, 2, '#1b5a8a'); }

/* ---------- Water: wind chop that grows as it nears us, short broken reflections under the city ---------- */
const soft = ['r', 'g', 'b'].map(k => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = (M.a[i] ? M : S)[k][i]; return blur(a, W, H, 2); }); // the shore, softened: chop never mirrors a window
const line = x => { let y = HZ + 4; if (x >= 26 && x < 148) while (M.a[y * W + x] && y < HZ + 13) y++; return y; }, SEA = ['#0d2f52', '#134470', '#1b5a8a', '#2a74a4', '#4590bb', '#76b2d0', '#a9d4ea'];
for (let x = 0; x < W; x++) for (let y = line(x); y < H; y++) {
  const e = line(x), t = clamp((y - HZ) / 146), d = y - e, q = 50 * Math.log(1 + 2.6 * t), u = x / (6 + 28 * t), wave = (u, q) => noise(u + q * .10, q * .92, 7) * .62 + noise(u * 2.2 - q * .08, q * 1.6, 19) * .38;
  const n = wave(u, q), lip = n - wave(u + .10, q + .60), gust = fbm(x * .006 - y * .006, y * .040, 12, 3); // lip: how much the wavelet faces the sky
  const v = .45 + smooth(.26, 0, t) * .13 - t * .10 + lip * .95 + (n - .5) * .30 + (gust - .5) * .70;
  let c = ramp(SEA, v, x, y, .18);
  if (d < 40 && noise(x * .075, y * .95, 23) > .30 + d / 62) { const a = Math.round(e - 2 - d * 1.35) * W + clamp(x + Math.round((noise(x * .08, y * .9, 3) - .5) * (2 + d * .2)), 0, W - 1); c = mix(c, [soft[0][a], soft[1][a], soft[2][a]], .62 * (1 - d / 44)); }
  M.put(x, y, c, WATER(120 + 90 * t | 0), 1);
}
{ const r = rng(29); for (let k = 0; k < 150; k++) { const t = r() ** 1.3, y = HZ + 8 + t * 138, x = r(W), w = 1 + t * r(3, 9), g = fbm(x * .007 - y * .01, y * .045, 12, 3); if (g < .47 || y < line(clamp(x | 0, 0, W - 1)) + 4) continue; for (let i = 0; i < w; i++) M.put(x + i, y - (i > w * .3 && i < w * .8 && w > 5 ? 1 : 0), i < w * .8 ? '#ffffff' : '#a9d4ea', WATER(190)); for (let i = 1; i < w; i++) M.put(x + i, y + 1, i % 3 ? '#76b2d0' : '#4590bb', WATER(170)); } } // whitecaps

/* ---------- Under way ---------- */
// A Halifax Transit ferry: navy hull, white house, yellow and blue panels, wheelhouse amidships.
{ const x = 184, y = 247, P = (a, b, w, h, c) => M.rect(x + a, y - b, w, h, c);
  for (let j = 0; j < 7; j++) { const k = [27, 29, 30, 31, 31, 32, 32][j]; P(-k, j, k * 2, 1, j === 6 ? '#ffffff' : j === 5 ? '#2a74a4' : '#14275a'); if (j < 5) P(17, j, k - 17, 1, '#0d2f52'); }
  P(-30, 14, 60, 8, '#ffffff'); P(-31, 15, 62, 1, '#dfeef0'); P(-21, 14, 14, 8, '#f4b92f'); P(6, 14, 9, 8, '#1b5a8a'); P(23, 14, 7, 8, '#c6dae8');
  for (const a of [-28, -23, -18, -13, 1, 7, 12, 17, 22, 26]) { P(a, 12, a > 25 ? 3 : 4, 4, '#24292f'); P(a, 12, 2, 1, '#94cbec'); P(a, 11, 1, 1, '#94cbec'); } P(-6, 13, 5, 7, '#24292f'); P(-6, 13, 1, 7, '#63696c');
  P(-28, 19, 56, 4, '#ffffff'); P(21, 19, 7, 4, '#c6dae8'); P(-17, 19, 12, 4, '#f4b92f'); P(5, 19, 7, 4, '#1b5a8a'); P(-28, 20, 56, 1, '#888c8a'); for (let a = -28; a < 28; a += 4) P(a, 20, 1, 2, '#63696c');
  for (const [a, c] of [[-25, '#c22f33'], [-22, '#14275a'], [-20, '#edeadd'], [-13, '#5da480'], [13, '#ea5a48'], [16, '#24292f'], [21, '#f4b92f'], [23, '#a2523c']]) { P(a, 23, 2, 1, '#e2ae88'); P(a, 22, 2, 3, c); } // passengers on the open deck
  P(-6, 25, 13, 6, '#ffffff'); P(3, 25, 4, 6, '#c6dae8'); P(-3, 24, 3, 3, '#1b5a8a'); P(-9, 30, 18, 4, '#24292f'); for (const a of [-8, -4, 0, 4]) P(a, 30, 3, 2, a > 2 ? '#4590bb' : '#94cbec'); P(-10, 31, 20, 1, '#ffffff'); P(-9, 32, 18, 1, '#f4b92f'); P(-7, 33, 14, 1, '#ffffff'); P(-9, 26, 18, 1, '#dfeef0');
  P(0, 46, 1, 13, '#63696c'); P(-4, 42, 9, 1, '#888c8a'); P(-2, 38, 5, 1, '#ffffff'); P(-3, 37, 7, 1, '#888c8a'); P(1, 46, 6, 3, '#c22f33'); P(3, 46, 2, 3, '#ffffff'); P(5, 35, 3, 2, '#14275a');
  for (let i = -84; i < 44; i++) { const k = i < -30 ? (i + 84) / 54 : 1; if (noise(i * .3, 1, 3) < .22 + k * .7) M.put(x + i, y + 1, '#ffffff', WATER(200)); if (noise(i * .22, 5, 3) < k * .62) M.put(x + i - 3, y + 2, noise(i * .3, 8, 3) > .5 ? '#a9d4ea' : '#ffffff', WATER(200)); if (noise(i * .2, 9, 3) < k * .38) M.put(x + i - 6, y + 3, '#76b2d0', WATER(200)); }
  P(28, 1, 9, 2, '#ffffff'); P(30, 3, 6, 2, '#ffffff'); P(31, 4, 3, 1, '#dfeef0');
  for (let j = 4; j < 17; j++) for (let i = -28; i < 28; i++) if (noise((x + i) * .12, (y + j) * 1.1, 9) > .40 + j * .022) M.put(x + i, y + j, j < 9 ? '#0d2f52' : i > -20 && i < -6 ? '#a3893a' : '#76b2d0', WATER(170)); }
const sail = (x, y, s, hull, heel = .16) => { // leaning away from the wind, main and jib full
  for (let j = 0; j < s; j++) { const m = Math.round(x + (s - j) * heel), a = Math.round((j / s) ** .85 * s * .40), b = Math.round(Math.max(0, j - s * .22) * .34); for (let i = 1; i <= a; i++) M.put(m + i, y - s + j, i > a * .62 ? '#c6dae8' : '#ffffff', SWAY(18)); for (let i = 1; i <= b; i++) M.put(m - i, y - s + j + 1, i < b * .4 ? '#dfeef0' : '#f3f6ec', SWAY(18)); M.put(m, y - s + j, '#63696c'); }
  const w = Math.round(s * .36); for (let i = -w; i <= w + 1; i++) { M.put(x + i, y + 1, i > w * .5 ? '#c6dae8' : '#ffffff'); if (i > -w && i < w) M.put(x + i, y + 2, hull); } for (let i = -w - 1; i < w * 2.6; i++) if (noise(i * .5, x, 3) > .38) M.put(x + i, y + 3, '#ffffff', WATER(200));
  for (let j = 4; j < s * .55; j++) for (let i = -w; i < w; i++) if (noise((x + i) * .2, (y + j) * 1.3, 9) > .46 + j * .012) M.tint(x + i + 2, y + j, '#dfeef0', .55); };
sail(566, 236, 29, '#c22f33'); sail(70, 244, 24, '#14275a', .2); sail(340, 226, 11, '#2f6f55'); sail(620, 223, 9, '#14275a'); sail(314, 224, 8, '#c22f33');
{ const x = 470, y = 248; M.rect(x - 9, y, 19, 2, '#ffffff'); M.rect(x - 7, y + 2, 16, 1, '#c22f33'); M.rect(x - 1, y - 5, 6, 5, '#f3f6ec'); M.rect(x, y - 4, 4, 2, '#134470'); M.rect(x - 2, y - 6, 8, 1, '#c22f33'); M.rect(x + 2, y - 12, 1, 6, '#888c8a'); for (let i = 10; i < 34; i++) if (hash(i, 1, 4) < .75) M.put(x + i, y + 1 + (i * .12 | 0), '#ffffff', WATER(200)); } // a lobster boat heading out

/* ---------- Our side: granite, rockweed, spruce, wild roses and lupins ---------- */
const shore = x => 356 - 74 * smooth(170, 0, x) - 22 * Math.exp(-(((x - 250) / 64) ** 2)) - 58 * smooth(500, 640, x) + (fbm(x * .03, 4, 8, 4) - .5) * 24;
for (let x = 0; x < W; x++) { const t = Math.round(shore(x)); for (let j = 1; j < 5; j++) if (noise(x * .16, 3, 4) > .22 + j * .11) F.put(x, t - j, j < 3 ? '#ffffff' : '#a9d4ea', WATER(110)); }
const GRANITE = { squash: .56, seed: 18, tone: .56, light: [-.55, -.85], rough: .20, cols: ROCK, moss: { at: .80, cols: ['#41474d', '#6b5a24', '#a3893a', '#adafa7', '#d0cec2'] }, wet: .20 };
boulders(F, { ...GRANITE, top: shore, size: 25 });
for (let x = 0; x < W; x++) { const t = Math.round(shore(x)), n = smooth(.42, .62, noise(x * .055, 9, 31)), h = Math.round(n * (6 + 6 * noise(x * .3, 2, 5))); for (let j = 0; j < h; j++) F.put(x, t + j, ramp(['#43211f', '#6b5a24', '#6b5a24', '#a3893a'], .78 - j / h * .55 + (noise(x * .7, j * .3, 6) - .5) * .9, x, t + j, .3), SWAY(14)); } // rockweed at the waterline
boulders(F, { ...GRANITE, top: x => shore(x) + 17 + 12 * fbm(x * .05, 7, 12, 3), size: 44, seed: 25, wet: 0, tone: .60, moss: { at: .76, cols: ['#41474d', '#63696c', '#888c8a', '#a3893a', '#d0cec2', '#edeadd'] } });
const NEEDLE = ['#10251f', '#1a3b2c', '#295638', '#437440', '#659349', '#93b45a'];
const spruce = (x, y, h, seed, tone = 0) => { // boughs in tiers, each drooping at the tip, sunlit on the left
  const r = rng(seed); for (let j = 0; j < h; j++) { F.put(x, y - j, j % 3 ? '#43211f' : '#41474d', SWAY(Math.round(j / h * 30))); if (h > 90) F.put(x + 1, y - j, '#24292f', SWAY(Math.round(j / h * 30))); }
  for (let j = Math.round(h * .06); j < h; j++) { const w = h * .150 * (1 - j / h) ** .82 + .6; for (let i = -Math.round(w); i <= w; i++) F.put(x + i, y - j, ramp(NEEDLE, .16 - i / w * .13 + (noise((x + i) * .4, j * .3, seed) - .5) * .30, x + i, y - j, .2), SWAY(Math.round(22 + 60 * j / h))); }
  for (let j = Math.round(h * .08); j < h; j += h > 70 ? 3 : 2) { const t = j / h, ln = h * .215 * (1 - t) ** .82 * r(.72, 1.16) + 1.5; for (const s of [1, -1]) { const l = ln * r(.8, 1.1); for (let i = 0; i <= l; i++) { const u = i / l, yy = y - j + u * u * ln * .32 - Math.sin(u * 3) * .8; for (let k = 0; k < 2 + (1 - u) * (h > 70 ? 4 : 2.4); k++) { if (k > 1 && hash(x + i * s, yy + k | 0, seed) < .34) continue; const v = .30 + tone + (s < 0 ? .20 : -.08) + u * .26 - k * .12 + (hash(i >> 1, j, seed) - .5) * .20 + (k === 0 ? .16 : 0); F.put(x + i * s, yy + k, ramp(NEEDLE, v, x + i, Math.round(yy) + k, .3), SWAY(Math.round(22 + 70 * t))); } } } }
  F.put(x, y - h, '#437440', SWAY(90)); F.put(x, y - h - 1, '#295638', SWAY(90)); };
spruce(-6, 318, 196, 1); spruce(40, 306, 84, 2, .02); spruce(8, 312, 168, 3, .03); spruce(80, 318, 58, 4, .05); spruce(112, 330, 40, 6, .06); spruce(632, 312, 96, 5, -.01); spruce(606, 322, 54, 7, .03);
const br = rng(71), SUN = [-.5, -.85], bush = (x, y, rx, ry, seed, roses) => { crown(F, x, y, rx, ry, GRASS, seed, { n: 26, size: [.30, .5], sun: SUN, sway: 30 }); for (let k = 0; k < roses; k++) { const a = br(Math.PI), d = br(.2, .85), px = Math.round(x + Math.cos(a) * d * rx), py = Math.round(y - Math.sin(a) * d * ry); F.rect(px, py, 2, 2, '#e46a98', SWAY(30)); F.put(px, py, '#f8b4c8', SWAY(30)); } }; // wild roses
for (const [x, dy, rx, ry, n] of [[6, -2, 22, 13, 7], [34, 2, 20, 11, 6], [60, 6, 16, 9, 6], [88, 9, 14, 8, 5], [108, 14, 11, 7, 4], [128, 16, 12, 7, 5], [166, 14, 9, 5, 3], [586, 8, 14, 8, 5], [610, 4, 14, 8, 4], [634, 2, 16, 10, 5], [568, 15, 9, 5, 3]]) bush(x, shore(clamp(x, 0, W - 1)) + dy, rx, ry, x + 40, n);
const lupin = (x, y, h, c) => { const [hi, lo] = c ? ['#a899e0', '#14275a'] : ['#f8b4c8', '#e46a98']; for (let j = 0; j < h; j++) { const t = j / h, fx = SWAY(Math.round(30 + 60 * t)); F.put(x, y - j, '#437440', fx); if (t > .40) { const w = t > .9 ? 0 : t > .72 ? 1 : 2; for (let i = -w; i <= w; i++) if ((j + Math.abs(i)) % 2 === 0 || i === 0) F.put(x + i, y - j, i > 0 ? lo : hi, fx); } } for (const [a, b] of [[-4, 3], [-3, 4], [-2, 3], [2, 4], [3, 5], [4, 4]]) F.put(x + a, y - Math.round(h * .2) - b + 3, a < 0 ? '#93b45a' : '#659349', SWAY(24)); };
for (const [x, h, c] of [[134, 17, 1], [140, 24, 0], [147, 28, 1], [153, 21, 1], [159, 15, 0], [18, 27, 1], [25, 22, 0], [31, 30, 1], [96, 18, 1], [102, 14, 0], [574, 14, 1], [580, 20, 1], [587, 24, 0], [594, 18, 1]]) lupin(x, Math.round(shore(x)) + 12, h, c);
// Gulls: three riding the wind, one resting on the rocks.
for (const [x, y, s] of [[528, 70, 6], [546, 58, 4], [514, 52, 4]]) for (let i = 1; i <= s; i++) { const b = y - (i < s * .6 ? i : Math.round(s * .6 * 2 - i)); M.put(x - i, b, i === s ? '#24292f' : '#ffffff', SWAY(40)); M.put(x + i, b, i === s ? '#24292f' : '#c6dae8', SWAY(40)); M.put(x, y, '#ffffff', SWAY(40)); }
{ const x = 262, y = Math.round(shore(262)) + 4; F.sprite(x - 4, y - 9, ['.ww......', 'ywk......', '.www.....', '.wwwgg...', '.wwwgggk.', '..wwwggkk', '...www...', '...y.y...', '...y.y...'], { w: '#ffffff', g: '#9dbbd6', k: '#24292f', y: '#f4b92f' }); }
print(resolve([S, K, M, F], PALETTE, { seam: .8 }), 'colours');
save(arguments[0] + '/harbour-day', [S, K, M, F]);

/* ---------- The ledge: the same wharf planks, dry and silvered by the sun ---------- */
ledge('harbour-day', ['#4b5852', '#6f7d74', '#8d9a8f', '#a7b2a4', '#bdc7b7', '#d0d8c8', '#dfe6d6', '#eef3e6', '#f9fbf3', '#b9a98c', '#d2c6ab', '#c7d0c0', '#d7dfce', '#aeb9ab'],
  (X, z, x, y) => {
    const w = .118, n = Math.round(X / w), px = z / LC.f, edge = w / 2 - Math.abs(X - n * w), len = 1.1 + hash(n, 2, 3), at = (z + hash(n, 1) * 3) / len, butt = offJoint(at, len), id = hash(n, Math.round(at), 4);
    if (edge < px * .75 || butt < px * .8) return y > 34 && Math.abs(x - 320) < 230 ? '#6f7d74' : Math.abs(x - 320) > 260 || y < 14 ? '#a7b2a4' : '#8d9a8f'; if (edge < px * 1.7 && X - n * w < 0) return '#f9fbf3';
    if (butt < .05 && Math.abs(edge - .026) < px * .7) return '#8d9a8f';
    const grain = fbm(X * 70, z * 2.2 + n * 7, 8, 3), knot = Math.hypot((X - n * w) / .02, (z - hash(n, 9) * 3 - .9) / .05);
    let v = .64 + (id - .5) * .36 + (grain - .5) * .48 + (y / LEDGE.lip) * .10; if (knot < 1) v -= .30; const c = grade([[0, '#8d9a8f'], [.25, '#a7b2a4'], [.45, '#bdc7b7'], [.65, '#d0d8c8'], [.85, '#dfe6d6'], [1, '#eef3e6']], v); return id > .84 ? mix(c, '#d2c6ab', .6) : c;
  }, ['#f9fbf3', '#eef3e6', '#d0d8c8', '#8d9a8f', '#6f7d74'],
  (x, j) => { const post = x % 128; if (post > 50 && post < 68) return post < 53 ? '#dfe6d6' : post > 64 ? '#a7b2a4' : (j + post) % 7 ? '#c7d0c0' : '#bdc7b7'; return j % 13 === 0 ? '#a7b2a4' : j % 13 === 1 ? '#eef3e6' : noise(x * .06, j * .9, 4) > .62 ? '#c7d0c0' : '#d7dfce'; });
