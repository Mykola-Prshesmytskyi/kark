// Обгортка над Telegram Mini App. У звичайному браузері все працює без неї.
const T = window.Telegram?.WebApp;
export const inTg = !!T?.initData;
const has = v => { try { return inTg && T.isVersionAtLeast(v); } catch { return false; } };
const quiet = f => { try { return f(); } catch { /* стара версія Telegram */ } };

export function start(onBack, onSettings) {
  if (!inTg) return;
  quiet(() => T.ready());
  quiet(() => T.expand());
  if (has('6.1')) {
    quiet(() => T.setHeaderColor('#141412'));
    quiet(() => T.setBackgroundColor('#141412'));
    quiet(() => T.BackButton.onClick(onBack));
  }
  if (has('7.0')) { quiet(() => T.SettingsButton.show()); quiet(() => T.SettingsButton.onClick(onSettings)); }
  if (has('7.7')) quiet(() => T.disableVerticalSwipes());
  if (has('7.10')) quiet(() => T.setBottomBarColor('#0e0e0d'));
}

export const back = on => has('6.1') && quiet(() => on ? T.BackButton.show() : T.BackButton.hide());
export const guardClose = on => has('6.2') && quiet(() => on ? T.enableClosingConfirmation() : T.disableClosingConfirmation());

export function hit(kind = 'light') {
  if (has('6.1')) quiet(() => T.HapticFeedback.impactOccurred(kind));
}

// Сильний сигнал: три серії ударів, плюс звичайна вібрація на Android
export function ring() {
  for (let b = 0; b < 3; b++) for (let i = 0; i < 5; i++) setTimeout(() => hit('heavy'), b * 650 + i * 70);
  quiet(() => navigator.vibrate?.([450, 200, 450, 200, 450]));
}

export function confirmBox(text) {
  return new Promise(ok => {
    if (has('6.2')) { try { T.showConfirm(text, ok); return; } catch { /* вікно вже відкрите */ } }
    ok(window.confirm(text));
  });
}

export function openLink(url) {
  if (inTg) quiet(() => T.openLink(url)); else window.open(url, '_blank', 'noopener');
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* нижче запасний спосіб */ }
  const t = document.createElement('textarea');
  t.value = text; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t);
  t.focus(); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* не вийшло */ }
  t.remove(); return ok;
}

// Хмара Telegram: 1024 записи по 4096 символів
const call = (m, ...a) => new Promise((ok, no) => {
  const t = setTimeout(() => no(new Error('Telegram не відповідає')), 15000);
  T.CloudStorage[m](...a, (e, r) => { clearTimeout(t); e ? no(new Error(String(e))) : ok(r); });
});
export const cloud = has('6.9') ? {
  get: k => call('getItem', k), many: k => call('getItems', k),
  set: (k, v) => call('setItem', k, v), del: k => call('removeItems', k),
} : null;

// Не дає екрану згаснути під час тренування, де телефон це дозволяє
let lock = null, want = false;
export async function awake(on) {
  want = on;
  try {
    if (on && !lock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
      if (!want) lock?.release();
    } else if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (want) awake(true); });

// Каркання. Контекст треба розбудити дотиком, тому arm() викликається на кнопці.
let ctx;
export function arm() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'transient';
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* без звуку */ }
}
export function caw(times = 2) {
  if (!ctx) return;
  try {
    for (let n = 0; n < times; n++) {
      const t = ctx.currentTime + n * .55, o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(390, t + .36);
      m.frequency.value = 74; mg.gain.value = 190; m.connect(mg).connect(o.frequency);
      f.type = 'bandpass'; f.frequency.value = 1450; f.Q.value = 1.3;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9, t + .04); g.gain.setValueAtTime(.9, t + .2); g.gain.exponentialRampToValueAtTime(.0001, t + .4);
      o.connect(f).connect(g).connect(ctx.destination);
      o.start(t); m.start(t); o.stop(t + .42); m.stop(t + .42);
    }
  } catch { /* без звуку */ }
}
