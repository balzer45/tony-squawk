import { wheelOf } from '../input/wheels.js';
import { optRow } from '../ui/picker.js';
import { knobs, presets, tuning, tuneWheel } from './wheelTune.js';
import { DAMPING, MIN_FORCE, ROAD_FX, STRENGTHS, restWheel, forceName } from '../input/force.js';
import { forceError, hasRim, retryRim } from '../input/rim.js';
import { TURNS } from './garage.js';

const label = (key,v) => v + (key==='range' ? '&deg;' : key==='smooth' ? ' ms' : '%');
const master = { damp:['Base damping',DAMPING,'medium'], road:['Surface effects',ROAD_FX,'medium'], minForce:['Minimum force',MIN_FORCE,'off'] };
const sections = [['Steering',['range','center','steering','stop']],['Front tires',['rack','slip','damping','friction','smooth']],['Surface and contact',['road','kerb','hits','scrub']],['Pedals',['gas','brake','travel']]];
export function wheelMenu(ctx,kind,seat,back,live) {
  restWheel();
  const {show,pickOne,btn}=ctx, own=()=>ctx.save()?.players?.[seat]?.cars, car=()=>live?.cars??own()??{};
  const get=()=>tuning(kind,seat), set=values=>{ tuneWheel(kind,seat,values); ctx.savePrefs(); };
  function shared(k,v) {
    if (live) live.cars={...car(),[k]:v};
    if (own()) { own()[k]=v; ctx.persist(); }
  }
  const preset=()=>presets[kind].findIndex(([, ,q])=>Object.keys(knobs).every(k=>q[k]===get()[k]));
  const row=k=>optRow(knobs[k][0],label(k,get()[k]),'adjust',k);
  const wheelKeys = { R2:'Throttle', L2:'Brake', R1:'Shift up', L1:'Shift down', Cross:'Confirm', Circle:'Back / boost', Square:'Pit call', Triangle:'Wing', L3:'Look back', R3:'Camera', Options:'Pause', 'D-pad up':'Up', 'D-pad right':'Right', 'D-pad down':'Down', 'D-pad left':'Left' };
  function bindings() {
    const input=ctx.kit.input, id=input.slots[seat].id, map=input.maps[id]??wheelOf(id)?.map;
    if (!map) return page();
    const value=v=>!v?'Unassigned':v.b!==undefined?'Button '+(v.b+1)+(v.or!==undefined?' or '+(v.or+1):''):v.hat!==undefined?'Hat':'Axis '+v.a;
    show(()=>[`<section class="card mid tall"><h2>Wheel controls</h2><p>Choose a control, then press its new button. A button already in use swaps places.</p><div class="stack">${Object.entries(wheelKeys).map(([k,n])=>optRow(n,value(map[k]),'bind',k)).join('')}${btn('Done','back')}</div></section>`,
      { bind:k=>ctx.wheel.setup(seat,bindings,k), back:page }],'wheel-bindings');
  }
  function page() {
    const a=car(), strength=STRENGTHS[a.force]??STRENGTHS.medium, limit=Math.round(get().gain*strength[2]);
    show(()=>[`<section class="card mid tall"><h2>${kind==='grand'?'Formula':'Stock car'} wheel</h2>
      <p class="hint">Player ${seat+1} &middot; ${forceError()?'Wheel busy':hasRim()?'DirectInput ready':forceName()?'Force connected':'Force not connected'} &middot; Output limit ${limit}%</p>
      <div class="stack">${forceError()?btn('Retry on resume','retry'):''}${optRow('Preset',presets[kind][preset()]?.[0]??'Custom','profile')}${row('gain')}${ctx.wheel?.name(seat)?btn('Wheel controls','bindings'):''}</div>
      ${sections.map(([title,keys])=>`<h3>${title}</h3><div class="stack">${keys.map(row).join('')}</div>`).join('')}
      <h3>Wheel base &middot; both series</h3><div class="stack">${optRow('Physical rotation',(a.turn??900)+'&deg;','turn')}${optRow('Master force',strength[0],'strength')}${Object.entries(master).map(([k,[name,choices,fallback]])=>optRow(name,(choices[a[k]]??choices[fallback])[0],'master',k)).join('')}${optRow('Force direction',a.flip?'Reversed':'Normal','flip',undefined,true)}${btn('Done','back',undefined,'main')}</div></section>`,
    { bindings, retry:()=>{retryRim();page();}, profile:()=>pickOne({title:'Wheel preset',always:true,rows:()=>presets[kind].map(([n,d,q],i)=>[i,n,d+' '+q.range+'&deg; / '+q.gain+'%']),now:preset,set:i=>set(presets[kind][i][2]),back:page}),
      adjust:k=>{const [title,desc,min,max,step]=knobs[k];pickOne({title,always:true,head:()=>`<p>${desc}</p>`,rows:()=>Array.from({length:1+(max-min)/step},(_,i)=>[min+i*step,label(k,min+i*step),'']),now:()=>get()[k],set:v=>set({...get(),[k]:v}),back:page});},
      turn:()=>pickOne({title:'Physical rotation',head:()=>'<p>Match the rotation in your wheel software.</p>',rows:()=>TURNS.map(v=>[v,v+'&deg;','']),now:()=>car().turn??900,set:v=>shared('turn',v),back:page}),
      strength:()=>pickOne({title:'Master force',rows:()=>Object.entries(STRENGTHS).map(([k,[n,d,v]])=>[k,n+' '+Math.round(100*v)+'%',d]),now:()=>car().force??'medium',set:v=>shared('force',v),back:page}),
      master:k=>{const [title,choices,fallback]=master[k];pickOne({title,rows:()=>Object.entries(choices).map(([key,[name,d]])=>[key,name,d]),now:()=>car()[k]??fallback,set:v=>shared(k,v),back:page});},
      flip:()=>{shared('flip',!car().flip);page();},back }],'wheel-tune');
  }
  page();
}
export function pauseWheel(ctx,back) {
  const ses=ctx.session(), kind=ses.sim.game.kind, drivers=ses.humans;
  const open=i=>wheelMenu(ctx,kind,drivers[i].human,back,drivers[i]);
  if (drivers.length===1) return open(0);
  ctx.show(()=>[`<section class="card tall"><h2>Wheel tuning</h2><div class="stack">${drivers.map((b,i)=>ctx.btn('Player '+(b.human+1),'driver',i)).join('')}${ctx.btn('Back','back')}</div></section>`,{driver:open,back}],'wheel-seat');
}