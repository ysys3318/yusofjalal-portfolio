// The departures board. The names are ordinary links in the page. This turns them into flaps that find their letters.
const REEL = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const createBoard = (el, { calm }) => {
  const rows = [...el.querySelectorAll('[data-flap]')].map(name => {
    const word = name.textContent, target = word.toUpperCase().padEnd(12).slice(0, 12), flaps = Object.assign(document.createElement('span'), { className: 'flaps' });
    flaps.setAttribute('aria-hidden', 'true');
    const cells = [...target].map(c => { const s = document.createElement('i'); s.textContent = c; if (c === ' ') s.className = 'blank'; flaps.append(s); return s; });
    name.replaceChildren(Object.assign(document.createElement('span'), { className: 'hidden', textContent: word }), flaps);
    return { row: name.closest('li'), target, cells, left: null };
  });
  let timer = 0;
  const tick = () => {
    let going = false;
    for (const r of rows) if (r.left) {
      let busy = false;
      r.left.forEach((n, i) => {
        if (n <= 0) return;
        r.left[i] = n - 1; busy = true;
        const cell = r.cells[i], at = REEL.indexOf(r.target[i]), c = n === 1 ? r.target[i] : n > 90 ? null : REEL[(at - n + 1 + REEL.length * 9) % REEL.length];
        if (c === null) return;
        cell.textContent = c; cell.className = `${c === ' ' ? 'blank' : ''} ${n & 1 ? 'flip' : 'flop'}`;
      });
      if (busy) going = true; else { r.left = null; r.cells.forEach(c => c.classList.remove('flip', 'flop')); }
    }
    timer = going ? setTimeout(tick, 52) : 0;
  };
  /** Further along the word means more letters to get through, so it settles from left to right. */
  const run = (r, turns) => { if (calm.matches || r.left) return; r.left = r.cells.map((_, i) => turns + (i >> 1) + (i * 7 % 3)); timer ||= setTimeout(tick, 0); };
  const seen = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; seen.disconnect(); rows.forEach((r, k) => setTimeout(() => run(r, 4 + k), k * 80)); }, { threshold: 0.3 });
  seen.observe(el);
  const nudge = e => { const r = rows.find(q => q.row.contains(e.target)); if (r && e.target.closest?.('.to') && !e.target.closest('.to').contains(e.relatedTarget)) run(r, 2); };
  el.addEventListener('pointerover', nudge);
  el.addEventListener('focusin', nudge);
  return { dress() {}, close() { clearTimeout(timer); seen.disconnect(); } };
};
