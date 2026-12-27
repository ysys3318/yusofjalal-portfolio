// Independent of main.js. No context, audio requests or scroll work until opt-in.
const button = document.querySelector('.sound');
const Context = window.AudioContext || window.webkitAudioContext;
const key = 'two-homes-sound';
let enabled = false, context, mixer, starting, sleep;

function show(on) {
  enabled = on;
  button.setAttribute('aria-pressed', String(on));
  button.title = on ? 'Mute sound' : 'Enable sound';
}

function pause() {
  mixer?.pause();
  clearTimeout(sleep);
  sleep = setTimeout(() => {
    if (context && (!enabled || document.hidden)) context.suspend().catch(() => {});
  }, 45);
}

function start() {
  if (!enabled || document.hidden) return;
  clearTimeout(sleep);
  try {
    if (!context || context.state === 'closed') {
      context = new Context();
      context.onstatechange = () => {
        if (context.state === 'running' && enabled && !document.hidden) mixer?.play();
        else mixer?.pause();
      };
    }
    // Safari needs resume inside the gesture, before the first asynchronous step.
    if (context.state !== 'running') context.resume().catch(() => {});
    if (mixer) {
      if (context.state === 'running') mixer.play();
    } else {
      starting ||= import('./mixer.js').then(({ createMixer }) => {
        if (!enabled) return;
        mixer = createMixer(context);
        if (!document.hidden && context.state === 'running') mixer.play();
      }).catch(() => { show(false); pause(); }).finally(() => { starting = null; });
    }
  } catch {
    show(false);
    button.hidden = true;
  }
}

if (Context && button) {
  try { show(localStorage.getItem(key) === 'on'); } catch { show(false); }
  button.hidden = false;
  button.addEventListener('click', () => {
    show(!enabled);
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* this visit only */ }
    if (enabled) start(); else pause();
  });
  // A remembered opt-in waits for a real gesture in this document. Never start
  // on hover, a timer, a storage event, or while someone is pressing mute.
  function unlock(event) {
    if (!enabled || context?.state === 'running' || !event.isTrusted || button.contains(event.target)) return;
    start();
  }
  document.addEventListener('click', unlock, true);
  document.addEventListener('keydown', unlock, true);
  addEventListener('storage', event => {
    if (event.key === key && event.newValue !== 'on') { show(false); pause(); }
  });
  const resume = () => { if (context && enabled) start(); };
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
  addEventListener('pagehide', pause);
  addEventListener('pageshow', resume);
}
