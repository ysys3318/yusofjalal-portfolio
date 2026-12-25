// Who owes whom, with four pixel friends. It starts with the same made-up outing as the phone, so both reach the same answer.
const PEOPLE = [
  { name: 'Layan', coat: ['#1f7a52', '#125238', '#3da777'], head: 'bun', hair: ['#3a241c', '#5c3a2b'], skin: ['#e3ad84', '#c48a62'] },
  { name: 'Fahad', coat: ['#f4f1e8', '#cfc9ba', '#ffffff'], head: 'shemagh', hair: ['#c8372f', '#f7f3ea'], skin: ['#cf9468', '#ad7148'] },
  { name: 'Reem', coat: ['#33506e', '#223950', '#4c7296'], head: 'hijab', hair: ['#e07b2e', '#b85a1a'], skin: ['#efc39c', '#d09c72'] },
  { name: 'Omar', coat: ['#8a4aa8', '#623079', '#b076cc'], head: 'curls', hair: ['#1d1715', '#3a2d28'], skin: ['#a86f49', '#865233'] },
];
const COLOR = ['#0b6b49', '#3f63b8', '#b7500f', '#83449f'];
const FIRST = [{ name: 'Dinner', price: 22400, by: 1 }, { name: 'Coffee', price: 8600, by: 0 }];
const MORE = [{ name: 'Taxi', price: 5200, by: 3 }, { name: 'Tickets', price: 18000, by: 2 }, { name: 'Ice cream', price: 6000, by: 0 }];
const money = c => `SAR ${(c / 100).toFixed(2)}`;

/** Everyone's balance, then the few payments that settle it. Works in whole halalas, so nothing is lost to rounding. */
export const settle = bills => {
  const net = PEOPLE.map(() => 0);
  let single = 0;
  for (const { price, by, who } of bills) {
    const each = Math.floor(price / who.length), left = price - each * who.length;
    net[by] += price;
    who.forEach((p, i) => { net[p] -= each + (i < left ? 1 : 0); if (p !== by) single++; });
  }
  const owed = net.map((v, i) => ({ i, v })).filter(x => x.v > 0).sort((a, b) => b.v - a.v), pays = [];
  net.forEach((v, from) => {
    let debt = -v;
    for (const c of owed) { if (debt <= 0) break; const sum = Math.min(debt, c.v); if (sum) { pays.push({ from, to: c.i, sum }); c.v -= sum; debt -= sum; } }
  });
  return { net, pays, single };
};

const W = 220, H = 112, FLOOR = 100, SPOT = [28, 83, 137, 192];
const draw = (g, k, { hop, look, blink }) => {
  const p = PEOPLE[k], x = SPOT[k], y = FLOOR - hop, r = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); }, [coat, dark, pale] = p.coat, [skin, shade] = p.skin, [h1, h2] = p.hair;
  g.fillStyle = '#0003'; for (const [w, j] of [[22, 0], [28, 1], [28, 2], [20, 3]]) g.fillRect(x - w / 2, FLOOR - 1 + j, w, 1);
  const robe = p.head === 'shemagh';
  // Legs or a thobe, body, arms
  if (robe) { r(coat, -8, -14, 16, 13); r(dark, 5, -14, 3, 13); r('#6b4a33', -6, -2, 5, 2); r('#6b4a33', 1, -2, 5, 2); }
  else { r('#2b3445', -7, -12, 6, 11); r('#1d2431', 1, -12, 6, 11); r('#f2eee4', -8, -3, 7, 3); r('#d9d3c5', 1, -3, 7, 3); }
  r(coat, -9, -31, 18, 19); r(pale, -9, -31, 18, 2); r(dark, 6, -29, 3, 17); r(coat, -12, -29, 3, 13); r(dark, 9, -29, 3, 13); r(skin, -12, -16, 3, 3); r(shade, 9, -16, 3, 3);
  if (!robe) { r(dark, -4, -20, 8, 5); r(pale, -4, -20, 8, 1); } else { r(dark, 0, -31, 1, 12); }
  // Head
  r(skin, -7, -46, 14, 14); r(shade, 5, -46, 2, 14); r(shade, -4, -33, 8, 2);
  if (p.head === 'bun') { r(h1, -8, -50, 16, 6); r(h1, -8, -46, 3, 9); r(h1, 6, -46, 2, 12); r(h2, -5, -50, 9, 1); r(h1, -3, -54, 7, 4); r(h2, -2, -54, 4, 1); }
  if (p.head === 'curls') { for (const [a, b, w, h] of [[-8, -50, 16, 5], [-6, -52, 5, 3], [1, -53, 5, 4], [-9, -47, 3, 5], [7, -48, 2, 6]]) r(h1, a, b, w, h); for (const [a, b] of [[-6, -51], [-2, -49], [2, -52], [5, -49]]) r(h2, a, b, 2, 1); }
  if (p.head === 'hijab') { r(h1, -9, -50, 18, 5); r(h1, -9, -47, 4, 19); r(h2, 6, -47, 3, 19); r(h1, -7, -34, 14, 7); r(h2, -7, -28, 14, 2); r('#f3a35f', -7, -50, 11, 1); }
  if (p.head === 'shemagh') {
    r(h2, -9, -50, 18, 6); r(h2, -10, -46, 4, 20); r('#ded6c6', 7, -46, 3, 20);
    for (let j = 0; j < 24; j++) for (let i = -10; i < 10; i++) if ((i + j * 2 + 40) % 4 === 0 && (j < 6 ? i > -10 && i < 9 : i < -6 || i > 6)) r(h1, i, j - 50, 1, 1);
    r('#1b1918', -9, -48, 18, 1); r('#1b1918', -9, -46, 18, 1);
  }
  const e = look; if (blink) { r('#5a3b2a', -4 + e, -40, 2, 1); r('#5a3b2a', 2 + e, -40, 2, 1); } else { r('#1b1410', -4 + e, -41, 2, 3); r('#1b1410', 2 + e, -41, 2, 3); }
  r(shade, -1 + e, -36, 3, 1);
};
const coin = (g, x, y, f) => {
  const w = [5, 3, 1, 3][f % 4], a = Math.round(x - w / 2), b = Math.round(y - 3);
  g.fillStyle = '#7a4a10'; g.fillRect(a - 1, b, w + 2, 5); g.fillRect(a, b - 1, w, 7);
  g.fillStyle = '#f2b632'; g.fillRect(a, b, w, 5); g.fillStyle = '#ffe79a'; g.fillRect(a, b, Math.max(1, w - 3), 4);
};

export const createSplit = (box, { calm, tell }) => {
  const list = box.querySelector('.bills'), pays = box.querySelector('.pays'), sums = [...box.querySelectorAll('.friends li')], canvas = box.querySelector('canvas'), more = box.querySelector('[data-more]'), g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  const all = () => PEOPLE.map((_, i) => i), bills = FIRST.map(b => ({ ...b, who: all() }));
  let answer = settle(bills), started = performance.now(), seen = false, running = false;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const row = bill => {
    const by = make('button', { type: 'button', className: 'payer' }), who = make('div', { className: 'shares' });
    who.setAttribute('role', 'group'); who.setAttribute('aria-label', `Who shared ${bill.name.toLowerCase()}`);
    const paint = () => {
      by.textContent = PEOPLE[bill.by].name; by.style.setProperty('--c', COLOR[bill.by]); by.setAttribute('aria-label', `${bill.name} was paid by ${PEOPLE[bill.by].name}. Change who paid.`);
      [...who.children].forEach((b, i) => b.setAttribute('aria-pressed', String(bill.who.includes(i))));
    };
    by.onclick = () => { bill.by = (bill.by + 1) % PEOPLE.length; paint(); update(); };
    PEOPLE.forEach((p, i) => {
      const b = make('button', { type: 'button', textContent: p.name[0], title: p.name });
      b.setAttribute('aria-label', p.name); b.style.setProperty('--c', COLOR[i]);
      b.onclick = () => {
        // Somebody has to have been there.
        if (bill.who.length === 1 && bill.who[0] === i) { if (!calm.matches) b.animate({ translate: ['0', '-4px', '4px', '-2px', '0'] }, 260); return; }
        bill.who = all().filter(j => (j === i) !== bill.who.includes(j)); paint(); update();
      };
      who.append(b);
    });
    paint();
    return make('li', {}, make('p', { className: 'what' }, make('b', { textContent: bill.name }), make('span', { className: 'sum', textContent: `SAR ${bill.price / 100}` })), make('p', { className: 'paid' }, make('span', { textContent: 'Paid by' }), by), make('div', { className: 'shared' }, make('span', { textContent: 'Shared by' }), who));
  };
  const update = (quiet) => {
    answer = settle(bills); started = performance.now();
    pays.replaceChildren(...(answer.pays.length ? answer.pays.map(({ from, to, sum }) => make('li', {}, make('span', {}, make('b', { textContent: PEOPLE[from].name }), ' pays ', make('b', { textContent: PEOPLE[to].name })), make('span', { className: 'sum', textContent: money(sum) }))) : [make('li', {}, make('span', { textContent: 'Nobody owes anybody.' }))]));
    sums.forEach((s, i) => { const v = answer.net[i]; s.lastElementChild.textContent = v > 0 ? `gets ${(v / 100).toFixed(2)}` : v < 0 ? `owes ${(-v / 100).toFixed(2)}` : 'even'; });
    const n = answer.pays.length, note = box.querySelector('[data-count]');
    note.textContent = answer.single > n ? `Paying each other back bill by bill would take ${answer.single} transfers. This way it takes ${n}.` : n === 1 ? 'One transfer and it’s settled.' : n ? `${n} transfers and it’s settled.` : '';
    if (!quiet) tell(answer.pays.map(({ from, to, sum }) => `${PEOPLE[from].name} pays ${PEOPLE[to].name} ${money(sum)}`).join('. ') || 'Nobody owes anybody.');
    frame(performance.now()); wake();
  };
  const frame = now => {
    g.clearRect(0, 0, W, H);
    const t = (now - started) / 1000, still = calm.matches, land = PEOPLE.map(() => 0), coins = [];
    answer.pays.forEach(({ from, to, sum }, n) => {
      const a = SPOT[from], b = SPOT[to], up = 14 + Math.abs(b - a) * 0.13, count = Math.min(5, 1 + Math.round(sum / 3000)), loop = 3.4;
      for (let k = 0; k < count; k++) {
        const s = still ? (k + 1) / (count + 1) : ((t - n * 0.5 - k * 0.17) % loop) / 1.15;
        if (s < 0 || s > 1) { if (!still && s > 1 && s < 1.12) land[to] = 1; continue; }
        const e = s * s * (3 - 2 * s); coins.push([a + (b - a) * e, FLOOR - 58 - 4 * up * s * (1 - s) * 0.75, Math.floor(t * 10 + k)]);
      }
    });
    // The rug from the outing: a woven band with a fringe at each end.
    for (let j = 0; j < 11; j++) for (let x = 8 - (j >> 2); x < W - 8 + (j >> 2); x++) {
      const u = (x + 2) % 12, d = Math.abs(u - 6) + Math.abs(j - 5);
      g.fillStyle = x < 11 || x > W - 12 ? (x + j) % 2 ? '#e9dcc0' : '#0000' : j === 0 || j === 10 ? '#5f1f1f' : j === 1 || j === 9 ? '#e9dcc0' : d < 2 ? '#e9dcc0' : d < 5 ? '#1f1a1c' : '#a8352f';
      g.fillRect(x, FLOOR - 4 + j, 1, 1);
    }
    PEOPLE.forEach((_, k) => {
      const pay = answer.pays.find(p => p.from === k), get = answer.pays.find(p => p.to === k), toward = pay ? pay.to : get ? get.from : k;
      draw(g, k, { hop: land[k] ? 2 : 0, look: Math.sign(toward - k), blink: !still && (t * 1.3 + k * 1.7) % 4.6 < 0.14 });
    });
    for (const c of coins) coin(g, ...c);
  };
  let last = 0;
  const step = now => { if (!seen || document.hidden || !box.isConnected || calm.matches) { running = false; return; } if (now - last > 62) { last = now; frame(now); } requestAnimationFrame(step); };
  const wake = () => { if (!running && seen) { running = true; requestAnimationFrame(step); } };
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { started = performance.now(); frame(started); wake(); } });
  watch.observe(canvas);
  document.addEventListener('visibilitychange', wake);
  list.append(...bills.map(row));
  const rest = MORE.map(b => ({ ...b, who: all() }));
  const label = () => { more.hidden = !rest.length; if (rest.length) more.textContent = `Add ${rest[0].name.toLowerCase()}`; };
  more.onclick = () => { const b = rest.shift(); bills.push(b); const li = row(b); list.append(li); label(); update(); if (more.hidden) li.querySelector('button').focus(); };
  label(); update(true);
  return { close() { watch.disconnect(); document.removeEventListener('visibilitychange', wake); seen = false; } };
};
