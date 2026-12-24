// Runs before anything is drawn. Works out which home you're in and whether the sun is up there right now.
(() => {
  const HOMES = {
    saudi: { name: 'Saudi Arabia', zone: 'Asia/Riyadh', at: [21.4, 39.8], day: 'jeddah', night: 'makkah' },
    halifax: { name: 'Halifax', zone: 'America/Halifax', at: [44.65, -63.57], day: 'gardens', night: 'harbour' },
  };
  const D = Math.PI / 180, KEY = 'two-homes-2';
  // Height of the sun, to about a degree.
  const sunUp = ([lat, lon], now = new Date()) => {
    const n = now / 864e5 - 10957.5, g = (357.53 + 0.98560028 * n) * D, l = (280.46 + 0.9856474 * n) * D + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D;
    const tilt = 23.44 * D, dec = Math.asin(Math.sin(tilt) * Math.sin(l)), ra = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l));
    const hour = (((18.697375 + 24.06570983 * n) % 24) * 15 + lon) * D - ra;
    return Math.asin(Math.sin(lat * D) * Math.sin(dec) + Math.cos(lat * D) * Math.cos(dec) * Math.cos(hour)) / D > -1;
  };
  let kept = null, flipped = null;
  try { kept = localStorage.getItem(KEY); flipped = sessionStorage.getItem(KEY); } catch { /* private window */ }
  const asked = new URLSearchParams(location.search);
  const w = window.where = {
    HOMES, home: HOMES[asked.get('home') || kept] ? asked.get('home') || kept : 'saudi', sky: flipped || null,
    get other() { return w.home === 'saudi' ? 'halifax' : 'saudi'; },
    // Real daylight. The switch only changes the place you're in, and only for this visit.
    light: home => (home === w.home && w.sky) || (sunUp(HOMES[home].at) ? 'day' : 'night'),
    scene: home => HOMES[home][w.light(home)],
    flip() { const to = w.light(w.home) === 'day' ? 'night' : 'day'; w.sky = null; if (w.light(w.home) !== to) w.sky = to; w.keep(); },
    swap() { w.home = w.other; w.sky = null; w.keep(); },
    keep() { try { localStorage.setItem(KEY, w.home); sessionStorage.setItem(KEY, w.sky || ''); } catch { /* fine */ } w.dress(); },
    dress() {
      const r = document.documentElement;
      r.dataset.scene = w.scene(w.home); r.dataset.next = w.scene(w.other); r.dataset.light = w.light(w.home);
    },
  };
  if (['day', 'night'].includes(asked.get('sky'))) w.sky = asked.get('sky');
  document.documentElement.classList.replace('flat', 'js');
  w.dress();
})();
