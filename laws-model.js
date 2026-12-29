// The worlds of the main screen under other laws of nature (docs/laws.md): a star of a given mass and the bodies round it, gravity g and electromagnetism a
// against ours, a space of d dimensions. The mass of everything and the distances are kept: only the laws are others.
//
//   GenesisLaws.star({M, R, K, L, age}, u)      // u = {g, a}; suns, kelvins, billions of years -> {kind, size, kelvin, lum, life}
//   GenesisLaws.ball({gravity, radiusKm, gassy}, u)            // -> {size, gravity} of a planet of the same mass
//   GenesisLaws.heat(celsius, flux)  .air(w, u, flux, size)  .water(celsius, u)
//   GenesisLaws.inside(star, R)     // its layers [{name, to}], shares of the radius
//   GenesisLaws.slice(d, t)          // the share of a ball of d dimensions that our space cuts out of it
//   GenesisLaws.fate(d, id)          // the way of a planet by its own years: at(years) -> distance against today's, and where it ends
//
// Stars: the scaling of multiverse-model.js, against the same scaling of our own Universe, laid over the measured numbers of the star.
(function(root){
'use strict';
const U=typeof module!=='undefined'?require('./multiverse-model.js'):root.GenesisUniverses;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),kept=new Map(),world=(g,a)=>{const k=g+'|'+a;if(!kept.has(k)){if(kept.size>60)kept.clear();kept.set(k,U.make({...U.ours,g,a}));}return kept.get(k);};
const LEAST=.075,MOST=120;                       // suns: what burns hydrogen, what its own light does not tear apart
/// main: burns hydrogen. ember: too light to burn. torn: its light would blow it apart. late: a giant, a dwarf or a remnant, not reckoned.
function star(s,u){
  const {M,R,K}=s,was=s.L||R*R*(K/5772)**4,same={size:1,kelvin:K,lum:was};
  if(R<.05||R>4*Math.max(1,M)**.8||!(M>0))return {kind:'late',...same,life:null};
  const v=world(u.g,u.a),m=M/v.unit,least=v.min*LEAST/world(1,1).min;
  if(M<LEAST||m<least){                                     // it only cools: Burrows et al. 2001 (Rev. Mod. Phys. 73, 719), a body of the same share of the largest mass
    if(M<LEAST)return {kind:'ember',...same,life:null,was:true};
    const kelvin=clamp(1550*(s.age||5)**-.32*(m/.05)**.83,250,2400),wide=.1*(u.g*u.a)**-.5;return {kind:'ember',size:wide/R,kelvin,lum:wide*wide*(kelvin/5772)**4,life:null};
  }
  const o=world(1,1).star(clamp(M,LEAST,MOST)),n=v.star(clamp(m,least,MOST)),lum=was*n.L/o.L,kelvin=clamp(K*n.T/o.T,1800,60000);
  return {kind:m>MOST?'torn':'main',size:Math.sqrt(lum)*(5772/kelvin)**2/R,kelvin,lum,life:n.life/1e9};
}
// Zapolsky & Salpeter 1969 in the form of Lynden-Bell & O'Dwyer 2001: atoms side by side while the mass is small, pressed by weight near the widest a cold body can be.
const WIDEST={gas:950,rock:1500};                // masses of the Earth at which it is widest
function ball(w,u){
  if(!w.radiusKm||!w.gravity)return {size:1/u.a,gravity:w.gravity?w.gravity*u.g*u.a*u.a:null};
  const m=w.gravity*(w.radiusKm/6371)**2/WIDEST[w.gassy?'gas':'rock'],f=x=>Math.cbrt(x)/(1+Math.cbrt(x)**2),size=(u.g*u.a)**-.5*f(m*(u.g/u.a)**1.5)/f(m);
  return {size,gravity:w.gravity*u.g/size**2};
}
const heat=(c,flux)=>c==null?null:(c+273.15)*flux**.25-273.15;
/// 'lost': it flies off, by the line between bodies with air and without it (Zahnle & Catling 2017): sunlight against the speed of escape to the fourth power, set by Mars.
/// 'frozen': colder than nitrogen freezes. The heat at which anything melts goes as the binding of atoms, a^2.
function air(w,u,flux,size){
  if(!(w.pressurePa>1)||!w.gravity)return null;const light=(w.starL||1)/(w.au||1)**2*flux,run=11.2**2*w.gravity*w.radiusKm/6371*u.g/size;
  return heat(w.meanC,flux)+273.15<63*u.a*u.a&&!w.gassy?'frozen':light>(run/6.17**2)**2&&light>(w.starL||1)/(w.au||1)**2?'lost':'kept';
}
const water=(c,u)=>{const k=(c+273.15)/(u.a*u.a);return k<273.15?'ice':k>373.15?'steam':'liquid';};
// ---- another number of dimensions: the pull goes as 1/r^(d-1), the planet starts with the speed it has, a little off a round orbit like every real one
const ways=new Map(),STEP=.01;
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
function fate(d,id){
  const h=hash(id),out=d>3&&h>.5,speed=d<=3?.93+.05*h:(out?1:-1)*(.02+.03*(h*2%1))+1,key=d+'|'+speed;let w=ways.get(key);if(w)return w;
  const o=U.orbit(d,speed),path=[1],turn=[0],long=(d===2?24:6)/STEP;o.star=.02;o.far=30;while(path.length<long&&o.state==='flies'){const x=o.x,y=o.y;o.step(STEP*2*Math.PI);path.push(Math.hypot(o.x,o.y));turn.push(turn[turn.length-1]+Math.atan2(x*o.y-y*o.x,x*o.x+y*o.y));}
  w={path,turn,step:STEP,end:o.state==='flies'?null:o.state,lasts:o.state==='flies'?Infinity:(path.length-1)*STEP,at(y){const x=Math.max(0,y)/STEP;if(o.state==='flies'){const n=path.length-1,k=x%(2*n),q=k>n?2*n-k:k,i=Math.min(n-1,Math.floor(q));return path[i]+(path[i+1]-path[i])*(q-i);}const i=Math.floor(x);return i>=path.length-1?path[path.length-1]:path[i]+(path[i+1]-path[i])*(x-i);}};
  ways.set(key,w);return w;
}
/// How much of a round world lies in our space when it drifts along the axes beyond the third (d >= 4): the cut of a ball of d dimensions by a space of three is a ball
/// too, of radius sqrt(1 - w^2) where w is how far its middle has gone along them. Every axis has a time of its own; t in seconds of the screen.
const DRIFT=[11,17.3,26.9],AWAY=.94;
const slice=(d,t)=>{const n=d-3;if(n<1)return 1;let q=0;for(let i=0;i<n;i++)q+=Math.sin(2*Math.PI*t/DRIFT[i])**2;return Math.sqrt(1-AWAY*AWAY*Math.min(1,q));};
/// The insides of a star, out from the middle, by the heat of its face: a cool one boils all through, one like the Sun under its face only (from 0.713 of its radius),
/// a hot one carries its light out by rays. What does not burn has no hearth; a giant hides a small one, a white dwarf (null) is not reckoned.
function inside(s,R){
  const K=s.kelvin,deep=K<3500?0:Math.min(1,((K-3500)/3000)**1.2),fire={name:'ядро, где идёт синтез',to:.25},ray={name:'зона лучистого переноса',to:deep},boil={name:'зона конвекции',to:1};
  if(R*s.size<.05)return null;if(s.kind==='ember')return [boil];if(s.kind==='late')return [{...fire,to:.04},boil];
  return deep>=1?[{...fire,to:.18},{...ray,to:1}]:deep>.3?[fire,ray,boil]:[fire,boil];
}
/// Sunlight at r of today's distance: it spreads over a ball of d-1 dimensions.
const dim=(r,d)=>r**(1-d);
const api={star,ball,heat,air,water,fate,slice,inside,dim,ours:{g:1,a:1,d:3},limits:{g:[.1,10],a:[.5,1.6],d:[1,6]}};
if(typeof module!=='undefined')module.exports=api;else root.GenesisLaws=api;
})(typeof window==='undefined'?globalThis:window);
