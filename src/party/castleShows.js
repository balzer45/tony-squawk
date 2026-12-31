// What there is to see in the castle films. Everything is made when it is first needed, only shows while its film is on, and leaves the park exactly as it was.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { paint, many, put, HIDE, C } from './setkit.js';
import { disposeScene } from '../render/World.js';
import { merged } from '../render/gear.js';
import { FlamingoModel } from '../render/FlamingoModel.js';
import { cutting } from './cut.js';
import { SHOWS, STAGE, lift, actor } from './castleShots.js';

const PI = Math.PI, { sin, cos } = Math, ease = (a, b, k) => { const t = clamp((k - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Comes in a little too far and settles. */
const spring = (a, b, k) => { const t = clamp((k - a) / (b - a), 0, 1); return t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-5.5 * t) * cos(t * 11); };
const cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), ball = (r, n = 20) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), cone = (r, h, n = 16) => new THREE.ConeGeometry(r, h, n);
const PARTY = ['#ff4f8b', '#ffd54f', '#4fc3ff', '#7ee081', '#b48cff', '#ff9a3d'], NUM = PARTY.map((c) => parseInt(c.slice(1), 16)), gold = () => paint('#ffcf4d', { roughness: 0.25, metalness: 0.6, emissive: '#6b4300', emissiveIntensity: 0.4 }), solid = (L) => new THREE.Mesh(merged(L), paint('#ffffff', { vertexColors: true }));
const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !mat.transparent; g.add(m); return m; };

// Local scenery only. All moving parts use normalized film time, even on a replay.
const row = (n,f) => Array.from({ length:n }, (_,i) => f(i)), sides = [-1,1];
const honey = '#ffda63', rose = '#ff72a9', ink = '#301c54', white = '#fff8e8';
function group(g,x=0,y=0,z=0) { const h = new THREE.Group(); g.add(h); h.position.set(x,y,z); return h; }
const lit = (color,opacity=1) => new THREE.MeshBasicMaterial({color, transparent:opacity<1, opacity, depthWrite:opacity===1, side:THREE.DoubleSide});
const ring = (r,w=.05) => new THREE.TorusGeometry(r,w,8,40);
function flock(g,n,geo,mat) {
  const m = many(g,geo,mat,n,false); m.frustumCulled = false;
  return f => { for(let i=0;i<n;i++) f(m,i,i/n,i*2.39996); m.instanceMatrix.needsUpdate = true; };
}
function chick(g,x,y,z,c=rose) {
  const h = group(g,x,y,z);
  add(h,ball(.41),paint(c)); add(h,ball(.24).scale(1,.68,1.65),paint('#ff9f32'),0,-.09,-.37);
  add(h,ball(.14),paint(ink),0,-.19,-.66);
  for(const s of sides) { add(h,ball(.105),paint(white),s*.2,.09,-.32); add(h,ball(.06),paint(ink),s*.2,.09,-.407); }
  return h;
}
function splash(g,c,x,y,z) {
  const dust = flock(g,36,ball(.1,7),lit(c,.68));
  return u => dust((m,i,f,a) => put(m,i,x+cos(a)*u*2,y+sin(PI*u)*(.3+f),z+sin(a)*u*1.45,4*u*(1-u)*(1+f)));
}
function canopy(g,x,y,z,c) {
  const h = group(g,x,y,z);
  add(h,cyl(.035,.035,1.55),gold(),0,-.74);
  add(h,cone(1,.52,10),paint(c),0,.24);
  row(10,i=>add(h,ball(.3,8).scale(1,.45,1),paint(i%2?white:c),.82*sin(i*PI/5),0,.82*cos(i*PI/5)));
  return h;
}

/** Each: (group, what it may use) => what to do in every frame, k from 0 to 1. sky: how dark it gets. cues: [when, sound]. */
export const MAKE = {
  fanfare: { sky: 0, cues: [[.06, 'horn'], [.26, 'drum'], [.78, 'applause'], [.92, 'cueKingdom']], make(g, W) {
    const L = sides.map(s=>{
      const h=group(g,s*2.4,4,-1.4), horn=group(h,0,.47,-.55);
      chick(h,0,.55,0); add(h,cyl(.28,.43,.82),gold());
      add(h,cyl(.29,.36,.36),paint(ink),0,1.03); add(h,ball(.13),lit(rose),0,1.26);
      add(h,ring(.22,.048).rotateY(PI/2),gold(),s*.42,0);
      add(h,cyl(.07,.09,.6).rotateZ(PI/2),gold(),s*.45,0);
      add(horn,cyl(.38,.07,1.55).rotateX(-PI/2),gold(),0,0,-.77);
      add(horn,ring(.39),gold(),0,0,-1.55);
      add(g,cyl(.045,.045,6),gold(),s*3.5,3,-4);
      const flag=add(g,box(.95,3,.07).translate(0,-1.5,0),paint('#ae174c'),s*3.5,6,-4);
      add(flag,cone(.65,1,4).rotateX(PI),gold(),0,-3);
      return [h,horn,flag];
    });
    return k=>L.forEach(([h,b,f],i)=>{ f.scale.y=Math.max(.01,spring(.04,.4,k)); h.rotation.x=-.36*ease(.07,.27,k); b.rotation.x=-.64+1.32*ease(.1,.34,k)+.07*sin(42*k+i); });
  } },
  parade: { sky: 0, cues: [[.03, 'mToys'], [.21, 'drum'], [.63, 'confetti'], [.85, 'bigCheer']], make(g, W) {
    const train=row(6,i=>{
      const h=group(g); add(h,box(.74,.38,.86),paint(PARTY[i]));
      for(const s of sides) add(h,cyl(.17,.17,.09).rotateZ(PI/2),gold(),s*.37,-.12);
      add(h, i%2?cone(.32,.78,6):ball(.32),lit(i%2?honey:white),0,.46);
      return add(h,ring(.13,.035),gold(),0,.93);
    });
    return k=>{ train.forEach((key,i)=>{ const u=clamp((k*1.45-i*.095),0,1), h=key.parent;
      key.rotation.y=37*k; h.visible=u>0&&u<1; h.position.set(1.37*sin(2*PI*u)+4.5*u,.39+.05*sin(51*k+i),-2.7-5.65*u);
      h.rotation.y=-Math.atan2(8.61*cos(2*PI*u)+4.5,5.65); });
      if(W.once('ticker',k>.63)) W.burst(2,5,-5,90,NUM,5,1.6,5); };
  } },
  curtain: { sky: 0.62, cues: [[.04, 'curtain'], [.28, 'spotlight'], [.48, 'swellUp'], [.84, 'applause']], make(g, W) {
    add(g,box(11,.32,.35),gold(),0,6.18,-5);
    row(13,i=>add(g,ball(.55,10).scale(1,.64,.48),paint('#94123c'),(i-6)*.83,5.97,-5.21));
    const L=sides.map(s=>{
      const h=group(g,s*4,3,-5);
      row(9,i=>add(h,cyl(.31,.34,6),paint(i%2?'#a0123d':'#d72b48'),s*(i-4)*.51,0,.09*cos(i*PI)));
      add(h,box(4.8,.17,.72),gold(),0,-2.8);
      const beam=add(g,cone(1.2,1,24).translate(0,-.5,0),lit('#fff8ac',.13),s*3,6.5,-5);
      add(g,ball(.26),gold(),s*3,6.5,-5);
      return [s,h,beam];
    });
    const down=new THREE.Vector3(0,-1,0), dir=new THREE.Vector3();
    return k=>{ for(const [s,h,b] of L){ const u=ease(.09,.48,k), v=1-ease(.44,.72,k);
      h.scale.x=.95-.63*u; h.position.x=s*(3.7+u); h.rotation.z=.12*s*sin(PI*u);
      dir.set(s*(3*sin(18*k)*v-3),-6.4,-1.6+sin(36*k)*v); b.scale.y=dir.length(); b.quaternion.setFromUnitVectors(down,dir.normalize()); } };
  } },
  clock: { sky: 0, cues: [[.04, 'clockTick'], [.24, 'fowlClock'], [.46, 'fowlBell'], [.51, 'boing'], [.58, 'gasp']], make(g, W) {
    const face=group(g,0,5.45,-2.2);
    add(face,cyl(1.26,1.26,.18,40).rotateX(PI/2),paint(ink)); add(face,ring(1.24,.09),gold());
    row(12,i=>add(face,ball(.07),lit(honey),sin(i*PI/6),cos(i*PI/6),-.13));
    const hands=row(2,i=>add(face,box(.08,.65+i*.27,.08).translate(0,.325+i*.135,0),lit(white),0,0,-.19-.09*i));
    const springWire=row(9,i=>add(g,ring(.18,.035),gold(),0,3.4,-2));
    const doors=sides.map(s=>add(g,box(.7,1.34,.14).translate(-s*.35,0,0),gold(),s*.7,3.33,-2.65));
    const bird=chick(g,0,3.4,-2); add(bird,cyl(.025,.025,1),gold(),.48,.4); add(bird,box(.52,.35,.04),paint(rose),.73,.74);
    return k=>{ hands.forEach((m,i)=>m.rotation.z=(1-ease(0,.46,k))*PI*(3+8*i)); doors.forEach((m,i)=>m.rotation.y=sides[i]*1.82*ease(.44,.51,k));
      bird.position.z=-2-2.25*spring(.5,.86,k); bird.rotation.z=.14*sin(48*k); springWire.forEach((m,i)=>m.position.z=lerp(-2,bird.position.z,i/9)); };
  } },
  snowglobe: { sky: 0.24, cues: [[.02, 'mMagic'], [.18, 'xSleigh'], [.34, 'mWind'], [.79, 'xLights']], make(g, W) {
    const dome=add(g,new THREE.SphereGeometry(9.5,40,20,0,2*PI,0,PI/2),lit('#b1efff',.09));
    add(g,ring(9.5,.09).rotateX(PI/2),gold(),0,.08);
    const flakes=flock(g,220,ball(.063,6),lit(white,.78));
    return k=>{ dome.scale.y=.01+.99*ease(0,.18,k); flakes((m,i,f,a)=>{ const y=8*f*(1-ease(.44,.99,k)), r=Math.sqrt(82-y*y)*(.56+.42*sin(i*14)**2), b=a+k*9;
      put(m,i,r*sin(b),y+.15,r*cos(b),ease(0,.17,k)); }); };
  } },
  aurora: { sky: 0.86, cues: [[.02, 'mSpace'], [.18, 'swellUp'], [.52, 'colorBack'], [.82, 'cueShow']], make(g, W) {
    const curtains=['#44ffd0','#ad85ff','#72eaff'].map(c=>flock(g,70,box(.26,1,.06),lit(c,.45)));
    return k=>curtains.forEach((run,j)=>run((m,i,f)=>{ const x=14*f-7,a=f*9+8*k+j;
      put(m,i,x,8+j*.65+sin(a),-1.3+cos(a)+j*.29,1,(1.8+cos(2*a))*ease(f*.4,.48+f*.38,k)*sin(PI*f),1,0,0,.13*sin(a)); }));
  } },
  fireflies: { sky: 0.73, cues: [[.01, 'eggHum'], [.18, 'mMagic'], [.53, 'found'], [.75, 'reveal']], make(g, W) {
    const scout=add(g,ball(.11),lit(honey));
    const dots=flock(g,172,ball(.083,8),lit('#ffe165',.87));
    return k=>{ scout.position.set(.22+1.15*ease(.45,.62,k),3.78+1.45*ease(.45,.72,k),-5.65); scout.visible=k<.73;
      dots((m,i,f,a)=>{ const u=ease(.03,.46,k), v=ease(.5,.81,k), t=a+11*k;
      // The flock traces the body, curved neck, head, hooked bill and two matchstick legs.
      let x, y;
      if (i<65) { x=.83*cos(a); y=.46*sin(a); }
      else if (i<99) { x=.68+.22*sin(i*.19); y=(i-65)*.044; }
      else if (i<118) { x=.88+.32*cos(a); y=1.55+.27*sin(a); }
      else if (i<136) { x=1.16+.28*sin((i-118)*.11); y=1.54-(i-118)*.024; }
      else { x=i<154 ? -.17 : .17; y=-.44-((i-136)%18)*.056; }
      put(m,i,lerp((6-4*u)*cos(t),x-2,v),lerp(.3+u*(1.4+f*2),4.2+y,v),lerp(-4+2*sin(t)-2*u,-3.3,v),.8+.23*sin(a+21*k)); }); };
  } },
  stainedglass: { sky: 0.46, cues: [[.04, 'fowlMirror'], [.24, 'mMagic'], [.55, 'colorBack'], [.84, 'unlock']], make(g, W) {
    const window=group(g,0,4.6,-2.45); add(window,ring(1.48,.11),gold());
    const steps=[-1.2,0,1.2].map((x,i)=>add(g,cyl(.57,.57,.04,6),lit([ '#3983ff',honey,'#ff3261' ][i],.76),x,.07,-6.6));
    const beam=add(g,cone(.95,5.8,24).rotateX(-.76),lit(honey,.13),0,2.3,-4.45);
    const tiles=row(12,i=>{ const c=['#ff3261','#3983ff',honey][i%3], a=i*PI/6;
      add(window,ball(.36).scale(.53,1.95,.33),lit(c),sin(a)*.78,cos(a)*.78).rotation.z=-a;
      return add(g,box(1,.02,1.65),lit(c,.65)); });
    return k=>{ steps.forEach((tile,i)=>tile.rotation.y=k*4+i); beam.material.opacity=.19*ease(.59,.79,k); window.rotation.z=6*ease(0,.83,k); tiles.forEach((m,i)=>{ const a=window.rotation.z+i*PI/6; m.position.set(2.6*sin(a),.14,-6+2.6*cos(a)); m.rotation.y=a; m.material.opacity=.53+.3*sin(a+12*k); }); };
  } },
  drawbridge: { sky: 0, cues: [[.03, 'mRumble'], [.23, 'door'], [.48, 'boing'], [.68, 'bonk'], [.81, 'laugh']], make(g, W) {
    add(g,box(9,.04,2.35),lit('#549ad4',.67),0,.06,-4.04);
    const bridge=group(g,0,.16,-2.68), dust=splash(g,'#ffdeaa',0,.15,-5.35);
    row(10,i=>add(bridge,box(2,.13,.27),paint(i%2?'#985134':'#b76e47'),0,0,-.15-i*.28));
    sides.forEach(s=>add(bridge,box(.1,.19,2.8),gold(),s*.89,0,-1.4));
    return k=>{ bridge.rotation.x=1.54-.31*ease(.08,.13,k)-.39*ease(.22,.28,k)-.84*ease(.39,.48,k); dust(ease(.48,.72,k)); };
  } },
  teacups: { sky: 0, cues: [[.02, 'wheel'], [.18, 'cups'], [.27, 'mToys'], [.64, 'whoosh'], [.81, 'laugh']], make(g, W) {
    const ride=group(g,0,0,-6.6);
    const cups=row(5,i=>{ const a=2*PI*i/5,h=group(ride,3.55*sin(a),0,3.55*cos(a));
      add(h,cyl(.9,.56,.88),paint(PARTY[i]),0,.48); add(h,ring(.9,.085).rotateX(PI/2),gold(),0,.91); add(h,ring(.37,.09),paint(white),.84,.54);
      row(8,j=>add(h,ball(.105,8),lit(white),.77*sin(j*PI/4),.51,.77*cos(j*PI/4)));
      return h; });
    return k=>{ ride.rotation.y=10*ease(.08,.74,k); cups.forEach((h,i)=>{ h.rotation.y=i+ride.rotation.y*2; h.scale.y=.01+ease(.02,.19,k)*ease(-.9,-.48,cos(ride.rotation.y+i*2*PI/5)); h.visible=h.scale.y>.02; }); };
  } },
  cannon: { sky: 0, cues: [[.06, 'mCannon'], [.26, 'poof'], [.44, 'confetti'], [.58, 'honk'], [.85, 'bigCheer']], make(g, W) {
    const cart=group(g,3,.7,-5), tube=add(cart,cyl(.52,.32,2).rotateZ(1.98),gold());
    for(const s of sides) add(cart,ring(.51,.14),paint(ink),.22,-.08,s*.51);
    add(tube,ring(.5,.085).rotateX(PI/2).rotateZ(1.98),gold(),-.92,.4);
    const smoke=add(g,ring(.45,.11).rotateY(PI/2),lit(white,.45),1.8,1.23,-5);
    const ribbon=row(18,i=>add(g,box(.075,.15,.038),lit(PARTY[i%3],.83)));
    const ducks=row(6,()=>{ const h=chick(g,0,0,-4.8,honey); add(h,ball(.53).scale(1.4,.72,1),paint(honey),.16,-.46); return h; });
    return k=>{ cart.position.x=5-2.2*ease(0,.21,k); tube.position.x=.4*sin(PI*ease(.44,.57,k));
      const u=ease(.24,.43,k); smoke.visible=u>0&&u<1; smoke.scale.setScalar(.4+u); smoke.position.y=1.25+u;
      ducks.forEach((h,i)=>{ const v=clamp((k-.44-i*.025)/.39,0,1); h.visible=v>0&&v<1; h.position.set(1.9-7*v,1.15+3.65*sin(PI*v),-4.5+i*.23); h.rotation.z=6*v; h.scale.setScalar(.57); });
      const toss=ease(.72,.9,k);
      ribbon.forEach((m,i)=>{
        const t=i/18, v=ease(.44,.62,k);
        m.visible=k>.44&&k<.9;
        m.position.set(1.9*(1-v)-.21*v-2.7*toss+.12*sin(8*t+32*k),1.32+v*(2.05-t*1.85)+1.65*sin(PI*v)+sin(PI*toss),-5-2.65*v);
        m.rotation.z=.42*cos(8*t+32*k)+toss*4;
      });
      if(W.once('blast',k>.44)) W.burst(1.8,1.25,-5,85,NUM,7,1.3,4); };
  } },
  umbrella: { sky: 0, cues: [[.1, 'drip'], [.24, 'pop'], [.68, 'splash'], [.76, 'plop'], [.9, 'mBird']], make(g, W) {
    const cloud=group(g,0,9,-1.5); row(7,i=>add(cloud,ball(1.14),paint(white),i-3,.34*sin(i*4)));
    const rain=flock(g,104,cyl(.017,.017,.43,5),lit('#9edfff',.54)), L=row(7,i=>canopy(g,(i-3)*1.7,2.8,-3.8+.5*cos(i),PARTY[i%6]));
    const leaf=canopy(g,-.86,4.1,-6.6,'#91dc50'), water=splash(g,'#92dcff',.43,.14,-6.6);
    add(g,cyl(1.2,1.2,.03,36),lit('#68cdff',.48),0,.14,-6.6);
    return k=>{ cloud.position.x=11*(1-ease(0,.15,k)); rain((m,i,f,a)=>put(m,i,5*sin(a),8*((f+4-3*k)%1),-4+2*cos(a),ease(.1,.2,k)*(1-ease(.7,.85,k))));
      L.forEach((h,i)=>h.scale.setScalar(Math.max(.01,.85*spring(.2+i*.04,.46+i*.04,k)))); leaf.scale.setScalar(Math.max(.01,.78*spring(.44,.68,k))); water(ease(.68,.88,k)); };
  } },
  belltower: { sky: 0, cues: [[.15, 'fowlBell'], [.32, 'lapBell'], [.55, 'gong'], [.82, 'cueWinner']], make(g, W) {
    const bells=[-1,0,1].map(s=>{
      const h=group(g,2.45*s,s?5.9:8.3,-2); add(h,cyl(.32,.8,1.24),gold(),0,-.62); add(h,ball(.22),gold(),0,-1.27); add(h,ring(.8,.085).rotateX(PI/2),gold(),0,-1.22);
      return [h,add(g,ring(1),lit(honey,.5),h.position.x,h.position.y-1,-2.9)]; });
    return k=>bells.forEach(([h,r],i)=>{ const a=10*PI*k+i*PI,u=(k*5+.5*i)%1; h.rotation.z=.62*sin(a); r.scale.setScalar(.5+1.8*u); r.material.opacity=.66*(1-u); });
  } },
  organ: { sky: 0.45, cues: [[.04, 'fowlKeys'], [.28, 'swellUp'], [.53, 'mMetal'], [.81, 'applause']], make(g, W) {
    const pipes=row(13,i=>{ const h=group(g,(i-6)*.58,0,-2.98);
      add(h,cyl(.24,.24,6).translate(0,-3,0),gold()); add(h,ring(.25,.05).rotateX(PI/2),gold()); add(h,box(.27,.44,.06),paint(ink),0,-.66,-.22);
      return [h,add(h,ball(.26),lit(honey)),add(h,ball(.31),lit(white,.36))]; });
    return k=>pipes.forEach(([h,l,p],i)=>{ const t=k-.033*i,u=ease(.19,.49,t); h.position.y=(4.6+2*cos(i*.52)**2)*ease(0,.23,t); l.visible=t>.19; p.position.y=1.6*u; p.scale.setScalar(5*u*(1-u)); });
  } },
  disco: { sky: 0.7, cues: [[.02, 'mCasino'], [.22, 'xLights'], [.51, 'double'], [.84, 'bigCheer']], make(g, W) {
    const arch=add(g,new THREE.TorusGeometry(4.3,.19,8,48,PI),gold(),0,4.45,-4.4);
    for(const s of sides) add(arch,cyl(.17,.25,4.5),gold(),4.3*s,-2.25);
    const h=group(g,0,6,-4.4), chain=add(g,cyl(.045,.045,1),gold(),0,7,-4.4);
    add(h,new THREE.IcosahedronGeometry(.93,2),paint('#cceaff',{flatShading:true,metalness:.72,roughness:.18}));
    row(48,i=>{ const a=i*2.4,y=(i/48-.5)*1.8,r=Math.sqrt(.91-y*y); add(h,box(.17,.17,.1),lit(PARTY[i%6]),r*sin(a),y,r*cos(a)).rotation.y=a; });
    const floor=row(48,i=>add(g,box(.91,.02,.91),lit(PARTY[(i+Math.floor(i/8))%6],.55),i%8-3.5,.14,-4-Math.floor(i/8)));
    const dots=flock(g,60,ball(.085,7),lit(white));
    return k=>{ h.position.y=8-2.45*spring(0,.42,k); chain.scale.y=9-h.position.y; chain.position.y=9-chain.scale.y/2; h.rotation.y=14*k;
      floor.forEach((m,i)=>m.material.opacity=.45+.22*cos(i*2.8+18*k)); dots((m,i,f,a)=>put(m,i,5*sin(a+8*k),.19,-6+3*f*cos(a+8*k))); };
  } },
  bubbles: { sky: 0, cues: [[.01, 'mWater'], [.28, 'pop'], [.45, 'plop'], [.57, 'soar'], [.87, 'golfClap']], make(g, W) {
    function soap(r,i) { const h=group(g); add(h,ball(r),lit('#bbefff',.095)); add(h,ring(r,r*.021),lit(PARTY[i%6],.42)); add(h,ball(r*.11),lit(white,.7),-.53*r,.62*r,-.56*r); return h; }
    const drift=row(16,i=>soap(.23+i%4*.11,i)), big=soap(2.34,4), lens=soap(1.17,2), pair=[soap(.34,2),soap(.4,1)];
    return k=>{ drift.forEach((h,i)=>{const u=(k+i/16)%1; h.position.set(4*sin(i*8)+2*u,8*u,-4+cos(i));});
      lens.position.set(-4+7*ease(0,.25,k),3+k,-10.8); lens.visible=k<.26;
      pair.forEach((h,i)=>{ h.position.set(.16,3.65+i*.28,-7.36); h.visible=k<.28+i*.17 && k>i*.28; });
      big.position.set(0,2.31+2*ease(.55,.76,k),-6.6); big.scale.setScalar(.01+ease(.49,.57,k)); big.visible=k>.49&&k<.8;
      if(W.once('soap',k>.8)) W.burst(0,4,-6.6,36,[0xddffff],4,.6,2); };
  } },
  doves: { sky: 0, cues: [[.02, 'mBird'], [.17, 'whoosh'], [.56, 'honk'], [.66, 'dash'], [.85, 'laugh']], make(g, W) {
    const birds=row(10,i=>{const h=chick(g,0,0,0,white); add(h,ball(.55).scale(1,.92,1.43),paint(white),0,-.48,.37);
      h.scale.setScalar(i===9?.86:.46); return sides.map(s=>add(h,ball(.38).scale(1.9,.24,1).translate(s*.58,0,0),paint(white),s*.37,-.4,.4)); });
    add(g,cyl(.035,.035,1.68),gold(),0,9,0); add(g,box(1,.52,.08),paint(rose),.49,9.52);
    return k=>birds.forEach((w,i)=>{
      const h=w[0].parent, last=i===9, u=last ? ease(.42,.7,k) : ease(i*.018,.74+i*.02,k), a=u*7+i;
      h.visible=u>0;
      if (last) {
        const loop=2*PI*ease(.7,.97,k);
        h.position.set(2*sin(7*u)+1.58*sin(loop),2+6.4*u+1.14*(1-cos(loop)),-3+1.6*cos(7*u)-.85*sin(loop));
        h.rotation.z=.43*cos(a)-loop;
      } else { h.position.set((.5+4*u)*sin(a),2+8*u,-3+2*u*cos(a)); h.rotation.z=.17*sin(a); }
      w.forEach((m,j)=>m.rotation.z=sides[j]*.72*sin(57*k+i));
    });
  } },
  photo: { sky: 0, cues: [[.03, 'card'], [.22, 'clockTick'], [.67, 'poof'], [.73, 'cueBoard'], [.85, 'applause']], make(g, W) {
    const h=group(g,2.65,2.3,-4.6);
    const corners=sides.flatMap(x=>sides.map(y=>{
      const h=group(g,x*4,3.15+y*2.85,-5.3);
      add(h,box(.7,.06,.06),lit(white),-x*.35);
      add(h,box(.06,.7,.06),lit(white),0,-y*.35);
      return h;
    }));
    sides.forEach(s=>add(h,cyl(.057,.094,2.5),gold(),.45*s,-1.13).rotation.z=s*.37); add(h,cyl(.06,.08,2.4),gold(),0,-1.1,.35);
    add(h,box(1.65,1.18,.66),paint('#864332')); const bellows=group(h);
    row(6,i=>add(bellows,box(1.12-i*.07,.95-i*.06,.17),paint(i%2?ink:'#574264'),0,0,-.38-i*.16));
    add(bellows,cyl(.37,.37,.32).rotateX(PI/2),gold(),0,0,-1.38); add(bellows,ball(.28),paint(ink),0,0,-1.44);
    const flash=add(h,ball(.38),lit(white,.42),.6,.97), pips=row(3,i=>add(h,ball(.117),lit(honey),-.72+i*.29,.85));
    return k=>{ corners.forEach(m=>m.visible=k<.67); bellows.scale.z=.18+.82*spring(0,.29,k); pips.forEach((m,i)=>m.visible=k>.21+i*.15&&k<.67); flash.scale.setScalar(1+2.45*sin(PI*ease(.62,.74,k))); };
  } },
  jackbox: { sky: 0, cues: [[.02, 'mToys'], [.25, 'crate'], [.45, 'boing'], [.52, 'pop'], [.77, 'laugh']], make(g, W) {
    const boxTop=group(g,2.72,4.2,-2.3);
    add(boxTop,cyl(.91,.92,3,8),paint('#8556c8'),0,-1.5); add(boxTop,ring(.92,.09).rotateX(PI/2),gold());
    const lid=group(boxTop,.91,0); add(lid,cone(1.08,1.72,8),paint(rose),-.91,.86);
    const crank=group(boxTop,0,-1,-1); add(crank,box(.16,.88,.14),gold(),0,.37); add(crank,ball(.22),paint(rose),0,.78,-.13);
    const coil=group(boxTop), plush=chick(boxTop,0,0,0); plush.scale.setScalar(2.52);
    row(14,i=>add(coil,ring(.38,.06).rotateX(PI/2+.11),gold(),0,i*.21));
    return k=>{ const u=spring(.45,.89,k); crank.rotation.z=22*ease(0,.45,k); boxTop.rotation.z=.058*sin(98*k)*(1-ease(.43,.5,k)); lid.rotation.z=-2.3*ease(.4,.49,k);
      plush.visible=coil.visible=k>.45; coil.scale.y=Math.max(.01,u); plush.position.y=3*u; plush.rotation.z=.21*sin(46*k); };
  } },
  sunrise: { sky: 0.32, cues: [[.01, 'fowlDawn'], [.24, 'quest'], [.55, 'levelUp'], [.82, 'cueKingdom']], make(g, W) {
    const sun=add(g,cyl(2.2,2.2,.19,64).rotateX(PI/2),lit('#ffdf83'),0,0,4);
    add(sun,ring(2.39,.05),lit(honey,.61));
    add(sun,ball(2.65,32),lit(honey,.17));
    const dawn=new THREE.PointLight(0xffba60,0,19); dawn.position.set(2,5,-8); g.add(dawn);
    const mist=flock(g,32,ball(.75,10),lit('#fff2d0',.12)), streak=flock(g,36,box(1,.02,.08),lit('#ffcd59',.66));
    add(g,cyl(5.9,5.9,.03,60),lit('#ffc284',.23),0,.105,-3.8);
    return k=>{ dawn.intensity=62*ease(.22,.87,k); sun.position.y=2+9.6*ease(0,.63,k); mist((m,i,f,a)=>put(m,i,sin(a)*(4+7*k),.6+f+k,-4+cos(a+k*4),2,.36,1));
      streak((m,i,f,a)=>put(m,i,sin(a)*1.9,.15,-3-6*f,(1+cos(a+4*k))*ease(0,.45,k)+.03,1,1)); };
  } },
  explode: { sky: 0, cues: [[.01, 'swellUp'], [.43, 'mCannon'], [.44, 'poof'], [.47, 'confetti'], [.76, 'boing'], [.87, 'laugh']], make(g, W) {
    const puff=flock(g,25,ball(.84,12),lit('#fff0e4',.74)), plumes=flock(g,74,ball(.15,8).scale(.57,2.48,.35),paint(rose));
    const pile=group(g,0,.31,-6.6);
    row(16,i=>add(pile,ball(.22).scale(1.95,.49,1),paint(i%2?rose:'#ffafd2'),.65*sin(i*7),.14*cos(i),.35*cos(i*7)).rotation.z=.42*sin(i));
    const eyes=sides.map(s=>{const eye=add(pile,ball(.19),lit(white),s*.18,.35,-.24); add(eye,ball(.086),paint(ink),0,0,-.16); return eye;});
    const stray=add(g,ball(.13).scale(.55,2.4,.27),paint(rose));
    return k=>{ const u=ease(.43,.56,k), v=ease(.65,.76,k), spread=ease(.43,.54,k)*(1-v);
      pile.visible=k>.48&&k<.76; eyes.forEach(m=>m.scale.y=1-.95*sin(PI*ease(.58,.64,k)));
      puff((m,i,f,a)=>put(m,i,3*u*sin(a),2+u*(2*cos(a)+1),-6.5+sin(i*19),5*u*(1-u)));
      plumes((m,i,f,a)=>{ const b=a+k*11,r=(2+2*f)*spread; put(m,i,r*sin(b),1.93+spread*(1.6+1.8*cos(a)),-6.5+r*.44*cos(b),spread,spread,spread,k*31,a,b); });
      stray.visible=k>=.76; stray.position.set(2*ease(.84,1,k),4-3.4*ease(.85,1,k),-6.9); stray.rotation.z=19*k;
      if(W.once('puff',k>=.43)) W.burst(0,2,-6.6,85,NUM,7,.8,6); };
  } },
  fireworks: { sky: 0.97, cues: [[0.1, 'firework'], [0.24, 'firework'], [0.38, 'firework'], [0.5, 'firework'], [0.6, 'firework'], [0.72, 'bigCheer']], make(g, W) {
    const trails = many(g, ball(0.12, 8), new THREE.MeshBasicMaterial({ color: '#fff0c0' }), 9, false), M = 84, stars = many(g, ball(0.15, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 9 * M, false), L = [[-4, 11.5, 2], [4.4, 12.5, 2], [0, 14, 3], [-6, 13.5, 3], [6.4, 10.5, 2], [-2.4, 15, 3], [2.8, 11, 2], [-7.5, 10, 2], [7.6, 13.5, 3]].map((p, i) => [0.1 + i * 0.075, ...p]); for (let i = 0; i < 9 * M; i++) stars.setColorAt(i, C.set(PARTY[(Math.floor(i / M) + (i % 3 ? 0 : 2)) % 6]));
    return (k) => { L.forEach(([at, x, y, z], i) => { const u = (k - at + 0.09) / 0.09; if (u > 0 && u < 1) put(trails, i, x * (0.6 + 0.4 * u), lerp(1, y, 1 - (1 - u) ** 2), z, 1, 2.4, 1); else trails.setMatrixAt(i, HIDE); const v = (k - at) / 0.27; for (let j = 0; j < M; j++) { const n = i * M + j; if (v <= 0 || v >= 1) { stars.setMatrixAt(n, HIDE); continue; } const h = 1 - (2 * (j + 0.5)) / M, w = Math.sqrt(1 - h * h), a = j * 2.39996, r = (j % 3 ? 4.4 : 2.6) * (1 - (1 - v) ** 3); put(stars, n, x + cos(a) * w * r, y + h * r - 2.6 * v * v, z + sin(a) * w * r, Math.min(1, (1 - v) * 1.7)); } }); stars.instanceMatrix.needsUpdate = trails.instanceMatrix.needsUpdate = true; };
  } },
  carpet: { cues: [[0.06, 'door'], [0.14, 'whoosh'], [0.4, 'cueBoard'], [0.7, 'applause']], make(g) {
    const light = add(g, new THREE.PlaneGeometry(1.02, 1.56).rotateY(PI), new THREE.MeshBasicMaterial({ color: '#ffe9a0' }), 0, 0.8, -2.55), doors = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(s * 0.52, 0, -2.62); add(h, box(0.52, 1.6, 0.07).translate(-s * 0.26, 0.82, 0), paint('#7a3fa6')); add(h, ball(0.05, 10), gold(), -s * 0.42, 0.8, -0.06); g.add(h); return [s, h]; });
    const red = add(g, box(1.3, 0.05, 1).translate(0, 0, -0.5), paint('#d3213f'), 0, 0.09, -2.7), trim = add(g, box(1.5, 0.04, 1).translate(0, 0, -0.5), gold(), 0, 0.08, -2.7), roll = add(g, cyl(0.2, 0.2, 1.32).rotateZ(PI / 2), paint('#b3152f'), 0, 0.25, -2.7);
    const posts = [0, 1, 2].flatMap((i) => [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 1.75, 0, -5.7 - i * 1.45); add(p, cyl(0.06, 0.08, 3.4, 10).translate(0, 1.7, 0), gold()); add(p, ball(0.14, 12), gold(), 0, 3.45, 0); const f = add(p, box(0.85, 1.5, 0.04).translate(s * 0.46, -0.75, 0), paint(PARTY[(i * 2 + (s > 0 ? 1 : 0)) % 6]), 0, 3.25, 0); g.add(p); return [p, f, i, s]; }));
    return (k, t) => { const open = ease(0.05, 0.2, k), out = 5.1 * ease(0.14, 0.42, k); light.visible = open > 0.02; for (const [s, h] of doors) h.rotation.y = s * -2 * open; red.scale.z = trim.scale.z = Math.max(0.01, out); red.visible = trim.visible = out > 0.02; roll.position.z = -2.7 - out; roll.scale.set(1, 1.25 - 0.8 * (out / 5.1), 1.25 - 0.8 * (out / 5.1)); roll.visible = k > 0.13 && k < 0.44; roll.rotation.x = -out * 4; for (const [p, f, i, s] of posts) { const u = spring(0.38 + i * 0.05, 0.6 + i * 0.05, k); p.visible = u > 0; p.position.y = -3.6 * (1 - Math.min(1, u)) + 0.02; f.scale.y = Math.max(0.05, spring(0.5 + i * 0.05, 0.72, k)); f.rotation.y = 0.12 * sin(t * 2.4 + i + s); } };
  } },
  dragon: { cues: [[0.03, 'whoosh'], [0.2, 'mCreature'], [0.62, 'confetti'], [0.7, 'bigCheer']], make(g, W) {
    const N = 30, body = many(g, ball(0.5), paint('#3fc79a'), N), belly = many(g, ball(0.42), paint('#ffe9a8'), N, false), spikes = many(g, cone(0.17, 0.5, 6), paint('#ff7fb8'), N, false), head = new THREE.Group(), green = paint('#3fc79a'); g.add(head);
    add(head, ball(0.72).scale(1, 0.86, 1.05), green); add(head, ball(0.5).scale(1, 0.7, 1.2), green, 0, -0.18, 0.72); add(head, ball(0.4).scale(1, 0.4, 1.1), paint('#ffe9a8'), 0, -0.42, 0.66); for (const s of [-1, 1]) { add(head, ball(0.22), paint('#ffffff'), s * 0.36, 0.36, 0.44); add(head, ball(0.11, 12), paint('#2a0d3f'), s * 0.39, 0.38, 0.62); add(head, ball(0.06, 8), paint('#2a0d3f'), s * 0.17, 0, 1.28); add(head, cone(0.13, 0.62, 8).rotateX(-0.6), paint('#ffd54f'), s * 0.32, 0.8, -0.2); }
    const wings = [-1, 1].map((s) => { const h = new THREE.Group(), shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(2.3, 1); shape.quadraticCurveTo(2, 0.1, 1.7, -0.5); shape.quadraticCurveTo(1.3, -0.1, 0.9, -0.7); shape.quadraticCurveTo(0.5, -0.3, 0, -0.6); const m = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-PI / 2), paint('#ff9ac8', { side: THREE.DoubleSide })); m.scale.x = s; m.castShadow = true; h.add(m); g.add(h); return [s, h]; });
    /* once and a half around the towers, always wide of them, and then to a halt in the air, just above the bird */
    const way = (u, o) => { const a = 0.55 + u * PI * 2.95, end = ease(0.8, 1, u), r = 6 + 0.7 * sin(u * 9), h = 6.8 - 1.8 * u + 0.7 * sin(u * 14); return o.set(lerp(sin(a) * r, 1.9, end), lerp(h, 6.3, end), lerp(cos(a) * r, -4.9, end)); }, A = new THREE.Vector3(), B = new THREE.Vector3(), F = new THREE.Vector3(), O = new THREE.Object3D();
    return (k, t) => { const u = -0.25 + 1.25 * (1 - (1 - clamp(k / 0.6, 0, 1)) ** 1.6), up = (q) => (q < 0 ? -q * 30 : 0); for (let i = 0; i < N; i++) { const q = u - 0.012 - i * 0.0135; way(q, A); A.y += up(q) + 0.16 * sin(t * 4 - i * 0.5); way(q + 0.01, B); B.y += up(q + 0.01); const r = i < 3 ? 0.75 + i * 0.12 : 1.1 * (1 - (i / N) ** 1.6) + 0.1; O.position.copy(A); O.lookAt(B); O.scale.set(r, r, r * 1.1); O.updateMatrix(); body.setMatrixAt(i, O.matrix); O.position.y -= 0.15 * r; O.updateMatrix(); belly.setMatrixAt(i, O.matrix); O.position.y = A.y + 0.6 * r; O.updateMatrix(); spikes.setMatrixAt(i, O.matrix); if (i === 7) for (const [s, h] of wings) { h.position.copy(A); h.position.y += 0.25; h.lookAt(B.x, A.y + 0.25, B.z); h.rotateZ(s * (0.35 + 0.55 * sin(t * 7))); } }
      for (const m of [body, belly, spikes]) m.instanceMatrix.needsUpdate = true; way(u, head.position); head.position.y += up(u) + 0.16 * sin(t * 4 + 0.4); way(u + 0.02, F); F.y += up(u + 0.02); const look = ease(0.52, 0.62, k); F.lerp(B.set(STAGE[0], 3.2, STAGE[1] - 3), look); head.lookAt(F); if (k > 0.62 && k < 0.86 && W.beat(0.1)) { F.sub(head.position).normalize(); for (let i = 0; i < 9; i++) W.emit(head.position.x + F.x * 1.4, head.position.y + F.y * 1.4 - 0.2, head.position.z + F.z * 1.4, F.x * 7 + (Math.random() - 0.5) * 4, F.y * 5 + Math.random() * 3, F.z * 7 + (Math.random() - 0.5) * 4, NUM[i % 6], 1.5, 4); } };
  } },
  popup: { cues: [[0.02, 'uiOpen'], [0.16, 'whoosh'], [0.34, 'jump'], [0.56, 'unlock'], [0.7, 'applause']], make(g, W) {
    const page = add(g, new THREE.CircleGeometry(4, 48).rotateX(-PI / 2), paint('#fff6e0'), 0, 0.04, 0); page.castShadow = false;
    return (k) => { const h = spring(0.14, 0.6, k), w = 0.35 + 0.65 * spring(0.06, 0.45, k), c = W.castle; c.scale.set(0.92 * w, 0.92 * Math.max(0.012, h), 0.92 * w); c.rotation.y = (1 - ease(0.1, 0.55, k)) * -PI; page.scale.setScalar(Math.max(0.01, spring(0, 0.25, k) * (1 - ease(0.6, 0.75, k)))); if (W.once('puff', k > 0.16)) for (let i = 0; i < 10; i++) W.burst(sin(i * 0.63) * 3.2, 0.4, cos(i * 0.63) * 3.2, 7, [0xffffff, 0xffe9b0], 3, 0.9, 1); if (W.once('top', k > 0.36)) W.burst(0, 9, 0, 70, NUM, 8, 1.6, 4); };
  } },
  giant: { cues: [[0.02, 'mRumble'], [0.3, 'honk'], [0.64, 'laugh'], [0.72, 'applause']], make(g, W) {
    const m = new FlamingoModel({ body: '#ff8fbf', accent: '#fff3d1' }, { simple: true, light: true, npc: true }), S = 4.3; g.add(m.root); m.root.scale.setScalar(S); const f = { x: 0, y: 0, z: 0, psi: PI, speed: 0, fwd: 0, yawRate: 0, steer: 0, throttle: 0, brake: 0, slope: 0, pitch: 0, stride: 0, airTime: 0, grounded: true, boosting: false, drift: { mode: 'none', dir: 0 }, draft: { active: false } };
    return (k, t, dt) => { const up = 1 - (1 - ease(0.05, 0.42, k)) ** 1.5, bend = ease(0.42, 0.62, k), wave = ease(0.6, 0.68, k); f.x = 3.3; f.y = -16.5 + 15.5 * up; f.z = 7.6; m.pose(f, dt, t, undefined, { pitch: 0.12 * bend, neck: (q) => [0.05 * sin(t * 1.4) * q, -0.1 * bend * q, 0.55 * bend * q * q], head: [0.5 * bend, 0.14 * sin(t * 1.3), 0.22 * bend * sin(t * 1.8)], wing: (s) => (s > 0 ? [0, -1.9 * wave + 0.35 * wave * sin(t * 7), 0.3 * wave] : [0, 0, 0]), reach: 1 }); if (k > 0.08 && k < 0.4 && W.beat(0.16)) W.burst(3.3 + (Math.random() - 0.5) * 5, 0.4, 6.4 + Math.random() * 2, 8, [0xf3dcb0, 0x7fbf8f], 5, 0.8, 9); };
  } },
  lanterns: { sky: 0.95, cues: [[0.06, 'mMagic'], [0.7, 'applause']], make(g) {
    const N = 100, lamp = new THREE.LatheGeometry([[0.01, 0.42], [0.24, 0.36], [0.3, 0.1], [0.22, -0.3], [0.18, -0.34]].map(([x, y]) => new THREE.Vector2(x, y)), 14), m = many(g, lamp, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), N, false), halo = many(g, ball(0.55, 14), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.16, depthWrite: false }), N, false);
    const L = Array.from({ length: N }, (_, i) => { const a = i * 2.39996, r = 5.6 + ((i * 7) % 23) * 0.55; return [sin(a) * r, cos(a) * r, 0.02 + ((i * 13) % 50) * 0.009, 0.8 + ((i * 5) % 7) * 0.07]; }).map(([x, z, ...o]) => (z < -5 && Math.abs(x) < 3.4 ? [x + (x < 0 ? -4.4 : 4.4), z, ...o] : [x, z, ...o])); L.forEach((_, i) => m.setColorAt(i, C.set(['#ffd27a', '#ffbe5c', '#ffe3a0', '#ffa95c'][i % 4])));
    return (k, t) => { L.forEach(([x, z, at, s], i) => { const u = k - at; if (u <= 0) { m.setMatrixAt(i, HIDE); halo.setMatrixAt(i, HIDE); return; } const X = x + 0.35 * sin(t * 0.8 + i), Y = 0.6 + u * 17 + 0.2 * sin(t * 1.3 + i * 2), Z = z + 0.3 * cos(t * 0.7 + i), q = s * Math.min(1, u * 14); put(m, i, X, Y, Z, q); put(halo, i, X, Y, Z, q); }); m.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  } },
  balloons: { cues: [[0.03, 'pickup'], [0.18, 'whoosh'], [0.76, 'pop'], [0.82, 'applause']], make(g, W) {
    const N = 11, L = Array.from({ length: N }, (_, i) => { const a = i * 2.4, r = 0.42 * Math.sqrt(i); return [sin(a) * r * 1.2, 4.6 + 0.5 * (N - i) * 0.16, 1.5 + cos(a) * r]; }), bag = L.map((_, i) => add(g, ball(0.46).scale(1, 1.2, 1), paint(PARTY[i % 6], { roughness: 0.2 }))), rope = L.map(() => add(g, cyl(0.012, 0.012, 1, 5).translate(0, 0.5, 0), paint('#fff3d1'))), UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
    return (k, t) => { const y = lift(6, k), come = ease(0, 0.14, k), pops = clamp((k - 0.76) / 0.05, 0, 1) * N; L.forEach(([x, h, z], i) => { const gone = i < pops, b = bag[i], r = rope[i]; b.visible = r.visible = !gone; if (gone) { if (W.once(`p${i}`, true)) W.burst(b.position.x, b.position.y, b.position.z, 9, NUM[i % 6], 4, 0.6, 5); return; } const kx = STAGE[0], ky = y + 2.05, kz = STAGE[1] + 0.55, X = STAGE[0] + x + 0.08 * sin(t * 2 + i), Y = y + h + (1 - come) * 7, Z = STAGE[1] + z; b.position.set(X, Y, Z); D.set(X - kx, Y - 0.52 - ky, Z - kz); r.position.set(kx, ky, kz); r.scale.set(1, D.length(), 1); r.quaternion.setFromUnitVectors(UP, D.normalize()); r.visible = come > 0.95; }); };
  } },
  fountains: { cues: [[0.04, 'splash'], [0.3, 'splash'], [0.52, 'splash'], [0.7, 'bigCheer']], make(g, W) {
    const P = Array.from({ length: 30 }, (_, i) => (i / 30) * PI * 2).map((a) => [sin(a) * 6, cos(a) * 6, a]).filter(([x, z]) => !(z < 0 && Math.abs(x) < 2.2)), wet = (o) => new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: o, roughness: 0.1, emissive: '#2f9fe8', emissiveIntensity: 0.45, depthWrite: false }), jet = many(g, cyl(0.1, 0.3, 1, 12).translate(0, 0.5, 0), wet(0.92), P.length, false), top = many(g, ball(0.5, 14).scale(1, 0.8, 1), wet(0.8), P.length, false), pool = many(g, new THREE.TorusGeometry(0.34, 0.09, 8, 20).rotateX(PI / 2), paint('#fff3d1'), P.length);
    return (k, t) => { P.forEach(([x, z, a], i) => { const w = k < 0.3 ? 0.5 + 0.5 * sin(a * 3 - t * 3.4) : k < 0.52 ? (Math.floor(t * 1.6 + i) % 2 ? 0.3 : 0.9) : 0.55 + 0.45 * sin(a * 5 + t * 4.5), hush = ease(0.94, 1, k), want = (1 + 5 * w) * ease(0.03, 0.14, k) * (1 - hush) + 0.02; P[i][3] = lerp(P[i][3] ?? 0, want, 0.12); const h = P[i][3]; put(jet, i, x, 0.1, z, 1, h, 1); put(top, i, x, h + 0.1, z, Math.min(1, h)); put(pool, i, x, 0.1, z, ease(0, 0.05, k)); C.setHSL((0.5 + 0.18 * sin(a + t * 0.6) + 1) % 1, 0.85, 0.66); jet.setColorAt(i, C); top.setColorAt(i, C); }); for (const m of [jet, top, pool]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } if (k > 0.08 && W.beat(0.09)) { const p = P[Math.floor(Math.random() * P.length)]; W.burst(p[0], p[3], p[1], 6, [0xbfeaff, 0xffffff], 3, 0.8, 9); } };
  } },
  rainbow: { cues: [[0.04, 'mMagic'], [0.6, 'gold'], [0.72, 'applause']], make(g, W) {
    class Arc extends THREE.Curve { constructor(r) { super(); this.r = r; } getPoint(u, o = new THREE.Vector3()) { return o.set(cos(u * PI) * this.r, sin(u * PI) * this.r, 0); } }
    const bands = ['#ff4b5c', '#ff9a3d', '#ffe14d', '#58d68d', '#4fb8ff', '#6b6bff', '#b06bff'].map((c, i) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new Arc(11.6 - i * 0.42), 72, 0.23, 8), new THREE.MeshBasicMaterial({ color: c })); m.position.set(0, -0.4, 4.6); g.add(m); return m; }), fluff = [-1, 1].map((s) => { const m = solid([['#ffffff', ball(1.5).translate(0, 0.9, 0)], ['#ffffff', ball(1.1).translate(1.4, 0.6, 0.2)], ['#ffffff', ball(1.1).translate(-1.4, 0.6, 0.1)], ['#ffffff', ball(0.9).translate(0.5, 1.9, 0)]]); m.position.set(s * 10.3, -0.1, 4.6); g.add(m); return m; });
    return (k, t) => { const u = ease(0.08, 0.52, k); bands.forEach((m, i) => { m.geometry.setDrawRange(0, Math.floor(72 * clamp(u * 1.12 - i * 0.018, 0, 1)) * 48); }); fluff.forEach((m, i) => m.scale.setScalar(Math.max(0.01, i ? spring(0, 0.16, k) : spring(0.44, 0.62, k)) * (1 + 0.02 * sin(t * 2 + i)))); if (u > 0.02 && u < 0.98 && W.beat(0.05)) { const a = u * PI; W.burst(cos(a) * 10.4, sin(a) * 10.4 - 0.4, 4, 5, NUM, 3, 0.9, 3); } if (W.once('drop', k > 0.6)) for (let i = 0; i < 6; i++) W.burst((i - 2.5) * 2.6, 9.5, -1, 22, [0xffd54f, 0xffffff], 4, 1.8, 4); };
  } },
  crown: { cues: [[0.02, 'mMagic'], [0.44, 'bigHit'], [0.52, 'gold'], [0.7, 'bigCheer']], make(g, W) {
    const c = new THREE.Group(), G = gold(); g.add(c); G.side = THREE.DoubleSide; const R = 1.45; add(c, new THREE.CylinderGeometry(R, R, 0.62, 40, 1, true).translate(0, 0.31, 0), G); for (const y of [0.04, 0.6]) add(c, new THREE.TorusGeometry(R, 0.09, 8, 48).rotateX(PI / 2), G, 0, y, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, x = sin(a) * R, z = cos(a) * R; add(c, cone(0.4, 1.15, 4), G, x, 1.15, z).rotation.y = a + PI / 4; add(c, ball(0.17, 12), paint(PARTY[i % 6], { roughness: 0.15, emissive: PARTY[i % 6], emissiveIntensity: 0.3 }), x, 1.8, z); add(c, ball(0.15, 12), paint(PARTY[(i + 3) % 6], { roughness: 0.15, emissive: PARTY[(i + 3) % 6], emissiveIntensity: 0.3 }), x * 1.04, 0.32, z * 1.04); }
    return (k, t) => { const u = clamp((k - 0.02) / 0.42, 0, 1), fall = 1 - u * u, hop = k > 0.44 ? 0.5 * Math.abs(sin((k - 0.44) * 26)) * Math.exp(-(k - 0.44) * 16) : 0; c.position.set(0, 6.2 + 9 * fall + hop, 0); c.rotation.set(0.25 * fall * sin(t * 2), t * 0.4 + (1 - fall) * 5, 0.2 * fall * cos(t * 1.7)); W.castle.scale.y = 0.92 * (1 - 0.07 * (k > 0.44 ? Math.exp(-(k - 0.44) * 18) * cos((k - 0.44) * 60) : 0)); if (u > 0 && u < 1 && W.beat(0.07)) W.burst(c.position.x, c.position.y + 0.5, c.position.z, 5, [0xffe9a0, 0xffffff], 2.5, 0.9, 1); if (W.once('land', k > 0.44)) W.burst(0, 6.6, 0, 90, [0xffd54f, 0xffffff, 0xffa93d], 9, 1.4, 5); };
  } },
};
/** Runs them. castle: the mesh of the castle itself. */
export class CastleShows {
  constructor(s, scene, ses, castle) { this.s = s; this.scene = scene; this.ses = ses; this.castle = castle; this.made = new Map(); this.on = null; this.no = -1; this.since = 0; this.did = new Set(); this.dim = 0; }
  burst(...a) { this.ses?.fx?.burst(...a); } emit(...a) { this.ses?.fx?.emit(...a); }
  once(key, now) { if (!now || this.did.has(key)) return false; this.did.add(key); return true; }
  /** True every so many seconds. */
  beat(every) { if (this.since < every) return false; this.since = 0; return true; }
  update(dt, t) {
    const s = this.s, id = cutting(s) && s.cut.kind === 'castle' ? SHOWS[s.cut.n].id : null, k = id ? clamp(1 - s.left / s.span, 0, 1) : 1; if (this.on && (id !== this.on || s.no !== this.no)) this.stop(); this.night(id ? (MAKE[id].sky ?? 0) * ease(0, 0.1, k) * (1 - ease(0.82, 1, k)) : 0); if (!id) return;
    if (!this.on) {
      // Board markers and other players can stand directly in the tracking shot.
      const hide = [...(this.board ?? []), ...(this.ses?.discs ?? [])];
      this.ses?.models?.forEach((m,i) => { if (m && i !== s.cut.who) hide.push(m.root); });
      this.saved = { scale:this.castle.scale.clone(), rotation:this.castle.rotation.clone(), hidden:hide.filter(Boolean).map(o => [o,o.visible]) };
      if (id === 'explode') {
        const root = this.ses?.models?.[s.cut.who]?.root;
        if (root) Object.assign(this.saved, { root, size:root.scale.clone(), visible:root.visible });
      }
      this.on = id; this.no = s.no; this.did.clear(); this.ses?.audio?.foley?.warm?.(MAKE[id].cues.map(([, sound]) => sound)); if (!this.made.has(id)) { const g = new THREE.Group(); this.made.set(id, { g, run: MAKE[id].make(g, this) }); } this.scene.add(this.made.get(id).g); }
    for (const [o] of this.saved.hidden) o.visible = false;
    if (this.saved.root) {
      const a = actor(s.cut.n,k), {root,size,visible} = this.saved;
      root.visible = visible && a.visible; root.scale.copy(size).multiplyScalar(a.scale);
    }
    this.since += dt; this.made.get(id).run(k, t, dt); for (const [at, sound] of MAKE[id].cues) if (this.once(`s${at}`, k >= at)) this.ses?.audio?.fx?.(sound, { tag: 'castleShow' });
  }
  stop() {
    if (!this.on) return;
    // One exit for natural endings, skips, and jumping straight to another cut.
    this.ses?.audio?.foley?.stopTag?.('castleShow', 0.3);
    this.scene.remove(this.made.get(this.on).g);
    const {scale,rotation,root,size,visible,hidden} = this.saved;
    for (const [o,was] of hidden) o.visible = was;
    this.castle.scale.copy(scale); this.castle.rotation.copy(rotation);
    if (root) { root.scale.copy(size); root.visible = visible; }
    this.night(0); this.saved = this.on = null; this.since = 0;
  }
  dispose() {
    this.stop();
    for (const { g } of this.made.values()) disposeScene(g);
    this.made.clear();
    if (this.sky) disposeScene(this.sky);
  }
  /** The park goes dark for a while, slowly, and light again. */
  night(k) {
    if (k === this.dim) return; if (!this.dim) { this.lights = []; this.scene.traverse((o) => { if (o.isLight) this.lights.push([o, o.intensity]); }); this.sky ??= new THREE.Mesh(new THREE.SphereGeometry(44, 32, 20), new THREE.MeshBasicMaterial({ color: '#140a33', side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); this.sky.renderOrder = -900; this.scene.add(this.sky); }
    this.dim = k; for (const [o, v] of this.lights) o.intensity = v * (1 - k * 0.68); this.sky.material.opacity = k; if (!k) this.scene.remove(this.sky);
  }
}
