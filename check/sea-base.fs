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
#define SEA_FRAGMENT
#define SEA_MURK
#define SEA_MURK_SHEET
vec3 place(vec3 p) { float d=length(p); return d>50.0 ? p*(50.0*(1.0+log(d/50.0))/d) : p; }
float unplace(float d) { return d>50.0 ? 50.0*exp(d/50.0-1.0) : d; }
#ifndef SEA_FRAGMENT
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

float whirlSink_(vec3 p){ float h=aWhirl[8].x; if(aWhirl[0].w<=0.) return 0.; for(int i=0;i<4;i++){ float a=aWhirl[i].w; if(a>0.){ float q=length(p-aWhirl[i].xyz)/a; if(q<16.) h-=aWhirl[4+i].x*(1.5707963-atan(q*q))*(1.-smoothstep(10.,16.,q)); } } return h; }
#define place(x) (vPos+=up*whirlSink_(vStill),place(x))

float sandDrop_(float g,float space){ float lift=.08+space*.05; return clamp(.6*(g+lift)-g,0.,lift*.9); }
float sandNear_(float w){ return w>.004&&w<.21 ? .21/w : 1.; }
#undef place
#define LOW_ (vPos*(1.-min(nearer/max(length(vPos),1e-3),.3))/uClip.w)
#define place(x) (vCoast_=coast_,vPos+=up*(whirlSink_(vStill)-(vSand>0.?sandDrop_(-dot(vPos,up),space)*vSand:0.)),place(LOW_)*(vSand>0.?sandNear_((uClipOf*vec4(LOW_,1.)).w):1.))

vec2 coastWind_(float y){
  float side=y<0.?-1.:1.;
  bool trades=aWhirl[8].w>.5||abs(y)<.5||abs(y)>.8829476;
  return trades?vec2(-.9004471,-side*.4349655):vec2(.921061,side*.3894183);
}

float bedLevel(vec2 q,int l);
out vec4 vCoast_;
vec4 coast_=vec4(0.);
vec4 coastRoute_(vec2 q,float d,float y,float exposure){
  float r=length(q);
  if(r>=410.||d<=0.||d>=300.||exposure<.01||aWhirl[8].w<0.||aWhirl[0].w>0.||aHot.w>.5) return vec4(0.);
  vec2 e=vec2(8.,0.);
  vec2 hi=vec2(bedLevel(q+e,1),bedLevel(q+e.yx,1));
  vec2 lo=vec2(bedLevel(q-e,1),bedLevel(q-e.yx,1));
  // The bed clips land at +2 m. A central difference alone then halves
  // the grade at a wall, projecting wave crests past it and back out.
  // Keep the seaward half of each difference where it is steeper.
  vec2 rise=sign(hi-lo)*max(abs(hi-lo)*.5,-min(hi,lo)-d)/e.x;
  float b=length(rise);
  if(b<=.32) return vec4(0.);
  vec2 n=rise/b, wind=coastWind_(y);
  float x=d/b;
  if(x>=76.) return vec4(0.);
  // Require actual land beyond the slope. A submerged ridge and an open
  // beach keep their ordinary breakers. The longer shadow lies downwind.
  float dry=bedLevel(q+n*min(12.+x,84.),1);
  float rock=smoothstep(1.,6.,r)*smoothstep(.32,.85,b)*smoothstep(-.4,1.3,dry)*smoothstep(.01,.14,exposure)
            *(1.-smoothstep(290.,410.,r))*(1.-smoothstep(220.,300.,d));
  float touch=rock*(1.-smoothstep(1.,38.,x));
  float back=max(-dot(n,wind),0.);
  float lee=rock*smoothstep(.05,.8,back)*(1.-smoothstep(3.,76.,x/max(back,.1)));
  // q + n*x projects onto the wall: the phase gradient along its normal
  // vanishes there. The tangent reverses on opposite sides of the nose.
  return vec4(n*touch,x*touch,lee);
}
vec4 coastMove_(vec4 m){
  m.xy-=coast_.xy*dot(m.xy,coast_.xy);
  m.xyz*=1.-.86*coast_.w;
  return m;
}
// seaMove's five bands use the sole textureLod in the pinned sea vertex
// shader. Determine the route once, at the longest band. Leave seaFront
// and seaSwash in the original coordinates of the beach.
#define textureLod(s,u,l) (coast_=(i==0?(uRows.y<.5&&wState.x>0.?coastRoute_(q,d,cross(wEast.xyz,wNorth.xyz).y,open.x):vec4(0.)):coast_),coastMove_(textureLod(s,vec3(seaUv(q+coast_.xy*coast_.z,i),float(i)),l)))
#endif

layout(std140) uniform U0 { mat4 uClipOf; vec4 uLens,uX,uY,uZ,uClip,uUp,uA,uB,uSun,uGrid,uSize,uBed[6],uKd,uLost,uMore,uRows,uTint; };
// up.w: height of the eye over the still sea, a.w: radius of the sea, b.w: a pixel at one metre, sun.w: height of the star, kd.w: water over the eye, lost.w: the eye is under water, rows.x: pictures stand on their head, rows.y: no heights but those of the pictures
vec2 seaRows(vec2 uv){ return uRows.x>0.5?vec2(uv.x,1.-uv.y):uv; }    // between a place in a picture and the same place in the view, y up
vec3 lensRay(vec2 uv){ vec2 s=(uv*2.-1.-uLens.zw)*uLens.xy; return normalize(uX.xyz*s.x+uY.xyz*s.y-uZ.xyz); }
float lensAlong(vec3 d){ return max(-dot(d,uZ.xyz),1e-4); }
// Metres to what the depth of a picture shows along a ray; back: one less depth.
float lensFar(float back,float along){ return back<=0.?1e30:unplace(uClip.x/(back+uClip.y)/along)*uClip.w; }

uint hsh(ivec3 p,uint s){ uvec3 q=uvec3(p); uint h=s*0x9E3779B1u; h=(h^q.x)*0x85EBCA77u; h^=h>>15; h=(h^q.y)*0xC2B2AE3Du; h^=h>>13; h=(h^q.z)*0x27D4EB2Fu; h^=h>>16; return h*0x165667B1u^(h>>11); }
vec3 h3(uint h){ return vec3(h&1023u,(h>>10)&1023u,(h>>20)&1023u)/1023.; }
// Gradient noise; b: lattice cell, f: position from it.
float noisy(ivec3 b,vec3 f,uint s){ vec3 fl=floor(f); ivec3 i=b+ivec3(fl); vec3 w=f-fl, u=w*w*w*(w*(w*6.-15.)+10.); float v=0.;
  for(int k=0;k<8;k++){ ivec3 c=ivec3(k&1,k>>1&1,k>>2); vec3 m=mix(1.-u,u,vec3(c)); v+=m.x*m.y*m.z*dot(h3(hsh(i+c,s))*2.-1.,w-vec3(c)); } return v*1.5; }
uniform highp sampler2DArray tex0;uniform highp sampler2DArray tex1;
#define SEA_MOVE tex0
#define SEA_SLOPE tex1

layout(std140) uniform U1 { vec4 wEast,wNorth,wState,wTurn[5],wFrom[5],wAt[8]; ivec4 wCell[8]; };   // east.w: seconds, north.w: gravity; state: wind, rest of the slopes, beach
vec2 seaQ(vec3 p){ return vec2(dot(p,wEast.xyz),dot(p,wNorth.xyz)); }
vec2 seaUv(vec2 q,int i){ vec4 r=wTurn[i]; return wFrom[i].xy+vec2(r.x*q.x+r.y*q.y,r.x*q.y-r.y*q.x); }
float seaNoise(vec2 q,int i,float wx,float wy,float t,uint s){ return noisy(ivec3(wCell[i].xy,0),vec3(wAt[i].xy+q/vec2(wx,wy),t),s); }     // fixed to the planet
float seaShoal(int i,float d,float open){ return (1.-exp(-max(d,0.)/wTurn[i].w))*(i>2?mix(.4,1.,open):open); }     // ripples need no run
// A wind is never even.
float seaGust(vec2 q,float pix){ float a=smoothstep(400.,130.,pix), b=smoothstep(90.,30.,pix), g=0.; if(a>0.) g+=.30*a*seaNoise(q,0,1900.,900.,wEast.w*.004,401u); if(b>0.) g+=.35*b*seaNoise(q,1,430.,270.,wEast.w*.012,402u); return clamp(1.+g,.5,1.5); }
// All of it follows the smooth bed: the cells of the sharp one are metres wide, and an aslant shore would cut the fronts into teeth.
// wide: the part of a wave its front takes. A mesh gives it three of its points at least; what is thinner stands up in single triangles.
vec4 seaFront(vec2 q,float dc,float wide){
  float in1=smoothstep(8.,3.,dc)*smoothstep(-.35,.05,dc)*wState.x; if(in1<=0.) return vec4(0.);
  float n=seaNoise(q,2,137.,137.,.5,411u)+.4*seaNoise(q,3,41.,41.,.5,413u);
  float ph=(wEast.w+2.*sqrt(max(dc,0.)/wNorth.w)/wState.z)/8.98246+n*.55, u=fract(ph), low=max(dc,0.);
  float set=clamp(.80+1.15*seaNoise(q,4,71.,71.,ph*.61,412u)+.6*seaNoise(q,5,19.,19.,ph*.83,414u),.06,1.4);     // no two waves alike, none the same along the beach
  float H=min(.42*low+.10,.80)*set*in1, face=smoothstep(1.-wide,1.,u), back=exp(-u*4.6), br=smoothstep(2.3,1.,low)*smoothstep(.2,.6,set);
  float e=clamp((u-1.+wide)/wide,0.,1.), grow=dc>.02?H*(6.*e*(1.-e)/wide-4.6*back)/(sqrt(wNorth.w*dc)*wState.z*8.98246):0.;
  float wash=smoothstep(.55,.12,dc)*(.30+.62*exp(-u*2.6));     // the strip of white water a wave leaves along the sand
  return vec4(H*(face+back-.22),in1*max(br*min(set*1.25,1.2)*(max(face*face,exp(-u*6.5))+.05),wash*1.1),in1*max(br,wash*8.),grow); }
// How high a beach is washed over the still sea, on average, metres. b: slope of the sand. Some five metres of the way on any beach, none up a wall.
float seaReach(float b,float surf){ return surf*wState.x*clamp(4.5*b,.08,.42)*smoothstep(.6,.3,b); }
// The wave's last way, up the sand and back. Where a front comes to the edge of the still sea, the water goes on as a stone thrown uphill does:
// fast up, slower back, and it ends as the next one comes. z: height of the sand over the still sea, rise: slope of the smooth bed.
// Gives metres of water on the sand, foam, wet sand, its gloss; slip: metres the water has gone, for what floats on it.
vec4 seaSwash(vec2 q,float z,vec2 rise,float surf,float pix,out vec2 slip){ slip=vec2(0.); float b=length(rise), reach=seaReach(b,surf); if(reach<.004||z>reach*2.2) return vec4(0.);
  float n=seaNoise(q,2,137.,137.,.5,411u)+.4*seaNoise(q,3,41.,41.,.5,413u), ph=wEast.w/8.98246+n*.55, near=smoothstep(2.,.5,pix);
  float set=clamp(.85+.55*seaNoise(q,4,71.,71.,ph*.61,412u)+.3*seaNoise(q,5,19.,19.,ph*.83,414u),.35,1.45);                     // the wave that was in the surf
  if(near>0.){ ph+=.05*near*seaNoise(q,6,12.,12.,ph*.3,415u); set*=1.+near*(.20*seaNoise(q,6,12.,12.,ph*.4,416u)+.13*seaNoise(q,7,6.,6.,ph*.6,417u)); }       // tongues
  float u=fract(ph), x=pow(min(u/.93,1.),.65), P=4.*x*(1.-x), up=smoothstep(0.,.05,u)*(1.-smoothstep(.22,.42,u)), Z=reach*set*(P*1.06-.06), s=(Z-z)/max(b,.02);
  float wall=max(pix*.7,.03), in1=smoothstep(-wall,wall,s), film=max(Z-z,0.)*mix(.22,.5,up);
  float foam=in1*(mix(.42,1.05,up)*exp(-max(s,0.)/mix(.22,1.1,up))+mix(.16,.62,up)*(1.-.45*u)*exp(-max(s,0.)/7.));
  float edge=reach*(1.28+.18*seaNoise(q,5,19.,19.,.5,418u)), wet=smoothstep(edge*1.12,edge*.9,z);                                 // what the last waves reached stays wet
  slip=rise/max(b,1e-3)*(reach/max(b,.05)*P); return vec4(film,foam,max(wet,in1),max(in1,wet*mix(.8,.3,up)*exp(-2.5*max(z-max(Z,0.),0.)/reach))); }
vec4 seaSurf(vec2 q,float dc,float d){ return seaFront(q,dc,.12); }
// spacing: of the points that are moved. rise: slope of the smooth bed.
vec3 seaMove(vec2 q,float d,float dc,float spacing,vec2 open,float rise){ vec3 m=vec3(0.); float g=seaGust(q,spacing);
  for(int i=0;i<5;i++){ float lod=log2(max(spacing*wTurn[i].z,1e-3))+1.5; if(lod>7.) continue; m+=textureLod(SEA_MOVE,vec3(seaUv(q,i),float(i)),max(lod,0.)).xyz*seaShoal(i,d,open.x)*(i>2?g:1.); }
  m*=wState.x; if(spacing<8.&&dc<14.){ float wide=max(.12,3.*spacing*rise/(sqrt(wNorth.w*max(dc,.05))*wState.z*8.98246)); m.z+=seaFront(q,dc,min(wide,.6)).x*open.y*smoothstep(8.,2.5,spacing)*smoothstep(.9,.4,wide); }
  m.z=max(m.z,-.6*max(d,0.)); return m; }                // a trough does not lay the bed bare
#ifdef SEA_FRAGMENT
vec4 seaSlope(vec2 q,float d,float pix,float open,out float foam){ vec2 s=vec2(0.), v=vec2(wState.y); foam=0.; float g=seaGust(q,pix);
  for(int i=0;i<5;i++){ float a=seaShoal(i,d,open)*(i>2?g:1.); vec2 u=seaUv(q,i); vec4 t=texture(SEA_SLOPE,vec3(u,float(i)));
    // The coarsest level still has a pattern: repeated a thousand times in a pixel it weaves a cloth over a far sea. Its middle is the mean.
    float mean=smoothstep(24.,64.,pix*wTurn[i].z); t=mix(t,vec4(0.,0.,textureLod(SEA_SLOPE,vec3(.5,.5,float(i)),16.).zw),mean);
    s+=t.xy*a; v+=max(t.zw-t.xy*t.xy,0.)*a*a; if(i<3) foam+=mix(texture(SEA_MOVE,vec3(u,float(i))).w,textureLod(SEA_MOVE,vec3(.5,.5,float(i)),16.).w,mean)*a*a*g; }
  return vec4(s*wState.x,v*wState.x+2e-5); }
#endif

uniform highp sampler2D tex2;
float bedLevel(vec2 q,int l){ float c=2.*exp2(float(2*l)); vec2 u=q/c+uBed[l].xy, f=floor(u); ivec2 i=ivec2(f)+ivec2(uBed[l].zw)+128, o=ivec2(l*128,0); u-=f;
  return mix(mix(texelFetch(tex2,(i&127)+o,0).r,texelFetch(tex2,((i+ivec2(1,0))&127)+o,0).r,u.x),mix(texelFetch(tex2,((i+ivec2(0,1))&127)+o,0).r,texelFetch(tex2,((i+ivec2(1,1))&127)+o,0).r,u.x),u.y); }
// Which level holds a place; its fraction leads over to the next.
float bedOf(vec2 q,float step){ float d=max(abs(q.x),abs(q.y)), a=log2(max(d,1.)/104.)*.5+1., b=log2(max(step,2.)/2.)*.5; return clamp(max(a,b),0.,5.); }
float bedAt(vec2 q,float level){ int l=int(floor(level)); float t=smoothstep(.65,1.,level-float(l)); float h=bedLevel(q,l); return t>0.&&l<5?mix(h,bedLevel(q,l+1),t):h; }
// x: the share of an open sea's waves, y: of its surf. That breaks only where the bed rises away from the open sea: one front after another, no rings round a hole.
vec4 openLevel(vec2 q,int l){ float c=2.*exp2(float(2*l)); vec2 u=q/c+uBed[l].xy, f=floor(u); ivec2 i=ivec2(f)+ivec2(uBed[l].zw)+128, o=ivec2(l*128,0); u-=f;
  return mix(mix(texelFetch(tex2,(i&127)+o,0),texelFetch(tex2,((i+ivec2(1,0))&127)+o,0),u.x),mix(texelFetch(tex2,((i+ivec2(0,1))&127)+o,0),texelFetch(tex2,((i+ivec2(1,1))&127)+o,0),u.x),u.y); }
vec2 seaOpen(vec2 q,float level,vec2 rise){ int l=int(floor(level)); float t=smoothstep(.65,1.,level-float(l)); vec4 o=openLevel(q,l); if(t>0.&&l<5) o=mix(o,openLevel(q,l+1),t);
  return vec2(o.y,smoothstep(.35,.8,o.y)*smoothstep(-.7,.5,-dot(rise,o.zw)/(length(rise)+.004))); }
// Land has no run of the wind of its own: a beach of height h takes that of the water before it.
// A mean of five places in a fan: from one place alone a beach that bends had wet sand end as if cut with a knife.
vec2 beachOpen(vec2 q,float level,vec2 rise,float h){ float b=max(length(rise),.03), far=clamp(h,0.,2.)/b+6.; vec2 o=vec2(0.), a=-rise/b, s=vec2(-a.y,a.x);
  for(int i=0;i<5;i++){ float k=float(i)-2.; o+=seaOpen(q+(a*(1.-.09*k*k)+s*k*.45)*far*(1.+.2*abs(k)),level,rise); } return o*.2; }
// The bed without its small forms and without the corners of the cells: height, slope east and north.
vec3 bedSoft(vec2 q,float level){ float e=exp2(2.*floor(level)); float a=bedAt(q+vec2(-e,-e),level), b=bedAt(q+vec2(e,-e),level), c=bedAt(q+vec2(-e,e),level), d=bedAt(q+vec2(e,e),level); return vec3((a+b+c+d)*.25,(b+d-a-c)/(4.*e),(c+d-a-b)/(4.*e)); }

uniform highp sampler2D tex5; uniform highp sampler2D tex6; uniform sampler2D tex3;uniform sampler2D tex4;uniform sampler2D tex7;
layout(location=0) out vec4 o;
vec3 skyAt(vec3 R,vec3 up,float lod){ float z=dot(R,up); vec3 h=R-up*z, s=uSun.xyz-up*dot(uSun.xyz,up); float a=acos(clamp(dot(h,s)/max(length(h)*length(s),1e-6),-1.,1.))/3.14159265; return textureLod(tex3,vec2(a,sqrt(asin(clamp(z,.0004,1.))/1.5707963)),lod).rgb; }
// How far the ground is that a pixel sees. The depth of a plane is even across the picture, so it is mixed unless an edge runs there.
float groundFar(vec2 uv,vec3 d){ vec2 z=vec2(textureSize(tex5,0)), q=uv*z-.5, f=floor(q); q-=f; vec4 h; for(int i=0;i<4;i++) h[i]=1.-texelFetch(tex5,clamp(ivec2(f)+ivec2(i&1,i>>1),ivec2(0),ivec2(z)-1),0).r;
  float lo=min(min(h.x,h.y),min(h.z,h.w)), hi=max(max(h.x,h.y),max(h.z,h.w)), b=mix(mix(h.x,h.y,q.x),mix(h.z,h.w,q.x),q.y); if(hi>lo*1.15) b=q.y<.5?(q.x<.5?h.x:h.y):(q.x<.5?h.z:h.w); return lensFar(b,lensAlong(d)); }
// Height of the ground among four points of its sheet. A ray that meets the sea close under the horizon passes over the deep bed and sees no
// ground at all: such points say nothing of a shore. -61 where all four are so: open sea.
float shoreMix(vec4 h,vec2 q){ vec4 w=vec4((1.-q.x)*(1.-q.y),q.x*(1.-q.y),(1.-q.x)*q.y,q.x*q.y)*(1.-step(vec4(5e4),h)); float n=w.x+w.y+w.z+w.w; return n<1e-3?-61.:dot(clamp(h,-60.,60.),w)/n; }
// Does a point of the picture with ground of height h say anything of the water at `dist`? Not where no ground is seen, and not where land lies
// far behind: the ray passes over the deep and meets an island, or its shallows, under the horizon. Nor land far before it: a rock is no shore of the sea behind it.
bool farPoint(vec2 uv,float h,vec3 d,float dist){ if(h>5e4) return false; if(h<-90.||dist>2e5) return true; ivec2 z=textureSize(tex5,0); float steep=max(-dot(d,normalize(uUp.xyz*(uUp.w+uA.w)+d*dist)),.002);
  float t=lensFar(1.-texelFetch(tex5,clamp(ivec2(uv*vec2(z)),ivec2(0),z-1),0).r,lensAlong(d)); return h>0.&&t<dist*.85?false:t<dist*1.05+max(-h,0.)*1.3/steep; }
uniform sampler2D tex8;uniform sampler2D tex9;uniform sampler2D tex10;
#define AIR_TRANS tex8
#define AIR_MULTI tex9
#define AIR_SKY tex10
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

#ifdef SEA_FRAGMENT

vec2 coastWind_(float y){
  float side=y<0.?-1.:1.;
  bool trades=aWhirl[8].w>.5||abs(y)<.5||abs(y)>.8829476;
  return trades?vec2(-.9004471,-side*.4349655):vec2(.921061,side*.3894183);
}

// Other passes share the sea optics but have no sea grid. Only the
// surface call of seaSlope reads this varying.
in vec4 vCoast_;
vec4 coast_=vec4(0.);
// The large waves lose height in the lee, but short wind ripples still
// cross it. Ease their displacement to avoid stretching glints into arcs.
vec2 coastRipple_(){ return coast_.xy*coast_.z*(1.-.72*coast_.w); }
vec4 coastSlope_(vec4 s,inout float foam,out vec2 a,out vec2 b,out float blend,vec2 q){
  float contact=dot(coast_.xy,coast_.xy), quiet=1.-.86*coast_.w;
  // Only steer a share of the visible slopes. The unresolved ripples
  // (s.zw) still broaden the reflected sun even when whitecaps die out.
  s.xy-=.20*coast_.xy*dot(s.xy,coast_.xy);
  s.xy*=1.-.10*coast_.w;
  foam*=quiet*quiet;
  // Carry the bubbles with the projected current. Cross-fade two short
  // journeys as in Whirl so a stationary shear never stretches indefinitely.
  vec2 wind=coastWind_(cross(wEast.xyz,wNorth.xyz).y);
  vec2 along=wind-coast_.xy*dot(wind,coast_.xy);
  float t=fract(wEast.w*.25);
  vec2 start=q+wAt[6].xy*12., step4=along*(5.*contact*quiet);
  a=start-step4*t; b=start-step4*fract(t+.5); blend=max(abs(2.*t-1.),.001);
  return s;
}
#endif
vec3 seaLamp(vec3 p,vec3 n){ return 3.14159*torchLight(p,n); }
vec3 seaLampShine(vec3 p,vec3 n,float k){ return aTorch.x>0.?torchShine(p,n,k):vec3(0.); }

vec3 sandTint_=vec3(1.);
vec3 seaOut(vec3 L){ L*=sandTint_; sandTint_=vec3(1.); if(any(equal(floatBitsToUint(L)&uvec3(0x7f800000u),uvec3(0x7f800000u)))) L=airSky(dot(normalize(aEye.xyz),aTo.xyz))*vec3(.02,.03,.035); return rtsEncodeScene(L); }

#ifdef SEA_FRAGMENT
// The last way of a wave, seen from a step away. Its edge goes by the lumps of the sand, from half a metre to a few centimetres; first comes clear water a finger wide, then single bubbles, then foam;
// and what it wetted before dries in patches, not along a line.
float lump_(vec2 q,int k,uint s){ return noisy(ivec3(wCell[7].xy*k,0),vec3((wAt[7].xy+q/6.)*float(k),.5),s); }
vec4 softSwash_(vec2 q,float z,vec2 rise,float surf,float pix,out vec2 slip,vec2 screen,vec4 bed,float coverage){
  float a=1.-smoothstep(.10,.40,pix), n1=0., n2=0., n3=0.; if(a>0.) n1=a*lump_(q,9,431u); if(pix<.08) n2=(1.-smoothstep(.02,.08,pix))*lump_(q,37,432u); if(pix<.02) n3=(1.-smoothstep(.004,.02,pix))*lump_(q,150,433u);
  float b=length(rise), reach=seaReach(b,surf); float face=min(fwidth(dot(q,rise)/max(b,1e-3)),.5);      // what a pixel covers up the sand: seen flat, far more than across, and the edge has to be as wide
  vec4 w=seaSwash(q,z+max(b,.02)*(n1*.26+n2*.10+n3*.03),rise,surf,max(pix,face),slip); if(a<=0.||reach<.004) return w;
  float behind=w.x/(max(b,.02)*.32), lip=smoothstep(.05,1.15,behind*(1.+n1*.8+n2*.6)+n2*.10+n3*.06), film=smoothstep(0.,.004,w.x);
  // The ground keeps the footprint. The water carries the advancing
  // film and foam. Retain the old swash for surfaces without terrain.
  float local=1.-step(.5,aHot.w);
  w.y=mix(w.y,min(w.y,1.)*lip,a);
  float edge=reach*(1.28+.18*seaNoise(q,5,19.,19.,.5,418u));
  float damp=(1.-local)*(1.-smoothstep(edge*.72,edge*1.58,z+reach*(n1*.75+n2*.40+n3*.15)));
  // Keep the original sea footprint at a=0, including the early return.
  w.w=mix(w.w,w.w*mix(damp,1.,film),a); w.z=mix(w.z,max(damp,film),a);
  // slip follows each tongue up the beach and back. The two sizes of streak travel a little
  // slower than its foam. At the end of the return the grains fall out of the thinning film.
  if(coverage>0. && w.x>.0005 && uMore.y>0. && b<.32){
    float ground=textureLod(tex7,screen,0.).a;
    float loose=smoothstep(.55,.74,ground)*clamp(4.*(1.-ground),0.,1.);
    float travel=length(slip)*max(b,.05)/reach;
    float lift=loose*a*smoothstep(.02,.09,reach)*(1.-smoothstep(.18,.32,b))*smoothstep(.0,.45,travel);
    if(lift>0.){
      vec2 p=q+wAt[6].xy*12.;
      // Filter the existing 512 px foam map for both scales even inside this branch.
      float level=log2(max(.25,max(pix,face)*(512./3.)));
      float clouds=textureLod(tex4,(p-slip*.82)/3.,max(level,0.)).r;
      float grains=textureLod(tex4,(p-slip*.66).yx/.75,max(level+2.,0.)).g;
      float stirred=lift*smoothstep(.0005,.018,w.x)*(.55+.45*min(w.y,1.))*(.12+.88*smoothstep(.24,.74,.72*clouds+.28*grains));
      // beach() uses six optical depths per metre. Change that one extinction, leave
      // the wet footprint, foam and the separate open-water Turbid field alone.
      w.x+=.16*stirred;
      sandTint_=mix(vec3(1.),clamp(bed.rgb/vec3(.20,.20,.16),.45,1.7),stirred*(1.-min(w.y,1.)));
    }
  }
  return w; }
#define seaSwash(Q,Z,R,F,P,S) softSwash_(Q,Z,R,F,P,S,uv,sheet,vLie.y)
#endif

#ifdef SEA_FRAGMENT
#define seaSurf(q,dc,d) (aHot.w>.5 ? vec4(0.) : seaSurf(q,dc,d))
vec3 seaPlace_(){ vec3 p=vec3(0.); if(length(aEye.xyz)>aSize.x){ vec3 d=normalize(aPixel[0].xyz*gl_FragCoord.x+aPixel[1].xyz*gl_FragCoord.y+aPixel[2].xyz); float t=hit(aEye.xyz,d,aSize.x).x; if(t>0.&&t<1e29) p=d*t; } return p; }
float whirlSun_();
float seaOpen_(){ float w=whirlSun_(); if(aRoofMap.x<=0.) return w; vec3 p=seaPlace_(); vec2 o=cloudOpen(p); if(starHalf()>0.){ vec3 x=normalize(aRoofX.xyz), y=normalize(aRoofY.xyz); for(int i=0;i<8;i++){ float a=float(i)*2.39996; o+=cloudOpen(p+(x*cos(a)+y*sin(a))*650.*sqrt(float(i)+1.)); } o/=9.; } return (o.x+o.y)*w; }
float seaWidth_(float a){ return aHot.w>.5?0.:fwidth(a); }
vec2 seaWidth_(vec2 a){ return fwidth(a); }
float seaStep_(float a,float b){ return starHalf()>0.?0.:step(a,b); }
vec3 seaDisc_(vec3 R,vec3 up,float lod){ if(starHalf()<=0.) return vec3(0.); const vec3 P=vec3(0.,1.,0.); float mu=dot(up,aTo.xyz), sg=(exp2(lod)-1.)/28., open=clamp(seaOpen_(),0.,1.), b=.03+min(.15*sg,.05); vec3 t=up*min(.8*sg,.25);
  float k=.28*starDisc(R,P,b)+.22*(starDisc(normalize(R+t*.6),P,b)+starDisc(normalize(R-t*.6),P,b))+.14*(starDisc(normalize(R+t*1.4),P,b)+starDisc(normalize(R-t*1.4),P,b));
  k=mix(.3*starDisc(R,P,.45),k,open); return airSun(aSize.x,max(mu,.02))*smoothstep(-.3,.05,mu)*.25*k/(1.+k*.35); }
#ifdef SUNS
vec3 seaStar_(float r,float mu){ airUp=normalize(aEye.xyz+seaPlace_()); vec3 l=airClose(r,mu)*seaOpen_(); airUp=vec3(0.); return l; }
vec3 seaSkies_(float mu){ airUp=normalize(aEye.xyz+seaPlace_()); vec3 l=airSky(mu); for(int i=0;i<SUNS;i++) if(airApart(i)){ float m=dot(airUp,aMore[i].xyz); l+=moreSun(i,aSize.x,m)*max(m,0.)*.95; } airUp=vec3(0.); return l; }
#define airSky seaSkies_
#else
vec3 seaStar_(float r,float mu){ return airSun(r,mu)*seaOpen_(); }
#endif
#define airSun seaStar_
#endif
vec3 seaSky(vec3 d,vec3 s,float at){ vec3 p=vec3(0.,aSize.x+at,0.), L, T; airWalk(p,d,s,0.,max(hit(p,d,aSize.y).y,0.),24,L,T); return L+vec3(.0007,.0009,.0013)*smoothstep(.02,-.14,s.y); }

#ifdef SEA_FRAGMENT

vec2 whirlA_=vec2(0.), whirlB_=vec2(0.), whirlAt_=vec2(0.); vec4 whirlT_=vec4(0.); float whirlMix_=0., whirlLow_=0., whirlWide_=1.;
vec2 whirlTurn_(vec2 v,float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
// How much of what a ray upwards along d (east, north, up) meets is the far wall of the pit.
float whirlWall_(vec3 d){ if(whirlLow_<=.01) return 0.; float l=max(length(d.xy),1e-4), b=dot(whirlAt_,d.xy)/l, far=-b+sqrt(max(b*b+max(whirlWide_*whirlWide_-dot(whirlAt_,whirlAt_),0.),0.)); float e=whirlLow_/max(far,.05), z=d.z/l; return smoothstep(e*.65+.02,-e*.1-.02,z-e*.6)*smoothstep(0.,.25,e); }
vec4 whirlSlope_(vec2 q,float d,float pix,float open,out float foam){
  whirlMix_=0.; whirlLow_=0.; bool on=aWhirl[0].w>0.&&pix<=aWhirl[0].w*3.; int none=int(min(aWhirl[0].w,0.));      // none: zero, so that Direct3D keeps the loops as loops
  vec2 pit=vec2(0.), QA=q, QB=q; float white=0., near=0., turnA=0., turnB=0., p=aWhirl[8].y, wound=0., ridge=0.;
  for(int i=0;i<4+none&&on;i++){ vec4 W=aWhirl[i], H=aWhirl[4+i]; if(W.w<=0.) continue; vec2 v=q-seaQ(W.xyz); float r=length(v), s=r/W.w; if(s>=16.) continue;
    float s2=s*s, rim=1.-smoothstep(10.,16.,s), w=inversesqrt(1.+s2*s2)*rim; vec2 e=v/max(r,1e-4), t=vec2(-e.y,e.x);
    pit+=e*(2.*H.x*s/(W.w*(1.+s2*s2))*rim); if(i==0){ whirlLow_=H.x*max(1.5707963-atan(s2)-.27*s,0.); whirlAt_=v; whirlWide_=W.w*1.9; }
    // Where the water of this pixel was: it came round and from farther out.
    float a=-H.y*w*p, b=-H.y*w*(p<.5?p+.5:p-.5); QA+=(whirlTurn_(v,a)*(1.+.05*abs(a))-v); QB+=(whirlTurn_(v,b)*(1.+.05*abs(b))-v); turnA+=a; turnB+=b;
    // Ridges that wind round it, sharper on one side, and the foam they carry in.
    float ln=log(max(s,.04)), th=atan(v.y,v.x), sg=sign(H.y), n=noisy(ivec3(i*7,3,0),vec3(v/W.w*.9,float(i)),611u), ph=3.*th+sg*(5.2*ln+2.6*n)-H.z*3., ph2=5.*th+sg*(9.5*ln-3.8*n)-H.z*5.;
    float env=smoothstep(.10,.5,s)*exp(-s*.42)*rim, fine=smoothstep(.45,.12,pix/W.w); float c1=cos(ph), c2=cos(ph2); vec2 g1=e*(sg*5.2)+t*3., g2=e*(sg*9.5)+t*5.; float bow=min(H.x/W.w,.8);
    pit+=(g1*c1*.060+g2*c2*.022)/max(s,.3)*env*bow*fine; ridge+=(sin(ph)*.6+sin(ph2)*.4)*env*fine;
    float lane=smoothstep(.15,.95,sin(ph+1.2)+.35*sin(ph2)+.5*n), froth=smoothstep(.66,.16,s+.25*n)*.95, collar=.30*exp(-pow((s-1.15)/.6,2.)), drift=.50*lane*exp(-s*.32)*smoothstep(.2,.8,s);
    white+=(froth+collar*(.55+.75*lane)+drift+.13*exp(-s*.22))*H.w*rim*smoothstep(.0,.16,H.x/W.w+.06); near=max(near,exp(-s*.16)*rim); wound=max(wound,w); }
  if(!on) QA+=coastRipple_();
  if(on) whirlMix_=clamp(abs(2.*p-1.),1e-3,1.);
  // The engine's slope is called in one place, with or without a whirlpool: Direct3D builds each call of it anew, two seconds a piece.
  vec4 all=vec4(0.); foam=0.; float loud=max(open,.55*near)*(1.+.7*wound);
  for(int k=0;k<2;k++){ if(k==1&&!on) break; float f; vec4 s=seaSlope(k==0?QA:QB,d,pix*(1.+1.5*wound),loud,f); float m=k==0?1.-whirlMix_:whirlMix_; s.xy=whirlTurn_(s.xy,k==0?-turnA:-turnB); all+=s*m; foam+=f*m; }
  if(!on){ if(dot(coast_,coast_)>0.) return coastSlope_(all,foam,whirlA_,whirlB_,whirlMix_,q); return all; }
  // Streaks of foam: noise in the water that is carried round, drawn out by it.
  float a0=aWhirl[0].w, st=0.; for(int k=0;k<2+none;k++){ vec2 Q=k==0?QA:QB; Q-=seaQ(aWhirl[0].xyz); int c=int(aWhirl[8].z)+(k==1&&p>=.5?1:0); float n=noisy(ivec3(3,c,0),vec3(Q/a0*1.6,.5),612u)+.6*noisy(ivec3(5,c,9),vec3(Q/a0*4.3,.5),613u)*smoothstep(.3,.1,pix/a0)+.55*noisy(ivec3(9,c,4),vec3(Q/a0*11.,.5),614u)*smoothstep(.12,.04,pix/a0);
    if(a0>60.) n+=.5*noisy(ivec3(11,c,2),vec3(Q*.045,.5),615u)*smoothstep(9.,3.,pix)+.42*noisy(ivec3(13,c,6),vec3(Q*.16,.5),616u)*smoothstep(3.,.9,pix); st+=n*(k==0?1.-whirlMix_:whirlMix_); }
  white*=clamp(.82+2.6*st+.35*ridge,.04,2.2); foam+=.92*(1.-exp(-1.35*max(white,0.)))*smoothstep(40.,8.,pix/a0);
  all.xy+=pit; vec2 off=wAt[6].xy*12.; whirlA_=QA+off; whirlB_=QB+off; if(uLost.w>.5) whirlLow_=0.; return all; }
// The clear-sky table has no azimuth for the coast. Near the waves the same
// horizon and cloud light as on a wet rock follow the reflected direction.
// Keep the filtered sky for distant slopes, high views and luminous discs.
vec3 waveMirror_(vec3 R,vec3 up,float lod){
#ifdef ROUND_ON
  if(ROUND_ON>0.&&starHalf()<=0.&&uUp.w<480.&&lod<3.6){
    float rough=.30+.50*max(smoothstep(1.3,3.6,lod),smoothstep(80.,480.,uUp.w));
    return airRound(R,rough,skyAt(R,up,lod));
  }
#endif
  return skyAt(R,up,lod);
}
vec3 whirlSky_(vec3 R,vec3 up,float lod){ vec3 L=waveMirror_(R,up,lod); if(whirlLow_<=.01) return L; float m=whirlWall_(vec3(seaQ(R),dot(R,up))); return mix(L,skyAt(up,up,4.)*vec3(.05,.13,.14)+L*.06,m); }
float whirlSun_(){ return whirlLow_<=.01?1.:1.-.92*whirlWall_(vec3(seaQ(uSun.xyz),uSun.w)); }
float whirlOpen_(){ return whirlLow_<=.01?1.:mix(1.,1./(1.+1.2*whirlLow_/whirlWide_),smoothstep(0.,.2,whirlLow_/whirlWide_)); }
vec3 whirlSkies_(float mu){ return airSky(mu)*whirlOpen_(); }
#undef airSky
#define airSky whirlSkies_
#define seaSlope(q,d,x,o,f) whirlSlope_(q,d,x,o,f)
#define skyAt(R,u,l) whirlSky_(R,u,l)
#define texture(s,u) (whirlMix_>0.?(p=whirlA_,whirlT_=texture(s,u),p=whirlB_,mix(whirlT_,texture(s,u),whirlMix_)):texture(s,u))

vec4 rockSlope_(vec2 q,float d,float pix,float exposure,out float foam){
  vec4 s=seaSlope(q,d,pix,exposure,foam);
  if(uLost.w>.5||uRows.y>.5||uMore.z<=0.||aHot.w>.5||d>=48.||wState.x<=0.) return s;

  // Fade before the bed grid becomes too coarse to locate a wall. Use its horizontal
  // gradient, so a nearly vertical cliff still has a few metres of broken water.
  float lv=bedOf(q,pix);
  float power=(1.-smoothstep(1.45,1.9,lv))*(1.-smoothstep(.35,1.2,pix))
              *(1.-smoothstep(26.,48.,d))*smoothstep(.008,.11,exposure)*wState.x;
  if(power<=0.) return s;
  // Interpolate the gradients too. bedSoft alone jumps from 1 to 4 m offsets at
  // level 1, which would move the foam as the camera crosses that boundary.
  float blend=smoothstep(.65,1.,lv);
  vec2 rise=blend<1.?bedSoft(q,0.).yz:vec2(0.);
  if(blend>0.) rise=mix(rise,bedSoft(q,1.).yz,blend);
  float grade=length(rise);
  power*=smoothstep(.32,.85,grade);
  if(power<=0.) return s;
  vec2 normal=rise/grade;
  float metres=-bedAt(q,min(lv,1.))/grade;
  power*=smoothstep(-2.,-.05,metres)*(1.-smoothstep(3.,6.,metres));
  if(power<=0.) return s;

  // Same clock and world anchors as seaFront. A crest reaches the wall at phase
  // zero. The returning wash spreads more slowly and dissolves into broken streaks.
  float n=seaNoise(q,2,137.,137.,.5,411u)+.4*seaNoise(q,3,41.,41.,.5,413u);
  float ph=wEast.w/8.98246+n*.55;
  float tongues=seaNoise(q,6,12.,12.,ph*.85,415u);
  float x=max(0.,metres+.55*tongues);
  float set=clamp(.81+.6*seaNoise(q,4,71.,71.,ph*.61,412u)+.35*tongues,.28,1.);
  float arrival=fract(ph+x*.048+.12)-.12;
  float crest=1.-smoothstep(.015,.117,abs(arrival));
  float age=fract(ph+.035);
  float wash=smoothstep(0.,.09,age)*(1.-smoothstep(.18,.93,age));
  float back=x-3.8*age*(2.-age)*set;
  float lace=wash*(1.-smoothstep(.1,1.3,abs(back)));
  float froth=(.43+.58*wash)*exp(-x/(.65+1.6*wash))+.74*crest+.47*lace;
  foam=max(foam,power*set*froth);
  s.xy+=normal*power*set*(1.9*arrival*crest-.10*back*lace);
  return s;
}
#undef seaSlope
#define seaSlope(q,d,x,o,f) rockSlope_(q,d,x,o,f)
#undef skyAt
#define skyAt(R,u,l) (whirlSky_(R,u,l)+seaDisc_(R,u,l))
#define step(a,b) seaStep_(a,b)
#define fwidth(a) seaWidth_(a)
#endif

#ifdef SEA_FRAGMENT
vec4 coastSurface_(vec4 route,vec2 q,float d,float pix,float exposure,out float foam){
  coast_=route;
  return seaSlope(q,d,pix,exposure,foam);
}
#undef seaSlope
#define seaSlope(q,d,x,o,f) coastSurface_(vCoast_,q,d,x,o,f)
#endif
vec4 sheetAt(vec2 uv){ return textureLod(tex6,uv,0.); }
// The same far away, at metres `dist` along d: mixed only from points that say something of the shore there, see farPoint().
vec4 sheetFar(vec2 uv,vec3 d,float dist,out float shore){ vec2 z=vec2(textureSize(tex6,0)), q=uv*z-.5, f=floor(q); q-=f; vec4 s=vec4(0.), h=vec4(6e4); float n=0.; for(int i=0;i<4;i++){ ivec2 c=clamp(ivec2(f)+ivec2(i&1,i>>1),ivec2(0),ivec2(z)-1); vec4 t=texelFetch(tex6,c,0); if(farPoint((vec2(c)+.5)/z,t.a,d,dist)){ float w=((i&1)==1?q.x:1.-q.x)*(i>1?q.y:1.-q.y); s+=t*w; n+=w; h[i]=t.a; } } shore=shoreMix(h,q); return n<1e-3?vec4(0.,0.,0.,6e4):s/n; }
float shoreAt(vec2 uv){ vec2 z=vec2(textureSize(tex6,0)), q=uv*z-.5, f=floor(q); q-=f; vec4 h; for(int i=0;i<4;i++) h[i]=texelFetch(tex6,clamp(ivec2(f)+ivec2(i&1,i>>1),ivec2(0),ivec2(z)-1),0).a; return shoreMix(h,q); }
vec3 seaBed(vec3 rgb,vec3 Ed){ return rgb/3.14159*Ed; }
vec3 murkOf(vec4 s){ return s.a>-3e3&&s.a<4.?s.rgb:vec3(.108,.107,.072); }

// How the waves gather the light at a depth dw under a place of the surface; foot: size of a pixel there. Light bent by a slope lands a quarter of the depth times that slope aside.
// A short wave brings its light together a little way under itself; below that its rays have crossed and lie even. So the deeper the bed, the longer the shortest wave that still draws
// on it: with all of them the place on the surface a ray came through is no longer one, and the net tears into bright sheets with hard folds.
float seaCaustic(vec2 q,float dw,float foot){ vec2 c0=q, cq=q; float bend=.25*min(dw,40.)*wState.x, wide=max(foot,dw*.03); vec2 lod=vec2(log2(max(wide*wTurn[2].z,1.)),log2(max(wide*wTurn[3].z,1.))); mat2 G=mat2(1.);
  for(int k=0;k<3;k++) cq=c0+bend*(textureLod(SEA_SLOPE,vec3(seaUv(cq,2),2.),lod.x).xy+textureLod(SEA_SLOPE,vec3(seaUv(cq,3),3.),lod.y).xy);    // where on the surface the light of this place came through
  for(int i=2;i<4;i++){ float l=lod[i-2], e=(i==2?58.7:9.31)/170.*exp2(l); vec2 a=textureLod(SEA_SLOPE,vec3(seaUv(cq,i),float(i)),l).xy, b=textureLod(SEA_SLOPE,vec3(seaUv(cq+vec2(e,0.),i),float(i)),l).xy, c=textureLod(SEA_SLOPE,vec3(seaUv(cq+vec2(0.,e),i),float(i)),l).xy; G-=mat2(b-a,c-a)*(bend/e); }
  return .42+.62*min(1./(max(foot*2.,0.)+abs(G[0][0]*G[1][1]-G[0][1]*G[1][0])+.13),4.); }
// The star's light under water, from the body: bent towards the vertical.
vec3 sunUnder(vec3 up){ float mu=dot(up,uSun.xyz); vec3 s=(uSun.xyz-up*mu)*.75; return normalize(s+up*sqrt(max(1.-dot(s,s),.05))); }
vec3 daylight(float r,float mu){ return airSun(r,mu)*max(mu,0.)*.95+airSky(mu); }
// Light the water throws to an eye in it, along a ray: closed form, for daylight that fades with depth. depth: of the water over the eye.
// Up it is far brighter than down, as light under water is: a third more or less for every ten degrees near the horizon.
vec3 waterGlow(vec3 d,float t,float depth,vec3 up,vec3 E0){ vec3 E=E0*exp(-uKd.rgb*depth), e=max(uLost.rgb-uKd.rgb*dot(d,up),uLost.rgb*.12), b=uLost.rgb*uTint.rgb*exp(1.25*dot(d,up)/(1.+max(dot(d,up),0.))); float g=.86, c=dot(d,sunUnder(up)), k=1.+g*g-2.*g*c, beam=.78*exp(-depth*.018)*smoothstep(.02,.3,dot(up,uSun.xyz));
  return E*b*(1.+beam*(1.-g*g)/(k*sqrt(k))*.24)*(1.-exp(-e*t))/e*.0796; }

in vec3 vStill; in vec3 vPos; in float vSand; in vec2 vLie;
// shoreAt() from points that say something of the water at `dist`, see farPoint().
float shoreFar(vec2 uv,vec3 d,float dist){ vec2 z=vec2(textureSize(tex6,0)), q=uv*z-.5, f=floor(q); q-=f; vec4 h=vec4(6e4); for(int i=0;i<4;i++){ vec2 c=(clamp(f+vec2(i&1,i>>1),vec2(0.),z-1.)+.5)/z; float a=sheetAt(c).a; if(farPoint(c,a,d,dist)) h[i]=a; } return shoreMix(h,q); }
// Where the picture shows the bed that lies under the place p of the still sea: the ray that meets the water there meets a bed kilometres behind it,
// and every tile and shelf of that one was a block of another colour on the water. h: of the bed the ray meets. z: how sure, 0 outside the picture or behind an island.
vec3 seaUnder(vec3 p,vec3 up,float h,vec2 uv){ vec2 r=uv; float in_=0.; vec3 B=p; h=h>5e4?-60.:min(h,-.5);
  for(int i=0;i<3;i++){ B=p+up*h; vec3 b=vec3(dot(B,uX.xyz),dot(B,uY.xyz),dot(B,uZ.xyz)); vec2 u=(b.xy/max(-b.z,1e-3)/uLens.xy+uLens.zw)*.5+.5, e=min(u,1.-u); in_=smoothstep(.002,.05,min(e.x,e.y)); if(in_<=0.) return vec3(uv,0.);
    r=clamp(seaRows(u),.002,.998); float a=sheetAt(r).a; if(a>-.02) return vec3(uv,0.); h=max(a,-9e3); }
  return vec3(r,in_*smoothstep(.35,.15,abs(groundFar(r,normalize(B))/length(B)-1.))); }
// A beach under w=seaSwash(): laid over the ground as it is, with its shadows. p: place on the water, slope: of its surface.
vec4 beach(vec2 p,vec2 slope,vec4 w,float pix,vec3 V,vec3 up,float mu,float dist){
  float r=uA.w, sh=smoothstep(-.02,.02,mu); vec3 N=normalize(up-wEast.xyz*slope.x-wNorth.xyz*slope.y), E=airSun(r,mu), S=airSky(mu)+seaLamp(-V*dist,up); float nv=clamp(dot(N,V),.004,1.);
  float fr=(.02+.98*pow(1.-nv,5.))*w.w; vec3 R=reflect(-V,N); R=normalize(R+up*max(0.,.01-dot(R,up))*1.4); vec3 H=normalize(V+uSun.xyz); float ch=max(dot(N,H),1e-3), c2=ch*ch, a2=mix(.03,.006,w.w), D=exp(-(1.-c2)/(c2*a2))/(3.14159*a2*c2*c2);
  vec3 shine=skyAt(R,up,1.5)*fr+E*min(D*(.02+.98*pow(1.-max(dot(V,H),0.),5.))/(4.*max(nv,.1)*max(mu,.1))*max(dot(N,uSun.xyz),0.),6.)*sh*w.w;
  float fo=min(w.y,1.), c=0., thick=.8; if(fo>.004){ vec2 f=p+wAt[6].xy*12.; float t1=texture(tex4,f/3.).r, t2=texture(tex4,f.yx/12.+.3).r, t3=texture(tex4,f/.75).g, near=smoothstep(.02,.004,pix), k=mix(t1*.62+t2*.38,t1*.5+t2*.3+t3*.28,near); c=smoothstep(.95-fo,1.25-fo*.85,k+.10)*smoothstep(0.,.12,fo); c=mix(c,fo*fo*.8*(.45+t2),smoothstep(.6,3.,pix))*.94; thick=mix(.85,.58+.45*k*k+.20*t2*t3+.12*t1,smoothstep(.15,.03,pix)); }
  vec3 white=vec3(.62,.64,.65)*thick*(E*max(mu*.72+.28,0.)*sh+S)/3.14159, silt=vec3(.20,.20,.16)*(E*max(mu,0.)+S)/3.14159; float mud=1.-exp(-w.x*6.), dark=1.-.42*w.z;
  float a=1.-dark*(1.-mud)*(1.-min(fr,1.))*(1.-c); if(a<=.002) return vec4(0.); vec3 L=((silt*mud*(1.-fr)+shine)*(1.-c)+white*c)/a, hL,hT; airHaze(-V,dist,hL,hT); return vec4(seaOut(L*hT+hL)*a,a); }
// From below: the round window of the sky, a mirror of the deep around it.
vec3 fromBelow(vec3 up,vec3 V,vec3 M,float dist,float rough){
  vec3 d=-V, E0=daylight(uA.w,dot(up,uSun.xyz)), r=refract(d,-M,1.333), m=reflect(d,M); m-=up*max(dot(m,up)+.02,0.); vec3 under=waterGlow(normalize(m),1e3,0.,up,E0)*1.15, L=under;
  vec3 side=d-up*dot(d,up); side/=max(length(side),1e-4); L=vec3(0.);                     // slopes too small to see soften the edge of the window
  for(int i=0;i<5;i++){ vec3 N=normalize(M+side*(float(i)-2.)*rough*.8); r=refract(d,-N,1.333); vec3 l=under; if(dot(r,r)>.5){ float ci=max(dot(d,N),0.), ct=dot(r,N), a=(1.333*ci-ct)/(1.333*ci+ct), b=(1.333*ct-ci)/(1.333*ct+ci), F=clamp(.5*(a*a+b*b),0.,1.), cs=max(dot(r,uSun.xyz),0.);
    vec3 S=skyAt(r,up,1.)+airSun(uA.w,dot(up,uSun.xyz))*.3183*(pow(cs,900.)*60.+pow(cs,60.)*2.6+pow(cs,8.)*.3); l=mix(S*1.07,under,F); } L+=l*.2; }
  return L*exp(-uLost.rgb*dist)+waterGlow(d,dist,uKd.w,up,E0); }
void main(){ vec3 vP=vPos, calm=vStill, V=-normalize(vPos), up=normalize(uUp.xyz*(uUp.w+uA.w)+vStill); vec2 uv=gl_FragCoord.xy/uSize.xy;
  // Between the sand and the sea the mesh comes down from the bank like a sheet of glass before the water. What is seen through it is the water where the ray meets the still sea.
  // Where it meets the ground first, or looks up, there is none: the mesh may stand higher than the eye.
  float mesh=length(vPos), wet=1.; if(vSand>0.&&uLost.w<.5){ float s=smoothstep(1.,1.9,vSand), nv0=dot(up,V), sea=max(uUp.w-vLie.x,.01)/max(nv0,.002), bank=groundFar(uv,-V), t=min(sea,bank), over=sea-bank, w=clamp(fwidth(over),.002,1.); if(nv0<.002) over=1e3; wet=1.-s*smoothstep(-w,w,over); if(t>mesh){ vP=-V*mix(mesh,t,s); calm=mix(vStill,-V*t,s); } }
  float dist=length(vP), pix=dist*uB.w; vec2 q=seaQ(calm);
  bool below=uLost.w>.5; float mu=dot(up,uSun.xyz), r=uA.w;
  // Near and flat to the water the depth comes from the bed around the eye, from above from the ground's sheet: it is finer there.
  // Where the picture shows no ground (a small island on an endless sea), the bed is the one the host told.
  float shore=-60.; vec4 sheet=vec4(0.); if(uMore.x>0.){ if(dist>500.) sheet=sheetFar(uv,-V,dist,shore); else { sheet=sheetAt(uv); shore=shoreAt(uv); } } vec3 col=uMore.x>0.&&dist>200.?seaUnder(calm,up,sheet.a,uv):vec3(uv,0.); col.z*=smoothstep(200.,500.,dist); if(col.z>0.){ vec4 s=sheetAt(col.xy); sheet=sheet.a>5e4?s:mix(sheet,s,col.z); }
  bool none=sheet.a>5e4; if(none) sheet=vec4(0.,0.,0.,-4e3);
  float far=uMore.x>0.?max(max(smoothstep(4e3,8e3,dist),1.-uMore.z),none?0.:smoothstep(.12,.35,dot(up,V))*smoothstep(80.,300.,dist)):0., dep=4e3, dc=4e3; if(uRows.y>0.5) far=1.; vec2 rise=vec2(0.), open=vec2(1.);
  if(far<1.){ float lv=bedOf(q,pix); dep=-bedAt(q,lv); if(dep<20.&&dist<4e3){ vec3 b=bedSoft(q,min(max(lv,.5)+1.,5.)); dc=-b.x; rise=b.yz; } }
  if(uRows.y<=0.5&&uMore.z>0.&&dist<2e4){ float lv=bedOf(q,pix); open=mix(seaOpen(q,lv,dist<4e3?bedSoft(q,min(max(lv,.5)+1.,5.)).yz:vec2(0.)),vec2(1.),smoothstep(1e4,2e4,dist)); }
  float nu=max(dot(up,V),.002); if(uMore.x<=0.) sheet=vec4(.32,.27,.19,-dep); if(far>0.){ dep=mix(dep,-sheet.a,far); vec2 z=3.5/vec2(textureSize(tex6,0)); dc=mix(dc,-.25*(shoreFar(uv+z,-V,dist)+shoreFar(uv-z,-V,dist)+shoreFar(uv+vec2(z.x,-z.y),-V,dist)+shoreFar(uv+vec2(-z.x,z.y),-V,dist)),far); }
  // Shallows calm the waves close by; a pixel of a hundred metres holds open water too, or the sun's path breaks off at every shelf.
  float ice=uMore.y>0.?textureLod(tex7,uv,0.).r:0., still=1.-smoothstep(0.,.35,ice), foam; vec4 sl=seaSlope(q,max(dep,60.*smoothstep(20.,200.,pix)+.02),pix,open.x,foam), sf=seaSurf(q,dc,dep)*open.y; { float near=smoothstep(3.,.6,pix)*(1.-far); sl.xy-=clamp(rise*sf.w,-.7,.7)*near; 
    float face=.12*8.98*sqrt(wNorth.w*max(dc,.02))*max(nu,.05)/pix; foam+=mix(.10*sf.z,sf.y,smoothstep(.5,2.,face))*smoothstep(6.,1.5,pix); }          // fronts thinner than a pixel: their mean sl*=still; foam*=still;
  vec3 M=normalize(up-wEast.xyz*sl.x-wNorth.xyz*sl.y), L;
  // The last way of a wave, on the sand itself: a film of water with its foam, going up and back, and the wet sand it leaves.
  float sand=0.; vec4 run=vec4(0.); if(!below&&uMore.x>0.&&uMore.z>0.&&!none&&vSand>0.&&shore>-.17){ float t=groundFar(uv,-V); vec2 g=seaQ(-V*t), slip, slope; float gp=t*uB.w, lv=bedOf(g,gp); slope=bedSoft(g,min(max(lv,.5)+1.,5.)).yz;
    float h=mix(shore,bedAt(g,lv),.8); vec4 w=seaSwash(g,h,slope,beachOpen(g,lv,slope,h).y,gp,slip);      // mostly the bed: every ripple of the sand would cut a tooth into the edge
     sand=smoothstep(-.17,.03,shore)*smoothstep(0.,.3,vSand)*vLie.y; if(sand>0.) run=beach(g-slip,slope+sl.xy*.12*min(w.x*12.,1.),w,gp,V,up,mu,dist); run*=smoothstep(8.5,5.,mesh*mesh*uB.w/max(uUp.w,.3)); if(sand>=1.){ if(run.a<=.002) discard; o=run; return; } }
  if(below){ o=vec4(seaOut(fromBelow(up,V,M,dist,sqrt((sl.z+sl.w)*.5)+.01)),1.); return; }
  // The sheet may have half the points of the picture: from orbit the water reaches one of them over the shore, for the ground leaves it a gap there.
  float cov=1.; if(uMore.x>0.){ float w=clamp(fwidth(shore)*.6,.02,30.); float edge=shore; if(dist>3e4){ vec2 z=1.2/vec2(textureSize(tex6,0)); for(int i=0;i<4;i++){ float e=shoreAt(uv+z*vec2(i<2?1.:-1.,(i&1)==0?1.:-1.)); if(e>-60.5) edge=min(edge,e); } w=clamp(w,.02,8.); }
    cov=mix(1.,smoothstep(w,-w,edge),smoothstep(500.,2600.,dist));
    // Close by the ground itself cuts the water, a pixel at a time: its last pixel is half water, told by how far behind it the ground lies.
    // A beach adds no more to that than a pixel covers of the still sea. What jumps farther is the joint of two tiles of the bed, and water there got a dashed line of holes.
    if(dist<500.&&!none){ float gap=groundFar(uv,-V)-dist, g=min(fwidth(gap),pix/max(dot(up,V),.002)); if(textureSize(tex5,0).x>=int(uSize.x*.9)) cov*=mix(smoothstep(0.,max(g,1e-4),gap),1.,smoothstep(300.,500.,dist)); }
    cov*=wet; if(cov<=0.){ if(run.a*sand<=.002) discard; o=run*sand; return; } }
  float var=sl.z+sl.w+1e-5, sg=sqrt(var*.5), nv=dot(M,V); vec3 E=airSun(r,mu), skyE=airSky(mu)+seaLamp(vP,up); float sh=smoothstep(-.02,.02,mu);
  // Seen edge-on, the slopes that lean to the eye fill the view: the mirror looks higher into the sky than flat water would.
  vec3 Vh=V-up*dot(V,up); Vh/=max(length(Vh),1e-4); float lean=var*.5/(max(nv,0.)+sg*.8+1e-4); vec3 W=normalize(M+Vh*(lean+max(.01-nv,0.)*1.1)); nv=clamp(dot(W,V),.004,1.);
  float fr=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5)); vec3 R=reflect(-V,W); R=normalize(R+up*max(0.,.01-dot(R,up))*1.4); vec3 mir=skyAt(R,up,clamp(log2(1.+sg*28.),0.,4.));
  float a2=var+3e-5; vec3 H=normalize(V+uSun.xyz); float ch=max(dot(M,H),1e-3), c2=ch*ch, D=exp(-(1.-c2)/(c2*a2))/(3.14159*a2*c2*c2), ns=max(dot(M,uSun.xyz),0.), F=.02+.98*pow(1.-max(dot(V,H),0.),5.);
  float gl0=max(nu,sg*.75), gs=max(mu,sg*.75); vec3 glit=E*min(F*D*step(0.,dot(M,uSun.xyz)+sg*2.)/(4.*gl0*gs+.004)*max(ns,sg*.35),24.)*sh;
  // Under the surface: the glow of the water itself, and the bed where light still comes back from it.
  vec3 Ed=E*max(mu,0.)*.95+skyE, k=vec3(.34,.055,.022), deepC=vec3(.0028,.0125,.0245)*mix(vec3(1.),vec3(1.5,1.6,.95),smoothstep(120.,8.,dep));
#ifdef SEA_MURK
  // Silt: blue goes first now, and what comes back is the colour of the mud. The losses of clear and of thick water are led over by their logarithms.
  float murk=uMore.y>0.?mix(textureLod(tex7,uv,0.).g,textureLod(tex7,col.xy,0.).g,col.z):0.; k*=exp(vec3(.9,2.5,4.1)*murk); deepC=mix(deepC,murkOf(sheet),murk);
#endif
  float swell=dot(vP-calm,up), crest=clamp((swell+.25)*1.1,0.,1.6)*wState.x; vec3 thin=vec3(.004,.034,.026)*crest*(pow(max(dot(-V,normalize(uSun.xyz-up*mu+1e-4)),0.),3.)*1.1+.12)*(1.-.6*nv);
#ifdef SEA_MURK
  thin*=1.-murk;
#endif
  vec3 body=(deepC+vec3(.02,.075,.07)*clamp(foam,0.,1.)*.45)/3.14159*Ed+thin*(E+skyE)/3.14159, Lw=body; float film=1.;
  // Bodies afloat (a of the marks is 0: icebergs, undersides of floes) have walls, no bed: the bent ray walks through the picture until it meets one.
  bool solid=uMore.y>0.&&dist<6e3&&sheet.a>-3e3&&sheet.a<4.&&textureLod(tex7,uv,0.).a<.5;
  if(solid){ vec3 Rr=refract(-V,normalize(mix(M,up,mix(.6,1.,smoothstep(20.,400.,dist)))),.75); float t=.12, was=0., hitAt=-1., edge=1.; vec4 s=vec4(0.);
    for(int i=0;i<20;i++){ vec3 B=vP+Rr*t; vec3 b=vec3(dot(B,uX.xyz),dot(B,uY.xyz),dot(B,uZ.xyz)); vec2 u1=(b.xy/max(-b.z,1e-3)/uLens.xy+uLens.zw)*.5+.5; if(any(lessThan(u1,vec2(0.)))||any(greaterThan(u1,vec2(1.)))) break;
      vec2 u2=seaRows(u1); bool within=textureLod(tex7,u2,0.).a<.5&&length(B)>groundFar(u2,normalize(B)); if(within){ s=sheetAt(u2); hitAt=t; edge=min(min(u1.x,1.-u1.x),min(u1.y,1.-u1.y)); } if(i>13||(within&&i<13)) { if(i<14) i=13; if(within) t=(was+t)*.5; else { was=t; t=hitAt>0.?(t+hitAt)*.5:t; } if(hitAt<0.) break; } else { was=t; t*=1.65; if(t>70.) break; } }
    // Near the edge of the picture, and past it, the wall straight behind the water stands for the one the bent ray would meet.
    float back=clamp(groundFar(uv,normalize(vP))-dist,.05,70.), bent=hitAt>0.?smoothstep(.0,.08,edge):0.; s=mix(sheet,s,bent); hitAt=mix(back,hitAt,bent);
    { float dv=max(swell-max(s.a,-80.),0.); Lw=seaBed(s.rgb,Ed)*.8*exp(-(k+vec3(0.,.006,.016))*(dv*1.1+hitAt)-.02*hitAt)*smoothstep(60.,8.,hitAt)+body*(1.-exp(-(k*2.+.03)*max(dv,hitAt*.5))); } }
  // A crest in the shallows may stand against the sky: then the picture shows no bed, and sand is taken for it.
  else if(dep<90.||sheet.a>-90.){ float d1=max(dep,0.); vec3 lit=(sheet.a<-3e3?vec3(.32,.27,.19)/3.14159*Ed:seaBed(sheet.rgb,Ed))*exp(-k*2.1*d1), farL=lit+body*(1.-exp(-(k*2.+.03)*d1)); Lw=farL;
    float nearB=smoothstep(2600.,1200.,dist)*uMore.x; if(nearB>0.){ vec3 Rr=refract(-V,M,.75); float ct=max(-dot(Rr,up),.25); vec3 B=vP+Rr*min(max(d1+swell,0.)/ct,60.); vec3 b=vec3(dot(B,uX.xyz),dot(B,uY.xyz),dot(B,uZ.xyz)); vec2 u1=(b.xy/max(-b.z,1e-3)/uLens.xy+uLens.zw)*.5+.5;
      vec2 in1=min(u1,1.-u1); u1=mix(uv,clamp(seaRows(u1),.002,.998),smoothstep(.002,.05,min(in1.x,in1.y)));                     // what lies outside the picture gives way to the bed straight behind
      vec4 s=sheetAt(u1); if(s.a>swell) s=sheet;                      // land before the water, or the sky
      float dv=max(swell-s.a,0.), way=dv/ct; if(s.a<-3e3) nearB=0.; float dm=max(d1+swell,0.); nearB*=smoothstep(3.,1.6,dv/(dm+.4))*max(smoothstep(.02,.2,dv/(dm+.05)),smoothstep(.6,.2,dm));      // a crest against the sky, the beach, or the far deep, has no bed of its own behind it
      vec2 at=seaQ(vP+Rr*way); vec2 step2=fwidth(at); float foot=clamp(max(step2.x,step2.y)*.7,(dist+way)*uB.w*.5/max(nu,.08),1.), cau=dv>.02&&foot<.35?mix(1.,seaCaustic(at+seaQ(uSun.xyz)*dv*.75,dv,foot),smoothstep(.35,.06,foot)*smoothstep(0.,.25,dv)*exp(-dv*.06)*smoothstep(.02,.2,mu)):1.;
      film=mix(1.,smoothstep(0.,.03+pix*.5,dv),nearB); foam+=smoothstep(.10,.015,dv)*sf.z*.55*nearB*(1.-smoothstep(.45,.25,dep)*smoothstep(.01,.05,seaReach(length(rise),open.y))); Lw=mix(Lw,seaBed(s.rgb,Ed)*cau*mix(1.,.62,smoothstep(0.,.05,dv))*exp(-k*dv*1.1-(k+.02)*way)+body*(1.-exp(-(k*2.+.03)*dv)),nearB); } }
  L=Lw*(1.-fr)+(mir*fr+glit)*mix(.35,1.,film);
  float fo=min(max(foam,0.),mix(.86,1.,smoothstep(.01,.2,pix))); if(fo>.004){ vec2 p=q+wAt[6].xy*12.; float t1=texture(tex4,p/3.+sl.xy*.03).r, t2=texture(tex4,p.yx/12.+.3).r, t3=texture(tex4,p/.75).g, near=smoothstep(.02,.004,pix), w=mix(t1*.62+t2*.38,(t1*.5+t2*.3)+t3*.28,near), c=smoothstep(.95-fo,1.25-fo*.85,w+.10)*smoothstep(0.,.12,fo); c=mix(c,fo*fo*.8*(.45+t2),smoothstep(.6,3.,pix));
    // Light goes through foam and comes out on its far side.
    vec3 Nf=normalize(mix(up,M,1.3)); float thick=mix(.85,.58+.45*w*w+.20*t2*t3+.12*t1,smoothstep(.15,.03,pix)); L=mix(L,vec3(.62,.64,.65)*thick*(E*max(dot(Nf,uSun.xyz)*.72+.28,0.)*sh+skyE)/3.14159,c*.94); }
  L=mix(L,vec3(.62,.68,.72)*Ed/3.14159,ice*smoothstep(.5,4.,pix)); L+=seaLampShine(vP,M,clamp(1./var,12.,400.)); vec3 hL,hT;
  // Between the points of a coarse mesh the surface sags by a hundred metres and the air over it grows thicker: from orbit that is a net over the sea.
  float sag=r<5e8?(r-length(uUp.xyz*(uUp.w+r)+calm))/max(dot(up,V),.12)*smoothstep(2e4,1e5,dist):0.;     // a plane does not sag
  airHaze(-V,max(dist-sag,dist*.5),hL,hT); L=L*hT+hL;
  o=mix(vec4(seaOut(L)*cov,cov),run,sand); }
