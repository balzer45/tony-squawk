// Christmas on the road: one short scene for every hangout, told with whoever lives there. From December 24 to January 1 they wait on the race board as presents, and never start by themselves. They give nothing of the story away.
// yule: the set is dressed, snow falls, and Christmas music plays under it. fx 'santa': the sleigh goes over.
const two = { p1: [-1.5, 0, 0.5], buddy: [-3.2, -0.6, 0.6] }, trio = (who) => ({ ...two, [who]: [1.9, 0, -0.6] });
const scene = (set, title, who, lines) => ({ set, title, yule: true, cast: trio(who), lines });

export const YULETIDE = {
  'xmas.pond': scene('pond', 'Christmas at the Backyard Pond', 'nana', [
    ['nana', 'Careful with that box, sweetheart. Those baubles are older than Greg.', { cam: 'wide' }],
    ['buddy', 'I hung up every light we own! And the kettle. We ran out of lights.', { cam: 'two', do: 'cheer' }],
    ['p1', 'Nana, who gets the big present?', { cam: 'close' }],
    ['nana', 'Whoever is still awake when he comes over. So, nobody. Every year, nobody.', { cam: 'close' }],
    ['buddy', 'Wait. Do you hear bells?', { cam: 'wide', fx: 'santa' }],
    ['nana', 'Well, I never. Merry Christmas, my darlings. Shut your beaks, you are letting the snow in.', { cam: 'close' }],
  ]),
  'xmas.marsh': scene('marsh', 'Christmas at Joan\'s Yard', 'joan', [
    ['joan', 'That is not a tree. That is an exhaust pipe with ambition. And it is the best one on the marsh.', { cam: 'wide' }],
    ['buddy', 'Why is the star smoking?', { cam: 'two' }],
    ['joan', 'Because it runs on diesel. Everything nice does.', { cam: 'close' }],
    ['p1', 'I got you something. It\'s a wrench.', { cam: 'close' }],
    ['joan', 'You wrapped a wrench in a map of my own yard. I am not crying. There is oil in my eye.', { cam: 'close', do: 'sulk' }],
    ['joan', 'There he goes, look! Fifty miles an hour, and not one spark plug in the whole rig!', { cam: 'wide', fx: 'santa', do: 'cheer' }],
  ]),
  'xmas.lagoon': scene('studio', 'The Duke Pelican Christmas Special', 'duke', [
    ['duke', 'Live from the Backlot, it is the Duke Pelican Christmas Special! With me, Duke Pelican! And snow, by the bucket!', { cam: 'wide', do: 'cheer' }],
    ['buddy', 'It\'s soap. The snow is soap. I ate some.', { cam: 'two' }],
    ['duke', 'Television, little friend. The tree is cardboard, the presents are empty, and I have never felt more festive.', { cam: 'close' }],
    ['p1', 'What do you want for Christmas, Duke?', { cam: 'close' }],
    ['duke', 'A second camera. For my other side. It feels left out.', { cam: 'close', do: 'sulk' }],
    ['duke', 'Hold on. Who booked the sleigh? Nobody booked a sleigh! Keep rolling! Keep rolling!', { cam: 'wide', fx: 'santa', do: 'cheer' }],
  ]),
  'xmas.world': scene('ice', 'Christmas at Federation Square', 'contessa', [
    ['contessa', 'By order of the Federation, everybody will now be merry. In an orderly line, please.', { cam: 'wide' }],
    ['buddy', 'I made you a snowbird! It has your neck and everything!', { cam: 'two', do: 'cheer' }],
    ['contessa', 'It has no license. It is also, I must admit, a very good likeness.', { cam: 'close' }],
    ['p1', 'You are smiling, Contessa.', { cam: 'close' }],
    ['contessa', 'I am doing nothing of the kind. It is the cold.', { cam: 'close' }],
    ['contessa', 'An unregistered sleigh, over my square, without a number! Let it pass. It is Christmas.', { cam: 'wide', fx: 'santa' }],
  ]),
  'xmas.apex': scene('apex', 'Christmas at the Last Camp', 'al', [
    ['al', 'Merry Christmas, night birds. It is very quiet up here tonight. Just the fire, the snow, and you.', { cam: 'wide' }],
    ['buddy', 'We brought cocoa! It froze. We brought cocoa on a stick!', { cam: 'two', do: 'cheer' }],
    ['al', 'On the radio I always play one song for whoever has to work tonight. You would be surprised how many of them write back.', { cam: 'close' }],
    ['p1', 'What do they write?', { cam: 'close' }],
    ['al', 'Mostly, thank you. And one of them, every year, asks me to turn the bells down. He says I give away where he is.', { cam: 'close' }],
    ['al', 'And there he is. Good night, old friend. Mind the mountain.', { cam: 'wide', fx: 'santa' }],
  ]),
  'xmas.motel': scene('motel', 'Christmas at the Halfway Motel', 'rita', [
    ['rita', 'Merry Christmas, honey! Forty rooms, forty stockings, and I filled every last one.', { cam: 'wide', do: 'cheer' }],
    ['buddy', 'Mine has a tiny soap in it!', { cam: 'two', do: 'cheer' }],
    ['rita', 'They all have a tiny soap in them. I bought in bulk in 1970.', { cam: 'close' }],
    ['p1', 'And who fills yours, Rita?', { cam: 'close' }],
    ['rita', 'Now, you see, nobody ever asked me that. Come here. Watch the feathers.', { cam: 'close' }],
    ['rita', 'Well, look up there! He never stops either. But he always honks!', { cam: 'wide', fx: 'santa', do: 'cheer' }],
  ]),
  'xmas.front': scene('front', 'Christmas at Pigeon Post', 'homer', [
    ['homer', 'Attention! Operation Mistletoe is a success. One tree, forty candles, no casualties. One singed tail.', { cam: 'wide' }],
    ['buddy', 'It was my tail. It was worth it.', { cam: 'two' }],
    ['homer', 'Eleven thousand Christmas cards came through this post today. I delivered every one of them on foot.', { cam: 'close' }],
    ['p1', 'Then there is one more. This one is for you, Major.', { cam: 'close' }],
    ['homer', 'For me? Nobody ever writes to the postman. Permission to be moved. Permission granted.', { cam: 'close' }],
    ['homer', 'Sleigh at twelve o\'clock! All units, wave! That is an order!', { cam: 'wide', fx: 'santa', do: 'cheer' }],
  ]),
  'xmas.city': scene('city', 'Christmas on the Rooftops', 'owl', [
    ['owl', 'From up here, you can see every lit window in the city. I counted them. It took me until Tuesday.', { cam: 'wide' }],
    ['buddy', 'There\'s a chimney! Do you think he fits?', { cam: 'two' }],
    ['owl', 'He is late. He is always late. Eleven seconds, last year. I did not mention it to anyone.', { cam: 'close' }],
    ['p1', 'You wait for him every year?', { cam: 'close' }],
    ['owl', 'Somebody has to leave the light on. Do not tell the pigeons.', { cam: 'close' }],
    ['owl', 'Four seconds late. He is improving.', { cam: 'wide', fx: 'santa' }],
  ]),
  'xmas.light': scene('light', 'Christmas at Lighthouse Point', 'lou', [
    ['lou', 'Ahoy, and merry Christmas! I put a red bulb in the lighthouse. Three ships have stopped. They think it is a traffic light.', { cam: 'wide', do: 'cheer' }],
    ['buddy', 'They\'re singing, though! All three of them!', { cam: 'two' }],
    ['lou', 'Aye. Nobody should be alone at sea tonight. Or on a rock, for that matter.', { cam: 'close' }],
    ['p1', 'You are not alone, Lou. We brought pie.', { cam: 'close' }],
    ['lou', 'Fish pie? For Christmas? Come here, you beautiful birds.', { cam: 'close', do: 'cheer' }],
    ['lou', 'Lights up! Sleigh coming in from the north! Give him the big beam!', { cam: 'wide', fx: 'santa', do: 'cheer' }],
  ]),
  'xmas.edge': scene('edge', 'Christmas at the Edge of the Map', 'mae', [
    ['mae', 'Out here there is no calendar. But one night a year, it snows upward. So I hang up a sock.', { cam: 'wide' }],
    ['buddy', 'Mine floated away!', { cam: 'two' }],
    ['mae', 'They all do. And in the morning they come back full. I stopped asking.', { cam: 'close' }],
    ['p1', 'How does he find you, all the way out here?', { cam: 'close' }],
    ['mae', 'You leave one light on, and you keep running. That is how anybody finds anybody.', { cam: 'close' }],
    ['mae', 'There. Right on time. Merry Christmas, you two. Now, race me to the presents!', { cam: 'wide', fx: 'santa', do: 'cheer' }],
  ]),
};
