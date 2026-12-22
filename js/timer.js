// Pause, Signalton, Vibration, Bildschirm wach halten.
// Die Pause speichert ihren Endzeitpunkt. So stimmt sie auch nach einem App-Wechsel.
import { S } from './state.js';
const KEY = 'recomp12-rest';
let ctx = null, lock = null, want = false;

// Muss aus einem Tippen heraus laufen, sonst bleibt der Ton auf dem Handy stumm
export function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // eigene Musik läuft weiter
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
export function beep(n = 2, f = 880) {
  navigator.vibrate?.(n > 1 ? [220, 110, 220] : 90);
  if (!S.set.sound || !ctx) return;
  try {
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.24;
      o.frequency.value = f; o.connect(g).connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.start(t); o.stop(t + 0.22);
    }
  } catch { /* Ton ist nur ein Extra */ }
}

let rest = null;
try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.end > Date.now() && r.dur > 0) rest = r; } catch { /* keine Pause offen */ }
const keep = () => { try { rest ? localStorage.setItem(KEY, JSON.stringify(rest)) : localStorage.removeItem(KEY); } catch { /* egal */ } };
export const getRest = () => rest;
export const restLeft = () => (rest ? (rest.end - Date.now()) / 1000 : 0);
export function startRest(sec, k) { rest = sec > 0 ? { end: Date.now() + sec * 1000, dur: sec, k } : null; keep(); }
export function addRest(sec) { if (!rest) return; rest.end += sec * 1000; rest.dur = Math.max(rest.dur + sec, 1); if (rest.end <= Date.now()) rest = null; keep(); }
export function stopRest() { rest = null; keep(); }

export async function awake(on) {
  want = on;
  try {
    if (on && !lock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock?.request('screen') ?? null;
      lock?.addEventListener('release', () => { lock = null; });
      if (!want) { lock?.release(); }
    } else if (!on && lock) await lock.release();
  } catch { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && want) { lock = null; awake(true); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); } });
