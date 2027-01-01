// Time controls and increment clock for Chess matching Lichess speed classification:
// estimated duration = initialSeconds + 40 * incrementSeconds.
export function classifyTimeControl(baseMs, incMs = 0) {
  if (!baseMs || baseMs <= 0) return 'Unlimited';
  const est = baseMs / 1000 + 40 * (incMs / 1000);
  if (est <= 29) return 'UltraBullet';
  if (est <= 179) return 'Bullet';
  if (est <= 479) return 'Blitz';
  if (est <= 1499) return 'Rapid';
  return 'Classical';
}

/** Build a custom time control object from minutes and increment seconds. */
export function makeCustomControl(minutes, incSec = 0) {
  const m = Math.max(0, Math.min(180, Number(minutes) || 0));
  const inc = Math.max(0, Math.min(180, Math.round(Number(incSec) || 0)));
  if (m === 0 && inc === 0) return { id: 'unlimited', label: 'Unlimited', base: 0, inc: 0 };
  const base = Math.round(m * 60000);
  const incMs = inc * 1000;
  const kind = classifyTimeControl(base, incMs);
  const mLabel = m === 0.5 ? '½' : m === 0.25 ? '¼' : String(m);
  return { id: `custom-${m}+${inc}`, label: `${kind} · ${mLabel}+${inc}`, base, inc: incMs };
}

export const TIME_CONTROLS = [
  { id: 'unlimited', label: 'Unlimited', base: 0, inc: 0 },
  { id: '0.5+0', label: 'Bullet · ½+0', base: 30000, inc: 0 },
  { id: '1+0', label: 'Bullet · 1+0', base: 60000, inc: 0 },
  { id: '2+1', label: 'Bullet · 2+1', base: 120000, inc: 1000 },
  { id: '3+0', label: 'Blitz · 3+0', base: 180000, inc: 0 },
  { id: '3+2', label: 'Blitz · 3+2', base: 180000, inc: 2000 },
  { id: '5+0', label: 'Blitz · 5+0', base: 300000, inc: 0 },
  { id: '5+3', label: 'Blitz · 5+3', base: 300000, inc: 3000 },
  { id: '10+0', label: 'Rapid · 10+0', base: 600000, inc: 0 },
  { id: '10+5', label: 'Rapid · 10+5', base: 600000, inc: 5000 },
  { id: '15+10', label: 'Rapid · 15+10', base: 900000, inc: 10000 },
  { id: '30+0', label: 'Classical · 30+0', base: 1800000, inc: 0 },
  { id: '30+20', label: 'Classical · 30+20', base: 1800000, inc: 20000 },
];

export const LOW_TIME_MS = 10000;

export function formatClock(ms) {
  if (!Number.isFinite(ms)) return '∞';
  const clamped = Math.max(0, ms);
  if (clamped < LOW_TIME_MS && clamped > 0) {
    const tenths = Math.floor(clamped / 100);
    const sec = Math.floor(tenths / 10);
    return `0:${String(sec).padStart(2, '0')}.${tenths % 10}`;
  }
  const totalSec = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export class Clock {
  constructor(control = TIME_CONTROLS[0]) {
    this.control = typeof control === 'string'
      ? (TIME_CONTROLS.find((c) => c.id === control) || TIME_CONTROLS[0])
      : control;
    this.reset();
  }
  get active() { return this.control.base > 0; }
  reset() {
    const base = this.control.base;
    this.time = { w: base, b: base };
    this.turn = 'w';
    this.started = false;
    this.paused = false;
    this.flagged = null;
    this.lowWarned = { w: false, b: false };
  }
  press(nextTurn) {
    if (!this.active || this.flagged) { this.turn = nextTurn; return; }
    if (this.started && this.turn !== nextTurn) {
      this.time[this.turn] += this.control.inc;
    }
    this.started = true;
    this.paused = false;
    this.turn = nextTurn;
  }
  pause() { this.paused = true; }
  resume() { this.paused = false; }
  isLow(color) { return this.active && this.time[color] > 0 && this.time[color] <= LOW_TIME_MS; }
  /** Advances the active side's clock by dtMs. Returns { flagged, low } event flags. */
  tick(dtMs) {
    const ev = { flagged: null, low: null };
    if (!this.active || !this.started || this.paused || this.flagged || dtMs <= 0) return ev;
    const c = this.turn;
    const before = this.time[c];
    this.time[c] = Math.max(0, before - dtMs);
    if (this.time[c] === 0) {
      this.flagged = c;
      ev.flagged = c;
    } else if (!this.lowWarned[c] && this.time[c] <= LOW_TIME_MS) {
      this.lowWarned[c] = true;
      ev.low = c;
    }
    return ev;
  }
  format(color) { return this.active ? formatClock(this.time[color]) : '∞'; }
}
