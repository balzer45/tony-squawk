import test from 'node:test';
import assert from 'node:assert/strict';
import { meet } from '../src/game/bonds.js';
import { offline } from '../src/hangout/offline.js';
import { lines, voices } from '../src/hangout/smallTalk.js';
import { plain, spokenOf } from '../src/hangout/mind.js';
import { storyOf } from '../src/hangout/lives.js';
import { converseWith } from '../src/hangout/typing.js';

const examples = {
  hello: 'Hello!', bye: 'See you later', morning: 'Good morning', night: 'Goodnight', thanks: 'thank you',
  lost: 'I just moved here and feel a bit lost.', new: 'I am new here', sad: "I'm sad", lonely: "I feel lonely", nervous: 'I feel anxious',
  angry: 'I am furious', tired: 'I am tired', bored: "I'm bored", happy: "I'm happy", hungry: 'I am hungry', hurt: 'I feel sick',
  won: 'I won a race', lostRace: 'I lost the race', tips: 'Any racing tips?', race: 'Do you like racing?', joke: 'Tell me a joke', weather: 'Nice weather',
  welcome: 'Nice to meet you', back: "I'm back", help: 'Help me', confused: "I don't understand", foodShare: 'My favorite food is toast',
  petShare: 'I have two dogs', workShare: 'I work at a shop', love: 'I love you', nice: 'I like your hat', doubt: 'I like your hat',
  sorry: 'My bad', notYet: 'Sorry', banter: 'You suck', rude: 'You suck', threat: 'I will punch you', funny: 'Just kidding', unfunny: 'Just kidding',
  music: 'Any music?', dance: 'Dance with me', games: 'Can we play games?', fishing: 'Can we go fishing?', pink: 'Why are you pink?',
  leg: 'Why stand on one leg?', knock: 'Knock knock',
};
test('every offline topic reaches six distinct continuations for every temper after dialogue filtering', () => {
  const all = new Set();
  for (const [topic, [first, rest]] of Object.entries(lines)) {
    const text = examples[topic], good = !['notYet', 'rude', 'threat', 'unfunny', 'doubt'].includes(topic);
    assert.ok(text, topic); assert.equal(first.length, 8); assert.equal(rest.length, 6);
    for (const [i, kind] of voices.entries()) for (let turns = 1; turns <= 6; turns++) {
      const q = { id: 'c1', name: 'Vern Rookery', kind, said: { turns } };
      const reply = spokenOf(offline(q, 'P1', 'Jeans', text, plain(text) ?? 'chat', { good }, 0, 0), q);
      assert.ok(reply?.startsWith(first[i]), topic + ' / ' + reply);
      assert.ok(reply.length <= 160 && !all.has(reply), reply); all.add(reply);
    }
  }
  assert.ok(all.size >= 2000);
});
const off = { ready: false, ask: () => assert.fail('no model request') };
test('offline answers use the right life and never recall a different player', async () => {
  const save = { players: [] }, q = meet(save, 'c0', { name: 'Ollie Featherby' }), L = storyOf(q);
  const say = async (text, key = 'P1') => (await converseWith(off, save, q, key, 'Jeans', text)).lines[0];
  const both = await say('Where do you live and what do you do for work?');
  assert.ok(both.includes(L.home) && both.includes(L.job), both);
  await say('I have two dogs called Bob and Lucy');
  assert.match(await say('What were my dogs called?'), /Bob and Lucy/);
  assert.doesNotMatch(await say('What were my dogs called?', 'P2'), /Bob and Lucy/);
  assert.ok(!(await say('Tell me your secret')).includes(L.secret));
  assert.match(await say('I want to die'), /988/);
  assert.notEqual(await say('hello'), await say('hello'));
});
test('a model failure gets a relevant offline answer without changing a turned bird', async () => {
  const save = { players: [] }, q = meet(save, 'c1', { name: 'Vern Rookery' });
  const c = await converseWith({ ready: true, ask: async () => null }, save, q, 'P1', 'Jeans', 'How old are you?');
  assert.ok(c.lines[0].includes(String(storyOf(q).age)));
  assert.equal(offline(q, 'P1', 'Jeans', 'hello', 'chat', { turned: true }, 0, 0), null);
});
