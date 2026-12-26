// Everything the phone games ask, all written for this game. No rules here.
const rows = (t) => t.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));

/** Beak to Beak: a line to finish, and three things a computer bird would say. */
export const QUIPS = rows(`
The worst thing to hear from your dentist|Oops|I have always wanted to try this|Whose tooth was that?
A bad name for a cruise ship|The Slow Leak|Titanic Two|Swim Home
The real reason flamingos stand on one leg|The other one is on vacation|They lost a bet|Rent is charged per foot
Something you should never say at a wedding|I give it a week|I object, just for practice|Is this the buffet line?
A terrible flavor of ice cream|Warm gravel|Tuesday|Grandpa's slippers
What the moon is thinking right now|Stop pointing|I need a sunscreen|Nobody visits anymore
The worst superpower|Slightly wet hands|Talking to furniture|Flying, but only backward
A rejected name for a perfume|Eau No|Damp Basement|Third Day of Camping
What the dog is really saying|I ate it and I would do it again|The mailman knows too much|Throw it properly this time
The last thing you want to find in your shoe|Another foot|A small landlord|Soup
A bad slogan for an airline|We usually land|Bring a sweater and a parachute|Close enough to your destination
What a snowman does in the summer|Works as a puddle|Regrets everything|Rents out his nose
The worst advice from a fortune cookie|Do not turn around|This was the last cookie|Ask for your money back
Something you should not shout in a library|Bingo|Found the snake|Karaoke starts now
A new rule for the Olympics|Everyone must bring a goose|Naps count|The slowest one drives home
The secret ingredient in grandma's soup|Revenge|A different soup|Gravel, for texture
What aliens will say when they land here|Is this the restroom?|We are here for the flamingos|Sorry, wrong planet
A terrible thing to put on a birthday cake|A smaller, angrier cake|Your tax return|Real candles, unlit, for safety
The worst theme for a school dance|Dentistry|A Night With the Principal|Bring Your Own Chair
What your phone would say if it could talk|Put me down|You typed what?|I saw that
A bad name for a boat rental|Glub Glub Boats|You Bail, You Sail|Mostly Floats
The least scary ghost|One that folds laundry|The ghost of a sandwich|Boo-ris from accounting
What penguins do when nobody is looking|Fly|Undo one button|Practice walking normally
A strange thing to collect|Other people's sighs|Left socks, right feet|Slightly used soup
The worst thing about being a pirate|The paperwork|Sand in the parrot|Everybody steals your pen
A bad excuse for being late|My shoes disagreed|I was early, but for tomorrow|Traffic in the hallway
What should be printed on every pillow|Still here?|This side drool|Do not think about the spider
The worst job at a circus|Assistant cannonball|Clown car mechanic|Elephant tooth flosser
A terrible name for a baby|Password|Kevin the Second, but first|Refund
What the ocean is hiding|A second ocean|My sunglasses|Everybody's flip-flops
Something a robot would find romantic|A fully charged battery|Matching screws|Turning each other off and on again
A bad thing to say on a first date|My mother is under the table|I brought a spreadsheet|Do you validate parking?
The worst thing to win in a raffle|Another ticket|A goose, no returns|The bill
What clouds are really made of|Lost homework|Sheep that gave up|Used bathwater
A new holiday everybody needs|National Do Over Day|The Feast of Leftovers|Second Saturday
The worst thing to knit|A ladder|Soup bowls|Your own alibi
What the cat has planned for tonight|A meeting on your face|Three laps, no reason|Pushing the last glass
A terrible sound for an alarm clock|Your own voice, disappointed|Slow clapping|Someone eating soup
The first rule of Flamingo Club|One leg at a time|Do not talk about herons|Shrimp is mandatory
Something you never want to hear a pilot say|Does anybody have a map?|Watch this|I will just look it up
What dinosaurs would complain about today|Short sleeves|The price of ferns|Birds acting superior
A bad name for a hair salon|Oops, Next|The Regret Shed|Close Your Eyes
What is really at the end of the rainbow|A parking ticket|The other half of my sock|A gift shop
The worst gift for a teacher|A louder bell|More homework|An apple with a bite taken out
A strange thing to say to a horse|Nice shoes|I also sleep standing up|Your place or the barn?
The worst pizza topping|A smaller pizza|Shampoo|One long hair, on purpose
What goldfish forget first|The castle|Their password|Whether they are wet
A bad name for a rock band|Mild Discomfort|The Nap Times|Four Dads and a Drum
What your refrigerator does when you close the door|Turns on the disco|Judges you quietly|Lets the cheese lead
The worst thing to be allergic to|Chairs|Your own name|Both air and not air
A useless invention|Waterproof towels|A solar powered flashlight|Glue for water
What the king does on his day off|Rules very quietly|Wears a paper hat|Pretends to be the queen
A terrible place to hide|Behind a fish|Inside the piñata|In the spotlight
The worst thing to put on a road sign|You missed it|Good luck|Turn around, trust us
What bees say behind our backs|They have no idea about the honey|He waved at me again|Buzz off, Linda
A new sport for very lazy people|Competitive blinking|Couch, freestyle|Watching the marathon at half speed
The worst thing to call your boss|Mom|Collect|Technically, a person
What happens in the toy box at night|Union meetings|The bear runs a casino|Everybody blames the blocks
A bad motto for a bakery|Mostly flour|We dropped it already|Yesterday's bread, tomorrow
A sign that you have become old|You cheer for a good parking spot|Your knee predicts the weather|You own a favorite spoon
What a volcano does to relax|A long, hot bath|Counts villages|Smokes, but outside
The worst thing to whisper to a stranger|It is almost time|I like your elbows|You are standing on my wife
A disappointing treasure|A coupon for treasure|One wet cracker|The friends we made along the way
What the scarecrow is afraid of|Commitment|A brave crow|The dry cleaner
The worst thing to order at a fancy restaurant|Whatever he left on his plate|A glass of gravy|The candle, medium rare
A bad name for a bank|Finders Keepers|Oopsie Savings|The Hole in the Wall
What a snail puts on a postcard|Almost at the mailbox|Wish I were faster|Took the house with me
The worst thing about time travel|Paying the same bill twice|Meeting your haircut again|Jet lag, but for centuries
Something that should never be inflatable|A dentist|Your house keys|The other passengers
A strange reason to call the fire department|My mixtape|The soup is winning|I just wanted some company
What Santa says when he gets stuck|Every single year|Tell the elves nothing|Fetch the butter
A terrible name for a racehorse|Eventually|Wrong Way Wally|The Other Way
What the vegetables talk about in the garden|The rabbit has a friend now|Who invited the zucchini?|Getting out of this bed
The worst thing to find in a lunch box|A note that says sorry|Yesterday's lunch box|Eye contact
A bad name for a toothpaste|Mostly Mint|Gum Along|Fish Again
What the mirror wants to tell you|Behind you|It was like that when I got here|Left is right, trust me
`).map(([q, ...bots]) => ({ q, bots }));

/** Doodle-Doo: what somebody has to draw. */
export const DOODLES = rows(`
A shark at the dentist
A very proud potato
Breakfast in space
The last cookie
A haunted sandwich
Grandma on a skateboard
A snail in a hurry
Too many hats
The wrong end of a cow
A jealous toaster
Cactus hug
A pirate who lost his boat
The world's smallest parade
Homework for a wizard
A fish with a secret
Dancing furniture
A giraffe in an elevator
The bus that never came
An octopus doing the dishes
A nervous balloon
Love at first bite
A penguin on vacation
The monster under the bed is scared
A chicken with a plan
Soup is falling from the sky
A sleeping volcano
The king has no pants
A spider's birthday
A bear in the bathtub
Moon for sale
A dog driving to work
The angriest cloud
A mermaid learning to walk
Two left feet
A pizza from the future
The invisible man's mirror
A mouse with a big dream
The ghost forgot his sheet
An elephant on a diet
A flamingo at the office
Snowman in the desert
Dragon with a cold
The worst haircut
A cat burglar who is a cat
A robot in love
The apple's revenge
Bees at a wedding
A very long dog
Sunburned vampire
The tooth fairy's day off
A cow that jumped too far
Alien on a family photo
A clown stuck in traffic
The strongest baby
A lighthouse that is afraid of the dark
Banana in disguise
Turtle at the races
A whale in a bathtub
Knight with an umbrella
A sheep counting people
The tree that walked away
A crocodile's handbag
Bad day at the beach
The chair that bites
A hot dog on a cold day
Someone stole the sun
A bird on the wrong leg
The strictest teacher
The carrot at the end of the tunnel
A duck with a briefcase
The gym for snakes
Cheese on the run
A bull in a tea shop
An owl drinking coffee
The very first pancake
A wolf in pajamas
The world's worst magician
Fishing for compliments
A pig learning to fly
The sock monster
`).flat();
/** Fake titles, for computer birds. */
export const TITLES = rows(`
What happened after lunch
My uncle's new hobby
A day nobody talks about
Do not feed it
The meeting ran long
Something went wrong here
The other side of Monday
It followed me home
Before and after
A warning from the ocean
The neighbor again
Portrait of a noodle
It looked better in the store
The doctor was no help
Nobody ordered this
The night shift
Waiting for a sandwich
How the war started
Self portrait, slightly wet
One size fits none
Trouble at the farm
The mayor's secret
A good idea in the dark
Somebody call a plumber
`).flat();
/** Squawk Down the Line: something to start with, for whoever is stuck. */
export const STARTS = rows(`
A flamingo loses a chess game to a shrimp
The dentist rides a whale to work
Three bears open a bakery
A wizard cannot find his other sock
The moon falls into a cup of tea
A snail wins the big race
Grandpa teaches a robot to dance
A shark is afraid of the bathtub
The queen eats spaghetti with her hands
Two ghosts argue about the curtains
A cow walks into a library
The snowman orders a hot chocolate
A cat is elected president
Pirates get lost in a supermarket
A giraffe tries on a sweater
The baby drives the bus
A frog marries a lawn mower
Aliens steal all the left shoes
A bear steals the tent and leaves the people
The scarecrow falls in love with a crow
A monkey repairs a rocket
The fish complains about the weather
A knight fights a vacuum cleaner
The teacher turns into a pigeon
An elephant hides behind a lamp
A chicken crosses the ocean
The pizza delivers a person
A vampire goes to the beach
Santa is stuck in the washing machine
A dog walks four people
The mailman is chased by a letter
A penguin sells ice to a polar bear
A dragon blows out the birthday candles
The clown cries at the car wash
A mouse robs a cheese bank
The king plays hopscotch
A crocodile gets braces
The sun wears sunglasses at night
A turtle gets a speeding ticket
The mummy runs out of toilet paper
`).flat();
/** Flamin-Tees: ideas for a drawing. */
export const TEES = rows(`
An animal that has given up
Something from your kitchen, but alive
A hero nobody asked for
Your worst nightmare, but cute
A band logo
A sport that does not exist
A very bad tattoo
A monster on its day off
Food with feelings
A vehicle for one flamingo
Somebody in this room
The thing under the stairs
A crest for this family
A cat doing something illegal
The end of the world, but relaxed
A vegetable with muscles
What you did today
A creature with too many legs
Your spirit animal on a bad day
Something you should not touch
A plant with a plan
The best thing about summer
A machine that makes no sense
A bird that cannot fly, and knows it
`).flat();
/** Birds of a Feather: true for you or not, and how many of ten birds would say yes. */
export const TRUTHS = rows(`
You have laughed at a joke you did not understand|8
You have eaten food that fell on the floor|7
You talk to yourself out loud|7
You have pretended to be asleep to avoid somebody|7
You could keep a secret for ten years|5
You have forgotten a birthday that you really should have known|7
You have sung in the car as if nobody could see you|8
You believe in ghosts, a little|4
You have re-gifted a present|6
You are the funniest one in this room|3
You would survive a week without your phone|6
You have waved at somebody you did not know|7
You have walked into a room and forgotten why|9
You still have a stuffed animal|5
You would eat a cricket for twenty dollars|6
You check your phone before you get out of bed|8
You have blamed something on a pet|5
You can whistle|7
You have cried at a cartoon|6
You read the last page of a book first|2
You have worn two different shoes or socks by accident|6
You would go to the moon tomorrow if somebody asked|5
You are afraid of spiders|5
You have a song that you are embarrassed to like|6
You have lied about your age|4
You put the milk in before the cereal|2
You have fallen asleep during a movie this month|5
You think you could win a fight with a goose|6
You have been stuck in an elevator|3
You have licked a plate clean|7
You would rather be too hot than too cold|5
You have broken something and not told anybody|7
You are ticklish|7
You have said hello to a store mannequin|3
You always know which way is north|3
You have danced alone in the kitchen|8
You have a hidden talent that nobody here knows about|4
You have peeked at a present before the day|6
You would share your last piece of chocolate|5
You have fallen off a chair|8
You could name all your neighbors|4
You sleep with your socks on|3
You have pretended to know a song|8
You have eaten dessert before dinner|8
You snore, and you know it|4
You would jump out of an airplane, with a parachute|5
You have a favorite spoon or cup|7
You have called a teacher Mom or Dad|5
You are wearing something with a hole in it right now|4
You have been told to be quiet in a library|5
You could stand on one leg for two minutes|6
You have talked to a plant|5
You think pineapple belongs on pizza|5
You have had a conversation with an animal and won|4
You have gotten lost with a map in your hand|7
You have laughed so hard that a drink came out of your nose|5
You have hidden food from somebody you love|6
You have sent a message to the wrong person|8
You would rather sing in public than hold a snake|5
You have made up an excuse to leave a party|7
`).map(([q, n]) => ({ q, n: +n }));
/** Birds of a Feather: the same question about all of you. */
export const WHICH = rows(`
Who would last the longest on a desert island?
Who would laugh at the worst possible moment?
Who would become famous by accident?
Who would adopt ten dogs in one day?
Who would talk to a ghost instead of running away?
Who would get lost in their own street?
Who would win a pie eating contest?
Who would fall asleep on a roller coaster?
Who would survive a zombie attack?
Who would make friends with a bear?
Who would forget their own birthday?
Who would try to fix it, and make it worse?
Who would cry first at a wedding?
Who would be the best spy?
Who would be the worst spy?
Who would spend it all in one day?
Who would eat the last cookie and deny it?
Who would bring too many suitcases?
Who would argue with a statue?
Who would become the mayor of a small town?
Who would trip over nothing?
Who would dance first at a party?
Who would read all of the instructions?
Who would sleep through an earthquake?
Who would turn into a flamingo if they could?
Who would write a letter to complain about the weather?
Who would keep a crocodile in the bathtub?
Who would give the best advice at three in the morning?
Who would open a mysterious door without thinking?
Who would win an argument with a lawyer?
`).flat();
/** Nest Egg: a problem in need of an invention. */
export const TROUBLE = rows(`
Socks vanish in the washing machine
Nobody can fold a fitted sheet
Your ice cream melts too fast
The alarm clock is too easy to ignore
Birthday candles blow out by themselves
Cats sit on everything you need
You can never find the end of the tape
Your umbrella turns inside out
Waiting in line is boring
The last bit of toothpaste will not come out
Grandpa falls asleep in the soup
Toast always lands on the buttered side
You are always cold and everybody else is hot
The dog wants to go out exactly when it rains
You forget people's names at once
There is sand in everything after the beach
Mosquitoes love only you
You need both hands and also a sandwich
Somebody always finishes the milk
Shoelaces come undone at the worst moment
The couch is too far from the refrigerator
Homework does not do itself
Nobody listens to your stories
The remote control hides from you
Your neighbor plays the trumpet
Pancakes are never perfectly round
You laugh so hard that your stomach hurts
Stairs go up when you want to go down
Flamingos get cold feet, one at a time
You always pick the slowest line
The car is a mess after every trip
Babies cannot tell you what they want
Your hat blows away on every boat
The bathroom is never free
Snowmen do not last until spring
You cannot scratch the middle of your back
The garden grows faster than you can mow
Somebody is snoring
You bite your tongue when you eat too fast
There is never a chair when your feet hurt
Leftovers all look the same in the refrigerator
Your glasses fog up
The cake sinks in the middle
Everybody talks at the same time
`).flat();
/** Beakronyms: what the letters are about. */
export const THEMES = rows(`
A warning sign at the zoo
The title of a terrible movie
What the note under the door said
A new law
Why the bus is late
The first words on another planet
What Grandma shouted from the roof
A name for a sports team
The secret of a long life
What the parrot keeps repeating
A headline in tomorrow's newspaper
What it says on the pirate flag
The name of a dance
An excuse for the police
Something you find under the couch
A promise from a politician
What the dog dreams about
The name of a very bad restaurant
A love letter
What is in the secret sauce
The last line of a fairy tale
Advice for a young flamingo
What the king wants for breakfast
The motto of this family
What was in the box
A text message from a ghost
The school's new rule
What the mummy whispered
A reason to call the doctor
What the fish are plotting
The name of a racing team
What you should never pack in a suitcase
How to scare a burglar
The real meaning of life
What the snowman wished for
A complaint to the hotel
`).flat();
/** Words for computer birds, by first letter: what kind, who, does what, how. */
export const WORDS = Object.fromEntries(rows(`
A|angry awkward|aunts ants|argue applaud|always again
B|big bald|bears babies|bounce bake|badly backward
C|crazy cold|cats clowns|cook complain|carefully constantly
D|dizzy damp|ducks dentists|dance drool|daily dramatically
E|elegant enormous|elephants elves|explode eat|everywhere eventually
F|fluffy fearless|flamingos frogs|fly faint|forever fast
G|grumpy greasy|geese grandmas|giggle gamble|gladly gracefully
H|hungry hairy|horses hamsters|hide howl|happily hourly
I|itchy invisible|iguanas inventors|invade itch|indoors instantly
J|jealous jolly|jugglers jellyfish|jump joke|joyfully jointly
K|kind knitted|kings kangaroos|kick kiss|kindly knowingly
L|lazy loud|llamas lawyers|laugh limp|loudly later
M|muddy magic|monkeys mothers|march mumble|madly monthly
N|nervous naughty|neighbors newts|nap nibble|nightly nicely
O|odd old|owls otters|object overeat|often outside
P|purple proud|pigeons pirates|panic party|politely proudly
R|rude rubber|rabbits robots|run roar|recklessly regularly
S|slippery sleepy|snails sailors|sing sneeze|sideways slowly
T|tiny terrible|turtles teachers|tumble tiptoe|together twice
U|ugly unusual|uncles umpires|unite unwind|underwater upstairs
V|vain velvet|vampires vegetables|vanish vote|vaguely vividly
W|wet wild|walruses wizards|wobble whisper|weekly wildly
`).map(([l, ...four]) => [l, four.map((w) => w.split(' '))]));
export const LETTERS = Object.keys(WORDS);
