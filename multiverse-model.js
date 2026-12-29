// «Другие вселенные» (docs/multiverse.md): a universe computed from five numbers and from what it is made of. Each is relative to ours: g gravity, l dark energy (negative pulls), a the fine
// structure constant, s the strong force (0.01 = one per cent stronger), q the first ripples. Everything is scaled from our own Universe,
// so make({g:1,l:1,a:1,s:0,q:1}) is ours. Kept as in ours: masses of the particles, matter per photon, the starting temperature.
// weak:false is a world without the weak force, dark:false without dark matter, even:true with as much antimatter as matter.
// orbit() is another thing: one planet at one star in a space of d dimensions, where the pull weakens as 1/r^(d-1).
(function(root){
'use strict';
const ALL=.315,PLAIN=.049,OL=.685,OR=9.1e-5,H0=1/14.51e9;                 // Planck 2018; 1/H0 in years
const SIGMA=2.2,DC=1.686;                                    // ripples of 10^12 suns today; the ripple that collapses
const erfc=x=>{const t=1/(1+.3275911*x);return x<0?2-erfc(-x):((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x);};
// Growth of space and of the ripples: size s and its speed, ripple d and its speed, stepped by a part of the current time scale
const kept=new Map();function space(l,g,dark){
  const key=l+'|'+dark;let b=kept.get(key);if(!b){b=grow(l,dark);if(kept.size>200)kept.clear();kept.set(key,b);}
  const k=1/(H0*Math.sqrt(g));return {path:b.path.map(p=>[p[0]*k,p[1],p[2]]),end:b.end*k};
}
// Without dark matter the ripples stand still until the first light goes free: the light holds the gas apart. d is then the share of today's ripple.
function grow(l,dark){
  const OM=dark?ALL:PLAIN,free=dark?0:1/1091,out=[],L=OL*l,acc=s=>-.5*OM/(s*s)-OR/(s*s*s)+L*s;
  let s=1e-6,v=Math.sqrt(OM/s+OR/(s*s)+L*s*s),t=s*s/(2*Math.sqrt(OR)),d=dark?1+1.5*s*OM/OR:1,w=dark?1.5*OM/OR*v:0,end=0;
  for(let i=0;i<60000;i++){
    if(i%6===0)out.push([t,s,d]);
    const h=.006*Math.min(s/Math.abs(v||1e-9),Math.sqrt(1/Math.abs(OM/(s*s*s)+2*OR/(s**4)+2*Math.abs(L)))*1.5);
    const f=(s,v,d,w)=>s<free?[v,acc(s),0,0]:[v,acc(s),w,-2*v/s*w+1.5*OM/(s*s*s)*d];
    const a=f(s,v,d,w),b=f(s+h/2*a[0],v+h/2*a[1],d+h/2*a[2],w+h/2*a[3]);
    s+=h*b[0];v+=h*b[1];d+=h*b[2];w+=h*b[3];t+=h;
    const pos=OM/s+OR/(s*s),e=pos+L*s*s;if(e>.02*pos)v=Math.sign(v)*Math.sqrt(e);      // the energy may not drift: a drift would be a curved space
    if(l<0&&v<0&&s<2e-3||s<=0){end=t;break;}
    if(s>1e5||t>1e5)break;
  }
  return {path:out,end};
}
const ripple=(()=>{const p=space(1,1,true).path;let i=0;while(p[i][1]<1)i++;return p[i][2];})();   // ours today
const GAS=5e-5/2.2;                                           // ripples of the gas when the light went free, against ours of today (arXiv:1912.04727)
const at=(p,t,n)=>{let a=0,b=p.length-1;if(t<=p[0][0])return p[0][n];if(t>=p[b][0])return p[b][n];while(b-a>1){const m=a+b>>1;p[m][0]>t?b=m:a=m;}const k=(t-p[a][0])/(p[b][0]-p[a][0]);return p[a][n]+k*(p[b][n]-p[a][n]);};
// Light of a star by its mass, both in suns, for our constants
const shine=m=>m<.43?.23*Math.pow(m,2.3):m<20?Math.pow(m,3.5)*(m<2?1:1.4*Math.pow(2,-.5)):Math.pow(20,3.5)*.99*Math.pow(m/20,1.6);
// Heat at which hydrogen burns: 7 ln x + 3x = const, x = the Gamow number, 4.5 in the Sun
function gamow(m,u){
  const want=7*Math.log(4.5)+13.5-Math.log(u.g*m*shine(m))+8*Math.log(u.a)+Math.log(u.c);
  let lo=.02,hi=60;for(let i=0;i<60;i++){const x=(lo+hi)/2;7*Math.log(x)+3*x<want?lo=x:hi=x;}return lo;
}
const heat=(m,u)=>u.a*u.a*Math.pow(4.5/gamow(m,u),3);          // against the middle of the Sun
function make(v){
  const u={g:v.g,l:v.l,a:v.a,s:v.s,q:v.q,c:v.s>.06||v.weak===false?1e18:1},r={v},dark=v.dark!==false,weak=v.weak!==false,even=!!v.even;
  const sp=space(u.l,u.g,dark);r.space=sp;r.crunch=sp.end;r.size=t=>at(sp.path,t,1);const part=dark?1/ripple:GAS;r.grown=t=>at(sp.path,t,2)*part*u.q;
  const when=need=>{for(const p of sp.path)if(p[2]*part*u.q>=need)return p[0];return Infinity;};
  // atoms: the first light goes free when it has cooled to a share of the atom's own energy, which goes as a^2
  r.light=at(sp.path.map(p=>[p[1],p[0]]),1/(1091*u.a*u.a),1);
  // the first minutes: neutrons, helium
  const gap=2.52-1.23*u.a,freeze=.72*Math.pow(u.g,1/6);r.gap=gap;
  const n0=1/(1+Math.exp(gap/freeze)),left=gap>.511?n0*Math.exp(-160/Math.sqrt(u.g)/879*Math.pow(Math.max(.01,gap)/1.29,5)):1;
  r.deuteron=u.s>-.05;r.diproton=u.s>.06;r.hydrogen=gap>.511;
  r.helium=r.deuteron?Math.min(1,2*left):0;
  // galaxies like ours: share of matter in lumps of 10^12 suns and more, in the end
  const last=sp.end?sp.end*.8:sp.path[sp.path.length-1][0];
  r.lumps=erfc(DC/(Math.SQRT2*SIGMA*Math.max(1e-6,r.grown(last))));
  r.firstStars=Math.max(when(DC/27),r.light);r.galaxies=Math.max(when(DC/(SIGMA*3)),r.firstStars);
  if(r.firstStars>last)r.firstStars=Infinity;if(r.galaxies>last)r.galaxies=Infinity;
  r.cold=u.q<=.1||!dark&&r.firstStars===Infinity;r.crowded=u.q>=10;r.holes=u.q>=100&&dark;r.even=even;r.weak=weak;r.dark_=dark;            // Tegmark & Rees 1998
  // stars. m counts in suns of that universe: the same share of the largest mass a star may have
  const G=Math.pow(u.g,-1.5);r.unit=G;
  const fits=m=>heat(m,u)<=.31*Math.pow(m/.08,4/3);let lo=1e-6,hi=1e4;for(let i=0;i<60;i++){const m=Math.sqrt(lo*hi);fits(m)?hi=m:lo=m;}
  r.min=hi;r.max=120;r.burn=r.deuteron&&r.hydrogen&&r.min<r.max;
  const lum=m=>Math.pow(u.g,-.5)*shine(m)/(u.a*u.a);
  const star=m=>{const T0=heat(m,{g:1,a:1,c:1}),rad=(m<1?Math.pow(m,.8):Math.pow(m,.57))*Math.pow(u.g,-.5)*T0/heat(m,u);
    const L=lum(m);let T=5772*Math.pow(L/rad/rad,.25),R=rad;const floor=2700*u.a*u.a;if(T<floor){T=floor;R=Math.sqrt(L)/((T/5772)**2);}
    const fuel=(m<.35?Math.min(1,.1*Math.pow(.35/m,1.6)+.25):.1)/.1*(1-r.helium)/.753;
    // where water stays liquid: the heat for it goes as a^2
    const far=Math.sqrt(L)/(u.a**4),year=Math.pow(far,1.5)/Math.sqrt(m*G*u.g);
    return {m,mass:m*G,L,R,T,life:1e10*m*G/L*fuel,far,year};};
  r.star=star;r.sun=r.burn?star(Math.min(r.max,Math.max(1,r.min))):null;r.small=r.burn?star(Math.max(r.min,1e-6)):null;
  // planets that hold air: mass and radius against the Earth
  r.earth=Math.pow(u.a/u.g,1.5);r.earthR=Math.pow(u.g*u.a,-.5);
  // carbon: the Hoyle level moves by about 260 keV for one per cent of the strong force
  r.hoyle=-260*u.s*100;r.carbon=!r.hydrogen||!r.deuteron||r.diproton?0:r.hoyle>500?0:r.hoyle<-300?.5:Math.abs(r.hoyle)>130?.6:1;
  r.oxygen=r.hoyle<-300?0:1;
  // the last light
  r.dark=r.burn&&r.galaxies<Infinity?r.galaxies+r.small.life:r.burn&&r.firstStars<Infinity?r.firstStars+r.small.life:r.firstStars;
  if(r.crunch)r.dark=Math.min(r.dark,r.crunch);
  // the five links, 2 yes, 1 at the edge, 0 no
  const k={};
  k.galaxies=r.galaxies===Infinity||r.cold||r.lumps<.005?0:r.lumps<.1||r.holes?1:2;if(r.holes)k.galaxies=0;
  k.stars=r.cold||r.firstStars===Infinity||!r.hydrogen||r.holes?0:!r.deuteron?1:!r.burn?0:2;
  k.planets=k.stars===0||k.galaxies===0?0:!r.deuteron||r.crowded||r.helium>.97?1:2;
  k.carbon=k.stars===0?0:r.diproton||!r.deuteron?1:r.carbon===1?2:r.carbon>0&&r.oxygen?1:0;
  if(r.helium>.9)k.carbon=Math.min(k.carbon,1);
  const room=k.stars&&r.burn?Math.min(r.small.life,(r.crunch||Infinity)-(isFinite(r.galaxies)?r.galaxies:r.firstStars)):k.stars?1e8:0;r.room=room;
  k.time=room<3e8?0:room<3e9||u.g/u.a>120?1:2;
  if(even)for(const n in k)k[n]=0;
  r.links=k;return r;
}
// A planet at its star, distance 1, speed 1 for a round orbit. step(dt) moves it; state is 'flies', 'fell' or 'gone'
function orbit(d,speed){
  const o={d,x:1,y:0,vx:0,vy:d===1?0:speed,turns:0,state:'flies',star:.13,far:4.2};let angle=0;
  o.pull=r=>Math.pow(r,1-d);
  o.push=k=>{o.vx*=k;o.vy*=k;};
  o.step=dt=>{let left=dt;while(left>0&&o.state==='flies'){
    const r=Math.hypot(o.x,o.y),h=Math.min(left,.01*Math.min(r,Math.pow(r,d/2)));left-=h;
    let a=-o.pull(r)/r;o.vx+=h/2*a*o.x;o.vy+=h/2*a*o.y;const px=o.x,py=o.y;o.x+=h*o.vx;o.y+=h*o.vy;const q=Math.hypot(o.x,o.y);a=-o.pull(q)/q;o.vx+=h/2*a*o.x;o.vy+=h/2*a*o.y;
    angle+=Math.atan2(px*o.y-py*o.x,px*o.x+py*o.y);o.turns=Math.abs(angle)/6.283185;
    if(q<o.star)o.state='fell';else if(q>o.far&&(d>3||d===3&&(o.vx*o.vx+o.vy*o.vy)/2>1/q))o.state='gone';}return o;};
  return o;
}
// A cube of n dimensions with half-edge 1. turn: an n x n matrix, rows are the axes of the view. shade() is all its corners and edges in view axes;
// cut(at) is what of it lies in our space, where the axes beyond the third stand at the numbers of `at`. A corner of the cut is where three walls
// of the cube meet with our space, an edge joins two corners with two walls in common, a face is all corners on one wall.
const unit=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j)));
const spin=(m,a,b,k)=>{const c=Math.cos(k),s=Math.sin(k),A=m[a],B=m[b];m[a]=A.map((v,i)=>c*v-s*B[i]);m[b]=A.map((v,i)=>s*v+c*B[i]);return m;};
const seen=(m,p)=>m.map(r=>r.reduce((q,v,i)=>q+v*p[i],0));
function shade(n,m){const points=[],edges=[];for(let i=0;i<1<<n;i++){points.push(seen(m,Array.from({length:n},(_,a)=>i>>a&1?1:-1)));for(let a=0;a<n;a++)if(!(i>>a&1))edges.push([i,i|1<<a]);}return {points,edges};}
function solve(A,b){const n=b.length;A=A.map((r,i)=>[...r,b[i]]);for(let c=0;c<n;c++){let p=c;for(let i=c+1;i<n;i++)if(Math.abs(A[i][c])>Math.abs(A[p][c]))p=i;if(Math.abs(A[p][c])<1e-9)return null;[A[c],A[p]]=[A[p],A[c]];for(let i=0;i<n;i++)if(i!==c){const k=A[i][c]/A[c][c];for(let j=c;j<=n;j++)A[i][j]-=k*A[c][j];}}return A.map((r,i)=>r[n]/r[i]);}
function cut(n,m,at){
  const corners=[],free=n-3;
  for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++){const rest=[];for(let i=0;i<n;i++)if(i!==a&&i!==b&&i!==c)rest.push(i);
    for(let k=0;k<8;k++){const p=Array(n).fill(0);p[a]=k&1?1:-1;p[b]=k&2?1:-1;p[c]=k&4?1:-1;
      if(free){const x=solve(m.slice(3).map(r=>rest.map(i=>r[i])),m.slice(3).map((r,i)=>at[i]-(r[a]*p[a]+r[b]*p[b]+r[c]*p[c])));if(!x||x.some(v=>Math.abs(v)>1+1e-9))continue;rest.forEach((i,j)=>p[i]=x[j]);}
      corners.push({walls:[a*2+(p[a]>0),b*2+(p[b]>0),c*2+(p[c]>0)],p:seen(m,p).slice(0,3)});}}
  const edges=[];for(let i=0;i<corners.length;i++)for(let j=i+1;j<corners.length;j++)if(corners[i].walls.filter(w=>corners[j].walls.includes(w)).length===2)edges.push([i,j]);
  const faces=[];for(let w=0;w<2*n;w++){const on=corners.filter(c=>c.walls.includes(w)).map(c=>c.p);if(on.length<3)continue;
    const mid=[0,1,2].map(i=>on.reduce((q,p)=>q+p[i],0)/on.length),out=m.slice(0,3).map(r=>r[w>>1]*(w&1?1:-1)),l=Math.hypot(...out);if(l<1e-9)continue;const N=out.map(v=>v/l);
    let U=on[0].map((v,i)=>v-mid[i]);const u=Math.hypot(...U)||1;U=U.map(v=>v/u);const V=[N[1]*U[2]-N[2]*U[1],N[2]*U[0]-N[0]*U[2],N[0]*U[1]-N[1]*U[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],turn=p=>{const q=p.map((v,i)=>v-mid[i]);return Math.atan2(dot(q,V),dot(q,U));};
    faces.push({wall:w,normal:N,points:on.sort((p,q)=>turn(p)-turn(q))});}
  return {corners,edges,faces};
}
const api={make,orbit,unit,spin,shade,cut,ours:{g:1,l:1,a:1,s:0,q:1}};if(typeof module!=='undefined')module.exports=api;else root.GenesisUniverses=api;
})(typeof window==='undefined'?globalThis:window);
