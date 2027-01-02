#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
#define AIVERSE_HDR 0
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
uniform sampler2D tex1,tex2,tex3;
#define AIR_TRANS tex1
#define AIR_MULTI tex2
#define AIR_SKY tex3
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
uniform highp sampler2D tex4; uniform highp sampler2D tex5;
#define TOWN_HEIGHTS tex4
#define TOWN_PROBES tex5

layout(std140) uniform U4 { vec4 wX,wY,wZ,wMap,wTall,wGrid[2],wSize,wMore,wLamp[16],wTint; };
// The town's own axes; the last numbers are the eye in them.
vec3 townAt(vec3 m){ return vec3(dot(wX.xyz,m)+wX.w,dot(wY.xyz,m)+wY.w,dot(wZ.xyz,m)+wZ.w); }
vec3 townWay(vec3 n){ return vec3(dot(wX.xyz,n),dot(wY.xyz,n),dot(wZ.xyz,n)); }
// How well the map knows the place: 0 far from the eye.
float townKnown(vec3 q){ vec2 e=abs(q.xz-wMap.xy)/wMap.z; return wMap.w*smoothstep(.97,.80,max(e.x,e.y)); }
float townRoof(vec2 p){ vec2 u=(p-wMap.xy)/wMap.z*.5+.5; float z=textureLod(TOWN_HEIGHTS,u,0.).r; return z>=1.?-1e4:mix(wTall.y,wTall.x,z); }
float townNoise(vec2 p){ p+=5.588238*wMore.x; return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
// The light of an even sky on a surface among houses, 1: level ground in an open field. Six slices of the sky, in each the horizon.
// No roof of the map is above `top`: where the horizon already stands higher than such a roof would, the rest of the way changes nothing.
float townSky(vec3 q,vec3 n,float j){ float sum=0., B=n.y; q+=n*.45; vec2 nh=n.xz; float top=max(wTall.x,wTall.y)-q.y;
  for(int i=0;i<6;i++){ float a=(float(i)+j)*1.0471976; vec2 d=vec2(cos(a),sin(a)); float A=dot(d,nh); if(A<=0.&&B<.02) continue;
    float rise=0., r=1.1+.6*fract(j*7.+float(i)*.618); for(int k=0;k<6;k++){ if(top<=rise*r) break; rise=max(rise,(townRoof(q.xz+d*r)-q.y)/r); r*=2.05; }
    float h=atan(rise); if(A<0.) h=max(h,atan(-A/B)); else if(B<0.) { float top=atan(A/-B); if(h>=top) continue; sum+=A*((top-h)*.5+(sin(2.*top)-sin(2.*h))*.25)+B*(cos(h)*cos(h)-cos(top)*cos(top))*.5; continue; }
    float c=cos(h); sum+=max(A*((1.5707963-h)*.5-sin(2.*h)*.25)+B*c*c*.5,0.); }
  return sum/3.; }
// Is there a house on the way in this direction: 1 free, for the sun where its own map ends and for what a pane mirrors.
float townFree(vec3 q,vec3 d,float j,float far){ float l=max(length(d.xz),1e-3), t=1.5+j*1.2, s=1.; for(int k=0;k<14;k++){ vec3 p=q+d/l*t; if(t>far||(d.y>=0.&&p.y>=max(wTall.x,wTall.y))) break; float over=p.y-townRoof(p.xz); s=min(s,clamp(over/(.25+t*.010)+1.,0.,1.)); if(s<=0.) return 0.; t*=1.32; t+=.4; } return s; }
// The light sent back by walls and streets, for a white surface; w: how far the probes know the place. First the fine lattice, then the wide one.
vec4 townProbes(int l,vec3 q,vec3 n){ vec4 g=wGrid[l]; if(g.w<=0.) return vec4(0.); vec3 p=(q+n*.25/g.w-g.xyz)*g.w-.5, size=wSize.xyz; vec3 e=min(p,size-1.-p); float known=smoothstep(-.5,1.5,min(e.x,e.z))*smoothstep(-1.,.0,e.y+.5); if(known<=0.) return vec4(0.);
  p=clamp(p,vec3(0.),size-1.001); ivec3 b=ivec3(floor(p)); vec3 f=p-vec3(b), sum=vec3(0.); float all=0.;
  for(int i=0;i<8;i++){ ivec3 o=ivec3(i&1,(i>>1)&1,i>>2), c=b+o; vec3 w3=mix(1.-f,f,vec3(o)); float w=w3.x*w3.y*w3.z; vec3 to=(vec3(c)+.5)/g.w+g.xyz-q; float face=dot(normalize(to),n)*.5+.5; w*=face*face+.02;
    ivec2 at=ivec2(c.x*2,c.y+int(size.y)*(c.z+l*int(size.z))); vec4 a=texelFetch(TOWN_PROBES,at,0); w*=a.a; if(w<=1e-5) continue; vec3 way=texelFetch(TOWN_PROBES,at+ivec2(1,0),0).xyz; sum+=a.rgb*max(1.+dot(way,n),0.)*w; all+=w; }
  return vec4(sum/max(all,1e-4),known*smoothstep(0.,.02,all)); }
// The engine follows a ray to one wall; what goes on from there to the next is 0.4 of it, as light as the walls of a town are.
vec4 townBounce(vec3 q,vec3 n){ vec4 a=townProbes(0,q,n); if(a.a<.99){ vec4 b=townProbes(1,q,n); float w=b.a*(1.-a.a), all=a.a+w; a=vec4((a.rgb*a.a+b.rgb*w)/max(all,1e-4),all); } a.rgb*=1.4; a.a*=wSize.w; return a; }
// The street lamps on a wall.
vec3 townLamps(vec3 q,vec3 n){ if(wTint.w<=0.) return vec3(0.); float s=0.; for(int i=0;i<16;i++){ if(wLamp[i].w<.5) break; vec3 d=wLamp[i].xyz-q; float l2=dot(d,d); if(l2>676.) continue; vec3 l=d/sqrt(l2); float f=1.-l2/676.; s+=max(dot(l,n),0.)*f*f/(9.+l2)*clamp((l.y+.05)/.30,0.,1.); } return wTint.rgb*wTint.w*72.*s; }

layout(std140) uniform U3 { vec4 sUp, sMore, sLook, sCar[24]; };
// The lamps of the nearest cars: two cones cut off flat a little below the horizon in front, two red ones behind. p: metres from the eye.
#ifndef LEAN
vec3 carLight(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<12;++i){ vec4 a=sCar[2*i], b=sCar[2*i+1]; if(a.w<.5) break; vec3 v=p-a.xyz; float x=dot(v,b.xyz); vec3 side=cross(sUp.xyz,b.xyz);
    if(x>.05){ if(x<60.) for(int k=-1;k<2;k+=2){ vec3 w=v-side*(float(k)*.62); float y=dot(w,side)/x, z=dot(w,sUp.xyz)/x, l2=dot(w,w); float beam=exp(-y*y*5.5)*smoothstep(.03,-.03,z)*(.18+.82*exp(-(z+.05)*(z+.05)*90.)); s+=vec3(1.,.93,.80)*620.*beam*max(-dot(n,w),0.)/(sqrt(l2)*(l2+.6))*smoothstep(60.,35.,x); } }
    else { x=-x-b.w; vec3 w=v+b.xyz*b.w; float l2=dot(w,w); if(x>-.4&&l2<144.) s+=vec3(1.,.035,.015)*(a.w>1.5?1.1:.32)*max(-dot(n,w)+.06,0.)/(sqrt(l2)*(l2+.35))*smoothstep(-.4,.4,x)*(1.-l2/144.); } } return s; }
#endif
float nightAt(float mu){ return darkAt(smoothstep(.05,-.07,mu)); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float grain(vec2 p,float wrap){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec2 a=mod(i,wrap),b=mod(i+1.,wrap); vec4 X=fract(vec4(a.x,b.x,a.x,b.x)*.1031), Y=fract(vec4(a.yy,b.yy)*.1031), d=X*(Y+33.33)+Y*(X+33.33)+X*(X+33.33); d=fract((X+d+(Y+d))*(X+d)); vec2 m=mix(d.xz,d.yw,f.x); return mix(m.x,m.y,f.y); }      // the four corners at once, the numbers of hash()
float rafts(vec3 p){ float z=floor(p.z), f=p.z-z; return mix(grain(p.xy+z*17.,512.),grain(p.xy+z*17.+17.,512.),f*f*(3.-2.*f)); }      // the same in space
#define FAR 8000.
#define PLAIN 3000.
#define FINE_FROM 260.
#define FINE_TO 430.

layout(std140) uniform U0 { vec4 hTurn[3]; vec4 hOffset; vec4 hUp; mat4 hClip; };
// A house rises out of its own roof on the street sheet while it is still smaller than a pixel or two, and the small ones
// where the mesh that has them begins. Far off the true roof is the flat one of the lighter mesh.
vec3 risen(vec3 p,vec4 normal,vec4 form,float deep,out float tall){
  vec3 s=hOffset.xyz+mat3(hTurn[0].xyz,hTurn[1].xyz,hTurn[2].xyz)*p; float dist=length(s)*hOffset.w, real=(form.x+form.y*256.)*.1; tall=real;
  if(normal.w<2.5) tall+=fract(deep)*16.*smoothstep(FINE_FROM,FINE_TO,dist); else if(normal.w>15.5) tall-=deep*smoothstep(FINE_FROM,FINE_TO,dist);
  float k=smoothstep(.5,2.,tall/(dist*hUp.w))*smoothstep(FAR,FAR*.6875,dist); if(mod(form.w,16.)>7.5) k=min(k,smoothstep(PLAIN,PLAIN*.633,dist));
  return s+hUp.xyz*(tall*k-real)/hOffset.w; }
#define PAVE
#define MC_STEPS 3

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

// Value noise whose cells fit a block, and its slope. The four corners are asked at once, the numbers are those of mcDice().
vec3 pvWave(ivec2 b,vec2 p,float size,uint k){ int m=int(8./size+.5); vec2 q=p*float(m)/8.,c=floor(q),f=q-c,u=f*f*(3.-2.*f),d=6.*f*(1.-f)*float(m)/8.; ivec2 a=b*m+ivec2(c);
  uvec4 h=(uvec4(a.x,a.x+1,a.x,a.x+1)*0x9E3779B1u)^(uvec4(a.y,a.y,a.y+1,a.y+1)*0x85EBCA77u+k); h^=h>>15; h*=0x2C1B3C6Du; h^=h>>12; h*=0x297A2D39u; h^=h>>15; vec4 e=vec4(h>>8)/16777215.;
  return vec3(mix(mix(e.x,e.y,u.x),mix(e.z,e.w,u.x),u.y),mix(e.y-e.x,e.w-e.z,u.y)*d.x,mix(e.z-e.x,e.w-e.y,u.x)*d.y); }
// The nearest of points strewn one a cell: its number, how far the border to the next one is (metres), and the way to the point.
vec4 pvCell(ivec2 b,vec2 p,float size,uint k,out uvec2 id){ int m=int(8./size+.5); float s=8./float(m); vec2 q=p/s,c=floor(q),f=q-c; ivec2 a=b*m+ivec2(c); float d1=9.,d2=9.; vec2 w1=vec2(0),w2=w1; id=uvec2(0);
  int nine=p.x<1e6?9:0;      // always 9, but no compiler knows: one copy of the neighbours in the program, not nine
  for(int i=0;i<nine;i++){ ivec2 at=ivec2(i%3-1,i/3-1); uvec2 h=mcDice(a+at,k); vec2 o=vec2(at)+.12+.76*mcBytes(h.y).xy-f; float d=dot(o,o); if(d<d1){ d2=d1; w2=w1; d1=d; w1=o; id=h; } else if(d<d2){ d2=d; w2=o; } }
  return vec4(w1*s,dot(.5*(w1+w2),normalize(w2-w1+1e-5))*s,sqrt(d1)); }
// Rock of the stones: granite and gneiss, basalt, reddish porphyry, pale quartzite and limestone.
vec3 pvRock(vec4 e){ vec3 c=e.x<.42?mix(vec3(.20,.195,.185),vec3(.34,.33,.31),e.y):e.x<.66?mix(vec3(.055,.058,.062),vec3(.11,.11,.108),e.y):e.x<.80?mix(vec3(.20,.125,.095),vec3(.33,.20,.15),e.y):mix(vec3(.38,.36,.32),vec3(.58,.56,.51),e.y); return c; }
// Crystals of granite, millimetres across. Returns colour and how smooth each is; slope: of its broken face.
vec4 pvGranite(ivec2 b,vec2 p,float px,uint k,out vec2 slope){ uvec2 id,fine; vec2 warp=pvWave(b,p,.0024,k+1u).yz*3.5e-7+pvWave(b,p,.0008,k+4u).yz*4e-8; vec4 c=pvCell(b,p+warp,.0052,k,id),s=pvCell(b,p+warp*1.4,.0019,k+2u,fine); vec4 e=mcBytes(id.x),g=mcBytes(fine.x); float in_=smoothstep(.0011,.0021,.0052/px),sm=smoothstep(.9,2.4,.0021/px);
  vec3 a=e.x<.38?vec3(.23,.226,.22)*(.75+.5*e.y):e.x<.95?mix(vec3(.46,.44,.41),vec3(.45,.34,.28),step(.70,e.y))*(.85+.3*e.z):vec3(.05,.049,.05); float smooth_=e.x<.38?.55:e.x<.95?.35:.75; a*=mix(1.,.80+.4*g.y,sm);
  if(g.x<.15){ a=mix(a,vec3(.03,.029,.031),sm); smooth_=mix(smooth_,.8,sm); }                       // flakes of mica between the larger ones
  a*=.90+.20*pvWave(b,p,.0004,k+3u).x*smoothstep(.0002,.0001,px); a*=1.-.16*smoothstep(.00012+px*.5,0.,c.z);
  slope=(e.zw-.5)*.34+(g.zw-.5)*.16*sm; return vec4(mix(vec3(.40,.37,.34),a,smoothstep(.9,2.2,.0052/px)),smooth_); }

void paveMacro(int stuff,vec2 p,ivec2 b,float px,vec3 v,vec3 sun,float wet,inout vec3 alb,inout vec3 n,inout float rough,inout float sky,inout float lit){
  if(stuff<1||stuff>8||px>.004) return; float near=1.-smoothstep(.0014,.004,px); uint key=1301u+uint(stuff)*97u; vec3 w=normalize(vec3(v.xy,max(v.z,.16))), l=normalize(vec3(sun.xy,max(sun.z,.2))); float low=dot(alb,vec3(.3,.59,.11));
  float fine=smoothstep(1.2,3.,.0006/px), dust=smoothstep(.0006,.00012,px); vec3 a=alb,h=vec3(0,0,1); float r=.9,o=1.,s=1.,water=0.;
  bool road=stuff==1||stuff==5,wall=stuff==8,cast_=stuff==2||stuff==3; vec3 wide=vec3(0),mid=wide,sk=wide,gr=wide;
  if(road||cast_||stuff>6){ vec4 size=road?vec4(.05,.0125,1.,1.):cast_?vec4(.1,.017,.0014,.00035):wall?vec4(.05,.0060,.0016,.0004):vec4(.03,.004,.0014,.00035);
    wide=pvWave(b,p,size.x,key); mid=pvWave(b,stuff==7?p*vec2(.25,1.):p,size.y,key+1u); if(!road){ sk=pvWave(b,p,size.z,key+2u); gr=pvWave(b,p,size.w,key+3u); } }
  float open=0.; if(cast_){ float bare_=stuff==3?.42:.10; open=smoothstep(.62-bare_*.35,.78-bare_*.30,wide.x*.45+mid.x*.40+sk.x*.15); }
  if(wall) h=normalize(vec3(-(mid.yz*.0010+sk.yz*.00040+gr.yz*.00005*dust),1.));
  // Every pile of grains is walked by one place in the program, round after round, and what a pile needs to know of the one before is worked out in between. Written out one after another
  // they were ten copies of a long function: Direct3D's compiler took over a minute for them. The number of rounds is not known to it, so it leaves them a loop.
  //   0, 1  what the eye meets: the large and the middle stones of a road, or the one kind of the other stuffs     2  sand between the stones     3  beads on paint     4, 5  0 and 1 again on the way to the star
  McHit hit=McHit((road?-.0016+.0010*(mid.x-.5)+.0006*(wide.x-.5):wall?-.0004+.0005*(sk.x-.5):0.)/w.z,vec3(0,0,1),uvec2(0),0.,0.), met=hit;
  float was=hit.t, far=road?.03:wall?.02:.01, from=-far, top=.0004+.0008*(wide.x-.5), grey=.080; vec3 at=vec3(p,0), eye=at, ray=w; bool stone=false, bead=false, beads=false; vec3 white=vec3(0);
  int rounds=road?(sun.z>.02?6:4):wall?(px<.0011?5:0):(cast_||stuff==7)&&fine>0.?1:0;
  for(int j=0;j<=rounds;j++){
    if(road){
      if(j==2){ hit=met; stone=hit.t>was; at=vec3(p,0)+w*hit.t; if(stone&&at.z>top){ at=vec3(p,0)+w*(top/w.z); hit.n=normalize(mix(hit.n,vec3(0,0,1),.85)); hit.t=top/w.z; } }      // stones rolled by wheels are cut level: what stood out of the road is gone, a polished face is left
      if(j==3){
        // Asphalt: crushed stone up to 11 mm in bitumen, worn level by wheels. The bitumen has sunk between the stones and holds sand.
        float worn=smoothstep(.30,.62,pvWave(b,p,.8,key+2u).x*.6+wide.x*.4); vec4 e=mcBytes(hit.id.y*0x9E3779B1u^hit.id.x); vec3 grit=pvWave(b,at.xy,.0005,key+6u),big=pvWave(b,at.xy,.002,key+7u); vec3 tar=vec3(.030,.029,.028)*(.8+.5*mid.x);
        if(stone){ vec3 rock=mix(pvRock(e),vec3(.165,.160,.150)*(.62+.76*e.w),.62); uvec2 id;      // most of it comes from one quarry
          vec4 c=pvCell(b,at.xy,.0009,key+8u,id); rock*=mix(1.,.74+.5*mcBytes(id.x).x,smoothstep(.0008,.0003,px)*.8); float skin=smoothstep(.10,.55,(1.-worn)*.55+(big.x-.5)*.9+(e.z-.5)*.7+smoothstep(.2,-.9,at.z*1000.)*.55); a=mix(rock,tar*1.25,skin); h=normalize(hit.n+vec3((grit.yz*.00010+big.yz*.00022)*(1.-.5*worn),0.)); r=mix(.72,.60,skin); }
        else if(met.t>hit.t){ vec4 g=mcBytes(met.id.y); a=mix(tar,mix(vec3(.17,.155,.13),vec3(.42,.39,.34),g.x*g.x),fine*(.25+.75*step(.35,g.y))); h=normalize(mix(vec3(0,0,1),met.n,fine)); hit=met; at=vec3(p,0)+w*met.t; r=.85; }
        else { a=mix(tar,vec3(.13,.115,.095),.28*smoothstep(.35,.8,wide.x)); h=normalize(vec3(-(mid.yz*.0009+grit.yz*.00006)*vec2(1.),1.)); r=.66; }
        if(stuff==5){       // Paint: a skin a third of a millimetre thick; it is gone from the tops of the stones first
          float gone=smoothstep(.40,.58,pvWave(b,p,.11,key+9u).x*.42+big.x*.22+pvWave(b,p,.02,key+10u).x*.22+clamp(at.z*260.,-.2,.35)); white=vec3(low>.25?low:.62)*mix(vec3(1.),alb/max(low,.02),.8)*(.86+.22*mid.x)*(1.-.35*smoothstep(-.4,-1.5,at.z*1000.)); vec3 flat_=normalize(mix(h,normalize(vec3(-mid.yz*.0008-grit.yz*.00003,1.)),.72));
          a=mix(white,a,gone); h=normalize(mix(flat_,h,gone)); r=mix(.62,r,gone); grey=mix(.62,.080,.35); beads=fine>0.&&gone<.6; }
        met=McHit(at.z/w.z,vec3(0,0,1),uvec2(0),0.,0.); was=met.t; }
      if(j==4){ if(beads&&met.t>was){ bead=true; at=vec3(p,0)+w*met.t; h=normalize(mix(h,met.n,fine)); a=mix(a,white*mix(.78,1.12,max(dot(met.n,-reflect(w,met.n)),0.)),fine); r=mix(r,.10,fine); hit=met; }
        from=.0004; eye=at+h*.0002; ray=l; met=McHit(from,vec3(0),uvec2(0),0.,0.); }      // neighbours hide the star
      if(j==5){ if(met.t>from&&met.id!=hit.id&&(eye+l*met.t).z<=top){ s=.12; break; } met.t=from; }
      if(j==6&&met.t>from&&met.id!=hit.id&&(eye+l*met.t).z<top) s=.2;
    } else if(wall){ float clear=smoothstep(.0011,.0006,px);
      if(j==4){ hit=met; if(hit.t>was) h=normalize(mix(h,normalize(hit.n+vec3(-gr.yz*.00012,0.)),.55*clear)); at=vec3(p,0)+w*hit.t; from=.0002; eye=at+h*.0001; ray=l; met=McHit(from,vec3(0),uvec2(0),0.,0.); o=mix(1.,mix(.6,1.,smoothstep(-.0009,.0004,at.z)),clear); }
      if(j==5&&met.t>from&&met.id!=hit.id) s=mix(1.,.55,clear); }
    if(j==rounds) break;
    if(road?j==2&&(fine<=0.||stone)||j==3&&!beads:j>0&&j<4) continue;
    int k=j&3; float cell=road?(k==0?.0092:k==1?.0046:k==2?.0011:.0010):wall?.0019:cast_?.0008:.0009;
    vec4 how=road?(k==0?vec4(.44,.66,-.40,-.24):k==1?vec4(.42,.64,-.66,-.36):k==2?vec4(.22,.50,-.6,.1):vec4(.16,.36,-.05,.10)):wall?vec4(.44,.68,-.42,-.22):cast_?vec4(.2,.45,-.35,-.05):vec4(.20,.50,-.36,-.05);
    vec3 kind=road?(k==0?vec3(.92,1.,.18):k==1?vec3(.95,1.,.15):k==2?vec3(.55,.7,.1):vec3(.34,0.,0.)):wall?vec3(1.,.35,.2):cast_?vec3(mix(.45,.9,open),.5,.1):vec3(.85,.6,.1);      // share of cells that hold one, how angular, how flat
    if(road&&k>1) how.zw+=at.z/cell; mcPile(b,cell,kind.x,how.xy,how.zw,kind.y,kind.z,key+(road?k==3?11u:3u+uint(k):cast_?5u:4u),eye,ray,from,far,met);
  }
  if(road){
    o=mix(.42,1.,smoothstep(-.0026,.0002,at.z)); if(bead) s=max(s,.7);
    a*=mix(1.,clamp(low/grey,.55,1.7),stuff==5?.0:.6);
    // Hair cracks where the bitumen has grown old.
    float line=abs(pvWave(b,p+(mid.yz)*.0004,.4,key+12u).x-.5+(wide.x-.5)*.10+(mid.x-.5)*.03), old=smoothstep(.55,.70,pvWave(b,p,2.,key+13u).x), crack=old*smoothstep(.0036,.0012,line); a*=1.-.8*crack; o*=1.-.6*crack; s*=1.-.8*crack;
    water=smoothstep(-.0003,-.0009,at.z)*(1.-crack);
  } else if(cast_){
    // Concrete: cement and fine sand, pores left by air, and gravel where the skin has worn off. Slabs are pressed and hold finer, brighter grit.
    a*=.90+.20*mid.x; a*=mix(1.,.88+.24*gr.x,dust); h=normalize(vec3(-(sk.yz*.00016+gr.yz*.00006*dust+mid.yz*.0004),1.)); r=.88;
    float size=stuff==3?.0044:.0078; uvec2 id; vec4 c=pvCell(b,p,size,key+4u,id); vec4 e=mcBytes(id.x),g=mcBytes(id.y); float rim=size*(.10+.16*e.w), in_=smoothstep(rim+px,rim-px*.5+.0002,length(c.xy)*mix(1.,.55,e.z)-size*.16)*open*step(e.z,.8)*smoothstep(0.,.0004+px,c.z);
    vec3 rock=pvRock(vec4(g.x,g.y,0,0)); a=mix(a,mix(rock,vec3(low),.35),in_*.8); h=normalize(mix(h,normalize(vec3((g.zw-.5)*.35,1.)),in_*.6)); r=mix(r,.6,in_); a*=1.-.25*open*(1.-in_);
    if(met.t>0.&&in_<.5){ vec4 k=mcBytes(met.id.y); a=mix(a,a*mix(vec3(.55),vec3(1.7,1.6,1.45),k.x),fine); h=normalize(mix(h,met.n,fine*.8)); r=mix(r,k.y>.8?.3:.8,fine); }
    // Pores.
    for(int i=0;i<2;i++){ float ps=i==0?.011:.0037; uvec2 pi_; vec4 q=pvCell(b,p,ps,key+6u+uint(i),pi_); vec4 k=mcBytes(pi_.x); if(k.x<.42){ float R=ps*(.03+.10*k.y*k.y*k.y), d=length(q.xy), hole=smoothstep(R+px*.6,R-px*.6-R*.15,d); vec2 in2=q.xy/max(R,1e-6); h=normalize(mix(h,normalize(vec3(in2*.9,.7)),hole*(1.-in_))); float dark=dot(normalize(l.xy+1e-5),in2)*(l.z<.8?1.:.5); s*=1.-hole*smoothstep(-.5,.4,-dark)*.85; o*=1.-.55*hole; a*=1.-.15*hole; water=max(water,hole*.6); } }
  } else if(stuff==4){
    vec2 t; vec4 g=pvGranite(b,p,px,key,t); vec3 wide=pvWave(b,p,.03,key+7u),sk=pvWave(b,p,.0012,key+8u); a=g.rgb*clamp(low/.36,.45,1.7)*mix(vec3(1.),alb/max(low,.02),.5); a*=.92+.16*wide.x; h=normalize(vec3(-t-(sk.yz*.00020+wide.yz*.0012),1.)); r=1.-.55*g.a; s*=1.-.35*smoothstep(.62,.85,sk.x)*dust; o=.92+.08*sk.x;
    a=mix(a,vec3(.09,.08,.065),.35*smoothstep(.40,.22,sk.x*.5+wide.x*.5));                          // dirt keeps to the hollows
  } else if(stuff==6){
    vec3 wide=pvWave(b,p,.04,key),mid=pvWave(b,p,.0050,key+1u); vec2 p1=p+mid.yz*6e-6; vec3 sk=pvWave(b,p1,.0016,key+2u); vec2 p2=p1+sk.yz*4e-7; vec3 s2=pvWave(b,p2,.0008,key+4u),gr=pvWave(b,p2+s2.yz*1e-7,.0003,key+3u); float high=mid.x*.40+sk.x*.30+s2.x*.20+gr.x*.10+(wide.x-.5)*.5, rub=smoothstep(.44,.70,high), rust=smoothstep(.47,.26,high)*smoothstep(.45,.75,1.-wide.x);
    a=mix(vec3(.060,.057,.055),vec3(.17,.165,.16),rub); a=mix(a,mix(vec3(.10,.050,.026),vec3(.19,.095,.045),gr.x),rust*.8); a*=.8+.4*sk.x; h=normalize(vec3(-(mid.yz*.0008+sk.yz*.00028+s2.yz*.00012+gr.yz*.00004*dust)*(1.-.6*rub),1.)); r=mix(mix(.62,.30,rub),.92,rust); o=.7+.3*high; water=rust*.6; a*=clamp(low/.09,.6,1.6);
  } else if(stuff==7){
    // Brick: burnt clay with sand of the mould on its face, drag lines, pores and dark drops of iron.
    a*=.82+.36*(wide.x*.5+mid.x*.5); a*=mix(1.,.82+.36*gr.x,dust); h=normalize(vec3(-(wide.yz*.0012+mid.yz*vec2(.25,1.)*.0003+sk.yz*.00026+gr.yz*.00005*dust),1.)); r=.9;
    if(met.t>0.){ vec4 k=mcBytes(met.id.y); a=mix(a,k.x<.6?a*1.18:k.x<.86?mix(a,vec3(.55,.48,.40),.55):a*.35,fine); h=normalize(mix(h,met.n,fine*.8)); }
    for(int i=0;i<2;i++){ float ps=i==0?.016:.0045; uvec2 id; vec4 q=pvCell(b,p,ps,key+6u+uint(i),id); vec4 k=mcBytes(id.x); if(k.x<.5){ vec2 u=q.xy*mat2(k.z,k.w,-k.w,k.z); float R=ps*(.05+.13*k.y*k.y), d=length(u)*(1.3+.6*sk.x), hole=smoothstep(R+px*.6,R*.7-px*.4,d); bool iron=k.x<.14; if(iron) a=mix(a,vec3(.035,.028,.026),hole*.9); else { h=normalize(mix(h,normalize(vec3(q.xy/R,.75)),hole)); s*=1.-hole*.6*smoothstep(-.2,.5,-dot(normalize(l.xy+1e-5),q.xy/R)); o*=1.-.5*hole; a*=1.-.25*hole; } } }
  } else {
    // Plaster: sand rubbed with a float and painted over; the paint rounds the grains, hair cracks run through it, dust sits on its ledges.
    a*=.93+.14*wide.x; a*=mix(1.,.94+.12*gr.x,dust); a=mix(a,a*vec3(.62,.58,.52),.45*smoothstep(.38,.18,sk.x*.6+mid.x*.4)); float line=abs(pvWave(b,p+mid.yz*.0002,.35,key+5u).x-.5+(wide.x-.5)*.14), crack=smoothstep(.0022,.0006,line)*smoothstep(.5,.62,pvWave(b,p,1.,key+6u).x); a*=1.-.65*crack; s*=1.-.6*crack; r=.9;
  }
  // Water darkens what soaks it up and lies in the hollows as a mirror.
  if(wet>0.){ float film=smoothstep(1.05-wet,1.35-wet,water+.35); a*=mix(1.,.55,wet*(stuff==6?.2:1.)); r=mix(r,mix(.35,.05,film),wet); h=normalize(mix(h,vec3(0,0,1),film*wet)); o=mix(o,1.,film*wet); }
  alb=mix(alb,a,near); n=normalize(n+vec3(h.xy/max(h.z,.12),0.)*near); rough=mix(rough,r,near); sky*=mix(1.,o,near); lit*=mix(1.,s,near); }

uniform highp sampler2DArray tex6; uniform highp sampler2DArray tex7; uniform highp sampler2DArray tex8;
in vec3 v_pos; in vec3 v_n; in vec2 v_way; in vec3 v_haze; in vec3 v_left; in float v_tall; flat in uvec2 v_pack; flat in float v_deep;
layout(location=0) out vec4 o_color;
vec4 v_tint, v_form; float v_kind; vec3 v_sun, v_sky;       // unpacked at the start of main()
// Share of a pixel that a row of openings covers, one in every unit from a to b.
float row(float x,float w,float a,float b){ w=max(w,1e-4); vec2 t=vec2(x-w*.5,x+w*.5), i=floor(t), s=i*(b-a)+clamp(t-i-a,0.,b-a); return (s.y-s.x)/w; }
float one(float x,float w,float a,float b){ w=max(w,1e-4); return clamp((min(x+w*.5,b)-max(x-w*.5,a))/w,0.,1.); }
// Which module stands in a bay of a storey. Columns keep to themselves: a loggia over a loggia, a stair over a door.
// What shopkeepers paint their fronts: bottle green, black, navy, oxblood, cream, bare oak, grey blue.
#ifndef LEAN
// What stands on the shelves of a shop: rows .42 m high, goods of unlike width and colour; far off they run together.
vec3 shelf(vec2 p, float own, float foot){ float r=floor(p.y/.42), y=p.y-r*.42, bay=floor(p.x/1.2), w=mix(.06,.22,hash(vec2(r+bay*3.,own*91.))), c=floor(p.x/w), a=hash(vec2(c,r+own*57.)), b=hash(vec2(r+7.,c+own*33.)), x=fract(p.x/w); vec3 hue=.5+.5*cos(6.28*(a*.55+own+vec3(0.,.33,.67))); hue=mix(vec3(dot(hue,vec3(.33))),hue,.38)*vec3(1.08,1.,.86)*mix(.14,.78,b*b);
  float high=.14+.20*hash(vec2(bay,r+own*13.))+.05*a, in1=step(y,high)*step(.05,x)*step(.10,a); vec3 k=mix(vec3(.085,.075,.062),hue*(.62+.38*sin(3.14*x))*mix(1.,1.5,step(abs(y-high*.45),high*.16)),in1); k=mix(k,vec3(.42,.36,.28),max(step(y,.03),step(fract(p.x/1.2),.03))); k=p.y>2.3?vec3(.46,.44,.40):k; return mix(k,vec3(.20,.18,.155),smoothstep(.03,.12,foot)); }
// The window itself: a low stage and what is shown on it, clothes on figures or goods in piles and vases. a: how much of it hides the shop.
vec4 display(vec2 p, float own, float foot){ if(p.y<.42) return vec4(own>.5?vec3(.55,.53,.49):vec3(.24,.15,.09),1.); float w=own<.45?.85:.42, c=floor(p.x/w), a=hash(vec2(c,own*71.)), b=hash(vec2(own*29.,c)), x=(fract(p.x/w)-.5)*w, y=p.y-.42, half2=0.; vec3 hue=.5+.5*cos(6.28*(b+vec3(0.,.33,.67))); hue=mix(vec3(dot(hue,vec3(.33))),hue,.32)*vec3(1.05,1.,.90)*mix(.05,.75,a*a);
  if(own<.45){ if(a>.62) return vec4(0.); float t=y/1.68; half2=t<.04?.14:t<.50?(b>.45?mix(.13,.165,t*2.):mix(.15+.16*b,.14,t*2.)):t<.60?mix(.135,.15,(t-.5)/.1):t<.78?mix(.15,.225,(t-.60)/.18):t<.835?mix(.21,.05,(t-.78)/.055):t<.86?.045:t<1.?.075*sqrt(max(1.-pow((t-.93)/.07,2.),0.)):0.; hue=t<.04||t>.815?vec3(.52,.47,.42):t<.5&&b>.45?vec3(.05,.055,.07)+hue.brg*.35:hue;
    if(t<.47&&b>.45&&abs(x)<.018) half2=0.; hue*=1.-.55*step(t,.77)*step(.46,t)*smoothstep(.018,.0,abs(abs(x)-.135)); hue*=.86+.14*grain(vec2(x*26.+a*9.,y*3.),4096.); }
  else { if(a>.80) return vec4(0.); float high=.12+.50*b; half2=y>high?0.:a<.3?.17:(.07+.05*sin(y/high*5.+a*9.)); hue=mix(hue,vec3(.62,.56,.46),step(abs(y-high*.5),high*.12)*step(a,.3)); }
  float edge=max(foot,.004), in1=clamp((half2-abs(x))/edge+.5,0.,1.)*step(.001,half2); float round2=sqrt(max(1.-pow(x/max(half2,.01),2.),0.)); return vec4(hue*(.40+.60*round2),in1*(1.-.5*smoothstep(.05,.2,foot))); }
#endif
vec3 joinery(float a){ return a<.20?vec3(.018,.050,.032):a<.38?vec3(.014,.014,.016):a<.54?vec3(.016,.028,.070):a<.68?vec3(.110,.018,.018):a<.78?vec3(.44,.40,.31):a<.89?vec3(.13,.065,.030):vec3(.10,.15,.18); }
float door5(vec2 id,float seed){ return step(mod(id.x+floor(seed*5.),7.),.5); }
float module(vec2 id,float front,float floors,float seed,bool trade){
  if(front>12.5) return 2.; float col=hash(vec2(id.x+3.,seed*83.+front)), one=hash(id+seed*61.); bool ground=id.y<.5&&floors>1.5;
  // Old streets: joinery of shops two bays long, arched windows, a gate to the court every now and then.
  if(ground&&front<2.5){ float at=id.x+floor(seed*7.), gate=mod(at,front<1.5?9.:11.); if(gate>6.5&&gate<7.5) return 36.; if(!trade) return door5(id,seed)>.5?23.:front<1.5&&fract(seed*41.)<.6?37.:22.;
    float unit=floor(at*.5), kind=hash(vec2(unit+5.,seed*47.)); bool second=mod(at,2.)>.5; if(fract(seed*17.)<.30) return 35.; return kind<.70?(second?34.:33.):kind<.77?20.:kind<.87?21.:kind<.985?35.:25.; }
  if(ground&&trade){ if(front>8.5&&front<9.5||front>7.5&&front<8.5&&one<.4) return one<.35?25.:one<.8?20.:21.; return one<.08?25.:fract(seed*17.)<.5?20.:21.; }
  float door=step(mod(id.x+floor(seed*5.),front<3.5||front>5.5?7.:5.),.5);
  if(front<1.5){ if(ground) return door>.5?23.:22.; return id.y>1.5&&id.y<2.5&&floors>3.5||id.y>4.5&&id.y<5.5?0.:fract(seed*29.)<.35&&col<.5||one<.05?31.:1.; }
  if(front<2.5){ if(ground) return door>.5?23.:22.; float k=fract(seed*23.); return id.y<1.5&&floors>2.5?(k<.35?32.:2.):k>.72?2.:3.; }
  if(front<3.5){ if(ground) return door>.5?24.:4.; return mod(id.x+floor(seed*9.),3.)<.5+step(.5,fract(seed*3.))?5.:4.; }
  if(front<4.5){ if(ground) return door>.5?24.:6.; return mod(id.x+floor(seed*9.),4.)<.5?7.:6.; }
  if(front<5.5){ if(ground) return door>.5?23.:22.; return floors>3.5&&col<.16&&sLook.w>3.5&&sLook.w<4.5?9.:8.;      // iron stairs down the front are American
  }
  if(front<6.5) return 10.; if(front<7.5) return 11.;
  if(front<8.5){ if(ground) return door>.5?23.:12.; return col<.3?13.:12.; }
  if(front<9.5){ if(ground) return door>.5?24.:14.; return mod(id.x+floor(seed*7.),3.)<.5+step(.6,fract(seed*3.))?15.:14.; }
  if(front<10.5) return 16.; if(front<11.5) return id.y>floors-1.5&&col<.85?18.:17.; return 19.; }
#ifndef LEAN
// What a pane mirrors: the sky where the way is free, else the houses across the street in the light they have.
vec3 across(vec3 q,vec3 wall,vec3 re,vec3 sky,float known,float j){ if(known<=0.) return sky; vec3 d=townWay(re); vec4 b=townBounce(q+wall*2.,d); return mix(sky,mix(mix(v_sky*.25,b.rgb,b.a),sky,d.y<-.02?0.:townFree(q+wall*.6,d,j,160.)),known); }
#endif
void main(){
  { uvec2 k=v_pack; v_tint=vec4(k.x&255u,k.x>>8&255u,k.x>>16&255u,k.x>>24)/255.; v_form=vec4(float(k.y&255u)/40.,float(k.y>>12&15u),float(k.y>>8&7u),v_deep); v_kind=float(k.y>>16&15u);
    float high=dot(sUp.xyz,aTo.xyz); v_sun=airSunAt(max(length(v_pos*hOffset.w+aEye.xyz),aSize.x),high)*.31830989; v_sky=airSky(high)*.31830989; }
  vec3 up=sUp.xyz, n=normalize(v_n), v=-normalize(v_pos); vec2 fw=fwidth(v_way), gx=dFdx(v_way), gy=dFdy(v_way); int kind=int(v_kind+.5), use=int(v_form.y+.5), stuff=int(v_form.z+.5);
  vec3 lamped=vec3(0.);      // light of the lamps of a bridge on its road, as the street sheet has it from its own
  float dist=length(v_pos)*hOffset.w, foot=dist*sUp.w, mu=dot(up,aTo.xyz), night=nightAt(mu)*sMore.x, seed=v_tint.a;
  vec3 base=v_tint.rgb*v_tint.rgb, glow=vec3(0.), mirror=vec3(0.); float open=1., hidden=1.; bool relief=false;
  vec3 stead=townAt(v_pos*hOffset.w); float known=townKnown(stead), jit=townNoise(gl_FragCoord.xy); vec3 wall0=townWay(n); float over=.56+.44*dot(n,up), sees=over*mix(.42,1.,clamp(v_tall/16.,0.,1.)); if(known>0.) sees=mix(sees,townSky(stead,wall0,jit),known);
  if(kind==0){
    float W=max(v_form.x,.3), front=floor(v_form.w/256.), floors=mod(v_form.w,256.), y=v_way.y, H=use==3||use==7?3.7:use==5?5.:use==4?4.:3.1; bool blank=W>6.2||use==8||use==9;
    vec2 m=v_way*vec2(W,H);
    if(sLook.y>.5&&!blank&&front>.5&&y>-1.&&y<floors+.02){
#ifdef LEAN
      // Phones: the picture of the front with its slopes, panes that mirror the sky, a lamp behind some of them. A long program stops the page there while it is compiled.
      vec3 side=normalize(cross(up,n)), wall=n; bool trade=use==4||use==3||((use==1||use==0)&&seed>(front<1.5?.3:.55)&&floors>2.5); vec2 id=floor(v_way); float layer=module(id,front,floors,seed,trade), melt=1.+1.6*smoothstep(.16,.45,max(fw.x,fw.y)); vec3 at=vec3(v_way.x,-v_way.y,layer); vec2 dx=vec2(gx.x,-gx.y)*melt, dy=vec2(gy.x,-gy.y)*melt;
      vec4 look=textureGrad(tex6,at,dx,dy), form=textureGrad(tex7,at,dx,dy); vec3 k=look.rgb*look.rgb; if(layer>32.5&&layer<34.5) base=joinery(hash(vec2(floor((id.x+floor(seed*7.))*.5)+9.,seed*19.))); base=mix(k,base*k/.6,look.a);
      vec3 t=vec3(form.rg*2.-1.,0.); t.z=sqrt(max(1.-dot(t.xy,t.xy),.04)); n=normalize(side*t.x+up*t.y+wall*t.z); base*=(.86+.28*grain(m*.31+seed*17.,4096.))*(1.-.4*smoothstep(1.7,0.,v_tall));
      bool shop=layer>19.5&&layer<21.5||layer>32.5&&layer<35.5, tower=front>6.5&&front<7.5; float calm=smoothstep(.35,.9,max(fw.x,fw.y)), h=mix(hash(id+seed*91.),.5,calm), glass=form.a, facing=clamp(dot(wall,v),0.,1.), f=max(.04+.96*pow(1.-facing,5.),tower?.40:.09), part=use==10?0.:shop?.8:use==3?.17:.24; vec3 re=reflect(-v,wall);
      mirror=glass*(mix(v_sky*.30+v_sun*max(mu,0.)*.07,v_sky*1.15,smoothstep(-.02,.46,dot(re,up)))*f*(tower?mix(vec3(1.),v_tint.rgb*v_tint.rgb*3.5,.5):vec3(1.))+(v_sky*.10+vec3(.02)*night)*(1.-f)*mix(.5,1.2,h)); glow=glass*vec3(1.,.74,.45)*mix(step(h,part),part,calm)*night*(shop?.45:.16); base*=1.-glass; relief=true; open*=mix(.90,1.,fract(v_way.y)); } else {
#else
      // The front is a relief .9 m deep whose outermost things lie on the wall of the map: the eye's ray runs into it.
      vec3 side=normalize(cross(up,n)), wall=n; float vz=max(dot(v,n),.16), near=1.-smoothstep(.05,.16,foot); vec2 run=vec2(dot(v,side),dot(v,up))/vz/vec2(W,H)*near; run*=min(1.,2.4/max(abs(run.x),1e-3)); vec2 uv=v_way-run*.45; bool trade=use==4||use==3||((use==1||use==0)&&seed>(front<1.5?.3:.55)&&floors>2.5); float d=.45;
      if(foot<.05){ float last=0., gap=0., steps=mix(48.,12.,smoothstep(.15,.7,vz)); d=0.; vec2 hx=vec2(gx.x,-gx.y), hy=vec2(gy.x,-gy.y), pace=vec2(run.x,-run.y)*.9/steps*smoothstep(.55,.25,vz)*.8; if(dot(pace,pace)>dot(hx,hx)) hx=pace;      // a bar thinner than the step would be hit by one pixel and missed by the next
        // One place in the program reads the relief, for the walk down the ray and for the five halvings of its last step: the compiler of Direct3D writes out every pass of a loop, and a walk with halvings inside it took minutes.
        bool hit=false; int half_=0; for(int i=0;i<53;i++){ if(!hit&&float(i)>=steps) break; float to=hit?(last+d)*.5:d; vec2 q=v_way-run*to; float at=max(.9-1.1*textureGrad(tex7,vec3(q.x,-q.y,module(floor(q),front,floors,seed,trade)),hx,hy).b,0.);
          if(hit){ if(at<=to) d=to; else last=to; if(++half_==5) break; } else if(at<=to){ if(i==0) break; hit=true; } else { gap=at-d; last=d; d+=.9/steps; } } d=min(d,.9); uv=v_way-run*(d+.02*smoothstep(.75,.35,vz)); }      // a hair past the hit: on the cheek of a door the picture would flip between the door and the wall
      vec2 id=floor(uv); float calm=smoothstep(.35,.9,max(fw.x,fw.y)), layer=module(id,front,floors,seed,trade); vec3 at=vec3(uv.x,-uv.y,layer); float melt=1.+1.6*smoothstep(.16,.45,max(fw.x,fw.y)); vec2 dx=vec2(gx.x,-gx.y)*melt, dy=vec2(gy.x,-gy.y)*melt;      // far off the windows run together before they make stripes
      vec4 look=textureGrad(tex6,at,dx,dy), form=textureGrad(tex7,at,dx,dy); vec3 k=look.rgb*look.rgb; bool wood=layer>32.5&&layer<34.5; float trade2=hash(vec2(floor((id.x+floor(seed*7.))*.5)+9.,seed*19.)); if(wood) base=joinery(trade2)*(.8+.4*grain(vec2(uv.x*2.,uv.y*30.),4096.)); base=mix(k,base*k/.6,look.a); if(front>1.5&&front<2.5&&base.r>base.b*1.12) base=mix(base,vec3(.60,.585,.54)*dot(k,vec3(.55)),look.a*smoothstep(.415,.36,.9-1.1*form.b)*.85);      // what stands out of coloured plaster is painted white
     
      vec3 t=vec3(form.rg*2.-1.,0.); t.z=sqrt(max(1.-dot(t.xy,t.xy),.04)); n=normalize(side*t.x+up*t.y+wall*t.z);
      // What juts out throws its shadow on what lies behind.
      float dark=1., sz=dot(aTo.xyz,wall); if(foot<.03&&sz>.05){ vec2 sun=vec2(dot(aTo.xyz,side),dot(aTo.xyz,up))/max(sz,.12)/vec2(W,H); for(int i=1;i<=7;i++){ float e=d*(1.-float(i)/8.); vec2 q=uv+sun*(d-e); float h=max(.9-1.1*textureGrad(tex7,vec3(q.x,-q.y,module(floor(q),front,floors,seed,trade)),dx,dy).b,0.); dark=min(dark,smoothstep(-.03,.03,h-e+.02)); } dark=mix(dark,1.,smoothstep(.015,.03,foot)); }
      hidden=dark;
      // Weather: rain draws dust down from under the sills, splashes climb from the pavement, no two bays aged alike.
      float dry=grain(vec2(m.x*2.6,m.y*.22)+seed*31.,4096.), spot=grain(m*.31+seed*17.,4096.); base*=1.-(front>6.5&&front<7.5?.06:.12+.24*fract(seed*53.))*smoothstep(.45,.95,dry)*(.4+.6*fract(uv.y))*(1.-smoothstep(.3,1.5,foot)); base*=.86+.28*mix(spot,.5,smoothstep(1.,4.,foot)); if(look.a>.5) n=normalize(mix(wall,n,.6)); base*=1.-.46*smoothstep(1.7,0.,v_tall+.8*(spot-.5));
      if(front<6.5||front>7.5){      // plaster and stone age: hairline cracks, patches of repair, here and there the brick shows
        float age=fract(seed*53.), thin=1.-smoothstep(.006,.03,foot); float cr=abs(grain(m*.55+seed*71.,4096.)+.30*grain(m*2.9,4096.)+.12*grain(m*11.,4096.)-.70); base*=1.-.32*look.a*thin*smoothstep(.007+foot*.3,.0,cr*.5)*step(.35,age);
        float mend=smoothstep(.71,.725,grain(m*.23+seed*13.,4096.)); base*=mix(vec3(1.),vec3(1.10,1.08,1.05)*.92,mend*look.a*(1.-smoothstep(.1,.5,foot)));
        float bare=smoothstep(.735,.75,grain(m*.42+seed*29.,4096.)+.10*grain(m*3.7,4096.)-.10*smoothstep(2.,14.,v_tall))*look.a*step(.86,age)*(1.-smoothstep(.05,.14,foot))*(front>1.5&&front<2.5||front>7.5&&front<8.5?1.:0.)*step(v_tall,5.); if(bare>0.){ float r=floor(m.y/.075); vec2 b=vec2(fract(m.x/.25+mod(r,2.)*.5),fract(m.y/.075)); float line=max(step(b.x,.06),step(b.y,.16)); base=mix(base,mix(vec3(.23,.085,.05)*(.7+.6*hash(vec2(r,floor(m.x/.25+mod(r,2.)*.5)))),vec3(.32,.29,.25),mix(line,.2,1.-thin)),bare); } }
      if(stuff==2&&layer<5.5||stuff==2&&layer>9.5){ float close=1.-smoothstep(.012,.06,foot), r=floor(m.y/.075), c2=floor(m.x/.25+mod(r,2.)*.5); vec2 b=vec2(fract(m.x/.25+mod(r,2.)*.5),fract(m.y/.075)); float line=max(step(b.x,.05),step(b.y,.15)); base*=mix(1.,mix(.72+.56*hash(vec2(r,c2)),1.7,line),close*look.a*.85); }
      if(layer>5.5&&layer<9.5||front>4.5&&front<5.5) base*=1.+(hash(floor(vec2(m.x*4.,m.y/.075)))-.5)*.18*(1.-smoothstep(.02,.08,foot));
      if(front>1.5&&front<2.5&&v_form.w>=512.){      // rain pipes, sheet iron, one for every few windows
        float bays=5.+floor(fract(seed*19.)*3.), px=(fract((uv.x+.02)/bays)*bays)*W, wide2=max(fw.x*W,.004); float pipe=clamp((min(px+wide2*.5,.13)-max(px-wide2*.5,0.))/wide2,0.,1.); base=mix(base,vec3(.40,.41,.41)*(.55+.7*sin(clamp(px/.13,0.,1.)*3.14)),pipe*step(.12,v_tall)); base*=1.-.35*clamp((min(px+wide2*.5,.21)-max(px-wide2*.5,.13))/wide2,0.,1.); }
      float glass=form.a, h=mix(hash(id+seed*91.),.5,calm), h2=mix(hash(id.yx+seed*57.),.5,calm); bool shop=layer>19.5&&layer<21.5||layer>32.5&&layer<35.5, tower=front>6.5&&front<7.5; float shut=(front<1.5||front>7.5&&front<8.5)&&!shop&&use<3?step(.80,fract(h*7.3+h2*3.1))*(1.-calm)+.2*calm:0.; base*=1.-glass; base+=vec3(.34,.33,.30)*glass*shut*(.8+.2*sin(uv.y*160.)*(1.-smoothstep(.01,.03,foot))); glass*=1.-shut;      // closed shutters
     
      if(glass>.004){
        // Behind the glass a room: four walls, a ceiling, curtains to its sides. Panes are never quite plane.
        vec2 bend=vec2(grain(uv*vec2(1.3,1.1)+h*40.,4096.),grain(uv*vec2(1.2,1.4)+h2*40.,4096.))-.5; vec3 pane=normalize(wall+side*bend.x*.035+up*bend.y*.035), re=reflect(-v,pane);
        float facing=clamp(dot(wall,v),0.,1.), fr=.04+.96*pow(1.-facing,5.), f=tower?max(fr,.40):max(fr*1.4,.09);
        // An empty house: most panes are gone, of some a jagged rest stands in the frame.
        if(use==10){ float held=smoothstep(.48,.50,grain(uv*vec2(5.,6.)+h*70.,4096.)+(h2-.62)*1.5); f*=mix(held,.42,calm); }
        vec3 inward=vec3(-dot(v,side),-dot(v,up),max(dot(v,wall),.05)); vec3 box=vec3(W*(shop?2.:1.),H,shop?7.:4.), from=vec3(shop?mod(uv.x,2.)*W:fract(uv.x)*W,fract(uv.y)*H,0.); vec3 far=(step(0.,inward)*box-from)/(inward+vec3(1e-4)*sign(inward+1e-6)); float s=min(min(far.x,far.y),far.z); vec3 hit=from+inward*s;
        vec3 paint=mix(vec3(.46,.42,.36),vec3(.34,.38,.40),h); paint=s==far.y?(inward.y>0.?vec3(.62):vec3(.20,.13,.08)):paint; float deep=clamp(hit.z/box.z,0.,1.); paint*=.75+.5*grain(hit.xy*1.7+hit.z*2.1+h*90.,4096.);
        float part=use==10?0.:use==1||use==0?.30:use==2?.24:use==3?.17:use==5?.08:.15; part*=.55+.9*fract(seed*37.); if(shop) part=.8; float lit=mix(step(h,part),part,calm);
        vec3 lamp=mix(vec3(1.,.58,.25),tower||use==3||shop?vec3(1.,.92,.78):vec3(1.,.74,.45),h2), day=(v_sky*1.4*sees+v_sun*max(sz,0.)*.10)*mix(.55,.05,sqrt(deep));
        vec4 shown=vec4(0.); float own=fract(seed*23.+hash(vec2(floor((id.x+floor(seed*7.))*.5),seed*3.)));
        if(shop&&foot<.25){ bool back=s==far.z; vec2 on=back?vec2(hit.x+floor(uv.x*.5)*box.x,hit.y):hit.zy; vec3 goods=s==far.y?(inward.y>0.?vec3(.62):mix(vec3(.30,.19,.11),vec3(.36,.35,.33),step(.5,own))*(.85+.15*step(.04,fract(hit.x*4.)))):shelf(on,own,foot*max(hit.z,1.)); paint=goods;
          float ways=.55/inward.z; vec2 stage=vec2(uv.x*W,from.y)+inward.xy*ways; shown=display(stage,own,foot); if(stage.y>H*.98) shown.a=0.; }
        // Shops burn their lamps by day too: rows of them on the ceiling, light on the goods in the window.
        float inside=shop?.16*dot(v_sky,vec3(.33)):0.; float bulb=shop&&s==far.y&&inward.y>0.?step(length((fract(hit.xz/vec2(1.3,1.5))-.5)*vec2(1.3,1.5)),.11)*(1.-smoothstep(.03,.15,foot)):0.;
        vec3 room=paint*(day+inside*lamp*(1.1-.4*deep))+bulb*lamp*inside*14., warm=paint*lamp*lit*night*(shop?1.15:.10+.75*h2*h2)*(1.1-.5*deep)+bulb*lamp*lit*night*5.;
        room=mix(room,shown.rgb*(v_sky*.62*sees+v_sun*max(sz,0.)*.30*sunShade(v_pos,wall)+inside*lamp*1.7),shown.a); warm=mix(warm,shown.rgb*lamp*lit*night*.85,shown.a);
        if(!tower&&!shop&&use!=5&&use!=10){ float w=fract(uv.x)-.5, open2=mix(.05,.5,h2*h2), fold=.82+.18*sin(uv.x*140.+h*9.); float veil=smoothstep(open2,open2+.02,abs(w))*step(.25,h); vec3 cloth=mix(vec3(.60,.57,.50),h>.8?vec3(.38,.16,.13):vec3(.62,.58,.48),step(.6,h))*fold; room=mix(room,cloth*(v_sky*.8*sees+v_sun*max(sz,0.)*.16),veil*.92); warm=mix(warm,cloth*lamp*lit*night*.16*(.3+h2),veil*.92); }
        vec3 low=v_sky*.30+v_sun*max(mu,0.)*.07, seen=mix(low,mix(v_sky,vec3(dot(v_sky,vec3(.3,.5,.2))),.45)*1.15,smoothstep(-.02,.46,dot(re,up)+(grain(vec2(dot(re,side)*6.+seed*9.,seed*50.),4096.)-.5)*.35));
        if(!tower) seen=across(stead,wall0,re,seen,known,jit);
        // A tower mirrors the houses across the street: blocks of unlike height with rows of windows.
        if(tower){ vec3 re=reflect(-v,normalize(wall+side*bend.x*.005+up*bend.y*.005)); seen=mix(low+v_sun*max(mu,0.)*.09,v_sky*1.25,smoothstep(-.12,.10,dot(re,up))); vec2 to=vec2(atan(dot(re,side),max(dot(re,wall),.02)),dot(re,up)/max(length(vec2(dot(re,side),dot(re,wall))),.05)); to.x+=m.x*.012; to.y+=(m.y-floors*H*.35)*.012; float b2=floor(to.x*3.2+seed*7.), rise2=.10+.75*hash(vec2(b2,seed*31.)); vec2 w2=fract(vec2(to.x*3.2*7.,to.y*26.)); float hole=step(.28,w2.x)*step(.30,w2.y)*(1.-smoothstep(.05,.3,foot)), in2=smoothstep(rise2+.012,rise2-.012,to.y); vec3 k2=1.7*mix(vec3(.30,.27,.23),vec3(.42,.40,.36),hash(vec2(b2,3.)))*(v_sky*.55+v_sun*(.10+.22*hash(vec2(b2,7.)))*max(mu,0.)); seen=mix(seen,k2*(1.-.38*hole)+vec3(1.,.74,.45)*night*.25*hole*step(.7,hash(floor(vec2(to.x*22.4,to.y*26.)))),in2*step(.0,dot(re,wall))*smoothstep(.45,.10,foot)); } float hot=pow(max(dot(re,aTo.xyz),0.),1800.);
        mirror=glass*(seen*f*(tower?mix(vec3(1.),v_tint.rgb*v_tint.rgb*3.5,.5):vec3(1.))+v_sun*hot*f*24.*sunShade(v_pos,wall)+room*(1.-f)*(tower?.35:.9)); glow=glass*warm*(tower?.55:1.);
        if(tower) mirror*=(.72+.5*smoothstep(0.,1.,uv.y/max(floors,1.)))*mix(1.,.80+.40*hash(id*1.7+seed*23.),.55*(1.-calm))*(1.-.30*(1.-calm)*step(hash(vec2(id.y,seed*41.)),.06)); }
      if(wood&&sLook.w>.5&&foot<.25){ // gilt letters on the fascia
        float n=floor((id.x+floor(seed*7.))*.5), pick=1.+floor(hash(vec2(n,seed*77.))*6.99), x2=fract(uv.x); vec2 cell=vec2(pick,sLook.w-1.), at=vec2((x2-.5)*W/1.15*.92+.5,.70-.40*clamp((fract(uv.y)-.775)/.12,0.,1.)); vec3 board=textureLod(tex8,vec3((cell+vec2(.5,.13))*.125,10.),2.).rgb, name=abs(at.x-.5)<.44?textureLod(tex8,vec3((cell+at)*.125,10.),log2(max(foot*110.,1.))).rgb:board;
        float ink=smoothstep(.12,.45,length(name-board))*step(abs(at.y-.5),.145)*(1.-mod(id.x+floor(seed*7.),2.))*step(.775,fract(uv.y))*step(fract(uv.y),.895)*(1.-smoothstep(.10,.25,foot)); base=mix(base,trade2>.68&&trade2<.78?vec3(.02):trade2<.38?vec3(.50,.38,.14):vec3(.62,.58,.48),ink); }
      if(shop&&layer<21.5){ float sign=smoothstep(.75,.77,fract(uv.y))*smoothstep(.93,.91,fract(uv.y)); float white=step(.5,look.g); float own=fract(seed*23.+hash(vec2(floor(uv.x/6.),seed))); vec3 hue=.5+.5*cos(6.28*(own+vec3(0.,.33,.67))); hue=mix(vec3(dot(hue,vec3(.33))),hue,.55)*(own>.6?.35:.8); base=mix(base,mix(hue*.34,vec3(.75),white),sign*(1.-look.a)*.85); float named=sLook.w>.5?sign*(1.-look.a)*(1.-smoothstep(.10,.25,foot)):0.; sign*=1.-named; glow+=mix(hue,vec3(1.),white)*sign*(1.-look.a)*night*(white>.5?1.1:.10)*step(.3,fract(seed*41.));
        // Close by the name of the shop in the language of the place: one of the eight of its country, half as high as the board.
        if(named>0.){ float n=floor(uv.x/3.), pick=floor(hash(vec2(n,seed*77.))*7.99), lod=log2(max(foot*110.,1.)); vec2 cell=vec2(pick,sLook.w-1.), at=vec2((uv.x/3.-n-.5)*3.*W/1.15+.5,.70-.40*clamp((fract(uv.y)-.765)/.145,0.,1.));
          vec3 board=textureLod(tex8,vec3((cell+vec2(.5,.13))*.125,10.),2.).rgb, name=abs(at.x-.5)<.44?textureLod(tex8,vec3((cell+at)*.125,10.),lod).rgb:board; name*=name; base=mix(base,name*.9,named); glow+=name*named*night*.9*step(.3,fract(seed*41.)); } }
#ifdef PAVE
      if(foot<.004&&look.a>.5&&glass<.01&&!wood){ int pv=stuff==2&&(layer<5.5||layer>9.5)?7:stuff==3||stuff==6?2:8; vec2 q=mod(m,256.), b=floor(q/8.); vec3 h=vec3(dot(n,side),dot(n,up),max(dot(n,wall),.05)); float rough=.9, o2=1., l2=1.; paveMacro(pv,q-b*8.,ivec2(b)+ivec2(seed*4096.),foot,vec3(dot(v,side),dot(v,up),dot(v,wall)),vec3(dot(aTo.xyz,side),dot(aTo.xyz,up),dot(aTo.xyz,wall)),0.,base,h,rough,o2,l2); n=normalize(side*h.x+up*h.y+wall*h.z); open*=o2; hidden*=l2; }
#endif
      relief=true; open*=mix(.90,1.,fract(uv.y)); } else {
#endif
    // Rows of courses, panels, plaster: gone before they could shimmer.
    float close=1.-smoothstep(.01,.05,foot);
    if(stuff==2&&close>0.){ float r=floor(m.y/.075); vec2 b=vec2(fract(m.x/.25+mod(r,2.)*.5),fract(m.y/.075)); float line=max(step(b.x,.05),step(b.y,.14)); base*=mix(1.,mix(.82+.36*hash(vec2(r,floor(m.x/.25+mod(r,2.)*.5))),1.5,line),close*.8); }
    else base*=1.+(grain(m*1.7,4096.)-.5)*.20*(1.-smoothstep(.1,.5,foot));
    base*=1.-.30*smoothstep(.5,.95,grain(vec2(m.x*2.1,m.y*.17)+seed*31.,4096.))*(1.-smoothstep(.3,1.5,foot)); base*=.82+.36*mix(grain(m*.21+seed*17.,4096.),.5,smoothstep(1.,4.,foot)); base*=1.-.3*smoothstep(1.6,0.,v_tall);
    if(stuff==3||(stuff==1&&seed>.6)) base*=1.-.22*(1.-smoothstep(.05,.25,foot))*max(row(v_way.x,fw.x+.012,.0,.01),row(y,fw.y+.012,.0,.01));
    float low=y<1.&&floors>2.?1.:0.; bool shop=low>.5&&(use==4||use==3||((use==1||use==0)&&seed>.45));
    vec4 r=stuff==4?vec4(.03,.97,.05,.97):use==3||use==7?vec4(.12,.88,.24,.86):use==5?vec4(.06,.94,.62,.86):use==4?vec4(.1,.9,.1,.7):use==6?vec4(.3,.7,.15,.9):vec4(.29-.06*seed,.71+.06*seed,.27-.17*step(.62,fract(seed*7.)),.83);
    if(shop) r=vec4(.08,.92,.1,.74);
    if(!blank&&y>-.02&&y<floors+.02){
      // The glass stands back in the wall: what hides it is the reveal.
      vec3 side=normalize(cross(up,n)); float vz=max(dot(v,n),.08); vec2 back=vec2(dot(v,side),dot(v,up))/vz*(stuff==4?.03:.2)/vec2(W,H); back*=1.-smoothstep(.02,.12,foot);
      float hole=row(v_way.x,fw.x,r.x,r.y)*row(y,fw.y,r.z,r.w), glass=min(hole,row(v_way.x-back.x,fw.x,r.x,r.y)*row(y-back.y,fw.y,r.z,r.w));
      vec2 at=vec2(v_way.x-back.x,y-back.y), id=floor(at); float calm=smoothstep(.35,.9,max(fw.x,fw.y)), h=mix(hash(id+seed*91.),.5,calm), h2=mix(hash(id.yx+seed*57.),.5,calm);
      float bars=stuff==4||shop?0.:one(fract(at.x),fw.x,.48,.52)*(1.-calm)+one(fract(at.y),fw.y,r.w-.17,r.w-.14)*(1.-calm); glass*=1.-clamp(bars,0.,1.)*.9;
      vec3 re=reflect(-v,n); float fr=.04+.96*pow(1.-clamp(dot(n,v),0.,1.),5.), f=stuff==4?max(fr,.28):max(fr,.07); if(use==10) f*=mix(step(.62,h2),.4,calm);
      vec3 room=vec3(.022,.024,.026); float drawn=smoothstep(.45,.5,h2)*(1.-calm)+calm*.5; if(stuff!=4&&!shop&&use!=5&&use!=10) room=mix(room,vec3(.30,.28,.25)*(v_sky*.6+v_sun*.12),drawn*.6); else room*=v_sky+v_sun*.3;
      vec3 seen=mix(v_sky*.32+v_sun*max(mu,0.)*.06,v_sky*1.15,smoothstep(-.12,.35,dot(re,up)));
#ifndef LEAN
      if(stuff!=4) seen=across(stead,wall0,re,seen,known,jit);
#endif
      float hot=pow(max(dot(re,aTo.xyz),0.),2500.);
      mirror=(seen*f+v_sun*hot*f*30.*sunShade(v_pos,n))*(stuff==4?mix(vec3(1.),base*4.,.4)*(.72+.5*smoothstep(0.,1.,y/max(floors,1.)))*mix(1.,.62+.76*h,.55*(1.-calm)):vec3(1.));
      float part=use==10?0.:use==1||use==0?.30:use==2?.24:use==3?.17:use==5?.08:use==8?.0:.15; part*=.55+.9*fract(seed*37.); if(shop) part=.75; float lit=mix(step(h,part),part,calm);
      vec3 lamp=mix(vec3(1.,.60,.27),stuff==4||use==3||shop?vec3(1.,.90,.74):vec3(1.,.74,.45),h2); glow=lamp*lit*(shop?.45:.05+.42*h2*h2*mix(1.,.8,calm))*night*glass;
      base*=1.-.45*(hole-glass)*(1.-calm); base=mix(base,room,0.); base*=1.-glass; mirror=mirror*glass+room*glass; }
    if(stuff==6&&!blank){ float iron=(one(y,fw.y,2.,2.32)+one(y,fw.y,5.,5.32))*step(4.5,floors); base=mix(base,vec3(.03),iron*.55*(1.-.5*smoothstep(.02,.2,foot))); }
    if(!blank&&floors>2.5&&stuff!=4) base*=1.-.3*one(y,fw.y+.02,floors-.14,floors-.08)-.18*one(y,fw.y+.02,.96,1.);
    if(shop) base=mix(base,mix(vec3(.05),vec3(.25,.10,.06),step(.5,fract(seed*13.)))*(.4+fract(seed*29.)),one(y,fw.y,.78,.95)*.85);
    open*=.86+.14*smoothstep(0.,1.5,v_tall); } }
  else if(kind==1){ float g=grain(v_way*.9+seed*40.,4096.)*.5+grain(v_way*.17+seed*9.,4096.)*.5; base*=1.+(g-.5)*.42*(1.-smoothstep(.6,3.,foot)); base*=1.-.1*(1.-smoothstep(.02,.1,foot))*row(v_way.x*.4,fw.x*.4+.02,.0,.02); }
  else if(kind==2){ if(v_form.w>1.5){      // sheet iron: standing seams, sheets of unlike age, rust that runs down
        float near=1.-smoothstep(.03,.2,foot), sheet=hash(vec2(floor(v_way.x/.62),floor(v_way.y/1.9+hash(vec2(floor(v_way.x/.62),seed*7.))*3.)+seed*90.)); base*=1.+(sheet-.5)*.22*(1.-smoothstep(.2,1.,foot)); base*=1.-.45*near*row(v_way.x/.62,fw.x/.62,.0,.045);
        float old=grain(v_way*vec2(.9,.16)+seed*40.,4096.); base=mix(base,vec3(.20,.105,.06),smoothstep(.62,.88,old)*step(.45,fract(seed*23.))*.55); base*=.86+.28*grain(v_way*.35+seed*11.,4096.); vec3 re=reflect(-v,n); mirror=v_sky*(.05+.5*pow(1.-clamp(dot(n,v),0.,1.),4.))*.5; }
      else if(v_form.w>.5){ float far=smoothstep(.10,.22,foot), pale=row(v_way.x,fw.x,.24,.76)*one(v_way.y,fw.y,.06,.80), pane=row(v_way.x,fw.x,.33,.67)*one(v_way.y,fw.y,.12,.66); base=mix(base,vec3(.42,.38,.31),far*pale*.8); base=mix(base,vec3(.03),far*pane*.9); base*=1.-.16*(1.-smoothstep(.02,.1,foot))*row(v_way.x*5.,fw.x*5.,.0,.12); base*=.93+.14*hash(vec2(floor(v_way.x*5.),seed*90.)); }
    else { float c2=1.-smoothstep(.02,.12,foot); base*=1.-.35*c2*row(v_way.y*3.3,fw.y*3.3,.0,.2)-.12*c2*row(v_way.x*4.,fw.x*4.,.0,.15); base*=.88+.24*mix(hash(floor(v_way*vec2(4.,3.3))),.5,1.-c2); } }
  else if(kind==3){      // bridges (planet/Bridges.h): the road on the deck, its sides, railings; metres across and along
    float code=floor(v_form.x*40.+.5), cw=v_form.w, close=1.-smoothstep(.03,.12,foot); open=1.;
    if(code>95.5){ float y=v_way.y, k=max(max(row(v_way.x/.125,fw.x/.125,0.,.14)*step(y,1.),row(v_way.x/2.,fw.x/2.,0.,.030)),max(one(y,fw.y,.96,1.04),one(y,fw.y,.07,.11))); 
#ifndef WALLS
      if(k<.02+.96*townNoise(gl_FragCoord.xy)) discard;
#endif
      if(dot(n,v)<0.) n=-n; }
    else if(code>79.5){ bool lid=abs(dot(n,up))>.7; float wear=grain(v_way*.9+seed*40.,4096.), run=grain(v_way*vec2(1.7,.12)+seed*90.,4096.), damp=smoothstep(1.2,.0,v_tall)*(lid?0.:1.); base*=.84+.32*wear;
      if(code>80.5&&!lid){ float r=floor(v_way.y/.42), u=v_way.x/.86+.5*mod(r,2.)+.13*sin(r*7.), c1=floor(u), own=hash(vec2(c1,r+seed*31.)), fine=1.-smoothstep(.04,.16,foot); vec2 f=vec2(fract(u)*.86,fract(v_way.y/.42)*.42), e=min(f,vec2(.86,.42)-f); float seam=smoothstep(.004+foot*.5,.014+foot,min(e.x,e.y)); base*=mix(1.,(.72+.5*own),fine)*mix(1.,mix(.42,1.,seam),fine); base=mix(base,base*vec3(1.08,.98,.84),own*fine); }
      else if(!lid){ float seam=row(v_way.x/3.,fw.x/3.,0.,.008); base*=1.-.45*seam*(1.-smoothstep(.02,.1,foot)); }
      base*=1.-(lid?.0:.38)*smoothstep(.52,.86,run); base=mix(base,base*vec3(.42,.46,.36),damp*.7*smoothstep(.3,.7,wear+damp*.3)); if(dot(n,v)<0.) n=-n; }
    else { vec2 uv0=v_way; float x=v_way.x, y=v_way.y; bool walk=abs(x)>cw+.02||code>31.5&&code<47.5, steps=code>47.5&&code<63.5; float layer=walk?27.:26.; vec4 look=textureGrad(tex6,vec3(v_way*.5,layer),gx*.5,gy*.5);
      if(walk) base=vec3(.215,.205,.19); else base*=.90+.2*grain(vec2(x*.9,y*.07),256.)-.10*smoothstep(.55,.8,grain(v_way*.13+7.,64.));
      base*=mix(vec3(1.),mix(vec3(.5),look.rgb,.6)*2.,close); if(steps){ float t=fract(y/.32); base*=mix(.62,1.,smoothstep(.0,.12+fw.y,t))*(t>.86?1.18:1.); }
      if(!walk&&!steps&&n==n&&dot(n,up)>.3){ float lanes=mod(code,16.), gone=step(15.5,code)*step(code,31.5), off=gone>.5?9.:5., lane=(2.*cw-.8)/max(lanes,1.), u=(x+cw-.4)/lane, k=floor(u+.5), line=0.; if(k>.5&&k<lanes-.5) line=one((u-k)*lane,fw.x,-.065,.065)*row((y-off*.5)/(3.+off),fw.y/(3.+off),0.,3./(3.+off)); line=max(line,gone*one(abs(x),fw.x,cw-.425,cw-.275)); if(v_tint.a>.002&&night>0.){ float gap=gone>.5?38.:30., i0=floor(y/gap), first=floor(v_tint.a*255.+.5)-1., pools=0.; for(float i=max(i0-1.,0.);i<i0+1.5;i++){ vec2 q=vec2(x-cw*(mod(first+i,2.)>.5?-1.:1.),y-(i+.5)*gap)/19.; float l2=dot(q,q); if(l2<1.) pools+=pow(1.+l2*5.,-1.5)*(1.-l2); } lamped=vec3(1.,.77,.52)*(pools*1.05+.12)*night; } base=mix(base,vec3(.58)*(.75+.35*grain(v_way*3.,4096.)),line*.92);
#ifdef PAVE
        if(foot<.004){ vec3 qx=dFdx(v_pos), qy=dFdy(v_pos); float det=gx.x*gy.y-gx.y*gy.x; vec3 A=normalize((qx*gy.y-qy*gx.y)*sign(det)), B=normalize((qy*gx.x-qx*gy.x)*sign(det)), N=dot(n,v)<0.?-n:n; A=normalize(A-N*dot(A,N)); B=normalize(cross(N,A))*sign(dot(cross(N,A),B)); vec2 q=mod(uv0,256.), b=floor(q/8.); vec3 h=vec3(0.,0.,1.); float rough=.9, o2=1., l2=1.;
          paveMacro(walk?3:line>.5?5:1,q-b*8.,ivec2(b),foot,vec3(dot(v,A),dot(v,B),dot(v,N)),vec3(dot(aTo.xyz,A),dot(aTo.xyz,B),dot(aTo.xyz,N)),0.,base,h,rough,o2,l2); n=normalize(A*h.x+B*h.y+N*h.z); open*=o2; hidden*=l2; }
#endif
      }
      glow=vec3(1.,.62,.3)*base*night*.16; } }
  else if(kind==6){ float near=1.-smoothstep(.01,.06,foot); base*=.8+.4*mix(.5,grain(v_way*9.,4096.),near); float s=one(v_way.x,fw.x,-1.3,1.3)*row(v_way.y/.62,fw.y/.62,.0,.42); base=mix(base,seed>.25?vec3(.27,.26,.24):vec3(.09,.07,.055),s*.9); open=1.; }
  else if(kind==7){      // the skin of a dome: standing seams, or what the old masters laid
#ifdef LEAN
    float gold=step(.2,base.r-base.b)*step(base.r*.45,base.g), hot=pow(max(dot(reflect(-v,n),aTo.xyz),0.),60.); mirror=(v_sky*.6+v_sun*hot*3.)*mix(vec3(.05),vec3(1.,.74,.32)*.75,gold); base*=1.-.7*gold; }
#else
    float a=v_way.x, t=v_way.y, code=floor(v_form.x*40.+.5), skin=mod(code,32.), pick=floor(code/32.), wa=max(fw.x,1e-5); if(wa>.5) wa=.004; vec3 other=pick<.5?vec3(.80,.78,.72):pick<1.5?vec3(.62,.42,.07):vec3(.05,.20,.09), side=normalize(cross(up,n)); float N=skin<.5?24.:skin<1.5?16.:skin<2.5?12.:skin<3.5?10.:16., x=a*N, soft=N*wa+.02;
    if(skin<.5){ float s=one(x,soft,-.05,.05); base*=1.-.35*s; n=normalize(n+side*(fract(x)-.5)*.10); }
    else if(skin<1.5){ x+=t*5.; float f=fract(x); base=mix(base,other,smoothstep(.5-soft,.5+soft,f)*(1.-smoothstep(1.-soft,1.,f))); n=normalize(n+side*cos(f*12.566)*.55); }
    else if(skin<2.5){ vec2 q=vec2(x+t*7.,x-t*7.), f=fract(q)-.5; float odd=mod(floor(q.x)+floor(q.y),2.); base=mix(base,other,odd); n=normalize(n+side*(f.x+f.y)*.8+up*(f.x-f.y)*.8); base*=1.-.4*smoothstep(.40,.5,max(abs(f.x),abs(f.y))); }
    else if(skin<3.5){ float z=t*11.+abs(fract(x)-.5)*1.6, f=fract(z); base=mix(base,other,step(.5,f)); n=normalize(n+side*sign(fract(x)-.5)*.30+up*(f-.5)*.3); }
    else n=normalize(n+side*cos(fract(x)*6.283)*.5);
    base*=.86+.28*grain(vec2(a*60.,t*9.)+seed*20.,4096.); float gold=step(.2,base.r-base.b)*step(base.r*.45,base.g); vec3 re=reflect(-v,n); float fr=.05+.95*pow(1.-clamp(dot(n,v),0.,1.),5.); vec3 seen=mix(v_sky*.32+v_sun*max(mu,0.)*.06,v_sky*1.15,smoothstep(-.12,.35,dot(re,up))); float hot=pow(max(dot(re,aTo.xyz),0.),60.);
    mirror=(seen+v_sun*hot*3.*sunShade(v_pos,n))*mix(vec3(fr*.6),vec3(1.,.74,.32)*.75,gold); base*=1.-.7*gold; }
#endif
  else if(kind==9){      // signs one above another, each lit from within
    float cellAt=floor(v_way.y), fy=fract(v_way.y), frame=max(step(.94,fy),step(fy,.06)); base=vec3(.30);
#ifndef LEAN
    if(v_form.w>.5){ float gap=step(.12,hash(vec2(cellAt,seed*37.))); vec3 board=.5+.5*cos(6.28*(hash(vec2(cellAt,seed*91.))+vec3(0.,.33,.67))); board=mix(vec3(dot(board,vec3(.33))),board,.75)*.6; vec3 name=board;
      if(sLook.w>.5){ vec2 cell=vec2(mod(floor(seed*63.)+cellAt*3.,8.),sLook.w-1.), at=vec2((v_way.x-.5)*.9+.5,.70-.40*fy); name=textureLod(tex8,vec3((cell+at)*.125,10.),log2(max(foot*150.,1.))).rgb; name*=name; }
      name=mix(vec3(.62,.62,.58),name,gap); base=mix(name*.9,vec3(.22),frame); glow=name*night*.85*(1.-frame)*step(.15,hash(vec2(cellAt,seed*13.))); }
#endif
    }
  else if(kind==5&&seed>.99) glow=vec3(1.,.76,.46)*2.2*night*smoothstep(.2,-.4,dot(n,up));
  // Forty years without paint: soot under every ledge, moss where water stands, plates that fell off and left the grey wall.
#ifndef LEAN
  if(use==10&&(kind==0||kind==1)){ vec2 m=kind==0?v_way*vec2(max(v_form.x,.3),3.1):v_way; float a=grain(m*.35+seed*23.,4096.), b=grain(m*1.9+seed*5.,4096.), run=grain(vec2(m.x*1.4,m.y*.09)+seed*41.,4096.); base*=mix(.62,1.05,a)*mix(1.,.55,smoothstep(.5,.85,run)*(kind==0?1.:0.)); vec3 moss=mix(vec3(.050,.062,.026),vec3(.10,.10,.045),b); float wet=kind==1?smoothstep(.42,.62,a*.6+b*.4):smoothstep(3.2,0.,v_tall)*smoothstep(.35,.6,a*.5+b*.5); base=mix(base,moss,wet*.8); }
#endif
  // Snow on roofs and ledges; it slides off what is steep and off sheet iron first.
  if(aSeason.x>0.&&!(kind==3&&v_form.x*40.<79.5)){ vec3 bare=base; base=snowed(base,relief?normalize(mix(normalize(v_n),n,.6)):n,up,kind==2?.95:kind==7?.45:1.); mirror*=1.-clamp(length(base-bare)*1.4,0.,1.); }
  else if(aSeason.x>0.) base=snowed(base,n,up,abs(v_way.x)>v_form.w?.5:.12);
  float nl=max(dot(n,aTo.xyz),0.), shade=nl>0.?sunShade(v_pos,relief?normalize(v_n):n)*hidden:0.; if(kind==4||kind==5) open=1.;
  vec3 wn=townWay(n), wall=townWay(normalize(v_n)); float sunny=dot(normalize(v_n),aTo.xyz)>0.&&mu>0.?(known>0.?mix(1.,townFree(stead+wall*.5,townWay(aTo.xyz),jit,260.),known):1.):0.; if(known>0.) shade*=sunny;
  sees*=mix(1.,(.56+.44*dot(n,up))/max(over,.12),relief?.6:1.); vec4 back=townBounce(stead,relief?normalize(wn+wall):wn);      // what hangs over a wall has light from the wall
  vec3 light=v_sun*nl*shade*smoothstep(-.02,.04,mu)+v_sky*open*sees+mix((v_sun*max(mu,0.)*.6+v_sky*.4)*.30*(1.-.75*dot(n,up))*mix(.42,1.,clamp(v_tall/16.,0.,1.)),back.rgb,back.a)*open;
  // The hollows of a relief are lit by the sunny wall around them, too small a thing for the probes.
  if(relief) light+=v_sun*max(dot(normalize(v_n),aTo.xyz),0.)*(1.-hidden)*sunny*.16;
  { float lamps=known*smoothstep(130.,80.,dist); light+=mix(vec3(1.,.64,.36)*night*.34*exp(-v_tall/8.)*(kind==0||kind==5?1.:.2)+lamped,townLamps(stead,wn),lamps);
#ifndef LEAN
    if(night>0.&&dist<220.) light+=carLight(v_pos*hOffset.w,n)*night;
#endif
  }
  light+=vec3(1.,.74,.5)*night*.03+torchOn(v_pos,n,relief?normalize(v_n):n,hOffset.w);
  vec3 c=base*light+mirror+glow; o_color=vec4(rtsEncodeScene(c*v_left+v_haze),1.); }
