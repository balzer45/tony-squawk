// Mobile "Make the game fullscreen" (Add to Home Screen / Install PWA) tutorial modal.
// Shows only on iPhone/iPad or Android when running inside a mobile browser (hidden on desktop and once installed).

let deferredPrompt = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });
}

/** Returns 'ios', 'android', or null (desktop / already running as an installed fullscreen web app). */
export function detectMobileInstallPlatform() {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return null;
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) return null;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return null;
}

const IOS_STEPS = [
  {
    title: '1. Open the Safari page menu',
    desc: 'At the bottom of Safari, tap the <b>page menu icon</b> on the left side of the address bar.',
    html: '<img src="data/install/ios-step-1.webp" alt="Tap the Safari page menu icon">',
  },
  {
    title: '2. Tap Share',
    desc: 'In the menu that pops up, tap <b>Share</b>.',
    html: '<img src="data/install/ios-step-2.webp" alt="Tap Share">',
  },
  {
    title: '3. Tap View More',
    desc: 'In the bottom-right corner of the Share sheet, tap <b>View More</b>.',
    html: '<img src="data/install/ios-step-3.webp" alt="Tap View More">',
  },
  {
    title: '4. Tap Add to Home Screen',
    desc: 'Scroll down if needed and tap <b>Add to Home Screen</b>.',
    html: '<img src="data/install/ios-step-4.webp" alt="Tap Add to Home Screen">',
  },
  {
    title: "5. Keep 'Open as Web App' on & tap Add",
    desc: 'Make sure <b>Open as Web App</b> is switched on, then tap <b>Add</b> in the top-right corner.',
    html: '<img src="data/install/ios-step-5.webp" alt="Tap Add in the top right">',
  },
  {
    title: '6. Open Tony Squawk from your Home Screen',
    desc: 'Tap the new <b>Tony Squawk</b> icon on your Home Screen — it now launches fullscreen with no browser bars!',
    html: '<img src="data/install/ios-step-6.webp" alt="Tap Tony Squawk on your Home Screen">',
  },
];

const ANDROID_STEPS = [
  {
    title: '1. Tap the Chrome menu (⋮)',
    desc: 'In the top-right corner of Chrome, tap the <b>three dots (⋮)</b> next to the address bar.',
    html: `<div class="ts-and-mock">
      <div class="ts-and-bar">
        <div class="ts-and-pill"><span>🔒</span><span>tony-squawk.pages.dev</span></div>
        <div class="ts-and-dots ts-glow">⋮</div>
      </div>
      <div class="ts-and-screen">
        <div class="ts-and-logo">Tony Squawk</div>
        <div class="ts-and-sub">Open in Chrome on Android</div>
      </div>
    </div>`,
  },
  {
    title: '2. Tap Add to Home screen (or Install app)',
    desc: 'In the Chrome menu, tap <b>Add to Home screen</b> or <b>Install app</b>.',
    html: `<div class="ts-and-mock" style="padding:10px 0 4px">
      <div class="ts-and-menu">
        <div class="ts-and-row dim"><span>☆</span><span>Bookmark</span></div>
        <div class="ts-and-row dim"><span>↗</span><span>Share…</span></div>
        <div class="ts-and-row ts-glow"><span>📲</span><b>Add to Home screen / Install app</b></div>
        <div class="ts-and-row dim"><span>🖥</span><span>Desktop site</span></div>
      </div>
    </div>`,
  },
  {
    title: '3. Tap Install',
    desc: 'When the confirmation pops up, tap <b>Install</b> to add Tony Squawk to your Home screen.',
    html: `<div class="ts-and-mock" style="padding:6px 0">
      <div class="ts-and-dialog">
        <div class="ts-and-dialog-top">
          <img src="data/install/app-icon.webp" alt="Tony Squawk icon">
          <div>
            <div style="font-size:16px;font-weight:700;color:#fff">Install app?</div>
            <div style="font-size:13px;color:#cac4d0">Tony Squawk · tony-squawk.pages.dev</div>
          </div>
        </div>
        <div class="ts-and-dialog-actions">
          <span class="ts-and-cancel">Cancel</span>
          <span class="ts-and-ok ts-glow">Install</span>
        </div>
      </div>
    </div>`,
  },
  {
    title: '4. Launch Tony Squawk fullscreen',
    desc: 'Tap the <b>Tony Squawk</b> icon on your Home screen — it opens completely fullscreen with no browser bars!',
    html: `<div class="ts-and-mock">
      <div class="ts-and-home">
        <div class="ts-and-app" style="opacity:.45"><div class="ts-and-ph"></div><span>Photos</span></div>
        <div class="ts-and-app ts-glow"><img src="data/install/app-icon.webp" alt="Tony Squawk"><b>Tony Squawk</b></div>
        <div class="ts-and-app" style="opacity:.45"><div class="ts-and-ph"></div><span>Maps</span></div>
      </div>
    </div>`,
  },
];

let styled = false;
function ensureStyles() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const s = document.createElement('style');
  s.id = 'install-guide-styles';
  s.textContent = `
#install-guide-modal{position:fixed;inset:0;z-index:60;background:rgba(12,4,22,.88);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:14px}
#install-guide-modal .ig-card{width:min(460px,100%);max-height:calc(100svh - 28px);display:flex;flex-direction:column;background:#2a0d3f;color:#fff3d1;border-radius:26px;overflow:hidden;box-shadow:0 0 0 5px #ffc61a,0 0 0 10px #ff2d86,0 20px 60px rgba(0,0,0,.75);text-align:left}
#install-guide-modal .ig-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px 12px;border-bottom:1px solid rgba(255,255,255,.09)}
#install-guide-modal .ig-head h2{margin:0;font-size:20px;color:#ffc61a;line-height:1.2}
#install-guide-modal .ig-badge{display:inline-block;margin-top:4px;padding:3px 10px;border-radius:999px;background:#5b2a7d;color:#ffc9e3;font-size:12px}
#install-guide-modal .ig-close{width:38px;height:38px;min-height:38px;padding:0;border:0;border-radius:50%;flex:none;background:#5b2a7d;color:#fff3d1;font-size:22px;line-height:1;text-align:center;cursor:pointer}
#install-guide-modal .ig-body{padding:14px 18px 12px;overflow-y:auto;flex:1}
#install-guide-modal .ig-pills{display:flex;gap:6px;margin-bottom:12px}
#install-guide-modal .ig-pills button{flex:1;height:7px;min-height:7px;padding:0;border:0;border-radius:999px;background:rgba(255,255,255,.16);cursor:pointer}
#install-guide-modal .ig-pills button.done{background:#12b5a6}
#install-guide-modal .ig-pills button.cur{background:#ffc61a}
#install-guide-modal .ig-title{margin:0 0 6px;font-size:17px;color:#fff3d1}
#install-guide-modal .ig-desc{margin:0 0 12px;font-size:14px;line-height:1.45;color:#ffc9e3}
#install-guide-modal .ig-desc b{color:#ffc61a}
#install-guide-modal .ig-shot{border-radius:16px;overflow:hidden;background:#0e0717;border:2px solid rgba(255,198,26,.35)}
#install-guide-modal .ig-shot img{display:block;width:100%;height:auto;max-height:44svh;object-fit:contain;background:#0b0512}
#install-guide-modal .ig-foot{display:flex;gap:10px;padding:12px 18px 16px;border-top:1px solid rgba(255,255,255,.09);background:rgba(24,8,40,.9)}
#install-guide-modal .ig-foot button{flex:1;min-height:44px;border:0;border-radius:15px;font:inherit;font-size:16px;text-align:center;cursor:pointer}
#install-guide-modal .ig-sec{background:#5b2a7d;color:#fff3d1}
#install-guide-modal .ig-pri{background:#ff2d86;color:#fff;font-weight:700}
#install-guide-modal .ig-install{width:100%;min-height:46px;margin-bottom:12px;border:0;border-radius:15px;background:linear-gradient(135deg,#ffc61a,#ff7a14);color:#2a0d3f;font:inherit;font-size:16px;font-weight:700;text-align:center;cursor:pointer}
.ts-and-mock{background:#1c1b1f;color:#e6e1e5;font-family:Roboto,system-ui,-apple-system,sans-serif;border-radius:14px;overflow:hidden;text-align:left}
.ts-and-bar{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#2b2930;border-bottom:1px solid #3c3a42}
.ts-and-pill{flex:1;display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;background:#1c1b1f;font-size:13px;color:#cac4d0}
.ts-and-dots{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:20px;font-weight:700;color:#e6e1e5}
.ts-glow{box-shadow:0 0 0 3px #ffc61a,0 0 14px #ff2d86;background:rgba(255,198,26,.16)!important}
.ts-and-screen{padding:20px 14px;text-align:center;background:radial-gradient(ellipse at center,#3b1359,#1b082b)}
.ts-and-logo{font-size:24px;font-weight:800;color:#ffc61a;text-shadow:0 3px 0 #ff2d86}
.ts-and-sub{margin-top:6px;font-size:12px;color:#ffc9e3;opacity:.85}
.ts-and-menu{margin:8px 10px 12px auto;width:min(255px,92%);background:#2f2d35;border-radius:14px;padding:6px 0;box-shadow:0 10px 26px rgba(0,0,0,.5)}
.ts-and-row{display:flex;align-items:center;gap:10px;padding:9px 12px;font-size:13.5px;color:#e6e1e5;border-radius:10px;margin:2px 6px}
.ts-and-row.dim{opacity:.55}
.ts-and-dialog{margin:14px;padding:16px;border-radius:18px;background:#2f2d35;box-shadow:0 10px 26px rgba(0,0,0,.5)}
.ts-and-dialog-top{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.ts-and-dialog-top img{width:46px!important;height:46px!important;border-radius:12px;background:transparent!important}
.ts-and-dialog-actions{display:flex;justify-content:flex-end;gap:10px}
.ts-and-cancel{padding:8px 12px;border-radius:999px;font-size:13.5px;color:#a8c7fa}
.ts-and-ok{padding:8px 18px;border-radius:999px;font-size:13.5px;font-weight:700;background:#a8c7fa;color:#062e6f}
.ts-and-home{padding:20px 14px;display:flex;justify-content:space-around;align-items:center;background:linear-gradient(160deg,#1b1530,#2a1040)}
.ts-and-app{display:grid;justify-items:center;gap:6px;font-size:12px;color:#fff;padding:8px 10px;border-radius:16px}
.ts-and-app img{width:54px!important;height:54px!important;border-radius:14px;background:transparent!important}
.ts-and-ph{width:54px;height:54px;border-radius:14px;background:rgba(255,255,255,.12)}
`;
  document.head.appendChild(s);
}

/** Opens the fullscreen install tutorial modal for 'ios' or 'android'. Returns a close() function. */
export function openInstallGuide(platform = detectMobileInstallPlatform() || 'ios') {
  if (typeof document === 'undefined') return () => {};
  ensureStyles();
  document.getElementById('install-guide-modal')?.remove();

  const steps = platform === 'android' ? ANDROID_STEPS : IOS_STEPS;
  let step = 0;

  const modal = document.createElement('div');
  modal.id = 'install-guide-modal';
  modal.innerHTML = `<div class="ig-card" role="dialog" aria-modal="true" aria-label="Make Tony Squawk Fullscreen">
    <div class="ig-head">
      <div><h2>Make Tony Squawk Fullscreen</h2><span class="ig-badge">${platform === 'android' ? 'Android · Chrome' : 'iPhone · Safari'}</span></div>
      <button type="button" class="ig-close" aria-label="Close">&times;</button>
    </div>
    <div class="ig-body">
      <div class="ig-onetap" hidden><button type="button" class="ig-install">Install Tony Squawk (1-Tap)</button></div>
      <div class="ig-pills"></div>
      <h3 class="ig-title"></h3>
      <p class="ig-desc"></p>
      <div class="ig-shot"></div>
    </div>
    <div class="ig-foot">
      <button type="button" class="ig-sec ig-prev">Back</button>
      <button type="button" class="ig-pri ig-next">Next</button>
    </div>
  </div>`;

  const pills = modal.querySelector('.ig-pills');
  const titleEl = modal.querySelector('.ig-title');
  const descEl = modal.querySelector('.ig-desc');
  const shotEl = modal.querySelector('.ig-shot');
  const prevBtn = modal.querySelector('.ig-prev');
  const nextBtn = modal.querySelector('.ig-next');
  const oneTapWrap = modal.querySelector('.ig-onetap');
  const oneTapBtn = modal.querySelector('.ig-install');

  function close() {
    removeEventListener('keydown', onKey, true);
    modal.remove();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
  }

  function render() {
    const s = steps[step];
    oneTapWrap.hidden = !(platform === 'android' && deferredPrompt);
    titleEl.textContent = s.title;
    descEl.innerHTML = s.desc;
    shotEl.innerHTML = s.html;
    pills.innerHTML = steps.map((_, i) => `<button type="button" class="${i < step ? 'done' : i === step ? 'cur' : ''}" data-step="${i}" aria-label="Step ${i + 1}"></button>`).join('');
    prevBtn.hidden = step === 0;
    nextBtn.textContent = step === steps.length - 1 ? 'Done' : 'Next';
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
    const p = e.target.closest?.('[data-step]');
    if (p) { step = +p.dataset.step; render(); }
  });
  modal.querySelector('.ig-close').addEventListener('click', close);
  prevBtn.addEventListener('click', () => { if (step > 0) { step--; render(); } });
  nextBtn.addEventListener('click', () => { if (step >= steps.length - 1) close(); else { step++; render(); } });
  oneTapBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    oneTapWrap.hidden = true;
    close();
  });

  addEventListener('keydown', onKey, true);
  document.body.appendChild(modal);
  render();
  return close;
}
