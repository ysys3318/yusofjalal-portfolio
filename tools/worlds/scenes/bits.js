// Small things that move by themselves: the campfire (six frames, side by side) and an airliner for each light.
{ W = 156; H = 36; N = W * H; const L = new Layer(W, H), COL = ['#fff4cc', '#ffd873', '#ffa83c', '#f0702a', '#b83c1e'];
  for (let f = 0; f < 6; f++) for (let y = 0; y < 36; y++) for (let x = 0; x < 26; x++) {
    const t = (35 - y) / 35, a = f / 6 * Math.PI * 2, bend = Math.sin(t * 5.2 - a) * 3.2 * t + Math.sin(t * 9 - a * 2) * 1.3 * t, u = (x - 12.5 - bend) / (1.5 + 9.5 * Math.sin(Math.min(1, t * 1.15 + .16) * Math.PI) ** .8 * (1 - t * .35));
    const tongue = .80 + .16 * Math.sin(a + 1) + .10 * Math.sin(a * 2 + x * .55), heat = (1 - Math.abs(u) ** 1.7) * (1 - (t / tongue) ** 1.7) + (hash(x >> 1, (y + f * 6) >> 1, 3) - .5) * .20;
    if (heat > .07 && t < tongue + .05) L.put(f * 26 + x, y, COL[heat > .62 ? 0 : heat > .42 ? 1 : heat > .27 ? 2 : heat > .14 ? 3 : 4]);
  }
  for (let f = 0; f < 6; f++) for (let k = 0; k < 3; k++) { const p = (f / 6 + k / 3) % 1, y = 20 - p * 20 | 0, x = 12 + Math.sin(k * 2.1 + p * 5) * 7 | 0; L.put(f * 26 + x, y, p < .5 ? '#ffd873' : '#f0702a'); }
  save(arguments[0] + '/fire', [L]); }
for (const [id, c] of [['night', { b: '#7f93b0', w: '#c3d6ea', d: '#3c4d6b', o: '#ffe2a0', t: '#4d6a8f', r: '#ff5a46' }], ['day', { b: '#ffffff', w: '#ffffff', d: '#9fb9c6', o: '#6f93a6', t: '#2f7f8a', r: '#d9503f' }]]) {
  W = 34; H = 13; N = W * H; const L = new Layer(W, H); // flying left
  L.sprite(0, 0, ['............................tt....', '...........................ttt....', '..........................ttt.....', '....wwwwwwwwwwwwwwwwwwwwwwwtt.....', '..wwwwwwwwwwwwwwwwwwwwwwwwwwww....', '.wdwowowowowowowowowowowowowbbbb..', 'wwbbbbbbbbbbbbbbbbbbbbbbbbbbddddd.', '..bbbbbbbbbbddddddbbbbbbbdd..ddd..', '....dddddddddwwwwddddd............', '..............wwwdd...............', '...............wwwdd..............', '................wwwd..............', '.................rw...............'], c);
  save(`${arguments[0]}/plane-${id}`, [L]);
}
