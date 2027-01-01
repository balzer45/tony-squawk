// Adaptive on-screen touch controller for phones/tablets when no hardware controller is connected.
// Automatically adapts its layout to racing, hangouts/open world, shooter (Beak Ops / Crib / Royale),
// and party minigames, and hides whenever a controller is connected, a menu/cutscene is open, or
// a mode has its own native touch HUD (such as Mingo Kingdom).
import { PHONE } from '../ui/phone.js';

const ALLOW_TOUCH = PHONE || new URLSearchParams(globalThis.location?.search ?? '').has('touch');

const CSS = `
#touch-pad{position:fixed;inset:0;z-index:4;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:system-ui,-apple-system,sans-serif}
#touch-pad[hidden]{display:none!important}
#touch-pad .tp-zone{position:absolute;touch-action:none;pointer-events:auto}
#touch-pad .tp-stick-zone{left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));width:176px;height:176px;display:grid;place-items:center}
#touch-pad .tp-stick-base{position:relative;width:124px;height:124px;border-radius:50%;background:rgba(20,9,34,.42);border:2px solid rgba(255,210,31,.42);box-shadow:0 4px 18px rgba(0,0,0,.35);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
#touch-pad .tp-stick-knob{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe478,#ff7eb6 72%,#8c2c7a);border:2px solid rgba(255,243,209,.85);box-shadow:0 3px 12px rgba(0,0,0,.45);transition:transform .04s linear}
#touch-pad .tp-look-zone{right:0;top:52px;bottom:0;width:54%;touch-action:none;pointer-events:auto;background:transparent}
#touch-pad .tp-top{position:absolute;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));display:flex;gap:8px;pointer-events:none;z-index:2}
#touch-pad .tp-pill{pointer-events:auto;touch-action:none;min-width:42px;height:36px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(255,210,31,.5);background:rgba(20,9,34,.62);color:#fff3d1;font-size:13px;font-weight:800;letter-spacing:.02em;display:grid;place-items:center;box-shadow:0 2px 10px rgba(0,0,0,.35);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
#touch-pad .tp-pill.on,#touch-pad .tp-pill.down{background:rgba(255,210,31,.9);color:#20092e;border-color:#fff3d1}
#touch-pad .tp-cluster{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:grid;gap:10px;pointer-events:none;z-index:2}
#touch-pad .tp-cluster.race{grid-template-columns:66px 76px;grid-template-rows:58px 74px;align-items:end;justify-items:center}
#touch-pad .tp-cluster.hang{grid-template-columns:64px 72px;grid-template-rows:58px 66px 66px;align-items:center;justify-items:center}
#touch-pad .tp-cluster.shooter{grid-template-columns:62px 64px 74px;grid-template-rows:58px 70px;align-items:center;justify-items:center}
#touch-pad .tp-cluster.party{grid-template-columns:66px 72px;grid-template-rows:62px 68px;align-items:center;justify-items:center}
#touch-pad .tp-btn{pointer-events:auto;touch-action:none;width:62px;height:62px;border-radius:50%;border:2px solid rgba(255,243,209,.55);background:rgba(26,11,44,.62);color:#fff3d1;font-size:12px;font-weight:800;line-height:1.05;text-align:center;display:grid;place-items:center;padding:4px;box-shadow:0 4px 14px rgba(0,0,0,.4);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
#touch-pad .tp-btn.big{width:74px;height:74px;font-size:14px}
#touch-pad .tp-btn.gold{border-color:#ffd21f;background:rgba(255,210,31,.26);color:#ffe985}
#touch-pad .tp-btn.hot{border-color:#ff6b9d;background:rgba(255,79,139,.34);color:#ffe1ee}
#touch-pad .tp-btn.cool{border-color:#6de6ff;background:rgba(66,204,255,.24);color:#dff8ff}
#touch-pad .tp-btn.down{transform:scale(.92);background:rgba(255,210,31,.92);color:#20092e;border-color:#fff}
@media (max-height:420px){
  #touch-pad .tp-stick-zone{width:152px;height:152px}
  #touch-pad .tp-stick-base{width:110px;height:110px}
  #touch-pad .tp-btn{width:56px;height:56px;font-size:11px}
  #touch-pad .tp-btn.big{width:68px;height:68px;font-size:13px}
}
`;

const LAYOUT = {
  race: {
    look: false,
    top: [
      { id: 'autoGas', label: 'Auto Gas', toggle: true },
      { id: 'cam', label: 'Cam', edge: 'camera' },
      { id: 'reset', label: 'Reset', edge: 'reset' },
      { id: 'pause', label: '❚❚', edge: 'pause' },
    ],
    buttons: [
      { id: 'nitro', label: 'Nitro', cls: 'gold', hold: ['boost', 'jump'] },
      { id: 'drift', label: 'Drift', cls: 'cool big', hold: ['drift', 'r1', 'circle'] },
      { id: 'brake', label: 'Brake', cls: 'hot', hold: ['brakeBtn', 'l2'] },
      { id: 'gas', label: 'Gas', cls: 'gold big', hold: ['gasBtn', 'r2'] },
    ],
  },
  hang: {
    look: true,
    top: [
      { id: 'map', label: 'Map', hold: ['map'] },
      { id: 'pause', label: '❚❚', edge: 'pause' },
    ],
    buttons: [
      { id: 'mode', label: 'Mode', cls: 'cool', hold: ['tri'] },
      { id: 'hit', label: 'Action', cls: 'hot', hold: ['fire', 'r2'] },
      { id: 'dash', label: 'Dash', cls: '', hold: ['dash', 'circle', 'r1'] },
      { id: 'jump', label: 'Jump', cls: '', hold: ['jump'] },
      { id: 'use', label: 'Use / Talk', cls: 'gold big', hold: ['sq'] },
    ],
  },
  shooter: {
    look: true,
    top: [
      { id: 'swap', label: 'Swap', hold: ['tri'] },
      { id: 'pause', label: '❚❚', edge: 'pause' },
    ],
    buttons: [
      { id: 'streak', label: 'Streak', cls: 'cool', hold: ['l1'] },
      { id: 'reload', label: 'Reload', cls: '', hold: ['sq'] },
      { id: 'aim', label: 'Aim', cls: 'cool', hold: ['l2'] },
      { id: 'crouch', label: 'Dash', cls: '', hold: ['dash', 'circle', 'r1'] },
      { id: 'jump', label: 'Jump', cls: '', hold: ['jump'] },
      { id: 'fire', label: 'Fire', cls: 'hot big', hold: ['fire', 'r2'] },
    ],
  },
  party: {
    look: false,
    top: [
      { id: 'view', label: 'View', edge: 'view' },
      { id: 'pause', label: '❚❚', edge: 'pause' },
    ],
    buttons: [
      { id: 'alt', label: 'Alt', cls: 'cool', hold: ['tri', 'l2'] },
      { id: 'action', label: 'Action', cls: 'hot big', hold: ['fire', 'sq', 'r2'] },
      { id: 'dash', label: 'Dash', cls: '', hold: ['dash', 'circle', 'r1'] },
      { id: 'jump', label: 'Jump', cls: 'gold big', hold: ['jump'] },
    ],
  },
};

export function createTouchPad() {
  if (!ALLOW_TOUCH || typeof document === 'undefined') {
    return { update() {}, hide() {} };
  }

  if (!document.getElementById('touch-pad-style')) {
    const st = document.createElement('style');
    st.id = 'touch-pad-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  const root = document.createElement('div');
  root.id = 'touch-pad';
  root.hidden = true;
  document.body.appendChild(root);

  let mode = null;
  let autoGas = true;

  // Virtual stick state
  let stickId = null;
  let stickX = 0;
  let stickY = 0;
  let stickCx = 0;
  let stickCy = 0;
  let stickKnob = null;
  const STICK_R = 46;

  // Right-side drag-to-look / aim state
  let lookId = null;
  let lookLastX = 0;
  let lookLastY = 0;
  let lookDx = 0;
  let lookDy = 0;

  // Held keys -> Set of active pointerIds
  const held = new Map();
  // One-frame edges
  const edges = { camera: false, reset: false, view: false, pause: false };

  const isHeld = (k) => (held.get(k)?.size ?? 0) > 0;

  function releaseAll() {
    stickId = null;
    stickX = 0;
    stickY = 0;
    if (stickKnob) stickKnob.style.transform = 'translate3d(0,0,0)';
    lookId = null;
    lookDx = 0;
    lookDy = 0;
    held.clear();
    edges.camera = edges.reset = edges.view = edges.pause = false;
    root.querySelectorAll('.down').forEach((el) => el.classList.remove('down'));
  }

  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  function bindStick(zone, base, knob) {
    stickKnob = knob;
    const move = (e) => {
      const dx = e.clientX - stickCx;
      const dy = e.clientY - stickCy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, STICK_R);
      const ang = dist > 0 ? Math.atan2(dy, dx) : 0;
      const px = Math.cos(ang) * clamped;
      const py = Math.sin(ang) * clamped;
      knob.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
      const norm = clamped / STICK_R;
      if (norm < 0.08) {
        stickX = 0;
        stickY = 0;
      } else {
        const mag = (norm - 0.08) / 0.92;
        stickX = Math.cos(ang) * mag;
        stickY = Math.sin(ang) * mag;
      }
    };

    zone.addEventListener('pointerdown', (e) => {
      if (stickId !== null) return;
      e.preventDefault();
      stickId = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch { /* ok */ }
      const r = base.getBoundingClientRect();
      stickCx = r.left + r.width / 2;
      stickCy = r.top + r.height / 2;
      move(e);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickId) return;
      e.preventDefault();
      move(e);
    });
    const end = (e) => {
      if (e.pointerId !== stickId) return;
      stickId = null;
      stickX = 0;
      stickY = 0;
      knob.style.transform = 'translate3d(0,0,0)';
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  function bindLook(zone) {
    zone.addEventListener('pointerdown', (e) => {
      if (lookId !== null) return;
      e.preventDefault();
      lookId = e.pointerId;
      lookLastX = e.clientX;
      lookLastY = e.clientY;
      try { zone.setPointerCapture(e.pointerId); } catch { /* ok */ }
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lookId) return;
      e.preventDefault();
      lookDx += e.clientX - lookLastX;
      lookDy += e.clientY - lookLastY;
      lookLastX = e.clientX;
      lookLastY = e.clientY;
    });
    const end = (e) => {
      if (e.pointerId !== lookId) return;
      lookId = null;
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  function bindButton(el, spec) {
    const downIds = new Set();
    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (spec.toggle && spec.id === 'autoGas') {
        autoGas = !autoGas;
        el.classList.toggle('on', autoGas);
        el.textContent = autoGas ? 'Auto Gas' : 'Manual Gas';
        return;
      }
      if (spec.edge) {
        edges[spec.edge] = true;
        el.classList.add('down');
        setTimeout(() => el.classList.remove('down'), 120);
        return;
      }
      downIds.add(e.pointerId);
      el.classList.add('down');
      try { el.setPointerCapture(e.pointerId); } catch { /* ok */ }
      for (const k of spec.hold ?? []) {
        let s = held.get(k);
        if (!s) held.set(k, (s = new Set()));
        s.add(e.pointerId);
      }
    };
    const release = (e) => {
      if (!downIds.delete(e.pointerId)) return;
      if (!downIds.size) el.classList.remove('down');
      for (const k of spec.hold ?? []) held.get(k)?.delete(e.pointerId);
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  function build(nextMode) {
    releaseAll();
    mode = nextMode;
    root.innerHTML = '';
    const spec = LAYOUT[nextMode];
    if (!spec) return;

    if (spec.look) {
      const lookZone = document.createElement('div');
      lookZone.className = 'tp-look-zone';
      bindLook(lookZone);
      root.appendChild(lookZone);
    }

    const stickZone = document.createElement('div');
    stickZone.className = 'tp-zone tp-stick-zone';
    const base = document.createElement('div');
    base.className = 'tp-stick-base';
    const knob = document.createElement('div');
    knob.className = 'tp-stick-knob';
    base.appendChild(knob);
    stickZone.appendChild(base);
    bindStick(stickZone, base, knob);
    root.appendChild(stickZone);

    const top = document.createElement('div');
    top.className = 'tp-top';
    for (const item of spec.top) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tp-pill${item.toggle && autoGas ? ' on' : ''}`;
      b.textContent = item.toggle ? (autoGas ? 'Auto Gas' : 'Manual Gas') : item.label;
      bindButton(b, item);
      top.appendChild(b);
    }
    root.appendChild(top);

    const cluster = document.createElement('div');
    cluster.className = `tp-cluster ${nextMode}`;
    for (const item of spec.buttons) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tp-btn ${item.cls ?? ''}`.trim();
      b.textContent = item.label;
      bindButton(b, item);
      cluster.appendChild(b);
    }
    root.appendChild(cluster);
  }

  function hide() {
    if (!root.hidden) {
      root.hidden = true;
      releaseAll();
    }
  }

  /**
   * Sync visibility and layout for the current frame, and merge touch input into polled.players[0] / polled.menu.
   * @param {string|null} nextMode 'race' | 'hang' | 'shooter' | 'party' | null
   * @param {{ players: object[], menu: object }} polled
   */
  function update(nextMode, polled) {
    if (!nextMode) {
      hide();
      return;
    }
    if (nextMode !== mode) build(nextMode);
    if (root.hidden) root.hidden = false;

    const p = polled.players[0];
    if (!p) return;

    // Pause edge
    if (edges.pause) {
      polled.menu.pause = true;
      edges.pause = false;
    }

    // One-frame utility edges
    if (edges.camera) { p.camera = true; edges.camera = false; }
    if (edges.reset) { p.reset = true; edges.reset = false; }
    if (edges.view) { p.view = true; edges.view = false; }

    // Stick axes
    if (Math.abs(stickX) > 0.001 || Math.abs(stickY) > 0.001) {
      p.analog = true;
      if (Math.abs(stickX) > Math.abs(p.steer ?? 0)) p.steer = stickX;
      if (Math.abs(stickX) > Math.abs(p.mx ?? 0)) p.mx = stickX;
      if (Math.abs(-stickY) > Math.abs(p.my ?? 0)) p.my = -stickY;
      // Pushing stick forward/up (stickY < 0) pitches nose down (pitch > 0), matching InputManager
      if (Math.abs(-stickY) > Math.abs(p.pitch ?? 0)) p.pitch = -stickY;
    }

    // Drag-to-look / aim deltas converted into right-stick axes
    if (lookDx !== 0 || lookDy !== 0) {
      const sens = mode === 'shooter' ? 0.055 : 0.045;
      const ax = Math.max(-1, Math.min(1, lookDx * sens));
      const ay = Math.max(-1, Math.min(1, -lookDy * sens));
      if (Math.abs(ax) > Math.abs(p.ax ?? 0)) p.ax = ax;
      if (Math.abs(ay) > Math.abs(p.ay ?? 0)) p.ay = ay;
      lookDx = 0;
      lookDy = 0;
    }

    // Mode-specific throttle/brake
    if (mode === 'race') {
      const braking = isHeld('brakeBtn');
      const gassing = isHeld('gasBtn') || (autoGas && !braking);
      if (gassing) p.throttle = Math.max(p.throttle ?? 0, 1);
      if (braking) p.brake = Math.max(p.brake ?? 0, 1);
    } else if (mode === 'party' || mode === 'hang') {
      if (stickY < -0.15) p.throttle = Math.max(p.throttle ?? 0, Math.min(1, (-stickY - 0.15) / 0.85));
      if (stickY > 0.25) p.brake = Math.max(p.brake ?? 0, Math.min(1, (stickY - 0.25) / 0.75));
    }

    // Held digital buttons
    for (const k of ['drift', 'boost', 'jump', 'dash', 'fire', 'circle', 'sq', 'tri', 'l1', 'l2', 'r1', 'r2', 'map']) {
      if (isHeld(k)) p[k] = true;
    }
  }

  return { update, hide };
}
