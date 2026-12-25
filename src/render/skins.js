// The second eight styles: 8 pop-up book, 9 arcade cabinet, 10 woodblock, 11 oils, 12 mirror ball, 13 deep reef, 14 blueprint, 15 woolly.
// Pieces of shader that psychedelia.js and wonders/kit.js drop into their materials. The rules at the top of psychedelia.js hold here too.

export const SKIN_LIB = /* glsl */`
// Knitting. p in stitches. x: light on the yarn, yz: which stitch.
vec3 knit(vec2 p){ float fx=fract(p.x)-.5, y=p.y-abs(fx)*.95, f=fract(y), w=max(fwidth(p.x),fwidth(p.y)); float l=sin(f*3.1416), s=.35+.65*pow(max(l,0.),.55); s*=.35+.65*smoothstep(0.,.13,abs(fx)); s*=.45+.55*smoothstep(.5,.36,abs(fx)); return vec3(mix(s*1.25,.72,smoothstep(.22,.6,w)),floor(p.x),floor(y)); }
// Overlapping fish-scale waves. x: 0 in the middle to 1 at the rim, y: which one.
vec2 scales(vec2 p){ float r0=ceil(p.y*4.-2.); for(int i=0;i<4;i++){ float r=r0+float(i), o=.5*mod(r,2.), n=floor(p.x-o+.5); float d=length(p-vec2(n+o,r*.25))*2.; if(d<1.) return vec2(d,hash(vec2(n,r))); } return vec2(1.,0.); }
// The net of light a wavy surface throws on what is below it.
float caust(vec2 p,float t){ p+=.6*vec2(sin(p.y*1.1+t),cos(p.x*1.3-t*.8)); float a=abs(noise(p*1.7+t*.3)-.5), b=abs(noise(p.yx*2.1-t*.25+9.)-.5); return pow(clamp(1.-4.6*min(a,b),0.,1.),3.); }
// Light on the ridges of thick paint. n is how high the paint stands.
float ridge(float n){ return clamp((dFdx(n)-dFdy(n))*2.2/(fwidth(n)+.02),-1.,1.); }
// One of the little fellows from the arcade, 11 by 8.
float invader(vec2 q){ int x=int(floor(q.x)), y=int(floor(q.y)); if(x<0||x>10||y<0||y>7) return 0.; int r=y==0?260:y==1?136:y==2?508:y==3?886:y==4?2047:y==5?1533:y==6?1285:216; return float((r>>x)&1); }
const vec3 WASHI=vec3(.88,.74,.49), PENCIL=vec3(.86,.94,1.), SHEET=vec3(.012,.085,.30);
`;

/** Road, verge, kerb and barrier. In: k, s, d, h, A, B, deep, way, far. Sets c and glow. */
export const SKIN_TRACK = /* glsl */`
void skinRoad(int k, float s, float d, float h, float y, vec3 A, vec3 B, vec3 deep, float far, inout vec3 c, inout float glow){
  bool road=k==0||k==3, pale=k==4||k==13||k==1; vec2 p=vec2(d,s*.2);
  if(k==6){ float m=step(.5,fract(s*.05)); vec3 a=ink(floor(s*.05)*.2), b=lin(vec3(1.,.96,.88)); glow=.7;
    if(uStyle==10){ a=uInk[1]; b=WASHI*1.1; } else if(uStyle==14){ a=vec3(1.); b=lin(vec3(.45,.70,1.)); } else if(uStyle==9){ a=uInk[0]; b=uInk[1]; } else if(uStyle==13){ a=uInk[0]*1.1; b=uInk[1]*1.05; }
    c=mix(b,a,m); if(uStyle==15) c*=knit(vec2(d*3.,s*1.4)).x; if(uStyle==12){ c*=.7+.6*hash(floor(vec2(d*3.,s*1.5)))*far; glow=1.; } return; }
  if(k==7){ // barriers
    if(uStyle==8){ float e=.45+.32*abs(sin(s*.13)), id=floor(s*.0414); c=y<e?ink(id*.2+.2):ink(id*.2+.6)*.95; c=mix(c,vec3(1.),(1.-smoothstep(.03,.05,abs(y-e)))*far); c*=1.-.3*smoothstep(.22,0.,y-e)*step(e,y); glow=.3; }
    else if(uStyle==9){ vec2 q=vec2(s*.8,y*1.7), f=fract(q); vec2 n=floor(q); c=ink(hash(vec2(floor(n.x*.25),n.y))); float b=max(step(f.x,.10),step(f.y,.12))*far; c=mix(c,vec3(.02,.01,.05),b); c*=1.+.35*step(.8,f.y)*far; glow=.45; }
    else if(uStyle==10){ vec2 q=scales(vec2(s*.30,y*.55)); c=mix(uInk[0],WASHI,bar(q.x*2.5)*.8); c=mix(c,PRESS,smoothstep(.93,.98,q.x)*far); glow=.2; }
    else if(uStyle==11){ float n=noise(vec2(s*.35+y*1.5,y*7.+2.*sin(s*.08))); c=mix(ink(s*.006),ink(s*.006+.3),smoothstep(.3,.7,n)); c*=1.+.4*ridge(n)*far; glow=.3; }
    else if(uStyle==12){ vec2 n=floor(vec2(s*1.2,y*3.)), f=abs(fract(vec2(s*1.2,y*3.))-.5); float r=hash(n), t=.5+.5*sin(r*50.+uTime*.7+s*.05); c=mix(vec3(.10,.09,.16),mix(vec3(1.),ink(r+.2),.6),mix(.35,t*t,far)); c*=1.-.8*step(.44,max(f.x,f.y))*far; glow=.6; }
    else if(uStyle==13){ vec2 q=vec2(s*.55,y*1.5), n=floor(q); float r=length(fract(q)-.5-.25*(vec2(hash(n),hash(n+5.))-.5)); c=ink(hash(n*vec2(1.,3.))*.5+floor(s*.03)*.2)*.8; c=mix(c,c*.35+vec3(0.,.03,.05),smoothstep(.2,.46,r)*far); c+=.35*smoothstep(.14,.05,r)*far; glow=.3; }
    else if(uStyle==14){ c=SHEET*1.5; float w=max(wire((s+y*1.1)*.5,.05),wire((s-y*1.1)*.5,.05)); w=max(w,step(.93,y)); c=mix(c,PENCIL,w*.9); glow=.55; }
    else { vec3 q=knit(vec2(s*2.4,y*6.)); vec2 m=abs(mod(q.yz,vec2(12.,8.))-vec2(6.,4.)); float dia=step(m.x+m.y,3.5); c=mix(ink(floor(s*.05)*.2),lin(vec3(.98,.93,.84)),dia)*q.x; glow=.2; }
    return; }
  if(uStyle==8){ // sheets of card, each with a cut edge and a shadow on the one below
    float x=road?d*.17+.55*sin(s*.026)+.12*sin(s*.09):curls(p*.095)*1.15, f=fract(x), a=fwidth(x)*1.3+.002; float id=hash(vec2(floor(x),3.)); c=k==0?mix(deep*.85,deep*1.6,id):mix(A,B,.25+.5*id);
    c*=1.-.42*smoothstep(.26,0.,f)*smoothstep(0.,a,f); c=mix(c,mix(c,vec3(1.,.98,.93),k==0?.34:.36),smoothstep(1.-.045-a,1.-.045,f)*far); c*=.95+.10*noise(vec2(d*3.,s*3.))*far; glow=.12; }
  else if(uStyle==9){ // fat pixels, two tones and a dither where they meet
    vec2 q=floor(vec2(d*1.25,s*1.25)); float chk=mod(q.x+q.y,2.); if(k==0){ float v=.5+.5*sin(q.y*.055+.8*sin(q.x*.9)); c=mix(deep*.75,deep*1.5+uInk[3]*.03,mix(.5,step(chk*.4+.3,v),far)); float e=h-abs(d); c=mix(c,uInk[2]*.8,step(1.25,e)*step(e,1.7)*step(.5,fract(s*.05))); glow=.3; }
    else { float v=noise(q*vec2(.35,.035)); c=mix(A,B,.38+.24*mix(.5,step(.36+.22*chk,v),far)); c*=1.+.10*step(.93,hash(q))*far; glow=.2; } }
  else if(uStyle==10){ // the grain of the block, and waves laid over each other like tiles
    if(road){ float g=d*.9+2.2*noise(vec2(d*.35,s*.022)); c=mix(k==0?deep*.95:A,k==0?deep*1.7:B*.8,bar(g)*.45*far); c=mix(c,k==0?uInk[2]*.55:B,.45*smoothstep(.35,1.,abs(d)/h)); glow=.12; }
    else { vec2 q=scales(vec2(d,s*.45)*.14); c=mix(A,B,.38+.24*bar(q.x*2.5)); c=mix(c,c*.66,smoothstep(.92,.97,q.x)*far); glow=.1;   // these cross the road often, so they stay close in brightness
      } }
  else if(uStyle==11){ // brush loaded with three colours at once, pulled along the road
    vec2 q=road?vec2(d*1.5+1.1*sin(s*.035),s*.045):vec2(curls(p*.10)*5.,s*.05+d*.12); float n=noise(q)*.6+noise(q*vec2(2.7,1.9)+7.)*.4; float r=ridge(n)*far;
    c=k==0?mix(deep*.7,mix(deep*1.8,ink(floor(noise(q*.5+3.)*4.)*.2),.22),n):mix(A*.8,B*1.05,smoothstep(.25,.75,n)); c*=1.+(k==0?.45:.35)*r; glow=.14; }
  else if(uStyle==12){ // a lit floor: lanes of long glass panels that take their time changing colour
    if(road){ vec2 q=vec2(d/3.1+.5,s/26.), n=floor(q), f=abs(fract(q)-.5); float on=.5+.5*sin(hash(n)*40.+uTime*.55); vec3 l=ink(hash(n+3.)+uTime*.01); c=mix(deep*.5,l*.42,.18+.55*on*on); c*=1.-.55*smoothstep(.30,.5,f.x); c=mix(c,vec3(.01,.005,.03),step(.47,f.x)); c+=l*.10*exp(-8.*f.x*f.x); glow=.62; }
    else { vec2 q=vec2(d*.8,s*.042), n=floor(q), f=abs(fract(q)-.5); float r=hash(n); c=mix(A*.8,B,mix(.5,.5+.5*sin(r*30.+uTime*.5),far)); c*=1.-.45*step(.45,f.x)*far; glow=.32; } }
  else if(uStyle==13){ // under a moving roof of light
    float n=fbm(vec2(d*.25,s*.05)); c=k==0?mix(deep*.75,deep*1.7,n):mix(A*.75,B*.95,.5+.5*mix(0.,sin(d*2.2+3.*sin(s*.06)+n*5.),far*.8)); float l=caust(vec2(d*.20,s*.04),uTime*.55); c+=(k==0?vec3(.10,.42,.48):B*.6+vec3(.05,.2,.2))*l*mix(.16,.85,smoothstep(14.,60.,length(vW-cameraPosition)))*mix(.35,1.,far); glow=.22; }
  else if(uStyle==14){ // everything is a line somebody drew
    if(k==0){ c=mix(deep,SHEET*1.3,.4); float e=h-abs(d); c=mix(c,PENCIL,(1.-smoothstep(.05,.05+fwidth(d)*1.5,abs(e-1.4)))*.75); c=mix(c,PENCIL,wire(d*.5,.022)*.22*far); c=mix(c,PENCIL,wire(s*.04,.004)*.35*far*step(abs(d),h-1.4)); c=mix(c,PENCIL,wire((d+s*.15)*1.4,.10)*step(e,1.4)*.6*far); glow=.32; }
    else { c=mix(SHEET*1.2,B,k==3?.35:.52); float w=k==2?wire(d*.9+.5*sin(s*.2),.10):k==4||k==13?max(wire((d+s*.4)*.4,.05),wire((d-s*.4)*.4,.05)):wire((d+s*.12)*.9,.08); c=mix(c,PENCIL,w*.6*far); glow=.28; } }
  else { // plain knit, with a cable of colour now and then
    vec3 q=knit(vec2(d*1.7,s*.85)); if(k==0){ float col=mod(q.y+300.,7.); vec3 b=mix(deep,deep*1.5,step(3.,col)); if(col<1.) b=mix(deep,ink(floor(q.y/7.)*.2+.1),.5); c=b*mix(.95,q.x*1.25,.6*far+.1); glow=.1; }
    else { float m=step(.5,noise(q.yz*vec2(.16,.09))); c=mix(A,B,.32+.44*m)*mix(.9,q.x*1.2,.6*far+.05); glow=.1; } }
}
`;

/** The land. In: w = world xz, dist. */
export const SKIN_GROUND = /* glsl */`
void skinGround(vec2 w, float dist, float near, inout vec3 c, inout float glow){
  if(uStyle==8){ float x=curls(w*.019)*2.4, f=fract(x), a=fwidth(x)*1.3+.002, id=floor(x); c=mix(ink(id*.2+.45),lin(vec3(1.,.95,.84)),.18); c*=1.-.42*smoothstep(.22,0.,f)*smoothstep(0.,a,f); c=mix(c,vec3(1.,.98,.93),smoothstep(1.-.035-a,1.-.035,f)*(1.-smoothstep(200.,420.,dist)));
    vec2 q=w*.05, n=floor(q); float fl=flower(q,5.,hash(n)*6.); float on=step(.72,hash(n+4.))*near; vec2 q2=q+vec2(.05,.06); c*=1.-.35*on*smoothstep(.02,-.02,flower(q2,5.,hash(floor(q2))*6.)); c=mix(c,ink(hash(n)),on*smoothstep(.015,-.015,fl)); c=mix(c,vec3(1.,.96,.85),on*smoothstep(.10,.08,length(fract(q)-.5))); glow=.14; }
  else if(uStyle==9){ vec2 q=floor(w*.5); float chk=mod(q.x+q.y,2.), v=noise(q*.045)*.7+noise(q*.013+9.)*.5; float a=smoothstep(.3,.9,fwidth(w.x*.5)+fwidth(w.y*.5)); float t=v*4.+mix(chk*.5,.25,a); int i=int(clamp(floor(t),0.,3.)); vec3 g0=mix(uInk[2],vec3(.0,.25,.10),.55)*.55; c=i==0?uInk[3]*.45:i==1?g0*.75:i==2?g0*1.25:mix(g0,uInk[1],.35);
    c=mix(c,ink(hash(q+2.)),step(.985,hash(q))*(1.-a)); vec2 g=abs(fract(w/32.)-.5); c=mix(c,uInk[4]*.8,step(.485,max(g.x,g.y))*.35*(1.-smoothstep(200.,500.,dist))); glow=.2; }
  else if(uStyle==10){ float land=smoothstep(.50,.51,fbm(w*.0045)); vec2 q=scales(w*.045); float far=1.-smoothstep(160.,420.,dist); vec3 sea=mix(uInk[0]*.8,mix(uInk[2],WASHI,.28),.2+.42*bar(q.x*2.5)); sea=mix(sea,uInk[0]*.45,smoothstep(.93,.98,q.x)*far); vec3 field=mix(uInk[4],WASHI,.45+.25*bar(curls(w*.02)*3.)); c=mix(sea,field,land); float e=abs(fbm(w*.0045)-.505); c=mix(c,PRESS*3.,(1.-smoothstep(.002,.004+fwidth(e),e))*far); glow=.1; }
  else if(uStyle==11){ float k=curls(w*.018)*4.; vec2 q=vec2(k*2.2,(w.x-w.y)*.02); float n=noise(q)*.6+noise(q*vec2(3.1,2.3)+4.)*.4; float b=noise(vec2(k*.45,3.)); c=mix(mix(uInk[2]*.5,uInk[1]*.75,smoothstep(.35,.65,b)),mix(uInk[0]*.7,uInk[3]*.85,smoothstep(.45,.8,b)),n); c*=1.+.42*ridge(n)*(1.-smoothstep(120.,320.,dist)); glow=.12; }
  else if(uStyle==12){ vec2 q=w/11., n=floor(q), f=abs(fract(q)-.5); float a=smoothstep(.35,.8,fwidth(q.x)+fwidth(q.y)), on=.5+.5*sin(hash(n)*50.+uTime*.6); vec3 l=ink(hash(n+7.)+uTime*.008); c=mix(l*(.05+.60*on*on*on),ink(.1)*.14,a); c*=1.-.9*smoothstep(.44,.47,max(f.x,f.y))*(1.-a); c+=l*.16*on*exp(-10.*dot(f,f))*(1.-a); glow=.75; }
  else if(uStyle==13){ float n=fbm(w*.02), r=sin((w.x+w.y*.4)*.55+6.*n); c=mix(lin(vec3(.52,.44,.30)),lin(vec3(.86,.76,.52)),.5+.4*r*near+.3*(n-.5)); float weed=smoothstep(.56,.62,fbm(w*.013+5.)); c=mix(c,uInk[2]*.4*(.6+.8*noise(w*vec2(.5,.12))),weed*.85); vec2 q=w*.09,m=floor(q); float o=length(fract(q)-.5)/(.16+.2*hash(m)); c=mix(c,ink(hash(m+3.))*(.95-.5*o),step(.74,hash(m))*smoothstep(1.,.94,o)*near); c+=vec3(.25,.55,.5)*caust(w*.07,uTime*.5)*.55*near; c*=vec3(.62,.95,1.); glow=.14; }
  else if(uStyle==14){ c=SHEET*1.05*(.92+.16*noise(w*.6)*near); c=mix(c,PENCIL,max(wire(w.x*.1,.03),wire(w.y*.1,.03))*.20); c=mix(c,PENCIL,max(wire(w.x*.02,.012),wire(w.y*.02,.012))*.5); float x=fbm(w*.006)*9.; c=mix(c,PENCIL,wire(x,.035)*.8); vec2 q=w*.012,n=floor(q); float r=length(fract(q)-.5), on=step(.62,hash(n)); c=mix(c,PENCIL,on*wire(r*8.,.05)*step(r,.42)*.6); c=mix(c,PENCIL,on*step(r,.46)*max(wire(q.x+.5,.006),wire(q.y+.5,.006))*.7); glow=.34; }
  else { float a=1.-smoothstep(70.,200.,dist); vec3 q=knit(w*vec2(.62,.52)); vec2 n=q.yz; float rows=mod(n.y,34.); vec2 m=vec2(mod(n.x,12.)-5.5,rows-17.); float x=abs(m.x), y=abs(m.y); float mo=max(step(x+y,3.6)*step(1.5,x+y),max(step(x,.6)*step(y,6.),step(abs(y-x),.6)*step(y,5.6))); mo=max(mo,step(abs(rows-(4.+abs(mod(n.x,8.)-4.)*.5)),.6)); vec3 b=mix(uInk[2],uInk[2]*.62,step(.5,fract(floor(n.y/34.)*.5))); vec3 k=mix(lin(vec3(.97,.90,.78)),uInk[0],step(.5,fract(floor(n.y/34.)*.5+floor(n.x/12.)*.5)));
    c=mix(b,k,mo*(1.-smoothstep(.35,1.2,fwidth(w.x*.62)+fwidth(w.y*.52)))); c*=mix(.8,q.x*1.15,a); glow=.1; }
}
`;

/** Scenery. In: L = local position, an = angle about the upright axis, b = the usual bands, id = this one's own number, sc = scale of the pattern. */
export const SKIN_PROP = /* glsl */`
void skinProp(vec3 L, float an, float b, float vid, float sh, float sc, inout vec3 c, inout float glow){
  float id=floor(b), f=fract(b); c=ink(id*.2+vid+sh);
  if(uStyle==8){ c=mix(c,lin(vec3(1.,.95,.84)),.12)*(L.x*.7+L.z*.7>0.?1.:.80); c*=1.-.35*smoothstep(.30,0.,f); c=mix(c,vec3(1.,.98,.93),smoothstep(.86,.90,f)*.9); glow=.12; }
  else if(uStyle==9){ vec3 q=floor(L*sc*4.5+.001); c=ink(floor(hash(q.xy+q.z*7.)*2.)*.2+floor(L.y*sc*1.1)*.2+vid+sh); vec3 g=fract(L*sc*4.5); float e=max(max(step(.86,g.x),step(.86,g.y)),step(.86,g.z)); c*=1.-.5*e*(1.-smoothstep(.3,1.,fwidth(L.y*sc*4.5))); glow=max(glow,.25); }
  else if(uStyle==10){ vec2 q=scales(vec2(an*1.27324,L.y*sc*1.1)); c=mix(c,WASHI,.12); c=mix(c,c*.55,bar(q.x*2.)*.7); c=mix(c,PRESS*2.,smoothstep(.92,.97,q.x)*.8); glow=.12; }
  else if(uStyle==11){ float n=noise(vec2(an*2.5+L.y*sc*2.6,L.y*sc*9.+3.*sin(an*2.)))*.65+noise(vec2(an*7.,L.y*sc*17.+vid*9.))*.35; c=mix(c*.55,mix(c,ink(id*.2+vid+sh+.2),.5)*1.2,smoothstep(.2,.8,n)); c*=1.+.45*ridge(n); glow=.16; }
  else if(uStyle==12){ vec2 q=vec2(an*3.1831,L.y*sc*7.), n=floor(q), g=abs(fract(q)-.5); float r=hash(n+vid*31.), t=.5+.5*sin(r*60.+uTime*.8+an*2.); vec3 m=mix(vec3(.16,.13,.26),mix(vec3(1.),ink(r*.4+vid+sh),.72),t*t); float a=smoothstep(.3,.8,fwidth(q.y)); c=mix(m,c*.6,a); c*=1.-.75*step(.43,max(g.x,g.y))*(1.-a); glow=.45; }
  else if(uStyle==13){ vec2 q=vec2(an*1.9099,L.y*sc*4.), n=floor(q); q.x+=.5*mod(n.y,2.); n=floor(q); float r=length(fract(q)-.5); c=mix(c,c*.35,smoothstep(.18,.5,r)); c=mix(c,mix(c,vec3(1.,.95,.85),.7),smoothstep(.17,.10,r)); c*=vec3(.8,.98,1.05); glow=max(glow*.6,.26); }
  else if(uStyle==14){ float w=max(wire(b,.05),wire(an*1.27324,.035)); c=mix(SHEET*1.6+c*.10,mix(PENCIL,c,.25),w); glow=.35+w*.4; }
  else { vec3 q=knit(vec2(an*5.0930,L.y*sc*9.)); float st=mod(q.z,10.); c=st<2.?lin(vec3(.97,.91,.80)):st<3.?c*.6:c; if(st>5.&&st<8.) c=mix(c,lin(vec3(.97,.91,.80)),step(mod(q.y+q.z,3.),.5)); c*=q.x*1.15; glow=.12; }
}
`;

/** Giants and set pieces. q: the surface's own coordinates, t: its colour, k: its material (see K in kit.js). */
export const SKIN_WONDER = /* glsl */`
void skinWonder(int k, vec2 q, float far, inout vec3 c, inout float glow){
  if(uStyle==8){ float x=q.x*.5+.35*sin(q.y*1.7), f=fract(x); c=mix(c,lin(vec3(1.,.95,.84)),.10)*(.82+.18*hash(vec2(floor(x),2.))); c*=1.-.35*smoothstep(.22,0.,f)*far; c=mix(c,vec3(1.,.98,.93),smoothstep(.93,.95,f)*.8*far); glow=min(glow,.3); }
  else if(uStyle==9){ vec2 n=floor(q*3.), g=fract(q*3.); c*=.78+.44*floor(hash(n)*3.)*.5; c*=1.-.45*max(step(.88,g.x),step(.88,g.y))*far; glow=max(glow,.25); }
  else if(uStyle==10){ vec2 s=scales(q*.8); c=mix(c,WASHI,.12); c=mix(c,c*.60,bar(s.x*2.)*.65*far); c=mix(c,PRESS*2.,smoothstep(.93,.97,s.x)*.7*far); glow=min(glow,.25); }
  else if(uStyle==11){ float n=noise(vec2(q.x*1.4+1.5*sin(q.y*.8),q.y*6.))*.65+noise(q*vec2(3.,13.))*.35; c=mix(c*.6,mix(c,ink(floor(n*4.)*.2),.25)*1.2,smoothstep(.2,.8,n)); c*=1.+.45*ridge(n)*far; }
  else if(uStyle==12){ vec2 n=floor(q*2.5), g=abs(fract(q*2.5)-.5); float r=hash(n), t=.5+.5*sin(r*60.+uTime*.7); c=mix(c*.25,mix(vec3(1.),c*1.6,.7),mix(.4,t*t,far)); c*=1.-.7*step(.44,max(g.x,g.y))*far; glow=max(glow,.45); }
  else if(uStyle==13){ vec2 p=q*2.2; float r=length(fract(p)-.5); c=mix(c,c*.45,smoothstep(.2,.5,r)*far); c=mix(c,vec3(1.,.93,.8),.45*smoothstep(.16,.10,r)*far); c+=vec3(.12,.35,.35)*caust(q*1.3,uTime*.5)*.5; glow=max(glow,.22); }
  else if(uStyle==14){ float w=max(wire(q.x*.5,.035),wire(q.y,.05)); c=mix(SHEET*1.7+c*.12,mix(PENCIL,c,.3),w); glow=.35+w*.4; }
  else { vec3 s=knit(q*vec2(3.,3.4)); float m=step(mod(s.z,9.),1.5); c=mix(c,lin(vec3(.97,.91,.80)),m*.8)*mix(.85,s.x*1.15,far); glow=min(glow,.25); }
}
`;

/** Skies. v: the direction looked in. ang and az: how far from the sun and where around it. e, g: right and up at the sun. */
export const SKIN_SKY = /* glsl */`
vec3 skinSky(vec3 v, float ang, float az, vec3 sd, vec3 e, vec3 g){
  float up=clamp(v.y,0.,1.), el=asin(clamp(v.y,-1.,1.)), A0=atan(v.x,v.z); vec2 dir=v.xz/max(length(v.xz),.02), f=vec2(dot(v,e),dot(v,g)); float fr=step(0.,dot(v,sd)); vec3 c=vec3(0.);
  if(uStyle==8){ // a paper theatre: a sun of stacked rosettes, clouds on strings, seven rows of hills
    c=mix(lin(vec3(1.,.90,.74)),lin(vec3(.50,.80,.90)),smoothstep(.05,.75,v.y));
    for(int i=0;i<5;i++){ float r=.56-.10*float(i), k=16.-2.*float(i), R=ang*(1.+.055*cos(az*k+uTime*.05*(mod(float(i),2.)*2.-1.))); c*=1.-.30*smoothstep(r+.05,r,R); vec3 card=i==4?lin(vec3(1.,.93,.62)):mix(ink(float(i)*.2+.2),vec3(1.),.08); c=mix(c,vec3(1.,.98,.93),smoothstep(r+.002,r-.002,R)); c=mix(c,card,smoothstep(r-.009,r-.013,R)); }
    for(int i=0;i<2;i++){ float o=float(i); vec2 q=v.xz/(.42+up)*(2.1+o*.7)+vec2(uTime*.012*(1.+o),o*5.); vec2 q2=q+vec2(.05,.09); float n=noise(q)*.7+noise(q*2.3)*.3, m=noise(q2)*.7+noise(q2*2.3)*.3, on=smoothstep(.16,.24,v.y); c*=1.-.28*smoothstep(.60,.66,m)*on; c=mix(c,vec3(1.,.99,.95)*(1.-.10*o),smoothstep(.628,.632,n)*on); float s=abs(fract(A0*2.5465+o*.4)-.5); c=mix(c,vec3(.55,.42,.36),smoothstep(.006,.003,s)*step(.62,noise(vec2(floor(A0*2.5465+o*.4),o)))*smoothstep(.30,.5,v.y)*.5); }
    for(int i=0;i<7;i++){ float o=float(i), h=.30-.043*o+(noise(dir*(1.7+o*.55)+o*11.)-.5)*(.24-.018*o); if(i==2||i==4) h+=.012*abs(sin(A0*46.)); float s=v.y-h; c*=1.-.34*smoothstep(.028,0.,s)*step(0.,s); vec3 card=mix(ink(o*.2+.4),lin(vec3(1.,.90,.76)),.55-.075*o); c=mix(c,vec3(1.,.98,.93),smoothstep(.0015,-.0015,s)); c=mix(c,card,smoothstep(-.005,-.008,s)); }
  } else if(uStyle==9){ // one big low-resolution sunset
    float P=6.28318/300., a=(floor(A0/P)+.5)*P, E=(floor(el/P)+.5)*P; vec2 cell=vec2(floor(A0/P),floor(el/P)); float chk=mod(cell.x+cell.y,2.); vec3 w=vec3(sin(a)*cos(E),sin(E),cos(a)*cos(E)); float an=acos(clamp(dot(w,sd),-1.,1.));
    float t=clamp(E/1.15,0.,1.)*5.2, T=floor(t)+step(.35+.3*chk,fract(t)); vec3 r0=uInk[1], r1=uInk[0], r2=uInk[4]*.7, r3=uInk[3]*.28, r4=vec3(.012,.008,.05); c=T<.5?r0:T<1.5?r1:T<2.5?r2:T<3.5?r3:r4; c=mix(c,vec3(1.,.95,.85),step(.988,hash(cell))*smoothstep(1.4,2.6,t));
    float hy=dot(w,g), sun=step(an,.36); float gap=smoothstep(.10,-.34,hy); c=mix(c,mix(uInk[0]*1.1,lin(vec3(1.,.90,.25)),floor((hy+.36)*8.)/5.8),sun*step(gap*.62,fract(hy*17.)));
    vec2 q=vec2(mod(cell.x+floor(uTime*1.2),20.),mod(floor(E/P)-27.,14.)); float ro=floor((E/P-27.)/14.); if(ro>=0.&&ro<2.) c=mix(c,ink(ro*.2+.4),invader(vec2(q.x-4.,8.-q.y))*step(.36,an));
    for(int i=0;i<2;i++){ float o=float(i), bw=9.-2.*o, n=floor((cell.x+o*4.)/bw), h=(o>.5?4.:9.)+floor(hash(vec2(n,o+1.))*(o>.5?9.:14.)); float inb=step(cell.y,h); vec2 wi=vec2(mod(cell.x+o*4.,bw),mod(cell.y,3.)); vec3 b=mix(uInk[4]*.20,vec3(.012,.008,.05),o); float lit=step(.5,mod(wi.x,2.))*step(1.,wi.y)*step(wi.y,1.5)*step(.55,hash(cell+o*9.))*step(cell.y,h-1.5); c=mix(c,mix(b,mix(uInk[1],uInk[2],hash(cell+3.)),lit*(.35+.5*o)),inb); }
  } else if(uStyle==10){ // washi paper, a red sun, the mountain, and the sea standing up
    vec3 sky=mix(WASHI*1.05,lin(vec3(.93,.72,.55)),smoothstep(.30,.02,v.y)*.6); c=mix(sky,uInk[0]*.75,smoothstep(.42,.98,v.y)); c*=.97+.06*noise(vec2(A0*3.,v.y*160.));
    c=mix(c,uInk[1],smoothstep(.232,.229,ang)*(.90+.10*noise(f*60.)));
    for(int i=0;i<3;i++){ float o=float(i), y=.30+.17*o; float n=noise(dir*(2.2+o)+o*9.+uTime*.006)*.7+noise(dir*(6.+o)+o*4.)*.3, th=.045*smoothstep(.40,.72,n)*(1.+.25*o), d=abs(v.y-y-.025*sin(A0*3.+o*2.)); c=mix(c,WASHI*1.12,smoothstep(th,th-.004,d)*step(.005,th)); c=mix(c,uInk[0]*.35,(1.-smoothstep(.0015,.004,abs(d-th)))*step(.008,th)); }
    float mx=A0+.62; mx=abs(mx)>3.14159?mx-6.28318*sign(mx):mx; float x=abs(mx), h=.40/(1.+pow(x*2.9,1.35))-.055, s=v.y-h; vec3 mt=mix(uInk[0]*.62,mix(uInk[2],WASHI,.3),smoothstep(.02,.30,v.y)); float cap=v.y-(.235+.035*abs(fract(mx*13.)-.5)*2.+.02*sin(mx*41.)); mt=mix(mt,vec3(1.,.97,.90),smoothstep(-.002,.002,cap)); c=mix(c,mt,smoothstep(.001,-.001,s)); c=mix(c,uInk[0]*.28,(1.-smoothstep(.0015,.004,abs(s)))*step(x,1.6));
    for(int i=0;i<4;i++){ float o=float(i), N=8.+o*2., dirn=mod(o,2.)*2.-1.; // the sea: each crest leans over its own front and breaks into claws
      float U=((A0/6.28318+.5)*N+o*.37)*dirn+uTime*.012, lean=v.y*N*.30, u=U-lean, id=floor(u), t=fract(u), big=.55+.65*hash(vec2(mod(id*dirn,N),o)), sm=t<.70?pow(t/.70,2.4):pow((1.-t)/.30,.42), H=(.27-.058*o)*big*sm+.030-.007*o; H+=.010*abs(sin(u*31.))*smoothstep(.5,.7,t)*step(t,.96);
      float q=v.y-H, dep=-q; vec3 w=mix(uInk[0]*.80,uInk[2]*1.05,bar(dep*17.+t*2.2+.3*sin(t*9.))); w=mix(w,uInk[0]*.42,smoothstep(.05,.20,dep)); float foam=smoothstep(.40,.85,t)*.030*big+.004; w=mix(w,vec3(1.,.97,.90),smoothstep(foam+.002,foam-.002,dep+.010*abs(sin(u*39.)))); c=mix(c,w,smoothstep(.001,-.001,q)); c=mix(c,uInk[0]*.22,1.-smoothstep(.0010,.0030,abs(q))); }
  } else if(uStyle==11){ // the night, going round and round
    vec2 p=v.xz/(.46+up)*1.55; float glowy=0.; vec3 gl=vec3(0.);
    for(int i=0;i<9;i++){ float o=float(i); vec2 q=vec2(cos(o*2.4),sin(o*2.4))*(.35+.32*sqrt(o))*1.25+vec2(.2,.1); vec2 d=p-q; float r=length(d), z=.24+.20*hash(vec2(o,2.)), tw=(i<3?4.6:2.2)*exp(-r*r/(z*z*1.8))+uTime*.05*exp(-r/z); float cs=cos(tw), sn=sin(tw); p=q+vec2(cs*d.x-sn*d.y,sn*d.x+cs*d.y); float s=exp(-r*r/(z*z*.30)); glowy=max(glowy,s); gl+=mix(uInk[1],vec3(1.,.95,.75),smoothstep(.55,.9,s))*smoothstep(.10,.9,s); }
    float n=noise(vec2(p.x*1.1+p.y*.4,p.y*13.))*.55+noise(vec2(p.x*2.6,p.y*29.+5.))*.45, big=noise(p*1.1+3.); c=mix(uInk[0]*.32,mix(uInk[0]*1.1,uInk[4],smoothstep(.45,.85,big)),n); c=mix(c,uInk[2]*.7,smoothstep(.62,.9,noise(p*1.7+9.))*.6); c=mix(c,gl*(.55+.75*n),clamp(glowy*1.15,0.,1.));
    float ra=ang+.02*noise(vec2(az*3.,ang*30.)), rn=noise(vec2(az*4.+ang*12.,ang*46.-uTime*.15)); vec3 halo=mix(uInk[1],uInk[3],rn); c=mix(c,halo*(.55+.6*rn),smoothstep(.66,.18,ra)*.9); c=mix(c,vec3(1.,.90,.52),smoothstep(.165,.15,ra)); vec2 mo=f-vec2(.055,.035); c=mix(c,uInk[3]*.95,smoothstep(.125,.115,length(mo))*fr);
    for(int i=0;i<3;i++){ float o=float(i), h=.15-.05*o+(noise(dir*(2.+o*1.3)+o*5.)-.5)*.15; float s=noise(vec2(A0*9.+v.y*30.,v.y*110.+o*7.)); vec3 hill=mix(uInk[0]*(.42-.10*o),uInk[2]*(.55-.12*o),s); hill=mix(hill,uInk[1],step(.965,hash(floor(vec2(A0*60.,v.y*120.))))*step(1.,o)*.9); c=mix(c,hill,smoothstep(.002,-.002,v.y-h)); }
    float t=abs(fract(A0*1.4324+.15)-.5), id=floor(A0*1.4324+.15), hh=(.30+.34*hash(vec2(id,4.))), wd=.085*(1.-v.y/hh)*(1.+.35*sin(v.y*46.+id)); c=mix(c,mix(vec3(.006,.03,.035),uInk[2]*.42,noise(vec2(t*90.+v.y*16.,v.y*14.))),step(v.y,hh)*smoothstep(wd,wd-.012,t)*step(.45,hash(vec2(id,8.))));
  } else if(uStyle==12){ // the ball
    c=mix(uInk[2]*.10,vec3(.010,.004,.03),smoothstep(0.,.7,v.y)); float row=floor(el*9.), ce=cos((row+.5)/9.), N=floor(44.*ce)+1.; vec2 q=vec2((A0/6.28318+.5+uTime*.004*(mod(row,2.)*2.-1.))*N,el*9.), n=vec2(mod(floor(q.x),N),row); float r=length((fract(q)-.5-.3*(vec2(hash(n),hash(n+4.))-.5))*vec2(1.,1.)); c+=ink(hash(n+2.))*smoothstep(.17,.10,r)*step(.38,hash(n+8.))*(.35+.35*sin(hash(n)*40.+uTime*.5));
    float beam=0.; vec3 bc=vec3(0.); for(int i=0;i<3;i++){ float o=float(i), b=pow(.5+.5*sin(az*(5.+2.*o)+uTime*(.10+.05*o)*(mod(o,2.)*2.-1.)+o*2.),14.); bc+=ink(o*.3+.05+uTime*.01)*b; } c+=bc*exp(-max(ang-.40,0.)*1.25)*.75*smoothstep(.40,.44,ang);
    c=mix(c,vec3(.45,.42,.55),smoothstep(.006,.003,abs(f.x))*step(0.,f.y)*fr*step(.40,ang)); vec2 b=f/.40; float rr=length(b); if(rr<1.&&fr>.5){ float z=sqrt(1.-rr*rr), la=asin(clamp(b.y,-1.,1.)), lo=atan(b.x,z)+uTime*.10; float L=floor(la*7.), M=floor(44.*cos((L+.5)/7.))+1.; vec2 t=vec2(lo/6.28318*M,la*7.), i=vec2(mod(floor(t.x),M),L), k=abs(fract(t)-.5); float h=hash(i), s=.5+.5*sin(h*70.+uTime*.9+b.x*4.); vec3 m=mix(vec3(.07,.06,.13),mix(vec3(1.),ink(h*.6+.1),.5),s*s*(.35+.65*z)); m+=vec3(1.,.96,.9)*pow(s,26.)*1.6; m*=1.-.85*step(.43,max(k.x,k.y)); m*=.35+.75*smoothstep(-.6,.8,dot(vec3(b,z),normalize(vec3(-.4,.6,.7)))); c=mix(c,m,smoothstep(1.,.985,rr)); }
    c+=uInk[0]*.14*smoothstep(.75,.38,ang)*smoothstep(.39,.41,ang); vec2 bu=vec2((A0/6.28318+.5)*150.,v.y*24.); float br=length(fract(bu)-.5), rw=floor(bu.y); if(rw>=0.&&rw<3.) c=mix(c,ink(rw*.2+floor(bu.x*.0667)*.2)*(.55+.6*sin(uTime*.8+floor(bu.x)*.419+rw)*.5+.3),smoothstep(.36,.26,br));
  } else if(uStyle==13){ // the roof of the sea
    vec2 p=v.xz/(.22+up)*2.6; float roof=caust(p*.8,uTime*.5), wob=noise(p*1.2+uTime*.3); c=mix(lin(vec3(.02,.24,.34)),lin(vec3(.10,.62,.72)),smoothstep(-.05,.65,v.y)); c=mix(c,lin(vec3(.45,.95,.95)),smoothstep(.45,1.,v.y)*.55); c+=vec3(.55,.95,.90)*roof*smoothstep(.12,.7,v.y)*.55;
    float ra=ang+.05*(wob-.5)+.03*noise(vec2(az*3.,uTime*.4)); c=mix(c,vec3(1.,1.,.90),smoothstep(.20,.12,ra)); c+=vec3(.55,.85,.65)*exp(-max(ra-.12,0.)*3.6)*.6; float ray=noise(vec2(az*6.,uTime*.12))*.6+noise(vec2(az*17.,4.-uTime*.09))*.4; c+=vec3(.35,.70,.65)*smoothstep(.48,.85,ray)*exp(-ang*1.05)*.75;
    for(int i=0;i<3;i++){ float o=float(i), sp=(mod(o,2.)*2.-1.), N=46.+18.*o; vec2 q=vec2((A0/6.28318+.5)*N+uTime*.10*sp,(el*7.3+.6*sin(A0*3.+o*2.))*(1.+.4*o)), n=floor(q); float on=step(.60,noise(vec2(cos(A0),sin(A0))*2.6+o*7.+vec2(uTime*.02*sp,el*3.)))*step(.35,hash(vec2(mod(n.x,N),n.y)+o))*smoothstep(.10,.18,v.y); vec2 w=(fract(q)-.5)*vec2(sp,1.); w.y+=.05*sin(uTime*2.+n.x*2.); float body=length(w*vec2(1.,2.6)-vec2(.05,0.)), tail=step(w.x,-.20)*step(-.36,w.x)*step(abs(w.y),(-.18-w.x)*.95); float fish=max(smoothstep(.27,.24,body),tail); c=mix(c,mix(ink(o*.3+.05),vec3(.01,.12,.18),.35+.2*o),fish*on*.9); }
    float wa=mod(A0+uTime*.018+3.14159,6.28318)-3.14159, wx=wa*3.2, wy=(el-.60)*3.4; float r=length(vec2(wx*.62,(wy+.06*wx*wx)*2.3)); float fl=step(abs(wy-.12-.5*(abs(wx+1.55)-.30)*step(0.,abs(wx+1.55))),.09*(1.-abs(wx+1.6)/.42)); c=mix(c,lin(vec3(.03,.22,.34)),max(smoothstep(1.,.96,r),fl*step(abs(wx+1.6),.42))*.80);
    for(int i=0;i<2;i++){ float o=float(i), u=(A0/6.28318+.5)*(34.+15.*o), id=floor(u), h=.10+.40*hash(vec2(id,o+3.))*(1.-.35*o); float x=fract(u)-.5+.22*sin(v.y*15.+uTime*.6+id*2.)*smoothstep(0.,.3,v.y), wd=.13*(1.-v.y/h)*(1.+.5*sin(v.y*70.+id)); c=mix(c,mix(lin(vec3(.0,.22,.24)),uInk[2]*.35,o),step(v.y,h)*smoothstep(wd,wd-.03,abs(x))*.92); }
  } else if(uStyle==14){ // the drawing the world was built from
    c=SHEET*(.95+.35*smoothstep(1.4,.2,ang))*(.94+.12*noise(vec2(A0*40.,el*60.))); float w=.0016; vec2 q=vec2(A0/6.28318+.5,el/6.28318); vec2 mi=abs(fract(q*144.)-.5), ma=abs(fract(q*24.)-.5); c=mix(c,PENCIL,.16*smoothstep(.46,.49,max(mi.x,mi.y))); c=mix(c,PENCIL,.38*smoothstep(.488,.496,max(ma.x,ma.y)));
    float l=0.; for(int i=0;i<4;i++){ float r=.14+.12*float(i); l=max(l,(1.-smoothstep(w,w*2.4,abs(ang-r)))*(i==2?step(.4,fract(az*9.549)):1.)); } l=max(l,(1.-smoothstep(w,w*2.4,min(abs(f.x),abs(f.y))))*step(ang,.62)*fr*step(.3,fract(ang*26.))); l=max(l,step(.5,ang)*step(ang,.50+.028*(1.+step(.9,fract(az*1.9099+.05))))*smoothstep(.06,.03,abs(fract(az*11.459)-.5))); c=mix(c,vec3(1.,.90,.62),smoothstep(.142,.138,ang)*.55);
    for(int i=0;i<5;i++){ float o=float(i), z=.13+.10*hash(vec2(o,1.)); vec3 D=normalize(vec3(cos(o*1.4+2.2),.42+.30*hash(vec2(o,5.)),sin(o*1.4+2.2))), X=normalize(cross(D,vec3(0,1,0))), Y=cross(X,D); vec2 u=vec2(dot(v,X),dot(v,Y))/z; float r=length(u), a=atan(u.y,u.x)+uTime*.12*(mod(o,2.)*2.-1.), T=floor(10.+6.*hash(vec2(o,3.))), tooth=1.+.11*smoothstep(-.35,.35,sin(a*T)); float ww=.012/z*.16; float on=step(0.,dot(v,D)); l=max(l,on*(1.-smoothstep(ww,ww*2.2,abs(r-tooth)))); l=max(l,on*(1.-smoothstep(ww,ww*2.,abs(r-.72)))); l=max(l,on*(1.-smoothstep(ww,ww*2.,abs(r-.22)))); l=max(l,on*(1.-smoothstep(ww,ww*2.,abs(sin(a*2.5))*r*.4))*step(.22,r)*step(r,.72)); }
    float N=52., bx=q.x*N, id=floor(bx), h=.05+.15*hash(vec2(mod(id,N),6.)), h2=.05+.15*hash(vec2(mod(id-1.,N),6.)), t=fract(bx); l=max(l,1.-smoothstep(w,w*2.4,abs(v.y-h))); l=max(l,step(t,.035)*step(v.y,max(h,h2))); l=max(l,.55*step(v.y,h)*step(.86,abs(fract(t*4.)-.5)*2.)*step(.5,hash(vec2(id,9.)))); l=max(l,.55*step(v.y,h)*step(.80,abs(fract(v.y*40.)-.5)*2.)*step(.35,hash(vec2(id,2.)))); c=mix(c,PENCIL,clamp(l,0.,1.)*.92);
  } else { // a blanket the size of the sky
    vec2 st=vec2((A0/6.28318+.5)*216.,el*42.); float fx=fract(st.x)-.5, yy=st.y-abs(fx)*.95, sh=(.42+.58*pow(max(sin(fract(yy)*3.1416),0.),.55))*(.45+.55*smoothstep(0.,.13,abs(fx)))*(.5+.5*smoothstep(.5,.36,abs(fx)))*1.28; vec2 n=vec2(floor(st.x),floor(yy)); float t=n.y/60.; vec3 cream=lin(vec3(.98,.92,.80)); c=mix(mix(uInk[1],uInk[0],.25),mix(uInk[2],uInk[4],smoothstep(.45,.95,t)),smoothstep(.05,.42,t)); c=mix(c,c*.86,step(.5,fract(n.y*.125)));
    float rw=mod(n.y-6.,24.); vec2 m=vec2(mod(n.x,18.)-8.5,rw-10.); float x=abs(m.x), y=abs(m.y), fl=max(max(step(x,.6)*step(y,7.),step(y,.6)*step(x,7.)),max(step(abs(x-y),.6)*step(x,5.6),step(abs(x+y-5.),.6)*step(1.,min(x,y)))); c=mix(c,cream,fl*step(n.y,56.)); c=mix(c,uInk[0],step(abs(rw-21.-abs(mod(n.x,6.)-3.)*.6),.6)*step(n.y,56.)); c*=sh;
    float R=ang; c*=1.-.35*smoothstep(.52,.42,R); if(R<.43){ vec2 b=f/.42; float z=sqrt(max(0.,1.-dot(b,b))); vec3 P=vec3(b,z); float w=0.; vec3 yarn=uInk[1]; for(int i=0;i<4;i++){ float o=float(i); vec3 ax=normalize(vec3(sin(o*2.1),cos(o*1.7),sin(o*3.3+1.))); float d=dot(P,ax), on=step(abs(d-.10*o+.12),.40-.05*o); if(on>.5){ w=.5+.5*sin(d*66.+o); yarn=mix(uInk[1],uInk[0],.18*o); w*=.55+.45*smoothstep(.40-.05*o,.33-.05*o,abs(d-.10*o+.12)); } else if(i==0) w=.5+.5*sin(dot(P,vec3(.6,.8,0.))*60.); } vec3 ball=yarn*(.40+.75*pow(w,.6))*(.55+.60*z); c=mix(c,ball,smoothstep(.43,.42,R)); }
    float tl=abs(f.x-.30-.07*sin(f.y*13.)); c=mix(c,uInk[1]*(.55+.5*sin(f.y*160.+f.x*90.)*.5+.3),smoothstep(.013,.009,tl)*fr*step(f.y,-.22));
  }
  return c;
}
`;

/** The last pass over the whole picture. In: u (this pixel), px (line weight), now. */
export const SKIN_POST = /* glsl */`
  if(uStyle==8){ vec2 o=uPx*px*vec2(-5.,6.)/uRect.zw; float m=zi(u), n=zi(u+o), sh=smoothstep(.04,.22,(n-m)/max(n,1e-6))*smoothstep(.0012,.005,n); float close=smoothstep(.008,.026,max(m,n)); col*=1.-mix(.40,.08,close)*sh; col=mix(col,vec3(1.,.97,.90),edge(u,1.2*px)*mix(.80,.22,close)); vec2 g=vU*uRect.zw/uPx/px; col*=.965+.07*noise(g*.55); }
  else if(uStyle==9){ vec2 cell=3.2*px*uPx/uRect.zw, n=floor(vU/cell), q=(n+.5)*cell; col=max(texture2D(tNow,at(q)).rgb,0.); col=mix(vec3(dot(col,vec3(.3,.6,.1))),col,1.3); float e=0.; { vec2 p=cell; float m=zi(q), l1=zi(q-vec2(p.x,0.)), r1=zi(q+vec2(p.x,0.)), d1=zi(q-vec2(0.,p.y)), t1=zi(q+vec2(0.,p.y)); float hi=max(m,max(max(l1,r1),max(d1,t1))); e=smoothstep(.10,.20,(abs(l1+r1-2.*m)+abs(d1+t1-2.*m))/max(hi,1e-6))*smoothstep(.0014,.006,hi); }
    vec3 s=pow(min(col,1.),vec3(.4545)); vec2 b=mod(n,2.); float dt=(b.x<.5?(b.y<.5?0.:.75):(b.y<.5?.5:.25))-.375; s=floor(s*6.+.5+dt*.55)/6.; col=pow(max(s,0.),vec3(2.2)); col=mix(col,vec3(.008,.004,.03),e*.75); vec2 k=fract(vU/cell); col*=1.-.10*step(.72,k.y); }
  else if(uStyle==10){ col=max(col,0.); float g=pow(max(dot(col,vec3(.3,.6,.1)),1e-4),.4545), t=g*6., b=floor(t), gq=(b+smoothstep(.35,.65,fract(t)))/6.; col*=pow(max(mix(gq,g,.35),.05)/g,2.2); col=mix(col,vec3(.010,.022,.060),edge(u,1.7*px)*.92); vec2 q=vU*uRect.zw/uPx/px; float fib=noise(q*vec2(.05,.8))*.5+noise(q*vec2(.6,.04))*.5; col=mix(col,col*vec3(1.06,.97,.80),.8)*(.93+.14*fib); col+=vec3(.020,.015,.008); }
  else if(uStyle==11){ // a brush cannot paint anything smaller than itself: each pixel takes the calmest of the four corners around it
    vec2 q=uPx*px*1.5/uRect.zw; vec3 bestc=col; float bv=1e3; for(int k=0;k<4;k++){ vec2 s=vec2(k==0||k==2?-1.:1.,k<2?-1.:1.); vec3 m=vec3(0.); float a=0., b=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i==1||i==3?2.:.6,i>=2?2.:.6)*s; vec3 t=texture2D(tNow,at(u+o*q)).rgb; float L=dot(t,vec3(.3,.6,.1)); m+=t; a+=L; b+=L*L; } m*=.25; a*=.25; b=b*.25-a*a; if(b<bv){ bv=b; bestc=m; } } float L0=dot(bestc,vec3(.3,.6,.1)); col=mix(vec3(L0),bestc,1.28);
    float r=dot(texture2D(tNow,at(u+q*vec2(1.,-1.))).rgb-texture2D(tNow,at(u-q*vec2(1.,-1.))).rgb,vec3(.3,.6,.1)); col*=1.+clamp(r*1.1/(L0+.12),-.28,.28); col=mix(col,vec3(.008,.014,.05),edge(u,1.5*px)*.55); }
  else if(uStyle==12){ col+=halo(u,5.*px,.55)*.8; vec3 st=vec3(0.); for(int i=1;i<5;i++){ float o=float(i)*4.*px; vec2 q=uPx*o/uRect.zw; float w=1./(1.+float(i)); st+=(max(texture2D(tNow,at(u+vec2(q.x,0.))).rgb-.95,0.)+max(texture2D(tNow,at(u-vec2(q.x,0.))).rgb-.95,0.)+max(texture2D(tNow,at(u+vec2(0.,q.y))).rgb-.95,0.)+max(texture2D(tNow,at(u-vec2(0.,q.y))).rgb-.95,0.))*w; } col+=st*.35; col=mix(col,vec3(.01,.004,.03),edge(u,.9*px)*.6); col*=1.-.30*smoothstep(.42,.8,length(c)); }
  else if(uStyle==13){ float m=zi(u), fd=smoothstep(.006,.0005,m); col=mix(col,col*vec3(.55,.96,1.02)+vec3(.0,.012,.018),.65); col=mix(col,vec3(.02,.22,.30)+col*.5,fd*.25*step(1e-5,m)); float ray=noise(vec2((c.x+c.y*.35)*7.+uTime*.10,uTime*.08))*.6+noise(vec2((c.x+c.y*.35)*17.-uTime*.07,3.))*.4; col+=vec3(.10,.26,.26)*smoothstep(.50,.90,ray)*smoothstep(-.25,.5,c.y)*.55; col=mix(col,vec3(.0,.03,.05),edge(u,1.1*px)*.65); col+=halo(u,4.*px,.6)*.35; col*=1.-.32*smoothstep(.38,.8,length(c)); }
  else if(uStyle==14){ float L=dot(max(col,0.),vec3(.3,.6,.1)), mx=max(col.r,max(col.g,col.b)), mn=min(col.r,min(col.g,col.b)), keepc=smoothstep(.10,.55,mx-mn)*step(col.b*.8,max(col.r,col.g)); vec3 b=mix(SHEET*(.55+1.6*L),PENCIL,smoothstep(.45,1.1,L)*.85); col=mix(b,col*.95,.12+.72*keepc); vec2 q=vU*uRect.zw/uPx/px; float ha=smoothstep(.62,.80,abs(fract((q.x+q.y)*.16)-.5)*2.); col=mix(col,PENCIL*.55,ha*smoothstep(.055,.0,L)*.22); col=mix(col,vec3(.93,.98,1.),edge(u,1.25*px)*.95); }
  else if(uStyle==15){ col=mix(col,(texture2D(tNow,at(u+uPx*px*vec2(1.2,.6)/uRect.zw)).rgb+texture2D(tNow,at(u-uPx*px*vec2(1.2,.6)/uRect.zw)).rgb)*.5,.4); col+=halo(u,5.*px,.45)*.35; col=mix(col,col*.35,edge(u,1.4*px)*.6); col*=vec3(1.04,1.,.94); }
`;
