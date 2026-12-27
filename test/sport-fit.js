// Dev helper for /?debug: walks through every screen of the seasons and careers in Flootball, Beaksball and the Beakiful Game (walk(2, ['soccer'])) and keeps them for menu-fit.js. F = await import('/test/sport-fit.js'); F.walk(3); later F.state, then (await import('/test/menu-fit.js')).check('~').
import { seen } from './menu-fit.js';
export const state = { log: [], done: false, error: '' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), card = () => document.querySelector('.card'), all = (q) => [...document.querySelectorAll(`.card ${q}`)];
const note = () => { const html = document.querySelector('#panel').innerHTML, k = `${card().querySelector('h2')?.textContent}~${all('[data-do]').map((b) => b.dataset.do).filter((d, i, L) => L.indexOf(d) === i).join()}`; if ((seen.get(k)?.length ?? 0) < html.length) seen.set(k, html); };
const press = async (b) => { if (!b) return false; b.click(); await wait(50); note(); return true; }, K = (t) => press(all('button').find((b) => b.textContent.includes(t))), back = async () => (await K('Back')) || K('Done'), look = async (t) => { const what = () => all('[data-do]').map((b) => b.dataset.do).join(), was = what(); return (await K(t)) && what() !== was && back(); };
export async function walk(years = 3, games = ['flootball', 'baseball'], modes = ['Season', 'Career']) {
  try {
    for (const id of games) for (const mode of modes) {
      window.__game.party.begin([id]); await wait(900); await K(`${mode} mode`); await wait(500); await K(`New ${mode.toLowerCase()}`);
      for (const l of ['Your ', 'Position', 'Born for', 'You control', 'Season length', 'you play', 'Computer rivals']) await look(l);
      await K(mode === 'Season' ? 'Start the season' : 'Start as'); await wait(200); if (mode === 'Career') await press(all('.item')[1]);
      for (let y = 0; y < years; y++) {
        for (let i = 0; i < 5; i++) { await K('Work this one out'); if (await K('Listen')) { await press(all('[data-do=say]')[i % 2]); await K('Go on'); } }
        for (const d of ['Standings', 'Results', 'News', 'Past seasons', 'League leaders', 'Choose', 'Skills', 'Specialties', 'Goals', 'Career so far', 'Your page']) await look(d);
        if (await K('Settings')) { await look('you play'); await back(); }
        if (await K('Trades')) { await press(all('.item')[3]); await press(all('.item')[0]); await press(all('[data-do=get]')[2]); await back(); await back(); }
        for (const d of ['Roster and', 'Free agents', 'Team']) if (await K(d)) { await press(all('.item').at(-1)); await look('What would others'); await look('Change places'); await look('Your position'); await back(); await back(); }
        if (await K('Agent')) { await look('Ask to leave'); await back(); }
        await K('Work out more'); await K('To the end'); await look('Playoff bracket'); for (let i = 0; i < 14; i++) if (!(await K('Work this one out')) && !(await K('See how'))) break;
        await look('Playoff bracket'); await K('On to'); await K('Clear out'); await press(all('[data-do=draft]')[0]); await K('Let the scouts'); if (await K('Contracts that')) await back(); await press(all('[data-do=sign]')[0]);
        state.log.push(`${id} ${mode} ${y}: ${card().innerText.slice(0, 80).replace(/\s+/g, ' ')}`); await K('Start year');
      }
      if (mode === 'Career') { await K('Work out more'); await K('To the end'); for (let i = 0; i < 14; i++) if (!(await K('Work this one out')) && !(await K('See how'))) break; await K('Clear out'); await press(all('[data-do=sign]')[0]); if (await K('Retire')) await K('Retire'); note(); } if (await K('All ')) await back();
    }
  } catch (e) { state.error = `${e.stack}\n${card()?.innerText.slice(0, 200)}`; }
  state.done = true;
}
/** The same for the tours in tennis, golf and the Beakathlon. */
export async function tour(years = 2, games = ['tennis', 'golf', 'decathlon'], modes = ['Season', 'Career']) {
  Object.assign(state, { done: false, error: '' }); try {
    for (const id of games) for (const mode of modes) {
      window.__game.party.begin([id]); await wait(900); if (!(await K(`${mode} mode`))) throw new Error(`${id} has no ${mode}`); await wait(500); await K(`New ${mode.toLowerCase()}`); for (const l of ['Born for', 'you play', 'Computer rivals']) await look(l); await K(mode === 'Season' ? 'Start the year' : 'Start as'); await wait(200);
      for (let y = 0; y < years; y++) {
        for (let i = 0; i < 9; i++) { (await press(all('[data-do=enter]')[0])) || (await K('Work this one out')) || (await press(all('[data-do=rest]')[0])); if (i === 1 || i === 4) for (const d of ['The draw', 'Leaderboard', 'Last draw', 'Last leaderboard']) await look(d); if (await K('Listen')) { await press(all('[data-do=say]')[i % 3]); await K('Go on'); } }
        if (await K('World ranking')) { await press(all('[data-do=tab]')[1]); await press(all('[data-do=who]')[2]); await back(); await back(); } for (const d of ['Calendar', 'News', 'Past years', 'Skills', 'Specialties', 'Goals', 'Agent', 'Your team', 'Career so far', 'Your page', 'Choose', 'Settings']) await look(d);
        await wait(200); await K('Work out more'); await wait(200); await K('This tournament') || await K('The next tournament'); await wait(300); await K('Work out more'); await wait(200); await K('The rest of the year'); await wait(400); state.log.push(`${id} ${mode} ${y}: ${card().innerText.slice(0, 110).replace(/\s+/g, ' ')}`); await look('World ranking'); await K('Start year');
      }
      if (mode === 'Career') { await wait(200); await K('Work out more'); await wait(200); await K('The rest of the year'); await wait(400); await K('Retire'); await wait(200); await K('Retire'); note(); } if (await K('All ')) { await K('Delete a'); await back(); await back(); }
    }
  } catch (e) { state.error = `${e.stack}\n${card()?.innerText.slice(0, 200)}`; } state.done = true;
}
