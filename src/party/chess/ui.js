import { Match, uci } from './rules.js';
import { Engine } from './engine.js';
import { Clock, TIME_CONTROLS } from './clocks.js';
import { BADGES, evalBarPercent, formatWhiteEval, reviewMatch } from './review.js';
import { BOT_PERSONALITIES, botLine } from './bots.js';
import { lookupOpening } from './openings.js';
import { PUZZLES } from './puzzles.js';
import { arrowSVG, bindBoard, boardHTML, capturesHTML, paint, piece } from './board.js';
import { style } from './style.js';

export const BOT_LEVELS = BOT_PERSONALITIES;

/** Lichess-aligned board & game defaults (with 3D flamingo board enabled by default). */
export const DEFAULT_PREFS = {
  is3d: true,
  coords: true,
  showLegal: true,
  showLast: true,
  autoQueen: false,
  sound: true,
  confirm: true,
  side: 'r', // Random side matches Lichess "Play with the computer" default
};

const PREFS_KEY = 'tony-chess-prefs';
function loadPrefs() {
  try {
    const raw = globalThis.localStorage?.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch { return { ...DEFAULT_PREFS }; }
}
function savePrefs(p) {
  try { globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify(p)); } catch {}
}

const SIDES = [['r', 'Random'], ['w', 'White'], ['b', 'Black']];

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
  let botIdx = 3, tcIdx = 0; // Default: Level 4 (~1500) & Unlimited (matches Lichess vs-bot casual default)
  let puzzleIdx = 0, puzzleStreak = 0, puzzleSolved = 0;
  const theme = () => lagoon ? 'Lagoon' : 'Sunset';
  const sideLabel = () => SIDES.find(([k]) => k === sideChoice)[1];
  const level = () => BOT_PERSONALITIES[botIdx];
  const tc = () => TIME_CONTROLS[tcIdx];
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
    ${btn('Board settings (Lichess defaults)', 'settings')}</div>
    ${rivals ? `<p style="font-size:13px;opacity:.85">${escHTML(b.blurb)}</p>` : ''}
    <ul>${game.how.map(t=>'<li>'+t+'</li>').join('')}</ul>${btn('Back','back')}</section>`,
    {
      bot: () => start(true),
      local: () => start(false),
      puzzles: () => startPuzzle(puzzleIdx),
      level: () => { botIdx = (botIdx + 1) % BOT_PERSONALITIES.length; setup(); },
      side: () => { sideChoice = SIDES[(SIDES.findIndex(([k]) => k === sideChoice) + 1) % SIDES.length][0]; setPref('side', sideChoice); setup(); },
      clock: () => { tcIdx = (tcIdx + 1) % TIME_CONTROLS.length; setup(); },
      view: () => { setPref('is3d', !prefs.is3d); setup(); },
      theme: () => { lagoon = !lagoon; setup(); },
      settings: () => openSettings(setup),
      back
    }];
  }, 'chessSetup');

  function openSettings(returnTo) {
    show(() => [`<section class="card mid tall"><h2>Board settings</h2>
      <p>Defaults match Lichess gameplay settings, with the 3D flamingo board enabled.</p>
      <div class="stack">
        ${btn('View · ' + (prefs.is3d ? '3D flamingo board' : '2D flat board'), 'is3d')}
        ${btn('Coordinates · ' + (prefs.coords ? 'On' : 'Off'), 'coords')}
        ${btn('Legal move dots · ' + (prefs.showLegal ? 'On' : 'Off'), 'showLegal')}
        ${btn('Last move highlight · ' + (prefs.showLast ? 'On' : 'Off'), 'showLast')}
        ${btn('Auto-queen · ' + (prefs.autoQueen ? 'Always' : 'Off'), 'autoQueen')}
        ${btn('Sound · ' + (prefs.sound ? 'On' : 'Off'), 'sound')}
        ${btn('Confirm resign/draw · ' + (prefs.confirm ? 'On' : 'Off'), 'confirm')}
        ${btn('Reset to defaults', 'reset')}
      </div>${btn('Done', 'done', undefined, 'main')}</section>`,
    {
      is3d: () => { setPref('is3d', !prefs.is3d); openSettings(returnTo); },
      coords: () => { setPref('coords', !prefs.coords); openSettings(returnTo); },
      showLegal: () => { setPref('showLegal', !prefs.showLegal); openSettings(returnTo); },
      showLast: () => { setPref('showLast', !prefs.showLast); openSettings(returnTo); },
      autoQueen: () => { setPref('autoQueen', !prefs.autoQueen); openSettings(returnTo); },
      sound: () => { setPref('sound', !prefs.sound); openSettings(returnTo); },
      confirm: () => { setPref('confirm', !prefs.confirm); openSettings(returnTo); },
      reset: () => { Object.assign(prefs, DEFAULT_PREFS); sideChoice = DEFAULT_PREFS.side; savePrefs(prefs); openSettings(returnTo); },
      done: returnTo,
    }], 'chessSettings');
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
      audio.start();
      if (selected && !drag) {
        const target = match.legal(selected).find(m => m.to === s);
        if (target?.promotion) {
          if (prefs.autoQueen) { tryMove(selected + s + 'q'); return; }
          promotion = selected + s; draw(); return;
        }
        if (target) { tryMove(selected + s); return; }
      }
      selected = movable(s) && (drag || selected !== s) ? s : null;
      refresh();
    }
    function refresh() {
      const grid = panel.querySelector('.rookery .grid8');
      if (!grid) return;
      paint(grid, match, selected, { showLegal: prefs.showLegal, showLast: prefs.showLast });
      const wrap = panel.querySelector('.rookery .gridWrap');
      wrap?.querySelector('.hintArrow')?.remove();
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
      bindBoard(grid, choose, movable);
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
        return [`${style}<section class="rookery ${lagoon ? 'lagoon' : ''} ${prefs.is3d ? 'is3d' : ''}">
          <div class="boardWrap"><div class="gridWrap"><div class="grid8">${boardHTML(flip, { coords: prefs.coords })}</div></div></div>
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
    let pgnOpen = false;
    let lastTick = performance.now();

    const activePly = () => viewPly === null ? match.moves.length : Math.max(0, Math.min(viewPly, match.moves.length));
    const isScrubbing = () => viewPly !== null && viewPly < match.moves.length;
    const cpu = () => bot && match.turn !== side && !match.result;
    const locked = () => !!(promotion || confirmMode || pgnOpen || isScrubbing());
    const movable = s => !cpu() && !locked() && !match.result && !reviewing && match.game.get(s)?.color === match.turn;
    const observer = new MutationObserver(() => { if (!panel.querySelector('.rookery') || panel.hidden) close(); });

    const clockTimer = clock.active ? setInterval(() => {
      if (closed || match.result || confirmMode || pgnOpen) { lastTick = performance.now(); return; }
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
    function commit(move) {
      const m = match.play(move);
      if (!m) return false;
      clock.press(match.turn);
      lastTick = performance.now();
      selected = promotion = confirmMode = null;
      viewPly = null;
      review = null;
      analysisLines = {};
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
      if (match.result || confirmMode || reviewing || !match.moves.length) return;
      engine?.cancel();
      busy = false; error = false; selected = promotion = null; viewPly = null; review = null; analysisLines = {}; note = '';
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
          info: (d) => { if (d.rank === 1) { lastScore = { type: d.type, value: d.value }; lastScoreTurn = match.turn; paintEval(); } },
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
            if (d.rank === 1) { lastScore = { type: d.type, value: d.value }; lastScoreTurn = vm.turn; paintEval(); }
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
      analyzing = false; analysisLines = {};
      draw();
      try {
        const eng = ensureEngine();
        eng.cancel();
        const res = await reviewMatch(match, eng, {
          depth: 8, movetime: 200,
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
          note = `Review done · White ${res.summary.w.accuracy}% / Black ${res.summary.b.accuracy}%`;
        }
      } catch (e) {
        if (e?.name === 'AbortError' || closed) return;
        note = 'Review unavailable.';
      } finally {
        reviewing = false;
        if (!closed) draw();
      }
    }
    function scrubTo(ply) {
      const target = Math.max(0, Math.min(ply, match.moves.length));
      viewPly = target === match.moves.length ? null : target;
      selected = null;
      if (review && target > 0) {
        const e = review.entries[target - 1];
        if (e?.scoreAfter) { lastScore = e.scoreAfter; lastScoreTurn = e.turnAfter; }
        note = `${e.ply}. ${e.san} — ${BADGES[e.key].label}${BADGES[e.key].mark ? ' ' + BADGES[e.key].mark : ''}${e.bestMove && e.playedUci !== e.bestMove ? ` (best: ${e.bestMove})` : ''}`;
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
      if (locked() || cpu() || match.result || reviewing) return;
      audio.start();
      if (selected && !drag) {
        const target = match.legal(selected).find(m => m.to === s);
        if (target?.promotion) {
          if (prefs.autoQueen) { commit(selected + s + 'q'); return; }
          promotion = selected + s; draw(); return;
        }
        if (target) { commit(selected + s); return; }
      }
      selected = movable(s) && (drag || selected !== s) ? s : null;
      refresh();
    }
    function paintEval() {
      const bar = panel.querySelector('.rookery .evalBar');
      if (!bar) return;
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
      wrap.querySelector('.hintArrow')?.remove();
      const ply = activePly();
      let arrowMove = null, color = '#81b64c';
      if (review && ply > 0) {
        const e = review.entries[ply - 1];
        if (e?.bestMove && e.playedUci !== e.bestMove && ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(e.key)) {
          arrowMove = e.bestMove;
          color = BADGES[e.key].color;
        }
      } else if (analyzing && analysisLines[1]?.pv?.[0]) {
        arrowMove = analysisLines[1].pv[0];
        color = '#26c2a3';
      }
      if (arrowMove && arrowMove.length >= 4) {
        wrap.insertAdjacentHTML('beforeend', arrowSVG(arrowMove.slice(0, 2), arrowMove.slice(2, 4), flip, color));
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
      const vm = isScrubbing() ? buildViewMatch(match, ply) : match;
      paint(grid, vm, isScrubbing() ? null : selected, { showLegal: prefs.showLegal, showLast: prefs.showLast });
      paintClocks();
      paintEval();
      paintArrow();
      paintAnalysis();
      paintNotation();
      const name = match.turn === 'w' ? 'White' : 'Black';
      panel.querySelector('.rookery strong').textContent = match.result || (error ? 'Bot unavailable' :
        isScrubbing() ? `Viewing move ${ply}/${match.moves.length}` :
        name + (cpu() ? ` (${botLevel.name}) is thinking…` : ' to move') + (match.game.isCheck() ? ' · check' : ''));
      const openEl = panel.querySelector('.rookery .opening');
      if (openEl) {
        const op = lookupOpening(match.moves.slice(0, ply));
        openEl.textContent = op ? `${op.eco} · ${op.name}` : '';
      }
      const noteEl = panel.querySelector('.rookery .note');
      if (noteEl) noteEl.textContent = reviewing ? reviewProg : note;
      grid.inert = locked() || reviewing;
      for (const cell of grid.children) cell.disabled = grid.inert;
      for (const c of ['w', 'b']) {
        const capEl = panel.querySelector(`.rookery [data-caps="${c}"]`);
        if (capEl) capEl.innerHTML = capturesHTML(vm, c);
      }
      const backBtn = panel.querySelector('.rookery [data-do="back"]');
      if (backBtn && !confirmMode && !promotion && !pgnOpen) backBtn.textContent = selected ? 'Deselect' : 'Back';
      const retryBtn = panel.querySelector('.rookery [data-do="retry"]');
      if (retryBtn) retryBtn.hidden = !error || !!confirmMode;
    }
    function mount() {
      const grid = panel.querySelector('.rookery .grid8');
      if (closed || !grid) return;
      bindBoard(grid, choose, movable);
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
      const badgeList = (c) => ['brilliant', 'great', 'inaccuracy', 'mistake', 'miss', 'blunder']
        .filter(k => review.summary[c].counts[k])
        .map(k => `<span style="color:${BADGES[k].color}">${BADGES[k].mark} ${review.summary[c].counts[k]}</span>`).join(' ');
      return `<div class="reviewBox">
        <div class="acc"><span>White ${review.summary.w.accuracy}%</span><span>Black ${review.summary.b.accuracy}%</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px"><span>${badgeList('w') || 'Clean'}</span><span>${badgeList('b') || 'Clean'}</span></div>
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
        const controls = confirmMode === 'leave' ? btn('Keep playing', 'back') + btn('Leave game', 'leave')
          : confirmMode === 'resign' ? btn('Cancel', 'back') + btn('Confirm resign', 'confirmResign')
          : confirmMode === 'draw' ? btn('Decline', 'back') + btn('Accept draw', 'acceptDraw')
          : promotion ? ['Queen','Rook','Bishop','Knight'].map((p,i)=>btn(p,'promote','qrbn'[i])).join('') + btn('Cancel','back')
          : over ? btn('Rematch', 'rematch', undefined, 'main') + (match.moves.length ? btn(reviewing ? 'Cancel review' : 'Review', 'review') : '') + btn(analyzing ? 'Hide lines' : 'Analyze', 'analyze') + btn('PGN/FEN', 'pgn') + btn(prefs.is3d ? '2D' : '3D', 'view') + btn('Flip', 'flip') + btn(theme(), 'theme') + btn('Back', 'leave')
          : (match.moves.length ? btn('Undo', 'undo') + btn('Draw', 'draw') + btn('Resign', 'resign') : '') +
            btn(analyzing ? 'Hide lines' : 'Analyze', 'analyze') +
            btn('PGN/FEN', 'pgn') +
            btn(prefs.is3d ? '2D' : '3D', 'view') +
            btn('Flip', 'flip') + btn(theme(), 'theme') + btn(selected ? 'Deselect' : 'Back', 'back');
        return [`${style}<section class="rookery ${lagoon?'lagoon':''} ${prefs.is3d?'is3d':''}">
          <div class="boardWrap">
            <div class="evalBar ${flip ? 'flip' : ''}"><div class="evalFill"></div><span class="evalNum">0.0</span></div>
            <div class="gridWrap"><div class="grid8">${boardHTML(flip, { coords: prefs.coords })}</div></div>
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
