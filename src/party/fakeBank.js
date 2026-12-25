// Every secret task of the Fibbing Parlor, all written for this game. One a line: what to do, and after the bar what most birds would answer, which is what computers go by.
//   wing: 0 nobody to 9 everybody. toes: 0 to 5. rate: 1 to 10. hold: seconds. beak: me, left, right, next, lead, last, or nothing when it is a matter of opinion. face, pose: which ones fit.
const lines = (t) => t.trim().split('\n').map((l) => { const i = l.lastIndexOf('|'); return i < 0 ? [l.trim(), ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });
export const FACES = ['Happy', 'Shocked', 'Crying', 'Angry', 'Disgusted', 'Sleepy', 'In love', 'Smug'], POSES = ['Muscles', 'Scarecrow', 'Shy', 'Dance', 'Bow', 'One leg', 'Hands up', 'Thinking'];
const wing = lines(`
Raise a wing if you have ever pretended to be on the phone to avoid somebody.|7
Raise a wing if you have ever waved back at somebody who was waving at somebody else.|8
Raise a wing if you have eaten something off the floor this month.|5
Raise a wing if you sing in the shower.|6
Raise a wing if you have ever blamed a smell on the dog.|5
Raise a wing if you have ever laughed at a joke you did not understand.|8
Raise a wing if you have ever walked into a glass door.|5
Raise a wing if you have more than one alarm in the morning.|6
Raise a wing if you have ever fallen asleep in a cinema.|4
Raise a wing if you would eat a worm for a hundred dollars.|5
Raise a wing if you have ever given a gift that somebody gave to you.|6
Raise a wing if you think you would survive a week alone in the woods.|4
Raise a wing if you have ever talked to a plant.|5
Raise a wing if you have ever cried at an advertisement.|3
Raise a wing if you check under the bed when nobody is looking.|2
Raise a wing if you have ever forgotten somebody's name right after hearing it.|9
Raise a wing if you have ever said "you too" to a waiter who told you to enjoy your meal.|8
Raise a wing if you know how to whistle.|7
Raise a wing if you can touch your toes right now.|5
Raise a wing if you have ever worn the same socks two days in a row.|7
Raise a wing if you have ever pushed a door that said pull.|9
Raise a wing if you have ever pretended to like a present.|9
Raise a wing if you have ever been locked out of your own home.|6
Raise a wing if you have a secret snack hidden somewhere at home.|4
Raise a wing if you have ever practiced an argument in the mirror.|6
Raise a wing if you like pineapple on pizza.|5
Raise a wing if you have ever danced alone in the kitchen.|8
Raise a wing if you have ever read the last page of a book first.|3
Raise a wing if you have ever been chased by a bird.|4
Raise a wing if you own something you have never taken out of the box.|6
Raise a wing if you have ever said you were on your way while still in bed.|8
Raise a wing if you would rather clean a bathroom than give a speech.|5
Raise a wing if you have ever licked a battery, a pole or a window.|4
Raise a wing if you have ever hidden from somebody in a shop.|7
Raise a wing if you have ever broken a bone.|3
Raise a wing if you think you are the funniest person in this room.|4
Raise a wing if you have looked at your phone in the last five minutes.|8
Raise a wing if you have ever eaten a whole pizza by yourself.|6
Raise a wing if you snore.|4
Raise a wing if you have ever got lost in a car park.|7
Raise a wing if you have ever gone to school or work in odd shoes.|2
Raise a wing if you still count on your fingers.|7
Raise a wing if you would go to space tomorrow.|5
Raise a wing if you have ever sung the wrong words very loudly.|8
Raise a wing if you think ghosts are real.|3
Raise a wing if you have ever dropped your phone on your own face.|7
Raise a wing if you make your bed every day.|4
Raise a wing if you have ever pretended to be ill.|8
Raise a wing if you have ever lied during this game.|5
Raise a wing if you have ever kept something you found in the street.|6
Raise a wing if you are wearing something with a hole in it.|3
Raise a wing if you have ever sent a message to the wrong person.|8
Raise a wing if you would hold a big spider for ten seconds.|4
Raise a wing if you have ever pretended to know a song.|8
Raise a wing if you have ever had a terrible haircut.|9
Raise a wing if you could beat everybody here in a race to the front door.|4
Raise a wing if you eat the crust first.|2
Raise a wing if you have ever fallen off a chair.|7
Raise a wing if you have ever named a car.|3
Raise a wing if you have ever put something in the oven and forgotten it.|6
Raise a wing if you sleep with a foot outside the blanket.|6
Raise a wing if you have ever been on television, even for one second.|2
Raise a wing if you have ever had a crush on a cartoon character.|5
Raise a wing if you have ever tripped and looked back at the floor as if it did it.|9
Raise a wing if you think you could land a plane if somebody talked you through it.|4
Raise a wing if you have ever eaten breakfast for dinner.|8
Raise a wing if you own more than ten pairs of shoes.|3
Raise a wing if you have ever clapped when a plane landed.|3
Raise a wing if you have ever stood in a line without knowing what it was for.|4
Raise a wing if you have ever used a fork because every spoon was dirty.|7
Raise a wing if you would rather be too hot than too cold.|5
Raise a wing if you have ever pretended to read something while listening to strangers.|7
Raise a wing if you were born on a day with an even number.|5
Raise a wing if you have ever slept until the afternoon.|8
Raise a wing if you have ever finished somebody else's fries without asking.|7
Raise a wing if you can lick your own elbow.|0
Raise a wing if you have ever seen a shooting star.|6
Raise a wing if you have ever written your own name wrong.|5
Raise a wing if you believe you are a good driver, or would be one.|7
Raise a wing if you have ever swum in the sea at night.|3
Raise a wing if you know the name of your next-door neighbor.|7
Raise a wing if you have ever told a secret you promised to keep.|6
Raise a wing if you have a scar with a silly story.|6
Raise a wing if you would eat dessert before dinner if nobody was watching.|8
Raise a wing if you have ever stepped on somebody and said sorry to a wall.|2
Raise a wing if you like the sound of your own voice.|3
Raise a wing if you have ever thrown out a pan because it was too dirty to wash.|4
Raise a wing if you are thirsty right now.|4
Raise a wing if you have a feather pillow, and feel bad about it now.|2
Raise a wing if you are breathing.|9
`);
const toes = lines(`
Hold up as many toes as cups of coffee or tea you have had today.|1
Hold up as many toes as hours you slept last night, minus four.|3
Hold up as many toes as pets you have ever had. Five means five or more.|2
Hold up as many toes as languages you can say hello in.|3
Hold up as many toes as times you have looked in a mirror today.|3
Hold up as many toes as slices of pizza you could eat right now.|4
Hold up as many toes as brothers and sisters you have.|1
Hold up as many toes as countries you have been to. Five means five or more.|3
Hold up as many toes as things in your pockets right now.|1
Hold up as many toes as days a week you would like to work.|3
Hold up as many toes as broken phones you have owned.|2
Hold up as many toes as alarms you set for the morning.|2
Hold up as many toes as minutes you could hold your breath, if you are being honest.|1
Hold up as many toes as pillows on your bed.|2
Hold up as many toes as times you have moved house.|2
Hold up as many toes as people here you would trust with your phone.|2
Hold up as many toes as scoops of ice cream you think are normal.|2
Hold up as many toes as horror films you have watched all the way to the end.|3
Hold up as many toes as push-ups you could do right now. Five means five or more.|4
Hold up as many toes as jackets you own.|4
Hold up as many toes as instruments you can play, however badly.|1
Hold up as many toes as people in this room you could lift.|2
Hold up as many toes as videos you watch before you fall asleep.|3
Hold up as many toes as spoons of sugar you take in a hot drink.|1
Hold up as many toes as concerts you have been to. Five means five or more.|3
Hold up as many toes as clubs you have been a member of.|2
Hold up as many toes as times you have changed your hair color.|1
Hold up as many toes as speeding tickets you would have if every camera had seen you.|2
Hold up as many toes as dishes you can cook without a recipe.|4
Hold up as many toes as hours you spent looking at a screen today. Five means five or more.|4
Hold up as many toes as years you would last on a desert island.|1
Hold up as many toes as stars you would give this evening so far.|4
Hold up as many toes as snacks you have had since lunch.|2
Hold up as many toes as nicknames you have had.|2
Hold up as many toes as watches, rings and bracelets you are wearing.|1
Hold up as many toes as people here who are taller than you.|2
Hold up as many toes as plants you have killed. Five means five or more.|3
Hold up as many toes as phone numbers you know by heart.|2
Hold up as many toes as cousins you can name. Five means five or more.|4
Hold up as many toes as times you have been on a boat this year.|1
Hold up as many toes as bones you have broken.|0
Hold up as many toes as card tricks you know.|0
Hold up as many toes as marathons you have run.|0
Hold up as many toes as people here you have known for more than five years.|3
Hold up as many toes as socks you have lost this year. Five means five or more.|3
Hold up as many toes as meals you ate today.|2
Hold up as many toes as cars you have been in this week.|2
Hold up as many toes as jokes you could tell right now.|2
Hold up as many toes as unread messages you have, up to five.|4
Hold up as many toes as dances you know the steps of.|1
Hold up as many toes as times you have laughed in the last five minutes, up to five.|4
Hold up as many toes as different shoes you wore this week.|2
Hold up as many toes as swimming strokes you can do.|2
Hold up as many toes as jobs you have had.|2
Hold up as many toes as times you said sorry today.|2
Hold up as many toes as hot dogs you could eat in ten minutes. Five means five or more.|3
Hold up as many toes as planets you can name without thinking. Five means five or more.|5
Hold up as many toes as letters in your first name, minus two.|3
Hold up as many toes as chargers you own. Five means five or more.|4
Hold up as many toes as wings a flamingo has.|2
`);
const beak = lines(`
Point your beak at the one most likely to laugh at the wrong moment.|
Point your beak at the one who would survive longest on a desert island.|
Point your beak at the one who would eat the last slice without asking.|
Point your beak at the one most likely to become famous by accident.|
Point your beak at the one who takes the longest in the bathroom.|
Point your beak at the one you would call from prison.|
Point your beak at the one who is winning right now.|lead
Point your beak at the one who is losing right now.|last
Point your beak at the one who stands farthest to the left on the screen.|left
Point your beak at the one who stands farthest to the right on the screen.|right
Point your beak at your neighbor.|next
Point your beak at yourself.|me
Point your beak at the best liar here.|
Point your beak at the worst liar here.|
Point your beak at the one who would get lost in a straight street.|
Point your beak at the one most likely to talk their way out of a ticket.|
Point your beak at the one who spends the most on snacks.|
Point your beak at the one who would be first to run from a ghost.|
Point your beak at the one who would try to befriend the ghost.|
Point your beak at the one with the loudest sneeze.|
Point your beak at the one most likely to be late to their own birthday.|
Point your beak at the one you would pick first for a pub quiz.|
Point your beak at the one who would press the big red button.|
Point your beak at the one who cries at films.|
Point your beak at the one most likely to have a secret twin.|
Point your beak at the one who would win an arm-wrestle.|
Point your beak at the one who gives the best advice.|
Point your beak at the one whose advice you would never follow.|
Point your beak at the one who would adopt twenty cats.|
Point your beak at the one most likely to sing in a lift.|
Point your beak at the one who has the most apps they never open.|
Point your beak at the one who would be the worst roommate.|
Point your beak at the one who would be the best roommate.|
Point your beak at the one you would trust to cut your hair.|
Point your beak at the one who would forget where they parked.|
Point your beak at the one most likely to rule the world.|
Point your beak at the one who would be the best villain in a film.|
Point your beak at the one who would fall asleep first tonight.|
Point your beak at the one who would eat something past its date.|
Point your beak at the one who reads the instructions.|
Point your beak at the one who has never read the instructions.|
Point your beak at the one most likely to win a dance contest.|
Point your beak at the one who would bring too many bags on a trip.|
Point your beak at the one who would forget their passport.|
Point your beak at the one who could sell sand in a desert.|
Point your beak at the one who apologizes to furniture.|
Point your beak at the one with the coldest feet.|
Point your beak at the one most likely to be chased by geese.|
Point your beak at the one who would find the treasure and lose it again.|
Point your beak at the one who would make the best president.|
Point your beak at the one whose phone is almost empty.|
Point your beak at the one who has looked the most guilty this evening.|
Point your beak at the one who owns the strangest thing.|
Point your beak at the one who would be the most fun at a funeral.|
Point your beak at the one who would eat soup with a fork to win a bet.|
Point your beak at the one who would do anything for a free T-shirt.|
Point your beak at the one who knows the most useless facts.|
Point your beak at the one most likely to marry a millionaire.|
Point your beak at the one you would send to kill a spider.|
Point your beak at the one who would blame the controller.|
`);
const face = lines(`
Show the face you make when the alarm goes off on a Monday.|53
Show the face you make when somebody eats off your plate.|31
Show the face you make when you get a free dessert.|06
Show the face you make when you smell old milk.|41
Show the face you make when your team scores in the last second.|01
Show the face you make when your phone falls in the toilet.|12
Show the face you make when you see a puppy in a raincoat.|60
Show the face you make when you were right all along.|70
Show the face you make when the lift doors close on somebody who was running for it.|71
Show the face you make when you step on a toy brick.|23
Show the face you make when somebody spoils the ending.|32
Show the face you make when you find money in an old coat.|01
Show the face you make when a stranger's bag is on the only free seat.|37
Show the face you make when you bite into a lemon.|41
Show the face you make when the wedding speech enters its second hour.|52
Show the face you make when you see your crush.|61
Show the face you make when the bill comes and it is far too high.|12
Show the face you make when you win an argument with a machine.|70
Show the face you make when somebody chews with an open beak.|43
Show the face you make when the holiday is over.|25
Show the face you make when your favorite song comes on.|06
Show the face you make when you hear your own voice on a recording.|41
Show the face you make when someone says "we need to talk".|12
Show the face you make when you put on warm clothes straight from the dryer.|65
Show the face you make when a wasp lands on your sandwich.|13
Show the face you make when you guess the killer in the first five minutes.|70
Show the face you make when you find a hair in your soup.|43
Show the face you make when the plane shakes.|12
Show the face you make when nobody laughs at your joke.|23
Show the face you make when you get into a cold pool.|14
Show the face you make when the person in front of you walks slowly.|35
Show the face you make when the pizza finally arrives.|60
Show the face you make when the teacher says "pop quiz".|12
Show the face you make when you beat somebody much younger than you.|70
Show the face you make when the power goes out before you saved the game.|32
Show the face you make when you try somebody's homemade fish cake.|41
Show the face you make when you see your own childhood photos.|06
Show the face you make when you have been awake for twenty hours.|52
Show the face you make when somebody parks across two spaces.|34
Show the face you make when a baby smiles at you.|60
Show the face you make when you open the front camera by mistake.|14
Show the face you make when someone returns a book after six years.|17
`);
const pose = lines(`
Strike the pose of somebody who just won a gold medal.|06
Strike the pose of a statue in a park.|574
Strike the pose of somebody caught with the last cookie.|26
Strike the pose of a superhero waiting for a bus.|07
Strike the pose of somebody who heard a noise downstairs.|26
Strike the pose of a waiter in a very expensive restaurant.|47
Strike the pose of a tree in the wind.|15
Strike the pose of somebody scoring the winning goal.|63
Strike the pose of a cat that does not want a bath.|62
Strike the pose of somebody trying to look clever in a museum.|7
Strike the pose of a flamingo asleep.|52
Strike the pose of a robot whose battery is empty.|14
Strike the pose of somebody meeting a king.|42
Strike the pose of somebody on the edge of a very high diving board.|25
Strike the pose of a disco dancer in 1977.|36
Strike the pose of somebody carrying an invisible sofa.|01
Strike the pose of somebody who forgot why they came into the room.|7
Strike the pose of a scarecrow on its day off.|13
Strike the pose of somebody stepping over a sleeping dog.|5
Strike the pose of an opera singer on the last note.|61
Strike the pose of a goalkeeper.|61
Strike the pose of somebody posing at the beach.|03
Strike the pose of somebody praying the lift does not stop.|2
Strike the pose of a traffic officer.|16
Strike the pose of a ballet dancer.|53
Strike the pose of somebody being arrested.|6
Strike the pose of somebody after three helpings of dinner.|27
Strike the pose of an actor hearing thunderous applause.|46
Strike the pose of somebody lifting a car.|0
Strike the pose of somebody trying not to be picked by the teacher.|2
Strike the pose of somebody who found a spider on their shoulder.|65
Strike the pose of a king with a sore foot.|57
Strike the pose of somebody at a silent party.|37
Strike the pose of a yoga teacher.|51
Strike the pose of somebody saying "ta-da!"|146
Strike the pose of a detective with a clue.|7
`);
const rate = lines(`
How much do you like mornings? One is not at all, ten is a lot.|4
How spicy do you like your food? One is milk, ten is fire.|6
How good are you at keeping secrets? One is hopeless, ten is a grave.|7
How tidy is your bedroom right now? One is a crime scene, ten is a hotel.|5
How scared are you of heights? One is not at all, ten is very.|5
How well could you ride a horse today? One is badly, ten is beautifully.|3
How good is your singing? One is a warning, ten is a gift.|4
How much do you like the smell of petrol? One is not at all, ten is a lot.|4
How competitive are you? One is a cloud, ten is a shark.|7
How good a dancer are you? One is a fridge, ten is a star.|5
How much do you like olives? One is never, ten is always.|5
How full are you right now? One is starving, ten is bursting.|6
How good are you with children? One is hopeless, ten is magical.|7
How much would you like to live on a boat? One is no, ten is yes.|5
How often do you lose your keys? One is never, ten is daily.|4
How good is your handwriting? One is a doctor, ten is an artist.|5
How likely are you to jump into a cold lake? One is never, ten is right now.|4
How much do you enjoy a long car trip? One is not at all, ten is a lot.|6
How brave are you in the dark? One is not at all, ten is very.|6
How much do you like cheese? One is not at all, ten is too much.|8
How good are you at saying no? One is hopeless, ten is excellent.|5
How likely is it that aliens are watching this? One is no chance, ten is certain.|4
How well can you cook? One is toast, ten is a restaurant.|6
How much do you trust the bird to your left? One is not at all, ten is fully.|5
How loud is your laugh? One is a mouse, ten is a truck.|6
How good are you at waking up on time? One is never, ten is always.|6
How much do you like your own passport photo? One is burn it, ten is frame it.|2
How likely are you to cry at a wedding? One is never, ten is already crying.|5
How good is your sense of direction? One is lost now, ten is a pigeon.|6
How much do you like camping? One is never again, ten is every weekend.|5
How superstitious are you? One is not at all, ten is touch wood.|3
How much do you like being tickled? One is not at all, ten is a lot.|2
How good are you at parking? One is a tragedy, ten is a poem.|6
How likely are you to share your fries? One is never, ten is always.|6
How much do you like Christmas songs? One is not at all, ten is all year.|6
How well would you do in a zombie film? One is first to go, ten is the hero.|5
How honest have you been today? One is not at all, ten is completely.|7
How much do you like roller coasters? One is not at all, ten is again, again.|6
How messy is your phone's home screen? One is empty, ten is chaos.|6
How much do you like black licorice? One is not at all, ten is a lot.|3
`);
const hold = lines(`
Hold the button for as many seconds as you would wait before starting without the others.|5
Hold the button for as long as you think a goldfish remembers things.|3
Hold the button for as long as it takes you to fall asleep, in minutes. One second is one minute.|6
Hold the button for one second for every member of your family at home.|3
Hold the button for as long as you could stare at the sun without a hat. Do not try it.|2
Hold the button for exactly five seconds.|5
Hold the button for exactly seven seconds.|7
Hold the button for exactly three seconds.|3
Hold the button for as long as you wait before you eat something you dropped.|3
Hold the button for as many seconds as you give a video before you skip it.|4
Hold the button for as long as you could stand on one leg with your eyes shut.|7
Hold the button for one second for every cup of water you drank today.|4
Hold the button for as long as you would leave a phone ringing.|6
Hold the button for as long as a good hug should last.|4
Hold the button for as long as you brush your teeth, in half minutes.|4
Hold the button for one second for every screen in your home.|6
Hold the button for as long as you would hold a hot potato.|2
Hold the button for one second for every letter in your last name.|7
Hold the button for as long as you would listen to a friend's dream before looking at your phone.|5
Hold the button for as short a time as you possibly can.|1
Hold the button for as long as you would hug a cactus for a hundred dollars.|3
Hold the button for one second for every hour you have been awake, up to ten.|8
Hold the button for as long as you wait before you honk at a green light.|2
Hold the button for one second for every pair of shoes by your front door, up to ten.|5
Hold the button for as long as you can keep a straight face.|5
Hold the button for one second for every candle a small birthday cake should have.|6
Hold the button for as many seconds as minutes you are usually late.|5
Hold the button for as long as you think an egg should fall from a tower.|3
Hold the button for one second for every time you snoozed the alarm today.|2
Hold the button for as long as you would hold your breath in a bad lift.|6
`);
const fork = lines(`
Go to the meal you could never give up.|Breakfast;Lunch;Dinner;The midnight snack|2
Go to the season you like best.|Spring;Summer;Autumn;Winter|1
Go to the power you would choose.|Flying;Being invisible;Reading minds;Stopping time|0
Go to the place you would run to from zombies.|The roof;The supermarket;A boat;Grandma's house|1
Go to the chore you hate most.|Dishes;Laundry;Vacuuming;Taking out the trash|0
Go to the pet you would take home.|A sloth;An otter;A parrot;A very small horse|1
Go to the seat you want on a plane.|Window;Aisle;The very front;I would rather walk|0
Go to where you keep your phone at night.|Next to the bed;Under the pillow;Another room;In my hand|0
Go to the way you eat a chocolate bar.|Piece by piece;One big bite after another;I share it;It is already gone|1
Go to the thing you would save first from a fire.|My phone;Photos;The pet;The snacks|2
Go to the job you would be worst at.|Surgeon;Clown;Pilot;Tax inspector|0
Go to the sound you hate most.|Chalk on a board;Somebody chewing;A mosquito;My alarm|3
Go to where you would hide a body of water. Think about it.|A bucket;The bath;The garden;I would drink it|1
Go to your place at a party.|The dance floor;The kitchen;By the food;Already on the way home|2
Go to the lie you tell most.|I am fine;I am nearly there;I have read the terms;I love it|0
Go to the way you like your eggs.|Fried;Boiled;Scrambled;Far away from me|2
Go to the film you want tonight.|Comedy;Horror;Action;Something with a dog in it|0
Go to the holiday you want.|Beach;Mountains;Big city;My own sofa|0
Go to the way you answer the phone.|Hello;My name;What is it;I never answer the phone|0
Go to the instrument you would annoy the neighbors with.|Drums;Bagpipes;Trumpet;Violin, badly|0
Go to the age you would like to be forever.|Seven;Eighteen;Thirty;Seventy, with a garden|2
Go to the vegetable you would vote for.|Potato;Carrot;Broccoli;Is ketchup a vegetable|0
Go to the thing you do first in the morning.|Look at my phone;Coffee or tea;Bathroom;Go back to sleep|0
Go to the crime you could get away with.|Bank robbery;Art theft;Stealing a cake;None, I would confess|2
Go to the thing you always forget.|Names;Birthdays;Keys;Why I came in here|0
Go to the way you get into a pool.|I jump;One toe at a time;Somebody pushes me;I stay dry|1
Go to the weather that suits you.|Sunshine;Thunder;Snow;Thick fog|0
Go to the place you sit in class.|The front;The middle;The back;The window|2
Go to the fear that makes the most sense.|Spiders;Clowns;The deep sea;Phone calls|2
Go to the thing you would do with a time machine.|See dinosaurs;Win the lottery;Fix one mistake;Eat lunch twice|1
Go to the seat you take in a car.|Driver;Front passenger;Back seat;The roof|1
Go to the thing you would never lend.|My toothbrush;My phone;My car;Money|0
Go to the superpower nobody wants.|Talking to pigeons;Always knowing the time;Being slightly taller;Never needing socks|2
Go to the word that describes your week.|Busy;Lovely;Long;What week|0
Go to the way you handle a map.|I read it;I turn it round;I ask somebody;I am the map|1
Go to the item you would bring to a deserted island.|A knife;A book;A volleyball;A boat, obviously|3
Go to your excuse when you are late.|Traffic;I fell asleep;The dog;I say nothing and smile|0
Go to the thing you spend too much on.|Food;Clothes;Games;Things I forget I bought|0
Go to the way you treat a spider indoors.|I carry it out;I squash it;It lives here now;I move out|0
Go to the character you are in a heist.|The brains;The driver;The one who distracts;The one who gets caught|2
`).map(([t, n]) => { const i = t.lastIndexOf('|'); return [t.slice(0, i).trim(), n, t.slice(i + 1).split(';')]; });
const note = lines(`
Write something you would never put on a pizza.
Write the worst name for a baby.
Write something you find under a sofa.
Write a good name for a boat.
Write something you should never say on a first date.
Write a food that is better cold.
Write the first thing you would buy with a million dollars.
Write something that smells better than it tastes.
Write a sport you would win a medal in, if it were a sport.
Write something you would hear at the dentist.
Write an animal you could beat in a fight.
Write something you always say to a cat.
Write a job that should not exist.
Write something you would find in a pirate's fridge.
Write a word that sounds funny.
Write something a ghost would complain about.
Write what you would shout when jumping off a cliff into the sea.
Write something you were afraid of as a child.
Write the name of your autobiography.
Write a thing that is always broken when you need it.
Write something your grandmother would never say.
Write a bad gift for a teacher.
Write something you should not bring on a plane.
Write a smell you love that other people hate.
Write the last thing you searched for online.
Write a rule you would make if you were king for a day.
Write something you do when nobody is watching.
Write a good password for a secret club.
Write something you would see on a bad menu.
Write what the neighbors think of you.
Write a sound you make when you stand up.
Write something that is too expensive.
Write a holiday that should exist.
Write something a robot would dream about.
Write a word you always spell wrong.
Write something that is worse when it is wet.
Write a reason to leave a party early.
Write something you would put on your own statue.
Write the first word that comes to mind when you hear "Monday".
Write a terrible slogan for toothpaste.
Write something you say when you hit your toe, that you may write here.
Write something you find in every kitchen drawer.
Write a lie everybody tells.
Write a new name for the moon.
Write something you would teach a parrot to say.
Write a small thing that makes you very angry.
Write a food you ate too much of once.
Write something you would never do again.
Write what is really in the sausage.
Write something a king would order for breakfast.
Write a place where you should not laugh.
Write a thing you would take back in time to impress people.
Write something you can never have enough of.
Write what the dog is really thinking.
Write the name of your band.
Write a crime that should be legal.
Write something that would ruin a picnic.
Write a flavor of ice cream nobody would buy.
Write a compliment that sounds like an insult.
Write the worst thing to hear from a pilot.
`);
const draw = lines(`
a lighthouse|A building
a haunted house|A building
an igloo|A building
a windmill|A building
a castle in the clouds|A building
a very small hotel|A building
an octopus|An animal
a giraffe in a hurry|An animal
a snail|An animal
a hedgehog|An animal
a cat that is angry with you|An animal
a flamingo|An animal
a whale|An animal
a dog in a bath|An animal
a penguin at the beach|An animal
a crocodile with a toothache|An animal
a bat|An animal
a spider in love|An animal
a slice of pizza|Something to eat
a burnt pancake|Something to eat
a pineapple|Something to eat
a wedding cake|Something to eat
a fried egg|Something to eat
a very long sausage|Something to eat
an ice cream that is melting|Something to eat
a bowl of soup with something in it|Something to eat
a submarine|Something you ride in
a tractor|Something you ride in
a hot air balloon|Something you ride in
a broken bicycle|Something you ride in
a rocket|Something you ride in
a shopping cart on a hill|Something you ride in
a sledge|Something you ride in
a clown who is sad|A person
a pirate|A person
your teacher|A person
a king in pajamas|A person
a baby with a mustache|A person
an astronaut|A person
a wizard who is lost|A person
a goalkeeper|A person
the bird next to you|A person
an umbrella in a storm|Something at home
a chair with three legs|Something at home
a toilet of gold|Something at home
a lamp|Something at home
a teapot|Something at home
a toothbrush that has seen too much|Something at home
a ladder|Something at home
an alarm clock at six in the morning|Something at home
a volcano|Something outside
a cactus|Something outside
a rainbow|Something outside
a campfire|Something outside
a lonely tree|Something outside
a traffic jam|Something outside
a full moon|Something outside
a waterfall|Something outside
a dragon|Something that is not real
a ghost doing the laundry|Something that is not real
a mermaid|Something that is not real
a friendly alien|Something that is not real
a robot in love|Something that is not real
a unicorn on a diet|Something that is not real
a monster under a bed|Something that is not real
a snowman in summer|Something that is not real
somebody falling asleep in class|Something that happens
a burglar being caught|Something that happens
a penalty kick|Something that happens
a bad haircut|Something that happens
somebody walking into a door|Something that happens
a surprise party|Something that happens
a boat that is sinking|Something that happens
the end of the world|Something that happens
Monday|A feeling
being hungry|A feeling
winning|A feeling
stage fright|A feeling
jealousy|A feeling
a very good nap|A feeling
`);
const noise = lines(`
Make the sound of a duck.
Make the sound of a motorbike that will not start.
Make the sound you make when you see fireworks.
Make the sound of an old door.
Make the sound of a police car.
Make the sound of somebody drinking hot soup.
Make the sound of a goat.
Make the sound of a baby that wants food.
Make the sound of a mosquito near your ear.
Make the sound of a crowd when the ball hits the post.
Make the sound of a phone from twenty years ago.
Make the sound of a ghost with a cold.
Make the sound of a very small dog.
Make the sound of a very big dog.
Make the sound of a robot saying no.
Make the sound of somebody lifting something heavy.
Make the sound of popcorn.
Make the sound of a wolf at the full moon.
Make the sound of a race car going past.
Make the sound of a kettle.
Make the sound of somebody trying not to laugh.
Make the sound of a flamingo. You should know.
Make the sound of a horse.
Make the sound of a creaking ship.
Make the sound of a villain laughing.
Make the sound of a chicken laying an egg.
Make the sound of a snore.
Make the sound of a rocket taking off.
Make the sound of someone who sat on a pin.
Make the sound of the sea.
`);
/** One of the twelve is the secret word. Everybody but the faker knows which. */
const word = lines(`
At the beach|sand castle;sunburn;seagull;ice cream;surfboard;lifeguard;towel;jellyfish;shovel;parasol;flip-flops;shell
In the kitchen|toaster;fridge;whisk;oven;dishwasher;frying pan;kettle;cutting board;microwave;spoon;blender;sponge
At school|chalk;homework;bell;gym class;backpack;library;detention;ruler;lunch box;teacher;calculator;exam
Animals|elephant;shark;hamster;owl;kangaroo;snake;penguin;camel;monkey;butterfly;bear;goldfish
Jobs|dentist;firefighter;magician;baker;pilot;judge;plumber;spy;farmer;nurse;hairdresser;astronaut
At the airport|passport;suitcase;runway;pilot;delay;security;window seat;duty-free;boarding pass;jet lag;taxi;escalator
Food|spaghetti;sushi;pancake;taco;soup;pizza;hamburger;salad;popcorn;cheese;curry;doughnut
Scary things|ghost;spider;dentist;clown;dark forest;vampire;thunder;shark;cemetery;zombie;tax letter;deep water
In a castle|dragon;throne;moat;knight;dungeon;crown;tower;jester;drawbridge;banquet;ghost;sword
Sports|golf;boxing;swimming;tennis;skiing;soccer;archery;marathon;surfing;ballet;chess;wrestling
Weather|hurricane;snow;fog;rainbow;heat wave;hail;thunder;drizzle;frost;sunset;tornado;breeze
Party|balloon;cake;karaoke;confetti;candles;neighbors;dance floor;present;punch bowl;clown;music;hangover
In space|rocket;black hole;alien;moon;satellite;comet;space suit;gravity;Mars;telescope;star;oxygen
In the garden|lawn mower;rose;worm;hose;gnome;tomato;shovel;hedge;beehive;swing;wheelbarrow;compost
On a farm|tractor;scarecrow;cow;rooster;barn;hay;pig;egg;fence;mud;milk;sheepdog
At the hospital|needle;ambulance;crutches;surgeon;bandage;waiting room;x-ray;flowers;mask;wheelchair;pajamas;soup
In the bathroom|mirror;toothbrush;shower;rubber duck;towel;scale;perfume;toilet paper;razor;bubble bath;hair dryer;soap
Christmas|reindeer;chimney;snowman;gift;tree;stocking;turkey;candy cane;carol;elf;sleigh;family argument
In the city|subway;skyscraper;pigeon;traffic light;street musician;museum;taxi;crosswalk;hot dog stand;statue;park bench;siren
At the movies|popcorn;villain;trailer;ticket;sequel;stunt;romance;seat;3D glasses;end credits;kiss;explosion
Camping|tent;mosquito;campfire;sleeping bag;flashlight;bear;marshmallow;rain;map;backpack;ghost story;outhouse
Music|drums;opera;microphone;guitar;piano;whistle;orchestra;headphones;encore;bagpipes;rapper;lullaby
Things that fly|airplane;kite;bee;balloon;superhero;rocket;witch;helicopter;eagle;time;paper plane;drone
Pirates|parrot;treasure map;eye patch;cannon;rum;island;plank;hook;flag;storm;anchor;mutiny
Hotel|elevator;minibar;room service;key card;lobby;pillow;pool;breakfast buffet;doorman;tiny shampoo;noisy neighbors;view
Winter|ski lift;scarf;snowball;hot chocolate;ice skates;igloo;frostbite;sled;gloves;fireplace;avalanche;penguin
`).map(([t, w]) => [t, w.split(';')]);
export const BANK = { wing, toes, beak, face, pose, rate, hold, fork, note, draw, noise, word };
