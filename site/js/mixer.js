// Relative levels in dB after mastering. Each pair is day, night.
// A shared layer keeps its playhead as the light, page or place changes.
const PLACES = {
  makkah:  { city: [-17, -22], air: [-20, -22] },
  jeddah:  { spray: [-20, -22], shore: [-19, -23] },
  riyadh:  { city: [-15, -19], roof: [-21, -23] },
  harbour: { shore: [-18, -20], roof: [-18, -21] },
  gardens: { air: [-17, -19], trees: [-20, null] },
  cove:    { surf: [-16, -19], air: [-23, -24] },
};
const FIRE = -19;
// [trim in dB, minimum interval in ms]. Remove a row to silence a cue.
const CUES = {
  board: [-15, 950],
  medal: [-17, 850],
  place: [-14, 500],
  window: [-14, 380],
};
const db = level => 10 ** (level / 20);
const smooth = value => {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
};

// Cross the head with the tail *after* decoding. Stay inside both ends to
// exclude codec padding even on decoders that don't read MP3 gapless tags.
function seam(buffer) {
  const pad = Math.round(buffer.sampleRate * .12), n = Math.round(buffer.sampleRate * 1.7);
  const end = buffer.length - pad;
  if (end < pad + 2 * n) throw new Error('Short ambience');
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const a = buffer.getChannelData(c);
    for (let i = 0; i < n; i++) {
      const angle = i / (n - 1) * Math.PI / 2;
      a[end - n + i] = a[end - n + i] * Math.cos(angle) + a[pad + i] * Math.sin(angle);
    }
  }
  return { buffer, start: (pad + n) / buffer.sampleRate, end: end / buffer.sampleRate };
}

export function createMixer(ctx) {
  const master = ctx.createGain(), ambient = ctx.createGain(), effects = ctx.createGain();
  master.gain.value = 0;
  ambient.connect(master); effects.connect(master); master.connect(ctx.destination);
  const ramp = (param, value, seconds) => {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setTargetAtTime(value, t, seconds);
  };
  const load = async (name, signal) => {
    const response = await fetch('/audio/' + name + '.mp3', { signal });
    if (!response.ok) throw new Error('Missing audio');
    return ctx.decodeAudioData(await response.arrayBuffer());
  };

  let playing = false, frame = 0, nextCue = 0, release;
  const strikes = new Set(), last = new Map(), samples = new Map();
  function cue({ detail: name }) {
    const settings = CUES[name], buffer = samples.get(name), now = performance.now();
    if (!playing || !settings || !buffer || ctx.state !== 'running' || strikes.size >= 2 ||
        now < nextCue || now < (last.get(name) || 0)) return;
    nextCue = now + 125;
    last.set(name, now + settings[1]);
    const hit = ctx.createBufferSource(), trim = ctx.createGain();
    hit.buffer = buffer;
    hit.playbackRate.value = .975 + Math.random() * .05;
    trim.gain.value = db(settings[0]);
    hit.connect(trim); trim.connect(effects);
    strikes.add(hit);
    hit.onended = () => { strikes.delete(hit); hit.disconnect(); trim.disconnect(); };
    hit.start();
  }

  // A layer owns its in-flight request, loop and fading tail. Keep no second
  // buffer cache. A brief reversal catches the same loop before retirement.
  const layers = new Map();
  function discard(name) {
    const entry = layers.get(name);
    clearTimeout(entry.timer);
    entry.request.abort();
    entry.source?.stop();
    entry.source?.disconnect();
    entry.filter?.disconnect();
    entry.gain.disconnect();
    layers.delete(name);
  }

  function layer(name) {
    const request = new AbortController(), gain = ctx.createGain();
    const entry = { request, gain, level: 0 };
    layers.set(name, entry);
    gain.gain.value = 0;
    // Skip places passed in a flick. Don't start a stale decode after leaving.
    entry.timer = setTimeout(async () => {
      try {
        const data = await load(name, request.signal);
        if (request.signal.aborted) return;
        const { buffer, start, end } = seam(data);
        const source = entry.source = ctx.createBufferSource();
        const filter = entry.filter = ctx.createBiquadFilter();
        filter.frequency.value = entry.cutoff;
        source.buffer = buffer;
        source.loop = true; source.loopStart = start; source.loopEnd = end;
        source.connect(filter); filter.connect(gain); gain.connect(ambient);
        source.start(0, start + Math.random() * (end - start));
        ramp(gain.gain, entry.level, .38);
      } catch { /* silent until this layer is requested on a later visit */ }
    }, 140);
    return entry;
  }

  function mix(wanted) {
    for (const [name, entry] of layers) {
      if (wanted.has(name)) continue;
      if (!entry.source) { discard(name); continue; }
      if (!entry.level) continue;
      entry.level = 0;
      ramp(entry.gain.gain, 0, .22);
      entry.timer = setTimeout(() => { discard(name); update(); }, 1750);
    }
    for (const [name, { level, cutoff }] of wanted) {
      if (layers.size >= 4 && !layers.has(name)) continue;
      const entry = layers.get(name) || layer(name);
      if (entry.source) {
        clearTimeout(entry.timer);
        if (entry.level !== level) ramp(entry.gain.gain, level, .22);
        if (entry.cutoff !== cutoff) ramp(entry.filter.frequency, cutoff, .4);
      }
      entry.level = level; entry.cutoff = cutoff;
    }
  }

  const root = document.documentElement;
  let view, fire, foot;
  function measure() {
    frame = 0;
    const wanted = new Map(), height = innerHeight;
    function paint(scene, amount) {
      if (amount < .015) return;
      const [place, light] = scene.split('-'), night = light === 'night';
      for (const [name, levels] of Object.entries(PLACES[place] || {})) {
        const trim = levels[+night];
        if (trim == null) continue;
        const level = db(trim) * amount;
        if (level > (wanted.get(name)?.level || 0)) wanted.set(name, { level, cutoff: night ? 3400 : 7200 });
      }
    }
    // Only the two full-size paintings count. The Mac has its own tour.
    if (view) paint(root.dataset.scene, smooth(view.getBoundingClientRect().bottom / height));
    if (foot) paint(root.dataset.next, smooth(1 - foot.getBoundingClientRect().top / height));
    if (fire) {
      const r = fire.getBoundingClientRect();
      const distance = Math.abs((r.top + r.bottom) / 2 - height * .55);
      const amount = smooth(1 - distance / (height * .51));
      if (r.width && r.right > 0 && r.left < innerWidth && amount > .015) {
        wanted.set('embers', { level: db(FIRE) * amount, cutoff: 5500 });
      }
    }
    mix(wanted);
  }
  function update() { if (playing && !frame) frame = requestAnimationFrame(measure); }
  const resize = new ResizeObserver(update);
  function locate() {
    view = document.querySelector('main .view');
    fire = document.querySelector('main .fire');
    foot = document.querySelector('.foot');
    resize.disconnect();
    for (const el of [view, fire, document.querySelector('main'), foot]) if (el) resize.observe(el);
    update();
  }
  const page = new MutationObserver(locate), sky = new MutationObserver(update);

  function play() {
    if (playing) return;
    playing = true;
    clearTimeout(release);
    ramp(master.gain, 1, .08);
    for (const name of Object.keys(CUES)) {
      if (!samples.has(name)) {
        samples.set(name, null);
        load(name).then(buffer => samples.set(name, buffer)).catch(() => samples.delete(name));
      }
    }
    document.addEventListener('sound-cue', cue);
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    page.observe(document.body, { childList: true });
    sky.observe(root, { attributes: true, attributeFilter: ['data-scene', 'data-next'] });
    locate();
  }
  function pause() {
    if (!playing) return;
    playing = false;
    ramp(master.gain, 0, .005);
    document.removeEventListener('sound-cue', cue);
    removeEventListener('scroll', update);
    removeEventListener('resize', update);
    page.disconnect(); sky.disconnect(); resize.disconnect();
    cancelAnimationFrame(frame); frame = 0;
    view = fire = foot = null;
    for (const hit of strikes) hit.stop(ctx.currentTime + .03);
    for (const [name, entry] of layers) if (!entry.source) discard(name);
    release = setTimeout(() => { for (const name of layers.keys()) discard(name); }, 3000);
  }
  return { play, pause };
}
