// The little atlas behind the place name in the bar. Two homes, the places in each, and the light.
const SHEET = ['makkah', 'jeddah', 'riyadh', 'harbour', 'gardens', 'cove']; // the order of the postcards in worlds/cards.png

export const createAtlas = ({ where, button, pick, auto, mood }) => {
  const el = Object.assign(document.createElement('div'), { className: 'atlas', id: 'atlas' });
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Choose a place');
  const native = 'popover' in el;
  if (native) el.popover = 'auto'; else el.hidden = true;
  const card = p => `<li><button type="button" data-to="${p}"><i style="--card:${SHEET.indexOf(p)}"></i><b>${where.PLACES[p].name}</b></button></li>`;
  el.innerHTML = Object.entries(where.HOMES).map(([id, h]) => `<section><h2><span>${h.name}</span> <time data-clock="${id}"></time></h2><ul>${h.places.map(card).join('')}</ul></section>`).join('')
    + `<div class="mood"><p id="mood">Light in <span data-name="place"></span></p><div role="group" aria-labelledby="mood"><button type="button" data-mood="">Live</button><button type="button" data-mood="day">Day</button><button type="button" data-mood="night">Night</button></div></div>
    <div class="auto"><button type="button" data-auto>Surprise me</button><p data-note></p></div>`;
  document.body.append(el);

  const isOpen = () => (native ? el.matches(':popover-open') : !el.hidden);
  const open = to => {
    if (to === isOpen()) return;
    if (native) el[to ? 'showPopover' : 'hidePopover'](); else el.hidden = !to;
    button.setAttribute('aria-expanded', String(to));
    if (to) { dress(); (el.querySelector('[data-to][aria-pressed=true]') || el.querySelector('button')).focus({ preventScroll: true }); }
  };
  el.addEventListener('toggle', e => button.setAttribute('aria-expanded', String(e.newState === 'open')));
  // A press on the button closes the popover before the click arrives, so remember how it was.
  let was = false;
  button.addEventListener('pointerdown', () => { was = isOpen(); });
  button.addEventListener('click', e => { open(e.detail ? !was : !isOpen()); was = false; });
  if (!native) {
    addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { open(false); button.focus(); } });
    addEventListener('pointerdown', e => { if (isOpen() && !el.contains(e.target) && !button.contains(e.target)) open(false); });
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.to) { open(false); button.focus({ preventScroll: true }); pick(b.dataset.to); } else if ('mood' in b.dataset) mood(b.dataset.mood || null); else auto();
  });
  const dress = () => {
    const here = where.place(where.home), chosen = where.picks[where.home];
    for (const b of el.querySelectorAll('[data-to]')) {
      const p = b.dataset.to, home = where.homeOf(p);
      b.setAttribute('aria-pressed', String(p === here)); b.classList.toggle('kept', where.picks[home] === p);
      b.firstChild.style.setProperty('--night', where.light(home, p) === 'night' ? 1 : 0);
    }
    for (const b of el.querySelectorAll('[data-mood]')) b.setAttribute('aria-pressed', String((where.sky || '') === b.dataset.mood));
    el.querySelector('[data-auto]').setAttribute('aria-pressed', String(!chosen));
    el.querySelector('[data-note]').textContent = chosen ? `Every page stays in ${where.PLACES[chosen].name} until you change it.` : 'Each visit starts somewhere new, and each page stands in a different place.';
  };
  dress();
  return { dress, close: () => open(false) };
};
