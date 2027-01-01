// Arrival district. Coordinates below are decoded map vertices, in game metres.
// Match by vertex rather than array order: the rock exclusions can change house indices.
import { K, PASSAGES, COURT, inside, middle } from './map.js';
import { KIND } from './real.js';

const cream = '#fff0cf', brass = '#c29a50', wine = '#872f35', iron = '#25483e', slate = '#374b5e', glass = '#23343e';
const { brick, stone, plaster, metal, glass: pane, boards, shingle } = KIND;
const at = ([x,z], a,b) => Math.abs(x-a)<.01 && Math.abs(z-b)<.01;
const edge = (a,b,x,z,u,v) => at(a,x,z) && at(b,u,v) || at(b,x,z) && at(a,u,v);
const find = (M,x,z) => M.houses.find(h=>h.L[0].some(p=>at(p,x,z)));
export const bankHeight = z => .22 + .28*(408.48-z);
const axes = (a,b) => {
  const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
  return { len, ry:Math.atan2(-dz,dx), point:(t,d=0)=>[a[0]+dx*t+dz*d/len,a[1]+dz*t-dx*d/len] };
};
// Only the named public faces receive trim. All returns and the party walls keep the OSM outline.
export function frontage(a,b) {
  if (edge(a,b,-49.28,336,-49.44,323.04)) return 'hall';
  if (edge(a,b,-59.04,299.52,-59.04,317.76)) return 'engine';
  if (edge(a,b,61.6,310.24,61.44,333.44)) return 'opera';
  if (edge(a,b,-6.24,271.68,-16,281.44) || edge(a,b,-6.4,249.76,-6.24,271.68)) return 'emporium';
  if (edge(a,b,18.4,132.16,18.4,141.12)) return 'bakery';
}
export function dress(B,kind,a,b,h) {
  const {len,ry,point}=axes(a,b);
  const put=(shape,c,t,y,d,w,l,r,k=boards,rx=0)=>{
    const [x,z]=point(t,d); B.put(shape,c,x,y,z,w,l,r,{ry,rx,k});
  };
  const band=(c,y,d,t,w,k=boards)=>put('box',c,.5,y,d,len,t,w,k);
  const [color,accent,count]={
    hall:['#dbc5a2',iron,3],engine:['#9d4739','#822026',3],opera:['#cf9272',wine,5],
    emporium:['#ad6151','#224d47',Math.round(len/3.6)],bakery:['#e4b793','#7d3849',3]
  }[kind];
  band(color,h/2,.05,h,.14,kind==='engine'?brick:plaster);
  band(cream,5,.23,.31,.4); band(accent,h-.58,.23,.42,.4);
  band(cream,h-.19,.31,.36,.68); band(brass,h+.06,.24,.18,.53,metal);
  const bay=len/count;
  for(let i=0;i<count;i++){
    const t=(i+.5)/count, door=i===Math.floor(count/2), w=bay*.72;
    put('box',cream,t,2.4,.19,w+.32,4.7,.18);
    put('box',door||kind==='engine'?accent:glass,t,2.33,.31,w,4.48,.12,door?boards:pane);
    if(kind==='engine'){
      for(let j=0;j<6;j++) put('box',wine,t+(j-2.5)*w/6/len,1.55,.4,w/6-.05,2.85,.12);
      for(let j=-1;j<=1;j++) put('box',glass,t+j*w*.3/len,3.65,.4,w*.26,1.08,.12,pane);
    } else {
      put('box',cream,t,2.34,.41,.09,4.54,.1);
      put('box',cream,t,3.55,.41,w,.13,.1);
    }
    if(kind==='bakery'||kind==='emporium'||kind==='opera'){
      for(let j=0;j<8;j++){
        const u=t+(j-3.5)*.94/count/8, c=j%2?cream:accent;
        put('box',c,u,4.57,1.04,.94*bay/8,.12,1.72,boards,.29);
        put('box',c,u,4.16,1.84,.94*bay/8,.36,.1);
      }
    }
    // Smaller upper windows, projecting lintels and a shadow line under the cornice.
    const rows=h>10?2:1, pitch=(h-5.8)/rows;
    for(let j=0;j<rows;j++){
      const y=5.1+pitch*(j+.5), width=Math.min(1.75,w*.7)*(1-j*.18), tall=pitch*(.76-j*.14);
      put('box',cream,t,y,.19,width+.31,tall+.22,.16);
      put('box',glass,t,y,.31,width,tall,.12,pane);
      put('box',cream,t,y,.4,.08,tall,.1); put('box',cream,t,y+.18,.4,width,.08,.1);
      put('box',accent,t,y+tall/2+.16,.29,width+.5,.17,.4);
    }
    put('box',cream,t,h-.55,.48,.26,.62,.35);
  }
  if(kind==='hall'||kind==='opera'){
    for(let i=0;i<=count;i++) put('tube',cream,(i+.1)/(count+.2),2.5,.48,.18,5,.18,stone);
    put('pyr',slate,.5,h+1.09,-.8,len*.6,2,2.5,shingle);
    put('tube',brass,.5,h+.58,.29,.51,.15,.51,metal,Math.PI/2);
  }
  if(kind==='emporium' && len<16){
    put('oct',accent,.5,h+1.2,-2.5,2.2,2.4,2.2);
    put('cone',slate,.5,h+4.3,-2.5,2.5,4,2.5,shingle);
    put('ball',brass,.5,h+6.36,-2.5,.26,.26,.26,metal);
  }
}

// The generic inset towards the mean misses concave canopy returns. Seat each post
// inside its own roof while protecting both passage strips and the movable arms.
export function support(M,H,[x,z]) {
  const clear=(u,v)=>{
    if(PASSAGES.some(([w,a,b,,d])=>v>=d*K-.15&&v<=b*K+.15&&Math.abs(u-a*K)<w*K/2+.16)) return false;
    if(M.arrival.gates.some(({booth:[a,b]})=>Math.hypot(a-u,b-v)<1.1)) return false;
    for(const dx of [-.15,.15]) for(const dz of [-.15,.15]){
      if(!inside(H.L[0],u+dx,v+dz)||inside(M.arrival.station.L[0],u+dx,v+dz)) return false;
    }
    return true;
  };
  const u=x+(H.c[0]-x)*.06, v=z+(H.c[1]-z)*.06;
  if(clear(u,v)) return [u,v];
  for(let i=1;i<=16;i++) for(let j=0;j<24;j++){
    const a=j*Math.PI/12, px=x+.25*i*Math.cos(a), pz=z+.25*i*Math.sin(a);
    if(clear(px,pz)) return [px,pz];
  }
  return null; // A narrow, cantilevered tip has no space for a pillar.
}

// Clip the two masonry foundations to the mapped portal, preserving the footpath.
function half(L,edge,sign) {
  const out=[];
  for(let i=0;i<L.length;i++){
    const a=L[i], b=L[(i+1)%L.length], keep=p=>(p[0]-edge)*sign>=0;
    if(keep(a)) out.push(a);
    if(keep(a)!==keep(b)) out.push([edge,a[1]+(b[1]-a[1])*(edge-a[0])/(b[0]-a[0])]);
  }
  return out;
}
export function arrival(M) {
  if(M.arrival) return M.arrival;
  const station=find(M,-7.04,371.36), castle=find(M,.16,-108.48);
  if(!station||!castle) return null;
  const bed=M.ground.garden.find(([L])=>inside(L,6.72,401.7)), hub=M.ground.garden.find(([L])=>inside(L,5.71,.88));
  const path=M.ways.path.find(w=>w.L.some(p=>at(p,5.92,-108.48))&&w.L.some(p=>at(p,5.92,-81.44)));
  const deck=M.ground.deck.find(([L])=>L.some(p=>at(p,2.72,-102.4)));
  const axis=path.L[0][0], base=[-1,1].map(s=>half(castle.L[0],axis+s*3.6,s));
  for(const L of base) M.solid(L,8.4);
  const rails=[-1,1].map(s=>{
    const x=axis+s*3.52, z0=Math.min(...deck[0].map(p=>p[1])),z1=-84.64;
    M.round([[x-.31,z0],[x+.31,z0],[x+.31,z1],[x-.31,z1]],1.36);
    return [x,z0,z1];
  });
  const portals=PASSAGES.map(([w,u])=>{
    const x=u*K, P=M.tracks.railroad.P;
    const i=P.findIndex(([a,b],i)=>b>350&&(a-x)*(P.at(i-1)[0]-x)<=0);
    const [a,b]=P.at(i-1), [c,d]=P[i], z=b+(d-b)*(x-a)/(c-a), span=w*K;
    for(const s of [-1,1]) {
      const X=x+s*(span/2+.43);
      M.round([[X-.42,z-2.4],[X+.42,z-2.4],[X+.42,z+2.4],[X-.42,z+2.4]],4.8);
    }
    return {x,z,span};
  });
  const gates=[];
  for(const [x,z,u,v] of [[-.32,451.04,-28.48,444.48],[9.44,450.4,40.48,444.32]]){
    const H=find(M,x,z), a=H.L[0].find(p=>at(p,x,z)), b=H.L[0].find(p=>at(p,u,v));
    const {len,ry,point}=axes(a,b);
    // Use the inside tip of each mapped canopy. Keep the entire court and the center aisle clear.
    const face=point(.16), lip=(COURT[2]+COURT[0]/2)*K;
    const booth=point(.16,(face[1]-lip-1)/Math.cos(ry));
    M.post(...booth,.69,1.9);
    gates.push({len,ry,point,h:H.h,booth});
  }
  M.round(bed[0],Math.max(...bed[0].map(([,z])=>bankHeight(z))));
  const center=middle(hub[0]);
  M.post(...center,1.18,3.72);
  const canopies=new Set([find(M,-35.04,374.72),find(M,48.16,375.2),find(M,-.32,451.04),find(M,9.44,450.4),find(M,61.76,417.6)]);
  return M.arrival={canopies,axis,base,station,portals,rails,gates,bed,center};
}

// Heap and Bricks retain the existing material and batching paths.
export function drawArrival(M,B,H,hip,ccw,flatTop) {
  const A=arrival(M); if(!A) return;
  const {base,portals,station,rails,gates,bed,center}=A;
  const put=(...args)=>B.put(...args);
  const shell=(ring,height,c,k)=>{
    const L=ccw(ring), bin=H.bin(...middle(L)), top=typeof height==='function'?height:()=>height;
    for(let i=0;i<L.length;i++){
      const [x,z]=L[i], [u,v]=L[(i+1)%L.length];
      H.quad(bin,[x,0,z],[x,top(z),z],[u,top(v),v],[u,0,v],c,k);
    }
    for(const [a,b,d] of flatTop([L])) H.tri(bin,[a[0],top(a[1]),a[1]],[d[0],top(d[1]),d[1]],[b[0],top(b[1]),b[1]],c,k);
  };
  for(const L of base) shell(L,8.4,'#8d939c',stone);
  for(const [x,a,b] of rails){
    put('box','#92867a',x,.6,(a+b)/2,.58,1.2,b-a,{k:stone});
    put('box','#cfc3ae',x,1.28,(a+b)/2,.62,.16,b-a,{k:stone});
    for(const z of [a+.34,(a+b)/2,b-.34]){
      put('box','#b7ac98',x,.9,z,.68,1.8,.68,{k:stone});
      put('ball',brass,x,2.06,z,.27,.27,.27,{k:metal});
    }
  }
  // Tie the lintels to the underside of the railway deck at y=4.8.
  for(const {x,z,span} of portals) for(const s of [-1,1]){
    const X=x+s*(span/2+.43);
    put('box','#814839',X,2.4,z,.84,4.8,4.8,{k:brick});
    for(const e of [-1,1]){
      const Z=z+e*2.43;
      for(let j=0;j<6;j++) put('box',cream,X,.38+j*.76,Z,.84,.12,.13,{k:stone});
      if(s===1) put('box',iron,x,4.65,Z,span+1.68,.3,.14,{k:metal});
    }
  }
  for(const {len,ry,point,h,booth:[bx,bz]} of gates){
    put('oct',iron,bx,.76,bz,.28,1.52,.28,{ry,k:metal});
    put('tube',brass,bx,1.56,bz,.3,.1,.3,{k:metal});
    put('ball',cream,bx,1.73,bz,.16,.16,.16);
    for(let j=0;j<3;j++){
      const a=2*Math.PI*j/3;
      put('box',brass,bx+.48*Math.cos(a),1.24,bz+.48*Math.sin(a),.56,.084,.084,{ry:-a,k:metal});
    }
    const [x,z]=point(.5);
    put('box',iron,x,h-.65,z,len,.62,.44,{ry,k:metal});
    put('box',brass,x,h-.99,z,len,.1,.39,{ry,k:metal});
    for(let i=0;i<7;i++){
      const [u,v]=point((i+.5)/7);
      put('box',cream,u,h-1.29,v,len/7-.18,.52,.22,{ry});
      put('ball',brass,u,h-1.68,v,.15,.16,.15,{k:metal});
    }
  }
  // The station returns follow the stair steps in the same ring used by M.segs.
  shell(station.L[0],station.h,'#97483a',brick);
  const L=station.L[0], [x,z]=[(L[0][0]+L[6][0])/2,(L[3][1]+L[10][1])/2], y=station.h;
  hip(x,y,z,27.6,4.3,11.6,slate,.78);
  for(const u of [(L[0][0]+L[2][0])/2,(L[5][0]+L[6][0])/2]){
    put('box','#9e503c',u,y+1.9,z,6.1,3.8,8.5,{k:brick});
    put('box',cream,u,y+3.82,z,6.5,.28,9);
    hip(u,y+3.95,z,6.7,4.4,9,slate,.38);
    for(const s of [-1,1]) for(const j of [-1,0,1]) put('box',cream,u+j*1.42,y+2.45,z+s*4.27,.92,1.85,.12);
  }
  put('box','#904538',x,y+4.65,z,6.1,9.3,6.6,{k:brick});
  put('box',cream,x,y+9.38,z,6.7,.38,7.2);
  hip(x,y+9.57,z,7,5.6,7.5,slate,.26);
  put('tube',brass,x,y+16.8,z,.085,3.6,.085,{k:metal});
  for(const s of [-1,1]){
    const Z=z+s*3.36;
    put('tube',brass,x,y+6.56,Z,2.21,.19,2.21,{rx:Math.PI/2,k:metal});
    put('tube',cream,x,y+6.56,Z+.12*s,2,.12,2,{rx:Math.PI/2});
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      put('box',iron,x+Math.sin(a)*1.73,y+6.56+Math.cos(a)*1.73,Z+.19*s,.11,.29,.06,{rz:-a});
    }
    put('box',iron,x,y+7.27,Z+.24*s,.14,1.5,.09);
    put('box',iron,x+.53,y+6.56,Z+.24*s,1.19,.16,.08);
  }
  for(const [i,j] of [[10,11],[8,9],[1,2],[3,4],[5,6]]){
    const {point,len,ry}=axes(L[i],L[j]), n=Math.max(1,Math.floor(len/2.65));
    for(let q=0;q<n;q++){
      const [u,v]=point((q+.5)/n,.12);
      put('box',cream,u,7.84,v,1.85,3.45,.22,{ry});
      const [a,b]=point((q+.5)/n,.26);
      put('box',glass,a,7.84,b,1.45,3.06,.12,{ry,k:pane});
      const [c,d]=point((q+.5)/n,.36);
      put('box',cream,c,7.84,d,.1,3.06,.11,{ry});
      put('box',cream,c,8.22,d,1.46,.1,.11,{ry});
    }
  }
  shell(bed[0],bankHeight,'#345732',KIND.grass);
  // Grounded floral silhouette clipped to the bed, with a lighter outline on the beak.
  for(let i=0;i<36;i++) for(let j=0;j<34;j++){
    const u=1+i*.34,v=397.4+j*.34;
    if(!inside(bed[0],u,v)||bed.slice(1).some(L=>inside(L,u,v))) continue;
    const dx=u-6.7,dz=v-403.5, neck=Math.abs(dx-1.8-.6*Math.sin(dz*1.46))<.54&&dz<0&&dz>-4.8;
    const head=Math.hypot(dx-2.98,dz+4.7)<1.09, body=(dx/3.55)**2+(dz/1.88)**2<1;
    const leg=dz>1&&dz<4.45&&Math.abs(Math.abs(dx)-.62)<.2;
    const color=dx>3.6&&dx<4.95&&Math.abs(dz+4.23)<.45?brass:head||neck||body||leg?(i+j)%3?'#ed5186':'#ff98b1':'#487446';
    put('ball',color,u,bankHeight(v)+.16,v,.196,.18,.196);
  }
  const [cx,cz]=center;
  put('tube','#977863',cx,.36,cz,1.12,.72,1.12,{k:stone});
  put('tube',brass,cx,.8,cz,1.18,.17,1.18,{k:metal});
  const bronze='#466659';
  for(const s of [-1,1]){
    const x=cx+s*.51, r=s<0?1:.69;
    for(const e of [-1,1]) put('tube',bronze,x+e*.14,.88+.49*r,cz,.065,.99*r,.065,{k:metal});
    put('ball',bronze,x,.88+1.18*r,cz,.43*r,.39*r,.59*r,{k:metal});
    put('tube',bronze,x,.88+1.88*r,cz+.2*r,.115*r,1.3*r,.115*r,{k:metal});
    put('ball',bronze,x,.88+2.52*r,cz+.21*r,.27*r,.27*r,.28*r,{k:metal});
    put('ball',brass,x,.88+2.47*r,cz+.54*r,.14*r,.11*r,.23*r,{k:metal});
    put('ball',bronze,x+s*.37*r,.88+1.43*r,cz,.17*r,.59*r,.26*r,{rz:-s*.63,k:metal});
  }
  for(const [L] of M.ground.garden) {
    const [a,b]=middle(L);
    if(![[-10.13,17.06],[-9.68,-14.67],[20.08,-14.51],[21.77,16.22]].some(([x,z])=>Math.hypot(x-a,z-b)<.05)) continue;
    for(let i=0;i<L.length;i++){
      const {len,point}=axes(L[i],L[(i+1)%L.length]), n=Math.ceil(len/.94);
      for(let j=0;j<n;j++){
        const [u,v]=point((j+.5)/n), d=Math.hypot(a-u,b-v), x=u+(a-u)/d,z=v+(b-v)/d;
        if(inside(L,x,z)) put('ball',j%4?'#527c43':'#ae5472',x,.33,z,.53,.33,.53);
      }
    }
  }
}
