import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => new Proxy({}, { get: () => () => {} })), set: (t, k, v) => ((t[k] = v), true) }) }) };
const { PartySim } = await import('../src/party/PartySim.js'), { SHOWS, STAGE, dealShow, lift, showShot, actor } = await import('../src/party/castleShots.js'), { CastleShows, MAKE } = await import('../src/party/castleShows.js'), { SOUNDS } = await import('../src/audio/sounds.js').then((m) => ({ SOUNDS: m })), { kingdom, HUB } = await import('../src/party/kingdom.js');
const { cutPose } = await import('../src/party/cutPose.js');
const { FlamingoModel } = await import('../src/render/FlamingoModel.js');
const park = (n, seed, humans = 0, extra = {}) => new PartySim('kingdom', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: i < humans ? i : -1, mods: {}, look: {}, skill: 0.8 })), { seed, extra: { film: true, trip: { len: 'long' }, ...extra } });
test('31 different films, by chance: all 31 come before one comes again, and never the same twice in a row', () => {
  assert.equal(SHOWS.length, 31); assert.equal(new Set(SHOWS.map((o) => o.id)).size, 31); assert.equal(new Set(SHOWS.map((o) => o.words)).size, 31); const first = new Set();
  for (let k = 0; k < 40; k++) { const s = park(2, `deal${k}`), L = Array.from({ length: 93 }, () => dealShow(s)); first.add(L[0]); for (let i = 0; i < 93; i += 31) assert.equal(new Set(L.slice(i, i + 31)).size, 31); for (let i = 1; i < 93; i++) assert.notEqual(L[i], L[i - 1]); } assert.ok(first.size >= 8, `${first.size} different beginnings`);
});
test('a player gets one at every arrival at the castle, the others the first time and for the kingdom, and without films nobody waits', () => {
  for (const film of [true, false]) { const s = park(3, 'visit', 1, { film }), none = {}, came = [0, 0, 0], seen = [0, 0, 0]; let was = s.birds.map((b) => b.at), no = -1; for (let i = 0; i < 60 * 3000 && s.phase !== 'done'; i++) { const mine = s.turn === 0 && s.phase === 'play' && s.span - s.left > 0.5 && i % 9 === 0; s.step([mine && s.stage === 'ask' ? { taps: [s.q.ok] } : mine && s.stage !== 'cut' && s.stage !== 'walk' ? { jump: true } : none]); for (const o of s.birds) o.events.length = 0; s.marks.length = 0; s.birds.forEach((o, j) => { if (o.at !== was[j]) { was[j] = o.at; if (o.at === HUB && !s.way.length) came[j]++; } }); if (s.stage === 'cut' && s.cut.kind === 'castle' && s.no !== no) { no = s.no; seen[s.cut.who]++; assert.ok(SHOWS[s.cut.n]); } }
    if (!film) { assert.deepEqual(seen, [0, 0, 0]); continue; } assert.ok(came[0] > 0 && seen[0] === came[0], `${came} ${seen}`); for (const j of [1, 2]) assert.ok(seen[j] <= came[j] && (!came[j] || seen[j] >= 1), `${came} ${seen}`); }
});
test('the camera sees the bird in every film: nothing of the park and nobody stands between, and it is in the picture when it celebrates', () => {
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 200); for (const [n, o] of SHOWS.entries()) for (const d of [1, -1]) for (let k = 0; k <= 1; k += 0.02) {
    const E = showShot(n, k, d), head = [STAGE[0], 2.6 + lift(n, k), STAGE[1]]; assert.ok([...E.p, ...E.l, E.fov].every(Number.isFinite)); for (const [x, z, r, h] of kingdom.solids) assert.ok(E.p[1] > h + 0.3 || Math.hypot(E.p[0] - x, E.p[2] - z) > r + 0.3, `${o.id} ${k}: inside something`); for (const [x, z, r, h] of kingdom.leaves) assert.ok(E.p[1] > h + 0.3 || Math.hypot(E.p[0] - x, E.p[2] - z) > r + 0.4, `${o.id} ${k}: in a tree`);
    cam.fov = E.fov; cam.position.set(...E.p); cam.lookAt(...E.l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const q = new THREE.Vector3(...head).project(cam); if (k > 0.75) assert.ok(Math.abs(q.x) < 0.6 && q.y > -0.78 && q.y < 0.8 && q.z < 1, `${o.id} ${k}: ${q.x} ${q.y}`);
    if (Math.abs(q.x) < 1 && Math.abs(q.y) < 1) for (let i = 1; i < 30; i++) { const p = E.p.map((v, j) => v + ((head[j] - v) * i) / 30); for (const [x, z, r, h] of kingdom.leaves) assert.ok(p[1] > h || Math.hypot(p[0] - x, p[2] - z) > r, `${o.id} ${k}: a tree in the way`); }
  }
});
test('every show runs from beginning to end, makes only sounds that exist, and leaves the park as it was', () => {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 2.5); scene.add(sun); const castle = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); castle.scale.setScalar(0.92); scene.add(castle); const heard = [], ses = { fx: { burst(...a) { assert.ok(a.slice(0, 3).every(Number.isFinite)); }, emit(...a) { assert.ok(a.slice(0, 6).every(Number.isFinite)); } }, audio: { fx: (n) => heard.push(n) } }, s = park(4, 'show'), W = new CastleShows(s, scene, ses, castle); s.phase = 'play'; const before = scene.children.length;
  SHOWS.forEach((o, n) => { s.stage = 'cut'; s.no++; s.cut = { kind: 'castle', n, who: 0, pal: -1, d: 1 }; s.span = 7; for (let i = 0; i <= 140; i++) { s.left = 7 - i / 20; W.update(1 / 20, i / 20); if (i === 70) assert.ok(scene.children.length > before, o.id); scene.traverse((m) => assert.ok(m.position.toArray().every(Number.isFinite) && m.scale.toArray().every(Number.isFinite), o.id)); } s.stage = 'roll'; W.update(1 / 20, 8); assert.equal(scene.children.length, before, o.id); assert.ok(Math.abs(sun.intensity - 2.5) < 1e-9); assert.ok(castle.scale.toArray().every((v) => v === 0.92) && castle.rotation.y === 0, o.id); });
  /* and when somebody skips it in the middle */ s.stage = 'cut'; s.no++; s.cut = { kind: 'castle', n: 3, who: 0 }; s.left = 5.5; W.update(0.05, 1); s.stage = 'subject'; W.update(0.05, 1); assert.equal(castle.scale.y, 0.92); s.stage = 'cut'; s.no++; s.cut = { kind: 'castle', n: 0, who: 0 }; s.left = 4; W.update(0.05, 1); assert.ok(sun.intensity < 1.2); s.stage = 'subject'; W.update(0.05, 1); assert.equal(sun.intensity, 2.5); assert.equal(scene.children.length, before);
  for (const h of new Set(heard)) assert.ok(Object.hasOwn(SOUNDS.FX,h), `no sound called ${h}`);
});

const stance = { speed:0, fwd:0, yawRate:0, steer:0, throttle:0, brake:0, slope:0, pitch:0, stride:0, airTime:0, grounded:true, boosting:false, drift:{ mode:'none',dir:0 }, draft:{ active:false } };
const heroes = {
  fireworks:[.61,[0,18,3],[10,14,2],[-10,14,3]], carpet:[.62,[0,.2,-7.8],[2,3.5,-6]],
  dragon:[.65,[1.9,7.5,-5]], popup:[.44,[0,9,0]], giant:[.69,[3.3,16,6]],
  lanterns:[.71,[4,11,-2]], balloons:[.52,[1.5,11.2,-6]], fountains:[.59,[5,6.5,-3]],
  rainbow:[.63,[-12,0,4.6],[12,0,4.6],[0,11.5,4.6]], crown:[.02,[0,17.3,0]],
  fanfare:[.52,[3.5,6,-4]], parade:[.64,[4.4,1,-7]], curtain:[.53,[-3,6.5,-5]],
  clock:[.59,[.95,4.4,-5],[0,6.8,-2]], snowglobe:[.42,[0,9.5,0]], aurora:[.65,[-7,10,-1],[7,10,-1]],
  fireflies:[.84,[1,6,-3]], stainedglass:[.56,[0,6,-2.5]], drawbridge:[.49,[1,.25,-5.5]],
  teacups:[.45,[-4,1,-6],[4,1,-6]], cannon:[.61,[-2,5,-5]], umbrella:[.56,[0,10,-1]],
  belltower:[.43,[0,8.4,-2]], organ:[.79,[-3.6,7,-3],[3.6,7,-3]], disco:[.51,[0,6.6,-4.4]],
  bubbles:[.77,[0,6.65,-6.6],[2.34,4.31,-6.6]], doves:[.82,[0,10.6,-2]], photo:[.68,[3.4,4.2,-5]],
  jackbox:[.56,[2.72,9,-2.3]], sunrise:[.64,[0,14,4]], explode:[.5,[3.5,3,-7],[0,5.5,-7]]
};
function camera(cam,n,k,d,aspect) {
  const e = showShot(n,k,d);
  cam.aspect = aspect; cam.fov = e.lensFor(e.fov,aspect);
  cam.position.set(...e.p); cam.lookAt(...e.l); cam.rotateZ(e.roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return cam;
}
test('posed world bounds clear the bars on either side of every cut and the climax stays in frame',()=>{
  const bird = new FlamingoModel({}, { tame:'trunk' }), cam = new THREE.PerspectiveCamera(50,1,.04,1500);
  const q = new THREE.Vector3(), bounds = new THREE.Box3(), box = new THREE.Box3(), errors = new Map();
  for (const [n,{id,shots}] of SHOWS.entries()) {
    const [beat,...keys] = heroes[id], s = park(2,id);
    Object.assign(s,{phase:'play',stage:'cut',span:7,cut:{kind:'castle',who:0,n,pal:-1}});
    const times = new Set([beat,...shots.flatMap(([k])=>[k-.00001,k]),...Array.from({length:421},(_,i)=>i/420)]);
    for (const k of [...times].sort((a,b)=>a-b)) {
      s.left=7*(1-k);
      const a=actor(n,k);
      bird.pose({...stance,x:a.x,y:a.y,z:STAGE[1],psi:a.psi},1/60,7*k,undefined,cutPose(s,0,7*k));
      bird.root.scale.setScalar(a.scale); bird.root.updateMatrixWorld(true);
      bounds.makeEmpty();
      bird.root.traverseVisible(o=>{
        if(!o.isMesh) return;
        const geo=o.geometry;
        if(!geo.boundingBox || geo.attributes.position.usage===THREE.DynamicDrawUsage) geo.computeBoundingBox();
        bounds.union(box.copy(geo.boundingBox).applyMatrix4(o.matrixWorld));
      });
      for(const d of [-1,1]) for(const aspect of [16/9,1.6,1,.75,9/16]) {
        camera(cam,n,k,d,aspect);
        assert.ok(cam.position.y>.8,id);
        function check(prop) {
          q.project(cam);
          if(!(Math.abs(q.x)<.98 && q.y>-.78 && q.y<(prop ? .82 : .88) && Math.abs(q.z)<1))
            errors.set(id+(prop?' prop':''),[k,d,aspect,...q.toArray()].map(v=>v.toFixed(3)).join(' '));
        }
        for(const x of [bounds.min.x,bounds.max.x]) for(const y of [bounds.min.y,bounds.max.y]) for(const z of [bounds.min.z,bounds.max.z]) { q.set(x,y,z); check(false); }
        if (id==='crown') { q.set(0,8.2+9*(1-Math.min(1,Math.max(0,(k-.02)/.42))**2),0); check(true); }
        if (id==='sunrise' && k>=.63) { q.set(0,14,4); check(true); }
        if(k===beat) for(const p of keys) { q.set(...p); check(true); }
      }
    }
  }
  assert.equal(errors.size,0,JSON.stringify([...errors]));
});
test('unique moving sets and shots, registered sounds and interrupted restoration',()=>{
  const scene=new THREE.Scene(), castle=new THREE.Group(), root=new THREE.Group(), sun=new THREE.DirectionalLight(), s=park(4,'skip');
  scene.add(castle,sun,root); castle.scale.set(.92,.91,.93); castle.rotation.y=.17; root.scale.setScalar(.94);
  const other=new THREE.Group(), disc=new THREE.Group(); disc.visible=false;
  const W=new CastleShows(s,scene,{models:[{root},{root:other}],discs:[disc]},castle), paths=new Set(), sets=new Set();
  for(const [n,{id}] of SHOWS.entries()){
    assert.ok(Object.hasOwn(MAKE,id));
    for(const [,key] of MAKE[id].cues) assert.ok(Object.hasOwn(SOUNDS.FX,key),key);
    Object.assign(s,{phase:'play',stage:'cut',span:7,cut:{kind:'castle',n,who:0}});
    const motion=[], path=[];
    for(const k of [.11,.29,.48,.61]){
      s.left=7*(1-k); W.update(.05,k*7); path.push(showShot(n,k).p);
      const g=W.made.get(id).g; g.updateMatrixWorld(true); const frame=[];
      g.traverse(o=>{ if (!o.isMesh) return;
        const buffers=Object.keys(o.geometry.attributes).length+(o.instanceMatrix?4:0)+(o.instanceColor?1:0);
        assert.ok(buffers<=8 && !o.material.isShaderMaterial,id);
        frame.push(...o.matrixWorld.elements,...(o.instanceMatrix?.array??[])); });
      motion.push(JSON.stringify(frame));
    }
    assert.ok(new Set(motion).size>1,id); sets.add(motion.join()); paths.add(JSON.stringify(path));
    assert.equal(root.visible,id!=='explode'); assert.equal(other.visible,false); W.stop();
    assert.ok(other.visible && !disc.visible);
    assert.deepEqual(root.scale.toArray(),[.94,.94,.94]); assert.ok(root.visible);
    assert.deepEqual(castle.scale.toArray(),[.92,.91,.93]); assert.equal(castle.rotation.y,.17);
    assert.equal(scene.children.length,3); assert.equal(sun.intensity,1);
  }
  assert.equal(paths.size,31); assert.equal(sets.size,31);
});

test('solid scenery leaves a clear line of sight to the performer',async()=>{
  const { kingdomSet } = await import('../src/party/kingdomSet.js');
  const scene=new THREE.Scene(), s=park(4,'sight'), view=s.birds.map(b=>({...b})), set=kingdomSet(s,scene);
  const ray=new THREE.Raycaster(), eye=new THREE.Vector3(), dir=new THREE.Vector3(), hits=new Map();
  for(const [n,{id}] of SHOWS.entries()) {
    Object.assign(s,{phase:'play',stage:'cut',span:7,cut:{kind:'castle',n,who:0},no:n});
    for(let i=0;i<=70;i++){
      const k=i/70; s.left=7*(1-k); set.film(.1,view); set.update(.1,k*7,view);
      scene.updateMatrixWorld(true);
      if(!actor(n,k).visible) continue;
      const solids=[];
      scene.traverseVisible(m=>{
        if(!m.isMesh||m.material.transparent) return;
        if(m.isInstancedMesh) m.computeBoundingSphere();
        solids.push(m);
      });
      for(const d of [-1,1]){
        eye.set(...showShot(n,k,d).p);
        for(const y of [.45,1.85,3.28]) {
          dir.set(view[0].x,view[0].y+y,view[0].z).sub(eye);
          ray.far=dir.length()-.23; ray.set(eye,dir.normalize());
          const hit=ray.intersectObjects(solids,false)[0];
          if(hit) hits.set(id,[k,d,y,hit.object.geometry.type,...hit.point.toArray()]);
        }
      }
    }
  }
  assert.equal(hits.size,0,JSON.stringify([...hits]));
});

test('the puff and reassembly use the view only, including a skip during the blink',async()=>{
  const { kingdomSet }=await import('../src/party/kingdomSet.js');
  for(const count of [1,2,4]){
    const scene=new THREE.Scene(), s=park(count,'blast',count), models=s.birds.map(()=>new FlamingoModel({},{simple:true}));
    const set=kingdomSet(s,scene,{sim:s,models}), who=count-1, root=models[who].root;
    Object.assign(s,{phase:'play',stage:'cut',span:7,cut:{kind:'castle',n:SHOWS.findIndex(o=>o.id==='explode'),who},no:55});
    const before=JSON.stringify(s.birds), view=s.birds.map(b=>({...b}));
    for(const k of [.34,.44,.61,.78,.92,1,.61]){
      s.left=7*(1-k); set.film(.016,view); set.update(.016,k*7,view);
      assert.equal(root.visible,k<.43||k>=.76);
      if(k>.9) assert.deepEqual(root.scale.toArray(),[1,1,1]);
    }
    s.stage='roll'; set.update(.016,8,view);
    for(const m of models) assert.ok(m.root.visible);
    assert.deepEqual(root.scale.toArray(),[1,1,1]);
    assert.equal(JSON.stringify(s.birds),before); set.dispose();
  }
});

test('castle shows warm cues on start, cancel late-decoded cues, and fade out playing cues when stopped', async () => {
  const { Foley } = await import('../src/audio/foley.js');
  const foley = new Foley();
  foley.have = new Set(['cueKingdom', 'horn']);
  let started = 0, stoppedAt = null, resolveFetch;
  const fakeBuf = { sampleRate: 24000, numberOfChannels: 1, getChannelData: () => new Float32Array(2400).fill(0.2) };
  const fakeCtx = {
    currentTime: 10,
    createBufferSource() { return { playbackRate: { value: 1 }, connect(n) { return n; }, start() { started++; }, stop(t) { stoppedAt = t; } }; },
    createGain() { return { gain: { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, setTargetAtTime() {} }, connect(n) { return n; }, disconnect() {} }; },
  };
  foley.plug(fakeCtx, () => ({}));
  // 1) In-flight async cue cancelled before decode completes must never start.
  const pending = { buf: null, wait: new Promise((ok) => { resolveFetch = ok; }) };
  foley.clips.set('cueKingdom', pending);
  assert.equal(foley.play('cueKingdom', { tag: 'castleShow' }), true);
  foley.stopTag('castleShow', 0.3);
  pending.buf = fakeBuf; pending.from = 0; pending.level = 1;
  resolveFetch(pending);
  await new Promise((ok) => setTimeout(ok, 0));
  assert.equal(started, 0, 'cancelled in-flight cue does not play after event ends');

  // 2) Already-playing tagged cue is stopped/faded when stopTag is called.
  foley.clips.set('horn', { buf: fakeBuf, from: 0, level: 1 });
  assert.equal(foley.play('horn', { tag: 'castleShow' }), true);
  assert.equal(started, 1);
  foley.stopTag('castleShow', 0.3);
  assert.ok(stoppedAt !== null && stoppedAt > 10, 'playing castle cue fades out on stopTag');

  // 3) CastleShows warms cues on start, tags fx calls, and stops the tag on exit.
  const warmed = [], fxCalls = [], stoppedTags = [];
  const scene = new THREE.Scene(), castle = new THREE.Group(); scene.add(castle);
  const s = park(2, 'audio'), ses = { audio: { fx: (n, o) => fxCalls.push([n, o]), foley: { warm: (list) => warmed.push(...list), stopTag: (t) => stoppedTags.push(t) } } };
  const W = new CastleShows(s, scene, ses, castle);
  Object.assign(s, { phase: 'play', stage: 'cut', span: 7, left: 6.5, cut: { kind: 'castle', n: SHOWS.findIndex((o) => o.id === 'fanfare'), who: 0 }, no: 99 });
  W.update(0.05, 0.5);
  assert.ok(warmed.includes('cueKingdom') && warmed.includes('horn'), 'warms show cues on frame 0');
  assert.ok(fxCalls.some(([n, o]) => n === 'horn' && o?.tag === 'castleShow'), 'tags castle show audio cues');
  W.stop();
  assert.deepEqual(stoppedTags, ['castleShow']);
});

test('the park is built and put away where there is no page, so the shows can be tested without a browser', async () => {
  const { kingdomSet } = await import('../src/party/kingdomSet.js');
  assert.equal(typeof globalThis.window, 'undefined');
  for (const count of [1, 4]) { const scene = new THREE.Scene(), before = scene.children.length, set = kingdomSet(park(count, `headless${count}`), scene); assert.ok(scene.children.length > before); assert.doesNotThrow(() => set.dispose()); }
});
