// The departures hall at the end of Home. The page hangs its board in front of the upper half, so the picture keeps its best part
// lower down: the aircraft at the gate, the seats, and the light on the floor. One hall in each home, by day and by night.
W = 640; H = 260; N = W * H;
const SILL = 196, APRON = 158; // where the glass ends, and the horizon outside

const make = (id, night, town, c) => {
  const L = new Layer(W, H), P = new Set(); L.seam = .5;
  const p = (x, y, col, crisp = 1) => { if (y < 0 || y >= H || x < 0 || x >= W) return; P.add(col); L.put(x, y, col, null, crisp); };
  const box = (x, y, w, h, col) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y + j, col); };
  const mul = (x, y, k) => { const i = L.at(x, y); if (i >= 0 && L.a[i]) { L.r[i] *= k; L.g[i] *= k; L.b[i] *= k; } };

  /* Outside: sky, far ground, apron */
  for (let y = 0; y < SILL; y++) for (let x = 0; x < W; x++) {
    if (y < APRON) { const v = y / APRON; L.put(x, y, grade(c.sky, v), null, 0); }
    else { const t = (y - APRON) / (SILL - APRON), seam = Math.abs((x - 320) / (.35 + t)) % 74 < 1.1 / (.35 + t) || [6, 17].includes(y - APRON); L.put(x, y, mix(grade(c.ground, t + (fbm(x * .05, y * .3, 4, 3) - .5) * .18), '#000000', seam ? .12 : 0), null, 0); }
  }
  if (night) stars(L, 60, 118, 21, ['#ffffff', '#cfe0ff', '#ffe9c4']);
  else for (const [cx, cy, rx, ry, s] of [[110, 76, 86, 11, 2], [330, 104, 120, 9, 5], [560, 62, 90, 12, 8]]) for (let y = cy - ry * 2; y < cy + ry; y++) for (let x = cx - rx; x < cx + rx; x++) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2, v = fbm(x * .03, y * .09, s, 4) - .30 - q * .36; if (v > 0 && v * 8 > bayer(x, y)) p(x, y, v > .1 ? '#ffffff' : c.cloud, 0); }
  // The far side of the airfield: flat desert and a mosque-like terminal roof line there, spruce here.
  for (let x = 0; x < W; x++) {
    const far = town === 'desert' ? 3 + 7 * fbm(x * .012, 1, 3, 3) : 5 + 9 * fbm(x * .02, 1, 7, 3) + 4 * hash(x >> 1, 2, 5) + ((x + (hash(x / 7 | 0, 4) * 5 | 0)) % 7 < 2 ? 3 : 0);
    for (let j = 0; j < far; j++) p(x, APRON - 1 - j, c.far[j > far - 2 ? 1 : 0], 0);
  }
  const tower = 74; // the control tower
  for (let y = 96; y < APRON; y++) { const hw = y < 100 ? 4 : y < 107 ? 8 : y < 111 ? 6 : 3; for (let x = -hw; x <= hw; x++) p(tower + x, y, y >= 101 && y < 106 ? (night ? '#ffdf9a' : x < 0 ? '#5f8ea6' : '#3f6c86') : c.mass[x < 0 ? 0 : 1]); }
  p(tower, 95, '#e0453a'); p(tower, 94, night ? '#ff7a66' : '#e0453a');
  if (night) for (let k = 0; k < 44; k++) { const x = hash(k, 1, 9) * W | 0, y = APRON + 1 + (hash(k, 2, 9) ** 2 * 26 | 0); p(x, y, k % 3 ? '#4f8dff' : '#ffb35c'); if (k % 3) p(x, y + 1, '#1f3f86'); }
  // Light masts over the apron
  for (const x of [196, 604]) { box(x, 88, 1, APRON - 82, c.mass[1]); box(x - 5, 87, 11, 2, night ? '#fff2cf' : c.mass[0]); }

  /* The aircraft, nose to the left. White, with both homes on the tail: a red square and a green one. */
  const ax = 300, ay = 157, white = night ? ['#8fa0b2', '#b9c6d2', '#dde5ea', '#f4f7f6'] : ['#b3c1cb', '#d5dee3', '#eef3f4', '#ffffff'];
  for (let x = 0; x < 262; x++) {
    const nose = x < 26 ? Math.sqrt(1 - ((26 - x) / 26) ** 2) : 1, tail = x > 186 ? (x - 186) / 76 : 0;
    const top = ay - 13 * Math.pow(nose, .8), bottom = ay + 12 * nose - tail ** 1.35 * 19;
    for (let y = Math.round(top); y <= Math.round(bottom); y++) { const v = (y - top) / 25; p(ax + x, y, v < .12 ? white[3] : v < .5 ? white[2] : v < .74 ? white[1] : white[0]); }
  }
  for (let j = 0; j < 42; j++) { const t = j / 41, a = Math.round(224 + t * 24), b = Math.round(252 + t * 14); for (let x = a; x <= b; x++) p(ax + x, ay - 12 - j, j > 8 && j < 34 ? (j < 21 ? c.tail[0] : c.tail[1]) : white[x - a < 2 ? 3 : 2]); }
  for (let j = 0; j < 7; j++) for (let x = 0; x < 34 - j * 3; x++) p(ax + 232 + x + j * 2, ay - 6 + j, white[j < 2 ? 2 : 0]);
  for (let k = 0; k < 37; k++) if (![9, 10, 25].includes(k)) { const x = ax + 36 + k * 5; p(x, ay - 4, night ? (hash(k, 3) < .75 ? '#ffe2a0' : '#33465a') : '#33506a'); p(x + 1, ay - 4, night ? (hash(k, 3) < .75 ? '#ffe2a0' : '#33465a') : '#4c6d88'); p(x, ay - 3, night ? '#d8a85a' : '#33506a'); p(x + 1, ay - 3, night ? '#d8a85a' : '#33506a'); }
  for (const x of [30, 164]) { box(ax + x, ay - 7, 6, 12, white[1]); box(ax + x, ay - 7, 1, 12, '#7f909e'); box(ax + x + 5, ay - 7, 1, 12, '#7f909e'); }
  for (let x = 0; x < 13; x++) for (let y = 0; y < 5; y++) if (x + y > 3) p(ax + 9 + x, ay - 8 + y, x % 5 === 4 ? '#7f909e' : night ? '#3c5a70' : '#24405a');
  // Wing and engine, towards us
  for (let j = 0; j < 9; j++) for (let x = 0; x < 92 - j * 5; x++) p(ax + 98 + x + j * 7, ay + 5 + j, white[j < 1 ? 3 : j < 4 ? 1 : 0]);
  for (let j = -6; j <= 6; j++) for (let x = 0; x < 31; x++) { const r = 6.2 - (x > 22 ? (x - 22) * .4 : 0); if (Math.abs(j) <= r) p(ax + 92 + x, ay + 15 + j, x < 3 ? '#2c3a48' : j < -3 ? white[3] : j < 1 ? white[2] : j < 4 ? white[1] : white[0]); }
  // Wheels, and the shadow underneath
  for (const x of [40, 138, 146]) { box(ax + x, ay + 12, 2, 11, '#5f6d7a'); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 12) p(ax + x + i, ay + 25 + j, i * i + j * j < 3 ? '#9aa6b0' : '#1c242c'); }
  for (let y = ay + 25; y < ay + 33; y++) for (let x = 20; x < 250; x++) if (Math.abs(y - ay - 29) < 4 * Math.sqrt(Math.max(0, 1 - ((x - 135) / 120) ** 2))) mul(ax + x, y, night ? .62 : .72);
  // The jet bridge to the front door, a baggage tractor, cones
  for (let x = 0; x < 74; x++) for (let y = 0; y < 23; y++) { const yy = ay - 12 + y - Math.round((74 - x) * .10); p(ax - 40 + x, yy, y < 2 ? c.mass[0] : y > 19 ? c.mass[1] : y > 5 && y < 13 && x % 12 > 2 ? (night ? '#f3c879' : '#6f98ad') : c.bridge[x % 12 < 2 ? 1 : 0]); }
  box(ax - 20, ay + 7, 5, 30, c.mass[1]); box(ax - 24, ay + 34, 13, 4, '#1c242c');
  for (const [x, w, col] of [[186, 20, '#d9912c'], [160, 21, '#6c7a86'], [135, 21, '#6c7a86']]) { box(x, 178, w, 6, col); box(x, 178, w, 1, mix(col, '#ffffff', .4)); if (w === 20) { box(x + 10, 171, 8, 7, '#38505f'); box(x + 9, 170, 10, 1, col); } else { box(x + 2, 172, 8, 6, '#a5473c'); box(x + 11, 174, 7, 4, '#3f6f8e'); } for (const q of [3, w - 5]) box(x + q, 184, 3, 3, '#1c242c'); }
  for (const x of [262, 590, 28]) { box(x, 187, 5, 1, '#c2521f'); box(x + 1, 184, 3, 3, '#e8692a'); p(x + 2, 183, '#ffd9b8'); p(x + 1, 185, '#fff1e2'); p(x + 2, 185, '#fff1e2'); p(x + 3, 185, '#fff1e2'); }

  /* The glass wall. Slim posts, one deep rail, reflections of the hall. */
  for (let y = 0; y < SILL; y++) for (let x = 0; x < W; x++) { const g = (x * .9 + y * 1.6 + 40) % 214; if (g < 15 || (g > 21 && g < 26)) { const i = L.at(x, y); if (L.a[i] && !L.crisp[i]) { L.r[i] += (255 - L.r[i]) * c.sheen; L.g[i] += (255 - L.g[i]) * c.sheen; L.b[i] += (255 - L.b[i]) * c.sheen; } } }
  for (let x = 0; x <= W; x += 80) { box(x - 3, 0, 6, SILL, c.frame[1]); box(x - 3, 0, 1, SILL, c.frame[2]); box(x + 2, 0, 1, SILL, c.frame[0]); }
  box(0, 118, W, 1, c.frame[2]); box(0, 119, W, 2, c.frame[1]); box(0, 121, W, 1, c.frame[0]);
  box(0, SILL - 5, W, 1, c.frame[2]); box(0, SILL - 4, W, 6, c.frame[1]); box(0, SILL + 2, W, 2, c.frame[0]);

  /* The floor: polished stone. It holds a dim, broken copy of whatever is above it. */
  for (let y = SILL + 4; y < H; y++) for (let x = 0; x < W; x++) {
    const d = y - SILL - 4, t = d / (H - SILL - 4), z = 1 / (.4 + t), X = (x - 320) * z, wob = Math.round((hash(x >> 2, y, 5) - .5) * 1.4), from = L.at(clamp(x + wob, 0, W - 1), SILL - 8 - Math.round(d * 1.6));
    const joint = Math.abs(X % 58) < 1.2 * z || [3, 9, 18, 31, 50].includes(d), base = grade(c.floor, .35 + t * .6 + (fbm(X * .02, z * 9, 6, 3) - .5) * .22);
    L.put(x, y, mix(mix(base, [L.r[from], L.g[from], L.b[from]], c.gloss * (1 - t * .55)), c.floor[0][1], joint ? .45 : 0), null, 0);
  }

  /* Seats along the glass, backs to us, and what people leave beside them */
  const seats = (x0, n) => {
    const y = 201;
    for (let k = 0; k < n; k++) { const x = x0 + k * 17; box(x, y - 15, 15, 15, c.seat[1]); box(x, y - 15, 15, 1, c.seat[2]); box(x, y - 14, 1, 13, c.seat[2]); box(x + 14, y - 14, 1, 14, c.seat[0]); box(x + 3, y - 11, 9, 1, c.seat[0]); box(x, y - 1, 15, 1, c.seat[0]); box(x + 15, y - 6, 2, 1, '#8996a1'); }
    box(x0 - 2, y, n * 17 + 2, 2, '#5b6873');
    for (const x of [x0 + 5, x0 + n * 17 - 12]) { box(x, y + 2, 2, 7, '#5b6873'); box(x - 4, y + 9, 10, 1, '#39454f'); }
    for (let x = x0 - 3; x < x0 + n * 17; x++) for (let j = 0; j < 4; j++) if ((x + j) % 2 || j < 2) mul(x, y + 10 + j, .8);
  };
  seats(18, 6); seats(150, 4); seats(470, 7);
  const bag = (x, y, w, h, col) => { box(x, y - h, w, h, col[1]); box(x, y - h, w, 1, col[2]); box(x + w - 2, y - h + 1, 2, h - 1, col[0]); for (let i = 3; i < w - 3; i += 4) box(x + i, y - h + 3, 1, h - 6, col[0]); box(x + 3, y - h - 9, 1, 9, '#7b8893'); box(x + w - 5, y - h - 9, 1, 9, '#7b8893'); box(x + 3, y - h - 10, w - 7, 2, '#39454f'); p(x + 1, y, '#1c242c'); p(x + 2, y, '#1c242c'); p(x + w - 3, y, '#1c242c'); p(x + w - 2, y, '#1c242c'); for (let i = -1; i < w + 2; i++) for (let j = 1; j < 4; j++) mul(x + i, y + j, .76); };
  bag(240, 222, 17, 24, c.bags[0]); bag(262, 224, 13, 17, c.bags[1]);
  // A backpack on the floor by the last seat
  for (let j = 0; j < 17; j++) for (let i = 0; i < 15; i++) { const q = ((i - 7) / 7.5) ** 2 + ((j - 9) / 9) ** 4; if (q < 1) p(447 + i, 205 + j, j > 9 && i > 2 && i < 12 ? (j === 10 ? c.bags[2][2] : c.bags[2][0]) : i < 4 ? c.bags[2][2] : c.bags[2][1]); }
  for (let i = 0; i < 17; i++) mul(446 + i, 222, .74);

  /* The top and the bottom let go of the page in the same dither as everything else. */
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = y < 62 ? 1 - (y - 6) / 56 : y > H - 40 ? (y - (H - 40)) / 39 : 0; if (t > bayer(x, y)) L.a[y * W + x] = 0; }
  const tones = [...c.sky, ...c.ground, ...c.floor].map(s => s[1]), blend = [...steps(c.sky[0][1], c.sky[1][1], 4), ...steps(c.sky[1][1], c.sky[2][1], 4), ...steps(c.floor[0][1], c.floor[1][1], 5), ...steps(c.ground[0][1], c.ground[1][1], 4)];
  print(`hall-${id}: ${resolve([L], [...P, ...tones, ...blend], { seam: .7 })} colours.`);
  save(`${OUT}/hall-${id}`, [L]);
};

const BAGS = [[['#7d2630', '#a83a46', '#cf6a74'], ['#1f4f63', '#2f7086', '#5c9db0'], ['#8a5a1c', '#c08430', '#e6b25e']], [['#3d141a', '#5e2129', '#8c3d47'], ['#102b38', '#1a4152', '#37687a'], ['#4c310f', '#74501d', '#a87f3f']]];
make('saudi-day', false, 'desert', { sky: [[0, '#8fc6e4'], [.6, '#c3e0ea'], [1, '#efe9d6']], cloud: '#dfeef4', ground: [[0, '#cfc7b4'], [1, '#b4b3ab']], far: ['#cdb98f', '#dccba4'], mass: ['#e3e0d3', '#a9aca6'], bridge: ['#dfe3e2', '#bcc6c9'], tail: ['#2f7a72', '#c8564a'], sheen: .22, frame: ['#7f98a4', '#b4c6cd', '#e6eff1'], floor: [[0, '#a9bcc1'], [1, '#dde9ea']], gloss: .42, seat: ['#0b4358', '#17607a', '#3f8ba3'], bags: BAGS[0] });
make('halifax-day', false, 'spruce', { sky: [[0, '#86bfe2'], [.6, '#bcdcea'], [1, '#eaf1e6']], cloud: '#dcebf0', ground: [[0, '#b9bfb6'], [1, '#a3aaa5']], far: ['#48705a', '#5f8a6c'], mass: ['#e2e4da', '#a4ada6'], bridge: ['#e2e6e0', '#bfc9c4'], tail: ['#c8374a', '#2f6d56'], sheen: .22, frame: ['#7f9689', '#b6c7ba', '#e8f0e4'], floor: [[0, '#aebdae'], [1, '#e1e9d9']], gloss: .42, seat: ['#6b1830', '#8f2543', '#bf5470'], bags: [BAGS[0][1], BAGS[0][2], BAGS[0][0]] });
make('saudi-night', true, 'desert', { sky: [[0, '#0a2433'], [.6, '#123a4a'], [1, '#5c5a48']], cloud: '#1d4d5b', ground: [[0, '#4a4638'], [1, '#2b3a40']], far: ['#1a2a2e', '#2c3a38'], mass: ['#54666c', '#2c3e46'], bridge: ['#50636b', '#384b54'], tail: ['#2f7a72', '#a5463a'], sheen: .05, frame: ['#0b1d28', '#1b3947', '#3b6070'], floor: [[0, '#0c2430'], [1, '#17404f']], gloss: .5, seat: ['#0a2230', '#143a4a', '#2f6a73'], bags: BAGS[1] });
make('halifax-night', true, 'spruce', { sky: [[0, '#0b1734'], [.6, '#152a55'], [1, '#34507f']], cloud: '#24406f', ground: [[0, '#2c3c58'], [1, '#1f2c46']], far: ['#0c1a2a', '#142838'], mass: ['#56688a', '#2b3a58'], bridge: ['#52648a', '#3a4b6e'], tail: ['#a83a46', '#2f6d56'], sheen: .05, frame: ['#0a1328', '#1c2c50', '#3f5784'], floor: [[0, '#0d1834'], [1, '#1d3058']], gloss: .5, seat: ['#0f1c3c', '#1c3160', '#40609a'], bags: BAGS[1] });
