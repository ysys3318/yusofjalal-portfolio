// What the devices stand on. A level surface in true perspective, its lip, then a front that dissolves into the page.
W = 640; H = 112;
const LIP = 64, FACE = 69;
const C = camera({ f: 640, cx: 320, hy: -74, y: 1 }); // the horizon is well above the top edge: we look down at it
const paint = (id, palette, surface, lip, front) => {
  const L = new Layer(W, H); L.seam = .5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y < LIP) { const z = C.Z(y, 0), X = C.X(x, z); let c = surface(X, z, x, y); if (y < 1) c = mix(c.c || c, lip[0], .4); L.put(x, y, c.c || c, null, c.crisp || 0); }
    else if (y < FACE) L.put(x, y, lip[Math.min(lip.length - 1, y - LIP)]);
    else { const t = (y - FACE) / (H - FACE), gone = clamp((t - .30) / .70); if (gone > bayer(x, y) * .98 + .01) continue; L.put(x, y, front(x, y - FACE, t), null, 0); }
  }
  // A soft shade under the lip gives it thickness.
  for (let x = 0; x < W; x++) for (let j = 0; j < 3; j++) L.tint(x, FACE + j, lip[lip.length - 1], .6 - j * .2);
  resolve([L], palette, { seam: .6 }); save(`${arguments[0]}/${id}-ledge`, [L]);
};
const near = (v, w) => Math.abs(v - Math.round(v)) * w; // distance to the closest joint, in metres
/** Does a joint between slabs pass through this pixel? size of a slab, and where one starts. Lines stay unbroken at any slant. */
const joint = (X, z, w, d, shift = 0) => near(X / w + shift, w) < .5 * Math.max(z, Math.abs(X) * z) / C.f || near((z - Z0) / d, d) < .5 * z * z / C.f;
const Z0 = C.Z(LIP, 0);

/* Makkah: honed marble with an eight-fold star inlaid where the slabs meet, warm light from the right */
paint('makkah', ['#06131d', '#0a1d2a', '#0f2a39', '#16394a', '#21505f', '#33707a', '#5a9190', '#3a2f26', '#6a5233', '#a07a45', '#d3a860', '#f3d796', '#fff3d2', '#0c2634', '#0b2231', '#123444'],
  (X, z, x, y) => {
    const w = .52, d = .40, star = (px, py) => { const q = C.Z(py, 0), k = C.X(px, q), a = Math.abs(k / w - Math.round(k / w)) * w, v = (q - Z0 + .10) / d, b = Math.abs(v - Math.round(v)) * d; return Math.min(Math.max(a, b), (a + b) / 1.414) < .088; };
    const u = X / w, v = (z - Z0 + .10) / d, warm = Math.max(0, 1 - Math.hypot((x - 500) / 300, (y - 40) / 90)) * .28, moon = .24 + (y / LIP) * .22, slab = hash(Math.floor(u), Math.floor(v), 6) * .12, vein = Math.abs(fbm(X * 3.1, z * 2.6, 5, 5) - .5);
    if (star(x, y)) { if (!star(x - 1, y) || !star(x + 1, y) || !star(x, y - 1) || !star(x, y + 1)) return '#d3a860'; const a = near(u, w) + near(v, d); return a < .035 ? '#a07a45' : grade([[0, '#0a1d2a'], [1, '#33707a']], moon + warm * 1.4 - .08); }
    if (near(u, w) < .5 * Math.max(z, Math.abs(X) * z) / C.f || near(v, d) < .5 * z * z / C.f) return mix('#6a5233', '#d3a860', moon + warm - .1);
    const c = grade([[0, '#0a1d2a'], [.3, '#0f2a39'], [.6, '#16394a'], [.85, '#21505f'], [1, '#33707a']], moon + slab + (vein < .010 ? .26 : vein < .024 ? .10 : 0)); return mix(c, '#a07a45', warm * .9);
  }, ['#fff3d2', '#f3d796', '#a07a45', '#6a5233', '#0a1d2a'],
  (x, j) => { // carved limestone: a band of pointed niches
    const a = Math.abs((x % 16) - 7.5), top = 4 + a * .55 + (a > 5 ? 9 : 0); if (j < 2) return '#33707a'; if (j === 2) return '#0a1d2a'; if (j < 26 && a < 6.5) return j < top + 1 ? '#21505f' : j < top + 2.5 ? '#06131d' : j > 23 ? '#16394a' : '#0a1d2a'; return j === 26 ? '#21505f' : (j - 27) % 9 === 0 || (x + ((j - 27) / 9 | 0) * 13) % 27 === 0 ? '#0a1d2a' : '#123444'; });

/* Jeddah: the Corniche's pale paving with its long rose-coloured waves */
paint('jeddah', ['#8fb0ba', '#adc8cf', '#c8dce0', '#dfebec', '#f1f7f6', '#ffffff', '#c98f7e', '#dba896', '#e9c5b4', '#f4ddd0', '#e6d9c0', '#b9d0d6', '#d6e5e8', '#7b9ca8'],
  (X, z, x, y) => {
    const px = z / C.f, s = .30, row = (z - Z0) / (s * .62), k = Math.floor(row), u = X / s + (k & 1) * .5, wave = z - Z0 - .62 - .17 * Math.sin(X * 2.1 + .4), wave2 = z - Z0 - 1.55 - .22 * Math.sin(X * 1.7 + 1.6), rose = Math.abs(wave) < .15 || Math.abs(wave2) < .2;
    const gap = joint(X, z, s, s * .62, (k & 1) * .5), v = .66 + (hash(Math.floor(u + .5), k, 7) - .5) * .26 + (y / LIP) * .16 + (fbm(X * 9, z * 9, 3, 2) - .5) * .16;
    const cols = rose ? ['#c98f7e', '#dba896', '#e9c5b4', '#f4ddd0'] : ['#adc8cf', '#c8dce0', '#dfebec', '#f1f7f6', '#ffffff'];
    return gap ? (rose ? '#c98f7e' : '#adc8cf') : grade(cols.map((c, i) => [i / (cols.length - 1), c]), v);
  }, ['#ffffff', '#ffffff', '#dfebec', '#adc8cf', '#7b9ca8'],
  (x, j) => j < 1 ? '#c8dce0' : (j % 11) === 0 || (x + (j / 11 | 0) * 21) % 43 === 0 ? '#adc8cf' : hash(x >> 1, j >> 1, 3) < .07 ? '#c8dce0' : j % 11 === 1 ? '#f1f7f6' : '#d6e5e8');

/* The harbour: a wharf's worn planks, damp, with the moon along them */
paint('harbour', ['#050a16', '#0a1222', '#101b31', '#182742', '#233755', '#334b6d', '#4d6a8f', '#7f9dbf', '#c3d6ea', '#2a2330', '#43313a', '#0c162a', '#111d36'],
  (X, z, x, y) => {
    const w = .118, n = Math.round(X / w), px = z / C.f, edge = w / 2 - Math.abs(X - n * w), len = 1.1 + hash(n, 2, 3), at = (z + hash(n, 1) * 3) / len, butt = near(at, len), id = hash(n, Math.round(at), 4);
    if (edge < px * .75 || butt < px * .8) return '#050a16'; if (edge < px * 1.7) return { c: '#334b6d' };
    if (butt < .05 && Math.abs(edge - .026) < px * .7) return '#050a16';
    const grain = fbm(X * 70, z * 2.2 + n * 7, 8, 3), knot = Math.hypot((X - n * w) / .02, (z - hash(n, 9) * 3 - .9) / .05), shine = Math.max(0, 1 - Math.abs((x - 430) / (70 + y * 2.2))) * .34;
    let v = .30 + (id - .5) * .26 + (grain - .5) * .72 + (y / LIP) * .12 + shine; if (knot < 1) v -= .3; const c = grade([[0, '#0a1222'], [.25, '#101b31'], [.45, '#182742'], [.65, '#233755'], [.85, '#334b6d'], [1, '#7f9dbf']], v); return id > .86 ? mix(c, '#43313a', .4) : c;
  }, ['#c3d6ea', '#7f9dbf', '#334b6d', '#101b31', '#050a16'],
  (x, j) => { const post = (x % 128); if (post > 50 && post < 68) return post < 53 ? '#334b6d' : post > 64 ? '#0a1222' : (j + post) % 7 ? '#182742' : '#101b31'; return j % 13 === 0 ? '#050a16' : j % 13 === 1 ? '#233755' : (noise(x * .06, j * .9, 4) > .62 ? '#182742' : '#111d36'); });

/* The gardens: old sandstone flags, moss in the joints, a few fallen petals */
paint('gardens', ['#6f8a63', '#93aa80', '#b3c49c', '#cdd9b5', '#e2e9cd', '#f3f6e4', '#ffffff', '#4f7d46', '#7da75c', '#c9b48e', '#e0cfab', '#e8506a', '#ff8fa6', '#ffd0d8', '#c6d3ae', '#d9e2c2'],
  (X, z, x, y) => {
    const px = z / C.f, s = .30, row = (z - Z0) / .26 + .2 * noise(X * 2, 1, 2), k = Math.floor(row), size = s * (.8 + .7 * hash(k, 2, 3)), u = X / size + hash(k, 4, 1), id = hash(Math.floor(u + .5), k, 7), joint = near(u, size) < px * .8 || near(row, .26) < px * .9;
    if (joint) return noise(X * 14, z * 14, 5) > .45 ? '#7da75c' : '#6f8a63';
    const v = .56 + (id - .5) * .42 + (fbm(X * 12, z * 12, 3, 3) - .5) * .42 + (y / LIP) * .12, dapple = smooth(.52, .60, fbm(X * 2.2, z * 2.4, 31, 3)) * .32;
    return grade([[0, '#93aa80'], [.3, '#b3c49c'], [.55, '#cdd9b5'], [.8, '#e2e9cd'], [1, '#f3f6e4']], v - dapple + (id > .8 ? .05 : 0));
  }, ['#ffffff', '#f3f6e4', '#cdd9b5', '#93aa80', '#6f8a63'],
  (x, j) => { const k = j / 12 | 0, a = (x + k * 29) % 58; return j % 12 === 0 || a === 0 ? (hash(x >> 1, j, 3) < .5 ? '#7da75c' : '#93aa80') : j % 12 === 1 ? '#e2e9cd' : hash(x >> 1, j >> 1, 9) < .10 ? '#b3c49c' : '#c6d3ae'; });
