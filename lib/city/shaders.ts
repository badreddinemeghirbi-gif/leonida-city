export const COMMON = /* glsl */ `
precision highp float;
uniform vec3 uTop, uHorizon, uSun, uAmb, uBounce, uSunDir;
uniform float uNight, uTime, uFog;
uniform sampler2D uShadow; uniform mat4 uShadowMat; uniform float uShadowOn;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
vec3 skyColor(vec3 d){
  float h=clamp(d.y,0.,1.);
  vec3 c=mix(uHorizon,uTop,pow(h,.42));
  float s=max(dot(d,uSunDir),0.);
  float low=1.-smoothstep(.05,.6,uSunDir.y);
  c+=uNight*vec3(1.,.6,.32)*exp(-h*9.)*.12;
  c+=uSun*(pow(s,6.)*.22*low+pow(s,48.)*.3)*(1.-uNight*.85);
  return c;
}
float shadowAt(vec3 w){
  if(uShadowOn<.5) return 1.;
  vec4 p=uShadowMat*vec4(w,1.); vec3 c=p.xyz/p.w*.5+.5;
  if(c.x<.005||c.x>.995||c.y<.005||c.y>.995||c.z>1.) return 1.;
  float s=0.; vec2 t=vec2(1./2048.);
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=step(c.z-.0026,texture2D(uShadow,c.xy+vec2(i,j)*t).r);
  vec2 e=smoothstep(vec2(.5),vec2(.38),abs(c.xy-.5));
  return mix(1.,s/9.,e.x*e.y*smoothstep(.07,.26,uSunDir.y));
}
vec3 fogged(vec3 c, vec3 w){
  vec3 v=w-cameraPosition; float d=length(v);
  float f=1.-exp(-pow(d*uFog,1.6)); f=max(f,smoothstep(24000.,62000.,d));
  vec3 dir=v/d; dir.y=max(dir.y,.015);
  return mix(c,skyColor(normalize(dir)),clamp(f,0.,1.));
}
vec3 grade(vec3 c){ c=c*(c*1.9+.05)/(c*(c*1.62+.62)+.12); return pow(clamp(c,0.,1.),vec3(1./1.06)); }
`;

export const GROUND_V = /* glsl */ `
uniform sampler2D uElev; uniform float uExag;
varying vec3 vW; varying vec2 vUv2;
void main(){
  vUv2=uv; vec4 w=modelMatrix*vec4(position,1.);
  w.y+=texture2D(uElev,uv).r*255.*uExag;
  vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
}`;

export const GROUND_F = COMMON + /* glsl */ `
uniform sampler2D uA,uM,uVA,uVM,uElev; uniform vec4 uVice; uniform float uExag,uBare;
varying vec3 vW; varying vec2 vUv2;
void main(){
  vec3 al=texture2D(uA,vUv2).rgb, m=texture2D(uM,vUv2).rgb;
  vec2 vu=vec2((vW.x-uVice.x)/(uVice.y-uVice.x),1.-(vW.z-uVice.z)/(uVice.w-uVice.z));
  vec2 e=smoothstep(vec2(0.),vec2(.02),vu)*smoothstep(vec2(1.),vec2(.98),vu); float k=e.x*e.y;
  if(k>0.){ al=mix(al,texture2D(uVA,vu).rgb,k); m=mix(m,texture2D(uVM,vu).rgb,k); }
  al*=al; al=mix(vec3(dot(al,vec3(.3,.6,.1))),al,.8)*mix(1.,.86,step(al.r,al.g)*step(al.b,al.g*.8));
  vec2 ed=smoothstep(vec2(0.),vec2(.05,.035),min(vUv2,1.-vUv2)); float in_=ed.x*ed.y; vec3 sea=vec3(9.,74.,96.)/255.; if(m.r>.5) al=mix(sea*sea,al,in_);
  float wat=smoothstep(.35,.65,m.r), road=smoothstep(.25,.7,m.g);
  vec2 tx=vec2(1./258.,1./370.);
  float hx=texture2D(uElev,vUv2+vec2(tx.x,0.)).r-texture2D(uElev,vUv2-vec2(tx.x,0.)).r;
  float hz=texture2D(uElev,vUv2-vec2(0.,tx.y)).r-texture2D(uElev,vUv2+vec2(0.,tx.y)).r;
  vec3 n=normalize(vec3(-hx*255.*uExag/100.,1.,-hz*255.*uExag/100.));
  vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW);
  float sh=shadowAt(vW);
  float dif=max(dot(n,uSunDir),0.);
  float dim=mix(1.,.38,uNight);
  vec3 lit=al*(uAmb*.95*dim+uSun*dif*sh*1.75);
  /* street lighting */
  float spots=.55+.9*smoothstep(.35,.95,noise(vW.xz*.045));
  float lampFade=mix(1.,.8,smoothstep(1500.,9000.,dist));
  vec3 sodium=vec3(1.,.62,.27);
  float lamps=pow(noise(vW.xz*.03)*.6+noise(vW.xz*.075+3.)*.4,2.2)*2.6;
  lit+=uNight*sodium*road*(.05+.34*m.b)*mix(lamps,.75,smoothstep(1800.,6000.,dist))*lampFade;
  lit+=uNight*sodium*m.b*(1.-wat)*.6*al*mix(1.,.4,smoothstep(4000.,12000.,dist));
  lit+=uNight*sodium*road*smoothstep(4000.,12000.,dist)*(.25+m.b)*.7;
  /* water */
  vec2 q=vW.xz; float t=uTime;
  float far=smoothstep(500.,7000.,dist);
  vec2 g=vec2(noise(q*.045+t*.35)-noise(q*.045+vec2(3.7,0.)+t*.35),noise(q*.045-t*.28)-noise(q*.045+vec2(0.,3.7)-t*.28))*.55
        +vec2(noise(q*.012+t*.12)-.5,noise(q*.012+9.-t*.1)-.5)*.14*(1.-far)
        +vec2(noise(q*.13+t*.7)-.5,noise(q*.13+5.-t*.6)-.5)*.55*(1.-smoothstep(400.,3500.,dist));
  vec3 wn=normalize(vec3(g.x*.16*(1.-far),1.,g.y*.16*(1.-far)));
  float fr=.03+.97*pow(1.-max(dot(wn,V),0.),5.);
  vec3 R=reflect(-V,wn); R.y=abs(R.y);
  vec3 H=normalize(V+uSunDir);
  float sp=pow(max(dot(wn,H),0.),mix(420.,120.,far))*mix(1.5,.75,far);
  vec3 wc=al*(uAmb*1.05*mix(1.,.6,uNight)+uSun*.72*max(uSunDir.y,.18))*mix(1.,.75,1.-sh);
  wc=mix(wc,skyColor(normalize(R)),clamp(fr*.85,0.,1.));
  wc+=uSun*sp*(1.-uNight*.55);
  /* city light spilling onto water */
  wc+=uNight*sodium*m.b*(.35+.65*noise(vec2(q.x*.05,q.y*.05)+t*.2))*.42;
  vec3 c=mix(lit,wc,wat*(1.-road));
  gl_FragColor=vec4(fogged(grade(c),vW),1.);
}`;

export const SEA_F = COMMON + /* glsl */ `
varying vec3 vW;
void main(){
  vec3 al=vec3(9.,74.,96.)/255.; al*=al;
  vec3 V=normalize(cameraPosition-vW);
  float fr=.03+.97*pow(1.-max(V.y,0.),5.);
  vec3 R=reflect(-V,vec3(0.,1.,0.));
  vec3 c=al*(uAmb*1.05*mix(1.,.6,uNight)+uSun*.72*max(uSunDir.y,.18));
  c=mix(c,skyColor(R),clamp(fr*.85,0.,1.));
  vec3 H=normalize(V+uSunDir); c+=uSun*pow(max(H.y,0.),120.)*.8*(1.-uNight*.55);
  gl_FragColor=vec4(fogged(grade(c),vW),1.);
}`;
export const PLAIN_V = /* glsl */ `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

export const SKY_F = COMMON + /* glsl */ `
varying vec3 vW;
void main(){
  vec3 d=normalize(vW-cameraPosition); d.y=max(d.y,.015); d=normalize(d);
  vec3 c=skyColor(d);
  float s=max(dot(d,uSunDir),0.);
  float disc=mix(smoothstep(.99965,.99982,s)*1.5,smoothstep(.99975,.99985,s)*.9,uNight);
  c+=mix(uSun*1.1+vec3(.12,.1,.04),vec3(.85,.9,1.),smoothstep(.85,1.,uNight))*disc;
  /* high cloud */
  vec2 p=d.xz/(d.y+.12)*1.4+uTime*.002;
  float cl=noise(p*1.6)*.5+noise(p*3.3+4.)*.28+noise(p*7.1)*.14+noise(p*15.)*.08;
  cl=smoothstep(.5,.82,cl)*smoothstep(.02,.16,d.y);
  vec3 cc=mix(uHorizon*1.05+uSun*.16,uTop*.6+uHorizon*.35,uNight);
  c=mix(c,cc,cl*mix(.62,.3,uNight));
  /* stars */
  vec2 g=vec2(atan(d.z,d.x)*90.,d.y*170.); vec2 id=floor(g);
  float st=step(.985,hash(id))*smoothstep(.45,.0,length(fract(g)-.5));
  c+=st*smoothstep(.7,1.,uNight)*smoothstep(.05,.4,d.y)*.8*(1.-cl);
  gl_FragColor=vec4(c,1.);
}`;

export const BUILD_V = /* glsl */ `
attribute vec4 aInfo; /* seed, wallU metres, height above base, building height */
attribute float aBase;
varying vec3 vW,vN; varying vec4 vI; varying float vBase;
uniform float uExag;
void main(){
  vec4 w=modelMatrix*vec4(position,1.); w.y+=aBase*uExag; vW=w.xyz; vN=normal; vI=aInfo; vBase=aBase;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
export const BUILD_F = COMMON + /* glsl */ `
varying vec3 vW,vN; varying vec4 vI; varying float vBase;
uniform float uHour;
vec3 paint(float s, float H, vec3 w){
  float beach=smoothstep(1250.,1500.,w.x);
  if(H>70.) return s<.3?vec3(.36,.50,.58):s<.55?vec3(.46,.52,.56):s<.8?vec3(.70,.70,.68):vec3(.28,.40,.46);
  if(beach>.5) return s<.2?vec3(.96,.93,.86):s<.36?vec3(.97,.78,.74):s<.5?vec3(.68,.88,.86):s<.64?vec3(.98,.89,.68):s<.78?vec3(.99,.99,.97):s<.9?vec3(.80,.82,.92):vec3(.97,.70,.60);
  return s<.3?vec3(.86,.83,.77):s<.5?vec3(.93,.92,.90):s<.65?vec3(.80,.68,.58):s<.8?vec3(.72,.74,.74):s<.9?vec3(.90,.80,.66):vec3(.66,.60,.56);
}
void main(){
  float s=floor(vI.x*255.+.5)/255., H=floor(vI.w*10.+.5)/10.; vec3 N=normalize(vN);
  vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW);
  bool roof=N.y>.5;
  vec3 al=paint(s,H,vW); al*=al;
  float sh=shadowAt(vW+N*1.2);
  float dif=max(dot(N,uSunDir),0.);
  float ao=roof?1.:mix(.62,1.,smoothstep(0.,14.,vI.z));
  float dim=mix(1.,.30,uNight); vec3 hemi=mix(uBounce,uAmb,N.y*.5+.5)*1.12*dim;
  vec3 c;
  if(roof){
    al=mix(al,vec3(.55),.45)*(.86+.22*noise(vW.xz*.18));
    c=al*(uAmb*dim+uSun*dif*sh*1.75*mix(1.,.45,uNight));
    c+=uNight*vec3(1.,.62,.27)*.012;
  } else {
    float fl=H>70.?3.9:3.5, wd=H>70.?3.2:3.6;
    vec2 g=vec2(vI.y/wd,vI.z/fl); vec2 id=floor(g), f=fract(g);
    vec2 fw=fwidth(g); float aa=clamp(1.-max(fw.x,fw.y)*1.1,0.,1.);
    vec2 lo=H>70.?vec2(.07,.16):vec2(.24,.28), hi=H>70.?vec2(.93,.92):vec2(.76,.80);
    vec2 a=smoothstep(lo-fw,lo+fw,f)*smoothstep(hi+fw,hi-fw,f);
    float cover=(hi.x-lo.x)*(hi.y-lo.y);
    float win=mix(cover,a.x*a.y,aa)*step(1.2,vI.z);
    vec3 gl=skyColor(normalize(reflect(-V,N)*vec3(1.,1.,1.)+vec3(0.,.25,0.)));
    vec3 glass=mix(vec3(.02,.035,.045),gl,.38);
    c=al*(hemi+uSun*dif*sh*1.55*mix(1.,.4,uNight))*ao;
    c=mix(c,glass*(.55+.45*sh),win*.86);
    /* lit windows: evening peak, thinner after 1 am */
    float late=smoothstep(.5,3.5,uHour)*(1.-smoothstep(4.,12.,uHour));
    float want=mix(H>70.?.34:.36,.12,late);
    float r=hash(id+floor(s*997.)*vec2(1.7,3.1));
    float on=step(1.-want,r); float tone=hash(id*1.3+s*91.);
    vec3 lamp=tone<.62?vec3(1.,.58,.22):tone<.86?vec3(1.,.76,.46):tone<.95?vec3(.55,.80,1.):vec3(1.,.40,.36);
    float gb=clamp(1.-max(fw.x/3.,fw.y/2.)*1.1,0.,1.); float grp=mix(.8,pow(hash(floor(id/vec2(3.,2.))+s*31.),2.2)*2.4,gb);
    float glow=mix(cover*want*.62*grp,a.x*a.y*on*(.5+.7*hash(id+7.)),aa);
    c+=uNight*mix(vec3(1.,.62,.28),lamp,aa)*glow*1.15*step(1.2,vI.z);
    /* shopfront spill and parapet neon on the beach strip */
    c+=uNight*vec3(1.,.66,.34)*exp(-vI.z*.32)*.26;
    float strip=step(1300.,vW.x)*step(vW.x,2300.)*step(H,34.)*step(9.,H)*step(.42,fract(s*7.3));
    float line=smoothstep(1.4,.5,abs(vI.z-(H-1.1)));
    vec3 ne=s<.35?vec3(1.,.22,.42):s<.6?vec3(.1,.85,.95):s<.8?vec3(1.,.5,.2):vec3(.4,1.,.72);
    c+=uNight*strip*line*ne*1.1*mix(1.,.45,smoothstep(300.,2500.,dist));
  }
  gl_FragColor=vec4(fogged(grade(c),vW),1.);
}`;

export const TREE_V = /* glsl */ `
attribute vec4 aT; varying vec3 vW,vN; varying float vS; uniform float uExag;
void main(){ vec3 p=position*vec3(1.,.85,1.)*aT.w; vec4 w=vec4(p+vec3(aT.x,aT.y*uExag+aT.w*.6,aT.z),1.);
  vW=w.xyz; vN=normalize(position); vS=fract(aT.x*.137+aT.z*.071); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const TREE_F = COMMON + /* glsl */ `
varying vec3 vW,vN; varying float vS;
void main(){ vec3 al=mix(vec3(.13,.20,.08),vec3(.24,.29,.12),vS);
  vec3 c=al*(mix(uBounce,uAmb,vN.y*.5+.5)*mix(1.,.3,uNight)+uSun*max(dot(vN,uSunDir),0.)*mix(1.6,.6,uNight));
  gl_FragColor=vec4(fogged(grade(c),vW),1.); }`;

export const CAR_V = /* glsl */ `
attribute vec4 aP; attribute vec4 aD; /* pos+seed, dir+kind */
varying vec3 vW,vN,vL; varying float vS; uniform float uExag;
void main(){
  vec3 f=normalize(vec3(aD.x,0.,aD.y)), r=vec3(-f.z,0.,f.x);
  vec3 p=position; vec3 o=r*p.x+vec3(0.,p.y,0.)+f*p.z;
  vL=p; vN=normalize(r*normal.x+vec3(0.,normal.y,0.)+f*normal.z);
  vec4 w=vec4(aP.xyz+o,1.); vW=w.xyz; vS=aP.w; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const CAR_F = COMMON + /* glsl */ `
varying vec3 vW,vN,vL; varying float vS;
void main(){
  vec3 al=vS<.3?vec3(.85):vS<.5?vec3(.05):vS<.62?vec3(.6,.06,.05):vS<.74?vec3(.05,.35,.42):vS<.84?vec3(.9,.62,.1):vec3(.4);
  float glass=smoothstep(.9,1.2,vL.y)*step(abs(vN.y),.5); al=mix(al,vec3(.03),glass);
  vec3 c=al*(uAmb+uSun*max(dot(normalize(vN),uSunDir),0.)*shadowAt(vW)*1.5);
  gl_FragColor=vec4(fogged(grade(c),vW),1.); }`;
export const LIGHT_V = /* glsl */ `
attribute vec4 aP; attribute vec4 aD; varying float vHead; varying float vA; uniform float uNight,uPx;
void main(){
  vec3 f=normalize(vec3(aD.x,0.,aD.y)); vec3 V=normalize(cameraPosition-aP.xyz);
  float k=dot(f,V); vHead=smoothstep(-.12,.12,k);
  vec3 p=aP.xyz+f*(k>0.?2.4:-2.4)+vec3(0.,.9,0.);
  vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
  float d=-mv.z; gl_PointSize=clamp(uPx*9./d,1.6,14.); vA=uNight*mix(.95,.4,smoothstep(2500.,11000.,d));
}`;
export const LIGHT_F = /* glsl */ `precision highp float; varying float vHead,vA;
void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,.08,r); vec3 c=mix(vec3(.95,.10,.06),vec3(1.,.93,.78),vHead); gl_FragColor=vec4(c*a*vA,1.); }`;

export const PIN_V = /* glsl */ `
attribute vec4 aP; attribute vec3 aC; varying vec3 vC; varying float vY; uniform float uDist,uTime;
void main(){ vC=aC; vY=position.y; float w=clamp(uDist*.0011,.9,9.); float h=clamp(uDist*.045,30.,330.);
  vec3 p=vec3(position.x*w,position.y*h,position.z*w); gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+p,1.); }`;
export const PIN_F = /* glsl */ `precision highp float; varying vec3 vC; varying float vY;
void main(){ gl_FragColor=vec4(vC,pow(1.-vY,1.4)*.9); }`;

export const DOT_V = /* glsl */ `
attribute vec3 aC; attribute float aOn,aG; varying vec3 vC; varying float vOn,vG; uniform float uSize;
void main(){ vC=aC; vOn=aOn; vG=aG; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=uSize; }`;
export const DOT_F = /* glsl */ `precision highp float; varying vec3 vC; varying float vOn,vG; uniform sampler2D uGlyph; uniform float uBig;
void main(){ vec2 q=gl_PointCoord-.5; float r=length(q); if(r>.5) discard; float e=smoothstep(.5,.46,r); float ring=smoothstep(.40,.44,r);
  float g=texture2D(uGlyph,vec2((vG+clamp(q.x*1.5+.5,0.,1.))/10.,1.-clamp(q.y*1.5+.5,0.,1.))).a*uBig;
  vec3 ink=vec3(.01,.14,.16); vec3 c=mix(mix(vC,ink,g),vec3(1.),ring); gl_FragColor=vec4(c,e*(vOn>.5?.35:1.)); }`;

export const PALM_V = /* glsl */ `
attribute vec4 aT; varying vec3 vW,vN; varying float vS; uniform float uExag,uTime;
void main(){ float a=aT.w*6.283; float c=cos(a),s=sin(a); vec3 p=position*(.8+.45*fract(aT.w*7.));
  p.x+=pow(max(p.y,0.)/9.,2.)*1.6*fract(aT.w*13.); p.xz+=sin(uTime*1.1+aT.x*.05)*.12*step(7.,p.y);
  p.xz=mat2(c,-s,s,c)*p.xz; vN=vec3(mat2(c,-s,s,c)*normal.xz,normal.y).xzy; vS=step(position.y,8.4)*step(abs(position.x),.4)*step(abs(position.z),.4);
  vec4 w=vec4(p+vec3(aT.x,aT.y*uExag,aT.z),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const PALM_F = COMMON + /* glsl */ `
varying vec3 vW,vN; varying float vS;
void main(){ vec3 al=mix(vec3(.16,.26,.09),vec3(.30,.24,.17),vS); vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; n=normalize(n+vec3(0.,.6,0.));
  vec3 c=al*(mix(uBounce,uAmb,n.y*.5+.5)*mix(1.,.5,uNight)+uSun*max(dot(n,uSunDir),0.)*1.6);
  gl_FragColor=vec4(fogged(grade(c),vW),1.); }`;
