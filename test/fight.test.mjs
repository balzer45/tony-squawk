import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { pvpRules, troubleStep } from '../src/hangout/trouble.js';
import { fightStep } from '../src/hangout/fight.js';
import { crowdOf, theFolk } from '../src/hangout/townsfolk.js';
const start = (rules = { pvp: true }) => {
  const s = new PartySim('hang', [0,1].map(i => ({ key:'P'+i, name:'B'+i, human:i })), { game:HANG, seed:'BANG', extra:{ place:PLACES[9], folk:[], found:[], chat:()=>({ lines:['x'] }) } });
  s.pvp = pvpRules(rules);
  s.birds.forEach((b,i)=>{ s.spawnAt(b,0,130+i*1.6,i*Math.PI); b.view=b.psi=i*Math.PI; });
  return s;
};
function run(s,n,input = {}) { for(let i=0;i<n;i++) s.step(s.birds.map((_,j)=>({ mx:0,my:0,ax:0,ay:0,taps:[],...(input[j] || input) }))); }

test('one contact per tap on both seats and host punch settings',()=>{
  for(const [rules,hp] of [[{},100],[{pvp:true,pvpMelee:0},100],[{pvp:true,pvpMelee:50},90],[{pvp:true},80]]){
    const s=start(rules); run(s,5,{l1:true}); assert.equal(s.birds[1].hp,100);
    run(s,40,{l1:true}); assert.deepEqual(s.birds.map(b=>b.hp),[hp,hp]);
  }
});
test('either seat can shoot, independent of punches, including double damage',()=>{
  for(const [rules,hp] of [[{},100],[{pvp:true,pvpGuns:0},100],[{pvp:true,pvpMelee:0},77],[{pvp:true,pvpGuns:200},54]]){
    for(const j of [0,1]){
      const s=start(rules), a=s.birds[j], b=s.birds[1-j];
      s.spawnAt(a,0,130,0); s.spawnAt(b,-1.75,138,Math.PI); a.view=a.psi=0; a.arm.out=true; a.tilt=.15;
      run(s,1,{[j]:{r2:true},[1-j]:{}}); assert.equal(b.hp,hp); assert.equal(a.hp,100);
    }
  }
});
test('blast and fire obey weapon rules',()=>{
  for(const guns of [0,50,100]){
    const s=start({pvp:true,pvpGuns:guns}), b=s.birds[1]; s.spawnAt(b,0,140,0);
    s.shells.push({done:true,k:'frag',x:0,z:140,y:0,by:0,t:2});
    troubleStep(s,1/60); assert.equal(b.hp,100-60*guns/100);
    s.fires.push({x:0,z:140,y:0,by:0,t:1.201});
    troubleStep(s,1/60); assert.equal(b.hp,100-69*guns/100);
  }
});
function meet(kind,d){
  const s=start({}), i=theFolk().findIndex(f=>!f.fast);
  s.spawnAt(s.birds[1],0,160,0);
  const w=s.wild[i]={x:0,z:130+d,a:Math.PI,y:0,st:'huff',t:0,v:0,c:0,dx:0,dz:0};
  const v=crowdOf(s); v.x[i]=0; v.z[i]=w.z;
  s.rival=(k,b)=>k===i && !b.id ? kind:null; s.rng.range=()=>0;
  return {s,w};
}
test('hot and sly foes only attack their own rival, calm birds stay put',()=>{
  for(const [kind,d,hp] of [['hot',1.4,88],['sly',7,91],['calm',1.4,100]]){
    const {s,w}=meet(kind,d);
    for(let j=0;j<85;j++){s.time=j/60; fightStep(s,1/60);}
    assert.equal(s.birds[0].hp,hp,kind); assert.equal(s.birds[1].hp,100);
    assert.equal(w.st==='fight',hp<100);
  }
});
test('a failed encounter roll is not repeated every scan',()=>{
  const {s,w}=meet('hot',4); let rolls=0; s.rng.range=()=>{rolls++;return .9;};
  for(let j=0;j<10;j++){s.time=j;fightStep(s,1/60);}
  assert.equal(rolls,1); assert.equal(w.st,'huff');
});

test('respawn immunity blocks a gunshot and PvP knockouts carry no fine',()=>{
  for(const safe of [0,1]){
    const s=start(), [a,b]=s.birds; s.spawnAt(b,-1.75,138,Math.PI);
    b.safe=safe; b.hp=15; b.hurtAt=s.time; a.arm.out=true; a.tilt=.15;
    run(s,1,[{r2:true},{}]); assert.equal(b.hp,safe?15:0);
    assert.equal(b.ko?.why,safe?undefined:'pvp');
    assert.ok(!s.marks.some(m=>m.type==='fine'));
  }
});
test('deliberate wing hits provoke a fight, contact alone does not',()=>{
  const {s,w}=meet(null,1.35), [a]=s.birds; let count=0;
  s.grudge=()=>count++; a.vz=a.speed=13; run(s,1);
  assert.notEqual(w.st,'down'); assert.equal(count,0);
  a.speed=a.vz=0;
  for(let i=0;i<3;i++){ run(s,1,{l1:true}); run(s,29); assert.equal(w.st,i===2?'down':'fight'); }
  assert.equal(count,1);
});

test('TSL crowd models add two wing tips per fighter and remove the weapon after a fight',async()=>{
  const { Scene }=await import('three'), { prepareTSL }=await import('../src/render/tsl/index.js');
  const { crowdSet }=await import('../src/hangout/crowdSet.js');
  await prepareTSL();
  const {s,w}=meet('sly',7), scene=new Scene();
  fightStep(s,1/60);
  const crowd=crowdSet({sim:s,scene,humans:s.birds}); crowd.update(0,1/60);
  assert.ok(scene.children[0].material.isNodeMaterial);
  const before=scene.children.map(m=>m.count);
  for(const m of scene.children) assert.ok(m.instanceMatrix.array.slice(0,m.count*16).every(Number.isFinite));
  w.st='back'; crowd.update(.1,.1);
  assert.deepEqual(scene.children.map((m,i)=>before[i]-m.count).filter(Boolean).sort(),[1,2,2]);
});

test('a foe needs a full bar for this particular player and stops for peace', async () => {
  const B = await import('../src/game/bonds.js');
  const q = { kind: 'hot', foe: 'P0', tie: { P0: -99, P1: -100 } };
  assert.equal(B.streetFoe(q, 'P0'), null);
  assert.equal(B.streetFoe(q, 'P1'), null);
  q.tie.P0 = -100;
  assert.equal(B.streetFoe(q, 'P0'), 'hot');
  const { s, w } = meet('hot', 2), old = s.rival;
  s.rival = (i, b) => old(i, b) && B.streetFoe(q, b.key);
  fightStep(s, 1 / 60); assert.equal(w.st, 'fight');
  q.due = 'peace'; fightStep(s, 1 / 60); assert.equal(w.st, 'back');
  q.due = null;
  try { B.setBonds('calm'); assert.equal(B.streetFoe(q, 'P0'), null); }
  finally { B.setBonds('on'); }
});

test('RDR2 melee combos chain jab -> cross -> hook/uppercut with knockback and parry counters', () => {
  const s = start({ pvp: true, pvpMelee: 100 });
  const [a, b] = s.birds;
  // Combo progression & physical knockback
  const moves = [];
  for (let i = 0; i < 3; i++) {
    b.hp = 100; b.x = a.x; b.z = a.z + 1.3; b.vx = b.vz = 0;
    run(s, 1, { 0: { l1: true }, 1: {} });
    moves.push(a.swing?.move);
    run(s, 27);
  }
  assert.equal(moves[0], 'jab');
  assert.equal(moves[1], 'cross');
  assert.ok(['hook', 'uppercut'].includes(moves[2]), `expected hook or uppercut, got ${moves[2]}`);
  assert.ok(b.z > a.z + 1.3, 'target should be pushed back by punch momentum');

  // Timed parry (raising L2 just before impact) blocks all damage and opens counter window
  const s2 = start({ pvp: true, pvpMelee: 100 });
  const [p1, p2] = s2.birds;
  run(s2, 1, { 0: { l1: true }, 1: {} });
  run(s2, 8);
  run(s2, 12, { 0: {}, 1: { l2: true } });
  assert.equal(p2.hp, 100, 'timed parry should prevent all damage');
  assert.ok(p2.brawl.counterUntil > s2.time, 'timed parry should open counter window');
  assert.ok(p1.brawl.recoil, 'parried attacker should recoil');
  run(s2, 1, { 0: {}, 1: { l1: true } });
  assert.equal(p2.swing?.move, 'counter', 'pressing punch in counter window throws a counter');
});

test('policeMode off clears wanted level and suppresses police response', async () => {
  const { crime, police } = await import('../src/hangout/police.js');
  const s = start(1);
  s.policeMode = 'off';
  s.birds[0].heat = 3;
  crime(s, s.birds[0], 2, 20);
  police(s, 1 / 60);
  assert.equal(s.birds[0].heat, 0);
  assert.equal(s.cops.length, 0);
});
