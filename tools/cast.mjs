// Who speaks with whose voice, for tools/voices.mjs. Every character has their own; s0 to s3 are the passers-by.
//   'Name | words': the start of a name in the voice library, and words from the rest of its title that tell it from others of that name. Further voices after a / are tried if the first cannot be had.
export const CAST = {
  nana: 'Grandma Oxley', pickles: 'Ozzy | quirky comedy raspy', al: 'Leo Ashcraft', greg: 'Giles | aristocratic', joan: 'Dusty Garner', duke: 'Ed | late night', contessa: 'Victoria | elegant dark aristocrat', phoenix: 'Julien | flamboyant', rita: 'Dolly | southern', homer: 'Timothy Pemberton', owl: 'Alistair | wizened storyteller / Eldrin | wise ancient', lou: 'Joe Davis', mae: 'Lana | upbeat', chick: 'Tibble Tink / Little Dude II / Nups / Ziggy', narrator: 'Grandfather Joe', gill: 'Old Pirate',
  p1: 'Kai', p2: 'Claudia Woods', p3: 'Gus | goofy', p4: 'Apple | quirky',
  'x-percival': 'Archibald | posh british / Winston | posh / Edmund | british', 'x-coral': 'Fiona | scottish / Maeve | irish / Marina', 'x-mire': 'Agatha | old witch / Hilda | old / Edith | old', 'x-clementine': 'Savannah | southern country / Daisy | southern / Georgia | southern', 'x-solstice': 'Willow | whimsical british / Ivy | gentle british / Hazel | british', 'x-doug': 'Barry | northern calm / Doug / Graham | northern', 'x-velma': 'Ruby B', 'x-dibbs': 'Herbie', 'x-bolt': 'Dale | deadpan', 'x-gale': 'Wilshi Eckerslyke / Olive / Elinor / Rachel', 'x-chickling': 'Goofy | nasal', 'x-marge': 'Zibby', 'x-rigby': 'Chris | boston tough', 'x-dolores': 'Carol | grandma', 'x-ilse': 'Elowen', 'x-olaf': 'Wilf', 'x-pim': 'Molly Cool', 'x-axle': 'Wade', 'x-lorraine': 'Maisy', 'x-ninety': 'Eugene', 'x-dusty': 'Earl | rugged', 'x-rivet': 'Jacob L. | military', 'x-coot': 'Jerry B. | commander gruff', 'x-gunther': 'Wendell', 'x-tweet': 'Teddy Twinkle', 'x-ned': 'Poe', 'x-trixie volt': 'Lola', 'x-smokey': 'Rusty Malone', 'x-bess': 'Katherine | eccentric',
  'x-rex': 'Game Show | host announcer energetic / Showman | host / Announcer | classic television / Presenter | charismatic', 'x-pip2': 'Sassy | funny quirky / Cheeky | funny / Squeaky | cartoon / Sidekick',   // the trivia show
  // the Fibbing Parlor
  'x-mortimer': 'Deep | #m / Mysterious | #m',   // made the same way as Quill
  'x-velvet': 'Flamboyant | #m / Theatrical | dramatic #m / Campy | #m / Vampire | theatrical #m / Showman | dramatic #m / Eccentric | british #m',   // the ghost who hosts Murder Most Fowl
  'x-pep': 'Bubbly | energetic #f / Cheerful | #f',   // made the same way as Quill
  'x-ember': 'Gruff | #m', 'x-lush': 'Glamorous | #f', 'x-silk': 'Smooth | #m', 'x-index': 'Prim | #f', 'x-creak': 'Old | #m', 'x-sugar': 'Sweet | #f', 'x-ode': 'Dramatic | #m', 'x-slate': 'Deadpan | #f',   // the birds you get to know, made the same way as Quill
  'x-wayward': 'Glamorous | #f / Bright | #f',   // made the same way as Quill
  'x-crumple': 'Pompous | #m / Posh | #m',   // made the same way as Quill
  'x-dottie': 'Warm | #f',   // the board hostess, made the same way
  'x-quill': 'Glamorous | #f / Velvety | #f',   // made on a Mac with Qwen3-TTS, not with ElevenLabs (tools/voices.mjs leaves them alone)
  'x-baroness': 'Baroness / Duchess | grand villain / Madame | theatrical dramatic / Countess / Victoria | dramatic #f', 'x-tuck': 'Nervous | #m / Jittery / Anxious / Squeaky | #m / Nerdy | #m',
  // the lounge of the phone games
  'x-mitzi': 'Lounge | jazzy #f / Showgirl | #f / Cabaret | #f / Broadway | #f / Flirty | mature #f / Glamorous | mature #f',
  // the races: crew chief, spotter, pit lane, steward, six rivals
  'x-wrench': 'Hank | gruff southern #m / Mechanic / Trucker | gruff / Cowboy | rough #m', 'x-tower': 'Commander | radio #m / Pilot | radio / Radio | intense #m', 'x-scoop': 'Reporter | excited news #f / Journalist | energetic / News | energetic #f', 'x-gavel': 'Judge | stern / Butler | stern / British | stern #m',
  'x-ada': 'Sharp | #f / Sassy | confident #f / Fierce | #f', 'x-bea': 'Bubbly | #f / Perky | #f / Cheerful | #f', 'x-cleo': 'Diva | #f / Glamorous | #f / Queen | #f', 'x-abe': 'Old Man | slow / Grandpa | slow / Elder | #m', 'x-buck': 'Redneck / Rowdy / Wild | #m', 'x-cyrus': 'Smooth | #m / Suave | #m / Velvet | #m',
  // the booth: two pairs, and the voice in the rafters
  'x-hank': 'Sports Announcer | energetic excited #m / Sportscaster | #m / Sports Commentator | #m / Commentator | energetic #m', 'x-birdie': 'Sassy | analyst witty mature #f / Sports | #f / Sarcastic | #f / Witty | #f', 'x-roz': 'Sports | energetic fast #f / Hype | #f / Announcer | energetic #f / Energetic | #f', 'x-duke': 'Coach | gruff #m / Veteran | gruff #m / Texan | #m / Southern | deep #m', 'x-horn': 'Stadium / Arena / Announcer | epic #m',
  // pirate radio, and the passers-by of the districts
  'x-static': 'Pirate Radio / DJ | late night #m / Radio Host | #m', 'x-moth': 'Whispery | #f / Conspiracy / Spooky | #f / Quirky | #f', n0: 'Hillbilly / Raspy | southern #m', n1: 'Cheery / Happy | #f', n2: 'Warm | slow #m', n3: 'Surfer / Laid Back | #m', n4: 'Bright | #f', n5: 'Dry | #m / Deadpan | #m', n6: 'Chatty / Cockney', n7: 'Easygoing / Chill | #m',
  // only at Christmas
  'x-santa': 'Santa | jolly magical #m / Father Christmas | magical / Saint Nick',
  // who babbles
  'b-host': 'Goblin / Gremlin / Cartoon | #m / Wacky', 'b-side': 'Chipmunk / Cartoon | squeaky #f / Pixie / Fairy',
  s0: 'Bubba Marshal', s1: 'Maya', s2: 'Boone', s3: 'Cera',
};
/** Who is recorded first, in case the credits do not reach for everybody. Whoever is not in here goes before all of them. */
export const FIRST = ['x-velvet', 'x-quill', 'x-dottie', 'x-mortimer', 'x-wayward', 'x-crumple', 'x-pep', 'x-ember', 'x-lush', 'x-silk', 'x-index', 'x-creak', 'x-sugar', 'x-ode', 'x-slate', 'b-host', 'b-side', 'x-tuck', 'x-baroness', 'x-wrench', 'x-tower', 'x-scoop', 'x-gavel', 'x-horn', 'x-hank', 'x-birdie', 'x-ada', 'x-buck', 'x-static', 'x-moth', 'x-roz', 'x-duke', 'x-bea', 'x-cleo', 'x-abe', 'x-cyrus', 'n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'x-santa', 'x-mitzi'];
/** Only the best will do: any voice of the library that takes credits, in finer sound, and it can be heard and chosen before it is recorded. */
export const RICH = ['x-santa'];
