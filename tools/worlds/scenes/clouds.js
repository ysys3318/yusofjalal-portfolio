// The top of the weather between the two homes. It closes each page and hides the other home's sky until you drop through it.
W = 640; H = 190; N = W * H;
const paint = (id, cols) => {
  const L = new Layer(W, H), sets = [[52, 26, .30, 3, 58], [84, 40, .14, 8, 44], [116, 52, 0, 13, 34]]; // far, middle, near
  for (const [base, big, dim, seed, count] of sets) {
    const r = rng(seed), puffs = [], heads = count / 5 | 0;
    // A few tall heads with shoulders; small curls ride along their upper edges.
    for (let k = 0; k < heads; k++) { const cx = (k + r(-.3, .3)) / heads * W, tall = r(.45, 1.15), wide = r(1.1, 2.1); for (let q = 0; q < 30; q++) { const u = r(-1, 1), top = tall * big * (1 - Math.abs(u) ** 1.7), t = r(); puffs.push([cx + u * big * wide * 1.5, base + 4 - top * t, big * r(.13, .34) * (1.15 - t * .55)]); } }
    puffs.sort((a, b) => a[1] - b[1]);
    for (const [bx, by, b] of puffs) for (let j = Math.floor(by - b - 1); j <= by + b + 1; j++) for (let i = Math.floor(bx - b * 1.5 - 1); i <= bx + b * 1.5 + 1; i++) {
      const dx = (i - bx) / (b * 1.5), dy = (j - by) / b, x = (i % W + W) % W; if (dx * dx + dy * dy > 1 - noise(x * .4, j * .5, seed) * .34) continue;
      const deep = clamp((j - base + big) / (big * 1.25)), rim = clamp(-dy * .8 + dx * .35 + .1);
      L.put(x, j, ramp(cols, .80 - dim - deep * .46 + rim * rim * .34 - (dy > .3 ? .07 : 0), x, j, .8), null, 0);
    }
    // Everything under the crowns is shade.
    for (let x = 0; x < W; x++) { let y = 0; while (y < H && !L.a[y * W + x]) y++; for (let j = Math.max(y, base - 4); j < base + 26; j++) { if (L.a[j * W + x] && j < base) continue; L.put(x, j, ramp(cols, .40 - dim * .7 - (j - base) / 90 + (fbm(x * .03, j * .09, seed, 3) - .5) * .30, x, j, .7)); } }
  }
  // Underneath, it frays and lets the sky below through.
  const hang = x => 122 + 40 * fbm(x * .016, 2, 31, 4) + 14 * noise(x * .06, 4, 32);
  for (let y = 100; y < H; y++) for (let x = 0; x < W; x++) { const w = smooth(W - 80, W, x), h = lerp(hang(x), hang(x - W), w), d = (y - h + (fbm(x * .035, y * .16, 52, 3) - .5) * 44) / 9 + .5; if (d > bayer(x, y)) L.a[y * W + x] = 0; else if (!L.a[y * W + x] || y > 122) L.put(x, y, ramp(cols, .26 - (y - 120) / 160 + (fbm(x * .024, y * .08, 41, 3) - .5) * .4, x, y, .7)); }
  save(`${arguments[0]}/clouds-${id}`, [L]);
};
paint('saudi-night', ['#0a2230', '#0e2c3b', '#143a4a', '#1d4d5b', '#2f6a73', '#558b8d', '#94b8b0']);
paint('halifax-night', ['#0b1530', '#101f40', '#182c55', '#24406f', '#37598c', '#5a7fb0', '#a3c0e0']);
paint('saudi-day', ['#a9cddb', '#bfdbe5', '#d3e8ee', '#e6f3f5', '#f7fcfc', '#ffffff', '#ffffff']);
paint('halifax-day', ['#a9cbd0', '#bfdad9', '#d3e6e2', '#e6f1ea', '#f8fcf6', '#ffffff', '#ffffff']);
