import { DAMPING, MIN_FORCE, ROAD_FX } from '../input/force.js';
import { clamp } from '../core/math.js';

// These stay with the local rig, outside driver saves and network packets.
export const knobs = {
  gain: ['Overall force', 'Maximum output. Start low and hold the wheel securely.', 0,100,5],
  range: ['Steering range', 'Rotation from left to right for full steering in this car.', 180,900,20],
  center: ['Center dead zone', 'Ignore small errors around straight ahead.',0,5,1],
  steering: ['Steering response', 'Above 100% gives a softer center with full lock unchanged.',70,150,5],
  rack: ['Cornering weight', 'How strongly the front tires pull through the steering rack.',0,150,5],
  slip: ['Grip loss', 'How much the wheel lightens when the front tires slide.',0,100,5],
  damping: ['Damping', 'Resistance to fast steering movements.',0,100,5],
  friction: ['Steering friction', 'Resistance even while turning slowly.',0,30,2],
  road: ['Road texture', 'Surface changes and uneven ground under each tire.',0,150,5],
  kerb: ['Curb strikes', 'Short kicks as the front wheels cross an edge.',0,150,5],
  hits: ['Collisions', 'Impact force from contact with other cars or walls.',0,100,5],
  scrub: ['Tire scrub', 'Vibration as the fronts slide or lock under braking.',0,100,5],
  stop: ['Steering stops', 'Progressive resistance near the steering limit.',0,100,5],
  smooth: ['Smoothing', 'Filter rapid changes in force. More smoothing adds delay.',0,40,2],
  gas: ['Throttle response', 'Higher values soften the first part of pedal travel.',70,160,5],
  brake: ['Brake response', 'Higher values make light braking more precise.',70,160,5],
  travel: ['Full brake at', 'Reach maximum braking before the end of pedal travel.',50,100,5],
};
const base = { gain:30, range:360, center:0, steering:100, rack:100, slip:65, damping:30, friction:2, road:75, kerb:65, hits:30, scrub:35, stop:35, smooth:6, gas:100, brake:100, travel:100 };
const stock = { ...base, range:620, damping:45, friction:6, road:90, kerb:55, slip:50, smooth:12 };
export const presets = {
  grand: [
    ['Formula balanced', 'Quick steering and clear front grip.',base],
    ['Fast circuit','More stability in fast corners.',{...base,range:400,damping:40,smooth:10,kerb:45}],
    ['Street circuit','Tighter steering and softer curb strikes.',{...base,range:300,road:55,kerb:35,steering:110}],
    ['Wet track','Gentle throttle and clearer grip loss.',{...base,rack:85,slip:85,gas:130,brake:115,gain:25}],
  ],
  stock: [
    ['Stock balanced','More steering travel and a heavier, steadier feel.',stock],
    ['Speedway','Small corrections on long banked turns.',{...stock,range:800,damping:55,road:55,steering:115,smooth:16}],
    ['Short oval','Quicker turn-in with clear front tire scrub.',{...stock,range:500,scrub:65,slip:70}],
    ['Road course','Faster direction changes and sharper curb detail.',{...stock,range:540,kerb:80,damping:35,smooth:8}],
  ],
};
export function cleanWheel(kind,raw) {
  const out = {...presets[kind][0][2]};
  for (const [k,[,,min,max,step]] of Object.entries(knobs)) if (Number.isFinite(raw?.[k])) out[k] = clamp(min + step*Math.round((raw[k]-min)/step),min,max);
  return out;
}
let prefs = {}, cache = new Map();
export function loadWheels(settings) {
  prefs = settings; cache.clear();
  if (!prefs.wheelProfiles || typeof prefs.wheelProfiles !== 'object' || Array.isArray(prefs.wheelProfiles)) prefs.wheelProfiles = {};
}
export function tuning(kind,seat) {
  const id = kind + seat;
  if (!cache.has(id)) cache.set(id,cleanWheel(kind,prefs.wheelProfiles?.[id]));
  return cache.get(id);
}
export function tuneWheel(kind,seat,values) {
  const id=kind+seat, q=cleanWheel(kind,values);
  (prefs.wheelProfiles ??= {})[id]=q; cache.set(id,q);
}
export function steering(turn,rotation,q) {
  const v=turn*rotation/q.range, dead=q.center/100;
  return Math.sign(v)*clamp((Math.abs(v)-dead)/(1-dead),0,1)**(q.steering/100);
}
// Tire force is signed in the car frame. Pneumatic trail falls as the front tires saturate.
// Remote cars expose lateral acceleration and front scrub instead of per-tire forces.
export function rackForce(b,kind,turn,spin,road,kick,q) {
  const grand=kind==='grand', speed=clamp((b.speed??0)/6,0,1), c=b.mind?.c;
  const slide=clamp(b.scrub??b.skid??0,0,1), loose=clamp(road.loose??0,0,1);
  const load=Number.isFinite(c?.frontSide) ? c.frontSide/(grand?18000:12000) : (b.lat??0)/(grand?4.5:1.6);
  const trail=(1-slide*q.slip/100)*(1-0.45*loose)*(b.lock?0.4:1);
  // Positive player steering is negative in the tire model (left-positive).
  const torque=Math.tanh(load*1.4)*trail*speed*q.rack/100;
  const damping=(DAMPING[b.cars?.damp]?.[2]??0.6)/0.6, texture=(ROAD_FX[b.cars?.road]?.[2]??0.85)/0.85, min=MIN_FORCE[b.cars?.minForce]?.[2]??0;
  const drag=-clamp(spin,-1.5,1.5)*q.damping*damping/100-Math.tanh(spin*12)*q.friction/100;
  const edge=-Math.sign(turn)*clamp((Math.abs(turn)-0.96)/0.08,0,1)*q.stop/100;
  const scrub=Math.sin((b.at??0)*4)*Math.max(slide,b.lock?1:0)*q.scrub/650;
  const detail=road.f*q.road/100 + kick + scrub*speed;
  const base=torque+drag+edge;
  return clamp(base+Math.tanh(base/0.04)*min+clamp(detail*texture,-0.65,0.65),-1,1);
}
export function filterWheel(w,force,t,q) {
  const dt=t-(w.sampleAt??t);
  if (w.profile!==q || dt>150 || dt<0 || !Number.isFinite(w.level)) { w.profile=q; w.level=0; w.sampleAt=t; return 0; }
  w.sampleAt=t; w.level+=(force-w.level)*(q.smooth ? 1-Math.exp(-Math.max(0,dt)/q.smooth) : 1);
  return w.level*q.gain/100;
}