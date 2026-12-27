// Jeddah after dark, from the coral rocks on the north Corniche: the view of jeddah-day once the floodlights are on.
// The fountain lights the picture from the middle, the promenade from the left, and wrapped palms warm the rocks at our feet.
const C = camera({ f: 620, cx: 320, hy: 203, y: 7 });
const S = new Layer(), K = new Layer(), M = new Layer(), F = new Layer();
M.seam = .3; F.seam = .3;
const HZ = 204;
const PALETTE = [
  '#030b12', '#06151f', '#081f2b', '#0b2b38', '#103a46', '#174d57', '#24666c', '#3c8788', '#6ab0aa', '#a6d6cd',
  '#24434c', '#3d5f6b', '#648996', '#97b7c2', '#c9dfe4', '#ffffff',
  '#1c2a30', '#2a4144', '#46494a', '#6c5a4a', '#95744f',
  '#7a3f1c', '#b8661f', '#ee9636', '#ffc266', '#ffe2a0', '#fff5d8',
  '#0a2320', '#14382b', '#295a36', '#4f8240', '#8fae55', '#cfd787',
  '#15161b', '#2a2627', '#463a35', '#6b5342', '#997556', '#c99f6d', '#eecb92',
  '#163a9c', '#2c6cf0', '#5fb4ff', '#d8442f', '#7e2a2a', '#0c1c26', '#1c2f38', '#2c4853',
];

// The sky keeps to its own few colours: teal overhead, brown where the city shines into the damp air. No greens creep in.
const AIR = ['#06151f', '#081f2b', '#0b2b38', '#103a46', '#174d57', '#24666c', '#3c8788', '#2a4144', '#46494a', '#6c5a4a', '#95744f', '#97b7c2', '#c9dfe4', '#ffffff', '#ffe2a0'];

/* ---------- Sky: humid and dark, warm over the city and the port, white around the fountain ---------- */
sky(S, [[0, '#06151f'], [9, '#06151f'], [60, '#081f2b'], [112, '#0b2b38'], [158, '#103a46'], [190, '#1d3f47'], [206, '#2a4144']], 14, 4);
for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) {
  const city = Math.max(0, 1 - Math.hypot((x - 84) / 300, (y - 220) / 104)) ** 1.25, port = Math.max(0, 1 - Math.hypot((x - 570) / 240, (y - 214) / 72)) ** 1.4, mist = Math.max(0, 1 - Math.hypot((x - 306) / 122, (y - 128) / 124)) ** 1.9;
  S.tint(x, y, '#8a6a4a', city * 1.15); S.tint(x, y, '#7c6148', port * .95); S.tint(x, y, '#24666c', mist * .8);
}
stars(S, 46, 130, 17, ['#ffffff', '#c9dfe4', '#ffe2a0'], (x, y) => y > 6 && Math.hypot((x - 300) / 110, (y - 110) / 110) > 1);
cloudbank(K, { y0: 26, y1: 112, cover: .40, sx: .0066, sy: .056, seed: 58, light: [.2, 1], cols: [[0, '#0b2b38'], [.45, '#103a46'], [.8, '#1d4b53'], [1, '#24666c']], warp: 40, soft: .10, gain: 3.4 });
cloudbank(K, { y0: 126, y1: 192, cover: .40, sx: .0070, sy: .095, seed: 26, light: [0, 1], cols: [[0, '#1d3f47'], [.5, '#2a4144'], [.85, '#46494a'], [1, '#6c5a4a']], warp: 28, soft: .10, gain: 3 });
// Loose scraps of cloud read as dirt. Keep only the real wisps.
const sweep = (L, least) => { const seen = new Uint8Array(N); for (let i = 0; i < N; i++) { if (!L.a[i] || seen[i]) continue; const part = [i]; seen[i] = 1; for (let k = 0; k < part.length; k++) { const x = part[k] % W, y = part[k] / W | 0; for (let v = -1; v <= 1; v++) for (let u = -2; u <= 2; u++) { const j = (y + v) * W + (x + u + W) % W; if (y + v >= 0 && y + v < H && L.a[j] && !seen[j]) { seen[j] = 1; part.push(j); } } } if (part.length < least) for (const j of part) L.a[j] = 0; } };
sweep(K, 110);

/* ---------- Far shore: the port and the old town, a string of lamps in the haze ---------- */
const far = rng(4);
for (let x = 236; x < W; x++) { const h = 3 + fbm(x * .05, 1, 5, 3) * 5; for (let y = Math.round(HZ - h); y < HZ; y++) M.put(x, y, y > HZ - 2 ? '#0b2b38' : '#1c2a30', null, 0); }
for (let x = 396; x < W; x += 4 + far(4) | 0) { const w = far(3, 8) | 0, h = (far(5, 13) + (far() < .3 ? far(8, 24) : 0)) * smooth(380, 450, x) | 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const on = j % 2 && i % 2 && hash(x + i, j, 6) < .42; M.put(x + i, HZ - 2 - j, on ? (hash(x, j, 7) < .7 ? '#b98a50' : '#97b7c2') : i > w * .62 ? '#1c2a30' : j === h - 1 ? '#46494a' : '#2a4144', on && hash(x + i, j, 9) > .85 ? LIGHT(50) : null, on ? 1 : 0); } if (h > 22) M.put(x + (w >> 1), HZ - 3 - h, '#d8442f', LIGHT(190)); }
for (let x = 344; x < W; x++) if ((x * 7 + (x >> 3) * 5) % 9 < 2) { const c = hash(x >> 1, 3) < .74 ? '#ffc266' : '#fff5d8'; M.put(x, HZ - 2, c, hash(x, 5) > .9 ? LIGHT(40) : null); if (x % 3 === 0) M.put(x, HZ - 1, '#ee9636'); }
// Port cranes under their own white floodlights.
for (const x of [604, 616, 628]) { M.line(x, HZ - 3, x, HZ - 18, '#648996'); M.line(x + 4, HZ - 3, x + 4, HZ - 14, '#3d5f6b'); M.line(x - 6, HZ - 15, x + 8, HZ - 15, '#648996'); M.line(x, HZ - 18, x - 6, HZ - 15, '#3d5f6b'); M.put(x, HZ - 19, '#d8442f', LIGHT(200)); M.put(x - 5, HZ - 14, '#fff5d8'); M.put(x + 2, HZ - 14, '#ffe2a0'); }

/* ---------- The Corniche: the same towers with their lights on ---------- */
const WARM = ['#ffc266', '#ffe2a0', '#ffc266', '#fff5d8', '#ee9636', '#ffe2a0', '#ffc266'];
const tower = (x, w, top, style, seed, base = HZ + 3, lit = .4) => {
  const side = Math.max(2, Math.round(w * .3)), body = { glass: ['#06151f', '#0b2b38', '#103a46', '#174d57'], band: ['#1c2a30', '#2a4144', '#46494a', '#6c5a4a'], sand: ['#2a2627', '#463a35', '#6b5342', '#997556'], white: ['#1c2a30', '#3d5f6b', '#648996', '#97b7c2'] }[style];
  for (let y = top; y < base; y++) for (let i = 0; i < w; i++) {
    const s = i >= w - side, j = y - top, up = smooth(46, 0, base - y), v = (s ? .02 : .20) + up * .62, wallc = ramp(body, v, x + i, y, .3); let c = wallc, fx = null, inner = i > 0 && i < w - 1 && i !== w - side && j > 1;
    if (j === 0) c = body[3];
    else if (inner && style === 'glass') { // whole floors stay lit
      const floor = hash(j >> 1, seed, 9); if (j % 2) c = floor < lit * .8 && hash(i >> 2, j, seed) < .72 ? (hash(seed, j, 3) < .4 ? '#97b7c2' : '#ffe2a0') : '#06151f';
    } else if (inner && style === 'band') { // balconies, some rooms lit
      if (j % 4 > 1) c = hash((i / 3) | 0, j >> 2, seed) < lit ? (j % 4 === 2 ? WARM[hash(i / 3 | 0, j >> 2, seed + 4) * 7 | 0] : '#b8661f') : '#06151f';
    } else if (inner && j % 3 !== 0 && (i + 1) % 3 !== 0) c = hash(((i + 1) / 3) | 0, (j / 3) | 0, seed) < lit ? WARM[hash((i + 1) / 3 | 0, j / 3 | 0, seed + 4) * 7 | 0] : '#0b1c26';
    if (c !== wallc && hash(i >> 1, j >> 2, seed + 11) > .94) fx = LIGHT(60);
    M.put(x + i, y, c, fx, c === wallc ? 0 : 1);
  }
  if (hash(seed, 3) < .6) { M.rect(x + 2, top - 3, Math.max(2, w >> 2), 3, '#3d5f6b'); M.put(x + 2, top - 4, '#d8442f', LIGHT(180)); }
};
const bk = rng(12); for (let x = 0; x < 236;) { const w = bk(7, 15) | 0, h = bk(10, 24) * smooth(250, 120, x) + 8; tower(x, w, Math.round(HZ - h), ['white', 'sand', 'glass'][bk(3) | 0], x + 3, HZ + 3, .3); x += w + bk(0, 6) | 0; }
for (let y = 130; y < HZ; y++) for (let x = 0; x < 250; x++) if (M.get(x, y)) M.tint(x, y, '#2e4144', .5);
[[2, 15, 172, 'sand', 41], [20, 13, 178, 'band', 42], [36, 18, 184, 'white', 43], [57, 12, 170, 'glass', 45], [71, 16, 182, 'white', 46], [89, 12, 174, 'sand', 47], [103, 18, 186, 'band', 48], [123, 11, 171, 'glass', 49], [136, 15, 183, 'sand', 50], [153, 13, 177, 'white', 51], [168, 18, 187, 'band', 52], [230, 14, 190, 'sand', 53]].forEach(a => tower(...a));
// The headquarters tower: dark glass, with blue and green light running down its leaning edge and a glowing helipad.
{ const x0 = 194, top = 112, bot = HZ + 3, h = bot - top;
  for (let y = top; y < bot; y++) { const t = (y - top) / h, r = x0 + 13 + Math.round(15 * t ** 1.25), l = x0 + (t < .02 ? 1 : 0), fold = x0 + 8 + Math.round(4 * t), led = t < .16 ? '#5fb4ff' : t < .34 ? '#2c6cf0' : t < .48 ? '#3c8788' : t < .62 ? '#6ab0aa' : t < .8 ? '#2c6cf0' : '#5fb4ff';
    for (let x = l; x <= r; x++) { const s = x > fold; let c = ramp(['#06151f', '#081f2b', '#0b2b38', '#103a46', '#174d57'], (s ? .30 : .52) + t * .25 - (y % 4 === 0 ? .14 : 0), x, y, .3), fx = null;
      if (x > r - 3 && y % 2) c = x === r ? led : t < .34 || t > .62 ? '#163a9c' : '#24666c'; else if (x === l) c = y % 2 ? '#2c6cf0' : '#163a9c'; else if (x === fold) c = '#174d57';
      else if (y % 4 === 2 && x < r - 3 && hash((x - l) >> 2, y >> 2, 6) < (y % 16 === 2 ? .7 : .10)) c = '#ffe2a0';
      M.put(x, y, c, fx); } }
  for (let i = 0; i < 7; i++) M.line(x0 + i, top - 4 + (i >> 1), x0 + i, top, i % 2 ? '#3d5f6b' : '#97b7c2'); M.rect(x0 + 11, top + 4, 3, 6, '#648996'); M.rect(x0 + 7, top + 2, 14, 2, '#c9dfe4'); M.rect(x0 + 9, top + 4, 10, 1, '#6ab0aa'); M.put(x0 + 20, top + 1, '#d8442f', LIGHT(200)); M.put(x0, top - 5, '#d8442f', LIGHT(200)); }

/* ---------- Trees and the sea wall, under the lamps ---------- */
const shore = x => HZ + 6 + 9 * smooth(250, 30, x);
const LAMPS = [18, 58, 96, 132, 166, 198, 228], pool = x => Math.max(...LAMPS.map(l => Math.max(0, 1 - Math.abs(x - l) / (15 + 10 * smooth(240, 10, x))))); // how close to a lamp
const FROND = ['#030b12', '#0a2320', '#14382b', '#295a36', '#4f8240', '#8fae55', '#cfd787'];
// Lamps stand below the crowns, so the low fronds catch light and the top ones go dark. Some trunks are wrapped in small bulbs.
const datePalm = (L, x, y, h, size, seed, sway = 70, { glow = .5, wrap = 0 } = {}) => {
  const r = rng(seed), lean = r(-.14, .14) * h;
  const tx = Math.round(x + lean) + (size > 8 ? 1 : 0), ty = y - h, n = size > 14 ? 21 : size > 8 ? 15 : 11, order = Array.from({ length: n }, (_, k) => k).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
  for (let i = 0; i <= h; i++) { const t = i / h, px = Math.round(x + lean * t * t), w = size > 16 ? 3 : size > 8 ? 2 : 1; for (let k = 0; k < w; k++) {
    const bulb = wrap && t > .03 && t < wrap && (size > 16 ? (i + k) % 3 === 0 || hash(k, i, 21) < .16 : i % 2);
    L.put(px + k, y - i, bulb ? (hash(px + k, i, 3) < .55 ? '#ffe2a0' : hash(i, k, 8) < .3 ? '#ffffff' : '#ffc266') : wrap && t < wrap ? (size > 16 ? (k === 2 ? '#6b5342' : '#997556') : '#b8661f') : ramp(['#2a2627', '#463a35', '#6b5342', '#997556'], .15 + glow * (1 - t) + (k === w - 1 ? .2 : 0) - (i % 3 === 0 ? .15 : 0), px, i, .3), bulb && hash(i, k, 5) > .8 ? LIGHT(50) : SWAY(Math.round(sway * .3 * t * t)));
  } }
  for (const k of order) {
    const a = Math.PI * (-.24 + 1.48 * k / (n - 1)) + r(-.07, .07), up = Math.sin(a), ca = Math.cos(a), len = size * r(.86, 1.08) * (up > .8 ? .82 : 1), Q = Math.ceil(len * 1.6);
    for (let i = 0; i <= Q; i++) {
      const t = i / Q, fx = tx + ca * len * (t - .08 * t * t), fy = ty - up * len * .82 * t + len * (.42 + .3 * (1 - Math.max(0, up))) * Math.abs(ca) * t * t, leaf = Math.sin(Math.PI * Math.min(1, .12 + t * .88)) * size * .2;
      for (let j = -Math.round(leaf * .35 * Math.max(0, up)); j <= leaf; j++) {
        if (j && size > 8 && (i + (j << 1)) % 3 === 0) continue;
        const v = .10 + glow * (.60 - .42 * smooth(-.2, .9, up) - t * .30 + (hash(k, seed, 5) - .5) * .26) + (j > 0 ? j / (leaf + 1) * .12 : 0) + (up > .5 && j < 0 ? .10 : 0);
        L.put(fx + (ca > 0 ? .4 : -.4) * j, fy + j, ramp(FROND, v, Math.round(fx), Math.round(fy) + j, .3), SWAY(Math.round(sway * (.3 + .7 * t))));
      }
    }
  }
};
for (let x = 0; x < 262; x++) { const s = shore(x), g = pool(x); for (let y = HZ - 1; y < s; y++) M.put(x, y, ramp(FROND, .16 + g * .42 + (fbm(x * .22, y * .4, 6, 2) - .5) * .5, x, y, .3)); }
const tr = rng(8); for (let k = 0; k < 40; k++) { const x = tr(258), r = tr(3, 6.5), y = shore(x) - tr(3, 8), g = pool(x); for (let j = -r; j <= r * .6; j++) for (let i = -r * 1.3; i <= r * 1.3; i++) if ((i / 1.3) ** 2 + j * j < r * r * (1 - hash(Math.round(x + i), Math.round(y + j), 3) * .3)) M.put(x + i, y + j, ramp(FROND, .14 + g * .40 + j / r * .12 + (hash(Math.round(x + i) >> 1, Math.round(y + j), 4) - .5) * .22, Math.round(x + i), Math.round(y + j), .3), SWAY(18)); }
const pr = rng(23); for (let x = 250, k = 0; x > 4; x -= pr(9, 16), k++) datePalm(M, Math.round(x), Math.round(shore(x)) - 1, Math.round(11 + 12 * smooth(250, 10, x) + pr(-2, 4)), 5 + 5.5 * smooth(240, 10, x), x | 0, 42, { glow: .45 + pool(x) * .4, wrap: k % 2 ? .8 : 0 });
for (let x = 0; x < 262; x++) { // promenade, railing, rock armour
  const s = Math.round(shore(x)), d = Math.round(3 + 5 * smooth(250, 20, x)), g = pool(x), warm = ['#463a35', '#6b5342', '#997556', '#c99f6d', '#eecb92', '#fff5d8'];
  M.put(x, s - 4, ramp(['#3d5f6b', '#648996', '#c9dfe4', '#fff5d8'], g, x, s, .3)); if (x % 5 === 0) for (const j of [3, 2, 1]) M.put(x, s - j, g > .5 ? '#97b7c2' : '#3d5f6b');
  M.put(x, s, ramp(warm, .42 + g * .6, x, s, .3)); M.put(x, s + 1, ramp(warm, .20 + g * .45, x, s, .3)); for (let j = 2; j < d; j++) M.put(x, s + j, ramp(['#030b12', '#15161b', '#2a2627', '#463a35', '#6b5342'], .62 + g * .25 - j / d * .7 + (noise(x * .5, j * .8, 6) - .5) * .8, x, s + j, .3)); }
// People out for the evening, too far off to be anyone.
for (const [x, c] of [[33, '#030b12'], [35, '#c9dfe4'], [72, '#030b12'], [107, '#c9dfe4'], [109, '#030b12'], [111, '#030b12'], [147, '#c9dfe4'], [181, '#030b12'], [183, '#c9dfe4']]) { const s = Math.round(shore(x)); M.rect(x, s - 4, 1, 4, c); M.put(x, s - 5, '#6b5342'); }
for (const x of LAMPS) { const y = Math.round(shore(x)), h = Math.round(15 + 9 * smooth(240, 10, x)); for (let j = 0; j < h; j++) M.put(x, y - j, j > h - 4 ? '#c99f6d' : '#3d5f6b'); M.rect(x - 1, y - h, 3, 1, '#c99f6d'); for (const i of [-3, -2, 2, 3]) { M.put(x + i, y - h, '#ffffff'); M.put(x + i, y - h + 1, '#ffe2a0'); } }

for (const x of LAMPS) { const y = Math.round(shore(x)) - Math.round(15 + 9 * smooth(240, 10, x)), R = 13; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const k = Math.max(0, 1 - Math.hypot(i, j) / R) ** 1.5, q = M.at(x + i, y + j); if (q < 0 || !k) continue; if (M.a[q]) { if (!M.crisp[q] || M.fx[q * 3 + 2]) M.tint(x + i, y + j, '#e8a850', k * .42); } else S.tint(x + i, y + j, '#95744f', k * .7); } } // damp air glows round each lamp

/* ---------- The white mosque on its piles, floodlit ---------- */
{ const x = 262, y = HZ + 8, STONE = ['#997556', '#c99f6d', '#eecb92', '#ffe2a0', '#fff5d8', '#ffffff'];
  for (let i = -36; i <= 26; i++) { M.put(x + i, y, '#eecb92'); M.put(x + i, y + 1, '#6b5342'); if ((i + 40) % 4 === 0) for (let j = 2; j < 5; j++) M.put(x + i, y + j, '#2a2627'); }
  for (let i = -36; i < -15; i++) { const k = (i + 36) % 5; M.put(x + i, y - 7, '#ffe2a0'); M.put(x + i, y - 6, '#997556'); if (k === 0) M.rect(x + i, y - 5, 1, 5, '#eecb92'); else M.rect(x + i, y - 5, 1, 5, k === 2 || k === 3 ? '#b8661f' : '#6b5342'); }
  for (let j = 0; j < 14; j++) for (let i = -15; i <= 23; i++) { const s = i > 10; M.put(x + i, y - 1 - j, j === 13 ? '#fff5d8' : j === 12 ? '#c99f6d' : ramp(STONE, (s ? .36 : .72) + (1 - j / 12) * .28, x + i, y - j, .3)); }
  for (const i of [-12, -5, 0, 5, 13, 18]) { for (let j = 2; j < 9; j++) M.rect(x + i, y - 1 - j, 2, 1, j === 8 ? '#b8661f' : j > 5 ? '#ee9636' : '#ffc266'); M.put(x + i, y - 10, '#997556'); M.put(x + i + 1, y - 10, '#997556'); }
  for (let j = 0; j < 10; j++) { const k = Math.round(Math.sqrt(100 - (10 - j - .5) ** 2) * 1.15); for (let i = -k; i <= k; i++) M.put(x + 3 + i, y - 25 + j, ramp(['#174d57', '#24666c', '#3c8788', '#6ab0aa', '#a6d6cd', '#ffffff'], .30 + j / 10 * .42 + Math.max(0, i) / k * .30, x + i, y - 25 + j, .3)); }
  M.rect(x + 3, y - 29, 1, 4, '#ffc266'); for (const i of [-13, 21]) { M.rect(x + i - 1, y - 17, 3, 2, '#fff5d8'); M.put(x + i, y - 18, '#ffe2a0'); }
  for (let j = 0; j < 46; j++) { const k = j < 20 ? 2 : j < 34 ? 1 : j < 41 ? 1 : 0; for (let i = -k; i <= k; i++) M.put(x - 21 + i, y - j, i > 0 || (i === 0 && !k) ? '#ffffff' : i === 0 ? '#fff5d8' : '#eecb92'); }
  for (const j of [20, 34]) { M.rect(x - 25, y - j, 9, 1, '#ffffff'); M.rect(x - 24, y - j + 1, 7, 1, '#997556'); M.rect(x - 24, y - j - 1, 7, 1, '#a6d6cd'); } M.rect(x - 22, y - 40, 3, 1, '#c99f6d'); M.put(x - 21, y - 46, '#ffc266'); M.put(x - 21, y - 47, '#ffc266', LIGHT(60)); }

/* ---------- King Fahd's Fountain: the same water, lit from the islands at its foot ---------- */
const FX = 330, FY = HZ + 2, TOP = 30;
for (let x = FX - 52; x < FX + 62; x++) { const e = 1 - Math.abs((x - FX - 5) / 57) ** 2.4; if (e <= 0) continue; const h = Math.round(e * (3 + 5 * fbm(x * .16, 2, 6, 3))), g = Math.max(0, 1 - Math.abs(x - FX) / 34); if (x < 286) continue; for (let y = FY - h; y <= FY; y++) M.put(x, y, y > FY - 1 ? '#6b5342' : ramp(FROND, .12 + g * .62 + (hash(x, y, 5) - .5) * .3, x, y, .3)); M.put(x, FY + 1, g > .4 ? '#eecb92' : '#997556'); M.put(x, FY + 2, x % 4 ? '#463a35' : '#2a2627'); }
const jet = (x, y) => { // how much water hangs at a point, exactly as by day
  const t = (FY - 8 - y) / (FY - 8 - TOP); if (t < -.02 || t > 1.05) return 0;
  const d = FX - x, wob = (noise(y * .11, 3, 8) - .5) * 2.2, core = .9 + 3.6 * smooth(.25, .9, t); let v = 0;
  if (d > -core * .55 + wob * t && d < core + 1 && t < .995) v = 1.05 - Math.abs(d - core * .3) / (core + 2) * .22;
  const crown = smooth(.90, 1.0, t) * (1 - smooth(1.0, 1.05, t + (noise(x * .3, 1, 4) - .5) * .06)); if (d > -4 && d < 30) v = Math.max(v, crown * (1 - Math.abs(d - 10) / 22) * 1.05);
  const reach = 88 * Math.max(0, 1 - t) ** .34 + 12 * smooth(1.02, .8, t);
  if (d > 0) { const q = d / reach; if (q < 1) { const vein = noise(x * .24 + (1 - t) * 5, y * .035 + d * .012, 6), wisp = fbm(x * .07 + y * .02, y * .045, 15, 3); v = Math.max(v, (1 - q) ** .75 * (.25 + .95 * vein) * (.5 + .8 * wisp) * (.42 + .75 * t) * (t < .16 ? .45 + t * 3.4 : 1) * 1.15); } }
  return clamp(v);
};
const plume = new Float32Array(W);
for (let y = TOP - 8; y < FY - 1; y++) for (let x = FX - 104; x < FX + 9; x++) {
  if (x > 246 && x < 287 && y > HZ - 22 && M.a[y * W + x]) continue; // the mosque stands nearer than the fountain
  const v = jet(x, y); if (v <= .07) continue; const k = Math.round((v + (bayer(x, y) - .5) * .30) * 5) / 5; if (k <= .1) continue;
  const under = M.get(x, y) || S.get(x, y), t = (FY - y) / (FY - TOP), d = FX - x, foot = Math.exp(-(((d - 22) / 34) ** 2) - (t / .42) ** 2) * .42, lit = clamp((.10 + k * 1.02) * (1.02 - .26 * t) + foot * k * 1.6);
  M.put(x, y, ramp([under, '#24434c', '#3d5f6b', '#648996', '#97b7c2', '#c9dfe4', '#ffffff', '#ffffff'], lit, x, y, .55), SPRAY, 1); plume[x] += lit;
}
{ const x = FX, y = FY; [[-2, 5], [-3, 7], [-3, 7], [-1, 3], [-1, 3], [-2, 5], [-3, 7]].forEach(([a, w], j) => { M.rect(x + a, y - 8 + j, w, 1, '#ee9636'); M.rect(x + a, y - 8 + j, Math.max(1, w >> 1), 1, '#ffe2a0'); }); M.rect(x - 5, y - 1, 11, 2, '#fff5d8'); for (const i of [-44, -30, -16, 14, 30]) { M.rect(x + i, FY, 2, 1, '#ffffff'); M.put(x + i - 1, FY, '#c9dfe4'); M.put(x + i + 2, FY, '#c9dfe4'); } }

/* ---------- Light in the humid air ---------- */
bloom([M], [S, K], { over: 170, r: 12, k: .42, mask: (x, y) => y < HZ ? 1 : 0 });
bloom([M], [M], { over: 190, r: 4, k: .30, mask: (x, y) => x > FX - 104 && x < FX + 9 && y < HZ - 4 ? .25 : 1 });

// The sky steps through teals, and through browns where the city's glow takes over. The two dissolve into each other.
const TEAL = ['#06151f', '#081f2b', '#0b2b38', '#103a46', '#174d57', '#24666c', '#3c8788'].map(hex), DUST = ['#2a4144', '#46494a', '#6c5a4a', '#95744f'].map(hex);
const step = (cols, g, x, y) => { let k = 0; while (k < cols.length - 2 && g > cols[k + 1][1]) k++; const f = clamp((g - cols[k][1]) / (cols[k + 1][1] - cols[k][1])); return (f - .5) / .62 + .5 > bayer(x, y) ? cols[k + 1] : cols[k]; };
for (const L of [S, K]) for (let i = 0; i < N; i++) if (L.a[i] && !L.crisp[i]) {
  const x = i % W, y = i / W | 0, g = L.g[i], warm = L === S ? smooth(.42, 1.02, L.r[i] / g) : L.r[i] < g * .72 ? 0 : 1; // how brown this bit of air is
  L.put(x, y, warm > bayer(x + 3, y + 5) ? step(DUST, g * .92 + L.r[i] * .06, x, y) : step(TEAL, g, x, y));
}

/* ---------- The Red Sea at night: black teal, every light drawn out and broken by the ripples ---------- */
const edgeAt = x => x < 262 ? shore(x) + 3 + 5 * smooth(250, 20, x) : HZ + (x > FX - 54 && x < FX + 64 ? 4 : 1);
const sea = (x, y) => y >= HZ + 1 && !(x < 262 && y < shore(x) + Math.round(3 + 5 * smooth(250, 20, x)));
const above = new Layer(); for (let i = 0; i < N; i++) { const L = M.a[i] ? M : K.a[i] ? K : S; above.r[i] = L.r[i]; above.g[i] = L.g[i]; above.b[i] = L.b[i]; above.a[i] = 1; }
const glints = Array.from({ length: W }, (_, x) => { const s = [0, 0, 0], e = Math.round(edgeAt(x)); for (let y = e - 56; y < e; y++) { const i = y * W + x; if (!M.a[i] || M.fx[i * 3 + 2] === 253) continue; const m = Math.max(M.r[i], M.g[i], M.b[i]), warm = M.r[i] > M.b[i] * 1.12, blue = M.b[i] > M.r[i] * 2.2; if (m > 150 && (warm || blue)) { const q = (m / 255) ** 2 / (x > 236 && x < 288 ? 9 : 6); s[0] += M.r[i] * q; s[1] += M.g[i] * q; s[2] += M.b[i] * q; } } return s; });
const soft = (a, r) => a.map((_, x) => { let s = 0, n = 0; for (let i = -r; i <= r; i++) if (x + i >= 0 && x + i < W) { s += a[x + i] * (r + 1 - Math.abs(i)); n += r + 1 - Math.abs(i); } return s / n; });
const Q = new Layer(), SEA = ['#030b12', '#06151f', '#081f2b', '#0b2b38', '#103a46', '#174d57', '#24666c', '#3c8788', '#3d5f6b', '#648996', '#97b7c2', '#c9dfe4', '#ffffff', '#6c5a4a', '#95744f', '#c99f6d', '#ee9636', '#ffc266', '#ffe2a0', '#fff5d8', '#163a9c', '#2c6cf0', '#5fb4ff'];
const high = Math.max(...plume), column = [4, 11, 22].map(r => soft(Array.from(plume, v => Math.min(1, v / high * 2.4)), r));
for (let y = HZ + 1; y < H; y++) for (let x = 0; x < W; x++) {
  if (!sea(x, y) || (M.a[y * W + x] && y < HZ + 14)) continue;
  const z = C.Z(y, 0), X = C.X(x, z), t = clamp((y - HZ) / 118), reef = fbm(X * .012, z * .020, 19, 4), swell = fbm(X * .05, z * .16 + X * .012, 12, 3), chop = noise(x * .07 / (.35 + t), y * .92, 7), fine = noise(x * .16 / (.4 + t), y * .95, 31);
  let c = grade([[0, '#24434c'], [.05, '#103a46'], [.20, '#0b2b38'], [.55, '#081f2b'], [1, '#06151f']], t);
  c = mix(c, '#103a46', clamp((reef - .5) * 3.4) * smooth(.3, .8, t) * .75); // pale reef under the shallows
  c = mix(c, '#030b12', clamp((.46 - swell) * 2.6) * .7); c = mix(c, '#174d57', clamp((swell - .58) * 3) * (.45 - .15 * t));
  const e = edgeAt(x), d = y - e, wob = (noise(x * .02, y * .62, 3) - .5) * (2.5 + d * .16), at = clamp(Math.round(x + wob), 0, W - 1), open = chop > .40 ? 1 : .10;
  if (d < 60) { const p = above.get(at, Math.round(e - 1 - d * 1.2)); if (p) c = mix(c, p, .30 * (1 - d / 60) * (chop > .3 ? 1 : .4) * (x < 300 ? 1 : .35)); }
  const s = glints[at], reachDown = x < 280 ? 92 : 58, fall = (1 - smooth(3, reachDown, d)) * open * (.95 - .35 * smooth(0, 40, d)) * .62; c = [c[0] + s[0] * fall, c[1] + s[1] * fall, c[2] + s[2] * fall];
  const mx = Math.max(...c); if (mx > 246) c = times(c, 246 / mx);
  // The fountain's road of light, widening towards us
  const w = clamp(d / 120), q = w < .5 ? lerp(column[0][at], column[1][at], w * 2) : lerp(column[1][at], column[2][at], w * 2 - 1), power = q * (.94 - .30 * smooth(0, 34, d)) * (1 - smooth(24, 150, d) * .90), beat = hash((x + (y * 3)) / (3 + t * 7) | 0, y, 8);
  if (q > .02) { c = mix(c, '#3d5f6b', clamp(power * .62)); if (beat < power * (fine > .42 ? .78 : .12)) { const h = beat / Math.max(.01, power); Q.put(x, y, power > .5 && h < .30 ? '#ffffff' : power > .30 && h < .50 ? '#c9dfe4' : power > .14 ? '#97b7c2' : '#648996', WATER(225)); continue; } }
  if (hash(x / (3 + t * 5) | 0, y, 9) < .010 + .016 * t) c = mix(c, '#24666c', .75);
  Q.put(x, y, c, WATER(130 + 90 * t | 0), 0);
}
Q.seam = .3; resolve([Q], SEA); for (let i = 0; i < N; i++) if (Q.a[i]) M.put(i % W, i / W | 0, [Q.r[i], Q.g[i], Q.b[i]], [Q.fx[i * 3], 0, 0]);
for (let x = 0; x < 262; x++) { const y = Math.round(shore(x) + 3 + 5 * smooth(250, 20, x)); if (noise(x * .3, 2, 3) > .4) M.put(x, y, pool(x) > .4 ? '#eecb92' : '#648996', WATER(120)); }
for (let x = FX - 54; x < FX + 64; x++) if (noise(x * .3, 9, 3) > .35) M.put(x, FY + 3, x > FX - 46 && x < FX + 18 ? '#ffffff' : '#648996', WATER(120));

/* ---------- Boats: sails down, lights on ---------- */
const trail = (x, y, n, c, w = 1) => { for (let j = 0; j < n; j++) { if ((y + j) % 3 === 0) continue; const k = Math.round((noise(3, (y + j) * .8, x) - .5) * (2 + j * .16)), long = w + (hash(x, y + j, 6) < .4 ? 1 : 0); M.rect(x + k - (long >> 1), y + j, long, 1, j < n * .35 ? c : j < n * .7 ? mix(c, '#24666c', .4) : '#24666c', WATER(210)); } };
const yacht = (x, y, s) => { const w = Math.round(s * .6); trail(x, y + 3, Math.round(s * 1.2), '#fff5d8', s > 12 ? 2 : 1); if (w > 8) trail(x + w - 3, y + 3, 9, '#ffc266');
  for (let j = 0; j < s; j++) M.put(x, y - s + j, '#97b7c2'); M.line(x, y - s + 1, x + w - 1, y - 1, '#3d5f6b'); M.line(x, y - s + 1, x - w + 1, y - 1, '#3d5f6b'); for (let i = 1; i < w - 1; i++) M.put(x + i, y - Math.round(s * .16) - 1, i % 2 ? '#c9dfe4' : '#648996'); M.put(x, y - s - 1, '#ffffff', LIGHT(120));
  for (let i = -w; i <= w; i++) { M.put(x + i, y, '#c9dfe4'); if (Math.abs(i) < w) M.put(x + i, y + 1, '#3d5f6b'); if (Math.abs(i) < w - 1) M.put(x + i, y + 2, '#030b12', WATER(120)); } for (let i = -Math.round(w * .5); i < 0; i++) M.put(x + i, y - 1, i % 2 ? '#ffc266' : '#c9dfe4'); };
yacht(446, 224, 22); yacht(398, 214, 11); yacht(546, 212, 9);
{ const x = 470, y = 246; for (const [i, c] of [[-6, '#ffc266'], [-1, '#ffe2a0'], [3, '#ffe2a0'], [8, '#ffc266']]) trail(x + i, y + 4, 20, c); trail(x - 10, y + 4, 10, '#d8442f');
  M.rect(x - 11, y, 23, 2, '#c9dfe4'); M.rect(x - 9, y + 2, 20, 1, '#24434c'); M.rect(x - 9, y + 3, 19, 1, '#6ab0aa', WATER(120)); M.rect(x - 3, y - 4, 9, 4, '#97b7c2'); M.rect(x - 2, y - 3, 7, 2, '#ffc266'); M.put(x, y - 3, '#fff5d8'); M.put(x + 3, y - 3, '#fff5d8'); M.rect(x - 4, y - 5, 11, 1, '#ffffff'); M.put(x + 1, y - 7, '#ffffff', LIGHT(110)); M.put(x + 1, y - 6, '#648996'); M.put(x - 11, y - 1, '#d8442f'); }

/* ---------- Close by: coral rock, cool from the fountain on the left, warm from the wrapped palms on the right ---------- */
const crest = x => 306 + 22 * smooth(60, 250, x) - 40 * smooth(400, 640, x) + (fbm(x * .035, 2, 71, 4) - .5) * 26 + (noise(x * .09, 8, 7) - .5) * 9;
const warmth = (x, y) => Math.max(clamp(1.08 - Math.hypot((x - 614) / 86, (y - 322) / 44)), clamp(1.02 - Math.hypot((x - 568) / 82, (y - 330) / 42)), .34 * clamp(1.2 - Math.abs(x - 600) / 190)), gleam = x => clamp(1 - Math.abs(x - 270) / 330);
for (let x = 0; x < W; x++) { const t = Math.round(crest(x)); if (noise(x * .2, 3, 4) > .46) for (let j = 1; j < 1.4 + 2.4 * noise(x * .2, 3, 4); j++) F.put(x, t - j, j > 1 ? '#24666c' : Math.abs(x - 290) < 62 ? '#c9dfe4' : gleam(x) > .4 ? '#648996' : '#3d5f6b', WATER(90)); }
const cool = new Layer(), hot = new Layer(), R = new Layer(), COAST = { seed: 73, wet: .22 };
for (const [L, o] of [[cool, { tone: .46, light: [.15, -.95], cols: ['#030b12', '#06151f', '#0c1c26', '#1c2f38', '#2c4853', '#3d5f6b', '#648996'] }], [hot, { tone: .56, light: [.62, -.74], cols: ['#15161b', '#2a2627', '#463a35', '#6b5342', '#997556', '#c99f6d', '#eecb92', '#ffe2a0'] }]]) {
  boulders(L, { ...COAST, ...o, top: crest, size: 17 });
  boulders(L, { ...COAST, ...o, top: x => crest(x) + 20 + 9 * fbm(x * .06, 7, 12, 3), size: 30, seed: 79, wet: 0 });
}
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!cool.a[i]) continue; const w = warmth(x, y), g = .62 + .5 * gleam(x); R.put(x, y, [0, 1, 2].map(k => { const b = [cool.r, cool.g, cool.b][k][i] * g, a = [hot.r, hot.g, hot.b][k][i]; return Math.max(b * (1 - w * .6), a * Math.min(.94, w)); }), null, 0); }
R.seam = .3; resolve([R], ['#030b12', '#06151f', '#0c1c26', '#1c2f38', '#2c4853', '#3d5f6b', '#648996', '#97b7c2', '#1e1b1c', '#2a2627', '#463a35', '#6b5342', '#997556', '#c99f6d', '#eecb92']);
for (let i = 0; i < N; i++) if (R.a[i]) F.put(i % W, i / W | 0, [R.r[i], R.g[i], R.b[i]]);
const tide = (cx, cy, rx, ry) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (noise(x * .13, y * .3, 9) - .5) * .5; if (q < 1) F.put(x, y, q > .82 ? '#15161b' : ramp(['#0b2b38', '#174d57', '#3d5f6b', '#97b7c2', '#ffffff'], .22 + (noise(x * .1, y * .8, 2) - .4) * 1.2, x, y, .3), q > .82 ? null : WATER(70)); } };
tide(214, 343, 40, 6); tide(420, 338, 26, 4);
datePalm(F, 612, 322, 150, 50, 5, 150, { glow: .92, wrap: .72 }); datePalm(F, 566, 326, 98, 36, 6, 150, { glow: .92, wrap: .72 });
for (const [cx, cy, r, s] of [[628, 316, 13, 1], [584, 326, 10, 2], [545, 328, 7, 3]]) for (let k = 0; k < 46; k++) { const a = -Math.PI * hash(k, s, 1), l = r * (.5 + .6 * hash(k, s, 2)); for (let i = 0; i < l; i++) F.put(cx + Math.cos(a) * i * 1.2, cy + Math.sin(a) * i + i * i / l * .22, ramp(FROND, .30 + i / l * .5 + (hash(k, s, 3) - .5) * .4, cx + i, cy, .3), SWAY(Math.round(40 * i / l))); }
bloom([F], [F], { over: 190, r: 3, k: .28 });

print(resolve([S, K], AIR, { seam: .85 }), '+', resolve([M, F], PALETTE, { seam: .85 }), 'colours');
save(arguments[0] + '/jeddah-night', [S, K, M, F]);

/* ---------- What the devices stand on: the Corniche's paving and rose waves under a warm lamp ---------- */
ledge('jeddah-night', ['#071b28', '#0b2430', '#122f3b', '#1f3f49', '#36545a', '#5c6e6a', '#8c8a76', '#bca887', '#e3cc9f', '#f8e6bd', '#33262c', '#573a3c', '#855a4e', '#b47d62', '#dba67d', '#030e17'],
  (X, z, x, y) => {
    const s = .30, row = (z - LZ) / (s * .62), k = Math.floor(row), u = X / s + (k & 1) * .5, wave = z - LZ - .62 - .17 * Math.sin(X * 2.1 + .4), wave2 = z - LZ - 1.55 - .22 * Math.sin(X * 1.7 + 1.6), rose = Math.abs(wave) < .15 || Math.abs(wave2) < .2;
    const gap = seamAt(X, z, s, s * .62, (k & 1) * .5), lamp = Math.max(0, 1 - Math.hypot((x - 470) / 330, (y - 34) / 92)) ** 1.1, v = .16 + lamp * .74 + (hash(Math.floor(u + .5), k, 7) - .5) * .13 + (y / LEDGE.lip) * .08 + (fbm(X * 9, z * 9, 3, 2) - .5) * .10;
    const cols = rose ? ['#33262c', '#573a3c', '#855a4e', '#b47d62', '#dba67d'] : ['#122f3b', '#1f3f49', '#36545a', '#5c6e6a', '#8c8a76', '#bca887', '#e3cc9f'];
    return grade(cols.map((c, i) => [i / (cols.length - 1), c]), v - (gap ? .20 : 0));
  }, ['#f8e6bd', '#bca887', '#5c6e6a', '#1f3f49', '#030e17'],
  (x, j) => j < 1 ? '#36545a' : (j % 11) === 0 || (x + (j / 11 | 0) * 21) % 43 === 0 ? '#071b28' : j % 11 === 1 ? '#1f3f49' : hash(x >> 1, j >> 1, 3) < .07 ? '#122f3b' : '#0b2430');
