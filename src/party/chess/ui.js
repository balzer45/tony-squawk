import { Match } from './rules.js';
import { Engine } from './engine.js';
import { bindBoard, boardHTML, material, paint, piece } from './board.js';
import { style } from './style.js';

export function openChess({ panel, show, btn, audio }, game, back, rivals = true) {
  let lagoon = false, side = 'w';
  const theme = () => lagoon ? 'Lagoon' : 'Sunset';
  const setup = () => show(() => [`<section class="card mid tall"><h2>${game.name}</h2>
    <p>${game.blurb}</p><div style="display:flex;max-width:240px;margin:12px auto">${[...'rnbqkp'].map((type,i) =>
      '<div style="width:16.66%;background:' + ((i%2) ? (lagoon?'#478789':'#b16752') : (lagoon?'#d8edda':'#f9ddb2')) + '">' + piece({type,color:i%2?'w':'b'}) + '</div>').join('')}</div>
    <div class="stack">${rivals ? btn('Play a bot', 'bot', undefined, 'main') : '<p>Turn on computer rivals in Party to play a bot.</p>'}
    ${btn('Two players · local', 'local', undefined, 'alt')}${rivals ? btn('Your side · ' + (side === 'w' ? 'White' : 'Black'), 'side') : ''}
    ${btn('Board · ' + theme(), 'theme')}</div><ul>${game.how.map(t=>'<li>'+t+'</li>').join('')}</ul>${btn('Back','back')}</section>`,
    { bot:()=>start(true), local:()=>start(false), side:()=>{side=side==='w'?'b':'w'; setup();},
      theme:()=>{lagoon=!lagoon; setup();}, back }], 'chessSetup');

  function start(bot) {
    const match = new Match();
    let flip = bot && side === 'b', selected, promotion, leaving, engine, error, busy, closed;
    const cpu = () => bot && match.turn !== side && !match.result;
    const movable = s => !cpu() && !promotion && !leaving && !match.result && match.game.get(s)?.color === match.turn;
    const observer = new MutationObserver(() => { if (!panel.querySelector('.rookery') || panel.hidden) close(); });
    function close() { closed = true; observer.disconnect(); engine?.dispose(); }
    function leave() { close(); setup(); }
    function cancel() {
      if (promotion || leaving || selected) { promotion = leaving = selected = null; draw(); }
      else if (!match.moves.length || match.result) leave();
      else { leaving = true; draw(); }
    }
    function commit(move) {
      const m = match.play(move);
      if (!m) return false;
      selected = promotion = null;
      audio.start(); audio.ui(true, match.game.isCheck() ? 'uiStart' : m.captured ? 'tool' : 'uiFlip');
      refresh(); think();
      return true;
    }
    async function think() {
      if (!cpu() || busy || closed) return;
      busy = true; error = false; refresh();
      try {
        engine ??= new Engine();
        const move = await engine.search(match.position);
        if (!closed && !commit(move)) throw new Error('Illegal reply');
      } catch {
        engine?.dispose(); engine = null; error = true;
      } finally { busy = false; if (!closed) refresh(); }
    }
    function choose(s, drag) {
      if (promotion || leaving || cpu() || match.result) return;
      audio.start();
      if (selected && !drag) {
        const target = match.legal(selected).find(m=>m.to === s);
        if (target?.promotion) { promotion = selected + s; draw(); return; }
        if (target) { commit(selected+s); return; }
      }
      selected = movable(s) && (drag || selected !== s) ? s : null;
      refresh();
    }
    function refresh() {
      const grid = panel.querySelector('.rookery .grid8');
      if (!grid) return;
      paint(grid, match, selected);
      const name = match.turn === 'w' ? 'White' : 'Black';
      panel.querySelector('.rookery strong').textContent = match.result || (error ? 'Bot unavailable' :
        name + (cpu() ? ' is thinking…' : ' to move') + (match.game.isCheck() ? ' · check' : ''));
      const log = panel.querySelector('.rookery .notation');
      log.textContent = match.moves.map((m,i)=>(i%2 ? '   ' : (i ? '\n' : '') + (1+i/2) + '. ') + m.san).join('') || 'White moves first';
      log.scrollTop = log.scrollHeight;
      grid.inert = !!(promotion || leaving);
      for (const cell of grid.children) cell.disabled = grid.inert;
      const { taken, lead } = material(match);
      panel.querySelector('.rookery .captures').textContent = ['w','b'].map(c => {
        const diff = c === 'w' ? lead : -lead;
        return (c === 'w' ? 'White' : 'Black') + ' took ' + (taken[c].join(' ') || '—') + (diff > 0 ? '  +' + diff : '');
      }).join('\n');
      if (!leaving && !promotion) panel.querySelector('.rookery [data-do="back"]').textContent = selected ? 'Deselect' : 'Back';
      panel.querySelector('.rookery [data-do="retry"]').hidden = !error || !!leaving;
    }
    function mount() {
      const grid = panel.querySelector('.rookery .grid8');
      if (closed || !grid) return;
      bindBoard(grid, choose, movable); refresh();
      if (promotion || leaving) panel.querySelector('.rookery .tools button:not([hidden])')?.focus();
    }
    function draw() {
      show(() => {
        queueMicrotask(mount);
        const controls = leaving ? btn('Keep playing','back') + btn('Leave game','leave') :
          promotion ? ['Queen','Rook','Bishop','Knight'].map((p,i)=>btn(p,'promote','qrbn'[i])).join('') + btn('Cancel','back') :
          btn('Flip','flip') + btn(theme(),'theme') + btn(selected ? 'Deselect' : 'Back','back');
        return [`${style}<section class="rookery ${lagoon?'lagoon':''}"><div class="grid8">${boardHTML(flip)}</div>
          <aside><small>CHESS  /  ${bot ? (side==='w'?'You · White':'You · Black') : 'Local · 2 players'}</small>
          <strong aria-live="polite"></strong><small class="captures" style="white-space:pre-line"></small><div class="notation"></div>
          ${leaving?'Leave this game?':promotion?'Promote to': 'Select a piece, then a square.'}
          <div class="tools">${controls}${btn('Retry bot','retry')}</div></aside></section>`,
          { flip:()=>{flip=!flip;draw();}, theme:()=>{lagoon=!lagoon;draw();}, back:cancel, leave,
            promote:p=>commit(promotion+p), retry:think }];
      }, 'chessTable');
    }
    draw(); observer.observe(panel,{ childList:true, attributes:true, attributeFilter:['hidden'] }); think();
  }
  setup();
}
