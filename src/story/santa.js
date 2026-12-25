// What the Santa Flamingo calls out when he flies past, or when somebody finds him. Pure words. He is only about at Christmas: see core/season.js.
export const SANTA = 'x-santa';
/** ANY mode, and then lines that fit where he is. found: he was hiding in a hangout and somebody walked up to him. */
export const SAYS = {
  any: ['[booming] Ho, ho, HONK! Merry Christmas, you beautiful birds!', '[jolly] On Shrimper, on Dabbler, on Preener, on Honk! Oh, I love my job!', '[laughing] Ho ho hooonk! Don\'t mind me, just passing through!', '[jolly] Has everybody been good? No? Splendid, neither have I!', '[shouting] Look out below! Fragile parcels! Ho, ho, oops!', '[jolly] Twelve million chimneys, and I got stuck in every single one!', '[warmly] Merry Christmas to all, and to all a good flight!', '[laughing] One leg in the sleigh, one leg out. That\'s how I steer!'],
  race: ['[shouting] You call that fast? I do the whole planet in a night!', '[laughing] Ho, ho, GO! Go, go, go!', '[jolly] Mind the ice, my darlings! I ordered extra!', '[shouting] Overtaking on the left! Ho, ho, HONK!', '[jolly] Whoever comes last gets a lump of coal. A nice one!'],
  sport: ['[jolly] What a game! Santa has shrimp bucks on both sides!', '[laughing] Play nicely, or play loudly! Ho, ho, honk!', '[shouting] Is that a ball or one of my ornaments?'],
  fight: ['[shouting] Don\'t shoot! I\'m carrying presents!', '[nervously] Ho, ho, no! Wrong neighborhood! Fly, fly, fly!', '[jolly] Peace on Earth, everybody! Any minute now!'],
  party: ['[jolly] Party games! My favorite! After the snacks!', '[laughing] Everybody\'s on the nice list! Until somebody loses!', '[jolly] A present for the winner! And socks for the rest!'],
  quiz: ['[whispering loudly] The answer is Christmas! It\'s always Christmas!', '[jolly] I know everything! I\'ve read all your letters!'],
  found: ['[surprised] Oh! You found me! Ho, ho, hush! I\'m on my break!', '[whispering] Shh! The elves think I\'m still working!', '[warmly] Well, look who it is. You were on the nice list. Just barely!', '[jolly] Clever bird! Nobody ever looks behind the scenery!', '[warmly] Hot cocoa, cold feet, good company. That\'s Christmas, my friend.', '[jolly] You again! Go on, take a candy cane. Take two. Leave me one!'],
};
export const santaLines = () => Object.values(SAYS).flat().map((t) => [SANTA, t]);
/** Which lines suit a place. */
export const saysFor = (kind) => [...(SAYS[kind] ?? []), ...SAYS.any];
