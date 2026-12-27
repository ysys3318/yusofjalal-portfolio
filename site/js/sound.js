// Only deliberate effects open an audio session. Reading and scrolling stay silent.
const button = document.querySelector('.sound');
const Context = window.AudioContext || window.webkitAudioContext;
const key = 'two-homes-sound';
let enabled, context, mixer, loading, sleep, previousType, generation = 0;

function show(on) {
  enabled = on;
  button.setAttribute('aria-pressed', String(on));
  button.title = on ? 'Mute sound' : 'Enable sound';
}

function playback() {
  try {
    const session = navigator.audioSession;
    if (session && session.type !== 'playback') {
      previousType = session.type;
      session.type = 'playback';
    }
  } catch { /* Use the browser default where the mode is unavailable. */ }
}
function release() {
  if (previousType == null) return;
  try {
    if (navigator.audioSession.type === 'playback') navigator.audioSession.type = previousType;
  } catch { /* Session may already be inactive. */ }
  previousType = undefined;
}
function pause(delay = 45) {
  generation++;
  mixer?.pause();
  clearTimeout(sleep);
  sleep = setTimeout(() => {
    context?.suspend().catch(() => {});
    release();
  }, delay);
}

async function effect({ detail }) {
  if (!enabled || document.hidden) return;
  const token = generation, at = performance.now();
  clearTimeout(sleep);
  try {
    // Request media playback and resume synchronously in the originating gesture.
    playback();
    if (!context || context.state === 'closed') {
      context = new Context();
      mixer = loading = null;
    }
    const running = context.state === 'running' ? null : context.resume();
    sleep = setTimeout(() => pause(0), 1600);
    loading ||= import('./mixer.js').then(({ createMixer }) => createMixer(context));
    const [, output] = await Promise.all([running, loading]);
    if (token !== generation || !enabled || document.hidden) return;
    mixer = output;
    mixer.play();
    await mixer.cue(detail, at);
  } catch {
    if (token === generation) { loading = null; pause(); }
  }
}

if (Context && button) {
  try { show(localStorage.getItem(key) !== 'off'); } catch { show(true); }
  button.hidden = false;
  button.addEventListener('click', () => {
    show(!enabled);
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* this visit only */ }
    if (!enabled) pause();
  });
  document.addEventListener('sound-cue', effect);
  addEventListener('storage', event => {
    if (event.key !== key) return;
    show(event.newValue !== 'off');
    if (!enabled) pause();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(0); });
  addEventListener('pagehide', () => pause(0));
}
