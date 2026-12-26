// Peggys Cove on a bright afternoon with the wind off the sea, from the granite south-east of the light, looking north-west.
// Left is the open Atlantic and St. Margarets Bay. Right is the cove, its sheds and St. John's church, brought closer than they are.
const HZ = 200, EYE = 3.4, C = camera({ f: 600, cx: 320, hy: HZ, y: EYE });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .34; F.seam = .34;

/* ---------- The lie of the land (the same in both paintings). Metres, sea level at 0, the light at x -2, z 82 ---------- */
// Glacier-worn backs of rock: [x, z, half width, half depth, height, turn]
const BACKS = [
  [-2, 90, 24, 27, 9.0, 0], [-1, 81, 9, 9, 9.0, 0], [-17, 83, 14, 11, 5.0, .1], [8, 78, 12, 19, 6.4, -.1], [-9, 68, 12, 9, 3.6, .2], [5, 62, 11, 13, 3.7, 0], // the headland and the Point
  [2.5, 45, 9, 20, 1.9, .1], [-7, 47, 6, 7, .8, .3], // the neck that joins it to us
  [1, 9, 46, 17, 1.4, 0], [15, 19, 17, 11, 1.25, 0], [-7.6, 13.5, 5.5, 5.5, 1.9, .3], [2.0, 11.5, 5, 6, 2.0, -.35], [10.5, 14.5, 6.5, 6, 1.95, .3], [-1.5, 22, 5.5, 5, 1.7, .1], // underfoot
];
const base = (x, z) => { let m = -3; for (const [cx, cz, rx, rz, h, t] of BACKS) { const c = Math.cos(t), s = Math.sin(t), a = ((x - cx) * c + (z - cz) * s) / rx, b = ((z - cz) * c - (x - cx) * s) / rz, v = h * (1 - a * a - b * b); if (v > m - 1.2) { const k = clamp(.5 + .5 * (v - m) / 1.2); m = lerp(m, v, k) + 1.2 * k * (1 - k) * .5; } } return m + (fbm(x * .16, z * .16, 41, 3) - .5) * 1.1 * smooth(-1, 2, m); };
// Frost and ice split the granite along two families of joints: long ones that run away from us, short ones across.
const TURN = .30, ct = Math.cos(TURN), st = Math.sin(TURN);
const joint = (x, z, w, len, seed) => {
  const X = x + (noise(x * .13, z * .13, seed + 1) - .5) * 3.4, Z = z + (noise(x * .11, z * .11, seed + 2) - .5) * 4.4, a = (X * ct + Z * st) / w, b = (Z * ct - X * st);
  const edge = i => i + (hash(i, 3, seed) - .5) * .62; let i = Math.floor(a); if (a < edge(i)) i--; else if (a >= edge(i + 1)) i++;
  const l = len * (.7 + .8 * hash(i, 5, seed)), v = b / l + hash(i, 7, seed) * 9, cut = j => j + (hash(i, j, seed + 3) - .5) * .5; let j = Math.floor(v); if (v < cut(j)) j--; else if (v >= cut(j + 1)) j++;
  return { id: (i * 131 + j) | 0, d: Math.min((a - edge(i)) * w, (edge(i + 1) - a) * w, (v - cut(j)) * l, (cut(j + 1) - v) * l), t: hash(i, j, seed + 4) };
};
const big = (x, z) => z < 34 ? joint(x, z, 2.7, 5.2, 60) : joint(x, z, 5.2, 9, 60), fine = (x, z) => joint(x, z, z < 34 ? 1.35 : 2.3, z < 34 ? 2.4 : 5, 90);
const POOLS = [[6, 12.7, 2.4, .87], [-5.1, 10.7, 2.4, .99], [-3.6, 13.1, 1.9, 1.13]]; // where rain and spray would lie: [x, z, reach, level]
const worn = (d, r) => { const q = Math.min(d / r, 1); return q < .22 ? q * 2.4 : q < .62 ? .528 + (q - .22) * .9 : .888 + (q - .62) * .295; }; // a steep side, a worn shoulder, a flat back
// Boulders the ice left behind: [x, z, size, seed]
const ERRATICS = [[-12.6, 80, 1.25, 3], [-9.4, 77.6, .9, 5], [6.2, 73.6, 1.25, 8], [8.7, 72.6, .85, 9], [11.8, 69.6, 1.1, 12], [4.4, 58, .8, 18], [-6.4, 62.6, .8, 21], [10.8, 55, .8, 24], [-4.7, 17.5, .42, 47], [-8.2, 17, .3, 52], [8.4, 15.4, .32, 44]];
const stone = (x, z, [cx, cz, s, seed]) => { const dx = x - cx, dz = z - cz, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz * 1.15) / s / (1 + .10 * Math.cos(3 * a + seed) + .06 * Math.cos(5 * a + seed * 2)); return d >= 1 ? -9 : s * (.95 + .4 * hash(seed, 1)) * Math.sqrt(1 - d ** 2.6) + dx * (hash(seed, 31) - .5) * .5; };
const stoneAt = (x, z) => ERRATICS.findIndex(e => stone(x, z, e) > 0);
const bare = (x, z) => {
  const b = base(x, z); if (b < -1.4) return b;
  const j = big(x, z), k = smooth(-1.4, .6, b); const f = smooth(28, 38, z), lean = hash(j.id, 8, 5) - .5; let h = b + (worn(j.d, lerp(.8, 1.9, f)) * lerp(.50, 1.25, f) - .4 + (j.t - .5) * lerp(.5, 1.1, f) + lean * lerp(.22, .25, f) * noise(x * .3, z * .3, j.id & 255) * 2) * k;
  for (const e of ERRATICS) { const v = stone(x, z, e); if (v > -1) h = Math.max(h, base(e[0], e[1]) + v + .7 * smooth(30, 40, z)); }
  if (z < 16) { const e = Math.hypot((x + 3.6) / 1.5, (z - 13.1) / 1.15) + (noise(x * 1.3, z * 1.3, 9) - .5) * .5; if (e < 1) h = Math.min(h, lerp(.98, h, smooth(.72, 1, e))); } // a worn bowl that holds the rain
  return h;
};
const pool = (x, z) => { for (const [cx, cz, r, y] of POOLS) if (Math.hypot(x - cx, z - cz) < r) { const deep = y - bare(x, z); if (deep > 0) return { deep, y }; } return null; };
const rock = (x, z) => { const p = z < 24 && pool(x, z); return p ? p.y : bare(x, z); };
const FAR = 150; // past this it is the village's own shore
const hill = (x, z) => { const a = (x - 88) / 82, b = (z - 262) / 98, r = 1 - a * a - b * b; return (r > 0 ? 12.5 * r ** .62 : r * 9) + (fbm(x * .06, z * .06, 45, 4) - .5) * 5 * smooth(-.05, .35, r); };
const ground = (x, z) => z > 135 ? hill(x, z) : rock(x, z);
const NEAR = 31, behind = (x, z) => ground(x, z) - 1.4 * smooth(NEAR, 23, z); // the near rock is its own layer, so what's behind it dips out of sight
const tone = (cols, v, x, y, seam) => { const n = cols.length - 1, f = clamp(v) * n, i = Math.min(n - 1, Math.floor(f)), t = (f - i - .5) / seam + .5; return hex(t > .88 || t > .12 && t > bayer(x, y) ? cols[i + 1] : cols[i]); }; // like ramp(), without the last few stray dots of the dither
/* ---------- Which rock is where ---------- */
const JOINT = new Int32Array(N), EDGE = new Float32Array(N), KIND = new Uint8Array(N), HUE = new Float32Array(N), SHADE = new Uint8Array(N), FINE = new Int32Array(N); // which block, how near its joint, 1 rock 2 turf 3 village shore, its own tint, 1 in shadow
const TOWER = { x: -1.9, z: 82, r: 2.5, y0: 8.6, y1: 23.5 };
const inShade = (x, y, z, f, D) => {
  for (let q = .12; q < 34; q *= 1.3) if (f(x + D[0] * q, z + D[2] * q) > y + D[1] * q + .03) return 1;
  const s = -((x - TOWER.x) * D[0] + (z - TOWER.z) * D[2]) / (D[0] ** 2 + D[2] ** 2); if (s <= 0) return 0; const h = y + D[1] * s;
  return h < TOWER.y1 && Math.hypot(x + D[0] * s - TOWER.x, z + D[2] * s - TOWER.z) < (h > 18 && h < 19 ? 2.9 : TOWER.r - (h - TOWER.y0) * .05) ? 1 : 0;
};
const lay = (L, f, opt, D) => land(L, C, (x, z) => Math.max(0, f(x, z)), (x, z, y, n, px, py) => {
  const i = py * W + px; if (y <= 0) { KIND[i] = 0; return '#000000'; }
  const near = z < 135, e = near ? stoneAt(x, z) : -1, j = e >= 0 ? { id: 90000 + e, d: 9, t: hash(e, 2, 9) * .6 } : near ? big(x, z) : { id: 0, d: 9, t: .5 }; JOINT[i] = j.id; EDGE[i] = j.d; HUE[i] = j.t; SHADE[i] = inShade(x, y, z, f, D);
  const damp = fbm(x * .17 + 3, z * .17, 71, 3), turf = near ? z > 40 && y > 2.3 && n[1] > .72 && damp > .60 - smooth(0, 14, x) * .10 && x > -12 && Math.hypot(x + 2, z - 80) > 6 : y > 1.6 + 1.5 * noise(x * .3, z * .3, 6) && damp > .36 + .25 * noise(x * .05, z * .04, 9);
  FINE[i] = near && e < 0 && noise(x * .22, z * .22, 13) > (z < 34 ? .33 : .56) ? fine(x, z).id : 0; const p = z < 24 && pool(x, z); KIND[i] = p ? 5 : near ? turf && e < 0 ? 2 : 1 : turf ? 4 : 3; return '#808080';
}, opt);
/** Turf finds its way into the joints near our feet. */
const seamGrass = (cols, sway) => { for (let y = 250; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  const i = y * W + x; if (KIND[i] !== 1 || !F.a[i] || KIND[i + W] !== 1 || JOINT[i] === JOINT[i + W] && JOINT[i] === JOINT[i + 1]) continue;
  const X = F.wx[i], Z = F.z[i], k = noise(X * .55, Z * .42, 33), clump = noise(x * .21, y * .06, 34); if (k < .58 || Z > 24 || clump < .46 || hash(x, y, 3) > .7) continue;
  const l = 2 + (clump - .46) * 34 * (.35 + .65 * hash(x, y, 4)) * Math.min(1, 14 / Z) | 0, a = (noise(x * .21 + 1.5, y * .06, 34) - clump) * -2.6 + (hash(x, y, 5) - .5) * .7; for (let j = -1; j < Math.min(10, l); j++) F.put(x + a * j * j * .09, y - j, cols[clamp(Math.floor(j / Math.max(3, l) * cols.length), 0, cols.length - 1)], SWAY(sway + j * 4));
} };
/* ---------- Things people built. Colours come in pairs: the side facing left, then the side facing right ---------- */
const LX = 306, TOP = 50, FOOT = 164; // the lighthouse stands here
const FACET = [-.819, -.174, .574, 9]; // where its corners fall, as a share of its half width
const faceAt = (x, r) => { const q = (x + .5 - LX) / r; return FACET.findIndex(e => q < e); };
/** Eight sides of white concrete, a flared gallery and a red iron lantern. T holds four tones for each part, left to right. */
const lighthouse = (L, T) => {
  const row = (y, r, tones) => { const h = Math.round(r); for (let x = LX - h; x < LX + h; x++) { const c = tones[faceAt(x, r)]; if (c) L.put(x, y, typeof c === 'function' ? c(x, y) : c); } };
  // the porch, low on the east side
  for (let x = LX + 17; x < LX + 33; x++) { const roof = FOOT - 21 + Math.round((x - LX - 17) * .28), end = x > LX + 29; for (let y = roof; y <= FOOT; y++) L.put(x, y, y < roof + 2 ? T.eave[end ? 1 : 0] : y === roof + 2 ? T.wall[3] : end ? T.wall[3] : T.wall[2]); }
  L.rect(LX + 22, FOOT - 12, 5, 13, T.door); L.rect(LX + 21, FOOT - 13, 7, 1, T.wall[3]); L.put(LX + 25, FOOT - 6, T.wall[1]);
  for (let y = 89; y <= FOOT; y++) row(y, 14.2 + 5.8 * ((y - 89) / 75) ** 1.35 + (y > FOOT - 3 ? 1.4 : 0), T.wall);
  for (let y = 81; y < 89; y++) row(y, 14.2 + 5 * ((88.5 - y) / 7.5) ** 1.8, T.flare);
  for (let y = 89; y < 93; y++) for (let x = LX - 13 + (y - 89); x < LX + 8; x++) if (L.get(x, y)) L.put(x, y, T.shade); // the gallery's own shadow
  row(80, 20, T.under); row(79, 20.4, T.wall);
  // three windows, one above the other, each with a hood and a sill
  for (const y of [97, 119, 141]) { const x = LX + 2; L.rect(x - 1, y - 1, 6, 1, T.hood); L.rect(x - 1, y, 1, 8, T.wall[3]); L.rect(x, y, 4, 7, T.pane[0]); L.rect(x, y + 3, 4, 1, T.wall[2]); L.put(x, y, T.pane[1]); L.put(x + 1, y, T.pane[1]); L.put(x, y + 1, T.pane[1]); L.rect(x - 1, y + 7, 6, 1, T.hood); }
  // lantern: red panels, glass, a cap like a hat, and the vent on top
  for (let y = 71; y < 79; y++) row(y, 11.6, y === 71 ? T.redLight : y === 78 ? T.redDark : T.red);
  for (let y = 63; y < 71; y++) for (let x = LX - 12; x < LX + 12; x++) { const q = (x + .5 - LX) / 11.6, bar = [-.96, -.819, -.174, .574, .96].some(e => Math.abs(q - e) < .045); L.put(x, y, bar ? T.redDark[faceAt(x, 11.6)] : T.glass(x, y), bar ? null : T.glassFx); }
  for (let y = 54; y < 63; y++) row(y, 2.4 + 12.4 * ((y - 53.5) / 8.5) ** 1.12, y === 62 ? T.redDark : T.red);
  row(53, 2, T.redDark); row(52, 3, T.red); row(51, 3, T.red); row(50, 1.6, T.red); L.put(LX, 49, T.red[2]); L.put(LX, 48, T.red[2]);
  // gallery rail
  for (const y of [72, 75]) for (let x = LX - 20; x < LX + 20; x++) if (Math.abs(x + .5 - LX) > 11.6) L.put(x, y, T.rail[x < LX ? 0 : 1]);
  for (const x of [-20, -16, -13, 12, 15, 19]) for (let y = 71; y < 79; y++) L.put(LX + x, y, T.rail[x < 0 ? 0 : 1]);
};
/** A gabled building in pixels. g: width of the gable end, l: of the long side, h: wall, r: roof. The gable is on the left unless flip. */
const gabled = (L, x, y, { g, l, h, r, flip, wall, roof, trim, win, stilts = 0, post, boards = 0, door, chimney }) => {
  const w = g + l, at = i => flip ? x + w - 1 - i : x + i, gw = wall[flip ? 1 : 0], lw = wall[flip ? 0 : 1], ro = roof[flip ? 0 : 1], rt = roof[flip ? 1 : 0];
  for (let i = 1; i < w - 1; i += Math.max(3, Math.round(w / 7))) for (let j = 1; j <= stilts; j++) L.put(at(i), y + j, post[j > stilts - 2 ? 1 : 0]);
  if (chimney) { const c = at(Math.round(g / 2 + l * .55)); L.rect(c, y - h - r - 3, 2, 4, chimney); }
  for (let i = 0; i < w; i++) { const end = i < g, k = end ? r * (1 - Math.abs(i - (g - 1) / 2) / (g / 2)) : 0; for (let j = 0; j < h + Math.round(k); j++) L.put(at(i), y - j, boards && j % boards === boards - 1 ? (end ? wall[2] || lw : wall[3] || wall[2] || gw) : end ? gw : lw); }
  for (let j = 0; j <= r; j++) { const s = Math.round(j * (g / 2) / r); for (let i = g - 1 - s; i < w + (j ? 0 : 1) - s; i++) L.put(at(i), y - h - j, j === r ? rt : ro); L.put(at(g - 1 - s), y - h - j, trim || rt); L.put(at(s - (j ? 0 : 1)), y - h - j, trim || rt); }
  const pane = (i, j, a, b, k) => { for (let p = 0; p < a; p++) for (let q = 0; q < b; q++) win(L, at(i + p), y - j - q, p, q, k); };
  if (win) { const n = Math.max(1, Math.floor(l / 6)); if (h > 5) { for (let k = 0; k < n; k++) pane(g + Math.round((k + .5) * l / n) - 1, h > 9 ? h - 4 : 3, 2, Math.min(3, h - 4), k); if (h > 9) for (let k = 0; k < n; k++) pane(g + Math.round((k + .5) * l / n) - 1, 2, 2, 3, k + 5); if (g > 6) { pane(Math.round(g / 2) - 1, h - 1, 2, 3, 20); if (h > 7) pane(Math.round(g / 2) - 1, 2, 2, 3, 21); } } }
  if (door) { L.rect(at(g + Math.round(l * .62)), y - Math.min(5, h - 2), 2, Math.min(6, h - 1), door); }
};
/** St. John's: white boards, red roofs with green edges, the steeple at one end. */
const church = (L, x, y, T) => {
  gabled(L, x + 5, y, { g: 9, l: 17, h: 6, r: 9, wall: T.wall, roof: T.roof, trim: T.trim });
  gabled(L, x, y, { g: 8, l: 6, h: 5, r: 6, wall: T.wall, roof: T.roof, trim: T.trim });
  for (const [i, j, h] of [[3, 2, 4], [4, 2, 4], [17, 2, 3], [20, 2, 3], [23, 2, 3]]) for (let q = 0; q < h; q++) T.win(L, x + i, y - j - q, i, q, i);
  const s = x + 27; for (let j = 0; j < 15; j++) for (let i = 0; i < 6; i++) L.put(s + i, y - j, T.wall[i < 2 ? 0 : 1]); for (let q = 0; q < 3; q++) { T.win(L, s + 3, y - 8 - q, 0, q, 9); L.put(s + 3, y - 1 - q, T.door); L.put(s + 4, y - 1 - q, T.door); }
  for (let j = 0; j < 21; j++) { const w = (j < 2 ? 4 : 3.2) * (1 - j / 22); for (let i = Math.round(-w); i < Math.round(w); i++) L.put(s + 3 + i, y - 15 - j, T.roof[i < -w * .25 ? 0 : 1]); }
  L.put(s + 3, y - 36, T.cross); L.put(s + 3, y - 37, T.cross); L.put(s + 2, y - 37, T.cross); L.put(s + 4, y - 37, T.cross); L.put(s + 3, y - 38, T.cross);
};
/** A Cape Island boat: high bow, low working deck, the house well forward. n is its length, dir -1 points left. */
const caper = (L, x, y, n, dir, T) => {
  const at = u => x + (dir > 0 ? -u : u), up = u => 4 + 7 * Math.max(0, 1 - u / (n * .62)) ** 1.6, k = n / 46;
  for (let u = 0; u < n; u++) { const h = Math.round(up(u) * k), rake = Math.round(u < 6 * k ? 0 : 0); for (let j = 0; j <= h; j++) { if (u < (h - j < 0 ? 0 : (h - (h - j)) * -.45 + h * .45 - .5)) continue; L.put(at(u), y - j, j === h ? T.gunwale : j === 0 ? T.boot : j === h - 1 || u < n * .2 && dir < 0 ? T.hull[0] : T.hull[1]); } }
  const a = Math.round(n * .22), b = Math.round(n * .50), d = Math.round(6 * k), t = Math.round(9 * k); // the house
  for (let u = a; u < b; u++) { const s = y - Math.round(up(u) * k); for (let j = 1; j <= t; j++) { if (u < a + j * .3 * k) continue; L.put(at(u), s - j, T.house[u < a + 3 ? 0 : 1]); } for (let j = 0; j < Math.round(3 * k); j++) if (u > a + 2 && u < b - 1 && (u - a) % Math.max(3, Math.round(5 * k)) !== 0) T.win(L, at(u), y - Math.round(up((a + b) / 2) * k) - d - j + 1, u, j, 3); }
  const roof = y - Math.round(up(a) * k) - t; for (let u = a - 1; u < b + 2; u++) L.put(at(u), roof + 1, T.roof);
  const m = Math.round(n * .46); for (let j = 0; j < Math.round(15 * k); j++) L.put(at(m), roof - j, T.mast); for (let j = 0; j < Math.round(9 * k); j++) L.put(at(m + j), roof - Math.round(10 * k) + Math.round(j * .5), T.mast); if (T.lamp) L.put(at(m), roof - Math.round(15 * k), T.lamp, LIGHT(140));
  if (n > 30) { L.rect(at(n * .72) - 2, y - Math.round(up(n) * k) - 3, 4, 3, T.gear[0]); L.put(at(n * .66), y - Math.round(up(n) * k) - 1, T.gear[1]); L.put(at(n * .8), y - Math.round(up(n) * k) - 1, T.gear[1]); }
};
const dory = (L, x, y, n, T) => { for (let u = 0; u < n; u++) { const q = Math.abs(u / (n - 1) * 2 - 1), h = 2 + (q > .72 ? 1 : 0) + (q > .93 ? 1 : 0); for (let j = 0; j < h; j++) if (!(j === 0 && q > .8)) L.put(x + u, y - j, j === h - 1 ? T[1] : T[0]); } };
const shoreRow = x => { let y = HZ + 40; while (y > HZ && !(M.a[y * W + x] && KIND[y * W + x] > 2)) y--; return y; }; // the far waterline in this column
const rise = (x, z) => Math.round(C.sy(hill((x - C.cx) * z / C.f, z), z)); // the row where the village ground shows, z metres away
const PALETTE = [
  '#4b9bd9', '#5ea9df', '#75b6e4', '#94c8ea', '#b4d9ed', '#cfe6ee', '#e9f3ee', '#ffffff',
  '#0b3450', '#114a6b', '#1a6284', '#2a7f98', '#4fa3ab', '#8ccac4', '#cdeae2',
  '#211f28', '#38343e', '#54505c', '#76707a', '#9a9292', '#bcb0a6', '#d8cab8', '#ecdfca', '#fbf4e2', '#c9a58c', '#e5c5a6',
  '#4a3a24', '#7a5c2c', '#26352c', '#3f5236', '#647340', '#8d8f4a', '#bdb165', '#9a5a34',
  '#d6dfec', '#a8b6d0', '#b3b1bb', '#8a8da2', '#666a82', '#464a60', '#d8412f', '#a62a2c', '#6c1f2a', '#f2cf74', '#c79a48', '#4f9db0', '#2f6f88', '#4c7f5e', '#ff9a4a',
];
const D = [-.76, .54, -.36]; { const k = Math.hypot(...D); for (let i = 0; i < 3; i++) D[i] /= k; } // the sun: south-west, over our left shoulder

/* ---------- Sky ---------- */
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S.put(x, y, grade([[0, '#4b9bd9'], [10, '#4b9bd9'], [66, '#5ea9df'], [116, '#75b6e4'], [154, '#94c8ea'], [180, '#b4d9ed'], [195, '#cfe6ee'], [201, '#e9f3ee']], y < 6 ? 0 : y + (fbm(x * .006, y * .03, 4, 3) - .5) * 10 + smooth(6, 60, y) * 26 * Math.max(0, 1 - Math.hypot(x + 40, (y - 200) * 1.2) / 420) ** 1.3 * 1.6), null, 0);

/* ---------- Light on the land ---------- */
const GREY = ['#211f28', '#38343e', '#54505c', '#76707a', '#9a9292', '#bcb0a6', '#d8cab8', '#ecdfca', '#fbf4e2'], ROSE = ['#211f28', '#38343e', '#54505c', '#76707a', '#9a9292', '#bcb0a6', '#e5c5a6', '#ecdfca', '#fbf4e2'], TURF = ['#26352c', '#3f5236', '#647340', '#8d8f4a', '#bdb165'], WET = ['#211f28', '#211f28', '#38343e', '#464a60', '#54505c', '#76707a', '#9a9292'], WEED = ['#211f28', '#4a3a24', '#7a5c2c', '#c79a48'], COOL = ['#211f28', '#38343e', '#464a60', '#666a82', '#8a8da2', '#b3b1bb', '#d8cab8']; // shade is lit by the sky, so it runs cool
const cloudShade = (X, Z) => 1 - .95 * smooth(.40, .60, smooth(11.5, 6.5, Z + (fbm(X * .22, Z * .3, 77, 2) - .5) * 4 + X * .55)); // a cloud is passing over the rock we stand on
const VEINS = [[.42, 11.6, .035], [.50, 12.5, .016], [-.30, 17.6, .03]]; // pale dykes, older than the joints they cross: [slope, start, half width]
const light = L => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!L.lit[i] || !KIND[i]) continue;
    const n = [L.nx[i], L.ny[i], L.nz[i]], X = L.wx[i], Y = L.wy[i], Z = L.z[i], sun = (SHADE[i] ? 0 : Math.max(0, n[0] * D[0] + n[1] * D[1] + n[2] * D[2])) * cloudShade(X, Z);
    let v = .12 + .17 * n[1] - n[0] * .07 + sun * .76 + (HUE[i] - .5) * .07, c;
    if (KIND[i] === 5) { const deep = pool(X, Z).deep, k = (noise(X * .9, Z * 4, 3) - .5) * .8 + smooth(9, 20, Z) * .35; c = deep < .02 ? hex('#54505c') : tone(['#5ea9df', '#75b6e4', '#94c8ea', '#b4d9ed', '#cfe6ee'], k + .34, x, y, .4); L.fx[i * 3] = 60; }
    else if (KIND[i] === 2 || KIND[i] === 4) c = tone(TURF, v * .95 + (fbm(X * .7, Z * .7, 5, 2) - .5) * .5, x, y, .5);
    else {
      const wet = KIND[i] === 1 ? smooth(1.6, .9, Y + (fbm(X * .5, Z * .5, 8, 2) - .5) * 1.5) * (Z > 33 || X < -4 ? 1 : .5) * (Z < 20 ? 0 : 1) : smooth(1.2, .6, Y);
      if (EDGE[i] < .3 && KIND[i] === 1) v -= .10 * (1 - EDGE[i] / .3);
      if (Z < 34) v += (fbm(X * 2.2, Z * 2.2, 19, 2) - .5) * .10;
      if (KIND[i] === 1 && Z < 30 && VEINS.some(([k, b, w]) => Math.abs(X * k + Z - b - (noise(X * .7, 4, 8) - .5) * .35) < w * Z / 8)) { v += .13; c = tone(['#54505c', '#76707a', '#9a9292', '#c9a58c', '#e5c5a6', '#fbf4e2'], v, x, y, .5); }
      else if (Y < .5 + noise(X * .9, Z * .9, 23) * .5 && Z > 20) c = tone(WEED, v * .8 + (noise(X * 2.4, Z * 2.4, 24) - .5) * .5, x, y, .5);
      else c = wet > .5 ? tone(WET, v * .9, x, y, .5) : sun < .10 ? tone(COOL, .47 - n[0] * .75 - n[2] * .25 - (1 - n[1]) * .5 - (SHADE[i] ? .16 : 0) + (HUE[i] - .5) * .10 + (Z < 34 ? (fbm(X * 1.6, Z * 1.6, 19, 2) - .5) * .16 : 0) - (EDGE[i] < .3 ? .12 * (1 - EDGE[i] / .3) : 0) - wet * .2, x, y, .5) : tone(HUE[i] > .66 ? ROSE : GREY, v - wet * .25, x, y, .5);
    }
    L.r[i] = c[0]; L.g[i] = c[1]; L.b[i] = c[2];
  }
  // Joints are one dark pixel wide with a lit lip on the sunny side. Hairlines are fainter.
  const down = ([r, g, b]) => { let k = GREY.findIndex(c => { const h = hex(c); return Math.abs(h[0] - r) + Math.abs(h[1] - g) + Math.abs(h[2] - b) < 40; }); return GREY[Math.max(1, (k < 0 ? 5 : k) - 2)]; };
  for (let y = 1; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const i = y * W + x; if (KIND[i] !== 1) continue; const a = i + 1, b = i + W;
    if (KIND[a] === 1 && JOINT[a] !== JOINT[i] || KIND[b] === 1 && JOINT[b] !== JOINT[i]) L.put(x, y, L.z[i] < 22 ? '#211f28' : '#38343e');
    else if (FINE[i] && (KIND[a] === 1 && FINE[a] && FINE[a] !== FINE[i] || KIND[b] === 1 && FINE[b] && FINE[b] !== FINE[i])) L.put(x, y, down([L.r[i], L.g[i], L.b[i]])); }
};
const grow = L => { const r = rng(12); for (let y = 2; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (KIND[i] !== 2 && KIND[i] !== 4) continue; const h = KIND[i] === 4 ? 1 : 2; if (KIND[i - W] !== KIND[i] && r() < .5) for (let j = 1; j <= h * r(.5, 1.4); j++) L.put(x + (j > 1 ? 1 : 0), y - j, ['#647340', '#8d8f4a', '#bdb165'][r(3) | 0], SWAY(50)); else if (KIND[i] === 2 && L.fx[i * 3 + 2] === 0) L.fx[i * 3 + 2] = 26; } };
lay(F, ground, { near: 5, far: NEAR, grow: 1.004, min: .03, eps: 1 }, D); light(F); seamGrass(['#26352c', '#3f5236', '#647340', '#8d8f4a', '#bdb165'], 16); for (let i = 0; i < N; i++) if (!KIND[i] && !F.fx[i * 3 + 2] || F.z[i] > NEAR) F.a[i] = 0;
KIND.fill(0); lay(M, behind, { near: 5, far: 2000, grow: 1.004, min: .03, eps: 1 }, D); light(M); grow(M);
for (let i = 0; i < N; i++) if (!KIND[i]) M.a[i] = 0; // the sea is painted last, so it can hold reflections
// The far side of St. Margarets Bay, very low and blue.
for (let x = 34; x < 420; x++) { const h = 1.2 + 3.2 * fbm(x * .022, 3, 9, 3) * smooth(34, 120, x) + 1.6 * Math.exp(-(((x - 196) / 26) ** 2)); for (let j = 0; j < Math.round(h); j++) if (!M.a[(HZ - 1 - j) * W + x]) M.put(x, HZ - 1 - j, j < 1 ? '#75b6e4' : '#94c8ea'); }

const HEAD = KIND.slice(), rockAgain = keep => { for (let i = 0; i < N; i++) if (M.z[i] < 135 && (HEAD[i] === 1 || HEAD[i] === 2)) { M.r[i] = keep[0][i]; M.g[i] = keep[1][i]; M.b[i] = keep[2][i]; M.crisp[i] = keep[3][i]; } }, KEEP = [M.r, M.g, M.b, M.crisp].map(a => a.slice()); // the headland stands in front of the village

/* ---------- The village ---------- */
const PANE = c => (L, x, y, p, q) => L.put(x, y, q === 0 && c ? c : p ? '#2f6f88' : '#0b3450');
const WHITE = ['#ffffff', '#d6dfec', '#d6dfec', '#a8b6d0'], SLATE = ['#76707a', '#54505c'], POST = ['#54505c', '#211f28'];
const village = [ // [x, distance, building]
  [414, 262, { g: 6, l: 9, h: 6, r: 4, wall: WHITE, roof: SLATE }],
  [441, 236, { g: 8, l: 13, h: 9, r: 5, wall: WHITE, roof: SLATE, chimney: '#a62a2c' }],
  [470, 262, { g: 7, l: 11, h: 7, r: 5, wall: ['#f2cf74', '#c79a48'], roof: SLATE, trim: '#ffffff', flip: 1, chimney: '#a62a2c' }],
  [484, 230, { g: 10, l: 13, h: 11, r: 6, wall: ['#4f9db0', '#2f6f88'], roof: SLATE, trim: '#ffffff' }],
  [557, 256, { g: 7, l: 10, h: 7, r: 5, wall: ['#bcb0a6', '#9a9292'], roof: ['#d8412f', '#a62a2c'], trim: '#ffffff' }],
  [569, 232, { g: 10, l: 15, h: 11, r: 6, wall: WHITE, roof: SLATE, flip: 1, chimney: '#a62a2c' }],
  [601, 262, { g: 7, l: 11, h: 7, r: 4, wall: ['#f2cf74', '#c79a48'], roof: SLATE, trim: '#ffffff' }],
  [622, 246, { g: 8, l: 12, h: 8, r: 5, wall: WHITE, roof: SLATE }],
];
for (const [x, h] of [[508, 20], [547, 22], [596, 21]]) { const y = rise(x, 238); M.rect(x, y - h, 1, h + 1, '#54505c'); M.rect(x - 2, y - h + 2, 5, 1, '#54505c'); }
for (const [x, z, b] of village) gabled(M, x, Math.max(rise(x + 4, z), rise(x + b.g + b.l - 3, z)) + 1, { win: PANE(), ...b });
church(M, 518, rise(534, 262) + 1, { wall: WHITE, roof: ['#d8412f', '#a62a2c'], trim: '#4c7f5e', door: '#6c1f2a', cross: '#d6dfec', win: (L, x, y) => L.put(x, y, '#2f6f88') });
const SHINGLE = ['#bcb0a6', '#76707a', '#9a9292', '#54505c'];
const sheds = [
  [450, { g: 9, l: 12, h: 7, r: 6, wall: SHINGLE, roof: SLATE, stilts: 5, post: POST, boards: 3, door: '#38343e' }],
  [480, { g: 11, l: 17, h: 8, r: 8, wall: ['#d8412f', '#a62a2c', '#a62a2c', '#6c1f2a'], roof: SLATE, trim: '#ffffff', stilts: 5, post: POST, boards: 3, door: '#ffffff' }],
  [510, { g: 9, l: 12, h: 6, r: 6, wall: SHINGLE, roof: SLATE, stilts: 5, post: POST, boards: 3, door: '#2f6f88', flip: 1 }],
  [546, { g: 11, l: 16, h: 9, r: 8, wall: SHINGLE, roof: SLATE, stilts: 5, post: POST, boards: 3, door: '#38343e' }],
  [580, { g: 8, l: 10, h: 6, r: 6, wall: ['#4c7f5e', '#3f5236', '#3f5236', '#26352c'], roof: SLATE, trim: '#ffffff', stilts: 5, post: POST, boards: 3, flip: 1 }],
];
for (const [a, b] of [[444, 536], [541, 602]]) for (let x = a; x < b; x++) { const y = shoreRow(x) - 1; M.put(x, y, '#9a9292'); M.put(x, y + 1, '#54505c'); if (x % 5 === 0) for (let j = 2; j < 6; j++) M.put(x, y + j, '#38343e'); }
for (const [x, b] of sheds) gabled(M, x, shoreRow(x + 10) - 2, { win: PANE(), ...b });

/* ---------- Boats, and the wharf on our side ---------- */
const ashore = M.r.slice(), ashoreG = M.g.slice(), ashoreB = M.b.slice(), ashoreA = M.a.slice(); // the far shore alone, for its reflection
const HOUSE = { house: ['#ffffff', '#d6dfec'], roof: '#ffffff', mast: '#54505c', gear: ['#7a5c2c', '#ff9a4a'], win: PANE(), gunwale: '#ffffff' };
const boats = []; for (const [f, x, y, n, dir, T] of [[caper, 496, 223, 27, -1, { hull: ['#2f6f88', '#114a6b'], boot: '#0b3450' }], [caper, 542, 238, 45, 1, { hull: ['#d8412f', '#a62a2c'], boot: '#6c1f2a' }], [dory, 520, 246, 15, 0, 0]]) { const was = M.r.slice(), wa = M.a.slice(); if (T) f(M, x, y, n, dir, { ...HOUSE, ...T }); else f(M, x, y, n, ['#d6dfec', '#4f9db0']); boats.push([x - (dir < 0 || !dir ? 2 : n), x + (dir > 0 ? 2 : n), y, i => was[i] !== M.r[i] || wa[i] !== M.a[i]]); }
{ const y0 = 224; // the deck: planks on spruce posts, dark with weed where the tide reaches them
  for (const [x, h] of [[596, 15], [604, 17], [613, 15], [621, 18], [630, 16], [638, 17]]) for (let j = 0; j < h; j++) { M.put(x, y0 + 2 + j, j > h - 6 ? '#4a3a24' : '#76707a'); M.put(x + 1, y0 + 2 + j, j > h - 6 ? '#211f28' : '#38343e'); }
  M.line(605, y0 + 4, 620, y0 + 14, '#54505c'); M.line(622, y0 + 14, 638, y0 + 4, '#54505c');
  M.rect(590, y0, 50, 1, '#d8cab8'); M.rect(590, y0 + 1, 50, 1, '#9a9292'); M.rect(590, y0 + 2, 50, 1, '#38343e');
  gabled(M, 608, y0 - 1, { g: 19, l: 30, h: 20, r: 14, wall: ['#bcb0a6', '#76707a', '#9a9292', '#54505c'], roof: ['#76707a', '#54505c'], trim: '#ffffff', boards: 3 });
  M.rect(614, y0 - 13, 7, 13, '#ffffff'); M.rect(615, y0 - 12, 5, 12, '#2f6f88'); M.put(619, y0 - 6, '#f2cf74'); M.rect(615, y0 - 26, 5, 6, '#ffffff'); M.rect(616, y0 - 25, 3, 4, '#0b3450'); M.put(616, y0 - 25, '#94c8ea');
  M.rect(630, y0 - 15, 7, 8, '#ffffff'); M.rect(631, y0 - 14, 5, 6, '#0b3450'); M.rect(631, y0 - 11, 5, 1, '#d6dfec'); M.rect(633, y0 - 14, 1, 6, '#d6dfec');
  // floats hung out to dry
  for (const [x, y, c, d] of [[610, 14, '#ff9a4a', '#d8412f'], [612, 11, '#ffffff', '#d8412f'], [623, 14, '#f2cf74', '#2f6f88'], [625, 11, '#d8412f', '#ffffff']]) { M.put(x, y0 - y - 1, '#38343e'); M.rect(x, y0 - y, 2, 2, c); M.rect(x, y0 - y + 2, 2, 2, d); }
  // lobster traps, stacked
  const trap = (x, y) => { M.rect(x, y - 3, 9, 4, '#4a3a24'); M.rect(x + 1, y - 4, 7, 1, '#c79a48'); M.rect(x, y - 3, 1, 3, '#c79a48'); M.rect(x + 8, y - 3, 1, 3, '#7a5c2c'); M.rect(x + 4, y - 3, 1, 3, '#7a5c2c'); M.rect(x, y - 2, 9, 1, '#7a5c2c'); M.put(x + 2, y - 1, '#4f9db0'); M.put(x + 6, y - 1, '#4f9db0'); M.rect(x, y, 9, 1, '#38343e'); };
  trap(589, y0 - 1); trap(599, y0 - 1); trap(594, y0 - 6); }
rockAgain(KEEP);
lighthouse(M, {
  wall: ['#ffffff', '#fbf4e2', '#d6dfec', '#a8b6d0'], flare: ['#fbf4e2', '#ecdfca', '#a8b6d0', '#7787a8'], under: ['#a8b6d0', '#a8b6d0', '#7787a8', '#7787a8'], hood: '#ffffff', shade: '#a8b6d0', pane: ['#38343e', '#75b6e4'], door: '#54505c', eave: ['#d6dfec', '#a8b6d0'],
  red: ['#d8412f', '#d8412f', '#a62a2c', '#6c1f2a'], redLight: ['#ff9a4a', '#ff9a4a', '#d8412f', '#a62a2c'], redDark: ['#a62a2c', '#a62a2c', '#6c1f2a', '#6c1f2a'], rail: ['#ffffff', '#d6dfec'],
  glass: (x, y) => Math.abs(x - LX) < 3 && y > 64 ? (x < LX - 1 ? '#ffffff' : y === 67 ? '#ff9a4a' : '#8ccac4') : x - LX + (y - 63) < -4 ? '#e9f3ee' : x > LX + 6 ? '#94c8ea' : '#b4d9ed',
});

// Two people out for the view, for scale.
for (const [x, coat] of [[262, '#d8412f'], [267, '#f2cf74']]) { let y = 120; while (!M.a[y * W + x]) y++; M.rect(x, y - 3, 1, 4, '#38343e'); M.rect(x + 1, y - 4, 1, 4, '#464a60'); M.rect(x, y - 7, 2, 4, coat); M.put(x + 2, y - 6, coat); M.rect(x, y - 9, 2, 2, x > 264 ? '#c9a58c' : '#4a3a24'); }
/* ---------- The Atlantic on the left, the cove on the right ---------- */
const SEA = [[0, '#114a6b'], [.05, '#114a6b'], [.25, '#1a6284'], [.6, '#1a6284'], [1, '#2a7f98']];
const SHORE = Array.from({ length: W }, (_, x) => shoreRow(x));
for (let x = 0; x < W; x++) { let e = HZ; for (let y = HZ; y < H; y++) {
  const i = y * W + x; if (M.a[i]) { e = y; continue; }
  const z = C.Z(y, 0), X = C.X(x, z), t = clamp((y - HZ) / 80), cove = smooth(380, 420, x), q = base(X, z), d = y - e, chop = noise(x * lerp(.11, .05, cove) / (.35 + t), y * .95, 7), swell = fbm(X * .05 + z * .02, z * .13, 12, 3);
  let c = grade(SEA, t * (1 - cove * .4)), fx = 120 + 90 * t;
  c = mix(c, '#0b3450', clamp((.5 - swell) * 2.6) * .8 * (1 - cove * .5)); c = mix(c, '#2a7f98', clamp((swell - .54) * 3.4) * .8 * (1 - cove * .6));
  if (cove > .5) ; else if (chop > .76) c = mix(c, '#4fa3ab', .5); else if (chop < .2) c = mix(c, '#0b3450', .4);
  // In the cove the far shore hangs upside down, slipping sideways a row at a time, with a breath of wind across it
  if (cove > .5) { const far = SHORE[x] + 5, k = y - far, slip = Math.round((noise(y * .9, 2, 3) - .5) * (1 + k * .13)), j = Math.round(far - 1 - k * 1.08), i2 = j * W + clamp(x + slip, 0, W - 1), breath = noise(x * .022, y * .55, 17); c = mix('#1a6284', '#2a7f98', smooth(6, 50, k) * .8); if (k >= 0 && k < 50 && breath < .60) c = ashoreA[i2] && KIND[i2] !== 1 && KIND[i2] !== 2 ? mix([ashore[i2] * .62, ashoreG[i2] * .66, ashoreB[i2] * .72], '#1a6284', .25 + k / 110) : mix(c, '#4f9db0', .5); else if (breath > .74) c = '#4f9db0'; }
  // Swell feeling the bottom, then breaking
  if (cove < 1 && q > -2.6 && z < 130 && !(q > .45 && z < NEAR)) { const lace = Math.abs(noise(X * .55, z * .55, 31) - .5), band = Math.abs(((q * 1.5 + noise(X * .22, z * .22, 14) * 1.3) % 1 + 1) % 1 - .5), near = smooth(-2.6, -.2, q); c = mix(c, '#4fa3ab', near * .7); if (q > -.55 + (chop - .5) * .5) { M.put(x, y, chop > .3 ? '#ffffff' : '#cdeae2', WATER(210)); continue; } if (lace < .02 + near * .07 || band < .05 + near * .12) { M.put(x, y, near > .55 ? '#ffffff' : near > .3 ? '#cdeae2' : '#8ccac4', WATER(210)); continue; } }
  if (hash(x / (2 + t * 4) | 0, y, 9) < .006 + .012 * t * (1 - cove)) { M.put(x, y, '#cdeae2', WATER(210)); continue; }
  M.put(x, y, c, WATER(fx | 0), 0);
} }
for (let x = 0; x < 400; x++) if (M.fx[(HZ * W + x) * 3]) M.put(x, HZ, '#0b3450', WATER(60));

// A Cape Islander coming home, and lobster floats marking somebody's traps.
M.rect(24, HZ - 1, 10, 2, '#0b3450'); M.rect(23, HZ - 2, 3, 1, '#ffffff'); M.rect(26, HZ - 4, 4, 3, '#ffffff'); M.rect(26, HZ - 3, 3, 1, '#2f6f88'); M.rect(28, HZ - 7, 1, 3, '#54505c'); M.rect(35, HZ + 1, 7, 1, '#cdeae2', WATER(180));
for (const [x, y, c, d] of [[52, 233, '#ff9a4a', '#ffffff'], [27, 246, '#f2cf74', '#d8412f'], [73, 251, '#ffffff', '#d8412f']]) { M.rect(x, y - 4, 1, 3, '#38343e'); M.rect(x - 1, y - 2, 3, 2, c); M.rect(x - 1, y, 3, 1, d); M.rect(x - 2, y + 1, 5, 1, '#8ccac4', WATER(180)); }

/* ---------- A sea breaking on the Point ---------- */
const burst = (cx, cy, w, h, seed, cols, L = M) => { const r = rng(seed);
  for (let k = 0; k < w * 6; k++) { const u = r(-1, 1), t = r() ** 1.25, x = cx + u * w * (1 - t * .5) + t * t * w * .5, y = cy - t * h * (1 - Math.abs(u) ** 1.6 * .75), b = Math.max(1, r(.10, .26) * w * (1 - t * .6)); for (let j = -b * 1.3; j <= b; j++) for (let i = -b; i <= b; i++) { const d = Math.hypot(i, j / 1.15) / b; if (d > 1 - hash(x + i, y + j, seed) * .4) continue; L.put(x + i, y + j, ramp(cols, .62 - (x + i - cx) / w * .22 - (1 - t) * .16 - i / b * .14 - j / b * .18, Math.floor(x + i), Math.floor(y + j), .4), WATER(200)); } }
  for (let k = 0; k < w * 5; k++) { const a = r(-1.1, 1.3), v = r(.72, 1.22), q = Math.cos(a); L.put(cx + Math.sin(a) * w * v + v * w * .3, cy - q * h * v, cols[cols.length - 1 - (r(3) | 0)], WATER(200)); } };
const SPUME = ['#8a8da2', '#a8b6d0', '#cdeae2', '#e9f3ee', '#ffffff', '#ffffff'];
burst(97, 224, 20, 44, 4, SPUME); burst(124, 231, 12, 11, 8, SPUME); burst(172, 249, 13, 9, 15, SPUME);

for (const [x0, x1, yw, mine] of boats) for (let k = 1; k < 16; k++) for (let x = x0; x < x1; x++) { const i = (yw + 1 - k) * W + x; if (!mine(i)) continue; const X = x + Math.round((noise((yw + k) * .9, 5, 3) - .5) * (1 + k * .25)), o = (yw + k) * W + X; if (M.fx[o * 3] && (k < 9 || k % 3)) M.put(X, yw + k, mix(times([M.r[i], M.g[i], M.b[i]], .72), '#1a6284', .2 + k / 40), WATER(140), 0); }
/* ---------- Clouds ---------- */
cloudbank(K, { y0: 12, y1: 84, cover: .38, sx: .0065, sy: .06, seed: 114, light: [-.4, -1], cols: [[0, '#94c8ea'], [.35, '#b4d9ed'], [.65, '#cfe6ee'], [1, '#e9f3ee']], warp: 44, soft: .07, gain: 4 });
const cumulus = (cx, foot, rx, ry, seed) => { // flat undersides, heaped crowns
  const r = rng(seed), puffs = Array.from({ length: 70 }, () => { const u = r(-1, 1), t = r() ** .8; return [cx + u * rx + t * ry * .5, foot - t * ry * (1 - u * u) ** .7 * (.5 + .8 * noise(u * 2.6 + 9, 1, seed)), r(.14, .30) * ry]; }).sort((a, b) => a[1] - b[1]);
  for (const [bx, by, b] of puffs) for (let j = Math.floor(by - b); j < Math.min(foot, by + b + 1); j++) for (let i = Math.floor(bx - b * 1.5); i <= bx + b * 1.5; i++) { const dx = (i - bx) / (b * 1.5), dy = (j - by) / b, d = dx * dx + dy * dy; if (d > 1 - hash(i >> 1, j, seed) * .2) continue; const v = .60 + (-dx * .6 - dy * .75) * .26 + ((foot - j) / ry - .40) * .75 - (i - cx) / rx * .14; K.put((i + W) % W, j, ramp(['#94c8ea', '#a8b6d0', '#cfe6ee', '#e9f3ee', '#ffffff', '#ffffff'], v, i, j, .5), null, 1); }
};
cumulus(560, 118, 66, 34, 5); cumulus(452, 84, 34, 14, 12); cumulus(404, 164, 52, 15, 22); cumulus(520, 170, 60, 14, 31); cumulus(618, 172, 44, 13, 37); cumulus(238, 176, 46, 12, 42); cumulus(120, 180, 60, 10, 53); cumulus(18, 172, 36, 14, 61); cumulus(70, 46, 26, 8, 71);

/* ---------- Close by ---------- */
const tuft = (x, y, n, seed, bloom) => { const r = rng(seed); for (let k = 0; k < n; k++) { const a = r(-1, 1), l = r(5, 12), bx = x + a * n * .35; for (let j = 0; j < l; j++) F.put(bx + a * j * j * .06 + j * .12, y - j + Math.abs(a) * 2, j < 2 ? '#26352c' : j < l * .5 ? '#3f5236' : j < l * .8 ? '#647340' : r() < .5 ? '#8d8f4a' : '#bdb165', SWAY(Math.round(20 + j * 5))); if (bloom && r() < .4) { const u = bx + a * l * l * .06 + l * .12, w = y - l + Math.abs(a) * 2; for (const [i, j] of [[0, 0], [1, 1], [0, 2], [-1, 1], [0, 1]]) F.put(u + i, w + j, j ? '#c79a48' : '#f2cf74', SWAY(70)); } } };
tuft(30, 334, 26, 3, 1); tuft(58, 338, 14, 4); tuft(604, 330, 30, 5, 1); tuft(632, 322, 18, 6, 1); tuft(572, 336, 14, 7); tuft(392, 352, 12, 8); tuft(246, 312, 9, 9);
// Orange lichen, in rounds that grow outward and thin in the middle.
const crust = (x, y, n, seed) => { const r = rng(seed); for (let k = 0; k < n; k++) { const u = x + r(-1, 1) * n * 1.3, v = y + r(-1, 1) * n * .45, w = r(1.4, 3.4); for (let j = -Math.ceil(w); j <= w; j++) for (let i = -Math.ceil(w * 1.7); i <= w * 1.7; i++) { const d = Math.hypot(i / 1.7, j) / w, i2 = Math.floor(v + j) * W + Math.floor(u + i); if (d > .95 - hash(u + i, v + j, seed) * .3 || d < .35 && w > 2.4 || !F.a[i2] || F.crisp[i2]) continue; F.put(u + i, v + j, j > 0 || d > .78 ? '#9a5a34' : '#c79a48'); } } };
crust(236, 290, 3, 5); crust(603, 291, 3, 12); crust(92, 291, 2, 14);
// Herring gulls: one that has seen it all before, the rest on the wind.
const perch = x => { let y = 200; while (y < H - 1 && !F.a[y * W + x]) y++; return y; };
{ const x = 160, y = perch(161); F.sprite(x - 6, y - 10, ['.....www...', '....wwKwoo.', '.....www...', '....wwww...', '..GGGwww...', '.GGGGGww...', 'kkGGGGw....', 'k.kGGww....', '....o.o....', '....o.o....'], { w: '#ffffff', K: '#211f28', o: '#c79a48', G: '#8a8da2', k: '#38343e' }); }
const gull = (x, y, s, tilt = 0) => { for (let i = 1; i <= s; i++) { const h = i < s * .5 ? i * .7 : s * .35 - (i - s * .5) * .35; K.put(x - i, y - h - i * tilt, i > s - 2 ? '#38343e' : '#ffffff'); K.put(x + i, y - h + i * tilt, i > s - 2 ? '#38343e' : '#d6dfec'); if (i < s * .5) { K.put(x - i, y - h + 1 - i * tilt, '#a8b6d0'); K.put(x + i, y - h + 1 + i * tilt, '#a8b6d0'); } } K.put(x, y, '#ffffff'); K.put(x, y + 1, '#ffffff'); };
gull(392, 112, 7, .12); gull(420, 128, 5, -.1); gull(372, 134, 4); gull(214, 150, 5, .15); gull(454, 104, 4, .1);

S.seam = .6;
print(resolve([S, K, M, F], PALETTE, { seam: .8 }), 'colours');
save(arguments[0] + '/cove-day', [S, K, M, F]);

/* What the devices stand on: the same rock underfoot. One broad slab, two joints, a dyke of quartz, mica that catches the sun, a little orange lichen */
ledge('cove-day', ['#8d8580', '#aca198', '#c6b9ab', '#dccfbd', '#eadfcd', '#f4ecdc', '#fdf8ec', '#ffffff', '#6a635f', '#e6cdb6', '#f0dccb', '#cf8a45', '#e8b25e', '#b9bd98', '#dfe3d3', '#e8ecde'],
  (X, z, x, y) => {
    const px = z / LC.f, py = z * z / LC.f, wob = (fbm(X * 1.1, z * 1.1, 9, 3) - .5), near = (d, slope) => Math.abs(d) / Math.max(px, py * Math.abs(slope));
    const a = near(z - 6.35 - X * .42 - wob * .9, 1), b = z < 6.35 + X * .42 + wob * .9 ? near(X - 1.75 + (z - 5) * .75 - wob * .5, .75) : 9, c = near(z - 5.2 + X * .16 - wob * .5, 1) / 2.6; // two joints, then the dyke
    if (a < .55 || b < .6) return '#6a635f'; if (a < 1.5 && z < 6.35 + X * .42 + wob * .9 || b < 1.6) return '#fdf8ec';
    const roll = fbm(X * .9, z * 1.5, 3, 3), grain = noise(X * 60, z * 26, 5), fleck = hash(x >> 1, y, 7);
    const crust = fbm(X * 5, z * 5, 21, 3) * smooth(1.2, .1, Math.min(Math.abs(X + 1.75) + Math.abs(z - 5.7), Math.abs(X - 2.35) * 1.2 + Math.abs(z - 5.1) * 1.4));
    if (crust > .50) return grain > .5 ? '#cf8a45' : '#e8b25e'; if (crust > .44) return '#b9bd98';
    if (c < 1) return c > .74 ? '#e6cdb6' : grain > .55 ? '#ffffff' : '#fdf8ec';
    if (fleck > .992) return '#ffffff'; if (fleck < .012) return '#aca198';
    return grade([[0, '#aca198'], [.3, '#c6b9ab'], [.55, '#dccfbd'], [.75, '#eadfcd'], [1, '#f4ecdc']], .56 + (roll - .5) * 1.3 + (grain - .5) * .16 + (y / LEDGE.lip) * .10);
  }, ['#ffffff', '#f4ecdc', '#dccfbd', '#aca198', '#8d8580'],
  (x, j) => { // the broken edge of the slab, fading into the page
    const w = x + (noise(j * .16, 3, 4) - .5) * 9, k = noise(w * .035, 1, 6), crack = [58, 171, 226, 341, 407, 520, 604].some(q => Math.abs(w - q - j * (hash(q, 1) - .5) * .5) < .6); if (crack) return j < 22 ? '#8d8580' : '#c6b9ab'; return mix(k > .58 ? '#eadfcd' : k > .36 ? '#dccfbd' : '#c6b9ab', '#e8ecde', smooth(3, 26, j)); });
