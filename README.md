# Tony Squawk

A story campaign with a hangout for every chapter, split-screen arcade racing, and a party mode with 45 minigames, a forty-bird battle royale among them, for one to four players. The racers are flamingos; they handle like cars; it is 1976 in there.

## Play it

There is nothing to install first. The game runs on [Node.js](https://nodejs.org) 22 or newer: the launcher looks for it, and when it is missing or too old it fetches the official build from nodejs.org, checks it, and keeps it in `runtime/` inside the game folder (a 50 to 85 MB download, only once). Chrome is the browser it has been tested in.

**Windows:** download the game with the green **Code** button, **Download ZIP**. Unzip it, open the folder and double-click `Tony Squawk (Windows).bat`.

**Mac:** paste this into Terminal. It puts the game in your home folder, makes the app and opens it. Drag the app to the Dock if you like.

```bash
cd ~ && curl -fL https://github.com/balzer45/tony-squawk/archive/refs/heads/main.tar.gz | tar xz && cd tony-squawk-main && bash make-mac-app.sh && open "Tony Squawk.app"
```

**Linux:** paste this into a terminal. Afterwards Tony Squawk is in the applications menu.

```bash
cd ~ && curl -fL https://github.com/balzer45/tony-squawk/archive/refs/heads/main.tar.gz | tar xz && cd tony-squawk-main && bash "Tony Squawk (Linux).sh"
```

**Linux with an NVIDIA chip:** if Google Chrome is installed, the game opens in a Chrome window of its own that runs on the NVIDIA chip, with its own profile in `~/.local/share/tony-squawk-chrome`. Your usual browsing stays as it is. Saves, flamingos and seasons come along from the copies on disk; settings start fresh. To use your usual browser instead, start the game with `TONY_BROWSER=default bash "Tony Squawk (Linux).sh"`. The Graphics page of the options names the chip in use.

The Mac one is tested; the Windows and Linux launchers have not been run on real machines yet. The game runs at http://localhost:5178 and stops by itself after 12 hours without a visitor.

**Quit game** on the home menu saves, stops the small server behind the game and closes the window, or says that you can close it where the browser does not allow that.

**As an application of its own (Windows, Mac, Linux):** use the launcher with **App** in its name, for example `Tony Squawk (Windows App).bat`. The first start downloads the application frame, about 110 MB, checked before it is used. It is the same game and the same saves; friends on other computers still join in a browser.

**Updates** arrive by themselves. Starting the game from its launcher checks here for a newer version and swaps it in; without internet you play the one you have. Saves are not touched. Switch it off under Options, Automatic updates. The main menu shows your version. On a LAN everybody needs the same one.

**Saves** live in the browser you play in, and the game keeps a copy on disk in a folder of its own (`~/.local/share/tony-squawk-saves` on Linux, `~/Library/Application Support/tony-squawk-saves` on a Mac, `%APPDATA%\tony-squawk-saves` on Windows). If the browser loses them, or you open the game in another browser, they come back by themselves. Every Flamingsketball season is a file of its own in there, under `flamingsketball`.

**Moving your save:** To carry one to another browser or computer, open Save slots, copy the backup code, and paste it into Save slots on the other side.
**Test:** `npm test` (about a minute, uses all cores).

PlayStation, Xbox, Switch Pro, 8BitDo and generic controllers all work. Press any button to claim a seat. The keyboard has two layouts, so four people need at least two controllers. See Controls in the menu.

**Other computers:** LAN game, Host a game, then open the address it shows on the others. Each brings its own split-screen players, and the campaign can be played together. See [7. LAN games](docs/7-lan.md).

**Full screen:** the game fills the screen from your first click, key or button press. Switch it off under Options, Full screen. In Safari the first press has to be a click or a key. Hold Esc to leave for a moment.

**How long is a lap?** In Quick race and a LAN room, Lap length goes from about 30 seconds to 180; left alone, most laps take about a minute. Every lap has one giant moment (a cannon, a waterfall, a loop, a sea that parts); laps of 90 seconds and more have two. **Too hard, or too easy?** Computer rivals can be Chill, Groovy or Wild, in Quick race, the party lobby and a LAN room. **Just the humans?** Set them to Off. In Beak Ops you also choose how many computers there are and who is on which team.

**Sprint:** hold the right trigger in the sports games, or click the left stick in a hangout. On the keyboard it is Q, or comma for player 2.

**Friends and nemeses:** talk to any flamingo in a hangout or in the city. Every one has a temper, a mood and a memory, and what you say and do moves it towards friend or foe. A friend helps, and a nemesis follows you into your races and into the seasons and careers of the sports. Options: On, Friends only, or Off.

**Basketball:** Square shoots (hold it, let go in the green), Cross passes, Triangle jumps on defence, R2 sprints, and the right stick dribbles: flick it to get past a defender, since a sprinting bird needs a step or two to turn. Rivals line up and run plays. Bodies have weight: screens stop people, L2 with a shot in the air boxes out, and the ball is a real one that bounces off whatever it hits. Hold L1 for a screen and let go to send the screener to the hoop. The boss of the match can change the difficulty on the pause page. You play whoever has the ball; the rules card can tie you to one bird instead. Plays, screens, the post, coaching and the rest are in the controls list on the rules card and the pause page. Other controllers use the button in the same place. R1 switches passing by icon on and off, D-pad left picks man or zone defence, and a small arrow shows whom to guard. In quick play your flamingo brings the skills and badges of its career, or is good all round without one. The rules card sets three or five a side, the length of the quarters, the two clubs and how strict the referee is. The camera stands behind the play and faces the hoop under attack; D-pad up, V or N switches to the view from the side, and so does Options, Basketball camera. On the card of Flamingsketball you also find **Season mode** (run a club, or several with friends, for as many years as you like, with clubs you built yourself) and **Career mode** (play one flamingo from the beach to the Hall of Fame).

**Flamingenius:** a Disney trivia show for up to six players and computer rivals. Almost 4,900 clues on the films, the songs, the people and Disneyland itself, in four levels up to Park experts. Three ticks in your hand, then the light: buzz. Dottie introduces every subject before the first clue and says what belongs in it. Choose **Subjects, Custom** to tick the ones you want. Too hectic? Choose **Everybody answers**. Phones on the same Wi-Fi are the buzzers: press **Join with phones as buzzers** and scan the code. Controllers work too.

**Mingo Kingdom:** the same questions as a board game. Roll, walk round the park, win a pin in every land and take the castle. One bird at a time, no buzzer. Phones, controllers or one controller for everybody.

**Murder Most Fowl:** a phone game for one to eight. His Lordship is dead, and one of five portraits did it. Answer the questions of Peregrine Velvet, the ghost of a very great actor, to earn secret clues in the notebook on your phone. Get one wrong, and you have to come through one of ten rooms, where a candle may go out. Without a candle you are a ghost and play on. At dawn everybody names the murderer, the weapon and the room, and runs for the door. Find it in the party lobby under Phone party.

**The hosts:** Rex and Pip read the clues, Delphine Quill comes in as a guest with the newest ones, and Dottie presents the subjects. A question without a recording is babbled while you read along. If you like that better, choose **Hosts, Flamingo babble** and he does it all evening.

**Pirate radio:** come home from a campaign race and Radio Barnacle may be on the air, talking about how you did.

**Flamingo party:** the board game, in the party lobby and in a LAN room. Roll, buy golden eggs from the goose, and win the short minigame after every round. Triangle shows the map, and you can put a party away and carry on later. Twenty-one of its minigames are short ones, among them Flamin-Who?, where one of you is secretly a fox. Played on its own, Flamin-Who? is the Fibbing Parlor: everybody gets the same secret task but one, who has to bluff. Best with phones, about 900 tasks and words. You can also play those on their own from the party lobby, on a LAN and in the arcades of the campaign. Every minigame can be practised first, you choose which minigames come up, and the last two rounds are total chaos.

**Flockcar and Formula Flamingo:** two full car racing games, with flamingos at the wheel. Tracks follow the shape and length of real ones. **Driving** on the rules card is Balanced at first: the real car, with anti-lock brakes and a hand that catches it before it spins. Arcade has far more grip, Realistic is for those who want the whole thing. In Formula Flamingo you drive for one of eleven constructors with two cars each, chosen in the Car garage, and **Championship** on the rules card is a whole year of races with a title for the best driver and one for the best constructor. The rivals' speed goes from 0 to 110, they can adapt to you, and the Car garage has five sets of driving help, from Hatchling to Legend. Tune the car in the Car garage: wings, springs, gears, brake balance, tires. Pads, keyboard, mouse and steering wheels all steer, among them Moza and PXN; the garage has a walk through your wheel and pedals, and a **Sim rig** view without a steering wheel in the picture. A racing line shows where to drive and where this very car has to brake with its tires, fuel and damage; the garage turns it off, or shows it only before corners. Every race has its own storylines, told over the team radio by your race manager, a spotter, a reporter and the rivals themselves; **Storylines in car races** in the party lobby turns them off.

**Force feedback:** Logitech, Moza and PXN wheels, and others that speak the same standard, push back in the car games. Use Chrome, Chromium or Edge, and press *Connect force feedback of a wheel* in the Car garage. On Linux, run `Wheel force feedback (Linux).sh` once first.

**Golf:** aim, then press three times: start, power, and a clean hit on the green line. The rules card picks all eighteen holes, either nine, or three.

**Beakathlon:** hammer Cross to run, the faster the quicker, and use one other button to jump, plant or throw. A short card explains each event before it starts, and pressing run says you are ready. The rules card has all ten events, either day, a quick four, or any one event on its own.

**DualSense trigger effects:** open the game in Chrome or Edge on the computer it runs on, then click Options, **DualSense trigger effects** and pick the controller. It has to be a real click or Enter. The browser may ask again after the controller was unplugged. On Linux, a controller that does not show up there may need the `steam-devices` package. Computers that joined a LAN game through the browser address do not have the effects.

**Controllers swapped?** Open Controllers from the main menu, the party lobby, quick race, campaign or the pause menu. Everyone presses L + R in turn, player 1 first, then player 1 confirms.

**Look before you choose.** Rest on any map, board, event or minigame in a list to see it, on a song to hear it, and on a gun to see it turn.

**Text too small or too big?** It follows the size of your screen. Options, then **Text and menu size**, makes it smaller or larger.

**Runs slowly, or could it look better?** Options, then **Graphics**: Ultra, High, Medium or Low. *Advanced graphics* has every part of the picture on one page, names the graphics chip in use, and can find the best preset for your computer by itself. On a laptop with two chips, make sure that is the fast one; on Ubuntu and Kubuntu with an NVIDIA chip, `sudo prime-select nvidia` and a restart switch to it. Settings change how fine and how glossy the picture is, never what is in it. Everybody sees the same birds, cover, shadows and distance.

**A button does the wrong thing?** Options, then Set up controller buttons.

**Make your own flamingo:** Create your flamingo, in the main menu or the garage. It is the bird you play as everywhere.

**The car games** come in two looks: *Realistic* and *Classic*. Options, *Advanced graphics*, *Car games*. If a race runs slowly, try Classic first.

**Phones and tablets:** join from the phone's browser through a LAN game, held sideways, with a Bluetooth controller. The first time, a phone starts with the **Mobile** graphics preset. On an iPhone, tap Share, then **Add to Home Screen**, and open the game from its icon for full screen; the icon keeps saves of its own. A friend in another house can join through Tailscale: the LAN screen shows that address too. Tested at the size of a phone, not yet on a real one.

| Doc | Covers |
|---|---|
| [1. Architecture](docs/1-architecture.md) | Modules, frame loop, scene states, HUD, audio and music, art styles |
| [2. Physics and controllers](docs/2-physics-and-controllers.md) | Equations, drift state machine, DualSense and rumble |
| [3. Track generation](docs/3-track-generation.md) | Splines, crossing checks, mesh, biomes, hazards, World War Two |
| [4. Campaign and data](docs/4-campaign-and-data.md) | Leagues, AI, economy, upgrades, garage previews, save format |
| [5. Roadmap](docs/5-roadmap.md) | What is done, what is next |
| [6. Party mode](docs/6-party.md) | The 45 minigames, how upgrades help, points and pay |
| [7. LAN games](docs/7-lan.md) | Hosting, joining, keeping computers in step |
| [8. Story](docs/8-story.md) | When scenes play, the cast, adding a scene |
| [11. Voices](docs/11-voices.md) | Who speaks, how lines are recorded, the babble |
| [9. Hangouts and fishing](docs/9-hangouts.md) | The five places, their people, money, fish |
| [10. Updates](docs/10-updates.md) | How updates arrive, and how to release one |
| [The book](docs/the-book.md) | The campaign's whole plot. Spoilers |

**Flockland Resort:** a life-size resort to walk and ride through, from the main menu, for one to four players. Its ground plan in `data/resort.json` is derived from [OpenStreetMap](https://www.openstreetmap.org/copyright) data, © OpenStreetMap contributors, and is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). `tools/resort.mjs` makes it, and `tools/resort-water.mjs` then finds the routes of the boats. The rides indoors are in `src/resort/halls.js` (the tracks), `scenes.js` (what is in every room) and `songbook.js` (their music, written for the game). The game is not connected with any real resort. The park has its own songs: 208 recordings in `data/park`, written and rendered by `tools/parkmusic.py`, all original.

`milestone-1/` is a frozen copy of the first playable build; run `npm install` inside it first. The 3D library is [three.js](https://threejs.org), MIT licensed.
