import { Match, uci } from './rules.js';
import { Engine } from './engine.js';
import { Clock, TIME_CONTROLS, makeCustomControl } from './clocks.js';
import { BADGES, evalBarPercent, evalGraphSVG, formatWhiteEval, reviewMatch } from './review.js';
import { BOT_PERSONALITIES, botLine } from './bots.js';
import { lookupOpening } from './openings.js';
import { PUZZLES } from './puzzles.js';
import { arrowSVG, bindBoard, boardHTML, capturesHTML, paint, piece } from './board.js';
import { style } from './style.js';

export const BOT_LEVELS = BOT_PERSONALITIES;

/** Full Lichess online rules & board defaults (with 3D flamingo board enabled by default). */
export const DEFAULT_PREFS = {
  is3d: true,
  coords: 'inside',       // 'inside' | 'outside' | 'off'
  showLegal: true,
  showLast: true,
  autoQueen: 'premove',   // 'never' | 'premove' | 'always'
  sound: true,
  confirm: true,
  side: 'r',              // 'r' Random (Lichess default) | 'w' | 'b'
  takebacks: 'casual',    // 'allowed' | 'casual' | 'never'
  autoClaimDraw: 'lt30',  // 'never' | 'lt30' | 'always'
  castling: 'both',       // 'both' | 'king2' | 'rook'
  inputMode: 'both',      // 'both' | 'click' | 'drag'
  premove: true,
  customMin: 0,
  customInc: 0,
};

const PREFS_KEY = 'tony-chess-prefs';
function loadPrefs() {
  try {
    const raw = globalThis.localStorage?.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    // Migrate older boolean coords/autoQueen smoothly.
    if (typeof parsed.coords === 'boolean') parsed.coords = parsed.coords ? 'inside' : 'off';
    if (typeof parsed.autoQueen === 'boolean') parsed.autoQueen = parsed.autoQueen ? 'always' : 'premove';
    return { ...DEFAULT_PREFS, ...parsed };
  } catch { return { ...DEFAULT_PREFS }; }
}
function savePrefs(p) {
  try { globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify(p)); } catch {}
}

const SIDES = [['r', 'Random'], ['w', 'White'], ['b', 'Black']];
const COORD_OPTS = [['inside', 'Inside'], ['outside', 'Outside'], ['off', 'Off']];
const QUEEN_OPTS = [['never', 'Never'], ['premove', 'When premoving'], ['always', 'Always']];
const TAKEBACK_OPTS = [['allowed', 'Always allowed'], ['casual', 'Casual / vs bot'], ['never', 'Never']];
const DRAW_OPTS = [['never', 'Never'], ['lt30', 'When time < 30s'], ['always', 'Always']];
const CASTLE_OPTS = [['both', 'Both methods'], ['king2', 'Move king 2 squares'], ['rook', 'Move king onto rook']];
const INPUT_OPTS = [['both', 'Click or drag'], ['click', 'Click only'], ['drag', 'Drag only']];

const nextOpt = (list, cur) => list[(list.findIndex(([k]) => k === cur) + 1) % list.length][0];
const labelOpt = (list, cur) => (list.find(([k]) => k === cur) || list[0])[1];

function escHTML(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildViewMatch(match, ply) {
  const vm = new Match(match.start);
  for (let i = 0; i < ply && i < match.moves.length; i++) vm.play(uci(match.moves[i]));
  return vm;
}

export function openChess({ panel, show, btn, audio }, game, back, rivals = true) {
  const prefs = loadPrefs();
  let lagoon = false, sideChoice = SIDES.some(([k]) => k === prefs.side) ? prefs.side : 'r';
  let botIdx = 3, tcIdx = 0; // Default: Level 4 (~1500) & Unlimited
  let puzzleIdx = 0, puzzleStreak = 0, puzzleSolved = 0;
  const theme = () => lagoon ? 'Lagoon' : 'Sunset';
  const sideLabel = () => labelOpt(SIDES, sideChoice);
  const level = () => BOT_PERSONALITIES[botIdx];
  const tc = () => (prefs.customMin > 0 || prefs.customInc > 0)
    ? makeCustomControl(prefs.customMin, prefs.customInc)
    : TIME_CONTROLS[tcIdx];
  const playSfx = (name) => { if (prefs.sound) audio.ui(true, name); };
  const setPref = (key, val) => { prefs[key] = val; savePrefs(prefs); };

  const setup = () => show(() => {
    const b = level();
    return [`<section class="card mid tall"><h2>${game.name}</h2>
    <p>${game.blurb}</p><div style="display:flex;max-width:264px;margin:12px auto;border-radius:8px;overflow:hidden">${[...'rnbqkp'].map((type,i) =>
      '<div style="width:16.66%;background:' + ((i%2) ? (lagoon?'#478789':'#b16752') : (lagoon?'#d8edda':'#f9ddb2')) + '">' + piece({type,color:i%2?'w':'b'}) + '</div>').join('')}</div>
    <div class="stack">${rivals ? btn(`Play ${b.name} (${b.short} · ${b.elo})`, 'bot', undefined, 'main') : '<p>Turn on computer rivals in Party to play a bot.</p>'}
    ${btn('Two players · local', 'local', undefined, 'alt')}
    ${btn(`Tactical puzzles (${puzzleSolved} solved)`, 'puzzles', undefined, 'alt')}
    ${rivals ? btn(`Strength · ${b.short} (${b.name})`, 'level') : ''}
    ${rivals ? btn('Your side · ' + sideLabel(), 'side') : ''}
    ${btn('Time control · ' + tc().label, 'clock')}
    ${btn('View · ' + (prefs.is3d ? '3D' : '2D'), 'view')}
    ${btn('Board · ' + theme(), 'theme')}
    ${btn('Rules & board settings (Lichess)', 'settings')}</div>
    ${rivals ? `<p style="font-size:13px;opacity:.85">${escHTML(b.blurb)}</p>` : ''}
    <ul>${game.how.map(t=>'<li>'+t+'</li>').join('')}</ul>${btn('Back','back')}</section>`,
    {
      bot: () => start(true),
      local: () => start(false),
      puzzles: () => startPuzzle(puzzleIdx),
      level: () => { botIdx = (botIdx + 1) % BOT_PERSONALITIES.length; setup(); },
      side: () => { sideChoice = nextOpt(SIDES, sideChoice); setPref('side', sideChoice); setup(); },
      clock: () => { setPref('customMin', 0); setPref('customInc', 0); tcIdx = (tcIdx + 1) % TIME_CONTROLS.length; setup(); },
      view: () => { setPref('is3d', !prefs.is3d); setup(); },
      theme: () => { lagoon = !lagoon; setup(); },
      settings: () => openSettings(setup),
      back
    }];
  }, 'chessSetup');

  function openSettings(returnTo) {
    show(() => [`<section class="card mid tall"><h2>Lichess rules &amp; board settings</h2>
      <div class="customClock">
        <label>Custom min <input id="ccMin" type="number" min="0" max="180" step="0.5" value="${prefs.customMin}"></label>
        <label>+ sec <input id="ccInc" type="number" min="0" max="180" step="1" value="${prefs.customInc}"></label>
        ${btn('Apply', 'applyClock')}
      </div>
      <div class="stack">
        ${btn('View · ' + (prefs.is3d ? '3D flamingo board' : '2D flat board'), 'is3d')}
        ${btn('Coordinates · ' + labelOpt(COORD_OPTS, prefs.coords), 'coords')}
        ${btn('Legal move dots · ' + (prefs.showLegal ? 'On' : 'Off'), 'showLegal')}
        ${btn('Last move highlight · ' + (prefs.showLast ? 'On' : 'Off'), 'showLast')}
        ${btn('Input method · ' + labelOpt(INPUT_OPTS, prefs.inputMode), 'inputMode')}
        ${btn('Castling · ' + labelOpt(CASTLE_OPTS, prefs.castling), 'castling')}
        ${btn('Premoves · ' + (prefs.premove ? 'On' : 'Off'), 'premove')}
        ${btn('Auto-queen · ' + labelOpt(QUEEN_OPTS, prefs.autoQueen), 'autoQueen')}
        ${btn('Takebacks · ' + labelOpt(TAKEBACK_OPTS, prefs.takebacks), 'takebacks')}
        ${btn('Auto-claim draw · ' + labelOpt(DRAW_OPTS, prefs.autoClaimDraw), 'autoClaimDraw')}
        ${btn('Confirm resign/draw · ' + (prefs.confirm ? 'On' : 'Off'), 'confirm')}
        ${btn('Sound · ' + (prefs.sound ? 'On' : 'Off'), 'sound')}
        ${btn('Reset to Lichess defaults', 'reset')}
      </div>${btn('Done', 'done', undefined, 'main')}</section>`,
    {
      applyClock: () => {
        const m = Number(panel.querySelector('#ccMin')?.value || 0);
        const i = Number(panel.querySelector('#ccInc')?.value || 0);
        setPref('customMin', Math.max(0, Math.min(180, m)));
        setPref('customInc', Math.max(0, Math.min(180, Math.round(i))));
        openSettings(returnTo);
      },
      is3d: () => { setPref('is3d', !prefs.is3d); openSettings(returnTo); },
      coords: () => { setPref('coords', nextOpt(COORD_OPTS, prefs.coords)); openSettings(returnTo); },
      showLegal: () => { setPref('showLegal', !prefs.showLegal); openSettings(returnTo); },
      showLast: () => { setPref('showLast', !prefs.showLast); openSettings(returnTo); },
      inputMode: () => { setPref('inputMode', nextOpt(INPUT_OPTS, prefs.inputMode)); openSettings(returnTo); },
      castling: () => { setPref('castling', nextOpt(CASTLE_OPTS, prefs.castling)); openSettings(returnTo); },
      premove: () => { setPref('premove', !prefs.premove); openSettings(returnTo); },
      autoQueen: () => { setPref('autoQueen', nextOpt(QUEEN_OPTS, prefs.autoQueen)); openSettings(returnTo); },
      takebacks: () => { setPref('takebacks', nextOpt(TAKEBACK_OPTS, prefs.takebacks)); openSettings(returnTo); },
      autoClaimDraw: () => { setPref('autoClaimDraw', nextOpt(DRAW_OPTS, prefs.autoClaimDraw)); openSettings(returnTo); },
      confirm: () => { setPref('confirm', !prefs.confirm); openSettings(returnTo); },
      sound: () => { setPref('sound', !prefs.sound); openSettings(returnTo); },
      reset: () => { Object.assign(prefs, DEFAULT_PREFS); sideChoice = DEFAULT_PREFS.side; savePrefs(prefs); openSettings(returnTo); },
      done: returnTo,
    }], 'chessSettings');
  }

  function resolveCastleMove(match, selected, targetSq) {
    const legals = match.legal(selected);
    const direct = legals.find(m => m.to === targetSq);
    if (direct && prefs.castling === 'rook' && (direct.san === 'O-O' || direct.san === 'O-O-O')) return null;
    if (direct) return direct;
    if (prefs.castling === 'king2') return null;
    const p = match.game.get(selected);
    const t = match.game.get(targetSq);
    if (p?.type === 'k' && t?.type === 'r' && p.color === t.color) {
      const dest = targetSq[0] === 'h' ? 'g' + selected[1] : targetSq[0] === 'a' ? 'c' + selected[1] : null;
      return dest ? legals.find(m => m.to === dest && (m.san === 'O-O' || m.san === 'O-O-O')) : null;
    }
    return null;
  }

  function startPuzzle(idx) {
    const puz = PUZZLES[idx % PUZZLES.length];
    const match = new Match(puz.fen);
    const flip = match.turn === 'b';
    let step = 0, selected, promotion, solved = false, showHint = false, msg = `Find the best move for ${match.turn === 'w' ? 'White' : 'Black'}.`;

    const movable = s => !solved && !promotion && match.game.get(s)?.color === match.turn;
    function tryMove(move) {
      const expected = puz.moves[step];
      const m = match.play(move);
      if (!m) return false;
      if (move === expected) {
        step++;
        showHint = false;
        selected = promotion = null;
        if (step >= puz.moves.length) {
          solved = true;
          puzzleSolved++;
          puzzleStreak++;
          msg = `Solved! ${puz.title} complete. Streak: ${puzzleStreak}`;
          playSfx('uiStart');
        } else {
          const reply = puz.moves[step];
          if (reply && match.play(reply)) step++;
          msg = 'Nice! Keep going…';
          playSfx('tool');
        }
      } else {
        match.undo(1);
        puzzleStreak = 0;
        selected = promotion = null;
        msg = 'Not quite — try another move!';
        playSfx('uiFlip');
      }
      draw();
      return true;
    }
    function choose(s, drag) {
      if (solved || promotion) return;
      if (drag && prefs.inputMode === 'click') return;
      audio.start();
      if (selected && !drag) {
        const target = resolveCastleMove(match, selected, s);
        if (target?.promotion) {
          if (prefs.autoQueen === 'always') { tryMove(selected + target.to + 'q'); return; }
          promotion = selected + target.to; draw(); return;
        }
        if (target) { tryMove(selected + target.to); return; }
      }
      selected = movable(s) && (drag || selected !== s) ? s : null;
      refresh();
    }
    function refresh() {
      const grid = panel.querySelector('.rookery .grid8');
      if (!grid) return;
      paint(grid, match, selected, { showLegal: prefs.showLegal, showLast: prefs.showLast });
      const wrap = panel.querySelector('.rookery .gridWrap');
      wrap?.querySelectorAll('.hintArrow').forEach(el => el.remove());
      const expected = puz.moves[step];
      if (showHint && expected && !solved) {
        wrap?.insertAdjacentHTML('beforeend', arrowSVG(expected.slice(0, 2), expected.slice(2, 4), flip, '#26c2a3'));
      }
      const st = panel.querySelector('.rookery strong');
      if (st) st.textContent = solved ? 'Puzzle Solved!' : `${puz.theme} · ${puz.rating}`;
      const noteEl = panel.querySelector('.rookery .note');
      if (noteEl) noteEl.textContent = showHint && puz.hint ? puz.hint : msg;
    }
    function mount() {
      const grid = panel.querySelector('.rookery .grid8');
      if (!grid) return;
      bindBoard(grid, choose, (s) => prefs.inputMode !== 'click' && movable(s));
      refresh();
    }
    function draw() {
      show(() => {
        queueMicrotask(mount);
        const controls = promotion
          ? ['Queen', 'Rook', 'Bishop', 'Knight'].map((p, i) => btn(p, 'promote', 'qrbn'[i])).join('') + btn('Cancel', 'cancelPromo')
          : solved
            ? btn('Next puzzle', 'next', undefined, 'main') + btn('Retry', 'retry') + btn(prefs.is3d ? '2D' : '3D', 'view') + btn(theme(), 'theme') + btn('Back', 'back')
            : btn('Hint', 'hint') + btn('Retry', 'retry') + btn('Skip', 'next') + btn(prefs.is3d ? '2D' : '3D', 'view') + btn(theme(), 'theme') + btn('Back', 'back');
        return [`${style}<section class="rookery ${lagoon ? 'lagoon' : ''} ${prefs.is3d ? 'is3d' : ''} ${prefs.coords === 'outside' ? 'coordsOut' : ''}">
          <div class="boardWrap"><div class="gridWrap"><div class="grid8">${boardHTML(flip, { coords: prefs.coords !== 'off' })}</div></div></div>
          <aside><small>PUZZLE ${((idx % PUZZLES.length) + 1)}/${PUZZLES.length}  ·  ${escHTML(puz.title)}  ·  Streak ${puzzleStreak}</small>
          <strong aria-live="polite"></strong>
          <div class="note"></div>
          <div class="tools">${controls}</div></aside></section>`,
          {
            hint: () => { showHint = true; refresh(); },
            retry: () => startPuzzle(idx),
            next: () => { puzzleIdx = (idx + 1) % PUZZLES.length; startPuzzle(puzzleIdx); },
            view: () => { setPref('is3d', !prefs.is3d); draw(); },
            theme: () => { lagoon = !lagoon; draw(); },
            promote: p => tryMove(promotion + p),
            cancelPromo: () => { promotion = null; draw(); },
            back: setup,
          }];
      }, 'chessPuzzle');
    }
    draw();
  }

  function start(bot, forcedSide, startFen) {
    const side = bot ? (forcedSide ?? (sideChoice === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : sideChoice)) : 'w';
    const match = new Match(startFen);
    const clock = new Clock(tc());
    let flip = bot && side === 'b';
    let selected, promotion, confirmMode, engine, error, busy, closed, botChat = 0;
    const botLevel = level();
    let note = bot ? `${botLevel.name}: "${botLine(botLevel, 'start', botChat++)}"` : '';
    let viewPly = null;
    let analyzing = false, analysisLines = {}, lastScore = null, lastScoreTurn = 'w';
    let review = null, reviewing = false, reviewProg = '', reviewCancel = false;
    let retryIdx = -1, retryFeedback = '';
    let pgnOpen = false;
    let lastTick = performance.now();

    const activePly = () => viewPly === null ? match.moves.length : Math.max(0, Math.min(viewPly, match.moves.length));
    const isScrubbing = () => viewPly !== null && viewPly < match.moves.length;
    const retryingMistake = () => !!(review && retryIdx >= 0 && retryIdx < review.summary.keyMoments.length);
    const cpu = () => bot && match.turn !== side && !match.result;
    const locked = () => !!(promotion || confirmMode || pgnOpen || (isScrubbing() && !retryingMistake()));
    const movable = s => {
      if (retryingMistake()) {
        const vm = buildViewMatch(match, activePly());
        return vm.game.get(s)?.color === vm.turn;
      }
      return !cpu() && !locked() && !match.result && !reviewing && match.game.get(s)?.color === match.turn;
    };
    const canTakeback = () => prefs.takebacks === 'allowed' || (prefs.takebacks === 'casual' && (!clock.active || bot));
    const observer = new MutationObserver(() => { if (!panel.querySelector('.rookery') || panel.hidden) close(); });

    const clockTimer = clock.active ? setInterval(() => {
      if (closed || match.result || confirmMode || pgnOpen || review) { lastTick = performance.now(); return; }
      const now = performance.now();
      const dt = Math.min(250, now - lastTick);
      lastTick = now;
      const ev = clock.tick(dt);
      if (ev.low) playSfx('uiFlip');
      if (ev.flagged) {
        engine?.cancel();
        match.finish((ev.flagged === 'w' ? 'Black' : 'White') + ' wins on time');
        playSfx('uiStart');
        note = bot ? `${botLevel.name}: "${botLine(botLevel, ev.flagged === side ? 'win' : 'lose', botChat++)}"` : '';
        draw();
        return;
      }
      paintClocks();
    }, 100) : null;

    function close() {
      if (closed) return;
      closed = true;
      reviewCancel = true;
      if (clockTimer) clearInterval(clockTimer);
      observer.disconnect();
      engine?.dispose();
    }
    function leave() { close(); setup(); }
    function rematch() {
      close();
      start(bot, bot ? (side === 'w' ? 'b' : 'w') : undefined);
    }
    function cancel() {
      if (pgnOpen) { pgnOpen = false; draw(); return; }
      if (retryingMistake()) { retryIdx = -1; retryFeedback = ''; draw(); return; }
      if (promotion || confirmMode || selected) { promotion = confirmMode = selected = null; note = ''; draw(); }
      else if (reviewing) { reviewCancel = true; engine?.cancel(); reviewing = false; reviewProg = ''; draw(); }
      else if (!match.moves.length || match.result) leave();
      else if (prefs.confirm) { confirmMode = 'leave'; draw(); }
      else leave();
    }
    function ensureEngine() {
      engine ??= new Engine();
      return engine;
    }
    function maybeAutoClaimDraw() {
      if (prefs.autoClaimDraw === 'never' || match.result) return;
      const isRepOr50 = match.game.isThreefoldRepetition() || match.game.isDrawByFiftyMoves();
      if (!isRepOr50) return;
      if (prefs.autoClaimDraw === 'always' || (clock.active && clock.time[match.turn] < 30000)) {
        match.finish(match.game.isThreefoldRepetition() ? 'Draw · repetition (auto-claimed)' : 'Draw · 50 moves (auto-claimed)');
      }
    }
    function commit(move) {
      const m = match.play(move);
      if (!m) return false;
      clock.press(match.turn);
      lastTick = performance.now();
      selected = promotion = confirmMode = null;
      viewPly = null;
      review = null; retryIdx = -1; retryFeedback = '';
      analysisLines = {};
      maybeAutoClaimDraw();
      if (bot) {
        if (match.result) {
          const won = match.result.includes(side === 'w' ? 'White wins' : 'Black wins');
          note = `${botLevel.name}: "${botLine(botLevel, won ? 'lose' : 'win', botChat++)}"`;
        } else if (m.color !== side && match.game.isCheck()) {
          note = `${botLevel.name}: "${botLine(botLevel, 'check', botChat++)}"`;
        } else if (m.color !== side && m.captured) {
          note = `${botLevel.name}: "${botLine(botLevel, 'capture', botChat++)}"`;
        } else {
          note = '';
        }
      } else {
        note = '';
      }
      if (match.result) clock.pause();
      audio.start();
      playSfx(match.game.isCheck() || match.result ? 'uiStart' : m.captured ? 'tool' : 'uiFlip');
      draw();
      if (!match.result) {
        if (cpu()) think();
        else if (analyzing) runAnalysis();
      }
      return true;
    }
    function takeback() {
      if (!canTakeback() || match.result || confirmMode || reviewing || !match.moves.length) return;
      engine?.cancel();
      busy = false; error = false; selected = promotion = null; viewPly = null; review = null; retryIdx = -1; analysisLines = {}; note = '';
      const count = bot && match.turn === side && match.moves.length >= 2 ? 2 : 1;
      match.undo(count);
      clock.turn = match.turn;
      if (!match.moves.length) clock.reset();
      lastTick = performance.now();
      playSfx('uiFlip');
      draw();
      if (cpu()) think();
      else if (analyzing) runAnalysis();
    }
    function offerDraw() {
      if (match.result || confirmMode || !match.moves.length) return;
      if (bot) {
        const halfMoves = Number(match.fen.split(' ')[4] || 0);
        if (halfMoves >= 40) {
          engine?.cancel();
          match.finish('Draw · agreed');
          clock.pause();
          playSfx('uiStart');
          note = '';
          draw();
        } else {
          note = `${botLevel.name}: "${botLine(botLevel, 'drawDecline', botChat++)}"`;
          refresh();
        }
      } else if (prefs.confirm) {
        confirmMode = 'draw';
        draw();
      } else {
        acceptDraw();
      }
    }
    function acceptDraw() {
      engine?.cancel();
      match.finish('Draw · agreed');
      clock.pause();
      confirmMode = null; note = '';
      playSfx('uiStart');
      draw();
    }
    function askResign() {
      if (match.result || confirmMode) return;
      if (prefs.confirm) { confirmMode = 'resign'; draw(); }
      else confirmResign();
    }
    function confirmResign() {
      engine?.cancel();
      const loser = bot ? side : match.turn;
      match.finish((loser === 'w' ? 'Black' : 'White') + ' wins by resignation');
      clock.pause();
      confirmMode = null;
      note = bot ? `${botLevel.name}: "${botLine(botLevel, 'win', botChat++)}"` : '';
      playSfx('uiStart');
      draw();
    }
    async function think() {
      if (!cpu() || busy || closed || reviewing) return;
      busy = true; error = false; refresh();
      try {
        const eng = ensureEngine();
        const move = await eng.search(match.position, {
          skill: botLevel.skill,
          depth: botLevel.depth,
          movetime: botLevel.movetime,
        });
        if (!closed && cpu() && !commit(move)) throw new Error('Illegal reply');
      } catch (e) {
        if (e?.name === 'AbortError' || closed) return;
        engine?.dispose(); engine = null; error = true;
      } finally { busy = false; if (!closed) refresh(); }
    }
    async function runAnalysis() {
      if (!analyzing || closed || reviewing || cpu()) return;
      const ply = activePly();
      const vm = buildViewMatch(match, ply);
      if (vm.result) { analysisLines = {}; paintAnalysis(); return; }
      analysisLines = {};
      paintAnalysis();
      try {
        const eng = ensureEngine();
        eng.cancel();
        await eng.search(vm.position, {
          skill: 20, depth: 10, movetime: 650, multiPV: 3,
          info: (d) => {
            if (!analyzing || activePly() !== ply || closed) return;
            analysisLines[d.rank] = d;
            if (d.rank === 1) { lastScore = { type: d.type, value: d.value }; lastScoreTurn = vm.turn; if (review) paintEval(); }
            paintAnalysis();
            paintArrow();
          },
        });
      } catch (e) {
        if (e?.name === 'AbortError' || closed) return;
        error = true;
        refresh();
      }
    }
    function toggleAnalyze() {
      analyzing = !analyzing;
      analysisLines = {};
      if (analyzing) {
        draw();
        if (!cpu() && !reviewing) runAnalysis();
      } else {
        engine?.cancel();
        draw();
      }
    }
    async function runReview() {
      if (reviewing || !match.moves.length) return;
      reviewing = true; reviewCancel = false; reviewProg = `Reviewing 0/${match.moves.length + 1}…`;
      analyzing = false; analysisLines = {}; retryIdx = -1; retryFeedback = '';
      draw();
      try {
        const eng = ensureEngine();
        eng.cancel();
        const res = await reviewMatch(match, eng, {
          depth: 8, movetime: 200, baseElo: 1500,
          isCancelled: () => closed || reviewCancel,
          onProgress: (done, total) => {
            reviewProg = `Reviewing ${done}/${total}…`;
            const el = panel.querySelector('.rookery .note');
            if (el) el.textContent = reviewProg;
          },
        });
        if (!closed && !reviewCancel) {
          review = res;
          viewPly = match.moves.length;
          reviewProg = '';
          const lastEv = res.evals.at(-1);
          if (lastEv?.score) { lastScore = lastEv.score; lastScoreTurn = lastEv.turn; }
          note = `Review ready · ${res.summary.keyMoments.length} key moments`;
        }
      } catch (e) {
        if (e?.name === 'AbortError' || closed) return;
        note = 'Review unavailable.';
      } finally {
        reviewing = false;
        if (!closed) draw();
      }
    }
    function startRetryMistake(k = 0) {
      if (!review?.summary.keyMoments.length) return;
      retryIdx = k % review.summary.keyMoments.length;
      const mistPly = review.summary.keyMoments[retryIdx];
      viewPly = Math.max(0, mistPly - 1);
      selected = null;
      retryFeedback = `Find a better move instead of ${review.entries[mistPly - 1].san}!`;
      draw();
    }
    function scrubTo(ply) {
      retryIdx = -1; retryFeedback = '';
      const target = Math.max(0, Math.min(ply, match.moves.length));
      viewPly = target === match.moves.length ? null : target;
      selected = null;
      if (review && target > 0) {
        const e = review.entries[target - 1];
        if (e?.scoreAfter) { lastScore = e.scoreAfter; lastScoreTurn = e.turnAfter; }
        note = '';
      } else if (review && target === 0) {
        const e0 = review.evals[0];
        if (e0?.score) { lastScore = e0.score; lastScoreTurn = e0.turn; }
        note = 'Start position';
      } else {
        note = '';
      }
      draw();
      if (analyzing) runAnalysis();
    }
    function choose(s, drag) {
      if (drag && prefs.inputMode === 'click') return;
      audio.start();
      if (retryingMistake()) {
        const mistPly = review.summary.keyMoments[retryIdx];
        const entry = review.entries[mistPly - 1];
        const vm = buildViewMatch(match, mistPly - 1);
        if (selected && !drag) {
          const target = resolveCastleMove(vm, selected, s);
          if (target) {
            const tried = selected + target.to + (target.promotion ? 'q' : '');
            if (tried === entry.bestMove || (entry.bestMove && tried.slice(0, 4) === entry.bestMove.slice(0, 4))) {
              retryFeedback = `Nice! ${entry.bestMove} was the engine's best move.`;
              playSfx('uiStart');
            } else {
              retryFeedback = `Not quite — try ${entry.bestMove} instead of ${target.san}.`;
              playSfx('uiFlip');
            }
            selected = null;
            refresh();
            return;
          }
        }
        selected = vm.game.get(s)?.color === vm.turn && (drag || selected !== s) ? s : null;
        refresh();
        return;
      }
      if (locked() || cpu() || match.result || reviewing) return;
      if (selected && !drag) {
        const target = resolveCastleMove(match, selected, s);
        if (target?.promotion) {
          if (prefs.autoQueen === 'always') { commit(selected + target.to + 'q'); return; }
          promotion = selected + target.to; draw(); return;
        }
        if (target) { commit(selected + target.to); return; }
      }
      selected = movable(s) && (drag || selected !== s) ? s : null;
      refresh();
    }
    function paintEval() {
      const bar = panel.querySelector('.rookery .evalBar');
      if (!bar) return; // Eval bar is strictly only rendered in Game Review!
      const pct = evalBarPercent(lastScore, lastScoreTurn);
      bar.classList.toggle('flip', flip);
      bar.classList.toggle('whiteLead', pct >= 50);
      const fill = bar.querySelector('.evalFill');
      if (fill) fill.style.height = `${pct.toFixed(1)}%`;
      const num = bar.querySelector('.evalNum');
      if (num) num.textContent = formatWhiteEval(lastScore, lastScoreTurn);
    }
    function paintArrow() {
      const wrap = panel.querySelector('.rookery .gridWrap');
      if (!wrap) return;
      wrap.querySelectorAll('.hintArrow').forEach(el => el.remove());
      const ply = activePly();
      if (review && !retryingMistake() && ply > 0) {
        const e = review.entries[ply - 1];
        if (e?.bestMove && e.playedUci !== e.bestMove && ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(e.key)) {
          wrap.insertAdjacentHTML('beforeend', arrowSVG(e.playedUci.slice(0, 2), e.playedUci.slice(2, 4), flip, '#ca3431'));
          wrap.insertAdjacentHTML('beforeend', arrowSVG(e.bestMove.slice(0, 2), e.bestMove.slice(2, 4), flip, '#81b64c'));
        }
      } else if (analyzing && analysisLines[1]?.pv?.[0]) {
        const mv = analysisLines[1].pv[0];
        wrap.insertAdjacentHTML('beforeend', arrowSVG(mv.slice(0, 2), mv.slice(2, 4), flip, '#26c2a3'));
      }
    }
    function paintAnalysis() {
      const el = panel.querySelector('.rookery .lines');
      if (!el) return;
      if (!analyzing) { el.hidden = true; return; }
      el.hidden = false;
      const vm = buildViewMatch(match, activePly());
      const rows = [1, 2, 3].filter(r => analysisLines[r]).map(r => {
        const d = analysisLines[r];
        return `${r}. ${formatWhiteEval({ type: d.type, value: d.value }, vm.turn)}  ${d.pv.slice(0, 5).join(' ')}`;
      });
      el.textContent = rows.length ? rows.join('\n') : 'Analyzing…';
    }
    function paintClocks() {
      const root = panel.querySelector('.rookery');
      if (!root) return;
      for (const c of ['w', 'b']) {
        const el = root.querySelector(`[data-clock="${c}"]`);
        if (!el) continue;
        el.textContent = clock.format(c);
        el.classList.toggle('low', clock.isLow(c));
        el.closest('.playerRow')?.classList.toggle('turn', !match.result && match.turn === c);
      }
    }
    function paintNotation() {
      const log = panel.querySelector('.rookery .notation');
      if (!log) return;
      const ply = activePly();
      if (!match.moves.length) { log.innerHTML = '<span class="num">White moves first</span>'; return; }
      const parts = [];
      for (let i = 0; i < match.moves.length; i++) {
        if (i % 2 === 0) parts.push(`<span class="num">${1 + i / 2}.</span>`);
        const e = review?.entries[i];
        const b = e ? BADGES[e.key] : null;
        const badge = b && b.mark ? `<em style="color:${b.color}">${b.mark}</em>` : '';
        parts.push(`<button type="button" class="mv ${ply === i + 1 ? 'active' : ''}" data-do="ply" data-arg="${i + 1}">${escHTML(match.moves[i].san)}${badge}</button>`);
      }
      log.innerHTML = parts.join('');
      log.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    function refresh() {
      const grid = panel.querySelector('.rookery .grid8');
      if (!grid) return;
      const ply = activePly();
      const vm = isScrubbing() || retryingMistake() ? buildViewMatch(match, ply) : match;
      paint(grid, vm, (isScrubbing() && !retryingMistake()) ? null : selected, { showLegal: prefs.showLegal, showLast: prefs.showLast });
      paintClocks();
      if (review) paintEval();
      paintArrow();
      paintAnalysis();
      paintNotation();
      const name = match.turn === 'w' ? 'White' : 'Black';
      panel.querySelector('.rookery strong').textContent = retryingMistake()
        ? `Retry mistake ${retryIdx + 1}/${review.summary.keyMoments.length}`
        : match.result || (error ? 'Bot unavailable' :
        isScrubbing() ? `Viewing move ${ply}/${match.moves.length}` :
        name + (cpu() ? ` (${botLevel.name}) is thinking…` : ' to move') + (match.game.isCheck() ? ' · check' : ''));
      const openEl = panel.querySelector('.rookery .opening');
      if (openEl) {
        const op = lookupOpening(match.moves.slice(0, ply));
        openEl.textContent = op ? `${op.eco} · ${op.name}` : '';
      }
      const noteEl = panel.querySelector('.rookery .note');
      if (noteEl) noteEl.textContent = reviewing ? reviewProg : retryingMistake() ? retryFeedback : note;
      grid.inert = locked() || reviewing;
      for (const cell of grid.children) cell.disabled = grid.inert;
      for (const c of ['w', 'b']) {
        const capEl = panel.querySelector(`.rookery [data-caps="${c}"]`);
        if (capEl) capEl.innerHTML = capturesHTML(vm, c);
      }
      const backBtn = panel.querySelector('.rookery [data-do="back"]');
      if (backBtn && !confirmMode && !promotion && !pgnOpen && !retryingMistake()) backBtn.textContent = selected ? 'Deselect' : 'Back';
      const retryBtn = panel.querySelector('.rookery [data-do="retry"]');
      if (retryBtn) retryBtn.hidden = !error || !!confirmMode;
    }
    function mount() {
      const grid = panel.querySelector('.rookery .grid8');
      if (closed || !grid) return;
      bindBoard(grid, choose, (s) => prefs.inputMode !== 'click' && movable(s));
      const graph = panel.querySelector('.rookery .evalGraph');
      if (graph && review) {
        graph.onclick = (ev) => {
          const rect = graph.getBoundingClientRect();
          const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
          scrubTo(Math.round(frac * review.entries.length));
        };
      }
      refresh();
      if (confirmMode || promotion) panel.querySelector('.rookery .tools button:not([hidden])')?.focus();
    }
    function playerRow(c) {
      const label = c === 'w' ? 'White' : 'Black';
      const role = bot ? (c === side ? 'You' : `${botLevel.name} · ${botLevel.short}`) : 'Local';
      return `<div class="playerRow ${!match.result && match.turn === c ? 'turn' : ''}">
        <div class="who"><span class="name">${label} · ${role}</span><div class="caps" data-caps="${c}"></div></div>
        <span class="clock" data-clock="${c}">${clock.format(c)}</span>
      </div>`;
    }
    function reviewSummaryHTML() {
      if (!review) return '';
      const order = ['brilliant', 'great', 'best', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
      const badgeList = (c) => order
        .filter(k => review.summary[c].counts[k])
        .map(k => `<span style="color:${BADGES[k].color}">${BADGES[k].mark} ${review.summary[c].counts[k]}</span>`).join(' ');
      const ph = (s, k) => s.phases[k] === null ? '—' : `${s.phases[k]}%`;
      const curEntry = activePly() > 0 ? review.entries[activePly() - 1] : null;
      const coachHTML = curEntry?.coach ? `<div class="coach">${escHTML(curEntry.coach)}</div>` : '';
      return `${coachHTML}<div class="reviewBox">
        <div class="acc"><span>White ${review.summary.w.accuracy}%</span><span>Black ${review.summary.b.accuracy}%</span></div>
        <div class="ratings"><span>Est. Rating ~${review.summary.w.rating}</span><span>Est. Rating ~${review.summary.b.rating}</span></div>
        <div class="phases"><span>Op ${ph(review.summary.w,'opening')} / ${ph(review.summary.b,'opening')}</span><span>Mid ${ph(review.summary.w,'middlegame')} / ${ph(review.summary.b,'middlegame')}</span><span>End ${ph(review.summary.w,'endgame')} / ${ph(review.summary.b,'endgame')}</span></div>
        <div class="badges"><span>${badgeList('w') || 'Clean'}</span><span>${badgeList('b') || 'Clean'}</span></div>
        ${evalGraphSVG(review.entries, activePly())}
        ${review.summary.keyMoments.length ? `<div class="tools">${btn(retryingMistake() ? 'Next mistake' : `Retry mistakes (${review.summary.keyMoments.length})`, 'retryMistake', undefined, 'main')}${retryingMistake() ? btn('Exit retry', 'exitRetry') : ''}</div>` : ''}
      </div>`;
    }
    function pgnDrawerHTML() {
      if (!pgnOpen) return '';
      return `<div class="pgnModal">
        <small>PGN</small>
        <textarea readonly id="chessPgnOut">${escHTML(match.game.pgn() || '1.')}</textarea>
        <small>Load FEN</small>
        <textarea id="chessFenIn" placeholder="${escHTML(match.fen)}">${escHTML(match.fen)}</textarea>
        <div class="tools">${btn('Load FEN', 'loadFen', undefined, 'main')}${btn('Close', 'closePgn')}</div>
      </div>`;
    }
    function draw() {
      show(() => {
        queueMicrotask(mount);
        const topColor = flip ? 'w' : 'b';
        const botColor = flip ? 'b' : 'w';
        const over = !!match.result;
        const evalBarHTML = review
          ? `<div class="evalBar ${flip ? 'flip' : ''}"><div class="evalFill"></div><span class="evalNum">0.0</span></div>`
          : '';
        const controls = confirmMode === 'leave' ? btn('Keep playing', 'back') + btn('Leave game', 'leave')
          : confirmMode === 'resign' ? btn('Cancel', 'back') + btn('Confirm resign', 'confirmResign')
          : confirmMode === 'draw' ? btn('Decline', 'back') + btn('Accept draw', 'acceptDraw')
          : promotion ? ['Queen','Rook','Bishop','Knight'].map((p,i)=>btn(p,'promote','qrbn'[i])).join('') + btn('Cancel','back')
          : over ? btn('Rematch', 'rematch', undefined, 'main') + (match.moves.length ? btn(reviewing ? 'Cancel review' : (review ? 'Re-review' : 'Review'), 'review') : '') + btn(analyzing ? 'Hide lines' : 'Analyze', 'analyze') + btn('PGN/FEN', 'pgn') + btn(prefs.is3d ? '2D' : '3D', 'view') + btn('Flip', 'flip') + btn(theme(), 'theme') + btn('Back', 'leave')
          : (match.moves.length && canTakeback() ? btn('Undo', 'undo') : '') +
            (match.moves.length ? btn('Draw', 'draw') + btn('Resign', 'resign') : '') +
            btn(analyzing ? 'Hide lines' : 'Analyze', 'analyze') +
            btn('PGN/FEN', 'pgn') +
            btn(prefs.is3d ? '2D' : '3D', 'view') +
            btn('Flip', 'flip') + btn(theme(), 'theme') + btn(selected ? 'Deselect' : 'Back', 'back');
        return [`${style}<section class="rookery ${lagoon?'lagoon':''} ${prefs.is3d?'is3d':''} ${prefs.coords==='outside'?'coordsOut':''}">
          <div class="boardWrap">
            ${evalBarHTML}
            <div class="gridWrap"><div class="grid8">${boardHTML(flip, { coords: prefs.coords !== 'off' })}</div></div>
          </div>
          <aside><small>CHESS ${prefs.is3d ? '3D' : '2D'}  /  ${bot ? `${botLevel.short} · ${tc().label}` : `Local 2P · ${tc().label}`}</small>
          <small class="opening" style="color:#d6c7e5;min-height:14px"></small>
          ${playerRow(topColor)}
          <strong aria-live="polite"></strong>
          <div class="note"></div>
          ${reviewSummaryHTML()}
          <div class="lines" hidden></div>
          <div class="notation"></div>
          ${match.moves.length ? `<div class="scrub">${btn('|&lt;', 'scrub', 'start')}${btn('&lt;', 'scrub', 'prev')}${btn('&gt;', 'scrub', 'next')}${btn('&gt;|', 'scrub', 'end')}</div>` : ''}
          ${pgnDrawerHTML()}
          ${playerRow(botColor)}
          <div class="tools">${controls}${btn('Retry bot', 'retry')}</div></aside></section>`,
          {
            flip: () => { flip = !flip; draw(); },
            view: () => { setPref('is3d', !prefs.is3d); draw(); },
            theme: () => { lagoon = !lagoon; draw(); },
            back: cancel,
            leave,
            rematch,
            undo: takeback,
            draw: offerDraw,
            acceptDraw,
            resign: askResign,
            confirmResign,
            analyze: toggleAnalyze,
            review: () => { if (reviewing) { reviewCancel = true; engine?.cancel(); reviewing = false; draw(); } else runReview(); },
            retryMistake: () => startRetryMistake(retryingMistake() ? retryIdx + 1 : 0),
            exitRetry: () => { retryIdx = -1; retryFeedback = ''; draw(); },
            pgn: () => { pgnOpen = !pgnOpen; draw(); },
            closePgn: () => { pgnOpen = false; draw(); },
            loadFen: () => {
              const raw = panel.querySelector('#chessFenIn')?.value?.trim();
              if (!raw) return;
              try { new Match(raw); close(); start(bot, side, raw); }
              catch { note = 'Invalid FEN position.'; refresh(); }
            },
            ply: (arg) => scrubTo(Number(arg)),
            scrub: (dir) => {
              const cur = activePly();
              if (dir === 'start') scrubTo(0);
              else if (dir === 'prev') scrubTo(cur - 1);
              else if (dir === 'next') scrubTo(cur + 1);
              else scrubTo(match.moves.length);
            },
            promote: p => commit(promotion + p),
            retry: think,
          }];
      }, 'chessTable');
    }
    draw();
    observer.observe(panel, { childList: true, attributes: true, attributeFilter: ['hidden'] });
    think();
  }
  setup();
}
