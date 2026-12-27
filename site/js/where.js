// Runs before anything is drawn. Works out which home you're in, which place there, and whether the sun is up right now.
//
// To add a place: paint <place>-day and <place>-night in tools/worlds/scenes/, add its light to looks.js, then add it here.
//   at      latitude and longitude, for its real daylight
//   focus   the column of the painting that stays in the middle of narrow screens
//   low     how many rows the painting sits lower on inner pages
//   crop    the top left corner of the part shown on the Mac's screen
//   top     the color of the top row, which carries on above the painting
(() => {
  const HOMES = {
    saudi: { name: 'Saudi Arabia', zone: 'Asia/Riyadh', places: ['makkah', 'jeddah', 'riyadh'] },
    halifax: { name: 'Halifax', zone: 'America/Halifax', places: ['harbour', 'gardens', 'cove'] },
  };
  const PLACES = {
    makkah: { name: 'Makkah', at: [21.42, 39.83], day: { focus: 329, low: 92, crop: [121, 0], top: '#4798d3' }, night: { focus: 329, low: 92, crop: [121, 0], top: '#040a15' } },
    jeddah: { name: 'Jeddah Corniche', at: [21.52, 39.15], day: { focus: 330, low: 74, crop: [50, 12], top: '#2f8ed6' }, night: { focus: 330, low: 74, crop: [50, 12], top: '#06151f' } },
    riyadh: { name: 'Riyadh', at: [24.71, 46.67], day: { focus: 462, low: 84, crop: [214, 18], top: '#4797d8' }, night: { focus: 462, low: 84, crop: [214, 18], top: '#091728' } },
    harbour: { name: 'Halifax Harbour', at: [44.65, -63.57], day: { focus: 410, low: 40, crop: [224, 52], top: '#4a9ad8' }, night: { focus: 400, low: 40, crop: [206, 14], top: '#050b1a' } },
    gardens: { name: 'Public Gardens', at: [44.64, -63.58], day: { focus: 262, low: 52, crop: [140, 62], top: '#5aa6de' }, night: { focus: 262, low: 52, crop: [114, 38], top: '#0a1028' } },
    cove: { name: 'Peggy’s Cove', at: [44.49, -63.92], day: { focus: 306, low: 78, crop: [150, 22], top: '#4b9bd9' }, night: { focus: 306, low: 78, crop: [150, 22], top: '#050a18' } },
  };
  // Neighboring pages stand in different places, so walking through the site is a small trip.
  const STEP = { home: 0, projects: 1, talatna: 1, achievements: 2, about: 0, contact: 1, credits: 2 };
  const D = Math.PI / 180, KEY = 'two-homes-3', root = document.documentElement;
  // Height of the sun, to about a degree.
  const sunUp = ([lat, lon], now = new Date()) => {
    const n = now / 864e5 - 10957.5, g = (357.53 + 0.98560028 * n) * D, l = (280.46 + 0.9856474 * n) * D + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D;
    const tilt = 23.44 * D, dec = Math.asin(Math.sin(tilt) * Math.sin(l)), ra = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l));
    const hour = (((18.697375 + 24.06570983 * n) % 24) * 15 + lon) * D - ra;
    return Math.asin(Math.sin(lat * D) * Math.sin(dec) + Math.cos(lat * D) * Math.cos(dec) * Math.cos(hour)) / D > -1;
  };
  const read = store => { try { return JSON.parse(store().getItem(KEY)) || {}; } catch { return {}; } };
  const write = (store, value) => { try { store().setItem(KEY, JSON.stringify(value)); } catch { /* private window */ } };
  const always = read(() => localStorage), now = read(() => sessionStorage), asked = new URLSearchParams(location.search);
  const valid = (home, place) => HOMES[home].places.includes(place) ? place : null;
  // Each visit starts one place further along, so two visits in a row are never the same. Without storage, each day does.
  let visit = now.visit;
  if (!Number.isInteger(visit)) { visit = Number.isInteger(always.visit) ? always.visit + 1 : Math.floor(Math.random() * 3); write(() => localStorage, { ...always, visit }); if (read(() => localStorage).visit !== visit) visit = Math.floor(Date.now() / 864e5); write(() => sessionStorage, { ...now, visit }); }
  const picks = { saudi: valid('saudi', always.picks?.saudi), halifax: valid('halifax', always.picks?.halifax) }, shift = { saudi: 0, halifax: 0, ...now.shift };
  const turn = home => { const all = HOMES[home].places, k = visit + (STEP[w.page] || 0) + shift[home]; return (k % all.length + all.length) % all.length; };
  const w = window.where = {
    HOMES, PLACES, page: root.dataset.page, home: HOMES[always.home] ? always.home : 'saudi', sky: now.sky || null, picks,
    get other() { return w.home === 'saudi' ? 'halifax' : 'saudi'; },
    /** The visitor's pick if there is one. Otherwise this visit's turn, one step further on each page. */
    place: home => picks[home] || HOMES[home].places[turn(home)],
    // Real daylight in that place. The switch only changes the home you're in, and only for this visit.
    light: (home, place = w.place(home)) => (home === w.home && w.sky) || (sunUp(PLACES[place].at) ? 'day' : 'night'),
    scene: (home, place = w.place(home)) => `${place}-${w.light(home, place)}`,
    frame(scene) { const [place, light] = scene.split('-'); return PLACES[place][light]; },
    homeOf: place => Object.keys(HOMES).find(h => HOMES[h].places.includes(place)),
    setSky(to) { w.sky = to; w.keep(); },
    flip() { const to = w.light(w.home) === 'day' ? 'night' : 'day'; w.sky = null; if (w.light(w.home) !== to) w.sky = to; w.keep(); },
    swap() { w.home = w.other; w.sky = null; w.keep(); },
    /** Stand in this place now, without making it a lasting choice. */
    turnTo(home, place) { shift[home] += HOMES[home].places.indexOf(place) - turn(home); w.keep(); },
    /** A lasting choice, or null to go back to a different place each visit. */
    pick(home, place) { if (!place && picks[home]) { const was = picks[home]; picks[home] = null; w.turnTo(home, was); } picks[home] = place; w.keep(); },
    keep() { write(() => localStorage, { home: w.home, visit, picks }); write(() => sessionStorage, { visit, sky: w.sky, shift }); w.dress(); },
    dress() {
      const set = (pre, home) => {
        const scene = w.scene(home), f = w.frame(scene);
        for (const [k, v] of [['art', `url(/worlds/${scene}-flat.png)`], ['ledge', `url(/worlds/${scene}-ledge.png)`], ['focus', f.focus], ['low', f.low], ['top', f.top]]) root.style.setProperty(`--${pre}${k}`, v);
        return scene;
      };
      Object.assign(root.dataset, { scene: set('', w.home), next: set('next-', w.other), place: w.place(w.home), nextplace: w.place(w.other), light: w.light(w.home), land: `${w.home}-${w.light(w.home)}`, nextland: `${w.other}-${w.light(w.other)}` });
    },
  };
  // For testing and for sharing a view: ?place=cove, ?home=halifax, ?sky=night, and ?there=riyadh for the Mac's screen.
  if (HOMES[asked.get('home')]) w.home = asked.get('home');
  for (const name of ['there', 'place']) { const place = asked.get(name); if (!PLACES[place]) continue; const home = w.homeOf(place); picks[home] = null; shift[home] = HOMES[home].places.indexOf(place) - turn(home) + shift[home]; if (name === 'place') w.home = home; }
  if (['day', 'night'].includes(asked.get('sky'))) w.sky = asked.get('sky');
  root.classList.replace('flat', 'js');
  // How much of the screen the browser's own bars leave. Measured once, because it changes while you scroll.
  const measure = () => {
    const ruler = root.appendChild(document.createElement('i')); ruler.style.cssText = 'position:absolute;visibility:hidden;height:100svh';
    const h = ruler.offsetHeight || innerHeight; ruler.remove();
    root.classList.toggle('short', innerWidth <= 760 && h > innerWidth && h < 840); root.classList.toggle('tiny', innerWidth <= 350 || h > innerWidth && h < 690 && innerWidth <= 760);
  };
  let across = innerWidth; measure();
  addEventListener('resize', () => { if (innerWidth !== across) { across = innerWidth; measure(); } });
  w.dress();
})();
