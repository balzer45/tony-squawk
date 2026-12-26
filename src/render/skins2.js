// The five styles that came with new worlds of their own: 9 cave painting (Dawn Canyon), 16 watercolour (Giant Garden), 17 cut crystal (Crystal Deep), 18 gilded tile (Lantern Bazaar), 19 art deco (Gilded Heights).
// skins.js hands over to these. Same rules as there: patterns fade before they could shimmer, colours drift, nothing flashes, and the road stays the calmest thing in the picture.

export const FRESH_LIB = /* glsl */`
// A face of a cut stone. x: light on it, y: which one, z: how far to its edge.
vec3 facet(vec2 p){ vec2 q=vec2(p.x+p.y*.57735,p.y*1.1547), n=floor(q), f=fract(q); float up=step(1.,f.x+f.y), e=up<.5?min(min(f.x,f.y),1.-f.x-f.y):min(min(1.-f.x,1.-f.y),f.x+f.y-1.), id=hash(n+up*37.); return vec3(.62+.76*id,id,e); }
// Two squares laid over each other, corner over side: how far from the middle of such a star.
float khatam(vec2 p){ vec2 q=abs(fract(p)-.5); return min(max(q.x,q.y),(q.x+q.y)*.7071); }
// Wet paint that dried: x its tone in steps, y the darker rim where the colour gathered.
vec2 washes(float n,float k){ float x=n*k, f=fract(x), a=fwidth(x)+.002; return vec2((floor(x)+smoothstep(0.,.10+a,f))/k,smoothstep(.0,a,f)*smoothstep(.16+a,.03,f)); }
// One beast from the wall of a cave, walking to the right, about 1.6 wide. kind 0: tusks and a hump, 1: horns, 2: one of us.
float beast(vec2 q,float kind,float t){ float leg=0.; for(int i=0;i<4;i++){ float x=-.42+.26*float(i)+(kind>1.5?.12:0.), sw=.10*sin(t+float(i)*1.9)*clamp(-q.y*2.,0.,1.); leg=max(leg,step(abs(q.x-x-sw),.050-.012*step(q.y,-.35))*step(q.y,-.05)*step(-.56,q.y)*(kind>1.5?step(abs(float(i)-1.5),.6):1.)); }
  vec2 b=q-vec2(-.03,.06); float body=step(length(b*vec2(1.55,2.6-.5*step(kind,.5))),1.), top=step(length((q-vec2(.20,.24))*vec2(2.7,3.1)),1.)*step(kind,.5);
  if(kind>1.5){ body=step(length((q-vec2(0.,.05))*vec2(2.6,4.2)),1.); float n=step(abs(q.x-.34-.10*sin((q.y-.1)*7.)),.045)*step(.05,q.y)*step(q.y,.60); return max(max(body,leg),max(n,max(step(length((q-vec2(.38,.62))*vec2(1.,1.2)),.085),step(abs(q.y-.60+(q.x-.42)*.8),.035)*step(.42,q.x)*step(q.x,.56)))); }
  vec2 e=q-vec2(.68,.14); float head=step(length(e*vec2(3.8,3.2)),1.), arc=abs(length(q-vec2(.92,kind<.5?.10:.42))-.21); float horn=step(arc,.026)*(kind<.5?step(q.y,.06):step(q.y,.44)*step(q.x,1.)*step(.30,q.y)); float trunk=kind<.5?step(abs(q.x-.90-.05*sin(q.y*9.)),.034)*step(q.y,.1)*step(-.42,q.y):0.; return max(max(max(body,leg),max(top,head)),max(horn,trunk)); }
const vec3 COAL=vec3(.020,.012,.010), KAOLIN=vec3(.86,.76,.58), SHEETW=vec3(.90,.88,.80), GILT=vec3(.92,.56,.14), GROUT=vec3(.62,.44,.24), LACQ=vec3(.006,.010,.013);
`;

export const FRESH_TRACK = /* glsl */`
void freshRoad(int k, float s, float d, float h, float y, vec3 A, vec3 B, vec3 deep, float far, inout vec3 c, inout float glow){
  bool road=k==0||k==3; vec2 p=vec2(d,s*.2);
  if(k==6){ float m=step(.5,fract(s*.05)); vec3 a=uInk[0], b=uInk[3]; glow=.7;
    if(uStyle==9){ a=uInk[0]*1.1; b=KAOLIN*1.05; } else if(uStyle==16){ a=uInk[0]*1.05; b=vec3(1.,.98,.92); } else if(uStyle==17){ a=uInk[1]*1.1; b=uInk[2]; } else if(uStyle==18){ a=uInk[0]*1.2; b=uInk[1]*1.15; } else { a=GILT*1.25; b=vec3(.02,.05,.045); }
    c=mix(b,a,m); if(uStyle==17) c*=mix(1.,facet(vec2(d*1.5,s*.5)).x,far); if(uStyle==9||uStyle==16) c*=.86+.28*noise(vec2(d*2.,s*.6))*far+.14*(1.-far); return; }
  if(k==7){
    if(uStyle==9){ float n=fbm(vec2(s*.06,y*.7)); c=mix(lin(vec3(.70,.44,.26)),lin(vec3(.88,.64,.40)),n); c=mix(c,c*.6,wire(y*.8+.5*n+.2*sin(s*.05),.10)*far); vec2 q=vec2(mod(s,15.)/2.7-2.7,(y-1.15)/1.05); float id=floor(s/15.); c=mix(c,hash(vec2(id,2.))>.5?uInk[0]*.75:COAL*3.,beast(q,floor(hash(vec2(id,7.))*3.),1.+id)*far*.85); glow=.2; }
    else if(uStyle==16){ float n=fbm(vec2(s*.05,y*.45)); vec2 w=washes(n+.1*y,5.); c=mix(ink(floor(s*.02)*.2+.1),vec3(1.,.98,.93),.30+.45*w.x); c*=1.-.30*w.y*far; glow=.42; }
    else if(uStyle==17){ vec3 f=facet(vec2(s*.28,y*.7)); c=ink(f.y*.5+floor(s*.025)*.2)*f.x*.75; c+=vec3(.9,.95,1.)*(1.-smoothstep(.0,.07,f.z))*.35*far; glow=.55; }
    else if(uStyle==18){ vec2 q=vec2(s*.30,y*.60); float r=khatam(q); vec2 n=floor(q); c=mix(uInk[0]*.75,uInk[2],hash(n)); c=mix(c,uInk[1]*1.1,step(r,.17)); c=mix(c,uInk[4],step(r,.07)); c=mix(c,GILT*.9,(smoothstep(.36,.38,r)*(1.-smoothstep(.42,.44,r)))*far); glow=.35; }
    else { float a=abs(fract(s*.055)-.5)*2.; c=LACQ*2.+uInk[1]*.12; float ch=wire(y*1.3+a*2.4,.22); c=mix(c,GILT,ch*.9*mix(.35,1.,far)); c=mix(c,GILT*1.2,step(.93,fract(y*.5))*.8); glow=.55; }
    return; }
  if(uStyle==9){ // trodden clay with charcoal rubbed into it
    float n=fbm(vec2(d*.35,s*.045)), m=noise(vec2(d*1.8,s*.30)); if(k==0){ c=mix(deep*.75,deep*1.75,n); c=mix(c,uInk[4]*.40,smoothstep(.62,.9,n)*.45); c*=.92+.16*m*far; float e=h-abs(d); c=mix(c,KAOLIN*.75,step(1.1,e)*step(e,1.45)*smoothstep(.25,.45,noise(vec2(s*.5,3.)))*.8); }
    else c=mix(A,B,.25+.55*n)*(.90+.2*m*far); glow=.12; }
  else if(uStyle==16){ // a wet brush pulled along the road
    float n=fbm(vec2(d*.22+.4*sin(s*.02),s*.028)); vec2 w=washes(n,k==0?4.:5.); if(k==0){ c=mix(deep*.85,deep*1.7,w.x); c=mix(c,ink(s*.0015)*.5,.10); c*=1.-.22*w.y*far; float e=h-abs(d); c=mix(c,SHEETW,step(1.1,e)*step(e,1.4)*.55); } else { c=mix(A,B,.35+.5*w.x); c=mix(c,SHEETW,.16); c*=1.-.25*w.y*far; } glow=.20; }
  else if(uStyle==17){ // dark glass, cut along the way you run
    vec3 f=facet(vec2(d*.30,s*.045)); if(k==0){ c=deep*(.65+.95*f.y); c=mix(c,ink(f.y*.4+.5)*.35,.30*f.y); c+=ink(s*.002)*.16*(1.-smoothstep(0.,.05,f.z))*far; } else c=mix(A,B,.2+.7*f.y)*(1.-.3*(1.-smoothstep(0.,.05,f.z))*far); glow=.30; }
  else if(uStyle==18){ // long paving with a runner of stars down the middle
    if(k==0){ vec2 q=vec2(d*.45+.5,s*.10); vec2 n=floor(vec2(q.x+.5*mod(floor(q.y),2.),q.y)); c=deep*(.85+.5*mix(.5,hash(n),far)); float r=khatam(vec2(d*.20+.5,s*.05)); float mid=1.-smoothstep(2.4,2.6,abs(d)); c=mix(c,uInk[0]*.42,mid*.55); c=mix(c,uInk[1]*.55,mid*step(r,.20)*mix(.4,.8,far)); float e=h-abs(d); c=mix(c,GILT*.75,step(1.1,e)*step(e,1.5)); }
    else { vec2 q=vec2(d*.5,s*.08); float r=khatam(q); c=mix(A,B,.3+.4*mix(.5,step(r,.27),far)); } glow=.16; }
  else { // black lacquer with gold drawn into it
    if(k==0){ c=deep*(.8+.5*noise(vec2(d*.5,s*.02))); float a=abs(d); c=mix(c,GILT*.8,(1.-smoothstep(.06,.06+fwidth(d)*1.5,abs(a-(h-1.4))))); c=mix(c,GILT*.55,(1.-smoothstep(.04,.04+fwidth(d)*1.5,abs(a-(h-2.1))))*.8); float v=wire(s*.035+a*.10,.030)*step(a,h*.45); c=mix(c,uInk[1]*.55+GILT*.10,v*far*.8); glow=.34; }
    else { float v=bar(d*.35+abs(fract(s*.03)-.5)*2.); c=mix(A,B,.30+.35*mix(.5,v,far)); glow=.18; } }
}
`;

export const FRESH_GROUND = /* glsl */`
void freshGround(vec2 w, float dist, float near, inout vec3 c, inout float glow){
  float far=1.-smoothstep(160.,420.,dist);
  if(uStyle==9){ float n=fbm(w*.010), m=fbm(w*.045+4.); vec3 a=lin(vec3(.80,.52,.29)), b=lin(vec3(.93,.72,.46)); c=mix(a,b,smoothstep(.3,.7,n)); c=mix(c,uInk[0]*.75,smoothstep(.56,.70,m)*.45); c*=1.-.34*wire(n*13.+.5*m,.07)*far; vec3 t=pane(w*.05); c*=1.-.35*lead(t.x,.02)*near*step(.45,n);
    vec2 q=w/46., id=floor(q); vec2 f=(fract(q)-.5)*3.6; float a0=floor(hash(id)*4.)*1.5708, cs=cos(a0), sn=sin(a0); f=vec2(cs*f.x-sn*f.y,sn*f.x+cs*f.y); c=mix(c,hash(id+3.)>.5?COAL*4.:KAOLIN,beast(f,floor(hash(id+9.)*3.),hash(id)*6.)*step(.62,hash(id+5.))*.6*far); glow=.12; }
  else if(uStyle==16){ float n=fbm(w*.016), m=fbm(w*.006+8.); vec2 a=washes(n,6.); vec3 g=mix(uInk[2],uInk[1],smoothstep(.45,.75,m)*.6); g=mix(g,uInk[3],smoothstep(.55,.35,m)*.35); c=mix(g*.75,mix(g,SHEETW,.62),a.x); c*=1.-.22*a.y*far; vec2 q=w*.055, id=floor(q); float fl=flower(q,5.,hash(id)*6.), on=step(.66,hash(id+4.))*near; float r=length(fract(q)-.5); c=mix(c,mix(ink(hash(id)*.8),vec3(1.),.25+.35*r),on*smoothstep(.03,-.05,fl)); c=mix(c,uInk[1],on*smoothstep(.09,.06,r)); glow=.20; }
  else if(uStyle==17){ vec3 f=facet(w*.045), g=facet(w*.013+7.); float v=smoothstep(.45,.62,fbm(w*.008)); vec3 r=mix(vec3(.030,.018,.085),ink(g.y*.6+.05)*.42,v); c=r*(.55+.9*f.y); c+=ink(g.y*.6+.3)*(1.-smoothstep(0.,.05,f.z))*.24*v*near; float vein=wire(fbm(w*.012)*6.,.05); c=mix(c,uInk[2]*.8,vein*.55*far); glow=.42; }
  else if(uStyle==18){ float n=fbm(w*.007), dune=sin(w.x*.05+w.y*.022+5.*n); vec3 sand=mix(lin(vec3(.88,.62,.36)),lin(vec3(.98,.82,.56)),.5+.5*dune*far); sand*=1.-.10*bar((w.x*.4+w.y*.9)*.10+3.*n)*near; float sq=smoothstep(.505,.515,n); vec2 q=w*.050, id=floor(q); float r=khatam(q), big=khatam(w*.0125+.5); vec3 t=mix(uInk[2]*.8,uInk[0]*.85,step(.5,hash(floor(w*.0125+.5)))); t=mix(t,uInk[4],step(r,.27)*mix(.3,1.,far)); t=mix(t,hash(id)>.5?uInk[3]:uInk[1],step(r,.15)*mix(.3,1.,far)); t=mix(t,GILT*.9,step(big,.33)*step(.30,big)); c=mix(sand,t,sq); c=mix(c,GILT,(1.-smoothstep(.003,.004+fwidth(n),abs(n-.51)))*far); glow=.14; }
  else { vec2 q=w*.022; float n=hash(floor(q*.5)); vec2 e=scales(q); c=mix(LACQ*1.5,uInk[1]*.22,.35+.65*n); float l=max(wire(e.x*4.,.16),smoothstep(.93,.98,e.x)); c=mix(c,GILT*.62,l*far*.85); vec2 b=abs(fract(w/92.)-.5); float st=step(.462,max(b.x,b.y)); c=mix(c,vec3(.012,.014,.018),st); c=mix(c,vec3(1.,.72,.34)*.75,st*step(.4,fract((b.x>b.y?w.y:w.x)*.10))*step(.480,max(b.x,b.y))*step(max(b.x,b.y),.484)*far); glow=.36; }
}
`;

export const FRESH_PROP = /* glsl */`
void freshProp(vec3 L, float an, float b, float vid, float sh, float sc, inout vec3 c, inout float glow){
  float id=floor(b), f=fract(b);
  if(uStyle==9){ float n=noise(vec2(an*2.,L.y*sc*4.))*.6+noise(vec2(an*5.,L.y*sc*11.+vid*9.))*.4; c=ink(vid+sh); c*=.72+.55*n; c=mix(c,KAOLIN,wire(L.y*sc*1.6+.3*sin(an*3.),.10)*.6); glow=.12; }
  else if(uStyle==16){ float n=noise(vec2(an*1.4+vid*5.,L.y*sc*2.2))*.6+noise(vec2(an*4.,L.y*sc*6.))*.4; vec2 w=washes(n,4.); c=ink(vid+sh+.06*w.x); c=mix(c*.85,mix(c,SHEETW,.60),w.x); c*=1.-.25*w.y; glow=.24; }
  else if(uStyle==17){ vec3 q=facet(vec2(an*1.2732,L.y*sc*1.5)); c=ink(q.y*.35+vid+sh)*(.45+.95*q.y); c+=vec3(.8,.9,1.)*(1.-smoothstep(0.,.06,q.z))*.30; glow=.60; }
  else if(uStyle==18){ vec2 q=vec2(an*1.2732,L.y*sc*2.); float r=khatam(q); c=ink(floor(q.y*.34)*.2+vid+sh); c=mix(c,uInk[4],step(r,.28)); c=mix(c,ink(floor(q.y*.34)*.2+vid+sh+.4),step(r,.16)); c=mix(c,GILT,wire(L.y*sc*.68,.07)); glow=.18; }
  else { float a=abs(fract(an*1.2732)-.5)*2.; vec3 g=ink(vid*.4+sh); c=mix(LACQ*3.,g*.40,.5+.5*step(.5,fract(id*.5))); c=mix(c,GILT,wire(L.y*sc*3.+a*.9,.13)); glow=.40; }
}
`;

export const FRESH_WONDER = /* glsl */`
void freshWonder(int k, vec2 q, float far, inout vec3 c, inout float glow){
  if(uStyle==9){ float n=fbm(q*.8); c*=.70+.62*n; c=mix(c,COAL*3.,wire(n*7.,.07)*.45*far); glow=min(glow,.35); }
  else if(uStyle==16){ float n=fbm(q*.42+3.); vec2 w=washes(n,5.); c=mix(c*.86,mix(c,SHEETW,.52),w.x); c*=1.-.24*w.y*far; glow=clamp(glow,.18,.5); }
  else if(uStyle==17){ vec3 f=facet(q*.7); c=mix(c,ink(f.y*.5+.1),.22)*(.55+.80*f.y); c+=vec3(.85,.92,1.)*(1.-smoothstep(0.,.05,f.z))*.28*far; glow=max(glow,.36); }
  else if(uStyle==18){ float r=khatam(q*.6); c*=.92; c=mix(c,mix(c,uInk[4],.65),step(r,.27)*mix(.4,1.,far)); c=mix(c,GILT,smoothstep(.355,.365,r)*(1.-smoothstep(.40,.41,r))*.8*far); glow=min(glow,.5); }
  else { float a=abs(fract(q.x*.5)-.5)*2.; c*=.62; c=mix(c,GILT*1.05,wire(q.y+a*.8,.08)*.75*mix(.4,1.,far)); glow=max(glow,.30); }
}
`;

export const FRESH_SKY = /* glsl */`
vec3 freshSky(vec3 v, float ang, float az, vec3 sd, vec3 e, vec3 g){
  float up=clamp(v.y,0.,1.), el=asin(clamp(v.y,-1.,1.)), A0=atan(v.x,v.z); vec2 dir=v.xz/max(length(v.xz),.02), f=vec2(dot(v,e),dot(v,g)); float fr=step(0.,dot(v,sd)); vec3 c=vec3(0.);
  if(uStyle==9){ // the wall of a cave by firelight, with everybody who ever ran here painted on it
    vec2 p=v.xz/(.5+up)*1.4; float n=fbm(p*1.7), m=fbm(p*4.+n*2.); c=mix(lin(vec3(.93,.66,.38)),lin(vec3(.52,.25,.14)),smoothstep(.05,.95,v.y)); c*=.74+.55*n; c=mix(c,c*.55,wire(n*6.+.3*m,.05)*.55); c*=.90+.10*sin(uTime*.7+n*6.);
    c+=uInk[1]*.55*exp(-ang*1.7); float rr=ang*26.-az*.95493*.5; c=mix(c,uInk[0]*.95,step(ang,.27)*smoothstep(.30,.24,abs(fract(ang*13.+az*.15915)-.5))); c=mix(c,uInk[0]*.9,step(.31,ang)*step(ang,.31+.10*step(.45,fract(az*2.8648)))*smoothstep(.20,.12,abs(fract(az*2.8648+.27)-.5)));
    for(int i=0;i<3;i++){ float o=float(i), N=11.+3.*o, dr=mod(o,2.)*2.-1., u=(A0/6.28318+.5)*N+dr*uTime*(.030+.008*o), id=mod(floor(u),N), hh=.115+.035*o; vec2 q=vec2((fract(u)-.5)*2.3*dr*-1.,(el-(.30+.235*o)-.018*sin(id*4.+uTime*.8))/hh*.62); float on=step(.22,hash(vec2(id,o+2.))), k=floor(hash(vec2(id,o+6.))*3.); float s=beast(q,k,uTime*1.1+id*3.); c=mix(c,(k<.5?uInk[0]*.62:k<1.5?COAL*4.:KAOLIN*.95)*(.80+.4*m),s*on*.88*smoothstep(.28,.36,ang)); }
    for(int i=0;i<4;i++){ float o=float(i), h=.17-.045*o+.10*smoothstep(.46,.52,noise(dir*(2.4+o*.8)+o*7.))*(1.-.18*o)+.012*noise(dir*(20.+o*9.)); float s=v.y-h; vec3 r=mix(lin(vec3(.86,.52,.30)),lin(vec3(.40,.17,.10)),o*.26)*(.86+.22*bar(v.y*(34.+o*6.)+noise(dir*5.))); c=mix(c,r,smoothstep(.0015,-.0015,s)); }
  } else if(uStyle==16){ // paper, water and not much paint
    float n=fbm(vec2(dir*2.2+up*2.)+uTime*.006), m=fbm(v.xz/(.4+up)*1.3+vec2(uTime*.008,0.)); vec2 w=washes(m,6.); c=mix(SHEETW*1.06,mix(uInk[3],vec3(.75,.88,1.),.35),smoothstep(.10,.95,v.y+.35*(n-.5))*.85); c=mix(c,SHEETW*1.08,smoothstep(.50,.66,w.x)*.80); c*=1.-.09*w.y;
    float ra=ang+.035*(noise(vec2(az*2.,3.))-.5)+.012*noise(vec2(az*9.,1.)); c=mix(c,mix(uInk[1],vec3(1.,.95,.75),.25)*1.1,smoothstep(.232,.225,ra)*(.72+.28*smoothstep(.0,.21,ra))); c=mix(c,uInk[1],smoothstep(.62,.23,ra)*.22); c=mix(c,uInk[0],smoothstep(.95,.35,ang)*.12);
    for(int i=0;i<4;i++){ float o=float(i), h=.245-.058*o+(noise(dir*(2.+o*.9)+o*5.)-.5)*.17; float s=v.y-h; vec3 hill=mix(mix(uInk[2],uInk[3],.75-.25*o),SHEETW,.62-.14*o); hill=mix(hill,hill*.78,smoothstep(-.018,-.002,s)); c=mix(c,hill,smoothstep(.002,-.003,s)*.90); }
    for(int i=0;i<2;i++){ float o=float(i), N=13.+6.*o, u=(A0/6.28318+.5)*N+o*.4, id=mod(floor(u),N), top=.26+.30*hash(vec2(id,o+3.)), r0=.075+.055*hash(vec2(id,o+8.)); float sw=.02*sin(uTime*.5+id*2.); vec2 q=vec2((fract(u)-.5)*6.28318/N*cos(el)-sw*v.y,v.y-top); float on=step(.38,hash(vec2(id,o+11.)))*smoothstep(.45,.6,ang); c=mix(c,mix(uInk[2],SHEETW,.25-.2*o),step(abs(q.x+.02*sin(v.y*12.+id)),.0055+.003*o)*step(v.y,top)*on*.9); float a=atan(q.y,q.x), r=length(q*vec2(1.,1.25)), pe=r0*(.62+.38*abs(cos(a*(id>6.?3.:2.5)+id))); vec3 col=mix(ink(hash(vec2(id,o+5.))),SHEETW,.18+.45*smoothstep(0.,pe,r)); c=mix(c,col*(1.-.25*smoothstep(pe*.86,pe*.98,r)),smoothstep(pe,pe-.004,r)*on*.92); c=mix(c,uInk[1]*.95,smoothstep(r0*.25,r0*.21,r)*on); }
  } else if(uStyle==17){ // the inside of the stone
    vec2 p=v.xz/(.4+up)*1.6; vec3 t=facet(p*1.7+2.), t2=facet(p*4.1); c=mix(vec3(.045,.022,.13),vec3(.012,.008,.045),up)*(.6+.9*t.y); c+=ink(t.y*.4+.1+uTime*.004)*.10*t2.y; c+=vec3(.7,.95,1.)*stars(p*9.,.16)*(.5+.4*sin(uTime*.4+t2.y*30.));
    float ra=ang+.018*sin(az*5.+1.)+.012*sin(az*11.); if(ra<.62){ float x=ra*17., id=floor(x); vec3 band=mix(ink(id*.2+.05),vec3(1.,.96,.95),.25+.35*hash(vec2(id,4.)))*(.60+.35*fract(x)); band=mix(band,vec3(1.,.93,.86)*1.25,smoothstep(.17,.11,ra)); vec3 cut=facet(f*16.); band=mix(band,band*(.65+.8*cut.y),smoothstep(.22,.12,ra)*.6); c=mix(c,band*mix(1.,.55,smoothstep(.2,.6,ra)),smoothstep(.505,.50,ra)); c=mix(c,vec3(.02,.01,.05),smoothstep(.50,.505,ra)*smoothstep(.56,.53,ra)); } c+=mix(uInk[1],uInk[0],.5)*exp(-ang*2.1)*.35;
    for(int i=0;i<4;i++){ float o=float(i), N=17.+7.*o, u=(A0/6.28318+.5)*N+o*.37, id=mod(floor(u),N), hh=(.24+.44*hash(vec2(id,o+1.)))*(1.-.19*o), ln=(hash(vec2(id,o+4.))-.5)*.7, x=fract(u)-.5-ln*v.y, wd=.30*(1.-.10*o), tip=min(1.,(hh-v.y)/(.10+.05*hh)); float in1=step(abs(x),wd*tip)*step(v.y,hh); float side=step(x,wd*(.25-.5*hash(vec2(id,o+7.)))*tip); vec3 k=ink(hash(vec2(id,o+9.))*.55+.02*o)*(side>.5?.72:.30)*(.35+.9*v.y/hh)*(.55+.18*o); k+=vec3(.7,.85,1.)*(1.-smoothstep(0.,.02,abs(x-wd*(.25-.5*hash(vec2(id,o+7.)))*tip)))*.20; c=mix(c,k,in1); }
    float N=26., u=(A0/6.28318+.5)*N, id=floor(u), hh=.18+.34*hash(vec2(id,33.)), x=fract(u)-.5, tp=clamp((v.y-(1.-hh))/.28,0.,1.); c=mix(c,ink(hash(vec2(id,34.))*.5+.4)*(x>.05?.10:.24),step(abs(x),.45*tp)*step(.45,ang));
  } else if(uStyle==18){ // evening over the domes, laid in glazed tile
    c=mix(lin(vec3(1.,.74,.42)),uInk[0]*.42,smoothstep(.02,.72,v.y)); vec2 p=v.xz/(.40+up)*3.; float r=khatam(p), r2=khatam(p+.5); float on=smoothstep(.16,.42,v.y); c=mix(c,mix(c,uInk[2],.45),step(r,.28)*on*.8); c=mix(c,GILT*.80,smoothstep(.275,.285,r)*(1.-smoothstep(.305,.315,r))*on*.85); c=mix(c,uInk[4]*.9,step(r2,.085)*on*.65);
    float a8=mod(az+.3927,.7854)-.3927, st=ang*mix(1.,1.24,smoothstep(0.,.3927,abs(a8))); for(int i=0;i<5;i++){ float o=4.-float(i), R=.15+.085*o; vec3 t=o<.5?vec3(1.,.90,.58)*1.15:o<1.5?uInk[3]:o<2.5?uInk[4]:o<3.5?uInk[2]:uInk[0]; float q=ang*(1.+(mod(o,2.)<.5?.13:.0)*cos(az*8.)+(mod(o,2.)<.5?0.:.10)*cos(az*8.+3.1416)); c=mix(c,GILT*1.1,smoothstep(R+.010,R+.006,q)); c=mix(c,t*(.92+.12*cos(az*16.)),smoothstep(R,R-.004,q)); }
    for(int i=0;i<3;i++){ float o=float(i), N=15.+5.*o, u=(A0/6.28318+.5)*N+o*.33, id=mod(floor(u),N), x=(fract(u)-.5), h1=.055+.10*hash(vec2(id,o+1.))*(1.-.2*o), wd=.20+.14*hash(vec2(id,o+2.)), kind=hash(vec2(id,o+3.)); float d=-1.; float y=v.y-h1, k=6.28318/N; if(kind<.55){ float R=wd*k, t=y/R; float prof=t<0.?1.:t<1.45?sqrt(max(0.,1.-pow(max(t-.35,0.)/1.1,1.7)))*(1.+.16*sin(clamp(t,0.,1.)*3.1416)):0.; d=step(abs(x)/wd,prof); d=max(d,step(abs(x)/wd,.05)*step(t,1.95)); } else { d=step(abs(x)/wd,.26)*step(y,.17)+step(abs(x)/wd,.36)*step(abs(y-.13),.008)+step(abs(x)/wd,max(0.,.30-(y-.17)*8.))*step(.17,y); } d=max(d,step(y,0.)); vec3 w=mix(lin(vec3(.98,.80,.56)),lin(vec3(.42,.24,.34)),o*.42+.06); if(kind<.55&&y>0.) w=mix(uInk[mod(id,2.)<.5?2:0]*.85,w,.30+.18*o)*(.82+.25*bar(x/wd*3.5)); w=mix(w,vec3(1.,.80,.40)*1.05,step(.66,hash(floor(vec2(u*14.,v.y*85.))))*step(y,-.012)*step(abs(fract(u*14.)-.5),.22)*step(abs(fract(v.y*85.)-.5),.30)*(.35+.3*o)); c=mix(c,w,clamp(d,0.,1.)); }
  } else { // a gold sunrise behind a city that dressed for the evening
    c=mix(uInk[1]*.30,LACQ,smoothstep(.02,.85,v.y)); float ray=bar(az*5.7296*.5), lon=smoothstep(1.9,.3,ang); c=mix(c,mix(uInk[1]*.62,GILT*.70,smoothstep(1.1,.2,ang)),ray*lon*.75); c=mix(c,GILT,(1.-smoothstep(.02,.05,abs(fract(az*5.7296*.5)-.25)))*lon*.6);
    c+=vec3(1.,.93,.75)*stars(v.xz/(.4+up)*11.,.10)*.7*smoothstep(.9,1.4,ang); for(int i=0;i<4;i++){ float R=.44-.085*float(i); vec3 t=i==3?vec3(1.,.90,.62)*1.2:i==1?GILT:i==0?LACQ*2.:uInk[2]*.9; c=mix(c,GILT*1.2,smoothstep(R+.006,R+.003,ang)); c=mix(c,t,smoothstep(R-.004,R-.007,ang)); }
    for(int i=0;i<3;i++){ float o=float(i), a=A0-(o*2.1+.6+.35*sin(uTime*.10+o*2.)); a=mod(a+3.14159,6.28318)-3.14159; float x=abs(a-(v.y*.55*sin(uTime*.13+o*1.7))); c+=vec3(1.,.90,.66)*.16*smoothstep(.030+.05*v.y,.0,x)*smoothstep(.95,.1,v.y)*smoothstep(.5,.8,ang); }
    for(int i=0;i<4;i++){ float o=float(i), N=20.+6.*o, u=(A0/6.28318+.5)*N+o*.41, id=mod(floor(u),N), x=abs(fract(u)-.5), h=(.10+.36*pow(hash(vec2(id,o+1.)),1.6))*(1.-.17*o)+.02; float st=x<.06?1.12:x<.16?1.:x<.27?.84:x<.40?.62:.40; float top=h*st+(x<.012?h*.22:0.); float s=v.y-top; vec3 b=mix(uInk[1]*.24,LACQ*1.5,o*.33); vec2 wi=vec2((fract(u)-.5)*26.,v.y*(95.-9.*o)); vec2 wf=abs(fract(wi)-.5); float lit=step(.50,hash(floor(wi)+id*7.+o*3.)); b=mix(b,vec3(1.,.74,.34)*.85,lit*step(wf.x,.24)*step(wf.y,.30)*step(s,-.012)*(.35+.2*o)); b=mix(b,GILT*(.55+.15*o),smoothstep(.0045,.002,abs(s+.003))); b=mix(b,GILT*.5,(1.-smoothstep(.0,.012,abs(x-.16)))*step(v.y,h*.98)*.6); c=mix(c,b,smoothstep(.001,-.001,s)); }
  }
  return c;
}
`;

export const FRESH_POST = /* glsl */`
  if(uStyle==9){ vec2 q=vU*uRect.zw/uPx/px; float g=noise(q*.42)*.6+noise(q*1.1)*.4; col=mix(col,col*vec3(1.05,.95,.82),.6); col*=.95+.10*g; col=mix(col,COAL,edge(u,1.7*px)*(.62+.38*g)); }
  else if(uStyle==16){ col=max(col,0.); float L=dot(col,vec3(.3,.6,.1)); col=max(mix(vec3(L),col,1.38),0.); col=mix(col,vec3(1.,.985,.94)*max(L,.75),.05); vec2 q=vU*uRect.zw/uPx/px; float g=noise(q*.38)*.6+noise(q*.95)*.4; col*=.955+.09*g; col=mix(col,vec3(.055,.050,.085),edge(u,1.05*px)*(.42+.28*g)); float rim=max(abs(c.x)*2.,abs(c.y)*2.); col=mix(col,vec3(.93,.91,.85),smoothstep(.975,1.0,rim+.03*noise(vU*vec2(26.,17.)))*.85); }
  else if(uStyle==17){ col+=halo(u,5.*px,.55)*.55; col=mix(col,vec3(.012,.006,.040),edge(u,1.1*px)*.70); col*=1.-.22*smoothstep(.42,.8,length(c)); }
  else if(uStyle==18){ col=mix(col,col*vec3(1.05,.98,.90),.5); col=mix(col,vec3(.060,.028,.030),edge(u,1.3*px)*.80); }
  else if(uStyle==19){ col+=halo(u,5.*px,.6)*vec3(1.,.82,.5)*.50; float e=edge(u,1.15*px); col=mix(col,vec3(.004,.006,.008),e*.75); col*=1.-.20*smoothstep(.42,.8,length(c)); }
`;
