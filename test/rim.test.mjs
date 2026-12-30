import { forceName, pushWheel, restWheel, resumeForce } from '../src/input/force.js';
import { drive, newCar } from '../src/motor/physics.js';
import { carFor } from '../src/motor/cars.js';
import { trackOf } from '../src/motor/track.js';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { rimPacket } from '../desktop/rim.mjs';
import { receiveRim, rimPads, R3 } from '../src/input/rim.js';
import { awake, wheelOf } from '../src/input/wheels.js';
import { normal, wheelBindings, PadSetup } from '../src/input/pads.js';
import { buttonLayout,reportButtons } from '../src/input/usb.js';
import { cleanWheel, loadWheels, tuning, tuneWheel, rackForce, filterWheel, steering, presets } from '../src/motor/wheelTune.js';
import { wheelMenu, pauseWheel } from '../src/motor/wheelMenu.js';

test('PC bundle replaces the browser twin, keeps short presses and both independent pedals',()=>{
  const line='R0005346e;32768,1,65535,1,1,32768,0,1;', other={id:'Xbox'}, list=[other,{id:'MOZA Windows Driver'}];
  assert.equal(rimPacket(line+'128;0'),null);assert.equal(rimPacket(line+'1;9'),null);
  receiveRim(rimPacket(line+'12,13,32,33,34,35,127;0')); receiveRim(rimPacket(line+';0'));
  const pads=rimPads(list,true), p=pads[4];assert.equal(p.id,R3);assert.equal(pads[1],null);assert.equal(pads[0],other);
  for(const i of [12,13,32,33,34,35,127])assert.ok(p.buttons[i].pressed);
  const b=normal(awake(p,new Set())).buttons;assert.equal(b[7].value,1);assert.ok(Math.abs(b[6].value-.5)<.001);assert.ok(b[9].pressed);
  assert.equal(rimPads(list,true)[4].buttons[33].pressed,false);receiveRim(null);assert.equal(rimPads(list),list);
});
test('real WebHID button pages are packed in the upper 16 bits',()=>{
  const fields=buttonLayout([{inputReports:[{reportId:2,items:[{reportSize:1,reportCount:3,isRange:true,usageMinimum:0x90021},{reportSize:1,reportCount:1,usages:[0x90024]}]}]}]).get(2);
  assert.deepEqual([...reportButtons(fields,new DataView(Uint8Array.of(14).buffer))],[34,35,36]);
});
test('independent profiles, steering limits, front grip, damping, filtering and force limits',()=>{
  const prefs={};loadWheels(prefs);
  for(const kind of ['grand','stock']) {
    for(const [,,p] of presets[kind])assert.deepEqual(cleanWheel(kind,p),p);
    const q=tuning(kind,0), calc=(b,spin=0)=>rackForce({speed:65,...b},kind,.2,spin,{f:0},0,q);
    assert.equal(steering(q.range/900,900,q),1);
    const car={mind:{c:{frontSide: -8000}}};assert.ok(calc(car)<0);assert.ok(calc({...car,scrub:1})>calc(car));
    assert.ok(calc({mind:{c:{frontSide: 8000}}})>0);assert.ok(calc({},1)<0);
    const w={};filterWheel(w,1,0,q);assert.ok(filterWheel(w,1,20,q)>0);assert.equal(filterWheel(w,1,300,q),0);
    assert.equal(filterWheel({},1,0,{...q,gain:0,smooth:0}),0);
    assert.equal(cleanWheel(kind,{gain:999}).gain,100);
  }
  tuneWheel('grand',1,{gain:45});loadWheels(prefs);assert.equal(tuning('grand',1).gain,45);assert.equal(tuning('stock',1).gain,30);assert.equal(tuning('grand',0).gain,30);
});
test('garage and pause share profiles, including the fourth local driver',()=>{
  loadWheels({});let screen,pick,saved=0;
  const players=Array.from({length:4},(_,human)=>({human,cars:{}}));
  const ctx={show:f=>{screen=f()},btn:n=>n,pickOne:o=>{pick=o},save:()=>({players}),savePrefs:()=>saved++,persist:()=>saved++,session:()=>({sim:{game:{kind:'stock'}},humans:players})};
  pauseWheel(ctx,()=>{});screen[1].driver(3);screen[1].profile();pick.set(2);pick.back();assert.match(screen[0],/Short oval/);
  screen[1].adjust('gain');pick.set(20);pick.back();assert.match(screen[0],/Custom/);
  wheelMenu(ctx,'stock',3,()=>{});assert.match(screen[0],/20%/);assert.equal(tuning('stock',0).gain,30);assert.equal(saved,2);
});
test('V10 Ultra uses its own reported vendor, product, hat and button numbers',()=>{
  receiveRim(rimPacket('P123411ff;32768,0,65535;33;3'));
  const list=rimPads([{id:'PXN-V10 Ultra'}, {id:'MOZA R3 Base'}],true);
  assert.equal(list[0],null);assert.ok(list[1]);assert.match(list[4].id,/Vendor: 11ff Product: 1234/);
  assert.equal(list[4].buttons[33].pressed,true);assert.ok(normal(list[4]).buttons[15].pressed);
  receiveRim(null);
});

test('a native wheel can wait, bind a high button and swap paddles without replacing calibration',()=>{
  const prior={...wheelOf(R3).map,'Left stick right':{a:0,r:0,s:1,lock:.92}};
  const packet='R0005346e;32768,0,0,0,0,0,0,0;';
  receiveRim(rimPacket(packet+';0'));
  const raw=rimPads(Array(8).fill(null),true)[8], s=new PadSetup(raw);
  s.list=['R1'];s.step(raw,.02);s.step(raw,15);assert.equal(s.done,false);
  receiveRim(rimPacket(packet+'34;0'));s.step(rimPads([],true)[4],.02);assert.ok(s.done);
  const a=wheelBindings(prior,s.map);assert.equal(a.R1.b,34);assert.equal(a['Left stick right'].lock,.92);
  const b=wheelBindings(a,{R1:{b:12}});assert.equal(b.L1.b,34);assert.equal(b.R1.b,12);assert.equal(prior.L1.b,12);
  receiveRim(null);
});

test('base road, damping and minimum settings affect both series',()=>{
  for (const kind of ['grand','stock']) {
    const q=tuning(kind,0), testForce=(cars,spin,f)=>rackForce({speed:40,cars},kind,0,spin,{f},0,q);
    assert.equal(testForce({road:'off'},0,.3),0);
    assert.ok(testForce({road:'low'},0,.3)<testForce({road:'high'},0,.3));
    assert.ok(testForce({damp:'high'},.2,0)<testForce({damp:'off'},.2,0));
    assert.ok(testForce({minForce:'medium'},.03,0)<testForce({minForce:'off'},.03,0));
  }
});

test('starting the wheel helper or the legacy SDK leaves other apps running',()=>{
  for (const file of ['moza.cjs','mozaWorker.mjs','Rim.cs']) assert.doesNotMatch(readFileSync(new URL('../desktop/'+file,import.meta.url),'utf8'),/taskkill|Stop-Process/i);
});

test('both cars pull against the initial turn using the signed force from real tire substeps',()=>{
  for(const kind of ['grand','stock']) for(const side of [-1,1]){
    const spec=carFor(kind,trackOf(kind,kind==='grand'?'monza':'michigan')), c=newCar(spec,{tire:kind==='grand'?'medium':'slick'});
    c.vx=42;for(let i=0;i<4;i++) c['w'+i]=42/spec.radius;
    const b={x:0,z:0,psi:0,speed:42,mind:{c}},env={wet:0,down:1,air:1,crest:0,climb:0,bank:0};
    for(let i=0;i<6;i++) drive(spec,c,b,{wheel:true,steer:-side*.12,thr:0,brk:0,auto:true},env);
    const torque=rackForce(b,kind,side*.12,0,{f:0},0,tuning(kind,0));
    assert.ok(Number.isFinite(c.frontSide) && c.frontSide*side<0);
    assert.ok(torque*side<0 && Math.abs(torque)<=1);
  }
});

test('native feedback ignores the other seat, stops on pause, and does not start a vendor SDK', async()=>{
  const before=globalThis.window, levels=[];let sdk=0;
  globalThis.window={rimInput:{level:f=>levels.push(f)},mozaWheel:{available:async()=>{sdk++;return true;}}};
  try {
    receiveRim(rimPacket('R0005346e;32768,0,0,0,0,0,0,0;;0'));
    await resumeForce();assert.equal(forceName(),'R3 DirectInput');assert.equal(sdk,0);
    const t=performance.now()+40;
    pushWheel(.6,{id:'Other wheel'},t);assert.deepEqual(levels,[]);
    pushWheel(.4,{id:R3,strength:'light'},t+20);await Promise.resolve();
    assert.equal(levels.at(-1),.12);restWheel();assert.equal(levels.at(-1),0);
    pushWheel(.4,{id:R3,strength:'off'},t+40);assert.equal(levels.at(-1),0);
  } finally {receiveRim(null);if(before===undefined)delete globalThis.window;else globalThis.window=before;}
});
