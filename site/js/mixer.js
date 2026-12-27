// [trim in dB, minimum interval in ms]. Remove a row to silence a cue.
const CUES = {
  button: [-21, 450],
  board: [-15, 950],
  medal: [-17, 850],
  place: [-14, 500],
  window: [-14, 380],
};
const db = level => 10 ** (level / 20);
export function createMixer(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const ramp = (param, value, seconds) => {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setTargetAtTime(value, t, seconds);
  };
  const load = async (name) => {
    const response = await fetch('/audio/' + name + '.mp3');
    if (!response.ok) throw new Error('Missing audio');
    return ctx.decodeAudioData(await response.arrayBuffer());
  };

  let playing = false, nextCue = 0;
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
    hit.connect(trim); trim.connect(master);
    strikes.add(hit);
    hit.onended = () => { strikes.delete(hit); hit.disconnect(); trim.disconnect(); };
    hit.start();
  }

  function play() {
    if (playing) return;
    playing = true;
    ramp(master.gain, 1, .08);
    for (const name of Object.keys(CUES)) {
      if (!samples.has(name)) {
        samples.set(name, null);
        load(name).then(buffer => samples.set(name, buffer)).catch(() => samples.delete(name));
      }
    }
    document.addEventListener('sound-cue', cue);
  }
  function pause() {
    if (!playing) return;
    playing = false;
    ramp(master.gain, 0, .005);
    document.removeEventListener('sound-cue', cue);
    for (const hit of strikes) hit.stop(ctx.currentTime + .018);
  }
  return { play, pause };
}
