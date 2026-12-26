// Peggys Cove on a clear night, from the same spot as cove-day: the granite south-east of the light, looking north-west.
// A half moon has come up behind us on the right. The lamp has been red again since 2007.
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
  '#050a18', '#081024', '#0b1730', '#0f2040', '#152c4e', '#1d3c5c', '#2a526c', '#41707f',
  '#7f9fc4', '#c4d8ee', '#ffffff', '#ffe2b8',
  '#071420', '#0b2030', '#113044', '#1a4258', '#2c667e', '#6c9fb0', '#c3dae2',
  '#06080f', '#0c111c', '#141b2a', '#1f283a', '#2f3a4f', '#465368', '#66758a', '#93a2b4', '#c8d3dc',
  '#0a1616', '#12241f', '#1e3a2c', '#34543a',
  '#2a1a1e', '#4a2a24', '#7a4428', '#b8702f', '#eda245', '#ffd080', '#fff0c4',
  '#181536', '#2a1836', '#42203f', '#5e2238', '#a82c38', '#e8483e', '#ff9a80',
];
const HEAVENS = [...PALETTE.slice(0, 12), '#181536', '#2a1836', '#42203f', '#5e2238', '#8a2a3a']; // the sky keeps to its own colours, so the lamp's glow never turns grey
const D = [.78, .42, -.46]; { const k = Math.hypot(...D); for (let i = 0; i < 3; i++) D[i] /= k; } // the moon: a half, low in the east behind our right shoulder
const LAMP = [LX, 67];

/* ---------- Sky: no town for miles, so it goes all the way down to a green glow at the sea ---------- */
const milky = (x, y) => { // the Milky Way standing on the western sea, broken by its dark rift
  const a = .72, u = (x - 60) * Math.cos(a) + (y - 200) * -Math.sin(a), v = (x - 60) * Math.sin(a) + (y - 200) * Math.cos(a) + (fbm(u * .012, 3, 5, 3) - .5) * 44, w = 40 + 16 * noise(u * .03, 7, 2), body = Math.exp(-((v / w) ** 2)), rift = Math.exp(-(((v - 4 + (fbm(u * .028, 8, 6, 3) - .5) * 44) / (w * .24)) ** 2));
  return clamp(body * (.30 + fbm(x * .022, y * .028, 15, 4) * 1.15) - rift * .50 * smooth(40, 90, u)) * smooth(200, 150, y) * smooth(360, 210, u); };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let c = grade([[0, '#050a18'], [16, '#060c1c'], [70, '#081024'], [118, '#0b1730'], [152, '#0f2040'], [176, '#152c4e'], [191, '#1d3c5c'], [201, '#2a526c']], y < 6 ? 0 : y + (fbm(x * .006, y * .03, 4, 3) - .5) * 12);
  const m = y < 8 ? 0 : milky(x, y) * smooth(8, 40, y); c = [c[0] + 24 * m, c[1] + 34 * m, c[2] + 46 * m]; S.put(x, y, c, null, 0);
}
{ const r = rng(21); for (let k = 0; k < 1500; k++) { const x = r(W) | 0, y = 3 + r(195) | 0, m = milky(x, y); if (r() > .30 + m * 1.1 || y > 186 && r() < .7) continue; const b = r(), i = r(), c = i < .12 ? '#ffe2b8' : '#c4d8ee', big = b > .985; S.put(x, y, big ? '#ffffff' : b > .90 ? c : b > .55 ? '#7f9fc4' : mix(S.get(x, y), '#7f9fc4', .5), b > .6 ? LIGHT(140) : null); if (big) for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) S.put(x + p, y + q, '#41707f'); } }
// The Plough, low in the north-west over the village, as it hangs on an autumn evening. Drawn to scale.
for (const [x, y, s] of [[398, 58, 1], [449, 40, 1], [484, 35, 1], [527, 43, 0], [526, 80, 1], [589, 92, 1], [609, 51, 1]]) { S.put(x, y, s ? '#ffffff' : '#c4d8ee', LIGHT(120)); if (s) { S.put(x + 1, y, '#c4d8ee', LIGHT(120)); S.put(x, y + 1, '#c4d8ee', LIGHT(120)); S.put(x + 1, y + 1, '#7f9fc4', LIGHT(120)); } }
S.put(451, 38, '#7f9fc4');

/* ---------- Moonlight on the land ---------- */
const GREY = ['#06080f', '#0c111c', '#141b2a', '#1f283a', '#2f3a4f', '#465368', '#66758a', '#93a2b4', '#c8d3dc'], TURF = ['#06080f', '#0a1616', '#12241f', '#1e3a2c', '#34543a'], WET = ['#06080f', '#06080f', '#0c111c', '#0c111c', '#141b2a', '#1f283a', '#465368'];
const VEINS = [[.42, 11.6, .035], [.50, 12.5, .016], [-.30, 17.6, .03]]; // pale dykes, older than the joints they cross
const light = L => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!L.lit[i] || !KIND[i]) continue;
    const n = [L.nx[i], L.ny[i], L.nz[i]], X = L.wx[i], Y = L.wy[i], Z = L.z[i], moon = SHADE[i] ? 0 : Math.max(0, n[0] * D[0] + n[1] * D[1] + n[2] * D[2]);
    let v = .15 + .09 * n[1] + n[0] * .06 - n[2] * .04 + smooth(.26, .98, moon) * .66 + (HUE[i] - .5) * .06 - .07 * smooth(13, 6, Z), c;
    if (KIND[i] === 5) { const deep = pool(X, Z).deep; c = deep < .02 ? hex('#06080f') : hash(x, y, 91) > .985 ? hex('#7f9fc4') : tone(['#0b1730', '#0f2040', '#152c4e', '#1d3c5c'], (noise(X * .9, Z * 4, 3) - .5) * .8 + smooth(9, 20, Z) * .35 + .34, x, y, .4); L.fx[i * 3] = 60; }
    else if (KIND[i] === 2 || KIND[i] === 4) c = tone(TURF, .06 + v * .95 + (fbm(X * .7, Z * .7, 5, 2) - .5) * .5, x, y, .5);
    else {
      const wet = KIND[i] === 1 ? smooth(1.6, .9, Y + (fbm(X * .5, Z * .5, 8, 2) - .5) * 1.5) * (Z > 33 || X < -4 ? 1 : .5) * (Z < 20 ? 0 : 1) : smooth(1.2, .6, Y);
      if (EDGE[i] < .3 && KIND[i] === 1) v -= .07 * (1 - EDGE[i] / .3);
      if (Z < 34) v += (fbm(X * 1.8, Z * 1.8, 19, 2) - .5) * .09; if (KIND[i] === 3) v = v * .8 + .02;
      if (KIND[i] === 1 && Z < 30 && VEINS.some(([k, b, w]) => Math.abs(X * k + Z - b - (noise(X * .7, 4, 8) - .5) * .35) < w * Z / 8)) v += .16;
      c = wet > .5 ? tone(WET, v * .85 + (Y < .6 ? -.1 : 0), x, y, .5) : tone(GREY, v, x, y, .5);
    }
    L.r[i] = c[0]; L.g[i] = c[1]; L.b[i] = c[2];
  }
  const down = ([r, g, b]) => { let k = 0, best = 1e9; GREY.forEach((c, j) => { const h = hex(c), d = Math.abs(h[0] - r) + Math.abs(h[1] - g) + Math.abs(h[2] - b); if (d < best) { best = d; k = j; } }); return GREY[Math.max(0, k - 1)]; };
  for (let y = 1; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const i = y * W + x; if (KIND[i] !== 1) continue; const a = i + 1, b = i + W;
    if (KIND[a] === 1 && JOINT[a] !== JOINT[i] || KIND[b] === 1 && JOINT[b] !== JOINT[i]) L.put(x, y, '#06080f');
    else if (FINE[i] && (KIND[a] === 1 && FINE[a] && FINE[a] !== FINE[i] || KIND[b] === 1 && FINE[b] && FINE[b] !== FINE[i])) L.put(x, y, down([L.r[i], L.g[i], L.b[i]])); }
  // Moonlight catches the crest of every slab.
  for (let y = 2; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (KIND[i] !== 1 || SHADE[i] || L.nx[i] < -.05) continue; const up = L.z[i - W] > L.z[i] * 1.05 || !KIND[i - W], joint = JOINT[i - W] && JOINT[i - W] !== JOINT[i] && L.r[i - W] === 6; if (up || joint) { const c = down([L.r[i], L.g[i], L.b[i]]), k = GREY.indexOf(c) + (up && L.nx[i] > .02 ? 4 : 3); L.put(x, y, GREY[clamp(k, 0, 8)]); } }
};
const grow = L => { const r = rng(12); for (let y = 2; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (KIND[i] !== 2 && KIND[i] !== 4) continue; const h = KIND[i] === 4 ? 1 : 2; if (KIND[i - W] !== KIND[i] && r() < .5) for (let j = 1; j <= h * r(.5, 1.4); j++) L.put(x + (j > 1 ? 1 : 0), y - j, ['#12241f', '#1e3a2c', '#34543a'][r(3) | 0], SWAY(30)); else if (KIND[i] === 2 && L.fx[i * 3 + 2] === 0) L.fx[i * 3 + 2] = 18; } };
lay(F, ground, { near: 5, far: NEAR, grow: 1.004, min: .03, eps: 1 }, D); light(F); seamGrass(['#06080f', '#0a1616', '#12241f', '#1e3a2c', '#34543a'], 12); for (let i = 0; i < N; i++) if (!KIND[i] && !F.fx[i * 3 + 2] || F.z[i] > NEAR) F.a[i] = 0;
KIND.fill(0); lay(M, behind, { near: 5, far: 2000, grow: 1.004, min: .03, eps: 1 }, D); light(M); grow(M);
for (let i = 0; i < N; i++) if (!KIND[i]) M.a[i] = 0; // the sea is painted last, so it can hold reflections
// The far side of St. Margarets Bay: a low black line and a handful of porch lights.
for (let x = 34; x < 420; x++) { const h = 1.2 + 3.2 * fbm(x * .022, 3, 9, 3) * smooth(34, 120, x) + 1.6 * Math.exp(-(((x - 196) / 26) ** 2)); for (let j = 0; j < Math.round(h); j++) if (!M.a[(HZ - 1 - j) * W + x]) M.put(x, HZ - 1 - j, '#0b2030'); }
for (const [x, c] of [[72, '#b8702f'], [109, '#eda245'], [141, '#b8702f'], [147, '#ffd080']]) if (!M.a[(HZ - 3) * W + x]) M.put(x, HZ - 2, c, LIGHT(60));
const HEAD = KIND.slice(), rockAgain = keep => { for (let i = 0; i < N; i++) if (M.z[i] < 135 && (HEAD[i] === 1 || HEAD[i] === 2)) { M.r[i] = keep[0][i]; M.g[i] = keep[1][i]; M.b[i] = keep[2][i]; M.crisp[i] = keep[3][i]; M.fx[i * 3 + 1] = 0; } }, KEEP = [M.r, M.g, M.b, M.crisp].map(a => a.slice()); // the headland stands in front of the village

/* ---------- The village, most of it still up ---------- */
const ROOM = (seed, share = .7) => (L, x, y, p, q, k) => { const on = hash(k, seed, 4) < share; L.put(x, y, on ? (q === 0 ? '#eda245' : hash(k, seed, 5) < .3 ? '#fff0c4' : '#ffd080') : p ? '#0b1730' : '#081024', on && hash(k, seed, 6) > .8 ? LIGHT(60) : null); };
const WHITE = ['#2f3a4f', '#93a2b4', '#1f283a', '#66758a'], SLATE = ['#0c111c', '#1f283a'], POST = ['#141b2a', '#06080f'], DIM = ['#1f283a', '#465368'];
const village = [ // the same houses as by day
  [414, 262, { g: 6, l: 9, h: 6, r: 4, wall: WHITE }], [441, 236, { g: 8, l: 13, h: 9, r: 5, wall: WHITE, chimney: '#2a1a1e' }], [470, 262, { g: 7, l: 11, h: 7, r: 5, wall: ['#2a1a1e', '#66758a'], flip: 1, chimney: '#2a1a1e' }],
  [484, 230, { g: 10, l: 13, h: 11, r: 6, wall: ['#0b2030', '#1a4258'] }], [557, 256, { g: 7, l: 10, h: 7, r: 5, wall: DIM, roof: ['#2a1a1e', '#5e2238'] }], [569, 232, { g: 10, l: 15, h: 11, r: 6, wall: WHITE, flip: 1, chimney: '#2a1a1e' }],
  [601, 262, { g: 7, l: 11, h: 7, r: 4, wall: ['#2a1a1e', '#66758a'] }], [622, 246, { g: 8, l: 12, h: 8, r: 5, wall: WHITE }],
];
for (const [x, h] of [[508, 20], [547, 22], [596, 21]]) { const y = rise(x, 238); M.rect(x, y - h, 1, h + 1, '#1f283a'); M.rect(x - 2, y - h + 2, 5, 1, '#1f283a'); }
village.forEach(([x, z, b], k) => gabled(M, x, Math.max(rise(x + 4, z), rise(x + b.g + b.l - 3, z)) + 1, { win: ROOM(k + 3, [.5, .7, .6, .75, .5, .8, .6, .7][k]), roof: SLATE, trim: '#66758a', ...b }));
church(M, 518, rise(534, 262) + 1, { wall: WHITE, roof: ['#2a1a1e', '#42203f'], trim: '#1f283a', door: '#141b2a', cross: '#93a2b4', win: (L, x, y) => L.put(x, y, '#b8702f') });
const SHINGLE = ['#141b2a', '#2f3a4f', '#0c111c', '#1f283a'];
const sheds = [
  [450, { g: 9, l: 12, h: 7, r: 6, wall: SHINGLE }], [480, { g: 11, l: 17, h: 8, r: 8, wall: ['#2a1a1e', '#5e2238', '#181536', '#2a1836'], trim: '#66758a' }], [510, { g: 9, l: 12, h: 6, r: 6, wall: SHINGLE, flip: 1 }],
  [546, { g: 11, l: 16, h: 9, r: 8, wall: SHINGLE }], [580, { g: 8, l: 10, h: 6, r: 6, wall: ['#0a1616', '#1e3a2c', '#0a1616', '#12241f'], trim: '#465368', flip: 1 }],
];
for (const [a, b] of [[444, 536], [541, 602]]) for (let x = a; x < b; x++) { const y = shoreRow(x) - 1; M.put(x, y, '#465368'); M.put(x, y + 1, '#0c111c'); if (x % 5 === 0) for (let j = 2; j < 6; j++) M.put(x, y + j, '#0c111c'); }
sheds.forEach(([x, b], k) => gabled(M, x, shoreRow(x + 10) - 2, { win: ROOM(k + 40, [0, .4, 0, .35, 0][k]), roof: SLATE, stilts: 5, post: POST, boards: 3, ...b }));
// A lamp at the head of each wharf, and two along the road.
const lampAt = (x, y, h) => { M.rect(x, y - h, 1, h, '#1f283a'); M.put(x, y - h - 1, '#fff0c4', LIGHT(40)); M.put(x + 1, y - h - 1, '#ffd080'); };
lampAt(538, shoreRow(538) - 1, 9); lampAt(473, shoreRow(473) - 1, 8); lampAt(549, rise(549, 238), 9); lampAt(617, rise(617, 240), 9);
const ashore = M.r.slice(), ashoreG = M.g.slice(), ashoreB = M.b.slice(), ashoreA = M.a.slice();

/* ---------- Boats, and the wharf on our side ---------- */
const HOUSE = { house: ['#2f3a4f', '#93a2b4'], roof: '#c8d3dc', mast: '#465368', gear: ['#2a1a1e', '#7a4428'], gunwale: '#93a2b4' };
const boats = []; for (const [f, x, y, n, dir, T] of [[caper, 496, 223, 27, -1, { hull: ['#1a4258', '#0b2030'], boot: '#06080f', win: ROOM(1, 0) }], [caper, 542, 238, 45, 1, { hull: ['#5e2238', '#2a1a1e'], boot: '#06080f', win: ROOM(2, 1), lamp: '#ffffff' }], [dory, 520, 246, 15, 0, 0]]) { const was = M.r.slice(), wa = M.a.slice(); if (T) f(M, x, y, n, dir, { ...HOUSE, ...T }); else f(M, x, y, n, ['#465368', '#93a2b4']); boats.push([x - (dir < 0 || !dir ? 2 : n), x + (dir > 0 ? 2 : n), y, i => was[i] !== M.r[i] || wa[i] !== M.a[i]]); }
{ const y0 = 224;
  for (const [x, h] of [[596, 15], [604, 17], [613, 15], [621, 18], [630, 16], [638, 17]]) for (let j = 0; j < h; j++) { M.put(x, y0 + 2 + j, '#141b2a'); M.put(x + 1, y0 + 2 + j, j > h - 6 ? '#0c111c' : '#2f3a4f'); }
  M.line(605, y0 + 4, 620, y0 + 14, '#0c111c'); M.line(622, y0 + 14, 638, y0 + 4, '#0c111c');
  M.rect(590, y0, 50, 1, '#66758a'); M.rect(590, y0 + 1, 50, 1, '#1f283a'); M.rect(590, y0 + 2, 50, 1, '#06080f');
  gabled(M, 608, y0 - 1, { g: 19, l: 30, h: 20, r: 14, wall: ['#1f283a', '#465368', '#141b2a', '#2f3a4f'], roof: ['#0c111c', '#1f283a'], trim: '#66758a', boards: 3 });
  // a bulb over the door, and what it reaches
  for (let j = 0; j < 20; j++) for (let i = 0; i < 19; i++) { const d = Math.hypot(608 + i - 617, (y0 - 1 - j - (y0 - 16)) * 1.1); if (d < 10) { const c = M.get(608 + i, y0 - 1 - j); M.put(608 + i, y0 - 1 - j, d < 4 ? '#b8702f' : d < 7 ? '#7a4428' : (j % 3 === 2 ? '#2a1a1e' : '#4a2a24')); } }
  M.rect(614, y0 - 13, 7, 13, '#eda245'); M.rect(615, y0 - 12, 5, 12, '#113044'); M.put(619, y0 - 6, '#ffd080'); M.rect(615, y0 - 26, 5, 6, '#465368'); M.rect(616, y0 - 25, 3, 4, '#0b1730'); M.rect(616, y0 - 16, 3, 1, '#ffffff', LIGHT(40)); M.rect(616, y0 - 15, 3, 1, '#ffd080');
  M.rect(630, y0 - 15, 7, 8, '#93a2b4'); M.rect(631, y0 - 14, 5, 6, '#ffd080'); M.rect(631, y0 - 11, 5, 1, '#7a4428'); M.rect(633, y0 - 14, 1, 6, '#7a4428');
  M.rect(606, y0, 22, 1, '#ffd080'); M.rect(600, y0, 6, 1, '#b8702f'); M.rect(628, y0, 6, 1, '#b8702f');
  for (const [x, y, c, d] of [[610, 14, '#eda245', '#a82c38'], [612, 11, '#ffe2b8', '#a82c38'], [623, 14, '#ffd080', '#1a4258'], [625, 11, '#a82c38', '#ffe2b8']]) { M.rect(x, y0 - y, 2, 2, c); M.rect(x, y0 - y + 2, 2, 2, d); }
  const trap = (x, y) => { M.rect(x, y - 3, 9, 4, '#0c111c'); M.rect(x + 1, y - 4, 7, 1, '#7a4428'); M.rect(x, y - 3, 1, 3, '#2a1a1e'); M.rect(x + 8, y - 3, 1, 3, '#b8702f'); M.rect(x + 4, y - 3, 1, 3, '#4a2a24'); M.rect(x, y - 2, 9, 1, '#4a2a24'); M.rect(x, y, 9, 1, '#06080f'); };
  trap(589, y0 - 1); trap(599, y0 - 1); trap(594, y0 - 6); }
rockAgain(KEEP);
lighthouse(M, {
  wall: ['#2f3a4f', '#465368', '#93a2b4', '#c8d3dc'], flare: ['#1f283a', '#2f3a4f', '#66758a', '#93a2b4'], under: ['#5e2238', '#5e2238', '#5e2238', '#a82c38'], hood: '#c8d3dc', shade: '#2f3a4f', pane: ['#081024', '#1d3c5c'], door: '#0c111c', eave: ['#c8d3dc', '#c8d3dc'],
  red: ['#2a1836', '#5e2238', '#5e2238', '#a82c38'], redLight: ['#a82c38', '#e8483e', '#e8483e', '#e8483e'], redDark: ['#181536', '#2a1836', '#2a1836', '#5e2238'], rail: ['#a82c38', '#ff9a80'],
  glass: (x, y) => { const d = Math.hypot(x + .5 - LX, (y + .5 - LAMP[1]) * 1.1); return d < 2.6 ? '#ffffff' : d < 4.6 ? '#ff9a80' : d < 9 ? '#e8483e' : '#a82c38'; },
});
/* ---------- The lamp: a halo, and two soft arms of light as the lens comes round ---------- */
bloom([M], [M], { over: 190, r: 3, k: .30, mask: (x, y) => x > 400 ? 1 : 0 }); bloom([M], [S], { over: 170, r: 7, k: .30, mask: (x, y) => x > 400 ? 1 : 0 });
for (const L of [S, M]) for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) {
  const dx = x + .5 - LAMP[0], dy = y + .5 - LAMP[1], d = Math.hypot(dx, dy); let k = 0;
  if (L === S) { k = .62 * Math.exp(-d / 17) + .16 * Math.max(0, 1 - d / 74) ** 2; const along = Math.abs(dx), off = Math.abs(dy + dx * .15) / (2 + along * .075); if (off < 1 && along > 12) k += (1 - off * off) * .19 * smooth(290, 20, along) * smooth(12, 30, along); }
  else if (d < 30 && M.a[y * W + x] && y > 80 && y < 100) k = Math.max(0, 1 - d / 34) * .28;
  if (k > 0) { const i = y * W + x; if (L === S && L.crisp[i]) continue; L.r[i] += (150 - L.r[i]) * Math.min(k, .8); L.g[i] += (34 - L.g[i]) * Math.min(k, .8); L.b[i] += (58 - L.b[i]) * Math.min(k, .8); }
}

/* ---------- The Atlantic breathing in the dark, and the cove with the village in it ---------- */
const SHORE = Array.from({ length: W }, (_, x) => shoreRow(x)), warm = Array.from({ length: W }, (_, x) => { let r = 0, g = 0, b = 0; for (let y = 140; y < SHORE[x] + 2; y++) { const i = y * W + x; if (!ashoreA[i] || KIND[i] === 1 || KIND[i] === 2) continue; if (ashore[i] > 150 && ashore[i] > ashoreB[i] * 1.25) { const q = y > 190 ? 1.5 : 1; r += ashore[i] * q; g += ashoreG[i] * q; b += ashoreB[i] * q; } } return [r / 5, g / 5, b / 5]; });
const glow = x => { const o = [0, 0, 0]; for (let k = -1; k <= 1; k++) { const w = warm[clamp(x + k, 0, W - 1)]; for (let c = 0; c < 3; c++) o[c] += w[c] * (k ? .22 : .5); } return o; };
for (let x = 0; x < W; x++) for (let y = HZ; y < H; y++) {
  const i = y * W + x; if (M.a[i]) continue;
  const z = C.Z(y, 0), X = C.X(x, z), t = clamp((y - HZ) / 80), cove = smooth(380, 420, x), q = base(X, z), chop = noise(x * .10 / (.35 + t), y * .95, 7), swell = fbm(X * .05 + z * .02, z * .13, 12, 3);
  let v = lerp(.46, .22, smooth(0, .5, t)) + clamp(swell - .5, -.2, .2) * 1.3 + (chop > .80 && t > .03 ? .22 : 0), c = null, fx = 90 + 70 * t;
  if (cove > .5) {
    const far = SHORE[x] + 5, k = y - far, slip = Math.round((noise(y * .9, 2, 3) - .5) * (1 + k * .16)), j = Math.round(far - 1 - k * 1.08), i2 = j * W + clamp(x + slip, 0, W - 1), breath = noise(x * .022, y * .55, 17); c = hex(k < 6 ? '#0b2030' : '#0b1730');
    if (k >= 0 && k < 50 && breath < .66 && ashoreA[i2] && KIND[i2] !== 1 && KIND[i2] !== 2) c = mix([ashore[i2] * .55, ashoreG[i2] * .55, ashoreB[i2] * .62], c, .42 + k / 90); else if (breath > .74) c = hex('#113044');
    const g = glow(x + slip), fall = (1 - smooth(6, 50, k)) * (noise(x * .05, y * .8, 23) > .42 ? 1 : .18) * .85; c = [c[0] + g[0] * fall, c[1] + g[1] * fall, c[2] + g[2] * fall * .8]; const top = Math.max(...c); if (top > 250) c = times(c, 250 / top); fx = 110;
  } else {
    if (q > -2.6 && z < 130 && !(q > .45 && z < NEAR)) { const lace = Math.abs(noise(X * .55, z * .55, 31) - .5), band = Math.abs(((q * 1.5 + noise(X * .22, z * .22, 14) * 1.3) % 1 + 1) % 1 - .5), n = smooth(-2.6, -.2, q); v = lerp(v, .52, n * .7); if (q > -.5 + (chop - .5) * .5) { M.put(x, y, chop > .45 ? '#c3dae2' : chop > .22 ? '#6c9fb0' : '#2c667e', WATER(170)); continue; } if (lace < .016 + n * .06 || band < .04 + n * .10) { M.put(x, y, n > .6 ? '#6c9fb0' : '#2c667e', WATER(170)); continue; } }
    if (hash(x / (2 + t * 4) | 0, y, 9) < .004 + .008 * t) { M.put(x, y, '#2c667e', WATER(200)); continue; }
    c = tone(['#071420', '#0b2030', '#113044', '#1a4258', '#2c667e'], v, x, y, .35);
  }
  M.put(x, y, c, WATER(fx | 0), 0);
}
for (const [x0, x1, yw, mine] of boats) for (let k = 1; k < 16; k++) for (let x = x0; x < x1; x++) { const i = (yw + 1 - k) * W + x; if (!mine(i)) continue; const X = x + Math.round((noise((yw + k) * .9, 5, 3) - .5) * (1 + k * .25)), o = (yw + k) * W + X; if (M.fx[o * 3] && (k < 9 || k % 3)) M.put(X, yw + k, mix(times([M.r[i], M.g[i], M.b[i]], .7), '#0b1730', .2 + k / 40), WATER(110), 0); }
for (let k = 2; k < 30; k++) { const wide = (4.5 - k * .09) * (.45 + noise(k * .9, 3, 9)), at = 617 + Math.round((noise(k * .8, 6, 4) - .5) * (2 + k * .25)); if (noise(k * .75, 11, 5) < .34) continue; for (let x = Math.round(at - wide); x < at + wide; x++) { const o = (233 + k) * W + x; if (M.fx[o * 3]) M.put(x, 233 + k, k < 9 ? '#eda245' : k < 18 ? '#b8702f' : '#4a2a24', WATER(130)); } } // the bulb over the door, in the water
// A boat a long way out, with its deck light on.
M.rect(26, HZ - 2, 6, 2, '#071420'); M.put(28, HZ - 3, '#071420'); M.put(28, HZ - 4, '#ffffff', LIGHT(120)); M.put(31, HZ - 2, '#e8483e'); for (const [y, c] of [[202, '#c4d8ee'], [204, '#7f9fc4'], [207, '#41707f']]) M.rect(27, y, 3, 1, c, WATER(180));

/* ---------- A lazy swell on the Point ---------- */
const burst = (cx, cy, w, h, seed, cols, L = M) => { const r = rng(seed);
  for (let k = 0; k < w * 5; k++) { const u = r(-1, 1), t = r() ** 1.5, x = cx + u * w * (1 - t * .4), y = cy - t * h * (1 - Math.abs(u) ** 1.6 * .75), b = Math.max(1, r(.10, .24) * w * (1 - t * .6)); for (let j = -b; j <= b * .8; j++) for (let i = -b * 1.2; i <= b * 1.2; i++) { const d = Math.hypot(i / 1.2, j) / b; if (d > 1 - hash(x + i, y + j, seed) * .35) continue; L.put(x + i, y + j, ramp(cols, .42 + (x + i - cx) / w * .26 + i / b * .16 - j / b * .24, Math.floor(x + i), Math.floor(y + j), .4), WATER(170)); } } };
const SPUME = ['#1a4258', '#2c667e', '#6c9fb0', '#c3dae2', '#c3dae2'];
burst(99, 224, 15, 16, 4, SPUME); burst(124, 231, 12, 7, 8, SPUME); burst(172, 249, 13, 6, 15, SPUME);

/* ---------- Two thin banks of mist, far out ---------- */
cloudbank(K, { y0: 164, y1: 196, cover: .40, sx: .006, sy: .12, seed: 27, light: [.3, -1], cols: [[0, '#0f2040'], [.5, '#152c4e'], [1, '#1d3c5c']], warp: 40, soft: .08, gain: 3 });

/* ---------- Close by ---------- */
const tuft = (x, y, n, seed) => { const r = rng(seed); for (let k = 0; k < n; k++) { const a = r(-1, 1), l = r(5, 12), bx = x + a * n * .35; for (let j = 0; j < l; j++) F.put(bx + a * j * j * .06 + j * .12, y - j + Math.abs(a) * 2, j < 2 ? '#06080f' : j < l * .5 ? '#0a1616' : j < l * .8 ? '#1e3a2c' : a > .1 ? '#93a2b4' : '#34543a', SWAY(Math.round(12 + j * 4))); } };
tuft(30, 334, 26, 3); tuft(58, 338, 14, 4); tuft(604, 330, 30, 5); tuft(632, 322, 18, 6); tuft(572, 336, 14, 7); tuft(392, 352, 12, 8); tuft(246, 312, 9, 9);

S.seam = .6;
print(resolve([S], HEAVENS), '+', resolve([K, M, F], PALETTE, { seam: .8 }), 'colours');
save(arguments[0] + '/cove-night', [S, K, M, F]);

/* What the devices stand on: the same slab by moonlight. The mica answers the moon, the quartz shows pale, the lichen has lost its colour */
ledge('cove-night', ['#06080f', '#080f20', '#0c1424', '#131d30', '#1c283d', '#28364d', '#394a63', '#54677f', '#8497ab', '#c8d3dc', '#2f2226', '#4a3128', '#1d2a2a'],
  (X, z, x, y) => {
    const px = z / LC.f, py = z * z / LC.f, wob = (fbm(X * 1.1, z * 1.1, 9, 3) - .5), near = (d, slope) => Math.abs(d) / Math.max(px, py * Math.abs(slope));
    const a = near(z - 6.35 - X * .42 - wob * .9, 1), b = z < 6.35 + X * .42 + wob * .9 ? near(X - 1.75 + (z - 5) * .75 - wob * .5, .75) : 9, c = near(z - 5.2 + X * .16 - wob * .5, 1) / 2.6; // the joints and the dyke, where they are by day
    if (a < .55 || b < .6) return '#06080f'; if (a < 1.5 && z > 6.35 + X * .42 + wob * .9 || b < 1.6) return '#54677f';
    const roll = fbm(X * .9, z * 1.5, 3, 3), grain = noise(X * 60, z * 26, 5), fleck = hash(x >> 1, y, 7), shine = Math.max(0, 1 - Math.abs(x - 470 - (y - 20) * .8) / (120 + y * 1.6)) * .20;
    const crust = fbm(X * 5, z * 5, 21, 3) * smooth(1.2, .1, Math.min(Math.abs(X + 1.75) + Math.abs(z - 5.7), Math.abs(X - 2.35) * 1.2 + Math.abs(z - 5.1) * 1.4));
    if (crust > .50) return grain > .5 ? '#2f2226' : '#4a3128'; if (crust > .44) return '#1d2a2a';
    if (c < 1) return c > .74 ? '#28364d' : grain > .55 ? '#54677f' : '#394a63';
    if (fleck > .9955) return shine > .10 ? '#c8d3dc' : shine > .03 ? '#8497ab' : '#54677f'; if (fleck < .010) return '#0c1424';
    return grade([[0, '#0c1424'], [.3, '#131d30'], [.52, '#1c283d'], [.74, '#28364d'], [1, '#394a63']], .42 + (roll - .5) * 1.2 + (grain - .5) * .14 + (y / LEDGE.lip) * .08 + shine);
  }, ['#8497ab', '#54677f', '#28364d', '#131d30', '#06080f'],
  (x, j) => { const w = x + (noise(j * .16, 3, 4) - .5) * 9, k = noise(w * .035, 1, 6), crack = [58, 171, 226, 341, 407, 520, 604].some(q => Math.abs(w - q - j * (hash(q, 1) - .5) * .5) < .6); if (crack) return j < 22 ? '#06080f' : '#0c1424'; return mix(k > .58 ? '#1c283d' : k > .36 ? '#131d30' : '#0c1424', '#080f20', smooth(3, 26, j)); });
