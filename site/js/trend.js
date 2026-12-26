// "Is the trend real?" A small game around the question Mizan asks. The dots are made up on the spot. The test is a real one:
// shuffle the same dots a thousand times and count how often chance alone draws a line at least this steep.
const W = 264, H = 150, N = 26, TRIES = 1000, L = 12, R = W - 12, T = 12, B = H - 16;
const slope = ys => { let a = 0, b = 0; const m = (N - 1) / 2; for (let i = 0; i < N; i++) { a += (i - m) * ys[i]; b += (i - m) ** 2; } return a / b; };
const bell = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const shuffled = ys => { const out = ys.slice(); for (let i = N - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [out[i], out[j]] = [out[j], out[i]]; } return out; };
const chance = ys => { const s = Math.abs(slope(ys)), lines = []; let hits = 0; for (let k = 0; k < TRIES; k++) { const q = slope(shuffled(ys)); if (Math.abs(q) >= s) hits++; if (k < 70) lines.push(q); } return { hits, lines }; };

export const createTrend = (el, { calm, tell }) => {
  el.innerHTML = `<canvas width="${W}" height="${H}" role="img" aria-label="Twenty-six dots and the straight line that fits them best."></canvas>
    <div class="turn"><p class="ask" data-ask></p>
    <div class="go"><button class="solid" type="button" data-say="1">It’s a trend</button> <button class="solid" type="button" data-say="0">It’s noise</button> <button class="solid" type="button" data-again hidden>Try another</button></div></div>
    <p class="fine">A small illustration with invented data. Mizan itself runs several tests on real NASA records.</p>`;
  const canvas = el.querySelector('canvas'), g = canvas.getContext('2d'), ask = el.querySelector('[data-ask]'), says = [...el.querySelectorAll('[data-say]')], again = el.querySelector('[data-again]');
  let ys = [], real = false, result = null, drawn = 0, timer = 0, last = null;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const y = v => Math.round((T + B) / 2 - v * 17), x = i => Math.round(L + 6 + (R - L - 12) * i / (N - 1));
  const line = (s, dash) => { for (let px = L + 2; px <= R - 2; px++) { if (dash && px % 4 > 1) continue; const i = (px - L - 6) / (R - L - 12) * (N - 1), py = y(s * (i - (N - 1) / 2)); if (py > T - 6 && py < B) g.fillRect(px, py, 1, dash ? 1 : 2); } };
  const draw = () => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = css('--rule');
    for (let px = L; px <= R; px += 1) if (px % 8 < 4) g.fillRect(px, B, 1, 1);
    for (let i = 0; i < N; i += 5) g.fillRect(x(i), B + 1, 1, 4);
    if (result) { g.fillStyle = css('--rule'); for (const s of result.lines.slice(0, drawn)) line(s, true); }
    g.fillStyle = css('--accent');
    ys.forEach((v, i) => { g.fillRect(x(i) - 1, y(v) - 2, 3, 5); g.fillRect(x(i) - 2, y(v) - 1, 5, 3); });
    g.fillStyle = css('--ink'); line(slope(ys));
  };
  const deal = () => {
    clearTimeout(timer); result = null; drawn = 0;
    real = last === null ? false : Math.random() < 0.5; // the first one is always noise. It usually fools people.
    // Look for noise that leans enough to be tempting, or a trend that isn't obvious.
    for (let k = 0; k < 400; k++) {
      const lean = (Math.random() < 0.5 ? -1 : 1) * (real ? 0.095 + Math.random() * 0.03 : 0);
      const raw = Array.from({ length: N }, (_, i) => bell() + lean * (i - (N - 1) / 2)), m = raw.reduce((a, b) => a + b) / N;
      ys = raw.map(v => v - m);
      if (ys.some(v => Math.abs(v) > 3.4)) continue;
      const { hits } = chance(ys);
      if (real ? hits < 12 : hits > 110 && hits < 330) break;
    }
    ask.textContent = 'Does this line show a real trend, or did the dots land that way by chance?';
    says.forEach(b => { b.hidden = false; }); again.hidden = true; draw();
  };
  const answer = said => {
    result = chance(ys);
    const steep = result.hits, sentence = `${said === real ? 'Right.' : 'Not this time.'} I shuffled the dots 1,000 times and ${steep === 0 ? 'none' : steep.toLocaleString('en-US')} of the lines came out at least this steep. ${real ? 'Chance rarely does that, so the trend holds up.' : 'Chance does that easily, so this one is noise.'}`;
    last = real;
    const refocus = says.includes(document.activeElement);
    ask.textContent = sentence; tell(sentence);
    says.forEach(b => { b.hidden = true; }); again.hidden = false; if (refocus) again.focus({ preventScroll: true });
    const step = () => { drawn = calm.matches ? result.lines.length : drawn + 3; draw(); if (drawn < result.lines.length) timer = setTimeout(step, 34); };
    step();
  };
  says.forEach(b => b.addEventListener('click', () => answer(b.dataset.say === '1')));
  again.addEventListener('click', () => { const f = document.activeElement === again; deal(); if (f) says[0].focus({ preventScroll: true }); });
  deal();
  return { dress: draw, close() { clearTimeout(timer); }, get state() { return { real, result, ys }; } };
};
