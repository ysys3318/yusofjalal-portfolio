// The desk where things get made and fixed. Two layers: the desk, and the parts the page moves (print head, print, LEDs). The space on the left is for the Mac, which the page puts there in 3D.
// Only things Yusof works with: his printer, an iron, a controller with a joystick out, a micro:bit and an Arduino, books.
W = 640; H = 300; N = W * H;
const BACK = 224, EDGE = 270; // the desk's far and near edges
const near = (list, c, d) => list.some(p => { const a = lab(...hex(p)), b = lab(...hex(c)); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < d; });
const under = (cols, lights, d) => { const out = []; for (const l of lights) for (const c of cols) { const v = hex(c).map((q, i) => clamp(q * l[i], 0, 255)); if (!near(out, v, d)) out.push(v); } return out; };

const make = (id, night, e) => {
  const L = new Layer(W, H), M = new Layer(W, H), used = new Set(); L.seam = M.seam = .5; L.own = new Set(); M.own = new Set();
  let T = L; // the layer being drawn on
  let ox = 0; // where the group being drawn starts
  const p = (x, y, c, crisp = 1) => { x = Math.floor(x + ox); y = Math.floor(y); used.add(c); T.put(x, y, c, null, crisp); T.own.delete(y * W + x); };
  const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y + j, c); };
  const glow = (x, y, w, h, c) => { box(x, y, w, h, c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) T.own.add((y + j) * W + x + i + ox); }; // gives light, so it isn't dimmed
  const line = (x0, y0, x1, y1, c, w = 1) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) box(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, c); };
  const disc = (x, y, r, c, sq = 1) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * .6) p(x + i, y + Math.round(j * sq), typeof c === 'function' ? c(i, j) : c); };
  const shade = (x, y, w, h, k = .4) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) L.tint(x + i + ox, y + j, e.wood[0], k); };

  /* The desk */
  for (let y = BACK; y < EDGE; y++) for (let x = 0; x < W; x++) {
    const t = (y - BACK) / (EDGE - BACK), z = 1 / (.62 + t * .38), X = (x - 320) * z, plank = Math.floor(z * 9.2), g = fbm(X * .018 + plank * 9, z * 74, 4, 4) + (hash(plank, 3, 5) - .5) * .16;
    p(x, y, g < .36 ? e.wood[1] : g < .54 ? e.wood[2] : g < .66 ? e.wood[3] : e.wood[4], 0);
  }
  box(0, BACK, W, 1, e.wood[1]); box(0, EDGE, W, 1, e.wood[5]); box(0, EDGE + 1, W, 4, e.wood[3]); box(0, EDGE + 5, W, 2, e.wood[1]);
  for (let y = EDGE + 7; y < H; y++) for (let x = 0; x < W; x++) if ((y - EDGE - 7) / 21 < bayer(x, y)) p(x, y, y < EDGE + 10 ? e.wood[0] : fbm(x * .02, y * .5, 6, 3) > .5 ? e.wood[2] : e.wood[1], 0);

  /* A 3D printer: open frame, one big button, a spool on top */
  { const x = 464, K = ['#1f2226', '#2c3035', '#3d4249', '#59606a', '#7f8792'], F = ['#a8431f', '#d4622f', '#ee8a4f'];
    shade(x - 6, BACK + 14, 146, 5, .45);
    // Spool, holder and tube
    disc(x + 66, 27, 22, (i, j) => { const d = Math.hypot(i, j); return d > 20.5 ? K[4] : d > 19 ? K[2] : d > 9 ? ((d * 1.05 | 0) % 2 ? F[1] : i + j < -8 ? F[2] : F[0]) : d > 7.5 ? K[3] : d > 3 ? (Math.abs(i) < 1 || Math.abs(j) < 1 ? K[3] : K[1]) : K[4]; });
    box(x + 63, 27, 7, 25, K[2]); box(x + 63, 27, 2, 25, K[3]);
    T = M; for (let a = 0; a <= 1; a += .01) { const u = 1 - a; p(u * u * (x + 87) + 2 * u * a * (x + 122) + a * a * (x + 74), u * u * 24 + 2 * u * a * 62 + a * a * 98, '#e8ecef'); } T = L;
    // Frame
    for (const u of [x + 4, x + 118]) { box(u, 56, 9, 150, K[1]); box(u, 56, 2, 150, K[3]); box(u + 4, 56, 1, 150, K[0]); box(u + 7, 56, 2, 150, K[0]); }
    box(x, 50, 131, 8, K[2]); box(x, 50, 131, 2, K[4]); box(x, 57, 131, 1, K[0]);
    for (const u of [x + 15, x + 114]) for (let y = 58; y < 204; y++) p(u, y, y % 3 ? '#8d949c' : '#c9ced3'); // lead screws
    // Gantry and head, where they stop when a print is done
    T = M; box(x + 2, 120, 127, 8, K[1]); box(x + 2, 120, 127, 1, K[3]); box(x + 2, 124, 127, 1, K[0]); box(x, 116, 14, 17, K[2]); box(x + 117, 116, 14, 17, K[2]); box(x, 116, 14, 1, K[4]); box(x + 117, 116, 14, 1, K[4]);
    box(x + 62, 98, 26, 42, K[1]); box(x + 62, 98, 26, 2, K[3]); box(x + 62, 98, 2, 42, K[2]); box(x + 86, 98, 2, 42, K[0]); disc(x + 75, 116, 8, (i, j) => Math.hypot(i, j) > 7 ? K[3] : Math.hypot(i, j) < 2 ? K[4] : (Math.atan2(j, i) * 2.6 + 9 | 0) % 2 ? K[0] : K[2]); box(x + 65, 130, 20, 3, '#27a79f'); box(x + 70, 140, 10, 4, K[2]); box(x + 73, 144, 4, 3, '#c98f3f'); p(x + 74, 147, '#e7c27a'); p(x + 75, 147, '#e7c27a'); T = L;
    // Bed, and a finished print on it: a little boat
    for (let j = 0; j < 13; j++) { const a = Math.round(j * .7); for (let i = -44 - a; i < 44 + a; i++) p(x + 75 - 9 + i, 178 + j, j > 10 ? K[1] : (i + j * 3) % 9 === 0 ? '#6e675d' : '#565048'); }
    { T = M; const X = x + 44, B = (a, b, w, h, k) => box(X + a, 180 - b, w, h, F[k]); // b counts up from the bed
      for (let j = 0; j < 11; j++) { const a = 2 + (10 - j >> 1), w = 41 - (10 - j >> 1) - Math.round((10 - j) * .8); B(a, j, w, 1, j > 8 ? 2 : j < 3 ? 0 : 1); } B(33, 11, 11, 1, 1); B(36, 12, 9, 1, 2); B(39, 13, 6, 1, 2);
      B(8, 21, 19, 11, 1); B(24, 21, 3, 11, 0); B(5, 24, 25, 3, 2); B(5, 22, 25, 1, 0); B(11, 28, 6, 4, 1); B(11, 28, 6, 1, 2); box(X + 11, 162, 4, 6, F[0]); box(X + 18, 162, 4, 6, F[0]); T = L; }
    // Base and its one button
    box(x + 6, 191, 120, 6, K[0]); box(x - 2, 197, 136, 34, K[2]); box(x - 2, 197, 136, 2, K[4]); box(x - 2, 226, 136, 5, K[1]); box(x + 2, 231, 12, 3, K[0]); box(x + 118, 231, 12, 3, K[0]);
    disc(x + 115, 213, 8, (i, j) => Math.hypot(i, j) > 6.8 ? K[4] : '#dfe4e8'); for (let j = -3; j <= 3; j++) box(x + 113, 213 + j, 5 - Math.abs(j) | 0, 1, K[1]);
    if (night) for (let a = 0; a < 50; a++) glow(Math.round(x + 115 + Math.cos(a / 8) * 9), Math.round(213 + Math.sin(a / 8) * 9), 1, 1, '#7fe0d6');
    for (let i = 0; i < 9; i++) box(x + 10 + i * 4, 206, 2, 14, K[1]); }

  /* A shelf: languages, a globe, goggles on a hook */
  ox = 32;
  { const y = 104, S = (x, w, h, c, d) => { box(x, y - h, w, h, c); box(x, y - h, 1, h, '#ffffff' === c ? '#e3ddd0' : d); box(x + w - 1, y - h, 1, h, d); };
    box(196, y, 184, 5, e.wood[3]); box(196, y, 184, 1, e.wood[5]); box(196, y + 4, 184, 1, e.wood[1]); for (const x of [214, 356]) { box(x, y + 5, 3, 12, '#4a4f55'); line(x + 2, y + 16, x + 10, y + 6, '#4a4f55'); }
    S(204, 13, 41, '#f4f0e6', '#cfc7b6'); box(205, y - 37, 11, 11, '#c8372f'); // 日本
    const ink = (x, y0, rows, c) => rows.forEach((r, j) => [...r].forEach((q, i) => q === '#' && p(x + i, y0 + j, c)));
    ink(207, y - 36, ['#######', '#.....#', '#.....#', '#######', '#.....#', '#.....#', '#######', '#.....#'], '#f4f0e6'); ink(207, y - 22, ['...#...', '#######', '..###..', '.#.#.#.', '#..#..#', '..###..', '...#...', '...#...'], '#2b2a2e');
    S(218, 9, 36, '#33507f', '#22375a'); box(219, y - 30, 7, 2, '#e7c25a'); box(219, y - 9, 7, 1, '#e7c25a');
    S(228, 12, 39, '#f4f0e6', '#cfc7b6'); box(229, y - 38, 3, 37, '#2f4f9a'); box(236, y - 38, 3, 37, '#c8372f'); // French
    S(241, 10, 34, '#2d7272', '#1d4d4d'); box(242, y - 27, 8, 6, '#dfeeea');
    S(252, 14, 37, '#2b2f36', '#17191d'); ink(254, y - 27, ['.##.......', '#..#.#..#.', '#...######', '#..#.#..#.', '.##.......'], '#8fd0ea'); // C++
    S(267, 8, 33, '#c9a13b', '#93742a'); S(276, 11, 38, '#7a4b6e', '#56334d'); box(277, y - 32, 9, 1, '#e6c6dd'); box(277, y - 8, 9, 1, '#e6c6dd');
    for (let j = 0; j < 34; j++) box(288 + Math.round(j * .34), y - j - 1, 8, 1, j % 33 ? '#b4543a' : '#e0b59f'); // one leaning
    // Globe
    disc(345, y - 19, 13, (i, j) => { const n = noise(i * .16 + 4, j * .2 + 2, 6), b = i + j > 9; return n > .55 ? (b ? '#4d7a45' : '#79a95a') : b ? '#2a6488' : i + j < -9 ? '#8cc9de' : '#4793b4'; }); for (let a = -1.5; a < 1.9; a += .04) p(345 + Math.cos(a) * 16, y - 19 + Math.sin(a) * 16, '#b98a3c'); box(342, y - 4, 7, 2, '#b98a3c'); box(338, y - 2, 15, 2, '#8a6428');
    // Swimming goggles
    box(372, y + 5, 1, 4, '#8d949c'); line(372, y + 9, 366, y + 26, '#2b2f36'); line(373, y + 9, 383, y + 26, '#2b2f36'); for (const [x, k] of [[361, 0], [377, 1]]) { box(x, y + 26, 12, 8, '#1d3f63'); box(x + 1, y + 27, 10, 6, '#3f8fc4'); box(x + 2, y + 27, 4, 2, '#a7dcf0'); } box(373, y + 28, 4, 2, '#1d3f63'); }

  /* Bench: the iron in its stand, a controller open for repair */
  { shade(186, 238, 44, 4, .45); box(188, 226, 40, 12, '#33383e'); box(188, 226, 40, 2, '#59606a'); box(192, 222, 15, 5, '#d8b13f'); box(192, 222, 15, 1, '#f0d27a'); // sponge
    for (let k = 0; k < 9; k++) { box(211 + k, 223 - k * 3, 10, 1, '#c3c9ce'); box(211 + k, 224 - k * 3, 10, 1, '#7a828a'); } // coil
    line(222, 206, 226, 194, '#aeb5bb', 3); line(226, 194, 236, 166, '#1e6f9f', 6); line(226, 194, 236, 166, '#4aa3d0', 2); box(224, 191, 9, 4, '#23272b'); for (let a = 0; a <= 1; a += .008) { const u = 1 - a; box(u ** 3 * 240 + 3 * u * u * a * 262 + 3 * u * a * a * 178 + a ** 3 * 186, u ** 3 * 166 + 3 * u * u * a * 120 + 3 * u * a * a * 190 + a ** 3 * 226, 2, 2, '#23272b'); } }
  { const x = 243, y = 230; shade(x - 2, y + 22, 72, 4, .5);
    L.sprite(x + ox, y, [
      '..........wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww..........',
      '......wwwwwwwwwwwwggttttttttttttttttttttttttggwwwwwwwwwwww......',
      '....wwwwwwwwwwwwwwggttttttttttttttttttttttttggwwwwwwwwwwwwww....',
      '...wwwwwwkkwwwwwwwggtttttttttttttttttttttttggwwwwwwwkkwwwwwww...',
      '..wwwwwkkkkkkwwwwwwggttttttttttttttttttttttggwwwwwkkwwkkwwwwww..',
      '..wwwwwwwkkwwwwwwwwgggttttttttttttttttttttgggwwwwwwwkkwwwwwwww..',
      '.wwwwwwwwwwwwwwwkkkkkkkgggggggggggggggggpppppppwwwwwwwwwwwwwwww.',
      '.wwwwwwwwwwwwwwkkkddddkkkkkkkkkkkkkkkkkppggyyggppwwwwwwwwwwwwww.',
      'wwwwwwwwwwwwwwwkkddddddkkkkkkkkkkkkkkkkpggyppyggpwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwwkkkddddkkkkkkkkkkkkkkkkkppggyyggppwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwwwkkkkkkkssssssssssssssssspppppppwwwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwwwwssssss..................ssssswwwwwwwwwwwwwwwwww',
      'wwwwwwwwwwwwwwsss............................ssswwwwwwwwwwwwwwww',
      'swwwwwwwwwwwss...................................sswwwwwwwwwwwws',
      '.sswwwwwwwss.......................................sswwwwwwwwss.',
      '...sssssss...........................................sssssssss..'], { w: '#eef0f2', s: '#a9b0b8', g: '#c3c9d0', t: '#d9dee3', k: '#24272c', d: '#4a5057', p: '#1f6a45', y: '#e7c25a' });
    for (const c of ['#eef0f2', '#a9b0b8', '#c3c9d0', '#d9dee3', '#24272c', '#4a5057', '#1f6a45', '#e7c25a']) used.add(c);
    // The old joystick beside it, and the replacement
    for (const [a, c] of [[x + 72, '#4a5057'], [x + 84, '#3a7bd0']]) { shade(a - 1, y + 19, 12, 2, .5); box(a, y + 13, 10, 6, '#c3c9d0'); box(a, y + 18, 10, 1, '#7a828a'); box(a + 3, y + 9, 4, 4, c); box(a + 1, y + 7, 8, 3, '#24272c'); box(a + 2, y + 6, 6, 1, '#4a5057'); }
    // Screwdriver
    line(x + 8, y + 31, x + 38, y + 28, '#c3c9ce', 1); line(x - 14, y + 34, x + 8, y + 31, '#c8372f', 3); line(x - 14, y + 34, x + 8, y + 31, '#e8776a', 1); }

  /* micro:bit, standing, with its heart. Arduino Uno, a breadboard, an LED and a buzzer */
  { const x = 336, y = 196; shade(x - 2, y + 30, 36, 3, .45); box(x, y, 32, 27, '#22252b'); box(x, y, 32, 1, '#59606a'); box(x + 12, y - 2, 8, 3, '#c3c9ce'); box(x, y + 24, 32, 3, '#d8a83f'); for (let i = 2; i < 32; i += 3) box(x + i, y + 24, 1, 3, '#22252b'); for (const u of [2, 13, 25]) disc(x + u + 2, y + 25, 1, '#f0d27a'); box(x + 2, y + 10, 5, 5, '#c3c9ce'); box(x + 25, y + 10, 5, 5, '#c3c9ce'); box(x + 3, y + 11, 3, 3, '#24272c'); box(x + 26, y + 11, 3, 3, '#24272c'); ['.#.#.', '#####', '#####', '.###.', '..#..'].forEach((r, j) => [...r].forEach((q, i) => { box(x + 9 + i * 3, y + 5 + j * 3, 2, 2, '#33272a'); if (q === '#') { T = M; glow(x + 9 + i * 3, y + 5 + j * 3, 2, 2, '#ff5a46'); T = L; } })); box(x + 6, y + 27, 20, 3, '#59606a'); }
  { const x = 342, y = 240; shade(x - 2, y + 18, 78, 3, .5); for (let j = 0; j < 16; j++) box(x - (j >> 2), y + j, 40 + (j >> 1), 1, j === 0 ? '#3aa0a6' : j > 13 ? '#0f4f57' : '#1c7a82'); box(x - 3, y + 2, 8, 6, '#c3c9ce'); box(x - 3, y + 7, 8, 1, '#7a828a'); box(x - 4, y + 11, 7, 4, '#24272c'); box(x + 11, y + 1, 28, 2, '#24272c'); box(x + 15, y + 12, 25, 2, '#24272c'); box(x + 16, y + 7, 19, 3, '#33383e'); box(x + 16, y + 7, 19, 1, '#59606a'); glow(x + 12, y + 6, 2, 1, '#a5f08a');
    const b = 390; for (let j = 0; j < 13; j++) box(b - (j >> 2), y + 3 + j, 34 + (j >> 1), 1, j > 11 ? '#b7b1a3' : j === 6 ? '#cfc9bb' : '#f0ece1'); for (let i = 0; i < 32; i += 3) for (const j of [5, 7, 11, 13]) p(b + i, y + j, '#a49c8e'); disc(b + 25, y + 5, 3, '#24272c'); p(b + 25, y + 4, '#7a828a'); box(b + 8, y - 2, 3, 6, '#c3c9ce'); box(b + 7, y - 6, 5, 5, '#2f6b3a'); box(b + 8, y - 7, 3, 1, '#4d8f58'); T = M; glow(b + 7, y - 6, 5, 5, night ? '#8dff9a' : '#4fd06a'); glow(b + 8, y - 7, 3, 1, night ? '#d8ffd8' : '#8dea9f'); T = L;
    for (const [x0, y0, x1, y1, h, c] of [[x + 20, y + 1, b + 8, y + 5, 13, '#c8372f'], [x + 28, y + 1, b + 16, y + 7, 17, '#e7c25a'], [x + 34, y + 12, b + 4, y + 13, 7, '#24272c']]) for (let t = 0; t <= 1; t += .01) p(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - h * 4 * t * (1 - t), c); }

  /* Beside the Mac: worksheets waiting to be merged, and a mug of pens */
  ox = 0;
  { const x = 8; shade(x - 3, 246, 44, 3, .4); for (let k = 0; k < 9; k++) { const o = (hash(k, 2, 6) * 5 | 0) - 2; box(x + o, 243 - k * 2, 38, 2, k % 2 ? '#d9d5c8' : '#f6f3ea'); } box(x + 3, 224, 30, 1, '#ffffff'); box(x + 23, 226, 12, 9, '#ffe07a'); box(x + 23, 234, 12, 1, '#d9b13f'); box(x + 8, 203, 15, 21, e.mug[1]); box(x + 8, 203, 2, 21, e.mug[2]); box(x + 21, 203, 2, 21, e.mug[0]); box(x + 23, 208, 4, 2, e.mug[1]); box(x + 26, 209, 2, 8, e.mug[0]); box(x + 23, 216, 4, 2, e.mug[0]); for (const [a, b, c] of [[10, 189, '#33507f'], [14, 184, '#c8372f'], [18, 191, '#e7c25a']]) { line(x + a, 203, x + a + (a - 14) * .4, b, c, 2); } }

  /* The lamp */
  ox = 32;
  { const K = e.lamp; shade(388, 236, 32, 3, .45); box(390, 228, 28, 6, K[1]); box(390, 228, 28, 1, K[2]); box(393, 225, 22, 3, K[0]); line(403, 226, 417, 166, '#8d949c', 2); line(405, 226, 419, 166, '#59606a', 1); disc(418, 164, 3, K[1]); line(418, 163, 330, 134, '#8d949c', 2); line(418, 166, 330, 137, '#59606a', 1); disc(329, 135, 3, K[1]);
    for (let j = 0; j < 17; j++) { const a = 6 + j * .95; for (let i = -a; i <= a; i++) p(316 + i - j * .25, 128 + j, i < -a * .45 ? K[2] : i > a * .5 ? K[0] : K[1]); } if (night) glow(292, 145, 40, 2, '#fff0c4'); else box(292, 145, 40, 2, '#d8cfae'); }

  if (night) {
    const lx = 344, ly = 146;
    for (const Q of [L, M]) { const was = new Uint8Array(Q.a); for (let i = 0; i < N; i++) {
      const x = i % W, y = i / W | 0, dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy * (y >= BACK ? 2.0 : 1)), cone = dy > 0 ? smooth(1.75, .75, Math.abs(dx) / (dy + 14)) : 0;
      if (!was[i]) { const k = cone * smooth(92, 6, dy) * .34 + smooth(34, 0, Math.hypot(dx, dy)) * .3; if (Q === L && dy > 0 && k > bayer(x, y)) L.put(x, y, e.air); continue; }
      if (Q.own.has(i)) continue;
      const f = (cone * 1.25 * smooth(300, 30, d) + .30 * smooth(330, 40, d)) * (y < ly - 4 ? .5 : 1);
      Q.r[i] = clamp(Q.r[i] * (e.tint[0] + f * 1.05), 0, 255); Q.g[i] = clamp(Q.g[i] * (e.tint[1] + f * .78), 0, 255); Q.b[i] = clamp(Q.b[i] * (e.tint[2] + f * .46), 0, 255);
    } }
  }
  const levels = night ? [0, .22, .55, 1.05].map(f => [e.tint[0] + f * 1.05, e.tint[1] + f * .78, e.tint[2] + f * .46]) : [[1, 1, 1]];
  const n = resolve([L, M], under([...used, ...(night ? [e.air] : [])], levels, night ? .036 : .018).concat(['#ff5a46', '#a5f08a', '#8dff9a', '#d8ffd8', '#fff0c4', '#7fe0d6'], night ? [e.air] : []), { seam: .6 });
  save(`${arguments[0]}/desk-${id}`, [L, M]); print(`desk-${id}: ${n} colours.`);
};
const WALNUT = ['#4a2f20', '#6b452e', '#8a5c3d', '#a5734e', '#bd8c63', '#dcb48a'], MAPLE = ['#7a5836', '#a47c50', '#c49a68', '#d8b27f', '#e7c897', '#f8e3bd'];
make('saudi-night', true, { wood: WALNUT, mug: ['#1f5c62', '#2f7f86', '#58aab0'], lamp: ['#7d2f28', '#b0463a', '#d9745f'], tint: [.36, .48, .56], air: '#1b3a44' });
make('saudi-day', false, { wood: WALNUT, mug: ['#1f5c62', '#2f7f86', '#58aab0'], lamp: ['#a33c32', '#c8564a', '#e58a78'] });
make('halifax-night', true, { wood: MAPLE, mug: ['#7d2630', '#a83a46', '#cf6a74'], lamp: ['#2c5a86', '#3f7cb0', '#77abd4'], tint: [.34, .42, .62], air: '#1d2a4a' });
make('halifax-day', false, { wood: MAPLE, mug: ['#7d2630', '#a83a46', '#cf6a74'], lamp: ['#2f6d56', '#43906f', '#7cbb9c'] });
