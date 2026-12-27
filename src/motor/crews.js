// The garage area: who drives for whom, in which colors and with which number. All of them live in the flock's own world.
/** Formula teams: [name, main color, second color, two drivers with their numbers]. */
export const TEAMS = [
  ['Scarlet Ibis', '#d8131f', '#ffe14a', [['Carlo Beakclerc', 16], ['Louie Hamwing', 44]]],
  ['Silver Heron', '#c9d3d6', '#19d3c0', [['Georgie Rustle', 63], ['Kiki Antonelly', 12]]],
  ['Papaya Plume', '#ff8000', '#1d1d24', [['Lando Nestris', 1], ['Oskar Pinkastri', 81]]],
  ['Crimson Kite', '#1b2a63', '#ff2b45', [['Max Featherstappen', 3], ['Isla Hatchar', 6]]],
  ['Emerald Egret', '#0f6b52', '#c8f24a', [['Fernanda Alonswan', 14], ['Lance Strut', 18]]],
  ['Azure Avocet', '#2a8bff', '#ff8fd0', [['Pierre Gosling', 10], ['Franca Coopinto', 43]]],
  ['Royal Gannet', '#1f49c8', '#f2f6ff', [['Alix Albirdon', 23], ['Carla Sandpiper', 55]]],
  ['Racing Rooks', '#eef0f6', '#2342d8', [['Liam Lawswan', 30], ['Arvi Lindbird', 41]]],
  ['Haaslet Finch', '#f4f4f4', '#d41c2c', [['Esti Ocoon', 31], ['Ollie Beakman', 87]]],
  ['Four Feathers', '#8d9298', '#f0431d', [['Nico Hulkenbird', 27], ['Gabi Birdoleto', 5]]],
  ['Golden Eagle', '#14151a', '#e2b64a', [['Checo Perch', 11], ['Valtteri Bottail', 77]]],
];
/** Two cars for every constructor. picks: { car: constructor or null } for the cars with a player in them, n: how many cars there are, order: the constructors in the order they are filled up. Gives [constructor, first or second driver] for every car. A player takes the second seat first, so the team's leader stays on as team mate. */
export function gridOf(picks, n, order) {
  const out = Array(n).fill(null), left = TEAMS.map(() => [1, 0]), had = []; for (const [i, t] of Object.entries(picks)) { const free = (x) => x !== null && x !== undefined && left[x]?.length, want = free(t) ? t : order.find((x) => left[x].length === 2 && !had.includes(x)) ?? order.find(free); if (want === undefined) continue; out[i] = [want, left[want].shift()]; had.push(want); }
  const rest = [...new Set([...had, ...order])].flatMap((t) => [...left[t]].sort().map((k) => [t, k])); for (let i = 0; i < n; i++) out[i] ??= rest.shift() ?? [i % TEAMS.length, 0]; return out;
}
/** How a driver of a constructor looks on the grid. */
export const seatOf = ([t, k]) => { const T = TEAMS[t], d = T[3][k]; return { name: d[0], no: d[1], a: T[1], b: T[2], team: t, by: T[0], art: 0 }; };
/** Points by constructor, best first: [{ team, points, cars: [birds] }]. The same points: whoever has the better single result. */
export const makers = (birds) => { const M = new Map(); for (const b of birds) { const m = M.get(b.car.team) ?? { team: b.car.team, points: 0, cars: [] }; m.points += b.points; m.cars.push(b); M.set(b.car.team, m); } const top = (m) => Math.min(...m.cars.map((b) => b.place)); return [...M.values()].map((m) => ({ ...m, cars: m.cars.sort((a, b) => a.place - b.place) })).sort((a, b) => b.points - a.points || top(a) - top(b)); };
/** Stock car entries: [driver, number, main color, second color, stripes: a number that picks the paint scheme]. The sponsors are shops from the hangouts. */
const S = (list) => list.map(([name, no, a, b, art, by]) => ({ name, no, a, b, art, by }));
export const ENTRIES = S([
  ['Dale Wingheart', 3, '#15161c', '#e0e4ea', 0, 'Shrimp Shack'], ['Kyle Larkson', 5, '#1c4fd8', '#ffffff', 1, 'Pond Parts'], ['Chase Eggliott', 9, '#1665d8', '#ffd21f', 2, 'Beak & Bolt'], ['Denny Hatchlin', 11, '#6a2bd0', '#ff8a1f', 3, 'Flock Freight'],
  ['Ryan Bluejay', 12, '#ffd21f', '#1a1a20', 0, 'Marsh Motel'], ['William Bywing', 24, '#e2281c', '#ffd640', 4, 'Boardwalk Paint'], ['Joey Loganberry', 22, '#ffe018', '#d81626', 1, 'Lagoon Oil'], ['Tyler Reddish', 45, '#d01530', '#111318', 2, 'Hoop Dreams'],
  ['Bubba Wattle', 23, '#f2f2f2', '#d81626', 3, 'Rooftop Tacos'], ['Christopher Bill', 20, '#ffcf1c', '#20242c', 4, 'Tail Tools'], ['Ross Chastwing', 1, '#e23a1c', '#ffffff', 0, 'Melon Stand'], ['Brad Beakslowski', 6, '#0f3fa8', '#ff7a1f', 1, 'Plume Motors'],
  ['Alex Bowtail', 48, '#7a3ae0', '#ffffff', 2, 'Feather Bank'], ['Ty Gulls', 54, '#0c9a4e', '#f4f4f4', 3, 'Neon Noodles'], ['Chris Quacker', 17, '#101f4a', '#ff9a1f', 4, 'Fifth Third Egg'], ['Austin Cygnet', 2, '#f4f4f4', '#d81626', 0, 'Alternators'],
  ['Josh Berrybird', 21, '#e01c24', '#ffffff', 1, 'Timber Nest'], ['Carson Hocoot', 77, '#ff5fa8', '#1a1a22', 2, 'Moonbase Soda'], ['Daniel Swanrez', 7, '#1aa05a', '#e01c24', 3, 'Cactus Cola'], ['Chase Biscotti', 19, '#c51a2c', '#ffd21f', 4, 'Pro Wax'],
  ['Shane van Gosling', 97, '#0b0d14', '#35e0c0', 0, 'Kiwi Crate'], ['Ricky Stoathouse', 47, '#d9d41c', '#1c3fa0', 1, 'Corner Store'], ['AJ Allmendingo', 16, '#ff8a1f', '#17325e', 2, 'Skewer Bros'], ['Michael McDowny', 71, '#1f6bd0', '#ffffff', 3, 'Early Bird'],
  ['Todd Gullilan', 34, '#e4e8ee', '#1d56b0', 4, 'Frontier Feed'], ['Noah Gragsong', 4, '#111217', '#7ee21c', 0, 'Slime Time'], ['Zane Smitheron', 38, '#1a52b8', '#ff4a2a', 1, 'Speedy Feet'], ['Cole Custardo', 41, '#e8bd1c', '#1a1a20', 2, 'Hay Bale'],
  ['Erik Joneswing', 43, '#38b8ff', '#e01c24', 3, 'Petty Cash'], ['John Hunter Nestchek', 42, '#0a2f7a', '#f2f2f2', 4, 'Dollar Nest'], ['Cody Warebill', 51, '#2440c0', '#ff2f3f', 0, 'Rick\'s Rafts'], ['Ty Dillwing', 10, '#30353f', '#ffb51c', 1, 'Sea Best'],
  ['Riley Herbswan', 35, '#3ad0e8', '#14305a', 2, 'Monster Mud'], ['Connor Zilwing', 88, '#e01c5a', '#f7f7f7', 3, 'Weather Birds'], ['Ryan Peepce', 60, '#e9e4d2', '#0f3fa8', 1, 'Barn Owl Tools'], ['Corey Heron', 67, '#101318', '#ff4fd0', 2, 'Night Market'],
  ['Corey LaJuck', 78, '#4a5a30', '#ffd21f', 4, 'Camp Lantern'], ['Jimmie Johnswan', 84, '#0b4fc0', '#a8ff3a', 0, 'Seven Up Late'],
  ['Martin Truegull', 56, '#1a1a1a', '#ff9d1c', 1, 'Outpost'], ['Katie Leggybird', 66, '#ff69b4', '#ffffff', 2, 'Pink Slips'],
]);
export const RIVAL_COLORS = ['#ff3f97', '#35c4ff', '#ffd21f', '#4fe07f'];
/** What car i of this race looks like and who is in it. Players keep their own name and color. */
export function crewOf(kind, i) {
  if (kind === 'grand') { const t = TEAMS[i % 11], d = t[3][Math.floor(i / 11) % 2]; return { name: d[0], no: d[1], a: t[1], b: t[2], team: i % 11, by: t[0], art: 0 }; }
  const e = ENTRIES[i % ENTRIES.length]; return { ...e, team: i };
}
