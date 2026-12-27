// The Grand Tour, the side quest that opens when the story is over: five sheets of Marguerite's map with four runs each, and the great run that nobody ever started. Plain data; the rules are in atlas.js.
// kind: 'race' and 'final' want the podium, 'stamps' wants `need` golden stamps carried to the finish, 'doors' wants you still running when the last door has closed, 'duel' is you against Cornelius Crumple.
// via: the worlds, in order. The first run of every sheet used to stand in the story's own chapters, and keeps its id, so whoever ran it then has it done already.
const run = (id, kind, name, via, o = {}) => ({ id, type: 'tour', kind, name, via: via.split(' '), ...o });

export const SHEETS = [
  { name: 'The Sunny Side', set: 'motel', gift: ['hat:papership'], events: [
    run('motel-tour', 'race', 'The First Fold', 'salt dawn boardwalk bazaar blossom'),
    run('atlas-1-stamps', 'stamps', 'Postcards from Somewhere', 'boardwalk garden dawn blossom volcano', { need: 7 }),
    run('atlas-1-doors', 'doors', 'Closing Time', 'bazaar salt volcano garden concrete'),
    run('atlas-1-duel', 'duel', 'The Shortcut Salesman', 'dawn bazaar boardwalk blossom temple')] },
  { name: 'Weather Permitting', set: 'front', gift: ['palette:airmail'], events: [
    run('front-tour', 'race', 'Mail from Nowhere', 'war frozen clouds swamp volcano'),
    run('atlas-2-stamps', 'stamps', 'Lost in the Post', 'clouds war temple frozen works fire', { need: 8 }),
    run('atlas-2-doors', 'doors', 'Last Collection', 'fire swamp war clouds frozen'),
    run('atlas-2-duel', 'duel', 'Sign Here, Please', 'frozen volcano war works clouds')] },
  { name: 'After Dark', set: 'city', gift: ['hat:compassrose'], events: [
    run('city-tour', 'race', 'Seams in the Dark', 'concrete casino metro moon swamp'),
    run('atlas-3-stamps', 'stamps', 'Night Watch', 'metro bazaar casino works concrete moon', { need: 9 }),
    run('atlas-3-doors', 'doors', 'Last Train', 'works metro moon concrete swamp casino'),
    run('atlas-3-duel', 'duel', 'Pocket Size', 'casino moon bazaar metro concrete')] },
  { name: 'Under the Paper', set: 'light', gift: ['palette:blueink'], events: [
    run('light-tour', 'race', 'One Page to Go', 'sunken cavern temple volcano frozen'),
    run('atlas-4-stamps', 'stamps', 'Low Tide', 'cavern sunken garden swamp temple dawn', { need: 10 }),
    run('atlas-4-doors', 'doors', 'Hold Your Breath', 'temple sunken fire cavern boardwalk frozen'),
    run('atlas-4-duel', 'duel', 'The Old Start Line', 'sunken dawn cavern blossom temple clouds')] },
  { name: 'The Edge of the Page', set: 'edge', gift: ['hat:sandwiches'], events: [
    run('edge-tour', 'race', 'The Whole Map', 'toys candy clouds garden moon fire'),
    run('atlas-5-stamps', 'stamps', 'The Small Print', 'candy toys works blossom metro casino garden', { need: 12 }),
    run('atlas-5-doors', 'doors', 'Folding Up', 'moon toys fire candy works swamp cavern'),
    run('atlas-5-duel', 'duel', 'The Last Crease', 'clouds toys metro candy moon sunken')] },
];
export const FINAL = run('atlas-final', 'final', 'The Grand Tour', 'salt war casino sunken toys fire boardwalk', { gift: ['palette:goldenatlas', 'hat:goldenatlas'] });
/** The quest as the campaign sees it: one more league, which is on nobody's tab. */
export const ATLAS = { id: 'atlas', name: 'The Grand Tour', field: 12, pay: 16, events: [...SHEETS.flatMap((S) => S.events), FINAL] };
/** Which sheet a run is on, from 0. The great run comes after them all. */
export const sheetOf = (id) => { const k = SHEETS.findIndex((S) => S.events.some((e) => e.id === id)); return k < 0 ? SHEETS.length : k; };
/** What finishing the last run is worth, on top of the race: [shrimp bucks, sequins]. */
export const TREASURE = [40000, 20000];
