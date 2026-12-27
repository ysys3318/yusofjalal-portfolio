// The study community, as a street. Exactly 47 windows are lit, one for each member. The rest are asleep.
// Two layers: everyone asleep, and what changes when the lights come on, so the page can light them one at a time.
// Saudi Arabia: apartment blocks with roof tanks, dishes and wooden rawasheen. Halifax: clapboard row houses.
W = 640; H = 250; N = W * H;
const LIT = 47, G = 204; // G: where the walls meet the pavement
const near = (list, c, d) => list.some(p => { const a = lab(...hex(p)), b = lab(...hex(c)); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < d; });
/** The colours a scene needs once its light has fallen on it, without near twins. */
const under = (cols, lights, keep = [], d = .034) => { const out = keep.map(hex); for (const l of lights) for (const c of cols) { const v = hex(c).map((q, i) => clamp(q * l[i], 0, 255)); if (!near(out, v, d)) out.push(v); } return out; };

const make = (id, night, town, e) => {
  const used = new Set(); let spots, all;
  const paint = lit => {
  const L = new Layer(W, H), glow = new Layer(W, H), panes = [];
  L.seam = .45; L.front = new Layer(W, H);
  const p = (x, y, c, crisp = 1) => { used.add(c); L.put(x, y, c, null, crisp); };
  const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y + j, c); };
  const lamp = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) glow.put(x + i, y + j, c); };
  const pane = (x, y, w, h, frame, kind = 'plain') => panes.push({ x, y, w, h, frame, kind });
  const fp = (x, y, c) => { used.add(c); L.front.put(x, y, c); }, fbox = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) fp(x + i, y + j, c); };
  (town === 'blocks' ? blocks : houses)({ L, p, box, fp, fbox, lamp, pane, night, e });
  // Who's awake: spread along the street, always the same ones. Nothing may stand in front of them,
  // and none sit near the edges, which a window of an awkward width can crop.
  const front = L.front, clear = q => { if (q.x < 40 || q.x + q.w > 600) return false; for (let b = 0; b < q.h; b++) for (let a = 0; a < q.w; a++) if (front.a[(q.y + b) * W + q.x + a]) return false; return true; };
  const awake = new Set(panes.map((q, i) => i).filter(i => clear(panes[i])).sort((a, b) => hash(a, 3, e.seed) - hash(b, 3, e.seed)).slice(0, LIT));
  if (awake.size !== LIT) throw new Error(`only ${awake.size} windows free`);
  const bright = new Set();
  panes.forEach(({ x, y, w, h, frame, kind }, i) => {
    const on = lit && awake.has(i), r = hash(i, 8, 2), warm = night ? ['#ffe9b0', '#ffd27a', '#f2a94e', '#b8703a'] : ['#fff3c4', '#ffe08a', '#f7c35a', '#c98f3f'], cold = night ? ['#7fa9b9', '#5b8798', '#3f6578'] : ['#a9cbd6', '#7fa9b9', '#5b8798'];
    box(x - 1, y - 1, w + 2, h + 2, frame); box(x - 1, y + h + 1, w + 2, 1, e.sill);
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) p(x + a, y + b, on ? (b < 2 ? warm[2] : b < h * .6 ? warm[1] : warm[0]) : (a + b * .7 < w * .6 ? cold[0] : a + b * .7 < w * 1.1 ? cold[1] : cold[2]));
    if (kind === 'sash') { box(x, y + (h >> 1), w, 1, frame); box(x + (w >> 1), y, 1, h >> 1, frame); } else if (w > 5) box(x + (w >> 1), y, 1, h, frame);
    if (on) {
      if (r < .3) for (let b = 0; b < h; b++) { p(x, y + b, warm[3]); if (b < h * .7) p(x + 1, y + b, warm[2]); p(x + w - 1, y + b, warm[3]); } // curtains
      else if (r < .52) { const m = x + (w * .3 | 0); box(m, y + h - 4, 3, 2, warm[3]); box(m - 1, y + h - 2, 5, 2, warm[3]); } // someone at a desk
      else if (r < .64) { box(x + w - 3, y + h - 2, 2, 2, '#7d4a33'); p(x + w - 3, y + h - 3, '#5f8a4a'); p(x + w - 2, y + h - 4, '#5f8a4a'); p(x + w - 1, y + h - 3, '#5f8a4a'); }
      else if (r > .97) { box(x + 1, y + h - 3, 4, 3, '#2e2622'); p(x + 1, y + h - 4, '#2e2622'); p(x + 3, y + h - 4, '#2e2622'); } // a cat
      lamp(x, y, w, h, '#ffc46a');
      for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) bright.add((y + b) * W + x + a);
    } else if (r < .4) for (let b = 0; b < h * (.3 + r); b++) box(x, y + b, w, 1, b % 2 ? cold[1] : cold[0]); // blinds
  });
  for (let i = 0; i < N; i++) if (front.a[i]) L.put(i % W, i / W | 0, [front.r[i], front.g[i], front.b[i]]);
  // Light: the sky's, plus whatever spills from windows and street lamps.
  if (night) {
    const ch = [0, 1, 2].map(k => { const s = new Float32Array(N), src = [glow.r, glow.g, glow.b][k]; for (let i = 0; i < N; i++) if (glow.a[i]) s[i] = src[i] / 255; return [blur(s, W, H, 3), blur(s, W, H, 13)]; });
    for (let i = 0; i < N; i++) if (L.a[i] && !bright.has(i)) { const t = e.tint, c = [L.r[i], L.g[i], L.b[i]]; [L.r[i], L.g[i], L.b[i]] = c.map((v, k) => clamp(v * (t[k] + ch[k][0][i] * .8 + ch[k][1][i] * 1.5), 0, 255)); }
  }
  for (let y = H - 34; y < H; y++) for (let x = 0; x < W; x++) if ((y - (H - 34)) / 33 > bayer(x, y)) L.a[y * W + x] = 0;
  spots = [...awake].map(i => panes[i]).flatMap(q => [q.x, q.y, q.w, q.h]); all = panes.length;
  return L; };
  const L = paint(true), off = paint(false);
  const warmth = night ? [e.tint, e.tint.map((t, k) => t + [.30, .22, .10][k]), e.tint.map((t, k) => t + [.62, .45, .2][k])] : [[1, 1, 1]];
  const n = resolve([off, L], under([...used], warmth, night ? ['#ffe9b0', '#ffd27a', '#f2a94e', '#b8703a'] : [], night ? .03 : .02), { seam: .6 });
  for (let i = 0; i < N; i++) if (L.r[i] === off.r[i] && L.g[i] === off.g[i] && L.b[i] === off.b[i]) L.a[i] = 0;
  save(`${arguments[0]}/street-${id}`, [off, L]);
  print(JSON.stringify({ file: `street-${id}.json`, data: spots }));
  print(`street-${id}: ${spots.length / 4} of ${all} windows lit, ${n} colours.`);
};
const pavement = ({ L, p, night, e }, tone, joint) => { for (let y = G; y < H; y++) for (let x = 0; x < W; x++) { const kerb = y - G; p(x, y, kerb < 1 ? tone[0] : kerb < 9 ? ((x + (kerb >> 2) * 9) % 18 === 0 || kerb % 4 === 3 ? tone[2] : tone[1]) : kerb < 12 ? (kerb === 9 ? tone[0] : joint) : hash(x, y, 4) < .07 ? tone[4] : tone[3], 0); } };
const post = ({ fbox: box, lamp }, x, h, c) => { box(x, G - h, 2, h, c); box(x - 9, G - h, 11, 1, c); box(x - 11, G - h + 1, 6, 2, '#fff0c4'); lamp(x - 11, G - h + 1, 6, 5, '#ffb862'); lamp(x - 22, G - 1, 28, 6, '#a86a30'); };

/* ---------- Saudi Arabia ---------- */
const blocks = q => {
  const { L, p, box, fp, fbox, lamp, pane, night, e } = q;
  // Bare hills behind, with houses climbing them
  for (let x = 0; x < W; x++) { const h = 40 + 44 * noise(x * .011, 2, 5) + 20 * noise(x * .031, 7, 5) + 6 * noise(x * .11, 3, 5), t = Math.round(G - 58 - h); for (let y = t; y < G; y++) p(x, y, y - t < 2 ? e.hill[2] : fbm(x * .05 + y * .06, y * .14 - x * .02, 8, 4) > .55 ? e.hill[1] : e.hill[0], 0); }
  { const r = rng(12); for (let k = 0; k < 90; k++) { const x = r(W) | 0, y = G - 52 - r(0, 46) | 0, w = r(7, 15) | 0, h = r(5, 11) | 0; if (!L.get(x, y - h - 3) || !L.get(x + w, y - h - 3)) continue; box(x, y - h, w, h, e.hill[2 + (k & 1)]); box(x, y - h, w, 1, e.hill[3]); for (let i = 2; i < w - 2; i += 4) box(x + i, y - h + 3, 1, 2, e.hill[0]); } }
  const tank = (x, y, c) => { box(x, y - 9, 10, 8, c); box(x + 1, y - 10, 8, 1, c); box(x, y - 6, 10, 1, '#b9b6ab'); box(x + 8, y - 9, 2, 8, '#c4c2b8'); box(x + 1, y - 1, 1, 1, '#5b5a55'); box(x + 8, y - 1, 1, 1, '#5b5a55'); box(x + 3, y - 11, 3, 1, '#b9b6ab'); };
  const dish = (x, y) => { for (const [i, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [0, -1], [1, -1], [2, -1], [3, -1], [4, -1], [1, -2], [2, -2], [3, -2], [4, -2], [2, -3], [3, -3], [4, -3], [5, -3], [4, -4], [5, -4]]) p(x + i, y - 2 + j, i > 3 ? '#ffffff' : '#dcdad0'); box(x + 2, y - 2, 1, 2, '#7a786f'); p(x + 1, y - 6, '#7a786f'); };
  const ac = (x, y) => { box(x, y, 7, 5, '#eceae0'); box(x, y + 4, 7, 1, '#a9a79c'); box(x + 1, y + 1, 4, 2, '#a9a79c'); };
  // Wooden bay with a lattice, as on the old houses of the Hejaz
  const rawshan = (x, y, c) => { box(x - 3, y - 4, 17, 2, c[2]); box(x - 2, y - 2, 15, 20, c[1]); for (let j = 0; j < 7; j++) for (let i = 0; i < 15; i++) if ((i + j) % 2) p(x - 2 + i, y + 11 + j, c[0]); box(x - 2, y + 9, 15, 1, c[2]); box(x - 1, y + 18, 13, 1, c[0]); box(x, y + 19, 11, 1, c[0]); pane(x, y, 4, 8, c[0]); pane(x + 7, y, 4, 8, c[0]); };
  const house = (x, w, floors, wall, o = {}) => {
    const fh = 23, y0 = G - 27 - floors * fh, lightWall = wall[1], shade = wall[0], trim = wall[2];
    for (let y = y0; y < G; y++) for (let i = 0; i < w; i++) p(x + i, y, i < 3 ? shade : (y - y0) % fh === fh - 1 && y < G - 24 ? shade : hash(x + i >> 1, y >> 1, 6) < .05 ? trim : lightWall, 0);
    box(x - 1, y0 - 5, w + 2, 5, lightWall); box(x - 1, y0 - 6, w + 2, 1, trim); box(x - 1, y0, w + 2, 1, shade); for (let i = 3; i < w - 3; i += 6) box(x + i, y0 - 4, 3, 2, shade);
    const cols = o.cols, gap = (w - 6) / cols;
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const cx = Math.round(x + 3 + gap * (c + .5)), y = y0 + 5 + f * fh;
      if (o.raw && o.raw.includes(c)) { rawshan(cx - 5, y + 1, o.wood); continue; }
      if (o.balcony === c) { pane(cx - 4, y, 8, 14, trim); box(cx - 8, y + 11, 17, 1, '#6b665c'); for (let k = -8; k < 9; k += 2) box(cx + k, y + 11, 1, 6, '#6b665c'); box(cx - 9, y + 17, 19, 2, shade); continue; }
      pane(cx - 4, y, 7, 11, trim); if (o.arch) { p(cx - 4, y, trim); p(cx + 2, y, trim); }
      if (hash(x + c, f, 11) < .34) ac(cx - 4, y + 13);
    }
    // Shops and a door at street level
    for (let k = 0, i = 5; i + 20 < w; i += 25, k++) { const s = hash(x, k, 13); if (s < .62) { const c = e.awning[(hash(x, k, 17) * e.awning.length) | 0]; box(x + i, G - 18, 20, 18, '#8d897d'); for (let j = 0; j < 9; j++) box(x + i, G - 17 + j * 2, 20, 1, '#a5a195'); for (let a = -1; a < 21; a++) for (let j = 0; j < 4; j++) p(x + i + a, G - 22 + j, (a + 1 >> 2) % 2 ? c : '#f3ede0'); } else { box(x + i + 3, G - 19, 13, 19, '#6e4b34'); box(x + i + 4, G - 18, 5, 17, '#8a6144'); box(x + i + 10, G - 18, 5, 17, '#8a6144'); box(x + i + 4, G - 22, 11, 3, '#e3d6bb'); } }
    let t = x + 5; for (const it of o.roof || []) { if (it === 't') { tank(t, y0 - 6, '#f2f0e8'); t += 14; } if (it === 'b') { tank(t, y0 - 6, '#7fb3c4'); t += 14; } if (it === 'd') { dish(t, y0 - 6); t += 10; } if (it === 's') { box(t, y0 - 20, 20, 14, shade); box(t + 2, y0 - 20, 18, 14, lightWall); box(t - 1, y0 - 21, 22, 1, trim); box(t + 8, y0 - 16, 6, 10, '#6e4b34'); t += 26; } if (it === '-') t += 10; }
  };
  const W1 = ['#cbb38c', '#e2cda8', '#f3e6cb'], W2 = ['#c49a7c', '#dcb594', '#f0d6bd'], W3 = ['#bdb6a4', '#d9d3c2', '#efebdf'], W4 = ['#c9a86c', '#dfc48c', '#f2e0b4'], WOOD = ['#5b3a26', '#855839', '#a9774e'], TEAL = ['#25636a', '#3a868b', '#5fa8a8'];
  house(-14, 78, 4, W3, { cols: 4, roof: ['-', 't', 'd', 't'] });
  house(66, 92, 5, W1, { cols: 5, balcony: 2, roof: ['t', 's', 'b', 'd'] });
  house(160, 70, 3, W4, { cols: 3, raw: [0, 2], wood: WOOD, arch: 1, roof: ['d', '-', 't'] });
  house(232, 84, 6, W3, { cols: 4, balcony: 3, roof: ['t', 't', 's', 'd'] });
  house(318, 88, 4, W2, { cols: 5, roof: ['d', 't', '-', 'b'] });
  house(408, 66, 3, W1, { cols: 3, raw: [1], wood: TEAL, arch: 1, roof: ['s', 'd', 't'] });
  house(476, 90, 5, W4, { cols: 5, balcony: 1, roof: ['t', 'd', 's'] });
  house(568, 86, 4, W3, { cols: 4, roof: ['b', '-', 't', 'd'] });
  pavement(q, night ? ['#f1e7d3', '#d8cdb6', '#bfb39b', '#6d6a64', '#7d7a73'] : ['#fbf5e8', '#e6dcc8', '#cfc4ae', '#b9bab5', '#c6c7c2'], night ? '#a99e88' : '#a8a79f');
  // Two date palms and a parked pickup
  const palm = (x, h, s) => { for (let j = 0; j < h; j++) { const o = Math.round(Math.sin(j * .05 + s) * 1.6); fbox(x + o - 1, G + 4 - j, 3, 1, j % 3 ? '#8a6d50' : '#5f4a37'); } const r = rng(s); for (let k = 0; k < 15; k++) { const a = -Math.PI * (k / 14) * 1.16 + .25, l = r(19, 26); for (let t = 0; t < l; t += .5) { const d = t / l, X = x + Math.cos(a) * t * 1.05, Y = G + 4 - h + Math.sin(a) * t * .7 + d * d * 15; for (let m = -1; m <= 1; m++) fp(X + m * d, Y + Math.abs(m) * d * 3, m ? (d > .5 ? '#5d7f45' : '#47653a') : '#83a257'); } } };
  palm(152, 62, 1.2); palm(470, 74, 2.6);
  const car = (x, c) => { box(x + 2, G + 1, 50, 9, c[1]); box(x + 6, G - 8, 20, 9, c[1]); box(x + 9, G - 6, 7, 6, '#38505c'); box(x + 18, G - 6, 6, 6, '#38505c'); box(x + 28, G - 1, 23, 2, c[0]); box(x + 2, G + 1, 50, 1, c[0]); box(x + 2, G + 8, 50, 2, c[2]); for (const w of [8, 40]) { box(x + w, G + 7, 8, 7, '#23211f'); box(x + w + 1, G + 6, 6, 9, '#23211f'); box(x + w + 2, G + 9, 4, 3, '#a7a398'); } box(x + 51, G + 3, 2, 2, '#f6e9b8'); box(x + 1, G + 3, 2, 3, '#c9483c'); };
  car(352, ['#ffffff', '#ece8de', '#b7b1a3']);
  if (night) { post(q, 230, 58, '#4c5358'); post(q, 566, 58, '#4c5358'); post(q, 64, 58, '#4c5358'); } else for (const x of [230, 566]) { fbox(x, G - 58, 2, 58, '#8c9296'); fbox(x - 9, G - 58, 11, 1, '#8c9296'); }
};

/* ---------- Halifax ---------- */
const houses = q => {
  const { L, p, box, fp, fbox, lamp, pane, night, e } = q;
  // Elms and maples behind the roofs
  { const r = rng(31); for (let k = 0; k < 26; k++) { const cx = k * 26 + r(-8, 8), cy = G - 92 - r(0, 36), rx = r(20, 34), ry = r(18, 28); for (let y = cy - ry | 0; y < G - 40; y++) for (let x = cx - rx | 0; x < cx + rx; x++) { const d = ((x - cx) / rx) ** 2 + (Math.min(0, y - cy) / ry) ** 2 + (hash(x >> 1, y >> 1, k) - .5) * .4; if (d < 1) p(x, y, e.leaf[clamp((cy - y) / ry * 1.6 + 1.2 + hash(x >> 1, y >> 1, 7) * 1.2 | 0, 0, 3)], 0); } } }
  const chimney = (x, y, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < 8; i++) p(x + i, y - j, j % 3 === 2 || (i + (j / 3 | 0) * 2) % 4 === 3 ? '#7c4236' : '#a45a48'); box(x - 1, y - h, 10, 2, '#c9bba8'); box(x + 1, y - h - 3, 2, 3, '#8a5140'); box(x + 5, y - h - 3, 2, 3, '#8a5140'); };
  const house = (x, w, c, o) => {
    const [dk, md, lt] = c, trim = o.trim || '#f4f1e6', base = 14, y1 = G - base, fh = 27, y0 = y1 - 2 * fh;
    for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) p(x + i, y, (y - y0) % 3 === 2 ? dk : i > w - 3 ? dk : i < 2 ? trim : md, 0); // clapboard
    box(x, y1, w, base, '#8e8a84'); for (let j = 0; j < base; j += 4) box(x, y1 + j, w, 1, '#6d6a66'); for (let j = 0; j < base; j++) for (let i = (j >> 2) % 2 * 5; i < w; i += 10) if (j % 4) p(x + i, y1 + j, '#6d6a66');
    box(x - 1, y0 - 3, w + 2, 3, trim); for (let i = 1; i < w; i += 5) box(x + i, y0, 2, 2, trim);
    const door = o.door, cols = o.cols, gap = (w - 6) / cols;
    if (o.roof === 'gable') { const rh = Math.round(w * .46); for (let j = 0; j < rh; j++) { const a = Math.round((w / 2 + 2) * (1 - j / rh)); for (let i = -a; i <= a; i++) p(x + w / 2 + i, y0 - 4 - j, Math.abs(i) > a - 3 ? trim : j % 3 === 2 ? dk : md, 0); for (const s of [-1, 1]) box(Math.round(x + w / 2 + s * a) - (s < 0 ? 2 : 0), y0 - 5 - j, 3, 2, '#4a4d55'); } pane(Math.round(x + w / 2) - 4, y0 - 21, 8, 12, trim, 'sash'); }
    else { const rh = 25; for (let j = 0; j < rh; j++) { const a = Math.round(j * .28); for (let i = a; i < w - a; i++) p(x + i, y0 - 4 - j, (j % 4 === 3) || ((i + (j >> 2) * 3) % 7 === 0) ? e.slate[0] : e.slate[1], 0); } box(x + 6, y0 - 5 - rh, w - 12, 2, trim); for (let d = 0; d < o.dormers; d++) { const cx = Math.round(x + w * (d + 1) / (o.dormers + 1)); box(cx - 7, y0 - 22, 14, 19, trim); for (let k = 0; k < 6; k++) box(cx - 8 + k, y0 - 23 - k, 16 - k * 2, 1, k ? dk : '#4a4d55'); pane(cx - 4, y0 - 19, 8, 13, trim, 'sash'); } }
    for (let f = 0; f < 2; f++) for (let k = 0; k < cols; k++) {
      const cx = Math.round(x + 3 + gap * (k + .5)), y = y0 + 6 + f * fh;
      if (f && k === door) { box(cx - 7, y - 5, 14, 26, trim); box(cx - 5, y, 10, 21, o.paint); box(cx - 3, y + 2, 6, 7, night ? '#f2c878' : '#cfe0df'); p(cx + 3, y + 11, '#e7c25a'); box(cx - 5, y - 3, 10, 2, night ? '#ffdf9a' : '#cfe0df'); if (night) { lamp(cx - 4, y - 3, 8, 6, '#ffb35a'); } for (let s = 0; s < 4; s++) box(cx - 7 - s, y1 + 1 + s * 4 - 1, 14 + s * 2, 4, s % 2 ? '#a7a29a' : '#bdb8ae'); continue; }
      if (o.bay === k) { box(cx - 11, y - 4, 22, 23, trim); box(cx - 11, y + 13, 22, 6, md); box(cx - 12, y - 5, 24, 2, '#4a4d55'); box(cx - 12, y + 19, 24, 1, dk); pane(cx - 9, y, 4, 11, trim); pane(cx - 3, y, 6, 11, trim, 'sash'); pane(cx + 5, y, 4, 11, trim); continue; }
      box(cx - 6, y - 3, 12, 1, trim); pane(cx - 4, y - 1, 8, 14, trim, 'sash');
    }
    for (const c of o.stack || []) chimney(x + c, y0 - (o.roof === 'gable' ? 12 : 28), 15);
  };
  const C = { red: ['#8f3b34', '#b04e42', '#c9695a'], blue: ['#33617f', '#457b9b', '#6a9dba'], yel: ['#c8962f', '#e2b04a', '#f1cb76'], green: ['#4c7258', '#648d6e', '#86a98c'], plum: ['#6a4766', '#875d82', '#a57ea0'], teal: ['#2d7272', '#419090', '#67adab'], cream: ['#c4b898', '#ddd3b7', '#efe8d3'], rust: ['#a4552c', '#c56d3c', '#db8f61'] };
  house(-16, 70, C.green, { cols: 3, dormers: 2, door: 0, paint: '#7c2f2a', stack: [56] });
  house(55, 62, C.red, { cols: 3, dormers: 1, door: 2, bay: 0, paint: '#22344a', stack: [6] });
  house(118, 58, C.yel, { cols: 3, roof: 'gable', door: 0, paint: '#2d5a50' });
  house(177, 72, C.blue, { cols: 3, dormers: 2, door: 1, paint: '#e2b04a', stack: [60] });
  house(250, 60, C.cream, { cols: 3, dormers: 1, door: 0, bay: 2, paint: '#8f3b34' });
  house(311, 58, C.plum, { cols: 3, roof: 'gable', door: 2, paint: '#ddd3b7' });
  house(370, 72, C.teal, { cols: 3, dormers: 2, door: 0, bay: 2, paint: '#b04e42', stack: [8] });
  house(443, 60, C.rust, { cols: 3, dormers: 1, door: 1, paint: '#33617f', stack: [48] });
  house(504, 58, C.green, { cols: 3, roof: 'gable', door: 0, paint: '#e2b04a' });
  house(563, 84, C.red, { cols: 4, dormers: 2, door: 1, bay: 3, paint: '#22344a', stack: [4] });
  pavement(q, night ? ['#e9e6dc', '#c9c5ba', '#aaa69b', '#5f6266', '#6e7175'] : ['#f6f3e9', '#dad7cc', '#bfbbb0', '#a9ada9', '#b7bbb6'], '#96928a');
  // A bicycle against a stoop, street trees
  const bike = (x, y) => { for (const w of [0, 21]) for (let a = 0; a < 44; a++) p(x + w + Math.cos(a / 7) * 6, y + Math.sin(a / 7) * 6, '#2b2b30'); for (const [a, b, c, d] of [[0, 0, 8, -10], [8, -10, 18, -9], [18, -9, 21, 0], [0, 0, 11, 1], [11, 1, 8, -12], [11, 1, 18, -9]]) L.line(x + a, y + b, x + c, y + d, '#c9483c'); box(x + 5, y - 13, 6, 1, '#2b2b30'); box(x + 16, y - 12, 5, 1, '#2b2b30'); };
  bike(334, G + 3);
  const tree = (x, h, s) => { for (let j = 0; j < h; j++) fbox(x - (j < 6 ? 2 : 1), G + 5 - j, j < 6 ? 5 : 3, 1, j % 4 ? '#6b5544' : '#514033'); const r = rng(s); for (let k = 0; k < 34; k++) { const a = r(6.28), d = r() ** .6, cx = x + Math.cos(a) * d * 24, cy = G - h - 8 + Math.sin(a) * d * 19; for (let i = 0; i < 40; i++) { const u = r(-7, 7), v = r(-5, 5); fp(cx + u, cy + v, e.tree[clamp(2 - (v + (cy - G + h + 8) * .3) / 5 + r(-.8, .8) | 0, 0, 3)]); } } };
  tree(247, 46, 5); tree(440, 52, 9); tree(116, 40, 14);
  if (night) { post(q, 330, 62, '#3b4350'); post(q, 566, 62, '#3b4350'); post(q, 52, 62, '#3b4350'); } else for (const x of [330, 566, 52]) { fbox(x, G - 62, 2, 62, '#4f5a60'); fbox(x - 9, G - 62, 11, 1, '#4f5a60'); }
};

const LEAF = ['#3c5c3c', '#4f7449', '#6b8f58', '#8dac6d'], TREE = ['#3f6a35', '#5b8a43', '#82ab55', '#b0cc78'];
make('saudi-night', true, 'blocks', { seed: 4, sill: '#8d8068', tint: [.20, .33, .42], hill: ['#3b4a4a', '#46585a', '#5b6f70', '#7c9090'], awning: ['#a5463a', '#2f7a72', '#c08a33', '#3f6a94'] });
make('saudi-day', false, 'blocks', { seed: 4, sill: '#a4977c', hill: ['#c9dadb', '#d2e1e1', '#dde9e9', '#c1d4d6'], awning: ['#c4574a', '#3a918a', '#dba145', '#4f82b0'] });
make('halifax-night', true, 'houses', { seed: 9, sill: '#8f8c86', tint: [.23, .31, .50], leaf: LEAF, tree: TREE, slate: ['#4a505c', '#5d6472'] });
make('halifax-day', false, 'houses', { seed: 9, sill: '#b9b4a6', leaf: ['#a9c79a', '#b7d2a6', '#c5dcb4', '#d3e6c3'], tree: TREE, slate: ['#5d6470', '#737b88'] });
