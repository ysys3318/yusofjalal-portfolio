// Turns the traced face into light: which way each point of the metal leans, how polished it is, and where it glows.
// jsc relief.js -- face.rgb out-folder. Distances are in the drawing's units, 1200 across, rim at 560.
const [from, to] = arguments, N = 2048, K = N / 1200, OUT = 1024, C = [600, 597], FACE = 470, RIM = 560;
const rgb = readFile(from, 'binary');
const flat = c => { const m = new Float32Array(N * N); for (let i = 0; i < m.length; i++) m[i] = rgb[i * 3 + c] / 255; return m; };

/** Distance from every point inside a shape to its edge, to a fraction of a pixel (Felzenszwalb and Huttenlocher). */
const inside = mask => {
  const f = new Float32Array(N * N), INF = 1e10;
  for (let i = 0; i < f.length; i++) f[i] = mask[i] <= 0 ? 0 : mask[i] >= 1 ? INF : mask[i] ** 2;
  const d = new Float32Array(N), v = new Int32Array(N), z = new Float32Array(N + 1), g = new Float32Array(N);
  const line = (at, step) => {
    for (let q = 0; q < N; q++) g[q] = f[at + q * step];
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < N; q++) {
      let s;
      do { const p = v[k]; s = (g[q] + q * q - g[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + g[v[k]]; }
    for (let q = 0; q < N; q++) f[at + q * step] = d[q];
  };
  for (let x = 0; x < N; x++) line(x, N);
  for (let y = 0; y < N; y++) line(y * N, 1);
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]) / K;
  return f;
};
const blur = (a, r, times = 2) => {
  let b = new Float32Array(N * N);
  for (let t = 0; t < times; t++) for (const [major, minor] of [[N, 1], [1, N]]) {
    for (let j = 0; j < N; j++) {
      let sum = 0; const at = j * major;
      for (let k = -r; k <= r; k++) sum += a[at + Math.min(N - 1, Math.max(0, k)) * minor];
      for (let i = 0; i < N; i++) { b[at + i * minor] = sum / (2 * r + 1); sum += a[at + Math.min(N - 1, i + r + 1) * minor] - a[at + Math.max(0, i - r) * minor]; }
    }
    [a, b] = [b, a];
  }
  return a;
};
// Everything raised was struck the same way: a soft foot, a steep polished edge, then a flat top.
const letters = flat(0), stars = flat(1), up = new Float32Array(N * N), down = new Float32Array(N * N);
for (let i = 0; i < up.length; i++) { up[i] = Math.max(letters[i], stars[i]); down[i] = 1 - up[i]; }
const within = inside(up), beyond = inside(down), FOOT = 6;
let h = new Float32Array(N * N);
const rough = new Float32Array(N * N), glow = new Float32Array(N * N);
for (let i = 0; i < h.length; i++) {
  const r = Math.hypot((i % N) / K - C[0], (i / N | 0) / K - C[1]), deep = within[i] - beyond[i], foot = Math.min(1, Math.max(0, 1 + deep / FOOT)), edge = Math.min(1, Math.max(0, deep) / 5.5);
  h[i] = deep > 0 ? 2.2 + 6 * Math.sin(edge * Math.PI / 2) + 1.4 * (1 - Math.exp(-deep / 7)) : 2.2 * foot * foot;
  rough[i] = r > FACE ? 0.17 : up[i] > 0.5 ? (r > 370 ? 0.24 : 0.15) : 0.42 - 0.12 * foot;
  // Copper reflecting copper turns orange in the crease around each letter.
  glow[i] = r > FACE ? 0 : up[i] > 0.5 ? 0.75 * (1 - edge) : 0.95 * Math.min(1, foot * 1.8);
}
h = blur(h, 2, 3);

// Slopes, shrunk to the size the site uses. The rim must reach the edge of the picture, so the middle moves to the centre.
const normal = new Uint8Array(OUT * OUT * 3), polish = new Uint8Array(OUT * OUT), warm = new Uint8Array(OUT * OUT), S = 1160 / OUT;
const at = (a, x, y) => a[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
for (let v = 0; v < OUT; v++) for (let u = 0; u < OUT; u++) {
  let nx = 0, ny = 0, nz = 0, p = 0, w = 0;
  for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
    const x = Math.round(((u + a) * S - 580 + C[0]) * K), y = Math.round(((v + b) * S - 580 + C[1]) * K);
    const dx = (at(h, x + 1, y) - at(h, x - 1, y)) / 2 * K, dy = (at(h, x, y + 1) - at(h, x, y - 1)) / 2 * K, l = 1 / Math.hypot(dx, dy, 1);
    nx -= dx * l; ny += dy * l; nz += l; p += at(rough, x, y) / 4; w += at(glow, x, y) / 4;
  }
  const l = 1 / Math.hypot(nx, ny, nz), o = v * OUT + u;
  normal[o * 3] = Math.round((nx * l * 0.5 + 0.5) * 255); normal[o * 3 + 1] = Math.round((ny * l * 0.5 + 0.5) * 255); normal[o * 3 + 2] = Math.round((nz * l * 0.5 + 0.5) * 255);
  polish[o] = Math.round(p * 255); warm[o] = Math.round(w * 255);
}
writeFile(`${to}/normal.rgb`, normal); writeFile(`${to}/polish.l`, polish); writeFile(`${to}/warm.l`, warm);
