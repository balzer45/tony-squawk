# 7. LAN games

One computer hosts, the others join from a browser or from their own copy of the game. Each has its own full screen and brings one to four players. Up to eight people in races, Beak Ops and the battle royale, six in the other minigames, at most eight computers. The campaign works too, with up to eight players in one story. Every computer needs the same version of the game.

## Playing

1. Host: **LAN game**, **Host a game**. The room shows an address.
2. Others: open that `https://` address and accept the warning, or start their own copy, pick **LAN game** and type the address without `https://`.
3. Host: choose a race or minigame, then **Start**. Beak Ops adds its mode, map and twist here, the battle royale its teams. **Beak Ops loadouts** sets up everybody at that computer.

After an update, open the game from its launcher: it replaces the outdated server still running in the background.

## The campaign together

Host: under **Play**, pick **Campaign**, then **Start**. It plays the campaign on the host's computer, from wherever that has got to.

- **Everybody** walks about in the hangout, talks, fishes, shops and answers in the cutscenes. Anybody may pick a race, a party game or **Next**; a notice gives the others four seconds.
- **Guests** bring their own flamingo, upgrades and money, and keep what they earn and buy. Their own campaign stays as it was. Whoever has earned less than somebody else in the party is asked once whether they want to catch up, and with whom. It is also under **Who is playing** on the race board.
- **City conversations.** The host can answer typed lines with built-in dialogue even with no model installed. Each computer plays its own available voices.
- **Progress** (events, story, feathers, fish log) belongs to the host's save.
- **Shops and menus** are one computer's business: the others play on. Pausing a race pauses it for everyone.
- **Coming and going** is fine at any time. In a hangout you appear at once, otherwise at the next stop. Cup points wait for you.

The warning appears because the hosting computer signs its own certificate. Controllers need it: browsers refuse them on a plain `http://` address. Both computers must be on the same network, and the host's firewall may ask to allow Node.

## Waiting for each other

Friends on phones, or in another house through Tailscale, have slower lines. The host asks every computer a question down the same line as the game itself (`src/net/pace.js`). The longer the answer takes, the more that computer still has to work through. Nothing new begins until everybody has answered quickly:

- **A race or minigame** starts once every computer has built it and has caught up. Everybody sees who is being waited for. After 8 seconds the host may start without them, after a minute it does so by itself.
- **Between two stops of the campaign** (results, hangouts, scenes) the host waits up to 20 seconds.
- **Phone games** wait up to 8 seconds for every phone to answer, or to come back if it has just dropped out.

A line that is always slow does not count as behind: each one is measured against its own usual delay.

## The door

`server.mjs` listens to this computer only. **Host a game** makes `lan-server.mjs` open a second port (5188) that serves the game's own files and nothing else in the folder. It shuts when the host leaves. Joining needs a page from that address or from the visitor's own computer; other web pages are turned away. Everything from another computer is checked on arrival (`cleanCrew`, `cleanTable`, `readOut`, `readInput`).

Phones as buzzers for Flamingenius, and as die and answer sheet for Mingo Kingdom, use a second door of the same kind (port 5198, `/phones/` in `server.mjs`), with one page and nothing else. It is separate from LAN games and needs no room.

## Staying in step

| Part | File | Job |
|---|---|---|
| Room | `src/net/lan.js` | Lobby, the recipe for a match, pause, results |
| Campaign | `src/net/camp.js` | Takes everybody to the same scene, hangout, race and results |
| Who is who | `src/net/crew.js` | Names, teams, the shared crew, checking what arrives |
| Host and guest ends | `src/net/wire.js` | Input in, changes out, playback, prediction |
| Differences | `src/net/graph.js` | Numbers every object in a simulation the same way on both sides and sends what changed |

Only the host simulates. Everyone builds the same match from the same recipe, then the host sends changes, events and marks 60 times a second, about 1.5 KB each time. Guests play that back 20 to 50 ms behind, so uneven arrival does not show.

Guests run their own birds ahead with the real movement code (`stepFlamingo`, or a minigame's `foresee`), replaying what was pressed since the host's last word. That runs on its own steady clock; disagreements fade out over a few frames. Flamingo-Go notes and baseball swings are judged by the picture the guest was looking at.

**The same world everywhere.** Every computer draws the road itself from the race code. Browsers and processors disagree about the last digit of `Math.sin` and friends, and until 0.22.1 that was enough for some roads to come out different or start on another side: for the visitor everybody vanished at the start and they ran the wrong way. Files that build worlds now use `src/core/steady.js`, which gives the same answer everywhere, and never `**`. As a safety net each visitor reports a mark of its road (`roadMark`) before the start; if it differs, the host sends its own road along.

Seats: `human` 0 to 3 are at this screen, 4 and up at another computer, −1 is a rival. `sim.locals()` gives this screen's players, `sim.humans()` everybody. New minigames work without network code as long as their state is plain objects, arrays, numbers or an `Int8Array`.

`T()` in `main.js` is the campaign on screen: the host's table during a LAN campaign, your own save otherwise. `mine()` is always your own save, and money and shopping go there. While one player shops, their hangout is parked: still running, not drawn.

A covered browser window stops sending; after half a second its birds let go of the controls. If a computer drops out, rivals take over its birds; in a humans-only race they retire.

## Checked

`test/lan.test.mjs` joins a host and guest by a pretend cable, up to 40 ms late with jitter: the guest's bird moves about as evenly as the host's. `test/lan-campaign.test.mjs` covers the campaign: eight people in every event, leaving and coming back in a cup, every hangout over the same cable, and nonsense arriving. `test/lan-door.test.mjs` covers the door. `test/same-road.test.mjs` builds roads, islands and golf courses with maths that is off by the last digit and expects the same result; 84 roads also came out the same in the engines of Chrome, Safari and Firefox. In the browser, on one Mac: four against four split screen in a race and Beak Ops, all 14 minigames two against two, and eight computers' worth of connections with the host at 120 fps. The campaign was played in two windows with `test/camp-check.js`: scenes, hangout, shops, cup, party game, crib night, and eight players. Not yet tried between two real computers.

## Season mode on a LAN

Choose Flamingsketball in the room, then Season mode. Up to eight players, from any mix of computers, play for one club or each run their own: choose Clubs when the season starts, or Players and clubs later. The host's computer keeps the league and moves it on from day to day. Whoever runs a club trades, signs, drafts and picks its system from their own computer: the order is done there at once, goes to the host, and the host has the last word (`RUN` in `party/seasonMenu.js`). Everybody else can look at everything and send ideas for trades. Before each match the sides screen opens on every computer. The code is in `net/club.js` and `askSides` in `net/lan.js`. Career mode is in the room too: the career and its screens stay at the host, and the others join its matches on either side. Clubs that somebody built travel with the match (`deal.built`).

**Flootball, Beaksball and the Beakiful Game** have Season mode and Career mode in the room as well. The office stays on the host's screen; the others wait in the room and come along to every match, on either side.

**Flamin-Ace, Flamingolf and the Beakathlon** have them too. In a season everybody in the room enters the tournaments with their own flamingo. Whoever has no match takes over one of the rivals, or watches: Settings, Players without a match.

Basketball matches on a LAN have a bench on both sides, so substitutions and timeouts work for every player. In quick play every flamingo brings the skills and badges of its own career; **Skills and badges** in the room makes everybody the same instead.

**Editing rosters.** In a season on a LAN only the computer that has the season can edit rosters. Everybody else sees the changes at once.

**Flamingo party.** Choose it under Play in the room: board, rounds, minigames, number of flamingos. Before each minigame every computer shows the rules, and the host picks Play or Practice first (`rules` and `match` in `net/party.js`). A practice round is an ordinary match with its own seed whose result nobody counts. Up to six people. The host's computer works out the board (`net/party.js`) and sends what happened; every computer shows it at its own pace and sends back only what its players choose. The minigames in between are ordinary LAN matches. If a computer leaves, computer birds play on for it. Whoever joins during a party watches until the next one. A LAN party cannot be put away for later.

LAN rules version: 132. All computers need 0.80.0 or newer.

## Friends and nemeses on a LAN

They live in the host's save. The host's option counts for everybody, talks and entrances are part of the hangout that is mirrored to all, and in seasons and careers the words before and after a match are on the host's screen, like the office itself.

## The shortcut road (wire 128)

Which of the two roads a bird is on (`via`) travels with the rest of it, and a guest works out its own bird's way through a mouth itself. An older copy would not know the word `/SHORTCUT` and would draw a road without one.

## The bench in the team sports (wire 127)

A substitution only changes who is standing in a seat, so a bench is cheap to send: `s.reserves` (the warm birds of each side, with their places, names, looks and what is left of them), `b.position`, `b.energy`, `b.who` and `b.starter` are numbers and plain objects and travel like the rest. Host and guests need the same wire version, because a swap moves a bird reference through `who` on both sides at once.

`S`, the numbers a bird is made of, still does not travel (`SKIP` in `net/graph.js`). In Flamingsketball the guest measures a bird who walks on again from its own `people`, before it is played ahead: `GuestWire.reseat` in `src/net/wire.js`, called at the top of `GuestWire.predict`. `PartySession.reseat` is a different job — it dresses the same bird (clothes, model, sound, rumble, camera) and does not touch `S`. In the three field sports the guest keeps the numbers of the bird who went off; nothing there reads `S` on a guest, so nobody sees it. The place, the name, the tired legs and the book are the same everywhere, and `test/rotation-lan.test.mjs` checks all of it over a pretend cable. Two real computers have not been tried.

## Team sports (wire 126)

Player measurements and movement profiles add objects to the shared simulation graph. Host and guests need the same wire version so that player references still match, including after substitutions.

## City fights (wire 125)

The host runs encounters, wing strikes, gun hits and knockouts. L1 already travels with the normal inputs. The graph carries swing times, fighter states and host damage percentages. Guests cannot override the host. PvP starts off.
