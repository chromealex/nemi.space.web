#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
#define AIVERSE_HDR 1
#define AIVERSE_V3 vec3
#define AIVERSE_V4 vec4
#define AIVERSE_FN

AIVERSE_FN AIVERSE_V3 rtsSrgbDecode(AIVERSE_V3 c) {
    c = max(c, AIVERSE_V3(0.0));
    AIVERSE_V3 lo = c / 12.92;
    AIVERSE_V3 hi = pow((c + 0.055) / 1.055, AIVERSE_V3(2.4));
    return AIVERSE_V3(c.r <= 0.04045 ? lo.r : hi.r, c.g <= 0.04045 ? lo.g : hi.g, c.b <= 0.04045 ? lo.b : hi.b);
}
AIVERSE_FN AIVERSE_V3 rtsSrgbEncode(AIVERSE_V3 c) {
    c = max(c, AIVERSE_V3(0.0));
    AIVERSE_V3 lo = c * 12.92;
    AIVERSE_V3 hi = 1.055 * pow(c, AIVERSE_V3(1.0 / 2.4)) - 0.055;
    return AIVERSE_V3(c.r <= 0.0031308 ? lo.r : hi.r, c.g <= 0.0031308 ? lo.g : hi.g, c.b <= 0.0031308 ? lo.b : hi.b);
}
AIVERSE_FN AIVERSE_V3 rtsDecodeScene(AIVERSE_V3 c) {
#if AIVERSE_HDR
    return rtsSrgbDecode(c);
#else
    return c * c;
#endif
}
AIVERSE_FN AIVERSE_V3 rtsEncodeScene(AIVERSE_V3 c) {
#if AIVERSE_HDR
    return max(c, AIVERSE_V3(0.0));
#else
    return sqrt(c);
#endif
}
AIVERSE_FN AIVERSE_V3 rtsToneScene(AIVERSE_V3 c, bool tonemap) {
#if AIVERSE_HDR
    return max(c, AIVERSE_V3(0.0));
#else
    return tonemap ? clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0) : clamp(c, 0.0, 1.0);
#endif
}
// Display-authored sprites/overlays: decode RGB, keep coverage linear.
AIVERSE_FN AIVERSE_V4 rtsDisplay(AIVERSE_V4 c) {
#if AIVERSE_HDR
    return AIVERSE_V4(rtsSrgbDecode(c.rgb), c.a);
#else
    return c;
#endif
}
layout(std140) uniform U1 { mat4 u_viewProj; mat4 u_lightViewProj; mat4 u_invViewProj; vec4 u_sunDir; vec4 u_sunColor;
  vec4 u_skyColor; vec4 u_groundColor; vec4 u_fog; vec4 u_camPos; vec4 u_shadow; vec4 u_quality;
  vec4 u_trace0; vec4 u_trace1; vec4 u_trace2; vec4 u_trace3; mat4 u_sunFarViewProj; vec4 u_sunFar; };
uniform sampler2D tex4,tex5,tex6;
#define AIR_TRANS tex4
#define AIR_MULTI tex5
#define AIR_SKY tex6
#define AIR_FAR 6
#define AIR_RIM 20
#define SHADE_TAPS 4
#define SHADE_AT(j) ((vec2(float(j&1),float(j>>1))-0.5)*1.5)
layout(std140) uniform U2 { vec4 aSize,aRay,aHaze,aLost,aOzone,aSun,aEye,aTo,aTorch,aTorchAt,aTorchTo,aTorchSpot,aSeason,aRoofX,aRoofY,aRoof,aRoofMap,aPixel[3],aMist,aFall,aTint,aHot,aDust,aWhirl[9],aCave,aLife,aWet,aDrop,aGround,aFoot[2]; };
float darkAt(float n) { return max(n,aCave.z); }
float lifeDark(float mu) { return aLife.x<=0.0 ? 0.0 : aLife.x*(1.0-smoothstep(-0.16,0.05,mu)*aLife.y)*(1.0-aLife.w); }
vec3 lifeTone(float k) { return mix(mix(vec3(0.05,0.16,0.95),vec3(0.03,0.48,0.88),smoothstep(0.05,0.30,k)),vec3(0.10,0.86,0.40),smoothstep(0.55,0.92,k)); }
vec3 wetted(vec3 c) { return c*mix(vec3(1.0),vec3(0.50,0.52,0.56),aFall.y); }
vec3 stoned(vec3 c,float up) { c*=mix(vec3(1.0),vec3(0.50,0.52,0.56),aWet.y*(0.35+0.65*up)); return aDrop.y>0.0 ? mix(c,vec3(0.72,0.76,0.80),0.6*aDrop.y*up) : c; }
float filmed(float rough,float up) { return mix(rough,min(rough,0.22),aWet.y*smoothstep(0.1,0.9,up)); }
vec3 dewed(vec3 c,float frost) { return mix(c*mix(vec3(1.0),vec3(0.80,0.82,0.82),aWet.x),vec3(0.62,0.66,0.70),0.6*aWet.w*frost); }
vec3 drops(vec2 p,float px,int s) { float gap=aDrop.x, k=aWet.x; if(k<=0.0) return vec3(0.0); float seen=1.0-smoothstep(0.10,0.30,px/gap); if(seen<=0.0) return vec3(0.45*k,0.0,0.0); p/=gap; vec2 f=floor(p-0.5); vec3 o=vec3(0.45*k*(1.0-seen),0.0,0.0);
  for(int i=0;i<4;++i) { ivec2 c=ivec2(f)+ivec2(i&1,i>>1); uint h=uint(c.x)*0x9E3779B1u^uint(c.y)*0x85EBCA77u^uint(s)*0xC2B2AE3Du; h^=h>>15; h*=0x2c1b3c6du; h^=h>>12; h*=0x297a2d39u; h^=h>>15; vec4 q=vec4(uvec4(h,h>>8,h>>16,h>>24)&255u)/255.0;
    float r=(0.16+0.36*q.w*q.w)*pow(k,0.4)*step(q.z,0.35+0.6*k); vec2 d=p-vec2(c)-0.25-0.5*q.xy; float e=length(d*vec2(1.12,0.92))/max(r,1e-4); if(e<1.0) { o.x=max(o.x,seen*(1.0-smoothstep(1.0-min(2.0*px/(gap*r),0.6),1.0,e))); o.yz=-d/max(r,1e-4)*1.25/sqrt(max(1.0-0.80*e*e,0.05))*seen; } } return o; }
vec3 snowed(vec3 c,vec3 n,vec3 up,float share) { c=stoned(c,clamp(dot(n,up),0.0,1.0)); return aSeason.x>0.0 ? mix(c,vec3(0.80,0.83,0.87),clamp(aSeason.x*1.3*share*smoothstep(0.45,0.8,dot(n,up)),0.0,1.0)) : c; }

float torchCone(vec3 p){ float c=dot(normalize(p),aTorchTo.xyz); if(c<=.05) return 0.; c=1./(c*c)-1.; return .8*exp(-25.*c)+.2*exp(-5.*c); }
float torchFade(float d2){ float r=aTorchAt.w*aTorchAt.w; return 1.5*r/(d2+.5*r)*exp(-aTorch.w*sqrt(d2)); }
float torchBeam(vec3 p){ vec3 v=aTorchAt.xyz-p; return torchCone(p)*torchFade(dot(v,v)); }
vec3 torchLight(vec3 p,vec3 n){ if(aTorch.x<=0.) return vec3(0.); vec3 v=normalize(p); n=normalize(n-v*max(dot(n,v)+.28,0.)); return aTorch.rgb*(torchBeam(p)*max(dot(n,normalize(aTorchAt.xyz-p)),0.)); }
vec3 torchBack(vec3 p,vec3 n){ if(aTorchSpot.w<=0.) return vec3(0.); vec3 v=aTorchSpot.xyz-p; float d=dot(v,v), r=aTorchTo.w*aTorchTo.w; return aTorch.rgb*(aTorchSpot.w*r/(d+r)*max(dot(n,v)*inversesqrt(d+r*.04)+.3,0.)*.77); }
vec3 torchShine(vec3 p,vec3 n,float sharp){ if(aTorch.x<=0.) return vec3(0.); vec3 v=-normalize(p), h=normalize(v+normalize(aTorchAt.xyz-p)); return aTorch.rgb*(torchBeam(p)*(.02+.98*pow(1.-max(dot(v,h),0.),5.))*(sharp+8.)*.125*pow(max(dot(n,h),0.),sharp)); }

// The disc round a black hole as a lamp (disc() above): how much of its light comes from a way `d`, a steradian; pole: of the disc; blur: radians. Seen almost from its edge: a bar before the
// shadow and the far side of it bent up round the shadow, with a dark gap between. All of it together is 1.
float starHalf(){ return fract(aHot.w)*10.; }
float starDisc(vec3 d,vec3 pole,float blur){ float h=starHalf(); vec3 S=aTo.xyz, side=normalize(cross(pole,S)+1e-5), n=cross(S,side); if(h<=0.||dot(d,S)<=0.) return 0.; float x=dot(d,side), y=dot(d,n), b=blur*blur, sb=sqrt(.0036*h*h+b), sr=sqrt(.012*h*h+b), sx=sqrt(.08*h*h+b), r0=.46*h, r=length(vec2(x,y))-r0;
  return .6*exp(-x*x/(2.*sx*sx))*exp(-y*y/(2.*sb*sb))/(sx*sb*6.2832)+.4*exp(-r*r/(2.*sr*sr))/(6.2832*(r0*r0+sr*sr)*.5+6.2832*r0*sr); }
// From millions of kilometres off b*b and c are alike to the last bit and the air of a neighbour planet was lost in their difference: there by how far the ray goes past the middle.
vec2 hit(vec3 o,vec3 d,float r){ float b=dot(o,d), c=(length(o)-r)*(length(o)+r), q=b*b-c; if(-b>30.*r){ float p=length(o-d*b); q=(r-p)*(r+p); } if(q<0.) return vec2(1e30,-1e30); q=sqrt(q); return vec2(-b-q,-b+q); }
vec3 airDens(float a){ return vec3(exp(-max(a,0.)/aSize.z),exp(-max(a,0.)/aSize.w),max(0.,1.-abs(a-3.1*aSize.z)/(1.9*aSize.z))); }
vec3 airTrans(float r,float mu){ float x=clamp((r-aSize.x)/(aSize.y-aSize.x),0.,1.); return textureLod(AIR_TRANS,vec2(.5+.5*sign(mu)*sqrt(abs(mu)),sqrt(x)),0.).rgb; }
vec3 airMulti(float r,float mu){ return textureLod(AIR_MULTI,vec2(mu*.5+.5,clamp((r-aSize.x)/(aSize.y-aSize.x),0.,1.)),0.).rgb; }
float airPhR(float c){ return .0596831*(1.+c*c); }
float airPhM(float c){ const float g=.78; float k=1.+g*g-2.*g*c; return .0795775*((1.-g*g)/(k*sqrt(k))*.9+.1); }
// Grains of Mars' dust, 1.5 um: blue goes ahead in a narrow beam, red spreads wide. So the sky is tan and blue only round the sun. Two lobes laid
// over Mie's sums for 680, 550 and 440 nm (refraction 1.5, absorption after the share of light a grain gives back).
vec3 airPhD(float c){ const vec3 g=vec3(.926,.941,.953), w=vec3(.535,.622,.739); const float h=.6; vec3 k=1.+g*g-2.*g*c; float m=1.+h*h-2.*h*c; return .0795775*(w*(1.-g*g)/(k*sqrt(k))+(1.-w)*(1.-h*h)/(m*sqrt(m))); }
vec3 airSun(float r,float mu){ return aSun.rgb*airTrans(r,mu); }
vec3 airSky(float mu){ return textureLod(AIR_SKY,vec2(mu*.5+.5,0.),0.).rgb+aTint.w*vec3(.72,.82,1.); }      // its lowest rows; over them lie the squares of the clouds
vec2 cloudOpen(vec3 p){ if(aRoofMap.x<=0.) return vec2(1.,0.); vec2 g=vec2(dot(p,aRoofX.xyz)+aRoofX.w,dot(p,aRoofY.xyz)+aRoofY.w); float e=max(abs(g.x),abs(g.y)), k=0.; if(aRoofMap.z>1.5&&e>.96){ g*=aRoof.x; e*=aRoof.x; k=1.; } if(e>=.98) return vec2(1.,0.);
  vec4 m=textureLod(AIR_SKY,vec2((g.x*.5+.5+k)/aRoofMap.z,(28.+(g.y*.5+.5)*aRoofMap.y)/(28.+aRoofMap.y)),0.); float h=(length(p+aEye.xyz)-aSize.x-aRoof.y)*aRoof.z;      // over the cloud that shades this ray there is no shade
  return mix(vec2(1.,0.),m.rg,(1.-smoothstep(m.b-m.a,m.b+m.a,h))*aRoofMap.x*(1.-smoothstep(.80,.96,e*(k>0.||aRoofMap.z<1.5?1.:0.)))); }
// What comes scattered from the clouds has no direction: it reaches into the shadow of a tree too, half of it past what stands around.
float cloudLit(vec3 p,float lit){ if(aRoofMap.x<=0.) return lit; vec2 o=cloudOpen(p*aRoof.w); return lit*o.x+o.y*(.5+.5*lit); }
#define AIR_ROOF
void airWalk(vec3 p,vec3 d,vec3 s,float a,float b,int n,out vec3 L,out vec3 T){ float c=dot(d,s), e=b-a; L=vec3(0.); T=vec3(1.); if(e<=0.) return;
  vec3 pm=aSun.w>0.?airPhD(c):vec3(airPhM(c)); float pr=airPhR(c);
  // Short steps where the air is thick: at the far end of a way down, at the near end of a way up; evenly along the edge of a planet.
  float ra=length(p+d*a), rb=length(p+d*b), even=a>0.&&abs(ra-rb)<1e-4*ra?1.:0.; bool down=ra>rb;
  for(int i=0;i<n;i++){ float u0=float(i)/float(n), u1=float(i+1)/float(n); u0=mix(down?u0*(2.-u0):u0*u0,u0,even); u1=mix(down?u1*(2.-u1):u1*u1,u1,even); vec3 x=p+d*(a+e*(u0+u1)*.5); float dt=e*(u1-u0), r=length(x), mu=dot(x,s)/r; vec3 q=airDens(r-aSize.x), ex=aRay.rgb*q.x+aLost.rgb*q.y+aOzone.rgb*q.z, st=exp(-ex*dt);
    vec3 S=(aRay.rgb*q.x*pr+aHaze.rgb*q.y*pm)*airTrans(r,mu)+(aRay.rgb*q.x+aHaze.rgb*q.y)*airMulti(r,mu); L+=T*S*(1.-st)/max(ex,vec3(1e-12)); T*=st; }
  L*=aSun.rgb; }
void airCrystals(vec3 d,float t,inout vec3 L,inout vec3 T);      // of Crystals.h
// Fog or dust that thins out with the height, and the rain near the eye, over the haze behind them. Below the level of the ground there the fog is as thick as on it.
void airMist(vec3 d,float t,inout vec3 L,inout vec3 T){ if(aDust.x>0.) airCrystals(d,t,L,T); if(aMist.x+aFall.x<=0.) return; float r=length(aEye.xyz), up=dot(aEye.xyz,d)/r, mu=dot(aEye.xyz,aTo.xyz)/r, s=min(t,3e4), od=0.;
  if(aMist.x>0.){ float a=max(aMist.y,0.), b=max(aMist.y+up*s,0.), e=exp(-a/aMist.z), k=b-a; od=aMist.x*s*(abs(k)<.02*aMist.z?e:aMist.z*(e-exp(-b/aMist.z))/k); }
  if(aFall.x>0.) od+=aFall.x*min(up>1e-3?min(s,aFall.w/up):s,1200.);
  float k=exp(-od); vec3 sun=airSun(max(r,aSize.x),mu)*max(mu+.02,0.)*aMist.w; L=mix(aTint.rgb*((sun+airSky(mu)*(.45+.55*aMist.w))*.25+airSun(max(r,aSize.x),mu)*aMist.w*aMist.w*airPhM(dot(d,aTo.xyz))*.35*exp(-aFall.x*5e3)),L,k); T*=k; }
// A distant ground vertex supplies the end of the ray in planet-centred metres.
// Integrate from the top of the atmosphere to that point without subtracting two astronomical distances.
vec3 airFoot=vec3(0.);
void airHaze(vec3 d,float t,out vec3 L,out vec3 T){ vec3 o=aEye.xyz; float a,b;
  if(dot(airFoot,airFoot)>0.){
    o=airFoot; vec2 h=hit(o,d,aSize.y); a=h.x; b=min(h.y,0.);
  }else{
    float m=-dot(o,d)-10.*aSize.y; if(m>90.*aSize.y){ o+=d*m; t-=m; float g=hit(o,d,aSize.x).x; if(g<1e29) t=g+(t-g)*smoothstep(1e3,6e3,abs(t-g)); }
    vec2 h=hit(o,d,aSize.y); a=max(h.x,0.); b=min(h.y,t);
  }
  if(b<=a){ L=vec3(0.); T=vec3(1.); return; } airWalk(o,d,aTo.xyz,a,b,aRay.w>0.?(b-a<500.?3:14):b-a<aSize.w?2:b-a<aSize.w*8.?3:AIR_FAR,L,T); L*=aOzone.w; airMist(d,t,L,T); }
#define ROUND_UP normalize(aEye.xyz)
#define ROUND_ON aGround.w

vec3 airRound(vec3 R,float rough,vec3 plain){ if(ROUND_ON<=0.||rough>=.8) return plain; vec3 up=ROUND_UP, x=aTo.xyz-up*dot(aTo.xyz,up); if(dot(x,x)<1e-6) return plain; x=normalize(x); vec3 y=cross(up,x); float s=clamp(dot(R,up),-1.,1.), a=fract(atan(dot(R,y),dot(R,x)+1e-7)*.15915494);
  vec2 q=vec2(1.+a*62.,4.+clamp((sign(s)*sqrt(abs(s))*.5+.5)*24.,.5,23.5))/vec2(textureSize(AIR_SKY,0)); return mix(plain,textureLod(AIR_SKY,q,0.).rgb,(1.-smoothstep(.3,.8,rough))*ROUND_ON); }
float iceRing(float a,float e,float f,float s){ return 0.18+0.42*(1.0-smoothstep(85.0,125.0,a))+0.6*exp(-a/7.0)+2.2*exp((a-180.0)/12.0) +15.7*smoothstep(-s,s,a-e)*exp(-max(a-e,0.0)/3.4)+1.8*smoothstep(-s,s,a-f)*exp(-max(a-f,0.0)/5.0); } float iceDog(float x,float y,float s){ float w=2.25+s*s; return 55.0*smoothstep(-s,s,x)*exp(-max(x,0.0)/8.0-0.5*y*y/w)/sqrt(max(x,0.0)*0.7+s+0.3); } float iceGlass(float c){ float q=sqrt(1.0-(1.0-c*c)*0.583); float a=(c-1.31*q)/(c+1.31*q); float b=(q-1.31*c)/(q+1.31*c); return 0.5*(a*a+b*b); } float iceTilt(float t){ return 83.6*exp(-0.08*t*t); }
const vec3 kRing22=vec3(21.771075,21.930322,22.226577), kRing46=vec3(45.540262,45.992218,46.843489), kRingN=vec3(1.309100,1.311200,1.315100);

void airCrystals(vec3 d,float t,inout vec3 L,inout vec3 T){
  float r=length(aEye.xyz), a=max(aDust.y,0.), H=aDust.z; vec3 u=aEye.xyz/r; float up=dot(u,d), mu=dot(u,aTo.xyz), s=min(t,6e4), b=max(aDust.y+up*s,0.), e=exp(-a/H), k=b-a;
  float od=aDust.x*s*(abs(k)<.02*H?e:H*(e-exp(-b/H))/k); if(od<1e-5) return;
  float disc=length(vec2(degrees(aTo.w),.4)), c=degrees(2.*asin(min(length(d-aTo.xyz)*.5,1.))); vec3 P; for(int i=0;i<3;i++) P[i]=iceRing(c,kRing22[i],kRing46[i],disc);
  if(aDust.w>0.){ float low=max(1.-mu*mu,1e-4), dogs=0.; vec3 F=vec3(0.);
    if(mu>-.05&&up*up<.999){ vec3 g=normalize(d-u*up), q=normalize(aTo.xyz-u*mu); float x=degrees(2.*asin(min(length(g-q)*.5,1.))), y=degrees(asin(clamp(up,-1.,1.))-asin(clamp(mu,-1.,1.)));
      if(abs(y)<9.) for(int i=0;i<3;i++){ float w=.5*sqrt((kRingN[i]*kRingN[i]-mu*mu)/low); if(w<1.) F[i]=iceDog(x-degrees(2.*asin(w))+60.,y,disc)*(1.-smoothstep(.6,.87,mu)); } }
    vec3 h=aTo.xyz-d; float l=length(h); if(l>1e-4){ h/=l; float z=dot(h,u), tilt=degrees(asin(min(sqrt(max(1.-z*z,0.)),1.))); if(tilt<14.) F+=1.57*iceGlass(clamp(dot(h,aTo.xyz),0.,1.))*iceTilt(tilt)/max(abs(up),.1); }
    P=mix(P,P*.4+F,aDust.w); }
  vec3 sun=aSun.rgb*airTrans(max(r,aSize.x),mu)*exp(-aDust.x*H*e/max(mu,.05))*cloudOpen(vec3(0.)).x; float keep=exp(-od);
  L=mix((sun*P*.0795775+airSky(mu)*.31830989)*vec3(.98,.99,1.),L,keep); T*=keep; }

#define AIR_WHITE (aSun.rgb*0.31830989)
bool airy(){ return aRay.x+aLost.x>0.; }
// The eye in the hall of a hive (AbodeHall.h): aCave.x 0..1 how much, y what the haze takes in a metre. No star comes in; the light is that of the skins in the vault.
vec3 caveAir(vec3 d){ float up=dot(d,normalize(aEye.xyz)); return vec3(.030,.400,.440)*(.085+.30*smoothstep(-.25,.45,up)*(1.-.35*smoothstep(.5,1.,up))); }
void airThrough(vec3 d,float t,out vec3 L,out vec3 T){ if(aCave.x>.99){ T=vec3(exp(-t*aCave.y)); L=caveAir(d)*(1.-T); return; } if(airy()) airHaze(d,t,L,T); else { L=vec3(0.); T=vec3(1.); } if(aCave.x>0.){ vec3 t2=vec3(exp(-t*aCave.y)); L=mix(L,caveAir(d)*(1.-t2),aCave.x); T=mix(T,t2,aCave.x); } }
vec3 airCaveSun(float r,float mu){ return airSun(r,mu)*(1.-aCave.x); }
vec3 airCaveSky(float mu){ return mix(airSky(mu),vec3(.12,.33,.37)*.95,aCave.x); }
void airCaveHaze(vec3 d,float t,out vec3 L,out vec3 T){ if(aCave.x>0.) airThrough(d,min(t,1e5),L,T); else airHaze(d,t,L,T); }
#define airHaze(d,t,L,T) airCaveHaze(d,t,L,T)
#define airSun(r,mu) airCaveSun(r,mu)
#define airSky(mu) airCaveSky(mu)
vec3 airSunAt(float r,float mu){ return airy()?airSun(r,mu):aSun.rgb; }
// Share of the sky's light on a surface whose normal makes the cosine c with the vertical; sun, sky: light of both there; mu: height of the star.
// Under thick clouds the sky is three times brighter overhead than at the horizon, so what stands upright is darker and the ground has a shape without shadows.
float airOn(float c,vec3 sun,vec3 sky,float mu){ float dull=(1.-smoothstep(.03,.25,max(sun.r,sun.g)/max(max(sky.r,sky.g),1e-6)))*smoothstep(.15,.4,mu); return mix(.55+.45*c,.36+.64*c*abs(c),dull); }
// What the craft at hand leaves of the sky's light on the ground, p: metres from the eye. Under clouds that is all the shadow it has. Two level discs as wide
// as the craft hide the sky: its body at the mean height of its skin and the legs just above the soil.
float footDisc(float d2,float h){ float r2=aFoot[0].w*aFoot[0].w, k=d2+h*h; return .5*(1.-(k-r2)/sqrt((k+r2)*(k+r2)-4.*r2*d2)); }
float footShade(vec3 p,vec3 up){ if(aFoot[0].w<=0.) return 1.; vec3 q=p-aFoot[0].xyz; float y=dot(q,up), d2=max(dot(q,q)-y*y,0.), r=aFoot[0].w;
  if(d2>64.*r*r||abs(y)>4.*r) return 1.; return 1.-.65*footDisc(d2,max(aFoot[1].x-y,.1*r))-.35*footDisc(d2,.14*r); }
layout(std140) uniform U0 { vec4 g_turn[3]; mat4 g_clip; vec4 g_place; vec4 g_season; vec4 g_cliff; vec4 g_tiles[512]; };
in highp float v_tile;
#define tileAt int(v_tile+0.5)
#define TILE(k) g_tiles[tileAt*8+k]
#define g_offset TILE(0)
#define g_centre TILE(1)
#define g_across TILE(2)
#define g_along TILE(3)
#define g_misc TILE(4)
#define g_beds TILE(6)
#define g_rim TILE(7)

#ifndef SHADE_TAPS
#define SHADE_TAPS 4
#define SHADE_AT(j) ((vec2(float(j&1),float(j>>1))-0.5)*1.5)
#endif
#define SHADE_STARK (u_sunFarViewProj[3].w>0.5)      // no air that could be seen: SunShade::hills
uniform highp sampler2D tex0;
float sunCompare(vec2 p,float d,ivec2 lo,ivec2 hi) {
    vec2 f=fract(p); ivec2 a=ivec2(floor(p));
    vec4 s=vec4(texelFetch(tex0,clamp(a+ivec2(0),lo,hi),0).r,texelFetch(tex0,clamp(a+ivec2(1,0),lo,hi),0).r,texelFetch(tex0,clamp(a+ivec2(0,1),lo,hi),0).r,texelFetch(tex0,clamp(a+ivec2(1),lo,hi),0).r);      // no array by index: a phone keeps those in slow memory
    s=step(vec4(d),s);
    return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y);
}
// The plain look: a tent two texels wide each way.
#if SHADE_TAPS>1
float sunLocal(vec2 m,float d,ivec2 lo,ivec2 hi,float beyond) {       // nine texels; four smooth looks half a texel from the middle read the same nine as sixteen
    vec2 a=floor(m+0.5),f=m+0.5-a; vec3 x=vec3(1.0-f.x,1.0,f.x),y=vec3(1.0-f.y,1.0,f.y),row; ivec2 c=ivec2(a)-1; float lit=0.0;
    for(int j=0;j<3;++j) {
        row=vec3(texelFetch(tex0,clamp(c+ivec2(0,j),lo,hi),0).r,texelFetch(tex0,clamp(c+ivec2(1,j),lo,hi),0).r,texelFetch(tex0,clamp(c+ivec2(2,j),lo,hi),0).r);
        lit+=dot(max(step(vec3(d),row),step(row,vec3(beyond))),x)*(j==0?y.x:j==1?1.0:y.z);
    }
    return lit*0.25;
}
float sunPlain(vec2 m,float d,ivec2 lo,ivec2 hi) { return sunLocal(m,d,lo,hi,-1.0); }
#else
#define sunPlain sunCompare
#endif
#define TORCH_SHADE
// The same for the searchlight: 1 where it is seen from. u_sunFar: below zero, near and far ends of its map, width of a texel at one unit.
float torchShade(vec3 p,vec3 n) {
    if(u_sunFar.x>-0.5)return 1.0;
    float w=dot(vec4(u_lightViewProj[0].w,u_lightViewProj[1].w,u_lightViewProj[2].w,u_lightViewProj[3].w),vec4(p,1.0));
    vec4 q=u_lightViewProj*vec4(p+n*w*u_sunFar.w*1.6,1.0);
    if(q.w<=u_sunFar.y)return 1.0;
    vec2 at=q.xy/q.w; if(max(abs(at.x),abs(at.y))>=0.995)return 1.0;
    if(u_shadow.x>0.5)at.y=-at.y;
    ivec2 side=textureSize(tex0,0);
    float d=q.z/q.w*u_shadow.y+u_shadow.z-u_sunFar.y*u_sunFar.z/(u_sunFar.z-u_sunFar.y)*u_sunFar.w*1.5/q.w;
    return sunPlain((at*0.5+0.5)*vec2(side)-0.5,d,ivec2(0),side-1);
}
// Light of the searchlight on a white wall with its shadows. p: place in the scene, metre: metres in its unit, flat_: the surface without its relief.
vec3 torchOn(vec3 p,vec3 n,vec3 flat_,float metre) {
    if(aTorch.x<=0.0)return vec3(0.0);
    vec3 l=torchLight(p*metre,n); return (l.x>0.0?l*torchShade(p,flat_):l)+torchBack(p*metre,n);
}
#if SHADE_TAPS>1 && !defined(SHADE_HARD)
#define SHADE_WIDE 14.0
#define SHADE_DISC 16
// The sun is a disc, so an edge widens with the way from what throws it: aTo.w of that way to each side, some three millimetres a metre on Mars.
// m: place in the sheet in texels, d: depth, texel: its width, deep: from depth 0 to 1, in the same unit. hard: what the plain look has given.
// Every look is one texel of the sheet and not four: a look that is spread over the disc anyway needs no smooth edge of its own, and on built-in graphics the looks are what a shadow costs.
float sunSoft(vec2 m,float d,float texel,float deep,ivec2 lo,ivec2 hi,float hard) {
    float turn=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))),way=0.0,met=0.0,lean=texel/(aTo.w*deep);
    const mat2 kNext=mat2(-0.73736888,0.67549029,-0.67549029,-0.73736888);      // the golden angle, 2.3999632: from one look to the next
    vec2 first=vec2(cos(turn),sin(turn)),at=first; m+=0.5;
    // Only what stands high enough over this place to reach that far with its half shadow: the slope of the ground itself never does.
    for(int j=0;j<8;++j) {
        float r=(float(j)+0.6)*(SHADE_WIDE/8.0),h=d-texelFetch(tex0,clamp(ivec2(floor(m+r*at)),lo,hi),0).r; at=kNext*at;
        if(h>r*lean*0.7){way+=h;met+=1.0;}
    }
    if(met<0.5||(met>7.5&&hard<0.01))return hard;
    float wide=min(way/met/lean,SHADE_WIDE); if(wide<1.5)return hard;
    float lit=0.0,low=0.0; at=first;
    for(int j=0;j<SHADE_DISC;++j) {
        float r=sqrt((float(j)+0.5)/float(SHADE_DISC))*wide,h=d-texelFetch(tex0,clamp(ivec2(floor(m+r*at)),lo,hi),0).r; at=kNext*at;
        if(h<=r*lean*0.35){lit+=1.0; if(h>r*lean*aTo.w*2.0)low+=1.0;}
    }
    // Something high above a low thing: the wide look of the high one passes under the low one, whose own shadow has a hard edge there. low: looks that met it, steeper than any ground.
    if(low>0.0) {
        float over=d-texelFetch(tex0,clamp(ivec2(floor(m)),lo,hi),0).r;
        if(over>way/met*0.5)lit=min(lit,float(SHADE_DISC)*(1.0-low/lit)); else if(over>3.0*lean*aTo.w)return hard;
    }
    // The ends of the edge run out softly: a pixel with two looks of sixteen in the light beside one that found none was a grid of bright dots along the shadow.
    return mix(hard,smoothstep(0.1,0.9,lit/float(SHADE_DISC)),smoothstep(1.5,3.0,wide));
}
#endif
#ifdef SHADE_PAGES
// The engine's sunVirtualShadow() for shaders whose pixels lie many times over one another: the same pages and levels (SunVsmSampleU), three by three
// texels instead of four by four, two by two with SHADE_HARD, and one look into the table where all of them lie in one page. -1: no page is there.
int pageSlot(ivec2 page,int level) {
    vec2 at=vec2(page)-sunShadowPages.windows[level].xy; if(any(lessThan(at,vec2(0.0)))||any(greaterThanEqual(at,vec2(128.0))))return -1;
    ivec4 e=ivec4(texelFetch(SHADE_TABLE,ivec3(page&127,level+int(sunShadowPages.towardsSun.w)),0)*255.0+0.5);
    return e.w<128||e.z!=0?-1:e.x+256*e.y;
}
float pageShade(vec3 p,vec3 n) {
    if(sunShadowPages.depthRange.w<0.5)return -1.0;
    p*=sunShadowPages.right.w; vec3 w=p+sunShadowEye.xyz,r=sunShadowPages.right.xyz,up=sunShadowPages.up.xyz,s=sunShadowPages.towardsSun.xyz; n=normalize(n);
    float range=sunShadowPages.depthRange.y-sunShadowPages.depthRange.x,nz=dot(n,s),lean=0.35+1.0-clamp(nz,0.0,1.0);
    vec2 g=abs(nz)<1e-4?vec2(0.0):vec2(dot(n,r),dot(n,up))/nz; float steep=length(g); if(steep>2.0)g*=2.0/steep;
    int columns=int(sunShadowPages.layoutInfo.x),rows=int(sunShadowPages.layoutInfo.y); bool down=sunShadowPages.layoutInfo.w>0.5;
    int level=int(clamp(floor(log2(max(length(p)*sunShadowEye.w/sunShadowPages.windows[0].w,1.0))+1e-3),0.0,7.0));
    for(;level<8;++level) {
        float texel=sunShadowPages.windows[level].w; vec3 o=w+n*(texel*sunShadowPages.depthRange.z*lean);
        vec2 at=vec2(dot(o,r),dot(o,up))/texel;
        float d=(sunShadowPages.depthRange.y-dot(o,s)-0.25*texel)/range;
        if(!(d>=0.0&&d<=1.0))return -1.0;      // behind the end of the maps an empty page would read as a shadow
#ifdef SHADE_HARD
        const int SIDE=2; at-=0.5; ivec2 a=ivec2(floor(at)); vec2 f=fract(at); vec3 wx=vec3(1.0-f.x,f.x,0.0),wy=vec3(1.0-f.y,f.y,0.0);
#else
        const int SIDE=3; ivec2 a=ivec2(floor(at)); vec2 f=fract(at); a-=1; at-=0.5; vec3 wx=vec3(1.0-f.x,1.0,f.x)*0.5,wy=vec3(1.0-f.y,1.0,f.y)*0.5;
#endif
        ivec2 A=a>>7,B=(a+SIDE-1)>>7; ivec4 slot=ivec4(pageSlot(A,level));
        if(A!=B) { if(A.x!=B.x)slot.y=pageSlot(ivec2(B.x,A.y),level); if(A.y!=B.y)slot.z=pageSlot(ivec2(A.x,B.y),level); slot.w=A.x==B.x?slot.z:A.y==B.y?slot.y:pageSlot(B,level); }
        if(any(lessThan(slot,ivec4(0))))continue;
        float lit=0.0; vec2 slope=g*texel/range;
        for(int y=0;y<SIDE;++y)for(int x=0;x<SIDE;++x) {
            ivec2 t=a+ivec2(x,y),q=t>>7,l=t&127; int k=q.y==A.y?(q.x==A.x?slot.x:slot.y):(q.x==A.x?slot.z:slot.w),row=k/columns;
            float z=texelFetch(SHADE_ATLAS,ivec2((k-row*columns)*128+l.x,down?row*128+127-l.y:(rows-1-row)*128+l.y),0).r;
            lit+=step(d+dot(slope,vec2(t)-at),z)*(x==0?wx.x:x==1?wx.y:wx.z)*(y==0?wy.x:y==1?wy.y:wy.z);
        }
        return lit;
    }
    return -1.0;
}
#endif
float sunMaps(vec3 p,vec3 n,float off) {
    if(u_quality.y<0.5||u_sunFar.x<-0.5)return 1.0;
    int from=u_sunFar.x>0.5?int(u_sunFarViewProj[0].w+0.5):0;     // the first nested map that holds everything
#ifdef SHADE_PAGES
    // [2].w: low over the ground the finest nested map is finer than any page and serves what it holds.
    float feet=1.0,own=0.0;
    if(from>0&&u_sunFarViewProj[2].w>0.5) {
        vec4 l=u_sunFarViewProj[0]; float k=0.5+2.0*(1.0-clamp(dot(n,aTo.xyz),0.0,1.0)); vec4 q=u_lightViewProj*vec4(p+n*off*k*u_sunFar.y/l.z,1.0);
        vec2 at=(q.xy-l.xy)*l.z; float e=max(abs(at.x),abs(at.y)),d=q.z*u_shadow.y+u_shadow.z; own=1.0-smoothstep(0.84,0.96,e);
        if(own>0.0&&d<1.0) {
            if(u_shadow.x>0.5)at.y=-at.y;
            ivec2 side=textureSize(tex0,0)/2; vec2 m=(at*0.5+0.5)*vec2(side)-0.5;
            feet=sunPlain(m,d,ivec2(0),side-1);
#if SHADE_TAPS>1 && !defined(SHADE_HARD)
            float texel=2.0/(l.z*float(side.x)); if(texel<u_sunFar.z*aTo.w*u_sunFar.w)feet=sunSoft(m,d,texel,u_sunFar.z,ivec2(0),side-1,feet);
#endif
        }
        if(own>0.999)return feet;
    }
    // [1].w: the nested maps hold the engine's models beside the virtual ones.
    // Towards the end of their reach they pass into the nested maps that are wider.
    float beyond=smoothstep(0.8,1.0,length(p)*sunShadowPages.right.w/SHADE_REACH);
    float kept=from>0&&beyond<1.0?pageShade(p,n):-1.0; if(kept>=0.0)kept=mix(kept,feet,own); bool models=kept>=0.0&&u_sunFarViewProj[1].w>0.5; if(kept>=0.0&&!models&&beyond<=0.0)return kept; if(models)from=0;
#endif
#if SHADE_TAPS==1
    // A phone looks into one map, the finest that holds the place, and does not blend it with the next.
    float k=0.5+2.0*(1.0-clamp(dot(n,aTo.xyz),0.0,1.0)); int c=int(u_sunFar.x+0.5);
    for(int i=0;i<max(c,1);++i) {
        vec4 l=c>0?u_sunFarViewProj[i]:vec4(0.0,0.0,1.0,0.0),q=u_lightViewProj*vec4(p+n*off*k*(c>0?u_sunFar.y/l.z:u_quality.w),1.0);
        vec2 at=(q.xy-l.xy)*l.z; float e=max(abs(at.x),abs(at.y)),d=q.z*u_shadow.y+u_shadow.z;
        if(e>=0.95)continue;
        if(d>=1.0)return 1.0;
        if(u_shadow.x>0.5)at.y=-at.y;
        ivec2 side=textureSize(tex0,0); if(c>0)side/=2; ivec2 lo=c>0?ivec2(i&1,i>>1)*side:ivec2(0);
        return mix(sunCompare(vec2(lo)+(at*0.5+0.5)*vec2(side)-0.5,d,lo,lo+side-1),1.0,i+1<c?0.0:smoothstep(0.84,0.95,e));
    }
    return 1.0;
#else
    float k=0.5+2.0*(1.0-clamp(dot(n,aTo.xyz),0.0,1.0)),sum=0.0,left=1.0;
    int c=int(u_sunFar.x+0.5); ivec2 side=textureSize(tex0,0); if(c>0)side/=2;
#ifndef SHADE_HARD
    // On airless worlds the widest sheet carries the shadows of distant hills.
    // The finer sheets still resolve the shadows of nearby stones inside the penumbra.
    float beyondRim=-1.0;
    if(c>1&&SHADE_STARK) {
        vec4 l=u_sunFarViewProj[c-1],q=u_lightViewProj*vec4(p,1.0);
        vec2 at=(q.xy-l.xy)*l.z; float d=q.z*u_shadow.y+u_shadow.z;
        float edge=max(abs(at.x),abs(at.y));
        if(edge<0.96&&d<1.0&&d>0.0) {
            if(u_shadow.x>0.5)at.y=-at.y;
            ivec2 lo=ivec2((c-1)&1,(c-1)>>1)*side;
            vec2 m=vec2(lo)+(at*0.5+0.5)*vec2(side)-0.5;
            // Keep the rim separate from the ground in front of it. One texel on this
            // sheet subtends the solar radius at this distance from the receiver.
            float scale=0.5*float(side.x)*l.z*u_sunFar.z*aTo.w;
            float limit=0.65/max(scale,1e-8);
            float rim=d>limit ? sunPlain(m,d-limit,lo,lo+side-1) : 1.0;
            if(rim<0.99999) {
                beyondRim=d-limit;
                float light=mix(smoothstep(0.0,1.0,rim),1.0,smoothstep(0.84,0.96,edge));
                if(light<0.001)return 0.0;
                left=light;
            }
        }
    }
#endif
    for(int i=from;i<max(c,1);++i) {
        vec4 l=c>0?u_sunFarViewProj[i]:vec4(0.0,0.0,1.0,0.0);
        vec4 q=u_lightViewProj*vec4(p+n*off*k*(c>0?u_sunFar.y/l.z:u_quality.w),1.0);
        vec2 at=(q.xy-l.xy)*l.z; float e=max(abs(at.x),abs(at.y)),d=q.z*u_shadow.y+u_shadow.z;
        if(e>=0.97)continue;
        float w=left*(1.0-smoothstep(0.84,0.96,e)),lit=1.0;
        if(d<1.0) {
            if(u_shadow.x>0.5)at.y=-at.y;
            ivec2 lo=c>0?ivec2(i&1,i>>1)*side:ivec2(0); vec2 m=vec2(lo)+(at*0.5+0.5)*vec2(side)-0.5;
#ifdef SHADE_HARD
            lit=sunPlain(m,d,lo,lo+side-1);
#else
            lit=sunLocal(m,d,lo,lo+side-1,beyondRim);
            float texel=2.0/(l.z*float(side.x)); if(c>0&&beyondRim<0.0&&texel<u_sunFar.z*aTo.w*u_sunFar.w)lit=sunSoft(m,d,texel,u_sunFar.z,lo,lo+side-1,lit);
#endif
        }
        sum+=w*lit; left-=w; if(left<0.01)break;
    }
    sum+=left;
#ifdef SHADE_PAGES
    if(kept>=0.0)return mix(models?min(kept,sum):kept,sum,beyond);
#endif
    return sum;
#endif
}
float sunShadeOff(vec3 p,vec3 n,float off) {
#ifdef AIR_ROOF
    return cloudLit(p,sunMaps(p,n,off));
#else
    return sunMaps(p,n,off);       // no air before it: such a shader takes the clouds elsewhere, as Herd.h does
#endif
}
float sunShade(vec3 p,vec3 n) { return sunShadeOff(p,n,1.0); }
vec3 acrossAt(vec3 up) {
    if(TILE(5).y>1.5){vec3 m=cross(g_across.xyz,g_along.xyz)+up;return normalize(g_across.xyz-m*(dot(g_across.xyz,up)/max(dot(m,up),0.05)));}
    return normalize(g_across.xyz-up*dot(g_across.xyz,up));
}
float wallShare(highp vec3 face,vec3 up,vec3 n,out highp vec3 axis){
    axis=face/max(length(face),1e-18); if(dot(axis,n)<0.0)axis=-axis;
    return (1.0-smoothstep(0.35,0.65,abs(dot(axis,up))))*step(0.5,dot(axis,axis));
}

in vec3 v_pos; in vec3 v_up; in vec2 v_uv; in vec3 v_haze; in vec3 v_left; in vec3 v_sun; in vec3 v_sky; in float v_sea; in vec4 v_season;
layout(location=0) out vec4 o_color;
// Sun on water: the slopes of the waves blur its image, more of them the wider the pixel.
vec3 glint(vec3 n,vec3 v,float rough) {
    vec3 h=normalize(v+aTo.xyz);
    float nh=max(dot(n,h),0.0),a2=rough*rough*rough*rough,d=nh*nh*(a2-1.0)+1.0,nl=max(dot(n,aTo.xyz),0.0),nv=max(dot(n,v),0.03);
    float f=0.02+0.98*pow(1.0-max(dot(h,v),0.0),5.0);
    return v_sun*(f*a2/(d*d*4.0*max(nv,nl)+1e-5)*nl);
}
#define AIRY 1
#define FROST 1
#define WET 1
#define NEAR 1

// A phone (ICE_LEAN) looks at the eight nearest cells instead of twenty-seven and takes fewer scales. ICE_LEAN itself stays undefined on a computer: what comes
// after this in the ground's shader asks only whether it is there, and as 0 it gave the tiles close by the water of a phone.
#ifdef ICE_LEAN
#define ICE_FEW 1
#else
#define ICE_FEW 0
#endif
const vec3 kIceSea=vec3(.60,.66,.71);
uint iceHash(ivec3 p,uint s){ uvec3 q=uvec3(p); uint h=s*0x9E3779B1u; h=(h^q.x)*0x85EBCA77u; h^=h>>15; h=(h^q.y)*0xC2B2AE3Du; h^=h>>13; h=(h^q.z)*0x27D4EB2Fu; h^=h>>16; return h*0x165667B1u^(h>>11); }
vec3 ice3(uint h){ return vec3(h&1023u,(h>>10)&1023u,(h>>20)&1023u)/1023.; }
// Set by a caller who sees the ice from high above: which copy of the 64 m his places are on. Then the cells never repeat; without it they do, every 64 m.
ivec3 iceFrom=ivec3(0); int iceEndless=0;
// The two nearest seeds of a lattice with `per` cells a metre. xy: way to them, z: hash of the nearest, w: hash of the pair.
vec4 iceCells(vec3 q,float per,uint s,out vec3 to){ vec3 x=q*per, i=floor(x), f=x-i; int cells=int(64.*per), wrap=iceEndless==1?-1:cells-1; ivec3 from=iceFrom*cells; float d1=9., d2=9.; uint a=0u, b=0u; to=vec3(0);
#if ICE_FEW
  ivec3 low=ivec3(floor(f-.5));
  for(int z=0;z<2;z++) for(int y=0;y<2;y++) for(int k=0;k<2;k++){ ivec3 o=low+ivec3(k,y,z);
#else
  for(int z=-1;z<2;z++) for(int y=-1;y<2;y++) for(int k=-1;k<2;k++){ ivec3 o=ivec3(k,y,z);
#endif
    uint h=iceHash((ivec3(i)+o+from)&wrap,s); vec3 e=vec3(o)+.5+(ice3(h)-.5)*.8-f; float d=dot(e,e); if(d<d1){ d2=d1; b=a; d1=d; a=h; to=e; } else if(d<d2){ d2=d; b=h; } }
  return vec4(sqrt(d1),sqrt(d2),float(a>>12&4095u)/4095.,float((a+b)>>12&4095u)/4095.); }
// White fractures and bubbles inside clear ice, seen at a depth below the surface. 0 clear, 1 white.
float iceInside(vec3 q,vec3 up,float pixel){ float w=0.; vec3 to;
  for(int k=ICE_FEW;k<3;k++){ float per=k==0?.5:k==1?2.:8., on=smoothstep(8.,24.,1./(per*pixel)); if(on<=0.) break; vec4 c=iceCells(q+sin(q.yzx*per*3.1)*.10/per+sin(q.zxy*per*7.3)*.04/per,per,uint(811+k),to); float gap=(c.y-c.x)/per, fine=max(.0012/per,pixel*.8); w=max(w,on*step(.45,c.w)*(exp(-gap*gap/(fine*fine))*(k==0?.35:.85)+exp(-gap*per*22.)*(k==0?.08:.26)*c.w)); }
  float on=ICE_FEW==1?0.:smoothstep(3.,8.,1./(64.*pixel)); if(on>0.){ vec4 c=iceCells(q,64.,817u,to); float s=.10+.16*c.z; w=max(w,on*.8*step(fract(c.z*37.),.20)*smoothstep(s,s*.5,c.x)); }
  return w; }
void iceSurface(vec3 q,vec3 up,float pixel,float height,float snow,float ice,inout vec3 N,inout vec3 albedo,inout float rough){
  float on=clamp(max(snow,ice),0.,1.); if(on<=0.) return; float lean=1.-dot(N,up), wall=smoothstep(.12,.5,lean)*(1.-smoothstep(1e5,2e5,height));
  if(ice>.1) albedo=mix(albedo,vec3(.78,.86,.90),iceInside(q-up*.02,up,pixel)*.7*ice);
  albedo=mix(albedo,mix(vec3(.30,.56,.68),vec3(.62,.77,.83),smoothstep(0.,4.,height)),wall*.6*on);      // a wall is old ice without snow
  albedo*=1.+wall*smoothstep(1.,4.,height)*(1.-smoothstep(1e4,2e4,height))*(.09*sin(height*1.7+sin(dot(q,vec3(.11,.13,.07))))+.06*sin(height*4.9));   // years of snow in the cliff of a berg
  albedo*=mix(vec3(1),mix(vec3(.42,.66,.74),vec3(1),smoothstep(-.02,.16,height)),wall);                  // wet at the water line
  rough=mix(rough,mix(.85,.12,ice),on);
  // Grains: each scale waits until it is wide enough to be seen.
  for(int k=0;k<3-2*ICE_FEW;k++){ float per=k==0?64.:k==1?256.:1024., w=smoothstep(2.,6.,1./(per*pixel))*mix(1.,.12,ice)*on; if(w<=0.) break; vec3 to; vec4 c=iceCells(q,per,uint(781+k),to); vec3 b=-to+up*dot(to,up); N=normalize(N+b*w*(k==0?.35:.6)); albedo*=1.+w*((smoothstep(0.,.25,c.y-c.x)-.8)*.20+(c.z-.5)*.14); } }
// Smooth noise with its slope, solid: walls, tops and undersides are all cut from the same block, so nothing is stretched over them.
vec4 iceNoise(vec3 x,uint s){ const mat3 turn=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6); x=turn*x+float(s%7u)*3.7; vec3 i=floor(x), w=x-i, u=w*w*w*(w*(w*6.-15.)+10.), du=30.*w*w*(w*(w-2.)+1.); ivec3 c=ivec3(i); float v[8]; vec3 g[8]; for(int k=0;k<8;k++){ ivec3 o=ivec3(k&1,(k>>1)&1,k>>2); g[k]=ice3(iceHash(c+o,s))*2.-1.; v[k]=dot(g[k],w-vec3(o)); }
  float k1=v[1]-v[0], k2=v[2]-v[0], k3=v[4]-v[0], k4=v[0]-v[1]-v[2]+v[3], k5=v[0]-v[2]-v[4]+v[6], k6=v[0]-v[1]-v[4]+v[5], k7=-v[0]+v[1]+v[2]-v[3]+v[4]-v[5]-v[6]+v[7];
  vec3 m=mix(mix(mix(g[0],g[1],u.x),mix(g[2],g[3],u.x),u.y),mix(mix(g[4],g[5],u.x),mix(g[6],g[7],u.x),u.y),u.z);
  return 1.5*vec4(v[0]+u.x*k1+u.y*k2+u.z*k3+u.x*u.y*k4+u.y*u.z*k5+u.z*u.x*k6+u.x*u.y*u.z*k7,(m+du*vec3(k1+u.y*k4+u.z*k6+u.y*u.z*k7,k2+u.z*k5+u.x*k4+u.z*u.x*k7,k3+u.x*k6+u.y*k5+u.x*u.y*k7))*turn); }
// Ice of a moon without air. Clear ice is seen through a surface that ions and dust have made dull: what stands in it lies at two
// depths and moves against the surface as the eye does. The grains of frost are those of the snow in Macro.h.
// Frost, clear ice and dust part along single grains, finer than the tiles know: each share is drawn to a border, and the colour goes
// with it (frost and ice are about so much brighter than the dust between them).
void crustParts(vec3 q,float pixel,inout float snow,inout float ice,inout vec3 albedo){
  float s=clamp(snow+ice,0.,1.), free=4.*s*(1.-s), mixed=4.*ice*(1.-ice); if(max(free,mixed)<.02) return;
  float n=0., a=.30, t, c; for(int k=0;k<6-3*ICE_FEW;k++){ float per=k==0?1.3:k==1?4.1:k==2?13.:k==3?41.:k==4?130.:430., on=smoothstep(2.5,6.,1./(per*pixel)); if(on<=0.) break; n+=iceNoise(q*per,uint(877+k)).x*a*on; a*=1.12; }
  t=smoothstep(.15,.85,s+n*free*.75); c=smoothstep(.15,.85,ice+n*mixed*.75); const vec3 r=vec3(1.1,1.35,1.6);
  albedo*=(1.+t*r)/(1.+s*r); ice=min(c,t); snow=t-ice; }
void crustSurface(vec3 q,vec3 up,vec3 V,float pixel,float snow,float ice,inout vec3 N,inout vec3 albedo,inout float rough){
  if(ice>.05){ vec3 T=refract(-V,normalize(mix(up,N,.5)),1./1.31); float l=dot(albedo,vec3(.3,.59,.11)), w=0.;
    for(int k=0;k<2-ICE_FEW;k++){ float d=k==0?.003:.035; w=max(w,iceInside(q+T*d,up,pixel)*(k==0?1.:.6)); }
    vec4 n=iceNoise(q*2.3+T*.1,873u), m=iceNoise(q*31.+T*.2,874u); float cloud=smoothstep(-.35,.55,n.x+.5*m.x*smoothstep(2.,6.,.03/pixel));
    vec3 c=mix(l*vec3(.58,.76,.88),l*vec3(.92,1.04,1.10),cloud); c=mix(c,vec3(max(l*1.7,.45))*vec3(.94,1.,1.04),w*mix(.12,.6,smoothstep(-.25,.45,m.y+n.y))); albedo=mix(albedo,c,ice); }
  rough=mix(.92,.42,ice); }
vec3 crustLight(vec3 q,vec3 N,vec3 up,vec3 V,vec3 S,vec3 E,vec3 base,float snow,float ice,float dist){
  float mu=dot(N,S), on=clamp(snow+ice,0.,1.), wrap=max((mu+.5)/1.5,0.)-max(mu,0.), day=max(dot(up,S),0.);
  vec3 L=base*E*(wrap*mix(vec3(.36,.42,.48),vec3(.50,.80,1.),ice)+day*mix(vec3(.05,.06,.07),vec3(.09,.15,.19),ice))*on;      // a side turned from the star glows with what came through
  vec3 H=normalize(V+S); float F=.02+.98*pow(1.-max(dot(V,H),0.),5.); L+=E*ice*F*step(0.,mu)*(pow(max(dot(N,H),0.),22.)*2.2+pow(max(dot(N,H),0.),160.)*3.);
  if(snow>.3&&dist<8.){ float per=dist<.35?1024.:dist<1.6?256.:64.; vec3 x=q*per, i=floor(x), f=x-i; uint h=iceHash(ivec3(i)&(int(64.*per)-1),771u); vec3 r=ice3(h); if(r.x>.965){ vec3 m=normalize(N+(ice3(h*31u+7u)-.5)*1.5);   // crystals that happen to face the star
    L+=E*pow(max(dot(m,H),0.),260.)*smoothstep(.42,.05,length(f-.5))*1.3*(.3+.7*r.y)*smoothstep(8.,3.,dist)*snow; } }
  return L; }
// p: metres in the axes of the berg, y above the still sea. step: of its mesh. snow, blue, light: IcebergShape::Look. ice comes back as the share of clear ice for iceLight().
void bergSurface(vec3 p,vec3 up,float step_,float pixel,float snow,float blue,float light,inout vec3 N,out vec3 albedo,out float ice,out float rough){
  vec3 G=N, bump=vec3(0); float shells=0., wall=1.-smoothstep(.45,.85,dot(N,up)), wet=smoothstep(.5,-.4,p.y);
  // What the mesh is too coarse for: the same broken shells, smaller and smaller.
  float rough_=smoothstep(-.35,.45,iceNoise(p*.09,859u).x+.6*iceNoise(p*.41,860u).x), l=min(step_*4.,4.); for(int k=0;k<9;k++){ float on=smoothstep(2.,5.,l/pixel)*(1.-smoothstep(2.,4.,l/step_)*.999); if(l<pixel*2.||l<.004) break; vec4 n=iceNoise(p/l+float(k)*17.3,uint(831+k)); float a=l>.25?.16:l>.03?.12:.07; a*=mix(.18,1.,k<2?rough_:1.-rough_*.5); bump-=mix(n.yzw*.6,sign(n.x)*n.yzw*smoothstep(0.,.10,abs(n.x)),rough_)*a*on*mix(1.,.22,snow); shells+=(.3-abs(n.x))*on*.4*rough_; l*=.47; }
  N=normalize(G+(bump-G*dot(bump,G)));
  // Years of snow: bands along the walls, whiter and bluer, bent a little; meltwater leaves streaks that follow the fall.
  float bend=iceNoise(p*.021,861u).x*3.+iceNoise(p*.13,862u).x*.5, y=p.y+bend, band=0.; for(int k=0;k<3;k++){ float t=k==0?2.6:k==1?.7:.19; band+=iceNoise(vec3(p.x*.02,y,p.z*.02)/t*vec3(1,1,1),uint(864+k)).x*smoothstep(2.,5.,t/pixel)*(k==0?.6:.5); }
  float streak=iceNoise(vec3(p.x,p.y*.07,p.z)*1.7,868u).x*smoothstep(2.,5.,.6/pixel)+iceNoise(vec3(p.x,p.y*.07,p.z)*7.,869u).x*smoothstep(2.,5.,.14/pixel)*.6, blot=iceNoise(p*.35,870u).x;
  float b=clamp(blue+wall*(.16+band*.75+streak*.22)*(1.-wet*.6)+blot*.12,0.,1.); snow*=1.-smoothstep(.25,.0,p.y);
  vec3 firn=vec3(.74,.785,.825), white=vec3(.60,.70,.765), deep=mix(vec3(.17,.43,.58),vec3(.34,.60,.70),clamp(.5+blot*.6,0.,1.)); vec3 c=mix(white,deep,b*.85);
  if(b>.2) c=mix(c,vec3(.75,.84,.89),iceInside(p-up*.02,up,pixel)*.6*b);
  c*=1.+.22*clamp(light+shells*.8,-1.,1.); c=mix(c,vec3(.10,.34,.48),smoothstep(-.35,-1.1,light+shells*.5)*.5);      // light that has gone deep comes back blue
  albedo=mix(c,firn*(1.+.05*blot),snow); albedo*=mix(vec3(.62,.80,.86),vec3(1),smoothstep(-.1,.7,p.y)); ice=(1.-snow)*mix(.35,1.,b); rough=mix(.85,.16,ice); }
vec3 iceLight(vec3 q,vec3 N,vec3 V,vec3 S,vec3 E,vec3 sky,float ice,float dist){
  vec3 H=normalize(V+S); float nh=max(dot(N,H),0.), nv=max(dot(N,V),.02), F=.02+.98*pow(1.-nv,5.);
  vec3 L=sky*F*.75*ice+E*pow(nh,mix(28.,420.,ice))*mix(.035,1.1,ice)*(.04+.96*pow(1.-max(dot(V,H),0.),5.))*4.;
  if(ice<.6&&dist<14.){ float per=dist<1.2?512.:dist<4.?128.:64.; vec3 x=q*per, i=floor(x), f=x-i; uint h=iceHash(ivec3(i)&(int(64.*per)-1),771u); if(ice3(h).x>.90){ vec3 m=normalize(N+(ice3(h*31u+7u)-.5)*1.5);   // single crystals that happen to face the sun
    L+=E*pow(max(dot(m,H),0.),500.)*smoothstep(.5,.1,length(f-.5))*9.*smoothstep(14.,7.,dist)*(1.-ice); } }
  return L; }

#ifndef GENESIS_CORNERS
#define GENESIS_CORNERS
void cornersOf(ivec3 a,ivec3 b,out uvec4 lo,out uvec4 hi) { uvec2 x=uvec2(a.x,b.x)*0x85EBCA77u; x^=x>>15; uvec4 h=(x.xyxy^uvec4(a.yy,b.yy))*0xC2B2AE3Du; h^=h>>13; lo=(h^uint(a.z))*0x27D4EB2Fu; lo^=lo>>16; hi=(h^uint(b.z))*0x27D4EB2Fu; hi^=hi>>16; }
// Eight numbers of -1..1 mixed by f.
float cornersMix(ivec3 a,ivec3 b,vec3 f) { uvec4 l,h; cornersOf(a,b,l,h); vec4 u=vec4(l>>8)/8388607.5-1.0,v=vec4(h>>8)/8388607.5-1.0; u=mix(vec4(u.xz,v.xz),vec4(u.yw,v.yw),f.x); vec2 w=mix(u.xz,u.yw,f.y); return mix(w.x,w.y,f.z); }
#endif

float snowHash(ivec3 c) { uvec3 u=uvec3(c); uint h=u.x*0x85EBCA77u; h^=h>>15; h=(h^u.y)*0xC2B2AE3Du; h^=h>>13; h=(h^u.z)*0x27D4EB2Fu; h^=h>>16; return float(h>>8)/8388607.5-1.0; }
// Slope and value; it repeats after `wrap` cells, powers of two. snowWide() never does: `from` is the cell the place is counted from.
vec4 snowMix(vec3 f,ivec3 i,ivec3 j) {
    vec3 u=f*f*(3.0-2.0*f),d=6.0*f*(1.0-f);
    uvec4 lo,hi; cornersOf(i,j,lo,hi); vec4 A=vec4(lo>>8)/8388607.5-1.0,B=vec4(hi>>8)/8388607.5-1.0;
    vec4 x0=vec4(A.xz,B.xz),x1=vec4(A.yw,B.yw),x=mix(x0,x1,u.x),s=x1-x0; vec2 y=mix(x.xz,x.yw,u.y),t=x.yw-x.xz,q=mix(s.xz,s.yw,u.y);
    return vec4(mix(q.x,q.y,u.z)*d.x,mix(t.x,t.y,u.z)*d.y,(y.y-y.x)*d.z,mix(y.x,y.y,u.z));
}
vec4 snowNoise(vec3 p,ivec3 wrap) { vec3 k=floor(p); ivec3 i=ivec3(k)&(wrap-1); return snowMix(p-k,i,(i+1)&(wrap-1)); }
vec4 snowWide(vec3 p,ivec3 from) { vec3 k=floor(p); ivec3 i=ivec3(k)+from; return snowMix(p-k,i,i+1); }
float snowSkin(vec3 at,vec3 wide,ivec3 block,mat3 turn,vec3 up,float much,float px,inout vec3 base,inout vec3 n,inout float rough) {
    float on=smoothstep(0.25,0.7,much)*smoothstep(0.9,0.3,px),open=1.0; if(on<=0.0)return 1.0;
    // Drifts a metre wide and four long; ledges run along them, thick where the wind has laid most.
    vec3 slope=vec3(0.0); vec4 a=snowWide(wide*vec3(1.0,0.25,1.0),block*ivec3(4096,1024,4096)); slope+=a.xyz*vec3(1.0,0.25,1.0)*0.13;
    float w=smoothstep(0.30,0.09,px);
    if(w>0.0) {
        vec3 k=vec3(4.0,0.5,4.0); vec4 b=snowWide(wide*k+vec3(a.w*2.0,a.x*0.3,a.w*1.5),block*ivec3(16384,2048,16384));
        float e=clamp((b.w-0.02+a.w*0.35)/0.34,0.0,1.0),high=e*e*(3.0-2.0*e); slope+=b.xyz*k*(6.0*e*(1.0-e)/0.34*0.020*w); open-=0.34*w*(1.0-high);
    }
#ifndef SNOW_LEAN
    w=smoothstep(0.035,0.010,px);
    // The lattices of the small ones are turned by the angle of a triangle 3, 4, 5, or lumps would stand in rows.
    const mat3 A=mat3(3.0,-4.0,0.0,4.0,3.0,0.0,0.0,0.0,5.0),B=mat3(5.0,0.0,0.0,0.0,3.0,-4.0,0.0,4.0,3.0);
    if(w>0.0) {
        vec4 c=snowNoise(A*at*2.0,ivec3(128)); slope+=c.xyz*A*2.0*0.0105*w; open+=0.10*c.w*w;
        float f=w*smoothstep(0.009,0.003,px); if(f>0.0) { vec4 e=snowNoise(B*(A*at)*2.0+c.zxy*0.45,ivec3(128)); slope+=e.xyz*B*A*2.0*0.0016*f; open+=0.05*e.w*f; }
    }
    w=smoothstep(0.0022,0.0007,px);
    if(w>0.0) { vec4 g=snowNoise(B*at*64.0,ivec3(4096)),h=snowNoise(A*(B*at)*32.0+g.yzx*0.4,ivec3(2048)); slope+=(g.xyz*B*64.0*0.00030+h.xyz*A*B*32.0*0.00013)*w; open+=(0.07*g.w+0.05*h.w)*w; }
#endif
    vec3 s=turn*slope; s-=up*dot(s,up);
    n=normalize(n-s*on); open=mix(1.0,open,on);
    base*=mix(vec3(1.0),mix(vec3(0.42,0.52,0.66),vec3(0.80),open),on);      // light that comes out of a hollow has gone a longer way through ice, which takes the red
    rough=mix(rough,0.85,on); return open;
}
#ifndef SNOW_LEAN
// Faces of single crystals: one in a cell, as wide as a pixel or two whatever the height, turned at random. It flashes when it throws the star at the eye.
vec3 snowSpark(vec3 at,vec3 n,vec3 v,vec3 sun,float much,float px) {
    float l=max(log2(max(px*3.0,0.0008)*1024.0),0.0),k=floor(l),on=smoothstep(0.3,0.8,much)*smoothstep(0.02,0.004,px)*smoothstep(0.0,0.1,dot(n,sun)); if(on<=0.0)return vec3(0.0);
    vec3 h=normalize(v+sun),sum=vec3(0.0);
    for(int o=0;o<2;o++) {
        float size=exp2(k+float(o))/1024.0,part=o==0?1.0-(l-k):l-k; vec3 q=at/size,c=floor(q),f=q-c-0.5; ivec3 i=ivec3(c)&(int(64.0/size+0.5)-1);
        vec3 r=vec3(snowHash(i),snowHash(i.yzx+17),snowHash(i.zxy+31)),face=normalize(n*0.8+r); float hit=smoothstep(0.985,0.998,dot(face,h)),near=smoothstep(0.42,0.12,length(f-r.zxy*0.25));
        sum+=hit*near*part*mix(vec3(1.0),clamp(1.0+r*0.35,0.0,2.0),0.6);
    }
    return sum*on;
}
#endif

uniform highp sampler2D tex13;
int printN=0; vec4 printA[8],printB[8]; float printMost=0.0001;
float printHeight(vec3 q,vec3 up,float wob) {
    float near=9.0,deep=0.0;
    for(int i=0;i<printN;i++) {
        vec4 A=printA[i],B=printB[i]; vec3 d=q-A.xyz; d-=64.0*floor(d/64.0+0.5);
        float l=dot(B.xyz,B.xyz),u=dot(d,B.xyz)/l,v=dot(d,cross(up,B.xyz))/(sqrt(l)*B.w),r=length(vec2(u,v))+0.06*cos(9.0*v)*smoothstep(0.1,0.8,u)+wob;
        if(r>2.2)continue;
        float t=clamp(0.5+(near-r)/0.9,0.0,1.0); near=mix(near,r,t)-0.45*t*(1.0-t); deep=mix(deep,A.w,t);      // the wall between two that touch has fallen in
    }
    return deep*(0.26*smoothstep(0.84,1.12,near)*(1.0-smoothstep(1.12,1.6,near))-1.0+smoothstep(0.62,1.04,near));
}
void snowPrints(vec3 at,vec3 up,float high,mat3 turn,vec3 v,vec3 sun,float much,float soft,float px,inout vec3 base,inout vec3 n,inout float rough,inout float open,inout float shade) {
    float on=max(smoothstep(0.25,0.7,much),soft)*smoothstep(0.16,0.06,px); if(on<=0.0||textureSize(tex13,0).x<128)return;
    vec3 q=at-up*high; ivec3 c=ivec3(floor(q*2.0))&127; vec3 a=abs(up);
    vec4 cell=texelFetch(tex13,a.x>=a.y&&a.x>=a.z?c.yz:a.y>=a.z?c.zx:c.xy,0); if(cell.x<0.5)return;
    printN=0; printMost=0.0001;
    for(int i=0;i<8;i++) {
        float two=cell[i>>1]; int id=(i&1)==0?int(mod(two,4096.0)+0.5):int(floor(two/4096.0)); if(id==0)break; id=(id-1)*2;
        vec4 A=texelFetch(tex13,ivec2(id&127,128+(id>>7)),0),B=texelFetch(tex13,ivec2((id&127)+1,128+(id>>7)),0); vec3 d=q-A.xyz; d-=64.0*floor(d/64.0+0.5);
        float far=1.72*max(length(B.xyz),B.w)+0.1; if(dot(d,d)>far*far)continue;
        printA[printN]=A; printB[printN]=B; printN++; printMost=max(printMost,A.w);
    }
    if(printN==0)return;
    float wob=snowNoise(at*16.0,ivec3(1024)).w*0.07*smoothstep(0.05,0.015,px),h=printHeight(q,up,wob),deep=printMost; vec3 V=v*turn,S=sun*turn;
#ifndef SNOW_LEAN
    // The level the mesh has is that of the snow round about: where it is lower the ray goes on, away from the eye.
    if(h<0.0) {
        vec3 slide=(V-up*dot(V,up))/max(dot(V,up),0.25); slide*=min(1.0,0.1/max(length(slide)*deep,1e-5)); float t=0.0,was=0.0,before=-h,part=deep/8.0;
        for(int i=0;i<8;i++) { was=t; t+=part; float g=printHeight(q-slide*t,up,wob); if(-g<=t) { float a=before-was,b=t+g; t=was+part*a/max(a+b,1e-6); break; } before=-g; }
        q-=slide*t; h=printHeight(q,up,wob);
    }
#endif
    float e=max(px*0.7,0.005); vec3 X=normalize(cross(up,abs(up.y)<0.9?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0))),Y=cross(up,X);
    vec3 slope=X*(printHeight(q+X*e,up,wob)-printHeight(q-X*e,up,wob))+Y*(printHeight(q+Y*e,up,wob)-printHeight(q-Y*e,up,wob)); slope/=2.0*e;
    float low=clamp(-h/deep,0.0,1.0),lift=dot(S,up);
#ifdef SNOW_LEAN
    const int kLook=2;
#else
    const int kLook=6;
#endif
    if(lift>0.02&&h<deep*0.2) {
        vec3 to=(S-up*lift)/lift; float far=min(deep*1.3-h,0.1/max(length(to),1e-3)),hid=0.0; for(int i=1;i<=kLook;i++) { float s=far*(float(i)-0.4)/float(kLook); hid=max(hid,(printHeight(q+to*s,up,wob)-h-s)/(0.12*deep+0.10*s)); }
        shade*=1.0-on*clamp(hid,0.0,1.0);
    }
    n=normalize(mix(n,normalize(turn*up),0.5*low*on)-turn*slope*on);      // trodden flat: the ledges of the wind are gone in it
    open*=1.0-0.55*low*on; base*=mix(vec3(1.0),mix(vec3(0.86,0.84,0.82),vec3(0.80,0.88,0.96),smoothstep(0.25,0.7,much)),low*on); rough=mix(rough,0.7,low*on*smoothstep(0.25,0.7,much));
}
#define MC_REEF 1
#define MC_P highp
uniform highp sampler2DArray tex9;
uniform highp sampler2DArray tex10;
#define MC_FORM tex9
#define MC_LOOK tex10
#define MC_LEAN 0
layout(std140) uniform U3 { vec4 mcAxis[3]; ivec4 mcBlock; vec4 mcFlat[3]; vec4 mcMore; vec4 mcReady[3]; vec4 mcForm[12]; vec4 mcMean[12]; vec4 mcOwn[12]; vec4 uMcA[12]; vec4 uMcB[12]; vec4 uMcG[12]; vec4 uMcS[12]; vec4 uMcT[12]; uvec4 uMcK[12]; vec4 uMcL[108]; vec4 mcBedA[12]; vec4 mcBedB[12]; vec4 mcBedC[12]; vec4 mcLeafA[12]; vec4 mcLeafB[12]; vec4 mcNear[3]; ivec4 mcNearBlock; ivec4 mcThrift; vec4 mcSward; vec4 mcSwardB; vec4 mcSwardC[3]; };
#define MC_STEPS 4
#define MC_POPULATIONS 3

uint macroMix32(uint x){ x^=x>>16u; x*=0x7feb352du; x^=x>>15u; x*=0x846ca68bu; x^=x>>16u; return x; }
float macroHash(uint seed,ivec2 cell,uint channel){ uint h=macroMix32(seed^macroMix32(uint(cell.x))^macroMix32(uint(cell.y)^0xa942d51bu)^macroMix32(channel)); return float(h>>8u)*(2.0/16777215.0)-1.0; }
float mcSunny=1.;    // share of starlight that comes to this pixel at all, set before macroGround(): where grass shades the ground, leaves and grains need no shadows of their own
#ifdef MC_GRAINS

uvec2 mcDice(ivec2 c,uint k){ uint h=(uint(c.x)*0x9E3779B1u)^(uint(c.y)*0x85EBCA77u+k); h^=h>>15; h*=0x2C1B3C6Du; h^=h>>12; h*=0x297A2D39u; h^=h>>15; uint g=(h^0x9E3779B9u)*0xC2B2AE3Du; g^=g>>14; g*=0x27D4EB2Fu; g^=g>>16; return uvec2(h,g); }
vec4 mcBytes(uint h){ return vec4(uvec4(h,h>>8,h>>16,h>>24)&255u)/255.; }
struct McHit { float t; vec3 n; uvec2 id; float r, z; };
float mcPitch=8.;        // metres of a block that a whole number of cells fills
// Grains of one size along the ray o + v t, t from a to b; keeps the last one the ray leaves, which is the first the eye meets.
// angular: how deep faces are cut into them; below nothing: only whether something stands in the way, asked of balls that much smaller, for a shadow of half
// a millimetre does not tell the faces that threw it, and they are the dearest part of a grain.
void mcPile(ivec2 block,float cell,float keep,vec2 wide,vec2 lies,float angular,float flat_,uint key,vec3 o,vec3 v,float a,float b,inout McHit hit){
  float n=floor(mcPitch/cell+.5); cell=mcPitch/n; ivec2 start=block*int(n); float top=lies.y+wide.y,low=lies.x-wide.y*.5; o/=cell; float t0=max(a/cell,(low-o.z)/v.z),t1=min(b/cell,(top-o.z)/v.z); if(t1<=t0||max(hit.t,a)>=(top-o.z)/v.z*cell) return;
  // What has been looked at a step before is not asked again, and what cannot come before the grain that is there is left as soon as that is known: the same picture for less.
  vec2 was=vec2(1e6); int steps=int(clamp(ceil((t1-t0)*length(v.xy)/.8),1.,float(MC_STEPS)));
  for(int s=0;s<steps;s++){ float ts=mix(t1,t0,(float(s)+.5)/float(steps)); if(hit.t>0.&&hit.t/cell>ts+(t1-t0)/float(steps)) break; vec2 c0=floor(o.xy+v.xy*ts-.5),past=was; was=c0; if(c0==past) continue;
    for(int k=0;k<4;k++){ vec2 c=c0+vec2(k&1,k>>1),off=c-past; if(min(off.x,off.y)>-.5&&max(off.x,off.y)<1.5) continue; uvec2 id=mcDice(ivec2(c)+start,key); vec4 e=mcBytes(id.x),g=mcBytes(id.y); if(g.w>keep) continue;
      float r=mix(wide.x,wide.y,e.x*e.x); if(angular<0.) r*=-angular; vec3 m=vec3(c+.5+(e.yz-.5)*.62,mix(lies.x,lies.y,e.w));
      vec3 w=o-m,c1=w-v*dot(w,v); float over=r*r*1.02-dot(c1,c1); if(over<0.||(sqrt(over)-dot(w,v))*cell<=max(hit.t,a)) continue;      // past its ball, or all of the ball behind the grain that is there
      // Turned by a quaternion; flat ones lie rather than stand.
      vec4 q=vec4(g.xyz*2.-1.,.9+flat_); q.xz*=1.-.6*flat_; q=normalize(q); vec3 R=r*vec3(1.,1.-.45*g.y*flat_-.18*g.x,1.-.62*flat_-.22*g.z*(1.-flat_)).xzy;
      #define MCQ(x) ((x)+2.*cross(cross((x),q.xyz)+q.w*(x),q.xyz))
      vec3 Q=MCQ(w)/R,D=MCQ(v)/R; Q=Q.xzy; D=D.xzy; vec3 RR=R.xzy; float A=dot(D,D),B=dot(Q,D),C=dot(Q,Q)-1.,d=B*B-A*C; if(d<=0.) continue; d=sqrt(d); float in_=(-B-d)/A,out_=(-B+d)/A; vec3 face=vec3(0); if(out_*cell<=max(hit.t,a)) continue;
      if(angular<0.){ if(out_<=t1+2.){ hit.t=out_*cell; hit.id=id; } continue; }
      if(angular>0.){ vec4 z=mcBytes(id.x*0x9E3779B1u^id.y); for(int f=0;f<6;f++){ float h=6.2831853*(z[f&3]+float(f)*.31),y=1.-(float(f)+.5+(g[f&3]-.5)*.9)/3.; vec3 pn=vec3(sqrt(max(1.-y*y,0.))*vec2(cos(h),sin(h)),y); float l=dot(pn,D),k_=(mix(1.02,.55+.33*z[(f+1)&3],angular)-dot(pn,Q))/l; if(l>0.){ if(k_<out_){ out_=k_; face=pn; } } else in_=max(in_,k_); } }
      if(out_<=in_||out_*cell<=max(hit.t,a)||out_>t1+2.) continue;
      vec3 P=Q+D*out_,N=dot(face,face)>0.?normalize(mix(P,face,.55+.4*angular)):P; N=(N/RR).xzy; vec4 u=vec4(-q.xyz,q.w); N=normalize(N+2.*cross(cross(N,u.xyz)+u.w*N,u.xyz)); hit=McHit(out_*cell,N,id,r*cell,(o.z+v.z*out_)*cell); } } }
// The same on a lattice turned by the angle of a triangle 3, 4, 5, which meets the blocks of 8 m again every 1.6 m: two such piles have no rows in common.
void mcPileTurned(ivec2 block,float cell,float keep,vec2 wide,vec2 lies,float angular,float flat_,uint key,vec3 o,vec3 v,float a,float b,inout McHit hit){
  const mat2 T=mat2(.6,-.8,.8,.6); McHit h=hit; mcPitch=1.6; mcPile(ivec2(3*block.x+4*block.y,3*block.y-4*block.x),cell,keep,wide,lies,angular,flat_,key,vec3(T*o.xy,o.z),vec3(T*v.xy,v.z),a,b,h); mcPitch=8.; if(h.t!=hit.t){ h.n.xy=h.n.xy*T; hit=h; } }
#endif

#if MC_LEAN
// A phone multiplies whole numbers slowly and keeps arrays that are read by a counted index in slow memory: the lean kind asks a shorter hash and has neither arrays nor loops.
uint mcRoll(ivec2 c,uint k){ uint h=(uint(c.x)*0x9E3779B1u)^(uint(c.y)*0x85EBCA77u+(k<<20)+k); h^=h>>15; h*=0x2C1B3C6Du; return h^(h>>13); }
float mcHash(ivec2 c,uint k){ return float(mcRoll(c,k)>>8)*(2./16777215.)-1.; }
#else
float mcHash(ivec2 c,uint k){ return macroHash(k,c,0u); }
#endif
float mcNoise(ivec2 b,vec2 p,float size,uint k){ int m=int(8./size+.5); vec2 q=p/size,c=floor(q),f=q-c; f=f*f*(3.-2.*f); ivec2 a=b*m+ivec2(c); return mix(mix(mcHash(a,k),mcHash(a+ivec2(1,0),k),f.x),mix(mcHash(a+ivec2(0,1),k),mcHash(a+ivec2(1,1),k),f.x),f.y); }
#ifdef MC_GRAINS

struct McLeaf { float t; vec3 n; uvec2 id; vec2 at; float size, z; };
// Leaves of one layer along the ray o + v t between a and b; keeps the last one the ray leaves. at: along and across the leaf, metres.
void mcStrew(ivec2 block,float cell,vec4 A,vec4 B,float base,uint key,vec3 o,vec3 v,float a,float b,inout McLeaf hit){
  float N=floor(8./cell+.5); cell=8./N; vec2 mid=o.xy+v.xy*clamp((base-o.z)/v.z,a,b), c0=floor(mid/cell); float slip=B.x*1.1*length(v.xy)/abs(v.z);
  for(int k=0;k<9;k++){ ivec2 c=ivec2(c0)+ivec2(k%3-1,k/3-1); uvec2 id=mcDice(c+block*int(N),key); vec4 e=mcBytes(id.x),g=mcBytes(id.y); if(e.x>A.w) continue;      // towards a border the leaves are fewer; the last of them shrink, or it would cut them
    float whole=smoothstep(0.,.10,A.w-e.x)+.001,L=A.y*(.62+.38*e.y)*.5*whole,W=A.z*(.70+.30*e.z)*whole,w=e.w*6.2831853; vec2 m0=mid-(vec2(c)+.5+(g.xy-.5)*.8)*cell; if(dot(m0,m0)>(L+W+slip)*(L+W+slip)) continue; vec4 u=mcBytes(id.x*0x9E3779B1u^id.y); vec2 X=vec2(cos(w),sin(w)); vec3 q=o-vec3((vec2(c)+.5+(g.xy-.5)*.8)*cell,base+B.x*.30*(u.x-.3)); vec2 p=vec2(dot(q.xy,X),dot(q.xy,vec2(-X.y,X.x))),d=vec2(dot(v.xy,X),dot(v.xy,vec2(-X.y,X.x)));
    // z = lean x + roll y + bow x^2 + curl y^2
    float lean=(g.z-.5)*B.x*1.3/L,roll=(g.w-.5)*.5*B.y,bow=(u.y-.35)*B.x*1.2/(L*L),curl=(u.z-.18)*B.y*.62/W;
    // The sheet stays within `tall` of its middle, so the ray meets it no farther aside than it slips in that height. Most strips of a palm go here: they are fourteen times as long as wide.
    float E=A.x<1.5?W*1.6:W*1.2,tall=(abs(lean)+abs(bow)*L)*L+(abs(roll)+abs(curl)*E)*E,slip_=(tall+B.x*.30*abs(u.x-.3))/abs(v.z); if(abs(dot(m0,vec2(-X.y,X.x)))>E+slip_*abs(d.y)||abs(dot(m0,X))>L+slip_*abs(d.x)) continue;
    float qa=bow*d.x*d.x+curl*d.y*d.y,qb=lean*d.x+roll*d.y+2.*(bow*p.x*d.x+curl*p.y*d.y)-v.z,qc=lean*p.x+roll*p.y+bow*p.x*p.x+curl*p.y*p.y-q.z,D=qb*qb-4.*qa*qc; if(D<0.) continue; D=sqrt(D);
    for(int s=0;s<2;s++){ float t; if(abs(qa)<1e-5){ if(s==1) break; t=-qc/qb; } else t=(-qb+(s==0?D:-D))/(2.*qa); if(t<max(a,hit.t)||t>b) continue; vec2 x=p+d*t; float l=x.x/L; if(abs(l)>1.) continue;
      float edge; if(A.x<1.5){ float r=1.-l*l; edge=W*r*(.80+.36*l*-.6+.14*sin(l*19.+u.w*40.)*r)*1.25; } else edge=W*min(1.,(1.-l)*2.2+.10)*(1.-.18*sin(l*7.+u.w*30.)*sin(l*3.+e.z*20.));
      // Bites and torn ends.
      if(A.x<2.5){ float tear=sin(x.y*(A.x<1.5?260.:900.)+u.w*50.)*.5+.5; if(l<-.93+.10*tear||(u.w>.62&&length(vec2((l-(u.x-.5)*1.4)*L*.8,abs(x.y)-edge))<W*.42*u.y)) continue; }
      if(abs(x.y)>edge) continue; vec3 m=vec3(-(lean+2.*bow*x.x),-(roll+2.*curl*x.y),1.); m=normalize(vec3(X*m.x+vec2(-X.y,X.x)*m.y,m.z)); hit=McLeaf(t,m,id,x,edge,o.z+v.z*t); } } }
void mcLitter(int i,vec4 A,vec4 B,ivec2 block,vec2 p,float px,float away,vec3 v,vec3 sun,inout vec3 alb,inout vec3 n,inout float rough,inout float sky,inout float lit){
  float seen=smoothstep(3.,1.1,px/A.z)*(MC_LEAN==1?smoothstep(.002,.0014,px):smoothstep(.03,.016,px)); if(seen<=0.) return; uint key=uint(5000+i*7); vec3 w=normalize(vec3(v.xy,max(v.z,.20))),o=vec3(p,0); float far=.6,cell=A.x>1.5?A.y*.46:A.y*.66,free=min(far,away*.92);      // a leaf above the eye is behind it
  McLeaf hit=McLeaf(0.,vec3(0,0,1),uvec2(0),vec2(0),0.,0.);
  for(int k=0;k<3;k++) mcStrew(block,cell,A,B,B.x*(.15+.33*float(k)),key+uint(k),o,w,0.,free,hit);
  bool leaf=hit.t>0.; vec3 at=o+w*hit.t; float s=1.;
  if(sun.z>.02&&mcSunny>.004){ vec3 l=normalize(vec3(sun.xy,max(sun.z,.22))); McLeaf z=McLeaf(.0006,vec3(0),uvec2(0),vec2(0),0.,0.); for(int k=0;k<3;k++){ mcStrew(block,cell,A,B,B.x*(.15+.33*float(k)),key+uint(k),at+vec3(0,0,.0004),l,.0006,far,z); if(z.t>.0006) break; } if(z.t>.0006&&z.id!=hit.id) s=A.x<2.5?.16:.3; }
  float open=mix(.42,1.,smoothstep(-.2,1.1,hit.z/B.x));
  if(leaf){ px*=max(1.-hit.t/away,.04); vec4 e=mcBytes(hit.id.x^hit.id.y*0x85EBCA77u),g=mcBytes(hit.id.y); float x=hit.at.x,y=hit.at.y,W=max(hit.size,1e-4),old=clamp(B.z+(e.x-.5)*.9,0.,1.); vec3 c; float line=0.,ridge=0.; vec2 q=vec2(x,y)+4.+e.zw*2.;
    if(A.x<1.5){ c=mix(mix(vec3(.30,.155,.060),vec3(.40,.25,.095),e.y),vec3(.155,.095,.058),old); c=mix(c,vec3(.33,.20,.05),step(.93,e.z));
      float rib=smoothstep(.0009+px,.0003,abs(y)),n1=(x-abs(y)*.62)/.0105,s1=abs(fract(n1)-.5)*.0105,side=smoothstep(.00045+px,.0001,s1)*smoothstep(1.,.86,abs(y)/W); line=max(rib,side*.7); ridge=(fract(n1)-.5)*.22; c*=.90+.20*mcNoise(ivec2(e.xy*255.),q,.03125,key+3u); c=mix(c,c*vec3(.42,.38,.36),smoothstep(.60,.74,mcNoise(ivec2(e.zw*255.),q,.0078125,key+4u))*.8*(.4+old));
      float net=smoothstep(.00022,.00010,px); if(net>0.){ vec2 u=q/.0009,cc=floor(u); float d1=9.,d2=9.; for(int k=0;k<9;k++){ vec2 h=cc+vec2(k%3-1,k/3-1); vec2 f=h+mcBytes(mcDice(ivec2(h),key+5u).x).xy*.8+.1-u; float d=dot(f,f); if(d<d1){ d2=d1; d1=d; } else if(d<d2) d2=d; } line=max(line,net*.55*smoothstep(.22,.04,sqrt(d2)-sqrt(d1))); } }
    else { c=mix(mix(vec3(.42,.285,.135),vec3(.32,.20,.09),e.y),vec3(.20,.165,.125),old); float n1=y/.0011+e.z*9.,fib=mcNoise(ivec2(e.xy*255.),vec2(x*.03125+1.,y+2.)+e.zw,.0009765625,key+3u); line=smoothstep(.0011,.0004,px)*.8*smoothstep(.36,.5,abs(fract(n1)-.5)); ridge=sin(n1*6.2831853)*.30*smoothstep(.0011,.0004,px); float hair=smoothstep(.00010,.00004,px); if(hair>0.){ float n2=y/.00016+sin(x*900.+e.z*9.)*.5,row=floor(n2),u2=x/.0021+mcBytes(mcDice(ivec2(int(row),7),key+6u).x).x*7.; vec4 h=mcBytes(mcDice(ivec2(row,floor(u2)),key+7u).x); c*=mix(1.,(.90+.18*h.x)*(1.-.30*smoothstep(.30,.5,abs(fract(n2)-.5)))*(1.-.10*smoothstep(.40,.5,abs(fract(u2)-.5))),hair); ridge+=sin(n2*6.2831853)*.22*hair; } c*=.72+.56*mix(.5,fib,smoothstep(.0012,.0004,px)); c*=mix(1.,.66,smoothstep(.0012+px,.0003,abs(y))); c=mix(c,c*vec3(.35,.32,.30),smoothstep(.62,.78,mcNoise(ivec2(e.zw*255.),q,.03125,key+4u))*.85); }
    c*=mix(1.,.93+.14*mcNoise(ivec2(e.xy*255.),q,.000244140625,key+8u),smoothstep(.0002,.00006,px));
    c=mix(c,c*vec3(1.35,1.28,1.12),line*.55); vec3 N=normalize(hit.n+vec3(-ridge*sin(e.w*6.28),ridge*cos(e.w*6.28),0.)*.8); if(dot(N,v)<0.) N=-N; N.z=abs(N.z);
    if(A.x<2.5) c*=1.+.35*max(-dot(hit.n,sun),0.); alb=mix(alb,c*(.56+.24*open),seen); n=normalize(mix(n,N,seen)); rough=mix(rough,A.x<1.5?.62:.70,seen); }
  if(leaf){ sky=mix(sky,open,seen); lit=mix(lit,s,seen); } else { sky*=mix(1.,open,seen); lit*=mix(1.,s,seen); } }      // what is under a leaf throws no shadow on it

struct McRod { float t; vec3 n; uvec2 id; vec2 at; float r, l, z; };     // at: along the rod and round it, metres; l: half length
// Rods along the ray o + v t, t from a to b: bunches of nearly parallel needles, or single twigs. A bunch costs as much as one needle.
void mcRods(ivec2 block,vec4 A,vec4 B,float base,uint key,vec3 o,vec3 v,float a,float b,inout McRod hit){
  float N=floor(8./(A.y*.75)+.5),cell=8./N,lane=A.z*8.5,half_=B.y*.5; vec2 mid=o.xy+v.xy*clamp((base-o.z)/v.z,a,b),c0=floor(mid/cell); bool twig=A.x>3.5; float slip=B.x*.55*length(v.xy)/v.z;       // how far the ray goes aside within the height of one layer
  for(int k=0;k<9;k++){ vec2 cc=c0+vec2(k%3-1,k/3-1); uvec2 id=mcDice(ivec2(cc)+block*int(N),key); vec4 e=mcBytes(id.x),g=mcBytes(id.y); if(e.x>A.w) continue;
    float L=A.y*(twig?.22+.78*e.y*e.y:.8+.2*e.y)*.5*smoothstep(0.,.12,A.w-e.x),r=A.z*(twig?.16+.84*e.y*e.y*(.4+.6*e.z):1.),reach=slip+(twig?L*1.45:L*1.2+half_*lane*.5); vec2 m=mid-(cc+.5+(g.xy-.5)*.7)*cell; if(dot(m,m)>reach*reach) continue; float w=e.w*6.2831853; vec2 X=vec2(cos(w),sin(w)); float y=dot(m,vec2(-X.y,X.x)); if(abs(dot(m,X))>L*1.35+slip||abs(y)>half_*lane+L*(twig?.62:.15)+slip) continue;
   for(int j=0;j<(twig&&e.z>.35?2:1);j++){ vec2 c1=(cc+.5+(g.xy-.5)*.7)*cell; if(j>0){ c1+=X*L*(g.w-.5)*.7; w+=g.z>.5?.65:-.65; X=vec2(cos(w),sin(w)); L*=.48; r*=.6; c1+=X*L; }      // a side shoot of the twig
    vec3 q=o-vec3(c1,base+B.x*.16*(g.z-.5)); vec2 p=vec2(dot(q.xy,X),dot(q.xy,vec2(-X.y,X.x))),d=vec2(dot(v.xy,X),dot(v.xy,vec2(-X.y,X.x))); float lean=(g.w-.5)*B.x*.9/L,t=-q.z/v.z,x=p.x+d.x*t; t=(lean*x-q.z)/(v.z-lean*d.x*.5); x=p.x+d.x*t; y=p.y+d.y*t;
    vec4 h=g; float mine=0.; if(!twig){ y-=(e.z-.5)*.22*x*x/L; mine=floor(y/lane); if(abs(mine+.5)>half_) continue; h=mcBytes(mcDice(ivec2(int(mine),int(id.x&65535u)),key+9u).x); if(h.x>.68) continue; x-=(h.w-.5)*L*.7; }
    // Where the middle of the rod is: needles sway within their lane, a twig bends and has a knee.
    float u=x/L,yc=twig?L*(.16*(h.x-.5)*u*u+.05*abs(u-(h.y-.5))+.012*sin(u*9.+h.z*40.)):(mine+.5)*lane+(lane*.5-r)*((h.y-.5)+1.3*(h.z-.5)*u+.5*(h.w-.5)*u*u),zc=lean*x+(twig?0.:B.x*.10*(h.z-.5)); if(twig) r*=1.-.30*u; else r*=min(1.,(1.02-abs(u))*7.);
    float ry=y-yc,rz=q.z+v.z*t-zc,qa=d.y*d.y+v.z*v.z,qb=ry*d.y+rz*v.z,D=qb*qb-qa*(ry*ry+rz*rz-r*r); if(D<=0.) continue; float s=(sqrt(D)-qb)/qa; t+=s; if(t<=max(a,hit.t)||t>b) continue; x+=d.x*s; if(abs(x)>L) continue;
    vec2 n=vec2(ry+d.y*s,rz+v.z*s)/r; hit=McRod(t,normalize(vec3(vec2(-X.y,X.x)*n.x-X*lean*n.y,n.y)),id+uvec2(uint(int(mine)+64)*7919u,0u),vec2(x,atan(n.x,n.y)*r),r,L,o.z+v.z*t); } } }
void mcFallen(int i,vec4 A,vec4 B,ivec2 block,vec2 p,float px,float away,vec3 v,vec3 sun,inout vec3 alb,inout vec3 n,inout float rough,inout float sky,inout float lit){
  float seen=smoothstep(1.3,.45,px/A.z); if(seen<=0.) return; uint key=uint(5000+i*7); vec3 w=normalize(vec3(v.xy,max(v.z,.28))),o=vec3(p,0); bool twig=A.x>3.5; int layers=2; float far=.5,step_=B.x/float(layers);
  McRod hit=McRod(0.,vec3(0,0,1),uvec2(0),vec2(0),0.,1.,0.); for(int k=layers-1;k>=0;k--){ mcRods(block,A,B,step_*(float(k)+.4),key+uint(k),o,w,0.,min(far,away*.92),hit); if(hit.t>0.&&!twig) break; }     // from the top down: the first layer met hides the rest
  bool rod=hit.t>0.; vec3 at=o+w*hit.t; float s=1.; if(sun.z>.02&&mcSunny>.004){ vec3 l=normalize(vec3(sun.xy,max(sun.z,.28))); McRod z=hit; z.t=A.z*.8; int left=twig?2:1; for(int k=0;k<layers&&left>0;k++){ float up=step_*(float(k)+.4); if(up<at.z-A.z) continue; left--; mcRods(block,A,B,up,key+uint(k),at,l,A.z*.8,far,z); if(z.t>A.z*.8) break; } if(z.t>A.z*.8&&z.id!=hit.id) s=.2; }
  float open=mix(twig?.75:.30,1.,smoothstep(-.1,.85,hit.z/B.x)); if(!rod){ if(!twig) alb*=mix(1.,.62,seen); sky*=mix(1.,open,seen); lit*=mix(1.,s,seen); return; }
  vec4 e=mcBytes(hit.id.x^hit.id.y*0x85EBCA77u); px*=max(1.-hit.t/away,.04); float u=hit.at.x/hit.l,old=clamp(B.z+(e.x-.5)*1.1,0.,1.); vec3 c,N=hit.n; ivec2 own=ivec2(e.yz*255.); vec2 q=hit.at+vec2(3.,1.);
  if(twig){ // Bark: furrows along it, lenticels across, scales that have come off, lichen, and pale wood where it broke.
    float f=mcNoise(own,vec2(q.x*.25,q.y),.0009765625,key+3u)*.6+.4*mcNoise(own,vec2(q.x*.5,q.y),.000244140625,key+6u),b=mcNoise(own,q,.0078125,key+4u),fine=smoothstep(.0008,.0002,px); c=mix(vec3(.170,.108,.066),vec3(.235,.195,.155),old)*(.75+.6*e.w); c*=mix(1.,.70+.6*f,fine); c=mix(c,vec3(.27,.185,.11),smoothstep(.66,.74,b)*.8);
    c=mix(c,vec3(.27,.31,.22)*(.8+.4*f),smoothstep(.62,.70,mcNoise(own,q,.015625,key+5u))*step(.55,e.y)*.85); float cut=smoothstep(.0035,.0015,hit.l-abs(hit.at.x)+.0015*(f-.5)); c=mix(c,vec3(.42,.31,.19)*(.8+.4*f),cut); N=normalize(N+vec3(-sin(e.w*6.2831853),cos(e.w*6.2831853),0.)*(f-.5)*.7*fine); }
  else { c=mix(mix(vec3(.46,.235,.088),vec3(.34,.150,.055),e.y),vec3(.27,.170,.105),old*.8)*(.72+.56*e.z); c=mix(c,vec3(.11,.065,.04),smoothstep(-.90,-.97,u)); float lines=smoothstep(.00016,.00005,px); c*=1.-.30*lines*smoothstep(.2,.45,abs(fract(hit.at.y/.00022+e.w)-.5)); c*=mix(1.,.8+.4*mcNoise(own,q,.00390625,key+3u),smoothstep(.0012,.0004,px)); c=mix(c,alb*dot(c,vec3(1.))/max(dot(alb,vec3(1.)),.02),.6*smoothstep(.05,.45,px/A.z)); }      // farther off they take the tone of the picture of needles
  alb=mix(alb,c,seen); n=normalize(mix(n,N,seen)); rough=mix(rough,twig?.88:.52,seen); sky=mix(sky,open*(.55+.45*max(N.z,0.)),seen); lit=mix(lit,s,seen); }
// The sheet of twigs is a picture of twigs: where they are bodies only bare soil is left of it.
float mcSwept(vec4 A,float px){ return A.x>3.5&&A.x<4.5?smoothstep(1.3,.45,px/A.z):0.; }
#if MC_LEAN==0

// mcSward: layer, height of the mat, side of the sheet, metres, half a blade's greatest length; mcSwardB: its greatest half width, 0, 0, 0; then the three colours of the palette over the light of the material.
uvec4 mcRaw(int x,int y){ return uvec4(texelFetch(MC_FORM,ivec3(x,y,int(mcSward.x)),0)*255.+.5); }
// The highest blade over `low` on the line q + slip z of the sheet, z over the soil, metres; any: the first one met will do; but: not this one. at: height, place along it -1..1, across it -1..1, half its width there. 0: none.
float mcBladeShare=1.;
int mcTop(vec2 q,vec2 slip,float low,int but,bool any_,out vec4 at){
  float side=mcSward.z,high=mcSward.y,cell=side/128.; int best=0,n=clamp(int(ceil(length(slip)*(high-low)/cell-.2)),1,4); at=vec4(low,0,0,0); ivec2 was=ivec2(-1);
  for(int s=0;s<n;s++){ if(best>0&&at.x>mix(high,low,float(s)/float(n))) break; ivec2 c=ivec2(floor((q+slip*mix(high,low,(float(s)+.5)/float(n)))/cell))&127; if(c==was) continue; was=c; bool on=true;
    for(int j=0;j<8&&on;j++){ uvec4 e=mcRaw(c.x*4+(j>>1),c.y); int id=int((j&1)==0?e.x|e.y<<8:e.z|e.w<<8); if(id==0) break; if(id==best||id==but) continue;
      if(mcBladeShare<1.&&mcHash(ivec2(id,0),83u)>mcBladeShare*2.-1.) continue;
      int x=(id-1)%170*3,y=128+(id-1)/170;
      vec4 h=vec4(mcRaw(x+2,y))/255.; float mid=h.x*high,rise=(h.y-.5)*high; if(mid+abs(rise)<=at.x){ on=false; continue; }
      uvec4 a=mcRaw(x,y),t=mcRaw(x+1,y); float w=float(t.x*256u+t.y)*9.58738e-5,len=float(t.z)/255.*mcSward.w; vec2 X=vec2(cos(w),sin(w)),m=q+slip*mid-vec2(a.x*256u+a.y,a.z*256u+a.w)/65536.*side; m-=side*round(m/side);
      float g=rise/len; m+=slip*(g*dot(m,X)/max(1.-g*dot(slip,X),.4)); float l=dot(m,X)/len; if(abs(l)>=1.) continue;
      float edge=float(t.w)/255.*mcSwardB.x*min(1.,(1.-l)*2.4+.06),k=(dot(m,vec2(-X.y,X.x))-(h.z-.5)*l*l*len)/edge; if(abs(k)>=1.) continue; float z=mid+rise*l; if(z>at.x){ at=vec4(z,l,k,edge); best=id; if(any_) return id; } } }
  return best; }
// One mat under the line q + slip z: form: slopes along the sheet, height, openness; look: colour, roughness; lit: of the star; 0 back: bare soil.
int mcMat(vec2 q,vec2 slip,vec2 sun,float px,out vec4 form,out vec4 look,out float lit){
  vec4 at; int id=mcTop(q,slip,0.,0,false,at); lit=1.; float high=mcSward.y,shade=mcSunny>.004&&mcThrift.y>0?1.-smoothstep(.0005,.0011,px):0.; vec2 spot=q+slip*at.x;
  float high_=clamp(at.x/high,0.,1.),dim=.52+.48*high_;      // what the shadows of the others leave of the light at such a height, on the whole: told by the picture and, before the shadows themselves are seen, here
  if(shade>0.){ vec4 z; if(mcTop(spot-sun*at.x,sun,at.x+.0002,id,true,z)>0) lit=1.-.80*shade; }
  dim=mix(dim,1.,shade); float t=clamp((at.x+.0004)/(high*.75+.0004),0.,1.),sky=.42+.58*t*t*(3.-2.*t);
  if(id==0){ float s=.5+.25*mcNoise(ivec2(3),q,.02,31u)+.25*mcNoise(ivec2(3),q,.005,32u); form=vec4(0,0,0,sky); look=vec4(mix(mcSwardC[0].rgb,mcSwardC[1].rgb,.36*s)*(.62+.76*s)*dim,.95); return 0; }
  int x=(id-1)%170*3,y=128+(id-1)/170; vec4 h=vec4(mcRaw(x+2,y))/255.; uvec4 b=mcRaw(x+1,y); uint own=uint(id)*0x9E3779B1u; float w=float(b.x*256u+b.y)*9.58738e-5,len=float(b.z)/255.*mcSward.w,l=at.y,k=at.z,v=k*at.w,sway=atan(2.*(h.z-.5)*l);
  vec2 X=vec2(cos(w+sway),sin(w+sway)),Y=vec2(-X.y,X.x); uint pal=uint(h.w*255.+.5); float place=clamp(float(pal>>4)/15.+.10*l,0.,1.)*2.,bright=.5+.06*float(pal&15u),a=abs(k),rim=smoothstep(.80,1.,a),across=.34*k-.9*sign(k)*rim;
  vec3 c=place<1.?mix(mcSwardC[0].rgb,mcSwardC[1].rgb,place):mix(mcSwardC[1].rgb,mcSwardC[2].rgb,place-1.); c*=bright; float rough=.5;
  float whole=float(b.w)/255.*mcSwardB.x; if(whole>.0006&&px<.0004){      // not on a root: ribs a fifth of a millimetre apart, the middle one stronger; between them cells five times as long as wide, in rows
    float along=l*len,many=floor(whole/.00021+.5),r=k*many,on=1.-smoothstep(.00005,.00016,px),rib=cos(r*6.2831853),mid=1.-smoothstep(.00010,.00026,abs(v)); float deep_=.55+.45*mcNoise(ivec2(own>>16&1023u,5),vec2(along*.0625,v)+3.,.000244140625,37u); across-=on*(.24*deep_*sin(r*6.2831853)*(1.-mid)+.40*mid*sign(v)*smoothstep(0.,.00012,abs(v))); c*=1.+on*(.09*deep_*rib+.20*mid);
    vec2 u=vec2(along*.03125,v)+vec2(own&255u,own>>8&255u)*.01+1.; float fibre=mcNoise(ivec2(own>>16&1023u,7),u,.0000625,33u),spot=mcNoise(ivec2(own>>16&1023u,9),vec2(along*.25,v)+2.,.0009765625,34u); c*=1.+.16*fibre*(1.-smoothstep(.00002,.00007,px)); c=mix(c,c*vec3(1.05,.72,.55),.55*smoothstep(.45,.75,spot));
    float hair=1.-smoothstep(.000013,.000032,px); if(hair>0.){ float row=floor(v/.000028),f=v/.000028-row; vec4 e=mcBytes(mcDice(ivec2(int(row),id),35u).x); c*=1.+hair*(.26*(e.y-.5)-.10*smoothstep(.25,.5,abs(f-.5))); across+=hair*(f-.5)*.35;
      float fine=1.-smoothstep(.000009,.000021,px); if(fine>0.){ float n=along/(.00012+.00008*e.z)+e.x*7.,g=fract(n); vec4 o=mcBytes(mcDice(ivec2(int(row)+id*64,int(floor(n))),36u).x); float wall=max(smoothstep(.33,.46,abs(f-.5)),smoothstep(.462,.488,abs(g-.5))); c*=1.+fine*(.20*(o.y-.5)-.34*wall); across+=fine*(f-.5)*.5; rough+=fine*.12*wall; } } }
  c*=(1.-.22*rim)*dim; form=vec4(X*((h.y-.5)*high/len)+Y*across,at.x-high*.5,sky); look=vec4(c,rough); return id; }
// The mat over a plane of the chart, laid as mcCoat() lays its picture. Where copies meet they lie into each other: at a dot the higher blade is seen, and the copy that ends sinks.
float mcSwardLit=1.; bool mcSoil=false;
void mcSwards(ivec2 b,vec2 p,mat2 fit,vec2 slip,vec2 sun,float px,out vec4 form,out vec4 look){
  float n=max(1.,floor(8./(mcForm[4].x*.62)+.5)),cell=8./n,best=-9.; vec2 q=p/cell,c=floor(q),f=q-c; ivec2 a=b*int(n)+ivec2(c); form=look=vec4(0);
  bool low=f.x+f.y<1.; vec3 w=low?vec3(1.-f.x-f.y,f.x,f.y):vec3(f.x+f.y-1.,1.-f.x,1.-f.y); ivec2 o=low?ivec2(0):ivec2(1),u=low?ivec2(1,0):ivec2(0,1),v=low?ivec2(0,1):ivec2(1,0); w=pow(w,vec3(12.)); w/=w.x+w.y+w.z; float top=max(w.x,max(w.y,w.z));
  for(int k=0;k<2+mcBlock.w;k++){ if(w[k]<top-.35) continue; ivec2 e=k==0?o:k==1?u:v,id=a+e; vec3 own=vec3(mcHash(id,71u),mcHash(id,72u),mcHash(id,73u)); float g=own.x*6.2831853,co=cos(g),si=sin(g); mat2 R=mat2(co,-si,-si,-co)*fit;
    vec4 F,L; float lit; int hit=mcMat(R*((f-vec2(e))*cell)+own.yz*mcSward.z,R*slip,R*sun,px,F,L,lit); float score=(hit>0?F.z:-.5*mcSward.y)+2.86*mcSward.y*w[k]; if(score<=best) continue; best=score; form=vec4(co*F.x-si*F.y,-si*F.x-co*F.y,F.zw); look=L; mcSwardLit=lit; mcSoil=hit==0; } }
#else
const float mcSwardLit=1.; const bool mcSoil=false;      // a weak device has no single blades
#endif
#endif

// One copy of a sheet round a corner of the lattice, turned and shifted by the corner's own number; seen from above it is what was photographed, not its
// mirror image, so the stones of Lying.h stand on their own pictures: it casts the same dice. Loose ground only turns a little: one wind laid its ripples. fit: metres of the chart to metres of the ground.
float mcWall=0.;     // exposed cliff uses the fractures in the rock instead of the flat coating
vec2 mcUp=vec2(0.);    // the upright of the place on the plane in hand; none on level ground
void mcLay(int i,ivec2 id,vec2 d,mat2 fit,vec2 gx,vec2 gy,MC_P float w,inout MC_P vec4 form,inout MC_P vec4 look){
#if MC_LEAN
  uint roll=mcRoll(id,71u); vec3 own=vec3(uvec3(roll,roll>>10,roll>>20)&1023u)/512.-1.;
#else
  vec3 own=vec3(mcHash(id,71u),mcHash(id,72u),mcHash(id,73u));
#endif
  if(mcLeafB[i].w>0.&&dot(mcUp,mcUp)>.1) own.x=(own.x-.5)*.02+atan(mcUp.x,mcUp.y)*.15915494;       // the stone of a bed (w: its own layer of the pictures) lies level in a wall and keeps the colour that Strata.h gives it
  float a=i==0?(own.x-.5)*.5:own.x*6.2831853,c=cos(a),s=sin(a),side=mcForm[i].x; mat2 R=mat2(c,-s,-s,-c)*fit; vec2 uv=R*d/side+own.yz; mat2 G=R/side;
  MC_P vec4 f=textureGrad(MC_FORM,vec3(uv,float(i)+mcLeafB[i].w),G*gx,G*gy),l=textureGrad(MC_LOOK,vec3(uv,float(i)+mcLeafB[i].w),G*gx,G*gy);
  MC_P vec2 t=(f.xy*255.-127.5)/127.5*mcForm[i].w; form+=w*vec4(vec2(c*t.x-s*t.y,-s*t.x-c*t.y),(f.z-mcForm[i].z)*mcForm[i].y,f.w); look+=w*vec4(mix(mcMean[i].rgb,4.*l.rgb*l.rgb,mcLeafB[i].w>0.?.3:1.),l.a); }
// Material i over a plane of the chart: three turned copies meet, so no repeat shows. keen, 0..1: how narrow the strip is where they meet: a pixel in it pays for two copies or three.
void mcCoat(int three,int i,ivec2 b,vec2 p,mat2 fit,vec2 gx,vec2 gy,MC_P float keen,out MC_P vec4 form,out MC_P vec4 look){
  float n=max(1.,floor(8./(mcForm[i].x*.62)+.5)),cell=8./n; vec2 q=p/cell,c=floor(q),f=q-c; ivec2 a=b*int(n)+ivec2(c); form=look=vec4(0);
  bool low=f.x+f.y<1.; MC_P vec3 w=low?vec3(1.-f.x-f.y,f.x,f.y):vec3(f.x+f.y-1.,1.-f.x,1.-f.y); ivec2 o=low?ivec2(0):ivec2(1),u=low?ivec2(1,0):ivec2(0,1),v=low?ivec2(0,1):ivec2(1,0);
  // The lean kind takes one copy, and two in the narrow strip where they meet: with one alone the ripples of sand end along straight lines.
#if MC_LEAN
  // At the triangle centre (1/3)^12 is subnormal in half precision. Double all three
  // before the power: the largest now lands in [(2/3)^12,4096] and the common factor cancels.
  w*=2.; w*=w; w*=w; w*=w*w; w/=w.x+w.y+w.z; w=max(w-.12,0.); w/=w.x+w.y+w.z;
  if(w.x>0.) mcLay(i,a+o,(f-vec2(o))*cell,fit,gx,gy,w.x,form,look);
  if(w.y>0.) mcLay(i,a+u,(f-vec2(u))*cell,fit,gx,gy,w.y,form,look);
  if(w.z>0.) mcLay(i,a+v,(f-vec2(v))*cell,fit,gx,gy,w.z,form,look);
#else
  w=pow(w,vec3(5.+7.*keen)); w/=w.x+w.y+w.z; w=max(w-.03-.05*keen,0.); w/=w.x+w.y+w.z;
  for(int k=0;k<three;k++) if(w[k]>0.){ ivec2 e=k==0?o:k==1?u:v; mcLay(i,a+e,(f-vec2(e))*cell,fit,gx,gy,w[k],form,look); }
#endif
}
// Patches of tens of metres, the same from every eye: size in whole blocks of 8 m.
float mcBroad(ivec2 b,vec2 p,int size,uint k){ ivec2 c=ivec2(floor(vec2(b)/float(size))); vec2 f=(vec2(b-c*size)+p/8.)/float(size); f=f*f*(3.-2.*f); return mix(mix(mcHash(c,k),mcHash(c+ivec2(1,0),k),f.x),mix(mcHash(c+ivec2(0,1),k),mcHash(c+ivec2(1,1),k),f.x),f.y); }
vec3 mcSlope=vec3(0);    // the lie of the ground over a hand's breadth, set before macroGround(); without it every pixel asks its own normal
vec3 mcLie=vec3(0);      // the ground without the cracks drawn into its normal: a sheet that turned with them would be drawn out down the side
float mcSpread=0.;  // -1..1, the caller's: what tells one place from the next on a phone, where no trees grow and a noise of its own costs too much
float mcReef=0.;    // share of living reef, set before macroGround(): Reef.h draws it in place of the pictures
float mcSea=-1.;    // metres of water over the ground, set before macroGround(); lava that came out there lies in pillows
// bed_: single bright stones of a sheet are drawn as bodies near by, so the sheet only keeps its broad tones.
vec3 mcEven(vec3 c){ float l=dot(c,vec3(.33333)); c=mix(c,vec3(l),.55); return c*(min(l,1.+.20*(1.-exp(-max(l-1.,0.)*2.5)))/max(l,.001)); }
bool mcHas(int i){ vec4 r=mcReady[i>>2]; int k=i&3; return (k<1?r.x:k<2?r.y:k<3?r.z:r.w)>.5; }      // not by a second index: beside a vector of the shader's own asked so, Direct3D refuses the whole program
#ifdef MC_GRAINS
// Clumps of grains: round heaps and hollows of random size strewn over a lattice, from 6 mm down to a pixel. A lattice of noise would show its lines.
vec3 mcClump(ivec2 b,vec2 p,float px,uint k){ vec3 sum=vec3(0); float size=.00625,much=1.; for(int o=0;o<5;o++){ float on=smoothstep(2.,5.,size/px); if(on<=0.) break; float N=floor(8./size+.5); vec2 q=p/size,c=floor(q),f=q-c;
    for(int e=0;e<9;e++){ ivec2 at=ivec2(e%3-1,e/3-1); vec4 r=mcBytes(mcDice(ivec2(c)+at+b*int(N),k+uint(o)).x); vec2 d=f-vec2(at)-r.xy; float R=.55+.45*r.z,g=1.-dot(d,d)/(R*R); if(g>0.){ float a=(r.w-.5)*2.; sum+=vec3(d*(4.*a*g/(R*R)*.35),a*g*g)*much*on; } } size*=.5; much*=.8; } return sum; }
// ----- loose matter, a grain at a time: whole bodies at their own heights, turned every way, cut by the ray from the eye. The engine's layer of caps
// that stand on one plane reads as scales from the side. mcBedA: width of a grain in metres, share of coarse ones, how angular, how flat;
// mcBedB: how much light goes through, share of dust that buries them, granules of millimetres on top, how the faces glint;
// mcBedC: shares of dark, amber and pale grains; the rest have the colour of the ground, and so has their mean; how grey the dark and the amber are.
// alb, n, rough, sky, lit: what the larger relief gives, changed in place; h: the normal in the chart, v to the eye, sun to the star.
void mcBed(int i,vec4 A,vec4 B,ivec2 block,vec2 p,float px,vec3 v,vec3 sun,inout vec3 alb,inout vec3 h,inout float rough,inout float sky,inout float lit){
  float D=A.x; if(D<=0.) return; px*=mix(1.,sqrt(max(v.z,.1)),.7);      // seen aslant a grain is as wide as ever, if not as long
  uint key=uMcK[i].x; vec3 w=normalize(vec3(v.xy,max(v.z,.16)));
  float fine=smoothstep(1.4,3.6,D/px),some=smoothstep(1.4,3.6,D*1.7/px),gran=smoothstep(1.6,4.,.0011/px);
  // Grains too small to be seen one by one still lie in clumps, so the ground does not turn smooth where they end.
  vec3 heaps=mcClump(block,p,px,key+90u),clump=heaps*(1.-fine*.85); h=normalize(h+vec3(clump.xy*.16,0)); alb*=1.+clump.z*.16;
  // Between the sheet, whose finest mark is a millimetre, and the grain: loose ground is rough at every size, so it does not blur on the way down.
  { vec3 q=macroGrit(key+95u,block,p,.0024,px)*(1.-.7*fine); h=normalize(h+vec3(q.xy*.07,0)); alb*=1.+q.z*.13; }
  if(gran<=0.) return;
  McHit hit=McHit(-1e9,vec3(0,0,1),uvec2(0),0.,0.); float far=.02;
  // Dust fills the bed up to a level that rises and falls.
  float swell=mcNoise(block,p,.015625,41u)*.6+mcNoise(block,p,.00390625,42u)*.4,level=D*mix(-1.8,1.5,smoothstep(0.,1.,B.y+(swell-.5)*.9*B.y));
  hit.t=level/w.z; float bare=hit.t; bool grain=false; float seen=0.,shade=1.,cast_=1.,e=D*.10; vec3 at,grit;
  // Five kinds of bodies on the ray from the eye, then four of them again on the way to the star: one place in the program walks every pile. Written out one after
  // another they made it many times longer, and a card pays for that in every pixel. The number of rounds is not known to the compiler, so it leaves them a loop.
  McHit met=hit; vec3 o=vec3(p,0),ray=w; float from=-far; const mat2 T=mat2(.6,-.8,.8,.6); bool sunny=sun.z>.02&&mcSunny>.004; int rounds=(sunny?9:5)*mcBlock.w;
  for(int j=0;j<=rounds;j++){
    if(j==5){      // the eye has met what it meets
      hit=met; grain=hit.t>bare; seen=grain?smoothstep(1.4,3.6,2.*hit.r/px):0.; at=vec3(p,0)+w*hit.t; grit=macroGrit(key+77u,block,at.xy,D*1.2,px); met=McHit(e,vec3(0),uvec2(0),0.,0.); ray=normalize(vec3(sun.xy,max(sun.z,.2))); o=at+hit.n*D*.03; from=e; }
    if(j==7){ if(met.t>e&&met.id!=hit.id) shade=max(B.x*.55,.30); met.t=e; }      // the star reaches it past its neighbours?
    if(j==rounds) break;
    int k=j<5?j:8-j; if(k<2?B.z<=0.:k==2?(j<5?some<=0.:fine<=0.||met.t>e):fine<=0.||k==4&&met.t>=0.) continue;
    bool turned=k==2||k==4; float cell=k==0?.0088:k==1?.0034:k==2?D*1.9:k==3?D*1.02:D*.90,keep=k==0?B.z*.5:k==1?B.z:k==2?.38+A.y*.5:k==3?.74:1.;
    vec4 how=k==0?vec4(.10,.30,.02,.10):k==1?vec4(.10,.30,.0,.12):k==2?vec4(.17,.44,-.24,.14):k==3?vec4(.28,.60,-.42,.18):vec4(.40,.62,-.95,-.45);
    // Turned by the angle of a triangle 3, 4, 5: see mcPileTurned.
    McHit one=met; mcPitch=turned?1.6:8.; mcPile(turned?ivec2(3*block.x+4*block.y,3*block.y-4*block.x):block,cell,keep,how.xy,how.zw,j<5?A.z*(k==0?.7:k==1?.8:1.)*smoothstep(1.,2.5,cell*how.y/px):-.97,A.w,key+11u+uint(k),turned?vec3(T*o.xy,o.z):o,turned?vec3(T*ray.xy,ray.z):ray,from,far,one);
    if(one.t!=met.t){ if(turned) one.n.xy=one.n.xy*T; met=one; } }
  mcPitch=8.; if(sunny){ if(met.t>e&&met.id!=hit.id) cast_=0.; if(grain&&hit.r>D*1.2) cast_*=smoothstep(-.02,.42,dot(hit.n,sun)); cast_=max(cast_,B.x*.85); }
  float deep=clamp((at.z-max(level,-D*.8))/(D*.9)+.10,0.,1.),open=mix(.42,1.,deep);
  if(grain){ vec4 e=mcBytes(hit.id.y*0x9E3779B1u^hit.id.x); vec4 M=mcBedC[i]; float c1=M.x,c2=c1+M.y,c3=c2+M.z; vec3 K1=mix(vec3(.70,.68,.66),vec3(.62),M.w),K2=mix(vec3(1.22,1.01,.86),vec3(1.16,1.12,1.04),M.w); const vec3 K3=vec3(1.50,1.45,1.36); vec3 k=e.y<c1?K1:e.y<c2?K2:e.y<c3?K3:vec3(1); k/=1.+(K1-1.)*M.x+(K2-1.)*M.y+(K3-1.)*M.z; if(hit.r>D*1.1) k=mix(k,vec3(dot(k,vec3(.3333))),.35)*.5+.5; float body=.86+.28*e.x;
    vec3 stone=alb*k*body*(1.+grit.z*.5); alb=mix(alb,stone,seen); vec3 N=normalize(hit.n+vec3(grit.xy*.34,0)); N=normalize(mix(N,sun,B.x*.30)); h=normalize(mix(h,N,seen)); rough=mix(rough,mix(.88,.34,B.w*step(.45,e.z)),seen); }
  else { h=normalize(h+vec3(grit.xy*.10*gran+heaps.xy*.16*fine,0)); alb*=mix(1.,.92+.16*swell,gran*B.y)*(1.+heaps.z*.18*fine); }
  float all_=grain?seen:fine; sky*=mix(1.,open,all_); lit*=mix(1.,shade,all_)*mix(1.,cast_,gran); alb*=mix(1.,1.42,fine*(1.-B.y)); alb/=max(1.,max(alb.r,max(alb.g,alb.b))/.97); }
#endif
void macroBare(vec3 p,vec3 up,vec4 lie,vec2 grow,inout vec3 alb,inout vec3 n,out float rough,out float sky,out float lit){
  float flow=clamp(lie.x+lie.y-1.,0.,1.); lie.xy-=flow; rough=.92; sky=1.; lit=1.; vec3 d=p*mcMore.x, gx3=dFdx(d), gy3=dFdy(d); float px=max(length(gx3),length(gy3)); if(mcBlock.w==0||px>(MC_LEAN==1?.06:.4)||mcReef>.98) return;
  mat3 A=mat3(mcAxis[0].xyz,mcAxis[1].xyz,mcAxis[2].xyz); vec3 at=d*A+vec3(mcAxis[0].w,mcAxis[1].w,mcAxis[2].w), gx=gx3*A, gy=gy3*A, whole=floor(at/8.); at-=whole*8.; ivec3 b=mcBlock.xyz+ivec3(whole);
  // On a steep side the sheet stands upright, on the side of the cube's own axes that faces it most: far from the middle of a face they all lean, and a sheet chosen by the upright of the place was drawn out several times.
  vec3 T1=mcFlat[0].xyz,T2=mcFlat[1].xyz,T3=mcFlat[2].xyz,seen=n,side=dot(mcLie,mcLie)>0.?mcLie:n; float steep=1.-smoothstep(.62,.74,dot(side,up)); vec3 planes=vec3(1,0,0); bool wall=steep>.5; if(steep>0.){ vec3 t=side*A; t*=t; t*=t; t*=t; t/=t.x+t.y+t.z; float o=smoothstep(.5,1.,steep)*t.z,l=max(1.-2.*steep,0.); planes=vec3(l+o,(1.-l-o)*vec2(t.y,t.x)/max(t.x+t.y,1e-6)); }
  float a0=mcFlat[0].w,b0=mcFlat[1].w,c0=mcFlat[2].w; mat2 fit=wall?mat2(1.):mat2(1./a0,-b0/(a0*c0),0.,1./c0); if(wall){ T1=A[0]; T2=A[1]; }
  if(mcWall>=.999) return;
  // What lies here.
  ivec2 bb=b.xy; vec2 q=at.xy;
#if MC_LEAN
  planes=planes.x>=planes.y&&planes.x>=planes.z?vec3(1,0,0):planes.y>=planes.z?vec3(0,1,0):vec3(0,0,1);
  MC_P float n0=(grow.y>.02?mcNoise(bb,q,2.,11u):mcSpread)*.55,rag=px<.009?(mcNoise(bb,q,.03125,20u)*.26+(px<.0035?mcNoise(bb,q,.0078125,21u)*.34*smoothstep(.0035,.0012,px):0.))*smoothstep(.009,.004,px):0.,n1=.2+n0,n2=.2-n0,
#else
  float n1=mcNoise(bb,q,2.,11u)*.45+mcNoise(bb,q,.5,12u)*.35+mcNoise(bb,q,.125,15u)*.2,n2=mcNoise(bb,q,4.,13u)*.45+mcNoise(bb,q,.8,14u)*.35+mcNoise(bb,q,.16,16u)*.2,
#endif
  free=1.-lie.z-lie.w-flow,wood=smoothstep(.08,.72,grow.y+(n1-.5)*.3*step(.02,grow.y))*(1.-.8*lie.y)*max(free,0.),green=grow.x*(1.-wood)*max(free,0.),left=max(1.-wood-green*.9,0.);
#if MC_LEAN
  // rag: the border is torn down to centimetres. Every kind of ground reads the noise its own way, so no two of them meet along a smooth line.
#define MC_PICK(k,r,x,m) v=(x)*max(.75+.5*(m)+rag*float((k*5)%7-3)*.4,.05); if(r>.5&&v>wi){ j=i; wj=wi; pure.t=pure.s; i=k; wi=v; pure.s=(x); } else if(r>.5&&v>wj){ j=k; wj=v; pure.t=(x); }
  int i=-1,j=-1; vec2 pure=vec2(0.); float wi=0.,wj=0.,v; MC_PICK(0,mcReady[0].x,lie.x*left,n1) MC_PICK(1,mcReady[0].y,max(1.-lie.x-lie.y-lie.z-lie.w-flow,0.)*left,n2) MC_PICK(2,mcReady[0].z,lie.y*left,n1) MC_PICK(3,mcReady[0].w,lie.z,n2) MC_PICK(4,mcReady[1].x,green,n1)
  if(wood>0.){ float moss=mcHas(6)?smoothstep(.46,.68,n1):0.,twig=mcHas(7)?smoothstep(.50,.72,n2)*(1.-moss):0.; MC_PICK(5,mcReady[1].y,wood*(1.-moss)*(1.-twig),n2) MC_PICK(6,mcReady[1].z,wood*moss,n1) MC_PICK(7,mcReady[1].w,wood*twig,n2) }
  if(flow>.01){ float t=mcBroad(bb,q,12,16u)*.62+mcBroad(bb,q,3,17u)*.38+(n1-.5)*.16,g=mcBroad(bb,q,2,18u)*.5+mcNoise(bb,q,4.,19u)*.3+n2*.2,wet=mcHas(11)?smoothstep(0.,.5,mcSea):0.,rough_=smoothstep(.55,.60,t),skin=smoothstep(.55,.62,g);
    float w8=flow*(1.-wet)*(1.-rough_)*(1.-skin); float w9=flow*(1.-wet)*rough_+flow*wet*smoothstep(.70,.74,t)*(1.-skin); float w10=flow*skin*mix(1.-rough_,smoothstep(.60,.66,t),wet); float w11=flow*wet*(1.-smoothstep(.70,.74,t))*(1.-skin*smoothstep(.60,.66,t));
    MC_PICK(8,mcReady[2].x,w8,n1) MC_PICK(9,mcReady[2].y,w9,n2) MC_PICK(10,mcReady[2].z,w10,n1) MC_PICK(11,mcReady[2].w,w11,n2) }
#else
  float w[12]; w[0]=lie.x*left; w[1]=max(1.-lie.x-lie.y-lie.z-lie.w-flow,0.)*left; w[2]=lie.y*left; w[3]=lie.z; w[4]=green; float moss=mcHas(6)?smoothstep(.46,.68,n1):0.,twig=mcHas(7)?smoothstep(.50,.72,n2)*(1.-moss):0.; w[5]=wood*(1.-moss)*(1.-twig); w[6]=wood*moss; w[7]=wood*twig;
  // Set lava. In the air fluid flows with ropes and a skin of glass, and rough ones of blocks; under water pillows, and sheets of glass where it ran fast.
  w[8]=w[9]=w[10]=w[11]=0.; if(flow>.01){ float t=mcBroad(bb,q,12,16u)*.62+mcBroad(bb,q,3,17u)*.38+(n1-.5)*.16,g=mcBroad(bb,q,2,18u)*.5+mcNoise(bb,q,4.,19u)*.3+n2*.2,wet=mcHas(11)?smoothstep(0.,.5,mcSea):0.,rough_=smoothstep(.55,.60,t),skin=smoothstep(.55,.62,g);
    w[8]=flow*(1.-wet)*(1.-rough_)*(1.-skin); w[9]=flow*(1.-wet)*rough_+flow*wet*smoothstep(.70,.74,t)*(1.-skin); w[10]=flow*skin*mix(1.-rough_,smoothstep(.60,.66,t),wet); w[11]=flow*wet*(1.-smoothstep(.70,.74,t))*(1.-skin*smoothstep(.60,.66,t));
#ifdef MC_FLOW
    for(int k=8;k<12;k++) w[k]=k==8+MC_FLOW?flow:0.;      // macro_check: one kind of lava alone
#endif
  }
#ifdef MC_UNDER
  for(int k=0;k<12;k++) w[k]=k==5+MC_UNDER?1.:0.;      // macro_check: litter, moss or twigs alone
#endif
  // Where two kinds of ground meet the border is torn at every size down to a grain: islands of one lie in the other, and each kind reads the two noises in a
  // direction of its own, so no pair of them meets along a smooth line. mossWeight() of MossBed.h tells the same for the moss that stands as bodies.
  vec2 rag=vec2(n1,n2); if(px<.02084){ vec2 e=q+.010*vec2(mcNoise(bb,q,.0625,21u),mcNoise(bb,q,.0625,22u)); float size=.03125,much=.34; for(int o=0;o<2+mcBlock.w;o++){ float on=smoothstep(1.5,4.,size/px); if(on<=0.) break; rag+=much*on*vec2(mcNoise(bb,e,size,23u+uint(o)),mcNoise(bb,e,size,27u+uint(o))); size*=.25; much*=.8; } }
  int i=-1,j=-1; float wi=0.,wj=0.; for(int k=0;k<12;k++) if(mcHas(k)&&w[k]>0.){ float a=float(k)*2.4,v=w[k]*exp2(1.5*dot(vec2(cos(a),sin(a)),rag)); if(v>wi){ j=i; wj=wi; i=k; wi=v; } else if(v>wj){ j=k; wj=v; } }
#endif
  // Snow whose sheet is still on its way keeps its place all the same: the ground under it would come through the white, but only on tiles that draw these sheets already.
#if MC_LEAN
  if(!mcHas(3)&&lie.z*max(.75+.5*n2-rag*.8,.05)>wi) return;
#else
  if(!mcHas(3)&&w[3]*exp2(1.5*dot(vec2(cos(7.2),sin(7.2)),rag))>wi) return;
#endif
  if(i<0||wi<.02) return;
#if MC_LEAN==0
  vec2 pure=vec2(w[i],j<0?0.:w[j]);
#endif
  // Fallen leaves lie over the border of their ground too, ever fewer: by the shares without the torn edge, or it would cut them.
  int fell=mcLeafA[i].x>0.&&mcLeafA[i].x<4.5?i:j>=0&&mcLeafA[j].x>0.&&mcLeafA[j].x<4.5?j:-1; MC_P float many=fell<0?0.:smoothstep(-.35,.75,(fell==i?pure.x-pure.y:pure.y-pure.x)/max(pure.x+pure.y,.001)+(n1-.5)*1.1); bool leafy=many>.02;      // kind 5: moss, whose shoots stand as bodies, Moss.h
  // How far inside its own ground a pixel is, 0 on the border, 1 where nothing else lies: single leaves thin out towards it.
  MC_P float inside=smoothstep(0.,.55,(wi-wj)/(wi+wj)); float cover=(1.-mcWall)*(1.-lie.w)*(MC_LEAN==1?1.-smoothstep(.03,.06,px):1.-smoothstep(.2,.4,px));
  MC_P vec4 F=vec4(0),L=vec4(0),Fj=vec4(0),Lj=vec4(0); vec3 N1=vec3(0),Nj=vec3(0);
  // The second one is worked out where the blend below can come to it at all: the heights of the two differ by one at most, and from afar they do not count.
  float reach=.1143+.3214*(1.-smoothstep(.02,.2,px)); bool two=MC_LEAN==0&&mcThrift.z>0&&j>=0&&wj*(1.+reach)>wi*(1.-reach);
  bool sward=false; float mat_=0.,bladeCover=0.;
#if MC_LEAN
  { MC_P vec4 f,v; mcUp=planes.x>.5?vec2(dot(T3,T1),dot(T3,T2)):vec2(dot(T3,planes.y>.5?A[0]:A[1]),dot(T3,A[2])); if(planes.x>.5) mcCoat(3,i,b.xy,at.xy,fit,gx.xy,gy.xy,1.,f,v); else if(planes.y>.5) mcCoat(3,i,b.xz,at.xz,mat2(1.),gx.xz,gy.xz,1.,f,v); else mcCoat(3,i,b.yz,at.yz,mat2(1.),gx.yz,gy.yz,1.,f,v);
    F=f; L=v; N1=(planes.z>.5?A[1]:planes.y>.5?A[0]:T1)*f.x+(planes.x>.5?T2:A[2])*f.y; }
#else
  vec2 lean_=vec2(0),sunny_=vec2(0);
#ifdef MC_GRAINS
  // The mat of a meadow near by, blade by blade (Sward.h), where its picture would show its dots.
  // A blade lies above the soil and its litter even where neither of the
  // two strongest materials is turf. Thin entire blades on both rays.
  bool edge=mcThrift.z>0&&mcHas(4)&&green>.04&&planes.x==1.&&(i==1||(i>=4&&i<=7));
  vec4 bladeForm=vec4(0),bladeLook=vec4(0);
  sward=mcSward.x>0.&&(i==4||j==4||edge)&&planes.x>.5&&mcThrift.x>0; if(sward){ mat_=1.-smoothstep(.0008,.0013,px); vec3 N=normalize(side),V=-normalize(d),S=mcMore.yzw; V=V/max(dot(V,N),.45)-N; S=S/max(dot(S,N),.42)-N; lean_=vec2(dot(V,A[0]),dot(V,A[1])); sunny_=vec2(dot(S,A[0]),dot(S,A[1])); }
  if(mat_>0.&&(edge||i==4||two)){
    // Full mats overlap. Keep whole blades in a mixed patch instead
    // of painting that patch as a second unbroken layer of turf.
    if(edge) mcBladeShare=green*green;
    mcSwards(b.xy,at.xy,fit,lean_,sunny_,px,bladeForm,bladeLook);
    if(edge&&!mcSoil){
      if(mat_==1.){ if(i!=4){ j=i; i=4; } two=false; }
      else { if(i!=4) j=4; if(j>=0){ two=true; bladeCover=mat_; } }
    }
  }
#endif
  int three=2+mcBlock.w;   // always 3, but the compiler cannot know, so it does not unroll the loops: see macroSkin
  float keen=smoothstep(.006,.025,px);      // where a pebble is a pixel or two a narrow strip looks like a wide one; and the second ground of a border hides under the first one's
  for(int l=0;l<three*(two?2:1);l++){ int k=l%3; if(planes[k]<=.02) continue; vec2 g=k==0?at.xy:k==1?at.xz:at.yz,hx=k==0?gx.xy:k==1?gx.xz:gx.yz,hy=k==0?gy.xy:k==1?gy.xz:gy.yz; ivec2 c=k==0?b.xy:k==1?b.xz:b.yz; mat2 M=k==0?fit:mat2(1.,0.,0.,1.); vec3 X=k==0?T1:A[k-1],Y=k==0?T2:A[2]; vec4 f,v; mcUp=vec2(dot(T3,X),dot(T3,Y));
    bool blades=sward&&k==0&&mat_>0.&&(l<3?i:j)==4; if(!blades||mat_<1.) mcCoat(three,l<3?i:j,c,g,M,hx,hy,l<3&&!(sward&&i==4)?keen:1.,f,v);
#ifdef MC_GRAINS
    if(blades){ f=mix(f,bladeForm,mat_); v=mix(v,bladeLook,mat_); }
#endif
    vec3 t=planes[k]*(X*f.x+Y*f.y); f*=planes[k]; v*=planes[k]; if(l<3){ F+=f; L+=v; N1+=t; } else { Fj+=f; Lj+=v; Nj+=t; } }
#endif
  float own=1.-smoothstep(.03,.35,px); MC_P vec3 rel=clamp(L.rgb/max(mcMean[i].rgb,.02),0.,6.),base=alb; if(mcBedA[i].x>0.) rel=mcEven(rel); float dry=clamp((base.r/max(base.g,.004)-.75)*4.,0.,1.);   // a meadow over dry ground is straw, whatever the planet's leaf; fallen leaves keep most of the ground's colour
  MC_P vec3 ci=mix(base,mcOwn[i].rgb,mcMean[i].w*own*(i==4?1.-dry:i==5?.4:1.))*rel;
  if(two){ vec3 cj=mix(base,mcOwn[j].rgb,mcMean[j].w*own*(j==4?1.-dry:j==5?.4:1.))*(mcBedA[j].x>0.?mcEven(clamp(Lj.rgb/max(mcMean[j].rgb,.02),0.,6.)):clamp(Lj.rgb/max(mcMean[j].rgb,.02),0.,6.)); float hi=F.z/max(mcForm[i].y,.004),hj=Fj.z/max(mcForm[j].y,.004),m=smoothstep(-.16,.16,(wj-wi)/(wj+wi)*1.4+(hj-hi)*.45*(1.-smoothstep(.02,.2,px)));
#ifdef MC_GRAINS
    if(bladeCover>0.) m=mix(m,i==4?0.:1.,bladeCover);
#endif
    ci=mix(ci,cj,m); F=mix(F,Fj,m); L=mix(L,Lj,m); N1=mix(N1,Nj,m); if(m>.5){ int o=i; i=j; j=o; } }
  if(mcLeafA[i].x>4.5){ float bodies=MC_LEAN==1?1.-smoothstep(.0007,.0018,px):1.-smoothstep(.0016,.0032,px); ci=mix(ci,dot(base,vec3(.3,.59,.11))*vec3(1.35,.98,.62)*(.22+.16*clamp(rel.g,0.,2.)),bodies*.9); N1*=1.-.8*bodies; F.w=mix(F.w,1.,bodies*.5); }      // near by its shoots stand as bodies (Moss.h) and this is their floor
  if(i>3&&i<8) L.a=mix(.6,1.,L.a);   // blades and leaves lie every way within a pixel
  alb=mix(alb,ci,cover); rough=mix(rough,L.a,cover); sky=mix(1.,F.w,cover); N1-=n*dot(N1,n); n=normalize(n-N1*cover);
#ifdef MC_GRAINS
  // Single grains, on the plane that faces them most.
  float bold=mcThrift.x==1?.5:1.;      // a card that is behind draws a grain only where it is wider than a pixel
  if(mcThrift.x>0&&(px<(MC_LEAN==1?.0011:.005*bold)||leafy&&px<(MC_LEAN==1?.002:.03))){ mat3 U=mat3(mcNear[0].xyz,mcNear[1].xyz,mcNear[2].xyz); at=d*U+vec3(mcNear[0].w,mcNear[1].w,mcNear[2].w); gx=gx3*U; gy=gy3*U; whole=floor(at/8.); at-=whole*8.; b=mcNearBlock.xyz+ivec3(whole); // The plane it lies on is one of 34 round the place, the nearest to the slope: a grain is never drawn out along a hillside. The turns are whole
    // numbers, so the way from the middle of the chart keeps its hundredths of a millimetre.
    vec3 m=normalize((dot(mcSlope,mcSlope)>0.?mcSlope:seen)*U),Z=vec3(0,0,1),X=vec3(1,0,0); int ring=int(acos(clamp(m.z,-1.,1.))/.62831853+.5),side=0; if(ring>0){ side=int(floor(atan(m.y,m.x)/.78539816+.5)); float s=float(side)*.78539816,t=float(ring)*.62831853; X=vec3(-sin(s),cos(s),0.); Z=vec3(cos(s)*sin(t),sin(s)*sin(t),cos(t)); }
    vec3 Y=cross(Z,X); ivec3 xi=ivec3(round(X*8192.)),yi=ivec3(round(Y*8192.)); ivec2 far=ivec2(b.x*xi.x+b.y*xi.y+b.z*xi.z,b.x*yi.x+b.y*yi.y+b.z*yi.z); vec2 g=vec2(far&8191)/1024.+vec2(dot(at,vec3(xi)),dot(at,vec3(yi)))/8192.,over=floor(g/8.),hx=vec2(dot(gx,X),dot(gx,Y)),hy=vec2(dot(gy,X),dot(gy,Y)); g-=over*8.; ivec2 c=(far>>13)+ivec2(over)+ivec2(ring*4099,side*2053);
    mat3 R=U*mat3(X,Y,Z); vec3 S=mcMore.yzw,h=n*R,a=alb; float r=rough,l=1.,much=(MC_LEAN==1?1.-smoothstep(.0006,.0011,px):1.-smoothstep(.0025*bold,.005*bold,px))*cover; h.z=max(h.z,.05); h=normalize(h);
    bool lying=leafy&&mcLeafA[fell].x>2.5&&ring<2; float bare=lying&&fell==i?mcSwept(mcLeafA[i],px):0.; if(bare>0.){ a=alb=mix(alb,mix(base,mcOwn[i].rgb,mcMean[i].w*own)*.62,bare); h=normalize(mix(h,seen*R,bare*.85)); sky=mix(sky,1.,bare); n=R*h; } bool bladed=sward&&i==4; int under=bladed&&mcSoil&&mat_>.5?1:mcLeafA[i].x<4.5?i:mcBedA[1].x>0.?1:mcBedA[0].x>0.?0:i; bool bed=mcBedA[under].x>0.; vec3 V=normalize(-d*R),L=normalize(S*R); macroMost=mcThrift.x; macroShade=mcSunny>.004?float(mcThrift.y):0.; float open_=1.;
#ifndef MC_PLAIN     // Direct3D's compiler works half a minute on the finest skin of solid rock and turf: world.js leaves it out there, loose ground keeps its grains
    if(much>0.&&!bed&&!bladed&&!(lying&&fell==i)&&mcLeafA[i].x<4.5) macroSkin(i,c,g,hx,hy,1.,V,L,a,h,r,l);
#endif
    if(bed&&much>0.) { vec4 A=mcBedA[under],B=mcBedB[under]; if(j>=0&&mcBedA[j].x>0.) B.z=mix((B.z+mcBedB[j].z)*.5,B.z,inside); else if(j>=0) B.z*=.5+.5*inside; mcBed(under,A,B,c,g,px,V,L,a,h,r,open_,l); } sky*=mix(1.,open_,much); float level=max(dot(n,S),0.); n=normalize(mix(n,R*h,much));
    n=normalize(n+S*max(0.,level*(i==3?.6:.32)-dot(n,S))*much*.9);   // grains pass light on: a side turned from the star gets it from its neighbours
    alb=mix(alb,a,much); rough=mix(rough,r,much); lit=mix(1.,l,much);
#ifndef VOID     // nothing falls from trees where there is no air
    if(leafy&&(ring<2||lying)){ h=normalize(n*R); vec4 LA=mcLeafA[fell]; LA.w*=many; if(LA.x<2.5) mcLitter(fell,LA,mcLeafB[fell],c,g,px,length(d),V,L,alb,h,rough,sky,lit); else mcFallen(fell,LA,mcLeafB[fell],c,g,px,length(d),V,L,alb,h,rough,sky,lit); n=normalize(R*h); }
#endif
    }
  if(sward&&i==4) lit*=mix(1.,mcSwardLit,mat_*cover);
#endif
}
#ifdef MC_REEF

uvec3 rfDice(ivec3 c,uint k){ uvec3 v=uvec3(c)*1664525u+1013904223u+k*0x9E3779B1u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
// Noise of n knots in eight metres, -1..1, and its slope a metre.
vec4 rfNoise(ivec3 b,vec3 at,int n,uint k){ vec3 q=at*(float(n)*.125),c=floor(q),f=q-c,u=f*f*(3.-2.*f),du=6.*f*(1.-f); ivec3 a=b*n+ivec3(c); float v[8]; for(int i=0;i<8;i++) v[i]=float(rfDice(a+ivec3(i&1,i>>1&1,i>>2),k).x>>8)*(2./16777215.)-1.;
  vec4 x=mix(vec4(v[0],v[2],v[4],v[6]),vec4(v[1],v[3],v[5],v[7]),u.x),dx=vec4(v[1],v[3],v[5],v[7])-vec4(v[0],v[2],v[4],v[6]); vec2 y=mix(x.xz,x.yw,u.y),ex=mix(dx.xz,dx.yw,u.y),ey=x.yw-x.xz; return vec4(mix(y.x,y.y,u.z),vec3(mix(ex.x,ex.y,u.z),mix(ey.x,ey.y,u.z),y.y-y.x)*du*(float(n)*.125)); }
// The cell a place lies in, in widths of a cell: `to` from its middle, `wall` how far the border is (0 on it), `off` the slope of that.
struct RfCell { vec3 to,off; float wall; uint id; };
RfCell rfCell(ivec3 b,vec3 at,int n,uint k){ vec3 q=at*(float(n)*.125),c=floor(q),f=q-c,near=vec3(0.),to=vec3(9.); ivec3 a=b*n+ivec3(c),m=ivec3(0); float d=9.; RfCell o; o.id=0u; o.wall=.8; o.off=vec3(0.); float sum=1e-5;
  for(int i=0;i<27;i++){ ivec3 g=ivec3(i%3,i/3%3,i/9)-1; vec3 w=max(vec3(g)+.1-f,f-vec3(g)-.9); w=max(w,0.); if(dot(w,w)>=d*d) continue; uvec3 e=rfDice(a+g,k); vec3 r=f-vec3(g)-.1-.8*vec3(e>>8)/16777215.; float l=length(r); if(l<d){ d=l; to=r; m=g; o.id=e.x^e.z; } } o.to=to;
  for(int i=0;i<27;i++){ ivec3 g=ivec3(i%3,i/3%3,i/9)-1; if(g==m) continue; vec3 w=max(max(vec3(g)+.1-f,f-vec3(g)-.9),0.); if(dot(w,w)>=(d+o.wall)*(d+o.wall)) continue; vec3 r=f-vec3(g)-.1-.8*vec3(rfDice(a+g,k)>>8)/16777215.; float l=length(r),much=exp(-16.*(l-d)); sum+=much; o.off+=(r/max(l,1e-4)-to/max(d,1e-4))*much; o.wall=min(o.wall,l-d); } o.off/=sum; o.wall=max(o.wall-.0625*log(max(sum*exp(16.*o.wall),1.))*smoothstep(0.,.25,o.wall),0.); return o; }      // the slopes of two borders melt together between them, or the floor of a cell has creases
// Ridges that wind and never end: where a gyroid, bent by noise, cuts the skin. x: to the middle of the ridge along the skin, metres, with its sign; yzw: which way.
vec4 rfWind(vec3 at,int n,vec3 up){ float k=.78539816*float(n); vec3 p=at*k,s=sin(p),c=cos(p),g=vec3(c.x*c.y-s.z*s.x,c.y*c.z-s.x*s.y,c.z*c.x-s.y*s.z); float v=dot(s,c.yzx),l=length(g); g-=up*dot(g,up); float t=length(g),m=max(t,.38*max(l,.5)); return vec4(v/(m*k),g/max(t,1e-3)*min(t/m,1.)); }
// Stripes across `way`, n lattice knots in eight metres and k radians from one to the next: waves of their neighbourhood added up, so they turn with it and never break. cos and sin of where one is.
vec2 rfStripes(ivec3 b,vec3 at,int n,uint k,vec3 way,float many){ vec3 q=at*(float(n)*.125),c=floor(q),f=q-c; ivec3 a=b*n+ivec3(c); vec2 p=vec2(1e-4,0.); for(int i=0;i<8;i++){ ivec3 g=ivec3(i&1,i>>1&1,i>>2); uvec3 e=rfDice(a+g,k); vec3 r=f-vec3(g),w=max(1.-abs(r),0.); float t=dot(r,way)*many+float(e.x>>8)*3.745e-7; p+=w.x*w.y*w.z*vec2(cos(t),sin(t)); } return p/length(p); }
// b, at: the place, blocks of eight metres and metres in one, along axes that do not turn with the ground; n: its normal along them; px: metres a pixel. Changes a, the colour, and gives the slope along those axes; open: how much of the water's light comes down to it; rough.
vec3 reefSkin(ivec3 b,vec3 at,vec3 n,float px,inout vec3 a,out float open,out float rough){
  open=1.; rough=.85; vec3 s=vec3(0.); vec4 w0=rfNoise(b,at,30,70u),w1=rfNoise(b,at,96,71u),w2=rfNoise(b,at,340,72u); float far1=1.-smoothstep(.012,.035,px),far2=1.-smoothstep(.004,.011,px); s+=w0.yzw*.020+w1.yzw*.011*far1+w2.yzw*.0026*far2; a*=1.+.16*w0.x+.14*w1.x*far1+.10*w2.x*far2;
  // Whose colour it is. The borders wander, and where two meet they leave a dead seam.
  float r=max(a.r,.004),g=a.g/r+.05*w2.x+.04*w1.x,v=a.b/r+.03*w2.x; float most=.0,next=.0; int kind=0; float of[5]; of[0]=.60-g; if(g<.46) of[0]=-1.; of[1]=.46-g; of[2]=g-.95; of[3]=min(min(g-.60,.95-g),v-.325); of[4]=min(min(g-.60,.95-g),.325-v); most=of[0]; for(int i=1;i<5;i++) if(of[i]>most){ most=of[i]; kind=i; }
  float seam=smoothstep(.022,.0,most)*far2; vec3 c=a; float deep=0.,rub=.85;
  vec3 t1=normalize(cross(n,abs(n.x)<.7?vec3(1.,0.,0.):vec3(0.,1.,0.))),t2=cross(n,t1);
  vec3 bent=at+w2.yzw*.000018;
  if(kind>=2){      // corals: 2 cups, 3 fine cups, 4 valleys
    bool winds=kind==4; int N=kind==2?900:kind==3?3400:640; float size=winds?.0063:8./float(N),on=1.-smoothstep(.22,.55,px/size); if(on>0.){ float l,wall,x,ridge,wave; vec2 turn; vec3 off,across,in_; vec4 e;
      if(winds){ vec4 g=rfWind(at+w2.yzw*.00006+w1.yzw*.00025,N,n); wall=abs(g.x)/size; off=g.yzw*sign(g.x); across=cross(n,g.yzw); across/=max(length(across),1e-3); in_=off; l=max(.55-wall,0.); e=vec4(.5); wave=7.*4000.*size*.125; turn=px/size*wave<2.4?rfStripes(b,at,4000,75u,across,7.):vec2(1.,0.); }
      else { RfCell q=rfCell(b,bent,N,73u+uint(kind)); e=vec4(rfDice(ivec3(q.id,kind,5),74u).xyzx>>8)/16777215.; vec2 p=vec2(dot(q.to,t1),dot(q.to,t2)); l=max(length(p),.02); wall=q.wall; off=q.off; float many=kind==2?26.+floor(e.x*8.):12.; in_=-(t1*p.x+t2*p.y)/l; across=(t2*p.x-t1*p.y)/l; float t=atan(p.y,p.x)*many; turn=vec2(cos(t),sin(t)); wave=many/l; }
      float high=kind==2?.26:kind==3?.13:.30,wide=kind==2?.17:.16; x=wall/wide; ridge=exp(-x*x); s+=off*(-2.*x/wide*ridge*high)*on;
      // The plates: a ring round each mouth, or side by side across a valley.
      float thin=1.-smoothstep(.9,2.4,px/size*wave),plate=turn.x,flank=smoothstep(.0,.10,wall)*(1.-smoothstep(winds?.42:.30,winds?.62:.50,wall))*thin; s-=across*(turn.y*wave*.009*flank);
      // The mouth, or the spongy line in the middle of a valley.
      float mid=winds?smoothstep(.34,.52,wall):smoothstep(.20,.08,l); if(!winds){ s-=in_*(smoothstep(.02,.10,l)*smoothstep(.22,.12,l))*.55*on; deep+=smoothstep(.07,.03,l)*.5*on*thin; }
      deep+=on*(1.-ridge)*(kind==3?.25:.42); vec3 pale=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.35)*1.5+.02,floor_=winds?c*vec3(.66,.98,.74)*1.1:kind==2?c*vec3(.72,1.08,.78)*1.15:c*.84;
      c=mix(c,mix(floor_,c*mix(.92,1.16,e.y),ridge),on); c=mix(c,pale,flank*on*(.34*plate*plate*step(0.,plate)+.10)); c*=1.-.30*flank*on*smoothstep(.2,-.9,plate); c=mix(c,winds?c*1.2:pale*.9,mid*on*.45); c*=1.+(e.z-.5)*.16*on;
      // What is alive on it: tips of drawn-in tentacles between the plates.
      float tips=1.-smoothstep(.035,.09,px/size); if(tips>0.&&kind!=3){ float ring=winds?wall/.34:(.40-l)/.20+.5,u=atan(turn.y,turn.x)*.15915,y=(ring-.5)*2.2,dot_=smoothstep(.55,.25,length(vec2(u*2.1,y)))*tips; c=mix(c,c*vec3(1.12,1.32,1.10)+.012,dot_*.6); s+=across*(u*dot_*1.8)+in_*(y*dot_*.35); } } }
  else { s+=w2.yzw*.0045*far2; int N=kind==1?1500:2600; float size=8./float(N),on=1.-smoothstep(.22,.6,px/size); if(on>0.){ 
      if(kind==1){ RfCell q=rfCell(b,bent,N,82u); vec3 to=q.to-n*dot(q.to,n); float l=length(to),e=float(q.id>>16&255u)/255.; float w=.05+.12*e*e,bump=max(1.-l*l/w,0.)*smoothstep(0.,.25,q.wall); s+=to*(-1.5*bump*(.3+.7*e))/sqrt(w)*on; c*=mix(1.,.90+.24*bump,on); deep+=on*.16*(1.-bump); float rim_=1.-smoothstep(.0012,.004,px); if(rim_>0.){ RfCell g=rfCell(b,at+w2.yzw*.00012+w1.yzw*.0003,110,83u); float rim=exp(-g.wall*g.wall/.0007); s+=g.off*(-g.wall/.0007*rim*.010)*rim_; c=mix(c,vec3(.62,.46,.46),rim*.45*rim_); c*=1.+(float(g.id>>24)/255.-.5)*.35*rim_; } }
      else { vec3 torn=at+w2.yzw*.000045+w1.yzw*.00012; vec4 f=rfNoise(b,torn,1130,84u)*.62,f2=rfNoise(b.yzx,torn.yzx+.0031,1790,90u)*.55; f+=vec4(f2.x,f2.w,f2.y,f2.z); float hole=smoothstep(.15,.6,f.x)*on; s+=f.yzw*.0024*on; deep+=hole*.7;
        // Threads of algae, two layers of them, each bent its own way.
        float hair=1.-smoothstep(.00018,.0005,px); vec3 green_=c*vec3(.80,1.05,.72); c=mix(c,green_*(.95+.25*w2.x),on*.8); if(hair>0.) for(int k=0;k<2;k++){ vec4 g=rfWind((k==0?at.zxy:at.yxz)+f.yzw*(k==0?.0000009:-.0000012)+w2.yzw*.00001,k==0?5200:7000,k==0?n.zxy:n.yxz); vec3 way=k==0?g.zwy:g.zyw; float y=g.x/(k==0?.00017:.00012),is=exp(-y*y*y*y)*hair; s=mix(s,s*.4+way*(1.6*clamp(y,-1.,1.)),is*.75); c*=1.+is*(k==0?.35:.55)-.24*hair; deep-=.2*is; }
        c=mix(c,vec3(.36,.32,.25)*(.8+.3*w1.x),smoothstep(.35,.75,w2.x+.5*f.x)*.30*far2); } }
    float pore=1.-smoothstep(.00011,.0003,px); if(pore>0.&&kind==1){ RfCell q=rfCell(b,at,9000,85u); vec3 to=q.to-n*dot(q.to,n); float l=length(to),is=step(.72,float(q.id>>8&255u)/255.)*smoothstep(.02,.14,q.wall); float pit=smoothstep(.24,.13,l)*is*pore; s+=to/max(l,.02)*(smoothstep(.10,.2,l)*smoothstep(.34,.22,l))*.8*is*pore; c*=1.-.5*pit; deep+=.5*pit; } }
  c=mix(c,vec3(.30,.27,.21)*(1.+.3*w2.x),seam*.35); 
  // Wet tissue: grains of what lives in it, two sizes.
  float fine=1.-smoothstep(.00003,.00009,px); if(fine>0.){ vec4 f=rfNoise(b,at,48000,86u)+rfNoise(b,at,35000,89u); s+=f.yzw*.000012*fine; c*=1.+.14*f.x*fine; float finer=1.-smoothstep(.000008,.000022,px); if(finer>0.){ vec4 e=rfNoise(b,at,210000,87u); s+=e.yzw*.000004*finer; c*=1.+.22*e.x*finer; } }
  float grit=1.-smoothstep(.0001,.0004,px); if(grit>0.){ vec4 f=rfNoise(b,at,11000,88u); s+=f.yzw*.00007*grit; c*=1.+.12*f.x*grit; }
  open=1.-.62*clamp(deep,0.,1.); rough=rub; a=max(c,.002); return s-n*dot(s,n); }

void macroGround(vec3 p,vec3 up,vec4 lie,vec2 grow,inout vec3 alb,inout vec3 n,out float rough,out float sky,out float lit){
  mcReef=smoothstep(.08,.55,mcReef); vec3 a=alb,m=n,d=p*mcMore.x; float px=max(length(dFdx(d)),length(dFdy(d))); macroBare(p,up,lie,grow,alb,n,rough,sky,lit); if(mcReef<=.004) return; float open=1.,r=.85;
  if(mcBlock.w!=0&&px<.035){ mat3 A=mat3(mcAxis[0].xyz,mcAxis[1].xyz,mcAxis[2].xyz); vec3 at=d*A+vec3(mcAxis[0].w,mcAxis[1].w,mcAxis[2].w),whole=floor(at/8.); vec3 s=reefSkin(mcBlock.xyz+ivec3(whole),at-whole*8.,m*A,px,a,open,r); m=normalize(m-A*s); }
  alb=mix(alb,a,mcReef); n=normalize(mix(n,m,mcReef)); rough=mix(rough,r,mcReef); sky=mix(sky,open,mcReef); lit=mix(lit,mix(1.,open,.6),mcReef); }
#else
void macroGround(vec3 p,vec3 up,vec4 lie,vec2 grow,inout vec3 alb,inout vec3 n,out float rough,out float sky,out float lit){ macroBare(p,up,lie,grow,alb,n,rough,sky,lit); }
#endif

layout(std140) uniform U4 { vec4 g_leaf,g_open,g_far,g_cell[3],g_part[3]; };
vec3 woodTone=vec3(1.);      // the caller's: how the crowns there differ from the common ones, where a satellite has seen them
float woodHash(ivec3 c){ uvec3 u=uvec3(c); uint h=u.x*0x85EBCA77u; h^=h>>15; h=(h^u.y)*0xC2B2AE3Du; h^=h>>13; h=(h^u.z)*0x27D4EB2Fu; h^=h>>16; h*=0x165667B1u; h^=h>>11; return float(h>>8)/8388607.5-1.; }
vec4 woodNoise(ivec3 cell,vec3 p){ vec3 k=floor(p), f=p-k, u=f*f*f*(f*(f*6.-15.)+10.), du=30.*f*f*(f*(f-2.)+1.); ivec3 i=cell+ivec3(k);
  float a=woodHash(i),b=woodHash(i+ivec3(1,0,0)),c=woodHash(i+ivec3(0,1,0)),d=woodHash(i+ivec3(1,1,0)),e=woodHash(i+ivec3(0,0,1)),g=woodHash(i+ivec3(1,0,1)),h=woodHash(i+ivec3(0,1,1)),l=woodHash(i+ivec3(1,1,1));
  float k0=a,k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+h,k6=a-b-e+g,k7=-a+b+c-d+e-g-h+l;
  return vec4(k0+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }
// How much of the wood the ground has to show there. Under a wood it begins below the last trees. Where trees stand alone their colour would lie on the earth between them:
// there it waits until nothing stands any more, g_open: behind the farthest stands, and from above, where no stands are drawn, behind the cards.
float woodFar(float away,float trees,float steep){ float far=smoothstep(g_far.x,g_far.y,away), lone=smoothstep(.34,.28,trees); if(lone>0.) far=mix(far,max(smoothstep(g_open.x,g_open.y,away),smoothstep(.6,.85,steep)*smoothstep(g_open.z*.55,g_open.z,away)),lone); return max(far,1.-g_far.w); }
void woodGround(vec3 p,vec3 up,vec3 view,float trees,inout vec3 colour,inout vec3 normal){
  if(g_leaf.a<=0.||trees<=.004) return; float away=length(p), far=woodFar(away,trees,dot(up,view)), near=1.-far, dim=smoothstep(g_far.z*.55,g_far.z*1.15,away)*near;
  colour*=1.-.6*dim*smoothstep(0.,.8,trees);        // under the trees that stand there, beyond the shadow map
  if(far<=0.) return; float cover=(1.-exp(-mix(1.,1.5,smoothstep(.3,.6,trees))*trees/clamp(dot(up,view),.22,1.)))*far, light=0.; vec3 bump=vec3(0.), dots=vec3(0.);
  for(int i=0;i<3;i++){ float lam=g_cell[i].w, w=smoothstep(1.5,4.,lam/(away*g_open.w)); if(w>0.){ vec4 z=woodNoise(ivec3(g_cell[i].xyz),g_part[i].xyz+p/lam); bump+=z.yzw*w*(i==0?.55:.3); light+=z.x*w*(i==0?.6:.22); float m=i==0?1.:.7-.45*min(dots.z,1.); dots+=vec3(z.x*w*m,w*w*m*m,0.); dots.z=max(dots.z,i==0?w:w*(i==1?.6:.3)); } }
  // A sparse wood is dark crowns on bright ground, not a haze: the same cover, gathered where the noise is highest (.205: its spread).
  float sparse=smoothstep(.6,.3,trees)*dots.z; if(sparse>0.){ float c=clamp(cover/far,.002,.998), s=.205*sqrt(dots.y), t=s*log((1.-c)/c); cover=mix(cover,smoothstep(t-s*.8,t+s*.8,dots.x)*far,sparse); }
  colour=mix(colour,g_leaf.rgb*woodTone*(1.+light),cover); normal=normalize(mix(normal,normalize(up+normal*.6-(bump-up*dot(bump,up))*.7),cover)); }

// Whatever is wide enough to be seen from above may not repeat: from three kilometres one looks over fifty copies of 64 m at once, and spots of snow stood in rows like print. Its cells are counted
// from the middle of the planet. The lattice of 4096 m keeps the digits, landBlock() says which copy of it this is; no uniform tells it, for the tile's middle and the way to it do, to a metre of 4096.
ivec3 landBlock(mat3 turn) { return ivec3(round((g_centre.xyz-g_offset.xyz*turn*(g_offset.w*g_offset.w)-g_cliff.xyz)/4096.0)); }
#ifndef VOID
// Avalanches move a layer of snow over the rock. Signed metres in Prints::slide,
// four neighbouring cells per texel. Keep the low digits even at a tile boundary.
#ifndef NEAR
uniform highp sampler2D tex13;
#endif
// RGBA holds four eastward samples. The three sheets share one lattice.
vec3 slideDepth(ivec2 cell) {
    ivec2 at=ivec2(cell.x>>2,193+cell.y);
    return vec3(texelFetch(tex13,at,0)[cell.x&3],texelFetch(tex13,at+ivec2(0,512),0)[cell.x&3],
                texelFetch(tex13,at+ivec2(0,1024),0)[cell.x&3]);
}
struct MeltPatch { float cover,liquid,runs,wave,glaze,facet; };
const MeltPatch dryPatch=MeltPatch(0.0,0.0,0.0,0.0,0.0,0.0);
// Negative water runs downhill. Ice is separate, in metres of water equivalent.
// One outline for the whole layer keeps the contact between its phases wet.
MeltPatch slideWater(vec4 samples,vec4 frozen,vec2 f,vec2 metres,float px) {
    vec4 w=vec4((1.0-f.x)*(1.0-f.y),f.x*(1.0-f.y),(1.0-f.x)*f.y,f.x*f.y);
    float liquid=dot(w,abs(samples)),solid=dot(w,frozen),depth=liquid+solid;
    if(depth<0.00001)return dryPatch;
    float runs=dot(w,max(-samples,vec4(0.0)))/depth,iceShare=solid/depth;
    // Keep a narrow moving thread distinct even at a tenth of a millimetre.
    vec4 activeWater=smoothstep(vec4(0.00001),vec4(0.00004),abs(samples)+frozen);
    float wet=dot(w,activeWater);
    // Keep diagonal neighbours joined even as a stream freezes.
    float diagonal=max(min(activeWater.x,activeWater.w),min(activeWater.y,activeWater.z));
    wet+=(runs+iceShare)*diagonal*4.0*w.x*w.w;
    float close=1.0-smoothstep(0.12,0.65,px);
    float bend=sin(metres.x*3.1+sin(metres.y*2.7))*sin(metres.y*1.9+metres.x);
    float cover=smoothstep(0.06+0.20*runs,0.74,wet+0.12*bend*close)*smoothstep(0.00001,0.00004,depth);
    // One crest follows another towards lower ground. Only liquid moves.
    vec3 way=v_pos*g_offset.w;
    float high=g_cliff.w+dot(way,normalize(aEye.xyz))+0.5*dot(way,way)/g_centre.w;
    float wave=sin(high*10.0+g_place.w*6.2831853+1.7*bend)*runs*close;
    // A skin of ice can be visible over deeper liquid. Its facets stay fixed to the bed.
    float glaze=mix(iceShare,1.0,0.55*smoothstep(0.00001,0.0004,solid));
    return MeltPatch(cover*(1.0-smoothstep(2.0,7.0,px)),liquid,runs,wave,glaze,bend*close);
}
void meltLight(MeltPatch water,vec3 up,vec3 n,vec3 v,float shade,inout vec3 c) {
    if(water.cover<=0.0)return;
    float runs=water.runs,wave=water.wave,glaze=water.glaze;
    vec3 surface=normalize(mix(up,n,0.06+0.80*runs)+wave*(up*0.13+cross(n,up)*0.10));
    vec3 skin=normalize(mix(up,n,0.64)+cross(n,up)*(0.08*water.facet));
    surface=normalize(mix(surface,skin,glaze));
    float face=clamp(dot(surface,v),0.0,1.0),sky=0.035+0.65*pow(1.0-face,5.0);
    vec3 light=v_sky+v_sun*max(dot(surface,aTo.xyz),0.0)*shade;
    vec3 bed=mix(c*vec3(0.23,0.51,0.64),light*vec3(0.018,0.092,0.13),smoothstep(0.0001,0.007,water.liquid));
    vec3 below=mix(c,bed,smoothstep(0.0,0.00012,water.liquid));
    vec3 film=below*vec3(0.35,0.48,0.56)+light*vec3(0.11,0.23,0.31)*(1.0+0.18*water.facet);
    float rough=mix(0.24+0.13*runs,0.20,glaze);
    vec3 lit=mix(bed*(1.0+0.14*wave),film,glaze)+v_sky*sky+glint(surface,v,rough)*shade;
#ifdef SUNS
    lit+=moreShine(v_pos,surface,v,rough);
#endif
#ifndef LAMPLESS
    lit+=torchShine(v_pos*g_offset.w,surface,60.0);
#endif
    c=mix(c,lit,water.cover);
}
vec2 snowSlide(mat3 turn,float px,inout vec3 base,inout vec3 n,out MeltPatch water) {
    water=dryPatch;
    if(textureSize(tex13,0).y<1729||px>=7.0)return vec2(0.0);
    vec4 block=texelFetch(tex13,ivec2(0,192),0),low=texelFetch(tex13,ivec2(1,192),0),pole=texelFetch(tex13,ivec2(2,192),0);
    vec3 at=(vec3(landBlock(turn))-block.xyz)*4096.0+(g_cliff.xyz-low.xyz)+v_pos*turn*(g_offset.w*g_offset.w);
    if(dot(at,pole.xyz)<=-pole.w)return vec2(0.0);
    vec4 east=texelFetch(tex13,ivec2(3,192),0),north=texelFetch(tex13,ivec2(4,192),0);
    float scale=block.w*pole.w/length(at+pole.xyz*pole.w);
    vec2 uv=vec2(dot(at,east.xyz),dot(at,north.xyz))*scale-vec2(east.w,north.w);
    if(any(lessThan(uv,vec2(0.0)))||any(greaterThanEqual(uv,vec2(511.0))))return vec2(0.0);
    ivec2 c=ivec2(uv); vec2 f=fract(uv);
    vec3 sw=slideDepth(c),se=slideDepth(c+ivec2(1,0)),nw=slideDepth(c+ivec2(0,1)),ne=slideDepth(c+ivec2(1,1));
    water=slideWater(vec4(sw.y,se.y,nw.y,ne.y),vec4(sw.z,se.z,nw.z,ne.z),f,(uv+vec2(east.w,north.w))/block.w,px);
    float a=sw.x,b=se.x,d=nw.x,e=ne.x;
    float h=mix(mix(a,b,f.x),mix(d,e,f.x),f.y);
    if(abs(h)<0.0001)return vec2(0.0);
    float on=(1.0-smoothstep(2.0,7.0,px))*smoothstep(0.0,0.008,abs(h));
    vec2 slope=vec2(mix(b-a,e-d,f.y),mix(d-a,e-b,f.x))*scale;
    vec3 bend=turn*(east.xyz*slope.x+north.xyz*slope.y)*g_offset.w;
    n=normalize(n-bend*on);
    // The thin bed is blue in the cut. The lip catches more light than the packed snow behind it.
    float lost=on*min(-min(h,0.0)/low.w,1.0), bank=on*smoothstep(0.0,low.w,max(h,0.0));
    vec3 bed=min(base*vec3(0.65,0.72,0.80),vec3(0.17,0.20,0.24));
    base=mix(base,bed,lost);
    // Fresh packed snow has a bluish lee and a light crest. Keep the
    // deposit legible even when the undisturbed slope is already white.
    float lip=smoothstep(0.025,0.23,length(slope));
    vec3 packedSnow=mix(vec3(0.89,0.93,0.98),vec3(0.43,0.57,0.72),lip);
    base=mix(base,packedSnow,bank);
    base*=1.0-0.18*on*smoothstep(0.02,0.18,length(slope))*float(h<0.0);
    return vec2(lost,bank);
}

#ifndef GENESIS_CORNERS
#define GENESIS_CORNERS
void cornersOf(ivec3 a,ivec3 b,out uvec4 lo,out uvec4 hi) { uvec2 x=uvec2(a.x,b.x)*0x85EBCA77u; x^=x>>15; uvec4 h=(x.xyxy^uvec4(a.yy,b.yy))*0xC2B2AE3Du; h^=h>>13; lo=(h^uint(a.z))*0x27D4EB2Fu; lo^=lo>>16; hi=(h^uint(b.z))*0x27D4EB2Fu; hi^=hi>>16; }
// Eight numbers of -1..1 mixed by f.
float cornersMix(ivec3 a,ivec3 b,vec3 f) { uvec4 l,h; cornersOf(a,b,l,h); vec4 u=vec4(l>>8)/8388607.5-1.0,v=vec4(h>>8)/8388607.5-1.0; u=mix(vec4(u.xz,v.xz),vec4(u.yw,v.yw),f.x); vec2 w=mix(u.xz,u.yw,f.y); return mix(w.x,w.y,f.z); }
#endif

float yearHash(ivec3 c) { uvec3 u=uvec3(c); uint h=u.x*0x85EBCA77u; h^=h>>15; h=(h^u.y)*0xC2B2AE3Du; h^=h>>13; h=(h^u.z)*0x27D4EB2Fu; h^=h>>16; return float(h>>8)/8388607.5-1.0; }
// wrap: cells after which it repeats, a power of two.
float yearNoise(vec3 p,int wrap) { vec3 k=floor(p),f=p-k; ivec3 i=ivec3(k); wrap-=1; return cornersMix(i&wrap,(i+1)&wrap,f*f*(3.0-2.0*f)); }
float yearNoise(vec3 p,ivec3 from) { vec3 k=floor(p),f=p-k; ivec3 i=ivec3(k)+from; return cornersMix(i,i+1,f*f*(3.0-2.0*f)); }
// How level a place is for the snow of the year, -2 where cragged() was not asked. By the bumps of the rock alone it lay in smooth white ribbons over a whole wall.
float cragLies=-2.0,cragKeep=1.0;      // cragKeep: the share of it that is left, where something grows over the rock
// Noise with its gradient: x the number, yzw how it grows. Every corner of the lattice has a direction and not a number, for numbers draw round blobs. from: the cell at which the place is counted, so that it never repeats.
float bedPart(float bed,int way) { return yearHash(ivec3(int(bed),way,1117))*0.5+0.5; }
vec3 cragWay(ivec3 c) { uvec3 u=uvec3(c); uint h=u.x*0x85EBCA77u; h^=h>>15; h=(h^u.y)*0xC2B2AE3Du; h^=h>>13; h=(h^u.z)*0x27D4EB2Fu; h^=h>>16; return vec3(uvec3(h,h>>10,h>>20)&1023u)/511.5-1.0; }
// mask: -1, or a power of two less one, the cells after which it comes again: what moves with a clock that starts anew wants that (Fresh.h).
vec3 cragTurn(uint h) { return vec3(uvec3(h,h>>10,h>>20)&1023u)/511.5-1.0; }
vec4 cragFold(vec3 p,ivec3 from,int mask) { vec3 k=floor(p),f=p-k,u=f*f*(3.0-2.0*f),du=6.0*f*(1.0-f); ivec3 i=ivec3(k)+from;
    uvec4 lo,hi; cornersOf(i&mask,(i+1)&mask,lo,hi); vec3 A=cragTurn(lo.x),B=cragTurn(lo.y),C=cragTurn(lo.z),D=cragTurn(lo.w),E=cragTurn(hi.x),G=cragTurn(hi.y),H=cragTurn(hi.z),O=cragTurn(hi.w);
    float a=dot(A,f),b=dot(B,f-vec3(1,0,0)),c=dot(C,f-vec3(0,1,0)),d=dot(D,f-vec3(1,1,0)),e=dot(E,f-vec3(0,0,1)),g=dot(G,f-vec3(1,0,1)),h=dot(H,f-vec3(0,1,1)),o=dot(O,f-1.0);
    float xy=a-b-c+d,yz=a-c-e+h,zx=a-b-e+g,all=b+c-a-d+e-g-h+o; vec3 way=mix(mix(mix(A,B,u.x),mix(C,D,u.x),u.y),mix(mix(E,G,u.x),mix(H,O,u.x),u.y),u.z);
    return 1.7*vec4(a+(b-a)*u.x+(c-a)*u.y+(e-a)*u.z+xy*u.x*u.y+yz*u.y*u.z+zx*u.z*u.x+all*u.x*u.y*u.z,way+du*(vec3(b-a,c-a,e-a)+u.yzx*vec3(xy,yz,zx)+u.zxy*vec3(zx,xy,yz)+all*u.yzx*u.zxy)); }
vec4 cragFold(vec3 p,ivec3 from) { return cragFold(p,from,-1); }
vec4 cragFold(vec3 p,int wrap) { return cragFold(p,ivec3(0),wrap-1); }
// What loose ground is like between the tile, whose finest quad is some metres, and the grains of Macro.h: hummocks and hollows half a metre and a hand wide, a sixth as high as they are wide at
// most, as rain, frost, feet and small impacts leave them. at: metres on the lattice of 4096 m, turned with the body; loose: how much of it is no rock, snow or turf. Under a low star they throw shadows.
void uneven(vec3 at,ivec3 block,mat3 turn,vec3 up,float px,float loose,inout vec3 n,inout float shade,inout float sky) {
    const float kWide=0.5,kSteep=0.17; float one=smoothstep(3.0,8.0,kWide/px)*loose; if(one<=0.0)return;
    vec4 a=cragFold(at/kWide,block*8192); vec3 g=a.yzw; float high=a.x;
#ifndef ICE_LEAN
    float two=smoothstep(3.0,8.0,kWide*0.25/px); if(two>0.0){ vec4 b=cragFold(at*4.0/kWide+a.yzw*0.3,block*32768); g+=b.yzw*0.6*two; high+=b.x*0.15*two; }
    vec3 L=aTo.xyz; float rise=dot(L,up);
    if(rise>0.01&&rise<0.5&&shade>0.01) {      // the highest of them hides the star no farther off than this
        vec3 way=normalize(L-up*rise)*turn; float need=rise/sqrt(1.0-rise*rise),dark=0.0;
        for(int i=0;i<2;++i){ float far=i==0?0.30:0.75; float over=(cragFold(at/kWide+way*far,block*8192).x-a.x)*kSteep*one-need*far; dark=max(dark,smoothstep(-0.01,0.05,over)); }
        shade*=1.0-0.85*dark;
    }
#endif
    g=turn*g; g-=n*dot(g,n); n=normalize(n-g*kSteep*one); sky*=1.0+0.22*clamp(high,-1.0,0.6)*one;      // a hollow sees less of the sky
}
float exposedRock=0.0, rockEdge=0.0;
#ifndef LAND_FAR
// A fracture ends where the second fold closes it. Darken the recess
// and tip its lips towards opposite sides so they catch the light.
void rockJoint(float x,vec3 axis,float width,float strength,inout vec3 g,inout float tone) {
    float lip=max(1.0-abs(x)/width,0.0);
    g+=axis*(sign(x)*strength*lip*(1.0-lip)*1.45);
    tone+=strength*lip*(0.11-0.45*lip);
}
#endif
// A steep side. The pictures of a tile lie flat, so on a wall one texel is drawn out over metres of it: stripes, folds like those of a curtain, snow that ends in teeth.
// There only their mean stays, and the rock is worked out in space: folds with sharp edges from 64 m down to a centimetre, each size a third of the one before, no more than five of them
// at a time, those that a pixel can show and the picture can hold; snow where a ledge holds it. at: metres on the lattice of 4096 m, turned with the body; z: height, metres;
// mean: colour and snow of the ground over several texels, lie: its upright; bare: how little of it is overgrown, for a meadow lies whole on a slope where it can hold.
// A trace of snow in the mean is no snow: noise alone must not lift it to white, or slopes of the tropics lie under white rags. The slope comes from the gradient and not from the pixel beside:
// under the lens a pixel is no wider than the last digit of a height, and every such digit was a dash.
void cragged(float bare,vec3 at,vec3 rise,float z,vec3 up,vec4 mean,vec3 lie,float px,mat3 turn,inout vec3 raw,inout float snow,inout vec3 n) {
    float steep=1.0-dot(lie,up),foot=smoothstep(0.05,0.22,max(steep,0.4*(1.0-dot(n,up)))),wall=smoothstep(0.20,0.42,steep);
    foot*=mix(bare,1.0,smoothstep(0.34,0.50,steep))*cragKeep;
    if(g_beds.x>0.5)foot*=1.0-0.85*smoothstep(4.0,14.0,px);      // from afar no bed is drawn here any more, but the pictures of the tile show them, and their mean does not
    cragLies=dot(n,up); if(foot<=0.0)return;
#if defined(ICE_LEAN)||defined(LAND_FAR)
    const int kMost=3;
#else
    const int kMost=5;
#endif
    // Each scale is a third of the one before and turned against it, by whole numbers, so the cells of all of them are counted from the middle of the planet. The wide ones are pressed flat, as beds lie; where the beds themselves
    // are drawn they are drawn out upright instead: joints that cut a wall into pillars.
    bool laid=g_beds.x>0.5; float flat_=laid?-0.82:0.6;
    const mat3 kTurn=mat3(2.0,2.0,-1.0,-1.0,2.0,2.0,2.0,-1.0,2.0);
    vec3 p=(at+rise*z*flat_)/64.0,g=vec3(0.0); ivec3 cell=landBlock(turn)*64; mat3 back=mat3(1.0); float size=64.0,tone=0.0,rough=0.0,share=0.0,warm=0.0,last=0.0; vec3 bend=vec3(0.0); int done=0;
    for(int i=0;i<9;++i) {
        float a=smoothstep(1.2,4.0,size/px); if(a<=0.0||done>=kMost)break;
        if(size<px*160.0) {
            ++done; vec4 q=cragFold(p+bend,cell); float s=q.x<0.0?-1.0:1.0,k=abs(q.x),e=smoothstep(0.0,0.10,k);
            vec3 d=back*q.yzw*(s*e); if(i<3)d+=flat_*rise*dot(rise,d);
            float much=a*(i<2?0.4+0.6*wall:1.0)*(0.75+0.5*last);
            g+=d*(0.10*much*(0.55+0.45*smoothstep(4.0,14.0,size/px))); tone+=much*(k-0.28); rough+=a*q.x; share+=a; if(i<2)warm+=q.x*0.5; last=q.x; bend=0.12*q.zwy;
        }
        p=kTurn*p; cell=ivec3(2*cell.x-cell.y+2*cell.z,2*cell.x+2*cell.y-cell.z,2*cell.y+2*cell.z-cell.x); if(i==2)p=kTurn*kTurn*kTurn*(at/64.0); back=back*(transpose(kTurn)/3.0); size/=3.0;
    }
    share=max(share,1.0); tone*=0.55/sqrt(share); rough/=sqrt(share);
#ifndef LAND_FAR
    // A broad mip can average a narrow buttress into the flat behind it.
    float incline=max(steep,0.65*(1.0-dot(n,up)));
    exposedRock=foot*smoothstep(0.10,0.32,incline)*(1.0-smoothstep(0.08,0.35,px));
    if(exposedRock>0.0) {
        wall=max(wall,exposedRock);
        // Keep the major folds in metres as finer ones come into view.
        // This lattice is stretched along the local upright. Its signed
        // folds break into offset plates instead of a repeating grid.
        vec4 fold=cragFold((at-rise*z*0.52)*0.25,landBlock(turn)*1024);
        vec3 axis=fold.yzw-rise*(0.52*dot(fold.yzw,rise));
        float plate=fold.x+0.072*rough;
        float cut=exposedRock*(1.0-smoothstep(0.025,0.12,px));
        float face=smoothstep(-0.15,0.12,plate);
        rockJoint(plate,axis,0.085,cut*smoothstep(-0.22,0.26,rough),g,tone);
        // Frayed bedding follows the tilt of each plate, opening in
        // short lengths where the exposed layers have weathered away.
        float run=z*0.64+0.49*fold.x+0.062*rough+0.24*face;
        float row=floor(run+0.5), joint=run-row-0.54*(bedPart(row,52)-0.5);
        rockJoint(joint,rise+0.24*axis,0.063,cut*(1.0-smoothstep(0.04,0.46,abs(plate)))*0.61,g,tone);
        tone+=exposedRock*(0.19*(face-0.5)+0.09*rough-0.13);
        // Break the curved folds into small facets. Two tilted planes
        // meet at a chipped edge. Use the same gradient for light and
        // relief, and soften the edge as it narrows to a pixel.
        float chip=exposedRock*(1.0-smoothstep(0.018,0.065,px));
        if(chip>0.0) {
            vec3 u=vec3(2.,-1.,2.),v=vec3(-1.,2.,2.);
            vec2 faceUV=fract(vec2(dot(at,u),dot(at,v)))+vec2(0.7,-0.4)*plate+vec2(0.5,0.27)*rough+0.12*axis.xz;
            vec2 signedEdge=fract(faceUV)-0.5;
            float edge=abs(signedEdge.x)-abs(signedEdge.y)+0.23*rough;
            float along=smoothstep(-0.09,0.09,edge);
            vec3 bevel=mix(v*clamp(20.0*signedEdge.y,-1.0,1.0),u*clamp(20.0*signedEdge.x,-1.0,1.0),along);
            g+=chip*(0.061*bevel+0.24*axis*clamp(10.0*plate,-1.0,1.0));
            tone+=chip*(0.28*(max(abs(signedEdge.x),abs(signedEdge.y))-0.33));
            // Sample continuous mineral relief only at close range. The
            // discontinuous flecks are sub-centimetre and visible only
            // when the eye resolves them. Both use the same local origin.
            if(px<0.014) {
                vec3 grit=fract(at)*64.0;
                ivec3 origin=(landBlock(turn)*4096+ivec3(floor(at)))*64;
                vec4 mineral=cragFold(grit+axis*0.73,origin);
                float fleck=yearHash(ivec3(floor(grit*4.0+axis))+origin*4)*(1.0-smoothstep(0.001,0.004,px));
                float amount=exposedRock*(1.0-smoothstep(0.004,0.014,px));
                tone+=amount*(0.21*mineral.x+0.12*fleck);
                g+=amount*(0.062*mineral.yzw+0.025*fleck*v);
            }
        }
#ifdef WET
        rockEdge=0.18*rough;
#endif
    }
#endif
    if(laid) {      // beds of unlike thickness, each with its own tone, a groove where two meet and a lip over it
        float t=14.0; vec2 b=vec2(0.0);
        for(int i=0;i<4;++i,t*=0.27) {
            float a=smoothstep(2.5,8.0,t/px)*smoothstep(260.0,130.0,t/px); if(a<=0.0)continue;
            float y=z/t+0.22*rough,k=floor(y),lo=k+0.7*bedPart(k,i),hi; if(y<lo){hi=lo;k-=1.0;lo=k+0.7*bedPart(k,i);}else hi=k+1.0+0.7*bedPart(k+1.0,i);
            float u=(y-lo)/(hi-lo),w=0.10+0.16*bedPart(k,i+8),v=min(u,1.0-u)/w,c=min(v,1.0),s4=bedPart(k,i+4),firm=(0.12+0.95*s4*s4)*clamp(0.75+0.8*rough,0.2,1.2);
            b+=a*vec2((u<0.5?1.0:-1.0)*3.0*c*(1.0-c)*firm,(bedPart(k,i+12)-0.5)*0.34-0.34*firm*(1.0-c*c*(3.0-2.0*c)));
        }
        g+=rise*b.x*0.9; tone+=b.y;
    }
    vec3 m=normalize(mix(n,lie,0.7*foot)); g=turn*g*g_offset.w; g-=m*dot(g,m); g*=min(1.0,0.8/max(length(g),1e-6));
    vec3 r=normalize(m-g);
    const vec3 kWhite=vec3(0.80,0.83,0.87);
    vec3 rock=max((mean.rgb-kWhite*mean.a*0.9)/max(1.0-mean.a*0.9,0.12),vec3(0.02)); rock=mix(vec3(0.14,0.137,0.13),rock,smoothstep(0.85,0.55,mean.a)); rock=mix(rock,vec3(dot(rock,vec3(0.3,0.59,0.11)))*vec3(1.06,1.0,0.92),0.35);
    rock*=mix(vec3(0.93,0.98,1.05),vec3(1.07,1.0,0.92),clamp(warm+0.5,0.0,1.0));
    float lies=mean.a*(1.05-0.55*wall)+(1.2*(dot(r,up)-dot(lie,up))+0.5*rough-0.06)*smoothstep(0.06,0.35,mean.a),white=smoothstep(0.22,0.70,lies);      // by the folds more than by the noise, and thin at its edges: cut out by the noise it was holes in the rock
    raw=mix(raw,mix(mix(raw,rock,max(wall,snow))*clamp(1.0+tone,0.6,1.35),kWhite,white),foot); snow=mix(snow,white,foot);
    n=normalize(mix(m,normalize(mix(r,m,0.65*white)),foot));
    cragLies=mix(cragLies,dot(lie,up)+0.45*(dot(r,up)-dot(lie,up))+0.16*rough,foot);
    float most=max(dot(m,aTo.xyz)*2.5+0.12,0.0),over=dot(n,aTo.xyz)-most; if(over>0.0)n=normalize(n-aTo.xyz*over*foot);      // no crack of a wall that lies in its own shadow is lit
}
#endif

#ifndef GENESIS_CORNERS
#define GENESIS_CORNERS
void cornersOf(ivec3 a,ivec3 b,out uvec4 lo,out uvec4 hi) { uvec2 x=uvec2(a.x,b.x)*0x85EBCA77u; x^=x>>15; uvec4 h=(x.xyxy^uvec4(a.yy,b.yy))*0xC2B2AE3Du; h^=h>>13; lo=(h^uint(a.z))*0x27D4EB2Fu; lo^=lo>>16; hi=(h^uint(b.z))*0x27D4EB2Fu; hi^=hi>>16; }
// Eight numbers of -1..1 mixed by f.
float cornersMix(ivec3 a,ivec3 b,vec3 f) { uvec4 l,h; cornersOf(a,b,l,h); vec4 u=vec4(l>>8)/8388607.5-1.0,v=vec4(h>>8)/8388607.5-1.0; u=mix(vec4(u.xz,v.xz),vec4(u.yw,v.yw),f.x); vec2 w=mix(u.xz,u.yw,f.y); return mix(w.x,w.y,f.z); }
#endif

float lifeNoise(vec3 p) { vec3 k=floor(p),f=p-k; ivec3 i=ivec3(k); return cornersMix(i,i+1,f*f*(3.0-2.0*f)); }
// 0 near the ground, 1 from 1500 km up.
float lifeFar() { return smoothstep(10.6,14.2,log(max(length(aEye.xyz)-aSize.x,1.0))); }
// at: metres from the middle of the body, in its axes; trees: share of the wood; px: metres a pixel.
vec3 lifeWoods(vec3 at,float trees,float px,float mu) {
    float dark=lifeDark(mu)*darkAt(smoothstep(0.0,-0.32,mu)),wood=smoothstep(0.12,0.85,trees); if(dark*wood<=0.0)return vec3(0.0);
    float n=lifeNoise(at/9e5)*0.50,vein=0.0,bent=n*2.0;      // each size is bent by the one before it, or the patches would be round
    for(int i=0;i<4;++i) { float l=i==0?2.6e5:i==1?8e4:i==2?2.4e4:7e3,seen=smoothstep(1.5,5.0,l/px); if(seen<=0.0)break; float k=lifeNoise(at/l+float(i)*7.3+vec3(bent,-bent,bent*0.6)*1.1); bent=k; n+=k*(i==0?0.42:0.34)*seen; vein=max(vein,smoothstep(0.16,0.0,abs(k))*seen*(i<2?0.7:0.5)); }
    float rich=smoothstep(-0.38,1.05,n);
    return lifeTone(0.14+0.44*rich)*wood*dark*(0.002+0.085*rich*rich+0.024*vein*(0.25+rich));
}
#if defined(WET)&&!defined(VOID)

vec3 thickBed(vec3 c,float share,float high) {
    // While tiles come a wide one still calls water what a fine mesh lays dry: such ground stood black at the shore.
    float hides=max(clamp(-high/1.5,0.0,1.0),smoothstep(3.0,1.5,high)*smoothstep(0.07,0.03,max(c.r,max(c.g,c.b))))*clamp(share*3.0,0.0,1.0);
    return mix(c,mix(vec3(0.125,0.108,0.078),c*(0.12/max(max(c.r,c.g),max(c.b,0.002))),0.33),hides);
}
#endif
#if defined(WET)&&!defined(VOID)&&defined(NEAR)

// Round stones of one size on the plane, `f` places a metre, a power of two: x how much of the pixel one covers, y how high it stands there, zw its own tone and tint. share: of the places that have one.
vec4 freshStones(vec2 p,float f,float share,int own) {
    p*=f; vec2 c=floor(p),q=p-c; vec4 o=vec4(0.0); float best=1.0; int wrap=int(64.0*f)-1;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++) {
        ivec2 k=(ivec2(c)+ivec2(i,j))&wrap; vec3 h=cragWay(ivec3(k,own)),g=cragWay(ivec3(k,own+7)); if(g.x*0.5+0.5>share)continue;
        vec2 d=vec2(i,j)+0.5+0.30*h.xy-q,w=vec2(cos(h.z*3.14159),sin(h.z*3.14159)); d=vec2(dot(d,w),dot(d,vec2(-w.y,w.x))*(1.25+0.35*g.y)); float e=length(d)/(0.52+0.16*g.z);
        if(e<best){best=e;o=vec4(1.0,sqrt(1.0-e*e),g.y,h.x);}
    }
    o.x=smoothstep(1.0,0.86,best); return o;
}
// The bed at a place, over the colour the map knows of it: gravel, stones as a fist, some as a loaf.
vec3 freshBed(vec3 at,vec3 up,vec3 c,float px) {
    vec3 w=abs(up),own=c; vec2 p=w.y>max(w.x,w.z)?at.xz:w.x>w.z?at.yz:at.xy; float on=smoothstep(0.05,0.015,px);
    vec2 torn=vec2(yearNoise(at*4.0,256),yearNoise(at.yzx*4.0+5.0,256))*0.045+vec2(yearNoise(at*16.0,1024),yearNoise(at.zxy*16.0+3.0,1024))*0.014;       // no stone is an egg
    if(on>0.0){vec4 q=freshStones(p,16.0,0.95,71);c=mix(c,own*mix(0.42,(0.45+0.60*q.y)*(1.0+0.50*q.z),q.x),on);}
    on=smoothstep(0.12,0.035,px);
    if(on>0.0){vec4 q=freshStones(p+0.37+torn*0.6,4.0,0.62,72);c=mix(c,own*(0.40+0.70*q.y)*(1.0+0.45*q.z)*(1.0+0.16*q.w*vec3(1.0,0.1,-1.0)),q.x*on);c*=1.0-0.35*on*(1.0-q.x)*smoothstep(0.9,0.0,q.y);}
    on=smoothstep(0.40,0.12,px);
    if(on>0.0){vec4 q=freshStones(p+0.71+torn*2.2,1.0,0.22,73);c=mix(c,own*(0.66+0.42*smoothstep(0.0,0.7,q.y))*(1.0+0.40*q.z)*(1.0+0.12*q.w*vec3(1.0,0.2,-1.0))*(1.0+4.0*torn.x),q.x*on);}
    return c;
}

void seaSand(vec3 at,vec3 up,float px,float share,inout vec3 c,inout vec3 n) {
    vec3 w=abs(up),X=w.y>max(w.x,w.z)?vec3(1.0,0.0,0.0):w.x>w.z?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0),Y=w.y>max(w.x,w.z)||w.x>w.z?vec3(0.0,0.0,1.0):vec3(0.0,1.0,0.0); vec2 p=vec2(dot(at,X),dot(at,Y));
    float on=share*smoothstep(0.035,0.012,px);
    if(on>0.0) {      // whole waves on 64 m, so the seam of the lattice is not seen; they fork and end where the noise is steep
        float bend=yearNoise(at*0.5,32)*2.6+yearNoise(at.yzx*2.0+7.0,128)*1.3+yearNoise(at.zxy*8.0+3.0,512)*0.35,much=on*(0.55+0.45*yearNoise(at.zxy*1.0+11.0,64)),a=6.2831853*(dot(p,vec2(7.0,3.0)))+bend*1.6;
        vec2 way=vec2(7.0,3.0)/7.616; float s=sin(a),k=cos(a)*(1.0-0.45*s); vec3 d=X*way.x+Y*way.y; d-=up*dot(d,up); n=normalize(n-d*k*0.36*much); c*=1.0+much*(0.13*s-0.05);
    }
    on=share*smoothstep(0.004,0.0012,px);
    if(on>0.0) {
        vec4 q=freshStones(p+0.13,64.0,0.16,81); c=mix(c,c*(1.5+0.5*q.z)*(0.72+0.4*q.y),q.x*on*step(0.0,q.w));                        // shell
        c=mix(c,c*0.48,q.x*on*step(q.w,0.0));                                                                                          // crumbs of leaf and wood
        q=freshStones(p+0.41,256.0,0.5,82); c*=1.0+0.42*q.z*q.x*on*smoothstep(0.0016,0.0006,px);
    }
}
#endif

#if defined(WET)&&!defined(VOID)
// Of a lake at the foot of hills and of a slow river alike: red goes first, and the silt of the mountains gives back a little green.
const vec3 kFreshLost=vec3(0.46,0.17,0.23),kFreshOwn=vec3(0.013,0.034,0.031),kFreshDeep=vec3(0.006,0.021,0.034),kFreshSilt=vec3(0.115,0.092,0.052);      // silt: of water as brown as in a flood; the last where the silt has sunk, in a deep lake
// That of a bog (planet/Marsh.h), known tile by tile and so only where it is shallow and still, is brown tea: blue goes first, a little of the red and green stays for a metre.
const vec3 kPeatLost=vec3(0.80,1.15,1.95),kPeatOwn=vec3(0.0135,0.0100,0.0052);
#if !defined(ICE_LEAN)||defined(NEAR)
// at: from the lattice of 64 m, axes of the body; way: metres a second there; swift: 0 still .. 1; px: metres of a pixel. xyz: the slope, still with its part along the upright; w: noise for the foam.
// lost: the square of the slopes too fine to be drawn.
vec4 freshWaves(vec3 at,vec3 way,float swift,float broken,float wind,float px,float t,out float lost) {
    vec4 sum=vec4(0.0); lost=0.0; bool runs=swift>0.03; float k=fract(t*0.5),m=runs?1.0-abs(2.0*k-1.0):1.0,even=1.0/sqrt(m*m+(1.0-m)*(1.0-m));
    // Gusts lie on still water in patches, and between them it is a mirror.
    float gust=mix(wind*(0.45+0.75*smoothstep(-0.55,0.55,yearNoise(at*0.0625+vec3(t,0.0,t)*0.03125,4)+0.5*yearNoise(at*0.25-vec3(0.0,t,t)*0.125,16))),1.0,min(swift*1.6,1.0));
#ifdef ICE_LEAN
    const int all=3; float f=1.0;
#else
    const int all=6; float f=0.5;
#endif
    for(int i=0;i<all;i++) {
        // Wind makes them all alike; a current makes boils a metre wide and a fine shiver, more of both where it breaks.
        float s=mix(0.030,0.030+0.020*smoothstep(0.4,1.0,f)*smoothstep(8.0,2.0,f),swift)*(1.0+1.3*broken)*gust*(f<3.0?1.0:f<12.0?1.35:1.1),on=smoothstep(0.55,0.16,px*f);
        lost+=(1.0-on*on)*s*s*2.0;
        if(on>0.0) {
            vec3 drift=(i==0?vec3(9,-5,6):i==1?vec3(-6,4,7):i==2?vec3(5,6,-4):i==3?vec3(-3,-5,4):i==4?vec3(4,-2,-3):vec3(-2,3,2))*0.125*t; int wrap=int(64.0*f);
            if(runs) {
                float b=1.0-m; vec4 one=cragFold((at-way*k*2.0)*f+vec3(3.7,1.3,8.1),wrap),two=cragFold((at-way*fract(k+0.5)*2.0)*f+vec3(11.4,6.9,2.2),wrap);
                sum+=vec4((one.yzw*m+two.yzw*b)*even*s,(one.x*m+two.x*b)*even*0.4)*on;
            } else { vec4 one=cragFold((at+drift)*f,wrap); sum+=vec4(one.yzw*s,one.x*0.4)*on; }
        }
#ifdef ICE_LEAN
        f*=4.0;
#else
        f*=2.0;
#endif
    }
    return sum;
}
#endif
// The sky in one direction, light of v_sky's kind.
vec3 freshSky(vec3 d,vec3 up) {
    float h=max(dot(d,up),0.0);
#ifndef ICE_LEAN
    if(airy()){ vec3 p=v_pos*g_offset.w+aEye.xyz,L,T; airWalk(p,d,aTo.xyz,0.0,max(hit(p,d,aSize.y).y,0.0),4,L,T); return L+aTint.w*vec3(0.72,0.82,1.0)*0.31830989*(0.55+0.6*h); }
#endif
    return v_sky*mix(vec3(1.75,1.62,1.45),vec3(0.62,0.72,0.88),sqrt(h));
}
#endif

#if defined(NEAR)&&defined(WET)&&!defined(VOID)
// Two 8-level profiles per sea sample. Interpolate vertically first so
// the wet edge can climb a cliff even when its footprint is very narrow.
layout(std140) uniform U5 { highp vec4 washE,washN; highp uvec4 washCells[961]; };
float waterByte(uvec2 pair,int k) {
    return float((pair[k>>2]>>uint((k&3)*8))&255u)*(1.0/255.0);
}
vec2 waterAt(int cell,vec2 z) {
    uvec4 data=washCells[cell];
    ivec2 k=ivec2(z);
    vec2 a=vec2(waterByte(data.xy,k.x),waterByte(data.zw,k.y));
    vec2 b=vec2(waterByte(data.xy,k.x+1),waterByte(data.zw,k.y+1));
    return mix(a,b,fract(z));
}
vec2 traceOfSurf(vec3 at,float height) {
    vec2 q=vec2(dot(at,washE.xyz)+washE.w,dot(at,washN.xyz)+washN.w);
    vec2 d=abs(q-15.);
    if(max(d.x,d.y)>=52.) return vec2(0.);
    // Invert ShoreWet::offset. Distance changes the sample spacing only.
    vec2 u=min(d,8.)+clamp((d-8.)*.5,0.,2.)+clamp((d-12.)*.25,0.,2.)
          +clamp((d-20.)*.125,0.,2.)+max(d-36.,0.)*.0625;
    q=clamp(15.+sign(q-15.)*u,0.,29.99999);
    int cell=int(q.x)+31*int(q.y);
    vec2 z=clamp(vec2(height+rockEdge,height)/vec2(.22,.085)-.5,0.,6.999);
    vec2 f=fract(q);
    vec2 wet=mix(mix(waterAt(cell,z),waterAt(cell+1,z),f.x),
                 mix(waterAt(cell+31,z),waterAt(cell+32,z),f.x),f.y);
    return wet*(1.-smoothstep(vec2(1.51,.59),vec2(1.82,.70),height+vec2(rockEdge,0.)));
}
#endif
uniform highp sampler2DArray tex1;


uniform mediump sampler2D tex11;
// The land as a satellite saw it, longitude by latitude, black where nothing is known. It has the say as long as a pixel holds
// more than some tens of metres; below its own grain the drawn ground gives the pattern and the picture the tone.
vec3 seen(vec3 base,vec3 up) {
    vec3 d=normalize(up*mat3(g_turn[0].xyz,g_turn[1].xyz,g_turn[2].xyz)),dx=dFdx(v_pos),dy=dFdy(v_pos);
    float x=length(dx),y=length(dy),pixel=max(x,y)*g_offset.w;
    if(g_misc.w<0.5||g_misc.w>1.5||pixel<20.0)return base;
    vec2 size=vec2(textureSize(tex11,0));
    float c=length(d.xz),lod=log2(max(sqrt(x*y)*g_offset.w/(g_centre.w*6.2831853)*size.x,1e-3));
    vec3 p=textureLod(tex11,vec2(c<1e-6?0.5:atan(-d.z,d.x)*0.15915494+0.5,0.5-atan(d.y,c)*0.31830989),lod).rgb;
    float known=smoothstep(0.08,0.16,max(p.r,max(p.g,p.b)));
    if(known<=0.0)return base;
    vec3 rough=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+1.0),4.0).rgb;
    const vec3 w=vec3(0.3,0.59,0.11);
    float pattern=clamp(dot(base,w)/max(dot(rough*rough,w),0.004),0.6,1.6);
    return mix(base,p*p*mix(1.0,pattern,smoothstep(6000.0,1500.0,pixel)),known*smoothstep(20.0,200.0,pixel));
}
#ifndef VOID
uniform sampler2D tex12;
// The year over the picture of a planet in summer: straw, bare and yellow woods. trees: share of the wood, grass: of the grass.
vec3 yearOn(vec3 c,vec4 y,float trees,float grass) {
    float light=dot(c,vec3(0.3,0.59,0.11)),green=smoothstep(0.06,0.32,(2.0*c.g-c.r-c.b)/max(c.r+c.g+c.b,1e-3));
    c=mix(c,vec3(1.62,1.24,0.72)*light,green*(1.0-trees)*max(y.y,0.0)*0.85);
    c=mix(c,vec3(2.0,1.15,0.24)*light,green*trees*y.w*(1.0-y.z)*0.8);
    c=mix(c,vec3(1.30,1.10,0.90)*light,green*trees*y.z*0.8);
    return mix(c,vec3(0.70,1.12,0.40)*light,(1.0-green)*max(-y.y,0.0)*grass*0.7);
}
// The light of what lives on the ground: threads of fungi in patches among grass and moss, and from afar the mean of the woods. grass, trees: shares; crowns: how much of a place is covered by crowns too small to be drawn; at: from the lattice of 64 m; wide_: from that of 4096 m, block: which copy of it; tone: a slow noise, -1..1.
vec3 lifeGround(vec3 at,vec3 wide_,ivec3 block,float grass,float trees,float crowns,float tone,float px,float mu) {
    float dark=lifeDark(mu); if(dark<=0.0)return vec3(0.0);
    vec3 c=lifeTone(0.38+0.40*tone)*crowns*trees*(0.040+0.030*tone);      // a wood of trees each with its dots, seen as one
    float floor_=max(grass*0.45,trees)*(1.0-crowns); if(floor_<=0.01)return c*dark;
    float wide=0.5+0.5*tone;
    float patched=smoothstep(12.0,3.0,px); if(patched>0.0)wide=mix(wide,smoothstep(-0.12,0.60,yearNoise(wide_*0.0625,block*256)*0.6+yearNoise(wide_*0.25+3.0,block*1024)*0.4)*1.15,patched);      // beds of moss some metres wide
#ifdef NEAR
    float near=smoothstep(0.6,0.05,px); if(near>0.0){ float n=yearNoise(wide_*0.5,block*2048)*0.6+yearNoise(wide_*2.0+7.0,block*8192)*0.4, m=abs(yearNoise(at*8.0,512)), thread=smoothstep(0.16,0.02,m)*smoothstep(0.045,0.012,px); wide=mix(wide,mix(wide*0.5,1.0,smoothstep(0.0,0.45,n))*(0.62+1.9*thread),near); }
#endif
    return (c+lifeTone(0.30+0.62*wide)*(0.10+0.90*wide*sqrt(wide))*floor_*0.105)*dark;
}
// A phone takes its patches from the picture of the ground itself, dark places above zero: an octave of noise is eight hashes of whole numbers a pixel.
float patches() { const vec3 w=vec3(0.3,0.59,0.11); vec3 fine=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+1.0),1.0).rgb,wide=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+1.0),4.0).rgb; return clamp(dot(wide*wide,w)/max(dot(fine*fine,w),0.002)-1.0,-1.0,1.0)*0.5; }
// How much of a place is white. Thin snow lies in patches, long in hollows and on gentle slopes; deep snow leaves only cliffs. far: from the middle of the planet, metres; near: from the lattice of 4096 m, block: which copy of it.
float snowOn(float share,vec3 far,vec3 near,ivec3 block,float level,float px) {
    if(share<0.004)return 0.0;
    float n=0.0,known=0.0,a;
    if(share<0.985) {
#ifdef ICE_LEAN
        n=patches(); known=0.6;
#else
        a=smoothstep(3000.0,900.0,px)*0.35; if(a>0.0)n+=a*yearNoise(far/9000.0,65536); known+=a;
        a=smoothstep(260.0,80.0,px)*0.45; if(a>0.0)n+=a*yearNoise(far/800.0,65536); known+=a;
        // Every size is bent by the one before it: patches with bays and islands, not a crumb of one size.
        float k=0.0;
        a=smoothstep(70.0,25.0,px)*0.36; if(a>0.0){k=yearNoise(far/210.0,65536);n+=a*k;} known+=a;
        a=smoothstep(20.0,7.0,px)*0.32; if(a>0.0){k=yearNoise(near/64.0+vec3(k,-k,k*0.6)*0.5,block*64);n+=a*k;} known+=a;
        a=smoothstep(5.0,1.5,px)*0.28; if(a>0.0){k=yearNoise(near/16.0+vec3(k,-k,k*0.6)*0.9,block*256);n+=a*k;} known+=a;
        a=smoothstep(0.6,0.15,px)*0.22; if(a>0.0)n+=a*yearNoise(near/2.0+vec3(k,-k,k*0.6),block*2048); known+=a;
#endif
    }
    float soft=0.5-0.38*min(known,1.0),line=0.5-n*0.62+smoothstep(0.02,0.30,1.0-level)*0.35;
    return smoothstep(line-soft,line+soft,share*(1.0+2.0*soft)-soft)*(1.0-smoothstep(0.30,0.52,1.0-level));
}
#endif
// Beside a tile that is still far coarser this one gets as soft towards their common edge: no straight line between what is sharp and what is still on its way (Ground::soften).
float rimSoft(){vec2 q=(v_uv*121.0-0.5)/120.0;vec4 k=g_rim*(1.0-smoothstep(vec4(0.0),vec4(0.45),vec4(q.x,1.0-q.x,q.y,1.0-q.y)));return max(max(k.x,k.y),max(k.z,k.w));}
void main() {
    // Where a tile gives way to its parent, its smallest waves fade as the mesh does (knot): no line where two levels meet.
    float fade=g_misc.z>0.3?max(smoothstep(g_along.w*0.72,g_along.w*0.97,length(v_pos)),g_misc.x>1.5?g_misc.x-2.0:g_misc.x):0.0;
    vec2 tx=dFdx(v_uv)*121.0,ty=dFdy(v_uv)*121.0;
    float lod=max(0.5*log2(max(dot(tx,tx),dot(ty,ty))+1e-9),0.0)+fade; float rim=rimSoft(); lod=max(lod,rim);
#ifdef ICE_LEAN
    mediump vec4 form=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+0.0),lod),look=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+1.0),lod),kind=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+2.0),lod);
#else
    vec4 form=texture(tex1,vec3(v_uv,TILE(5).w*3.0+0.0)),look=texture(tex1,vec3(v_uv,TILE(5).w*3.0+1.0)),kind=texture(tex1,vec3(v_uv,TILE(5).w*3.0+2.0));
    if(fade+rim>0.0){form=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+0.0),lod);look=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+1.0),lod);kind=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+2.0),lod);}
#endif
    // A coarse mesh runs straight from a high shore to the deep and stands over the sea there, and from orbit no depth tells
    // the bed from the water. The sea layer has these places. On tiles with steps of a hundred kilometres the depths of an
    // ocean are but a few units of the texture, so there every unit counts.
    // Not close by: there a bank steeper than the mesh would be left with holes that show the sky.
    float reef=0.0;      // the sorts without water know the word too
#ifdef WET
    // Under the sea nothing but a reef has a share of grass without ice (Seabed.h). From here on it is a reef and no meadow.
    reef=TILE(5).y<0.5&&form.w>0.504&&kind.g<0.004?kind.a:0.0; kind.a-=reef;
    // A lake says so by ice and grass both full (Worker.cpp); between it and its shore their lesser part is its share. A body without a sea has no lakes: there it is frost.
    float lake=TILE(5).y>0.5?0.0:min(kind.g,kind.a),freezes=1.0-smoothstep(0.4,0.6,kind.b); kind.ga-=lake;
    // An eye in fresh water has its bed before it (Ground::corners): stones, and no water drawn on them.
    bool bedded=g_beds.y>0.5&&lake>0.004; if(bedded){form.xy=mix(form.xy,vec2(127.0/255.0),min(lake*2.0,1.0));form.zw=vec2(0.0,1.0);kind=mix(kind,vec4(0.0,0.0,0.75,0.0),min(lake*2.0,1.0));lake=0.0;}
    // A river tells more in the same texels: how clearly its bed is seen, where it breaks, the way it runs.
    float murk=lake>0.004?form.z:0.0; if(lake>0.004)form.z=0.0;      // silt (planet/Turbid.h), where the land has its trees
    float bedSeen=lake>0.004?kind.r:0.0,breaks=lake>0.4?clamp((kind.b-0.64)*2.8,0.0,1.0)*smoothstep(0.75,0.95,lake):0.0; vec2 runs=form.xy*(255.0/254.0)*2.0-1.0; if(lake>0.004)kind.rb/=max(kind.r+kind.b,1.0);
    if(g_misc.y<-0.5&&lake<0.02&&(form.w>0.56&&v_sea<=0.0&&length(v_pos)*g_offset.w>3e3||form.w>0.504&&length(v_pos)*g_offset.w>3e4))discard;
#endif
#ifdef NEAR
    // Streets will cover this place entirely (Cities::hidden); one that borders on open ground is still worked out.
    { vec2 half_=vec2(textureSize(tex11,0)); if(half_.x>1.0&&textureLod(tex11,gl_FragCoord.xy/(2.0*half_),0.0).r>0.99){o_color=vec4(0.0,0.0,0.0,1.0);return;} }
#endif
    vec3 up=normalize(v_up),a=acrossAt(up),b=cross(up,a);
    vec2 q=(form.xy*(255.0/254.0)*2.0-1.0)*g_across.w;
    vec3 n=a*q.x+b*q.y+up*sqrt(max(0.05,1.0-dot(q,q)));
#ifdef WET
    if(bedded){vec3 s=cross(dFdx(v_pos),dFdy(v_pos));n=normalize(s)*(dot(s,up)<0.0?-1.0:1.0);}
#endif
    vec3 v=-normalize(v_pos),raw=look.rgb*look.rgb,stands=n;
#if defined(WET)&&!defined(VOID)
    if(v_sea>-3.0&&lake<0.02&&TILE(5).y<0.5)raw=thickBed(raw,clamp(1.0-kind.r-kind.g-kind.b-kind.a,0.0,1.0),-v_sea);
#endif
    // The wood from afar: crowns too small to be drawn one by one.
    mat3 turn=mat3(g_turn[0].xyz,g_turn[1].xyz,g_turn[2].xyz);
#ifndef VOID
    { float px=max(length(dFdx(v_pos)),length(dFdy(v_pos)))*g_offset.w,deep=max(lod+1.0,2.6);
#ifdef WET
      vec3 face;
      float wall=wallShare(cross(dFdx(v_pos),dFdy(v_pos)),up,n,face);
      bool wetWall=form.w>=0.504&&v_sea>=0.0&&lake<0.02&&TILE(5).y<0.5;
      if(form.w<0.504||v_sea<0.0||(wetWall&&wall>0.0))
#endif
      { vec4 mean=textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+1.0),deep); mean.rgb*=mean.rgb; vec2 l=(textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+0.0),deep).xy*(255.0/254.0)*2.0-1.0)*g_across.w; vec3 way=v_pos*g_offset.w;
#if defined(WET)&&!defined(ICE_LEAN)
        cragKeep=1.0-reef*mix(1.0,0.5,smoothstep(0.01,0.05,px));      // a coral shows no cracks of the rock it stands on: near by it has a skin (Reef.h)
#endif
        vec3 lie=normalize(a*l.x+b*l.y+up*sqrt(max(0.05,1.0-dot(l,l))));
#ifdef WET
        if(wetWall){
            mean=vec4(thickBed(mean.rgb,clamp(1.0-kind.r-kind.g-kind.b-kind.a,0.0,1.0),-v_sea),0.0);
            lie=normalize(mix(up,face,wall)); stands=normalize(mix(n,face,wall));
        }
#endif
        cragged(1.0-0.9*clamp(max(kind.a,form.z),0.0,1.0),g_cliff.xyz+way*turn*g_offset.w,normalize(up*turn),g_cliff.w+dot(way,normalize(aEye.xyz))+0.5*dot(way,way)/g_centre.w,up,mean,lie,px,turn,raw,look.a,n); } }
#ifdef WET
    if(lake>0.004&&lake<0.6)raw*=1.0-0.42*smoothstep(0.08,0.40,lake)*smoothstep(0.60,0.50,lake)*(1.0-freezes);      // the bank it wets
#endif
    vec3 crowns=normalize(n*turn);
    if(g_misc.w>1.5)woodTone=clamp(raw/vec3(0.0325,0.0482,0.0222),0.35,2.5);      // kCrown of Sheet.h
    float crownsFar=form.z,white=0.0;
    if(g_season.x>0.5) {
        vec3 leaf=max(g_leaf.rgb,vec3(0.004));
        woodTone=mix(mix(woodTone,vec3(0.24,0.135,0.028)/leaf,v_season.w*0.85),vec3(0.088,0.075,0.062)/leaf,v_season.z);
        float px=max(length(dFdx(v_pos)),length(dFdy(v_pos)))*g_offset.w;
        float share=v_season.x; if(g_season.x>1.5&&px>300.0){ vec3 d=normalize(up*turn); share=1.0-textureLod(tex12,vec2(atan(-d.z,d.x)*0.15915494+0.5,0.5-asin(clamp(d.y,-1.0,1.0))*0.31830989),0.0).x; }      // the knots of far tiles stand too wide for the edge of the frost
        white=snowOn(share,normalize(up*turn)*g_centre.w,g_cliff.xyz+v_pos*g_offset.w*g_offset.w*turn,landBlock(turn),cragLies>-1.5?cragLies:dot(n,up),px);
#ifdef WET
        white*=max(smoothstep(0.504,0.499,form.w)*smoothstep(0.1,-0.4,v_sea),step(0.5,lake)*freezes);      // nor on the wet sand
        white*=bedded?0.0:1.0-smoothstep(0.06,0.40,lake)*(1.0-freezes);      // running water eats it away from its edge
#endif
        white=max(white,aFall.z*smoothstep(0.55,0.8,cragLies>-1.5?cragLies:dot(n,up)));      // what has just fallen
        crownsFar*=max(max(smoothstep(g_far.x,g_far.y,length(v_pos)*g_offset.w),1.0-g_far.w)*step(0.001,g_leaf.a),smoothstep(60.0,400.0,px));      // from orbit no wood is drawn, the map alone knows of it
#ifdef NEAR
        raw=yearOn(raw,v_season,clamp(form.z*1.3,0.0,1.0),kind.a);
#elif !defined(ICE_LEAN)
        raw=yearOn(raw,v_season,0.0,kind.a);      // its woods below, over the photograph
#endif
    }
#if defined(ICE_LEAN)&&!defined(NEAR)
    // A phone takes the pattern of far woods from the picture of the ground: the three octaves of woodGround were a quarter of a frame at twenty kilometres.
    if(g_leaf.a>0.0&&form.z>0.004) {
        float away=length(v_pos)*g_offset.w,far=woodFar(away,form.z,dot(up,v));
        raw*=1.0-0.6*smoothstep(g_far.z*0.55,g_far.z*1.15,away)*(1.0-far)*smoothstep(0.0,0.8,form.z);
        float cover=(1.0-exp(-1.5*form.z/clamp(dot(up,v),0.22,1.0)))*far;
        raw=mix(raw,g_leaf.rgb*woodTone*(1.0-0.7*patches()),cover); n=normalize(mix(n,normalize(up+n*0.6),cover));
    }
#else
    woodGround(v_pos*turn*(g_offset.w*g_offset.w),normalize(up*turn),normalize(v*turn),form.z,raw,crowns);
    n=normalize(turn*crowns);
#endif
#endif
#ifdef NEAR
    vec3 base=raw;       // a satellite has nothing to say here
#else
    vec3 base=seen(raw,up);
#endif
#ifndef VOID
    // Crowns stand out of the snow; fir trees stay dark in the deepest winter.
    const vec3 kSnow=vec3(0.80,0.83,0.87);
    if(g_season.x>0.5) {
#ifndef NEAR
        base=yearOn(base,v_season,clamp(form.z*1.3,0.0,1.0),kind.a);
#endif
        base=mix(base,g_season.x>1.5?vec3(0.60,0.565,0.53):kSnow,white*(1.0-0.62*clamp(crownsFar*1.2,0.0,1.0)));
        n=normalize(mix(n,up,0.35*white));
    }
    MeltPatch thaw;
    vec2 slide=snowSlide(turn,max(length(dFdx(v_pos)),length(dFdy(v_pos)))*g_offset.w,base,n,thaw);
    white=max(white*(1.0-slide.x),slide.y);
    look.a*=1.0-slide.x;
    if(aFall.y>0.0)base=mix(wetted(base),base,white);
    if(aWet.w>0.0)base=mix(base,vec3(0.60,0.64,0.68),0.45*aWet.w*(1.0-white)*smoothstep(0.02,0.10,base.g-base.b));      // white frost lies on what grows
#endif
#if !defined(AIRY)&&!defined(YOUNG)
    if(TILE(5).z>0.0)base=moonOf(base,normalize(up*turn),TILE(5).z);      // the Moon of another age
#endif
    float grain=1.0,open=1.0,sky=1.0,shade=1.0;
#ifdef AIRY
    { float away=length(v_pos)*g_offset.w,gone=SHADE_STARK?0.0:smoothstep(2.5e5,4e5,away); if(gone<1.0)shade=mix(sunShadeOff(v_pos,up,0.1),1.0,gone); }      // SunShade::kAirTop: under an air the shadows of mountains go before their maps do
#else
    shade=sunShadeOff(v_pos,up,0.1);
#endif
    if(TILE(5).y>0.5)sky=min(form.w*2.008,1.0);       // no sea: cracks and the feet of slabs see less of the sky
#ifdef NEAR
    // What lies there, down to single grains.
    float rough=0.92,ever=look.a,deep=form.z;      // ever: the snow that stays all year, that of glaciers
#ifndef VOID
    look.a=max(look.a,white); kind.rba*=1.0-white; deep*=1.0-white;
#endif
#if defined(FROST)&&!defined(AIRY)
    if(g_misc.z>0.3&&max(kind.g,look.a)>0.004)crustParts(g_place.xyz+v_pos*g_offset.w*g_offset.w*turn,length(fwidth(v_pos))*g_offset.w,look.a,kind.g,base);
#endif
#ifndef VOID
    // turn carries 1 / metres per scene unit for vertices. Slopes and directions in
    // uneven, snowSkin and snowPrints need just its rotation, even at a changing near plane.
    { float px=max(length(dFdx(v_pos)),length(dFdy(v_pos)))*g_offset.w,loose=clamp(1.0-kind.b-look.a-kind.g,0.0,1.0)*(1.0-0.65*kind.r)*(1.0-0.5*kind.a)*(1.0-reef);
      if(px<0.12&&loose>0.02&&TILE(5).y<1.5) uneven(g_cliff.xyz+v_pos*g_offset.w*g_offset.w*turn,landBlock(turn),turn*g_offset.w,up,px,loose,n,shade,sky); }
#endif
#ifdef MC_REEF
    mcReef=reef;
#endif
    mcLie=stands; mcSunny=shade; mcSea=v_sea; mcSpread=clamp((form.x+form.y-1.0)*3.0,-1.0,1.0);
#if !defined(ICE_LEAN)||defined(MC_GRAINS)
    vec2 broad=(textureLod(tex1,vec3(v_uv,TILE(5).w*3.0+0.0),4.5).xy*(255.0/254.0)*2.0-1.0)*g_across.w; mcSlope=a*broad.x+b*broad.y+up*sqrt(max(0.05,1.0-dot(broad,broad)));
#endif
#ifndef VOID
    mcWall=exposedRock*(1.0-clamp(look.a+kind.g+max(kind.r+kind.b-1.0,0.0),0.0,1.0));
#endif
    float sandy=kind.r;
#if defined(WET)&&!defined(VOID)
    // What is left over says how thick the sea is, and as ground it was nothing at all, smooth to the last grain. Where the waves reach it, it is sand in ridges, below that mostly mud.
    bool drowned=v_sea>0.0&&lake<0.02&&TILE(5).y<0.5; if(drowned)sandy+=clamp(1.0-kind.r-kind.g-kind.b-kind.a-reef,0.0,1.0)*mix(0.3,1.0,smoothstep(14.0,2.0,v_sea));
#endif
    macroGround(v_pos,up,vec4(sandy,kind.b,look.a,kind.g),vec2(kind.a,deep),base,n,rough,open,grain);
#if defined(WET)&&!defined(VOID)
    if(lake<.02&&TILE(5).y<.5&&v_sea> -2.&&v_sea<.3&&washE.w>0.) {
        vec2 wet=traceOfSurf(v_pos*g_offset.w*turn*g_offset.w,-v_sea)*(1.-smoothstep(.0,.30,v_sea));
        float bare=1.-clamp(max(look.a,white)+kind.g+max(kind.r+kind.b-1.,0.),0.,1.);
        float stone=wet.x*exposedRock*bare;
        float sand=wet.y*(1.-exposedRock)*smoothstep(.10,.60,sandy-kind.b)*bare;
        base*=1.-.44*stone-.39*sand;
        rough=mix(rough,min(rough,.40),stone);
        rough=mix(rough,min(rough,.51),sand);
    }
    if(drowned){ float moves=smoothstep(14.0,3.0,v_sea)*smoothstep(0.05,0.4,v_sea)*smoothstep(0.25,0.7,sandy-kind.b); highp vec3 way=v_pos*g_offset.w; if(moves>0.0){ vec3 own=normalize(n*turn); seaSand(g_place.xyz+way*g_offset.w*turn,normalize(up*turn),max(length(dFdx(way)),length(dFdy(way))),moves,base,own); n=normalize(turn*own); } }
#endif
#ifdef FROST
    vec3 way=v_pos*g_offset.w,ice=g_place.xyz+way*g_offset.w*turn;
    float frost=max(kind.g,ever); iceFrom=landBlock(turn)*64+ivec3(round((g_cliff.xyz-g_place.xyz)/64.0)); iceEndless=1;
#ifdef AIRY
    const bool crust=false;
#else
    bool crust=g_misc.z>0.3&&frost>0.02;
    if(crust){crustSurface(ice,up,v,max(length(dFdx(way)),length(dFdy(way))),ever,kind.g,n,base,rough);grain=mix(grain,1.0,0.25*ever);}
#endif
#ifndef VOID
    if(!crust&&frost>0.02)iceSurface(ice,up,max(length(dFdx(way)),length(dFdy(way))),form.w>0.5?-v_sea:1e6,ever,kind.g,n,base,rough);
#endif
#endif
#ifndef VOID
    float snowOpen=1.0,snowMuch=0.0;
#ifdef FROST
    if(!crust)
#endif
    snowMuch=g_season.x>1.5?ever:look.a;      // the winter frost of Mars is a thin film: it has no drifts
    if(snowMuch>0.25)snowOpen=snowSkin(g_place.xyz+v_pos*g_offset.w*g_offset.w*turn,g_cliff.xyz+v_pos*g_offset.w*g_offset.w*turn,landBlock(turn),turn*g_offset.w,up,snowMuch,length(fwidth(v_pos))*g_offset.w*0.7,base,n,rough);
#endif
#endif
    open*=sky*footShade(v_pos*g_offset.w,up);
#if defined(NEAR)&&!defined(VOID)
    open*=snowOpen;
#endif
#if defined(NEAR)&&!defined(VOID)
    // Bare ground that gives way: no rock, no ice, no water, less under a sod.
    float treads=(1.0-smoothstep(0.35,0.75,kind.b))*(1.0-smoothstep(0.02,0.1,max(kind.g,ever)))*(1.0-0.6*kind.a)*step(v_sea,0.0);
    if(snowMuch>0.25||treads>0.02){ vec3 way=v_pos*g_offset.w,upB=normalize(up*turn); snowPrints(g_place.xyz+way*g_offset.w*turn,upB,g_cliff.w+dot(way,normalize(aEye.xyz))+0.5*dot(way,way)/g_centre.w,turn*g_offset.w,v,aTo.xyz,snowMuch,treads,length(fwidth(v_pos))*g_offset.w*0.7,base,n,rough,open,shade); }
#endif
    float nl=max(dot(n,aTo.xyz),0.0),nv=max(dot(n,v),0.0);
    // Dust without air throws light back the way it came, soil under a sky is nearer to Lambert.
    float disk=mix(nl,2.0*nl/(nl+nv+0.05),g_misc.z)*smoothstep(-0.02,0.05,dot(up,aTo.xyz));
    shade*=grain;
    vec3 c=base*(v_sun*disk*shade+v_sky*airOn(dot(n,up),v_sun,v_sky,dot(up,aTo.xyz))*open);
#ifdef SUNS
    c+=base*(moreLight(v_pos,n,up,v,g_misc.z,0.1,grain)+thrown(base,n,up,aTo.xyz,v_sun)*open);
#endif
#if defined(NEAR)&&defined(FROST)
#ifndef AIRY
    if(crust)c+=crustLight(ice,n,up,v,aTo.xyz,v_sun*sunShade(v_pos,up)*smoothstep(-0.02,0.05,dot(up,aTo.xyz)),base,ever,kind.g,length(way));
#endif
#ifndef VOID
    if(!crust&&frost>0.02)c+=iceLight(ice,n,v,aTo.xyz,v_sun*shade*smoothstep(-0.02,0.05,dot(up,aTo.xyz)),v_sky,kind.g,length(way))*smoothstep(0.02,0.3,frost);
#endif
#endif
#if defined(NEAR)&&!defined(VOID)&&!defined(SNOW_LEAN)
    if(snowMuch>0.3)c+=v_sun*shade*9.0*snowSpark(g_place.xyz+v_pos*g_offset.w*g_offset.w*turn,n,v,aTo.xyz,snowMuch,length(fwidth(v_pos))*g_offset.w*0.7);
#endif
#ifndef VOID
    if(aLife.x>0.0) { float far=lifeFar(),mu=dot(up,aTo.xyz); vec3 own=vec3(0.0); if(far<1.0)own=lifeGround(g_place.xyz+v_pos*g_offset.w*g_offset.w*turn,g_cliff.xyz+v_pos*g_offset.w*g_offset.w*turn,landBlock(turn),kind.a*step(kind.g,0.02),form.z,form.z*max(max(smoothstep(g_far.x,g_far.y,length(v_pos)*g_offset.w),1.0-g_far.w)*step(0.001,g_leaf.a),smoothstep(60.0,400.0,length(fwidth(v_pos))*g_offset.w)),patches()*2.0,length(fwidth(v_pos))*g_offset.w,dot(up,aTo.xyz))*(1.0-far);
        if(far>0.0)own+=far*lifeWoods(normalize(v_up*mat3(g_turn[0].xyz,g_turn[1].xyz,g_turn[2].xyz))*aSize.x,form.z,length(fwidth(v_pos))*g_offset.w,mu); c+=own*(1.0-white); }
#endif
    if(g_misc.z>0.3)c+=base*v_sun*0.16*dot(base,vec3(0.3,0.59,0.11))*max(dot(up,aTo.xyz),0.0);     // no sky here: a shadow is lit by the ground around it
#ifndef SUNS
    else c+=base*base*v_sun*(0.5-0.5*dot(n,up))*max(dot(up,aTo.xyz),0.0);       // under a sky a slope is: as much of the lit land as it sees of it. Without that a shadow on a steep wall was black
#endif
    // and in a trough by the other wall, which faces the star: so it comes from the side away from it
    if(g_misc.z>0.3&&sky<0.99){float high=dot(up,aTo.xyz);vec3 to=normalize(up*0.7-(aTo.xyz-up*high));c+=base*v_sun*2.6*dot(base,vec3(0.3,0.59,0.11))*sky*(1.0-sky)*smoothstep(-0.03,0.25,high)*(0.12+max(dot(n,to)+0.25,0.0)*0.8)*(1.0-0.85*min(shade*max(dot(n,aTo.xyz),0.0)*1.6,1.0));}
#if defined(NEAR)&&!defined(VOID)
    // Glass, wet mud, polished rock: the sun in it and the sky at a slant.
    float shine=1.0-smoothstep(0.35,0.70,rough);
#ifdef FROST
    if(crust)shine=0.0;
#endif
    if(shine>0.0&&v_sea<0.0)c+=shine*open*(glint(n,v,max(rough,0.25))*shade+v_sky*(0.03+0.6*pow(1.0-max(dot(n,v),0.0),5.0)));
#endif
#ifndef LAMPLESS
    if(aTorch.x>0.0)c+=base*torchOn(v_pos,n,up,g_offset.w)*open;
#endif
#ifndef VOID
    meltLight(thaw,up,n,v,shade,c);
#endif
#ifdef WET
    if(g_misc.y>0.5) {
        float sea=smoothstep(0.5,0.53,form.w+0.012),below=max(v_sea,0.0);
        if(sea>0.0) {
        float nv0=max(dot(up,v),0.02),f=0.02+0.6*pow(1.0-nv0,5.0);
        vec3 deep=mix(vec3(0.0035,0.013,0.031),vec3(0.02,0.075,0.085),exp(-below*0.035));
        vec3 w=deep*(v_sun*max(dot(up,aTo.xyz),0.0)+v_sky)+v_sky*f*0.8+glint(up,v,0.36)*shade;
#ifdef SUNS
        w+=deep*moreLight(v_pos,up,up,v,0.0,0.1,1.0)+moreShine(v_pos,up,v,0.36);
#endif
#ifndef LAMPLESS
        w+=deep*torchOn(v_pos,up,up,g_offset.w)+torchShine(v_pos*g_offset.w,up,60.0);
#endif
        c=mix(c,w,sea*step(lake,0.5));
        }
    }
#endif

#ifdef WET
    if(lake>0.4) {
        // Once snow stays on the land a still lake lies under ice.
        float px=length(fwidth(v_pos))*g_offset.w,foam=0.0,lost=0.004,held=0.0,over=dot(up,aTo.xyz); vec3 wave=up,body=look.rgb*look.rgb,lit=v_sun*max(over,0.0)*shade+v_sky;
#ifndef VOID
        vec3 at=g_place.xyz+v_pos*g_offset.w*g_offset.w*turn; float swift=bedSeen>0.002?smoothstep(0.03,0.55,length(runs)):0.0;
        // Squalls on a lake, from fifty metres to a kilometre: dull streaks where they press on the water and a mirror between them, all that is left of the waves from afar.
        vec3 far=(g_cliff.xyz+v_pos*g_offset.w*g_offset.w*turn-vec3(8.0*g_place.w,0.0,0.0))*0.001953125; vec4 blow=smoothstep(vec4(256.0,64.0,16.0,4.0),vec4(64.0,16.0,4.0,1.0),vec4(px));
        float wind=clamp(0.72+0.62*(0.9*yearNoise(far,8)*blow.x+0.8*yearNoise(far*4.0,32)*blow.y+0.55*yearNoise(far*16.0,128)*blow.z),0.30,1.4); lost=mix(0.0075*wind*wind,0.012,swift);
#if !defined(ICE_LEAN)||defined(NEAR)
        if(px<2.5) {
            // Its lattice comes again after 64 m, and on a wide lake the copies would stand in rows: every one is pushed aside in its own way.
            vec3 far=(g_cliff.xyz+v_pos*g_offset.w*g_offset.w*turn)*0.015625,torn=vec3(yearNoise(far,64),yearNoise(far.yzx+17.0,64),0.0); torn.z=torn.x-torn.y; at+=torn*22.0;
            float before=lost; vec4 s=freshWaves(at,(a*runs.x+b*runs.y)*1.7*g_offset.w*turn,swift,breaks,wind,px,g_place.w,lost); lost=mix(before,lost,smoothstep(2.5,1.5,px)); vec3 slope=turn*s.xyz*g_offset.w; foam=s.w;
            wave=normalize(up-(slope-up*dot(slope,up)));
        }
#endif
        held=g_season.x>0.5&&g_season.x<1.5?smoothstep(0.45,0.60,v_season.x)*freezes:0.0;
        float nw=max(dot(wave,v),0.02),steep=sqrt(lost),fw=0.02+0.98*pow(1.0-nw,5.0*exp(-2.69*steep))/(1.0+22.7*steep*sqrt(steep)),deep=1e3,skin=1.0; vec3 own=kFreshOwn; float peat=g_beds.w<0.5?smoothstep(0.08,0.35,g_beds.z):0.0;
        if(bedSeen>0.002) {
            // Beside the bank a texel of the water and one of the land are mixed: there it is as deep as the edge is far.
            deep=-1.1*log(clamp((bedSeen*255.0-1.0)/254.0,0.0025,1.0))*smoothstep(0.5,0.70,lake); skin=smoothstep(0.0,0.05,deep);
            own=mix(kFreshOwn,kFreshDeep,smoothstep(3.0,6.0,deep)*(1.0-swift));
            // Silt takes every colour alike and gives back its own: one place shows its stones, the next one is opaque. After rain there is more of it.
#ifndef ICE_LEAN
            murk=min(murk*(1.0+0.9*aFall.y),1.0);
#endif
            vec3 lose=mix(kFreshLost,vec3(0.36,0.33,0.40),smoothstep(0.0,0.35,murk))*exp(2.3*murk); peat*=(1.0-smoothstep(0.03,0.2,swift))*smoothstep(3.2,1.7,deep); lose=mix(lose,kPeatLost*exp(murk),peat); own=mix(own,kPeatOwn,peat); own=mix(own,kFreshSilt,1.0-exp(-3.0*murk));
            float down=sqrt(1.0-(1.0-nw*nw)*0.565),in_=sqrt(1.0-(1.0-min(over*over,1.0))*0.565); vec3 bed=body,sun=v_sun*max(over,0.0)*shade;
#ifdef NEAR
            if(deep<5.0) {
                vec3 flat_=v-up*dot(v,up); vec3 under=v_pos*g_offset.w-flat_*0.75/down*deep-(wave-up*dot(wave,up))*0.30*deep;       // where the bent ray meets the bed
                vec3 on=g_place.xyz+under*g_offset.w*turn; bed=freshBed(on,normalize(up*turn),bed,px/max(nw,0.3)*0.6);
#ifndef ICE_LEAN
                float net=smoothstep(0.35,0.08,px)*smoothstep(0.02,0.25,deep)*smoothstep(6.0,1.5,deep); vec3 t=vec3(1.0,-1.0,1.0)*g_place.w;
                if(net>0.0&&shade>0.02){ float m=abs(cragFold(on*2.0+t*0.25,128).x)+0.7*abs(cragFold(on*4.0-t.zxy*0.5,256).x); sun*=mix(1.0,0.62+1.5*exp(-m*7.0),net); }
#endif
            }
#endif
            vec3 left=exp(-lose*deep/down),far=exp(-lose*deep/max(in_,0.7));
            body=bed*left*(sun*far+v_sky*sqrt(far))+own*(1.0-left*far)*lit;
        } else body=mix(body,kFreshSilt,0.8*(1.0-exp(-2.0*murk)))*lit;
        // The sky where the wave throws the look, and low over the far bank the land itself.
        vec3 to=reflect(-v,wave); float rise=dot(to,up); to=normalize(to-up*min(rise,0.0)*1.8+up*0.02);
        // The bank is of one tone everywhere: what the pictures of a tile say of the land around ends with the tile, and a straight line stood on the water there.
        float bank=smoothstep(0.16,0.02,abs(rise))*0.30*smoothstep(3.0,0.6,px);
        vec3 sky_=mix(freshSky(to,up),mix(vec3(0.10,0.095,0.075),vec3(0.7),min(white,1.0))*lit*0.45,bank);
        float rough_=sqrt(sqrt(2.0*lost+0.0006));
#ifdef ROUND_ON
        // At hand the horizon in the mirror follows the actual bank and cloud cover.
        // Rapids and unresolved ripples break it up. From farther away keep the
        // atmospheric reflection: the near bank is no longer the one at the pixel.
        float distance_=length(v_pos)*g_offset.w;
        float blur_=max(rough_+swift*.12+breaks*.24,.3+.5*smoothstep(120.,1400.,distance_));
        sky_=airRound(to,blur_,sky_);
#endif
        fw*=mix(0.25,1.0,skin); vec3 w=body*(1.0-fw)+sky_*fw+glint(wave,v,rough_)*shade*skin;
        vec3 glow=deep<900.0?own:look.rgb*look.rgb;
#else
        vec3 w=body*lit*0.98+v_sky*0.05,glow=body; const float rough_=0.3;
#endif
#ifdef SUNS
        w+=glow*moreLight(v_pos,up,up,v,0.0,0.1,1.0)+moreShine(v_pos,wave,v,rough_);
#endif
#ifndef LAMPLESS
        w+=glow*torchOn(v_pos,up,up,g_offset.w)+torchShine(v_pos*g_offset.w,up,60.0);
#endif
        if(breaks>0.0){float much=smoothstep(0.55,1.0,breaks+0.30+0.55*foam);w=mix(w,vec3(0.62,0.66,0.67)*lit,much*0.85);}
        c=mix(c,w,smoothstep(0.46,0.54,lake)*(1.0-held));
    }
#endif
    c=c*v_left+v_haze;
    // One number out of its range and the smoothing spreads a black field over the tile: matte ground instead. Asked by the bits, for drivers count on there being no such numbers.
    if(any(equal(floatBitsToUint(c)&uvec3(0x7f800000u),uvec3(0x7f800000u))))c=raw*(v_sun*max(dot(up,aTo.xyz),0.0)+v_sky)*v_left+v_haze;
    o_color=vec4(rtsEncodeScene(c),1.0);
}