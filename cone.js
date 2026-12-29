// The map of the Universe: its whole history as a body one can turn, cut and fly into. Up goes time, across lies space; a round cut is all that we see today, at one moment.
//
//   await GenesisCone.open()     the map stands over the whole main screen, the scene under it sleeps; close() gives it back
//   GenesisCone.at(years)        the moment of the cut;  .on;  .fly(key) to a real galaxy of REAL, .fly() to all the near ones
//   GenesisCone.enter()          into our Galaxy: its stars, cone-home.js
//   GenesisCone.math             the numbers alone, for tests/cone.js: billions of years and billions of light years
//
// Two switches. «Вся Вселенная»: the cut is flat, everything at one moment, as nobody sees it. «Что мы видим»: every place is shown at the moment its light left for us, so the cut bends
// down along the ways of the galaxies to the beginning. Distances «как были тогда» or «как стали сегодня» (comoving). Growth of space: world/cosmos.js. What is true and what is drawn: docs/cone.md.
(root => {
'use strict';
const C = root.GenesisCosmos || require('../world/cosmos.js'), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- the numbers: t in billions of years since the beginning, lengths in billions of light years ------------------------------------------------------------------
// Tables over u = cube root of t/NOW: there both the size of space and the way of light are smooth from the first moment.
const NOW = C.NOW / 1e9, N = 2048, RELIC = 3.8e-4, scale = new Float64Array(N + 1), way = new Float64Array(N + 1);      // way: how far light has come since the beginning, in the lengths of today
for (let i = 1; i <= N; i++) { const t = NOW * (i / N) ** 3, m = NOW * ((i - .5) / N) ** 3; scale[i] = C.space(t * 1e9).a; way[i] = way[i - 1] + 3 * NOW * ((i - .5) / N) ** 2 / N / C.space(m * 1e9).a; }
const look = (l, x) => { x = clamp(x, 0, 1) * N; const i = Math.min(N - 1, Math.floor(x)); return l[i] + (l[i + 1] - l[i]) * (x - i); }, turn = t => Math.cbrt(Math.max(t, 0) / NOW);
const size = t => look(scale, turn(t)), run = t => look(way, turn(t));
const when = w => { let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; if (way[m] < w) a = m; else b = m; } return NOW * ((a + clamp((w - way[a]) / (way[b] - way[a]), 0, 1)) / N) ** 3; };
const EDGE = run(NOW) - run(RELIC);                                     // the farthest that is seen today, where it is now
const horizon = now => Math.max(0, run(now) - run(RELIC));
const seen = (far, now) => far >= horizon(now) ? RELIC : when(run(now) - far);      // the moment light left a place `far` away, to be here at `now`
const apart = (t, now) => size(t) * Math.max(0, run(now) - run(t));                 // how far that place was then
const widest = now => { let best = [0, 0]; for (let i = 1; i < 400; i++) { const t = now * (i / 400) ** 1.5, d = apart(t, now); if (d > best[1]) best = [t, d]; } return best; };
const speeds = (() => { let slow = [9, 0]; for (let t = 3; t < 13; t += .02) { const v = size(t + .3) - size(t - .3); if (v < slow[0]) slow = [v, t]; } return slow[1]; })();      // since when the growth of space gathers speed
const reach = z => { let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; if (scale[m] < scale[N] / (1 + z)) a = m; else b = m; } const u = (a + clamp((scale[N] / (1 + z) - scale[a]) / (scale[b] - scale[a]), 0, 1)) / N; return run(NOW) - look(way, u); };      // where a galaxy of this redshift is now
const LY = 3.261564e-3, spread = (ra, far) => [far * Math.cos(ra * Math.PI / 180), -far * Math.sin(ra * Math.PI / 180)];      // billions of light years in a megaparsec; the map has one angle, right ascension, seen from the north
// Real ones with a name: right ascension, how far now (billions of light years). Sources: docs/cone.md.
const REAL = { a3128: [52.55, reach(.0599)], fornax: [50.674, 20.8 * LY], virgo: [187.706, 16.8 * LY], coma: [195.034, 100 * LY], perseus: [49.951, 77.5 * LY], cena: [201.365, 3.8 * LY], m31: [10.685, .765 * LY], a2199: [247.159, 130 * LY],
  bullet: [104.658, reach(.296)], quasar: [187.278, reach(.158)], gordo: [15.719, reach(.87)], ton: [187.104, reach(2.219)], j0313: [48.433, reach(7.642)], gnz11: [189.106, reach(10.603)], mom: [150.093, reach(14.44)] };
/// The far ones of galaxies/far.json as [x, z, a cluster, name, redshift]: the name tells the place in the sky, the redshift how far.
const afar = book => book.lists.flatMap(l => l.rows.map(q => { const [name, z] = q.split(' '); return [...spread((+name.slice(1, 3) + name.slice(3, 5) / 60) * 15, reach(+z)), l.kind === 'cluster' ? 1 : 0, name, +z]; }));
/// The near ones of galaxies/galaxies.bin (its form: tools/world/galaxies.py) as [x, z, row]; without Fornax A, whose distance there comes from its speed and here from its stars, and without what belongs to the far ones.
const NEAREST = 1.6, nearby = bin => { const b = new DataView(bin), n = b.getUint32(4, true), out = []; for (let i = 0, k = 16; i < n; i++, k += 12) { const x = b.getInt16(k, true), y = b.getInt16(k + 2, true), far = .5 * 2 ** (b.getUint16(k + 6, true) / 1950) / 1e6 * LY; if (far > 5e-4 && far < NEAREST && i !== FORNAX) out.push([...spread(Math.atan2(y, x) * 180 / Math.PI, far), i]); } return out; }, FORNAX = 622;
const math = { NOW, EDGE, RELIC, size, run, when, seen, apart, widest, horizon, speeds, reach, REAL, afar, nearby, FORNAX };
if (typeof module !== 'undefined') { module.exports = math; return; }

const T = root.T, V = root.GENESIS_V || '', box = document.querySelector('#top'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TALL = 2, DEEP = 4000, SUN = NOW - 4.57, LIFE = NOW - 3.5, HOME = NOW - 13, HOLES = .5, STARS = .15;
let WIDE = .56;                                                         // radius of the map today, by the shape of the window

// ---- the places: galaxies and holes over all of the space, not on its rim ----------------------------------------------------------------------------------------
let seed = 20261226; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const spot = far => { const a = rnd() * 2 * Math.PI; return [far * Math.cos(a), far * Math.sin(a)]; }, evenly = () => spot(Math.max(NEAREST, EDGE * Math.sqrt(rnd()))), byLight = () => spot(run(NOW) - run(mix(.3, NOW - 1.6, rnd())));      // nothing drawn stands among the near ones, which are all real
const TINT = [[.55, .74, 1], [.74, .86, 1], [1, .80, .60], [1, .90, .76]];
// Galaxies: x, z, own moment (-1: on the cut), size, colour, kind (0: in both looks, 1: only where light comes from), turn.
const GAL = []; for (let i = 0; i < 1900; i++) GAL.push([...evenly(), -1, Math.min(6, .8 + .55 * (rnd() ** -.45 - 1)), ...TINT[rnd() * 4 | 0], 0, rnd()]);
for (let i = 0; i < 700; i++) GAL.push([...byLight(), -1, Math.min(6, .9 + .6 * (rnd() ** -.45 - 1)), ...TINT[rnd() * 4 | 0], 1, rnd()]);
const PATHS = []; for (let i = 0; i < 420; i++) PATHS.push([...(i % 3 ? evenly() : byLight()), i % 3 ? 0 : 1]);
for (const p of PATHS) for (let k = 0; k < 3; k++) GAL.push([p[0], p[1], .4 + (NOW - .5) * rnd(), .5 + .9 * rnd(), ...TINT[rnd() * 4 | 0], p[2], rnd()]);
// Holes: x, z, when it appeared, how long its thread is drawn, where to it leans, breadth, kind (0 a hole, 1 that of our Galaxy, 2 our own way).
const HOLE = []; for (let i = 0; i < 60; i++) HOLE.push([...(i % 4 ? evenly() : byLight()), HOLES + (NOW - 2.2) * rnd() ** 1.25, 1.1 + 1.1 * rnd(), rnd() * 6.283, 1, 0]);
for (const [t, a] of [[1.6, .5], [5.2, 2.7], [8.1, .2], [11.4, 2.9]]) HOLE.push([0, 0, t, 1.5, a, 1.25, 1]);

// ---- the picture ---------------------------------------------------------------------------------------------------------------------------------------------------
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D grow,back;uniform float cut,bend,flat_,wide,broad,edge,scale;uniform vec4 aim;uniform vec3 mid;uniform vec4 view;
const float NOW=${NOW.toFixed(6)},TALL=${TALL}.,RELIC=${RELIC};
float row(sampler2D s,float x,int k){x=clamp(x,0.,1.)*2047.;int i=min(2046,int(x));return mix(texelFetch(s,ivec2(i,0),0)[k],texelFetch(s,ivec2(i+1,0),0)[k],x-float(i));}
float turn(float t){return pow(max(t,0.)/NOW,1./3.);}
float size(float t){return row(grow,turn(t),0);}float run(float t){return row(grow,turn(t),1);}
float seen(float far){float w=run(cut)-far;float u=row(back,w/${run(NOW).toFixed(6)},0);return max(NOW*u*u*u,min(RELIC,cut));}
float sight(){return max(run(cut)-run(RELIC),1e-4);}
float onCut(float far){return mix(cut,min(cut,seen(far)),bend);}       // galaxies come down along their own ways
vec3 place(vec2 c,float t){return vec3(c.x,0,c.y)*(mix(size(t),1.,flat_)*broad*wide/edge)+vec3(0,TALL*t/NOW,0);}
vec3 turned(vec3 p){p-=mid;float x=p.x*aim.x+p.z*aim.y,z=p.z*aim.x-p.x*aim.y;return vec3(x,p.y*aim.z-z*aim.w,p.y*aim.w+z*aim.z)*scale;}
vec4 shown(vec3 q){float w=1.-.2*q.z;return vec4(q.xy*view.xy+view.zw*w,0,w);}
vec3 age(float t){                                                       // colour of a time: hot fog, dark ages, blue young stars, warm old ones
  vec3 c=mix(vec3(1.,.72,.40),vec3(.42,.13,.09),smoothstep(.0002,.012,t));c=mix(c,vec3(.20,.18,.44),smoothstep(.03,.18,t));c=mix(c,vec3(.36,.58,1.),smoothstep(.15,1.2,t));
  c=mix(c,vec3(.46,.62,1.),smoothstep(2.,4.,t));c=mix(c,vec3(.58,.48,.95),smoothstep(5.,9.,t));return mix(c,vec3(.98,.62,.60),smoothstep(9.5,13.6,t));}
`;
const SHEET = [HEAD + `in vec2 q;out vec2 c;out float t;out vec3 e;uniform int wall;
void main(){float a=q.y*6.2831853;if(wall==1){t=cut*q.x*q.x;c=edge*vec2(cos(a),sin(a));}
else{float te=max(cut*(1.-q.x)*(1.-q.x*.5),min(RELIC,cut)),far=mix(q.x*edge,(run(cut)-run(te))*min(1.,q.x*40.),bend);c=far*vec2(cos(a),sin(a));t=onCut(far);}
e=turned(place(c,t));gl_Position=shown(e);}`, HEAD + `in vec2 c;in float t;in vec3 e;out vec4 o;uniform int wall;uniform sampler2D web;uniform float dim;
void main(){vec3 n=normalize(cross(dFdx(e),dFdy(e))),eye=normalize(vec3(-view.zw/view.xy*0.,5.)-e);float face=abs(dot(n,eye)),rim=pow(1.-face,2.2);
float far=length(c),g=clamp(size(t)*1.9,0.,1.);vec3 col=age(t);
float y=t,w=fwidth(y),ring=w<.45?1.-smoothstep(w*.6,w*1.7,abs(fract(y+.5)-.5)):0.;if(t<.5)ring=0.;
if(wall==1){float s=texture(web,vec2(atan(c.y,c.x)*.9549,t*.045)).g;o=vec4(col*(.035+.10*rim+.10*g*s*s)+vec3(.8,.88,1.)*ring*.13,0.)*dim;return;}
vec2 m=c/edge*1.5;vec4 s=texture(web,m);vec4 f=texture(web,m*5.3+.37);vec4 h=texture(web,vec2(atan(c.y,c.x)*.9549,t*.10+.2));
float net=mix(s.r*.8+s.g*.45+f.r*.22+f.g*.12,h.r*.55+h.g*.35+f.r*.12,bend*.75);
float fog=1.-smoothstep(.0003,.004,t),lump=mix(.35+.35*s.b,net*1.5,g);
float glow=mix(.10+.30*lump*lump+.62*lump*g,.85+.12*s.b,fog);glow*=mix(1.,.42+1.5*rim,bend);
o=vec4(col*glow+vec3(.85,.9,1.)*ring*.20*bend,0.)*dim;
if(wall==0){float d=abs(far-edge)/max(fwidth(far),1e-6);o.rgb+=vec3(1.,.93,.86)*(1.-smoothstep(1.,2.2,d))*.7*(1.-bend);}}`];
const SPRITE = [HEAD + `layout(location=0)in vec2 at;layout(location=1)in vec4 a;layout(location=2)in vec4 b;out vec4 col;out vec2 k;uniform float dot_,dim;uniform int holes;
void main(){float far=length(at),top=onCut(far),own=a.x,t=holes==1?top:own<0.?top:own;float on;
if(holes==2){on=smoothstep(.12,.55,t)*(a.y>0.?1.:0.);}else if(holes==1){on=smoothstep(b.x-.05,b.x+.25,top)*step(own,top)*.9;if(b.x<9.&&a.y>1.4&&b.x>2.)on=0.;}
else{on=smoothstep(.12,.55,t)*(own<0.?mix(.72,1.,bend):.42*step(own,top)*(1.-smoothstep(top-.5,top,own)));on*=mix(1.,bend,b.w);}
on*=mix(1.,1.-smoothstep(sight()*.96,sight(),far),bend);
vec3 e=turned(place(at,t));gl_Position=shown(e);float w=max(gl_Position.w,.05);k=vec2(0);
float big=a.y*pow(max(scale,1.),.62)*mix(.55,1.,smoothstep(.3,3.,t));gl_PointSize=min(clamp(dot_*(holes==1?9.:4.4)*big/w,1.6,150.),dot_*64.);on*=smoothstep(.06,.35,gl_Position.w);
if(holes==2){gl_PointSize=min(dot_*a.y*(a.y<3.?clamp(pow(max(scale,1.)/40.,.25),.9,2.3):clamp(pow(max(scale,1.),.2),1.,2.))/clamp(w,.5,1.5),dot_*30.);col=vec4((a.y<3.?vec3(.30,.86,.62):vec3(.50,1.,.80))*on*dim,a.y<3.?-2.:-3.);if(on<.004)gl_Position=vec4(2,2,2,1);return;}
vec3 tint=holes==1?vec3(1.,.55,.28):vec3(a.z,a.w,b.x)*mix(vec3(.75,.9,1.25),vec3(1.),smoothstep(1.,8.,t));col=vec4(tint*on*dim,holes==1?-1.:step(1.9,a.y));k=vec2(b.z*6.283,a.y);if(on<.004)gl_Position=vec4(2,2,2,1);}`, `#version 300 es
precision highp float;in vec4 col;in vec2 k;out vec4 o;                // k is not set for the real ones
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float v;
if(col.a<-2.5){v=exp(-r*r*16.)*1.3+exp(-abs(p.x)*16.)*exp(-abs(p.y)*3.4)+exp(-abs(p.y)*16.)*exp(-abs(p.x)*3.4);v*=smoothstep(1.,.7,r);}      // a real one: a small star with four rays
else if(col.a<-1.5)v=smoothstep(1.,.35,r);
else if(col.a<0.){v=exp(-pow((r-.52)/.13,2.))*1.1+.28*exp(-r*r*5.);v*=r<.36?.25:1.;}      // a bright ring round a dark middle
else{float c=cos(k.x),s=sin(k.x);p=mat2(c,-s,s,c)*p;p.y*=1.+fract(k.x*7.)*1.3;float d=length(p),g=atan(p.y,p.x);
float arm=.5+.5*cos(2.*g-5.5*log(d+.09)),disc=exp(-d*3.6)*(.25+1.5*arm*arm);v=exp(-d*d*42.)*1.6+mix(exp(-d*d*9.)*.55,disc,col.a);v*=smoothstep(1.,.75,r);}
o=vec4(col.rgb*v,0.);}`];
const THREAD = [HEAD + `layout(location=0)in vec2 at;layout(location=1)in vec4 a;layout(location=2)in vec2 b;out vec4 col;out float side;uniform vec2 px;uniform int kind;uniform float dim;
float t0(float s,float end){return mix(.25,end,s);}
vec3 along(float s,float end){float t=kind==0?a.x+a.y*s:mix(kind==2?${HOME.toFixed(3)}:min(.25,end),end,s);vec3 p=place(at,t);if(kind==0){float o=(.2*s+1.5*s*s-.7*s*s*s)*.075*min(1.,.35+a.x*.12);p+=vec3(cos(a.z),0,sin(a.z))*o;}return p;}
void main(){int i=gl_VertexID>>1;side=float(gl_VertexID&1)*2.-1.;float s=float(i)/31.,end=kind==0?0.:onCut(length(at)),far=length(at);
vec4 A=shown(turned(along(s,end))),B=shown(turned(along(s+(s<.99?.02:-.02),end)));vec2 u=A.xy/A.w,v=(B.xy/B.w-u)*px*(s<.99?1.:-1.);v=normalize(v+1e-6);
float w=1.,on=1.,near=pow(max(scale,1.),.4)/max(A.w,.2);vec3 tint;
if(kind==0){float top=onCut(far),t=a.x+a.y*s;w=a.w*(.5+2.6*pow(1.-s,14.))*min(near,5.);tint=mix(vec3(1.,.36,.16),vec3(1.,.78,.55),s*s);on=(.30+.55*s)*step(a.x,top)*step(t,cut)*(b.x>.5?1.15:mix(.75,.42,bend));}
else if(kind==1){w=.9*min(near,2.);tint=age(mix(.25,end,s))*1.1;on=.085*mix(.35,1.,smoothstep(0.,4.,t0(s,end)))*mix(1.,1.7,bend)*step(.25,end)*mix(1.,bend,a.x)*mix(1.,1.-smoothstep(sight()*.96,sight(),far),bend)*smoothstep(0.,.15,s);}
else{w=1.1;tint=vec3(1.,.70,.25);on=step(${HOME.toFixed(3)},end)*1.1;}
on*=smoothstep(.06,.3,A.w);w+=.7;col=vec4(tint*on*dim,w);u+=vec2(-v.y,v.x)*side*w/px;gl_Position=vec4(u*A.w,0,A.w);}`, `#version 300 es
precision highp float;in vec4 col;in float side;out vec4 o;void main(){float d=abs(side)*col.a;o=vec4(col.rgb*(1.-smoothstep(col.a-1.4,col.a,d)),0.);}`];
const FLASH = [HEAD + `out vec2 p;uniform vec2 px;uniform float dim;void main(){p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 a=shown(turned(vec3(0)));gl_Position=vec4(a.xy+p*dim*a.w/px,0,a.w);}`,
`#version 300 es
precision highp float;in vec2 p;out vec4 o;void main(){float r=length(p);o=vec4((vec3(1.,.95,.85)*exp(-r*r*55.)*1.6+vec3(1.,.66,.36)*exp(-r*5.5)*.8)*smoothstep(1.,.6,r),0.);}`];
const BAKE = [`#version 300 es
out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(q*2.-1.,0,1);}`, `#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;                    // the web of matter: threads along the zeros of a smooth noise that closes on itself
uint h(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
float n(vec2 p,int m,uint s){ivec2 i=ivec2(floor(p));vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float v[4];for(int k=0;k<4;k++){ivec2 d=ivec2(k&1,k>>1),c=(i+d)%m;float a=float(h(uvec3(c,s))>>8u)/16777215.*6.2831853;v[k]=dot(vec2(cos(a),sin(a)),f-vec2(d));}return mix(mix(v[0],v[1],u.x),mix(v[2],v[3],u.x),u.y);}
float net(vec2 p,int m,uint s,float w){vec2 a=vec2(n(p,m,s+9u),n(p,m,s+11u))*.55;float v=n(mod(p+a+float(m),float(m)),m,s)+.45*n(mod(2.*(p+a)+float(m*2),float(m*2)),m*2,s+3u);return exp(-v*v/(w*w))+.35*exp(-abs(v)/(w*2.6));}
void main(){float k=.35+.65*smoothstep(-.35,.4,n(q*6.,6,40u));o=vec4(net(q*9.,9,1u,.030)*k,net(q*23.,23,5u,.05)*k,.5+.7*n(q*7.,7,21u)+.35*n(q*19.,19,22u),1.);o*=.74;}`];

// The real ones come when they are needed: the far ones, 9 KB, with the map, the near ones, 0.6 MB, on the way to them.
const real = { far: [], near: [], asked: {} }, bring = (what, file, read) => { if (real.asked[what]) return; real.asked[what] = true; fetch('world/galaxies/' + file + V).then(r => { if (!r.ok) throw new Error(file + ': ' + r.status); return what === 'near' ? r.arrayBuffer() : r.json(); }).then(d => { real[what] = read(d); if (gl && !gl.isContextLost()) build(); wake(); }).catch(() => { real.asked[what] = false; }); };
let el, gl, canvas, prog = {}, mesh = {}, raf = 0, then = 0, back = null, view = null, opening = 0, dead = false;
const st = { cut: NOW, bend: 0, flat: 0, wantBend: 0, wantFlat: 0, yaw: .5, pitch: .30, zoom: 1, pan: [0, 0, 0], to: null, play: false, spin: calm ? 0 : .05 }, stage = { x: 0, y: 0, w: 1, h: 1, unit: 1, W: 1, H: 1 };
const $ = s => el.querySelector(s), near = (x, d = 0) => T.num(x, d);
const link = ([v, f]) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('cone: ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('cone: ' + gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => n in at ? at[n] : at[n] = gl.getUniformLocation(p, n) }; };
function table(unit, rows) { const t = gl.createTexture(), d = new Float32Array(2048 * 2); rows(d); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, 2048, 1, 0, gl.RG, gl.FLOAT, d); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); }
function floats(data, parts, step) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); let o = 0; const all = parts.reduce((a, b) => a + b); parts.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, o); if (step) gl.vertexAttribDivisor(i, 1); o += n * 4; }); return v; }
function build() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' }); if (!gl) throw new Error('no WebGL 2');
  prog = { sheet: link(SHEET), sprite: link(SPRITE), thread: link(THREAD), flash: link(FLASH), bake: link(BAKE) };
  table(0, d => { for (let i = 0; i < 2048; i++) { d[2 * i] = look(scale, i / 2047); d[2 * i + 1] = look(way, i / 2047); } });
  table(1, d => { for (let i = 0; i < 2048; i++) d[2 * i] = turn(when(run(NOW) * i / 2047)); });
  const S = 1024, t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  mesh.none = gl.createVertexArray(); gl.bindVertexArray(mesh.none); gl.viewport(0, 0, S, S); gl.disable(gl.BLEND); gl.useProgram(prog.bake.p); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const X = gl.getExtension('EXT_texture_filter_anisotropic'); if (X) gl.texParameterf(gl.TEXTURE_2D, X.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  const R = 110, Q = 96, v = [], n = []; for (let i = 0; i <= R; i++) for (let j = 0; j <= Q; j++) v.push(i / R, j / Q); for (let i = 0; i < R; i++) for (let j = 0; j < Q; j++) { const a = i * (Q + 1) + j, b = a + Q + 1; n.push(a, b, a + 1, a + 1, b, b + 1); }
  mesh.sheet = floats(v, [2]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(n), gl.STATIC_DRAW); mesh.count = n.length;
  mesh.gal = floats(GAL.flatMap(g => [g[0], g[1], g[2], g[3], g[4], g[5], g[6], 0, g[8], g[7]]), [2, 4, 4]);
  mesh.ring = floats(HOLE.flatMap(h => [h[0], h[1], 0, h[6] ? 1.5 : 1, 0, 0, h[2], 0, 0, 0]), [2, 4, 4]);
  mesh.path = floats(PATHS.flatMap(p => [p[0], p[1], p[2], 0, 0, 0, 0, 0]), [2, 4, 2], true); mesh.hole = floats(HOLE.flatMap(h => [h[0], h[1], h[2], h[3], h[4], h[5], h[6], 0]), [2, 4, 2], true); mesh.home = floats([0, 0, 0, 0, 0, 0, 0, 0], [2, 4, 2], true);
  const lights = (l, big) => floats(l.flatMap(g => [g[0], g[1], -1, big(g), 0, 0, 0, 0, 0, 0]), [2, 4, 4]), named = Object.values(REAL).map(([ra, far]) => spread(ra, far)); mesh.named = lights(named, () => 11); mesh.names = named.length;
  mesh.far = lights(real.far, () => 7); mesh.near = lights(real.near, () => 1.7); gl.bindVertexArray(null);
}

// ---- where a place of the map is on the screen: the same reckoning as in HEAD ---------------------------------------------------------------------------------------
function camera() {
  const now = st.cut, a = size(now), flat = st.flat, open = smooth(.3, 1, st.bend), w = widest(now)[1];
  const broad = mix(1, mix(.8 * a * EDGE / Math.max(w, 1e-6), EDGE / Math.max(horizon(now), .05), flat), open), high = TALL * now / NOW, r = WIDE * mix(a, 1, flat) * mix(1, flat > .5 ? 1 : .85, open);
  const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch), big = Math.max(high * cp + 2 * r * sp, 2 * r * stage.unit / stage.wideUnit), full = TALL;      // the early Universe is small: the map comes nearer to it, but not all the way, so one sees it grow
  const fit = Math.pow(full / Math.max(big, 1e-6), big < full ? .82 : 1);
  return { broad, fit, scale: fit * st.zoom, mid: [st.pan[0], high / 2 + st.pan[1], st.pan[2]], cy: Math.cos(st.yaw), sy: Math.sin(st.yaw), cp, sp, sight: horizon(now), high, r };
}
const place = (x, z, t, k = view) => { const s = mix(size(t), 1, st.flat) * k.broad * WIDE / EDGE; return [x * s, TALL * t / NOW, z * s]; };
function screen(p, k = view) { const x0 = p[0] - k.mid[0], y0 = p[1] - k.mid[1], z0 = p[2] - k.mid[2], x = (x0 * k.cy + z0 * k.sy) * k.scale, z = z0 * k.cy - x0 * k.sy, y = (y0 * k.cp - z * k.sp) * k.scale, w = 1 - .2 * (y0 * k.sp + z * k.cp) * k.scale; return { x: stage.x + x / w * stage.unit, y: stage.y - y / w * stage.unit, w }; }
/// By how much the middle of the picture moves in space for a step on the screen (pixels).
const shift = (dx, dy, k = view) => { const u = 1 / (stage.unit * k.scale), x = dx * u, y = -dy * u, z = -y * k.sp; return [x * k.cy - z * k.sy, y * k.cp, x * k.sy + z * k.cy]; };
function draw() {
  if (gl.isContextLost()) return; const k = view = camera(), W = canvas.width, H = canvas.height, d = W / stage.W; gl.viewport(0, 0, W, H); gl.clearColor(.018, .024, .066, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
  const use = (q, more) => { gl.useProgram(q.p); const u = q.u; gl.uniform1i(u('grow'), 0); gl.uniform1i(u('back'), 1); gl.uniform1i(u('web'), 2); for (const [n, v] of [['cut', st.cut], ['bend', st.bend], ['flat_', st.flat], ['wide', WIDE], ['broad', k.broad], ['edge', EDGE], ['scale', k.scale], ['dot_', d], ['dim', 1]]) gl.uniform1f(u(n), v);
    gl.uniform4f(u('aim'), k.cy, k.sy, k.cp, k.sp); gl.uniform3f(u('mid'), ...k.mid); gl.uniform4f(u('view'), 2 * stage.unit / stage.W, 2 * stage.unit / stage.H, 2 * stage.x / stage.W - 1, 1 - 2 * stage.y / stage.H); gl.uniform2f(u('px'), W / 2, H / 2); if (more) more(u); };
  const veil = mix(1, .2, smooth(Math.log(4), Math.log(70), Math.log(k.scale))), wall = veil * mix(1, mix(.0, .35, st.flat), smooth(.2, .8, st.bend));
  gl.bindVertexArray(mesh.sheet); use(prog.sheet, u => { gl.uniform1i(u('wall'), 1); gl.uniform1f(u('dim'), wall); }); if (wall > .01) gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0); gl.uniform1i(prog.sheet.u('wall'), 0); gl.uniform1f(prog.sheet.u('dim'), .9 * veil);      // from near by the drawn web gives way to the real galaxies
  gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  const lines = (kind, vao, n) => { gl.bindVertexArray(vao); gl.uniform1i(prog.thread.u('kind'), kind); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 64, n); };
  use(prog.thread, u => gl.uniform1f(u('dim'), 1)); gl.uniform1f(prog.thread.u('dim'), veil); lines(1, mesh.path, PATHS.length); gl.uniform1f(prog.thread.u('dim'), 1); lines(0, mesh.hole, HOLE.length); lines(2, mesh.home, 1);
  const room = Math.PI * (k.r * k.scale * stage.unit) ** 2 * mix(Math.max(.12, k.sp), 1, st.bend);      // a small or slanting cut has little room for so many lights: they are dimmer there
  gl.bindVertexArray(mesh.gal); use(prog.sprite, u => { gl.uniform1i(u('holes'), 0); gl.uniform1f(u('dim'), clamp(Math.sqrt(room / 25e4), .26, 1)); }); gl.drawArrays(gl.POINTS, 0, GAL.length); gl.bindVertexArray(mesh.ring); gl.uniform1i(prog.sprite.u('holes'), 1); gl.uniform1f(prog.sprite.u('dim'), .9); gl.drawArrays(gl.POINTS, 0, HOLE.length);
  gl.uniform1i(prog.sprite.u('holes'), 2); const wideNear = k.scale * k.broad * WIDE / EDGE * stage.unit * (st.flat > .5 ? 1 : size(st.cut)), some = (vao, n, dim) => { if (n && dim > .02) { gl.uniform1f(prog.sprite.u('dim'), dim); gl.bindVertexArray(vao); gl.drawArrays(gl.POINTS, 0, n); } };
  some(mesh.near, real.near.length, Math.min(.85, (wideNear / 330) ** 1.3)); some(mesh.far, real.far.length, .75); some(mesh.named, mesh.names, 1); if (wideNear > 25) bring('near', 'galaxies.bin', nearby);
  gl.bindVertexArray(mesh.none); use(prog.flash, u => gl.uniform1f(u('dim'), d * 74 * Math.min(1, .4 + st.cut) * Math.min(2.2, Math.sqrt(st.zoom)) * (1 - .55 * k.sp))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
}

// ---- the words by the picture ----------------------------------------------------------------------------------------------------------------------------------------
const rim = side => { const a = st.yaw; return [side * Math.cos(a) * EDGE, side * Math.sin(a) * EDGE]; }, whole = () => st.wantBend < .5, there = t => () => t <= st.cut + 1e-9, dome = (side, far) => { const a = st.yaw; return [side * Math.cos(a) * far, side * Math.sin(a) * far]; };
// Chinese and Japanese count by hundreds of millions (e) and tens of thousands (w).
const bil = (x, d = 1) => ({ n: near(x, d), e: near(+(x * 10).toPrecision(3)) }), ago = t => T('{n} млрд лет назад', bil(NOW - t)), own = 'own', dark = 'dark';
const first = HOLE.slice(0, 60).reduce((a, b) => Math.abs(b[2] - 4) + Math.hypot(b[0], b[1]) / 30 < Math.abs(a[2] - 4) + Math.hypot(a[0], a[1]) / 30 ? b : a);
// side, its look, is it there, the place [x, z, t], title, line, the moment a press leads to
const MARKS = [
  [1, '', () => true, () => [0, 0, 0], () => T('Большой взрыв'), () => ago(0), RELIC],
  [-1, '', () => whole() && st.cut > .1, () => [...rim(-1), RELIC], () => T('Реликтовый свет'), () => T('через 380 тысяч лет'), RELIC],
  [1, '', () => whole() && st.cut >= STARS, () => [...rim(.6), STARS], () => T('Первые звёзды'), () => T('через 100–200 млн лет'), STARS + .05],
  [-1, dark, () => whole() && st.cut >= HOLES, () => [...rim(-.7), HOLES], () => T('Первые большие чёрные дыры'), () => T('раньше чем через 500 млн лет'), HOLES + .1],
  [1, own, () => whole() && st.cut >= HOME, () => [0, 0, HOME], () => T('Наша Галактика'), () => T('начала собираться 13 млрд лет назад'), HOME],
  [-1, dark, () => whole() && st.cut >= first[2] + first[3], () => [first[0], first[1], first[2]], () => T('Чёрная дыра'), () => T('нить уходит в будущее и обрывается: внутри время кончается'), 0],
  [1, '', () => whole() && st.cut >= speeds, () => [...rim(1), speeds], () => T('Расширение ускоряется'), () => T('последние {n} млрд лет', bil(NOW - speeds, 0)), speeds],
  [1, dark, () => st.cut >= 8.2, () => [0, 0, whole() ? 8.1 : Math.min(8.1, st.cut)], () => T('Стрелец A*'), () => T('чёрная дыра в середине нашей Галактики'), 0],
  [-1, own, () => whole() && st.cut >= SUN, () => [0, 0, SUN], () => T('Солнце и Земля'), () => ago(SUN), SUN],
  [1, own, () => whole() && st.cut >= LIFE, () => [0, 0, LIFE], () => T('Жизнь'), () => T('не позже {n} млрд лет назад', bil(NOW - LIFE)), LIFE],
  [1, own, () => st.cut > NOW - 1e-3, () => [0, 0, NOW], () => T('Мы'), () => T('людям 300 тысяч лет'), NOW],
  [1, own, () => !whole() && st.cut <= NOW - 1e-3 && st.cut > HOME, () => [0, 0, st.cut], () => T('Место нашей Галактики'), () => T('так далеко назад увидели бы отсюда тогда'), 0],
  [-1, '', () => !whole() && st.cut > NOW - 1e-3, () => { const f = run(NOW) - run(SUN); return [...dome(-1, f), SUN]; }, () => T('Ровесник Земли'), () => T('этот свет шёл {n} млрд лет', bil(NOW - SUN)), 0],
  [1, '', () => !whole() && st.cut > 1 && st.wantFlat < .5, () => { const w = widest(st.cut)[0]; return [...dome(1, run(st.cut) - run(w)), w]; }, () => T('Самое широкое место'), () => T('до края {n} млрд св. лет, свет вышел {k} млрд лет назад', (([t, d]) => ({ ...bil(d), k: bil(NOW - t).n, ke: bil(NOW - t).e }))(widest(st.cut))), 0],
  [1, '', () => !whole() && st.cut > .1, () => [...dome(.99, horizon(st.cut)), RELIC], () => T('Реликтовый свет'), () => T('дальше ничего не видно'), 0]];
// The real ones, the first of them the first to get a place for a name; a press flies to it. Of those that would stand one over another or upon us only one is named.
const NAMES = [['fornax', () => T('Галактика Форнакс A')], ['a3128', () => T('Скопление Abell 3128')], ['mom', () => T('Галактика MoM-z14')], ['ton', () => T('Квазар TON 618')], ['m31', () => T('Туманность Андромеды')], ['virgo', () => T('Скопление Девы')], ['coma', () => T('Скопление Волос Вероники')], ['quasar', () => T('Квазар 3C 273')], ['gordo', () => T('Скопление Эль-Гордо')], ['perseus', () => T('Скопление Персея')], ['cena', () => T('Галактика Центавр A')], ['bullet', () => T('Скопление Пуля')], ['j0313', () => T('Квазар J0313–1806')], ['a2199', () => T('Скопление Abell 2199')], ['gnz11', () => T('Галактика GN-z11')]];
const trueAt = key => { const [ra, far] = REAL[key], bent = st.bend * st.bend * (3 - 2 * st.bend); return [...spread(ra, far), mix(st.cut, Math.min(st.cut, seen(far, st.cut)), bent)]; };
function named_() {      // which of the real ones are named now
  const us = screen(place(0, 0, st.cut)), taken = [us], most = stage.W < 760 ? 4 : 7; let n = 0;
  for (const m of marks) { if (!m.key) continue; m.show = false; const far = REAL[m.key][1]; if (n >= most || st.cut < .6 || far > horizon(st.cut) || view.scale < 1.5 && whole() && m.key !== 'ton') continue; const p = screen(place(...trueAt(m.key))); if (p.w < .1 || p.x < 0 || p.x > stage.W || p.y < stage.top || p.y > stage.low || taken.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 22)) continue; taken.push(p); m.show = true; n++;
    const side = p.x < us.x - 6 ? -1 : p.x > us.x + 6 ? 1 : m.side; if (side !== m.side) { m.side = side; m.el.classList.toggle('left', side < 0); m.el.classList.toggle('right', side > 0); } }
}
// ---- one place chosen: what stands under the pointer, its card, the way to it ----------------------------------------------------------------------------------------
// The scenes of the main screen that these places have; the names and the words of the 46 thousand come from galaxies.js and world/galaxies/book.js, a part at a time.
const SITE = { fornax: 'galaxy-ngc-1316', m31: 'galaxy-m31', virgo: 'galaxy-m87', coma: 'galaxy-ngc-4889', perseus: 'galaxy-perseus-a', cena: 'galaxy-cen-a', a2199: 'galaxy-ngc-6166', quasar: '3c-273', ton: 'ton-618' };
const SAY = { quasar: () => T('Огромная чёрная дыра в середине далёкой галактики. Газ вокруг неё светит ярче всех звёзд этой галактики.'), cluster: () => T('Сотни галактик, которые держит вместе общее притяжение.'), far: () => T('Одна из самых далёких известных галактик.'), galaxy: () => T('Настоящая галактика на своём измеренном расстоянии.') };
const sort = key => /^(ton|quasar|j0313)$/.test(key) ? 'quasar' : /^(mom|gnz11)$/.test(key) ? 'far' : /^(fornax|m31|cena)$/.test(key) ? 'galaxy' : 'cluster';
const realOf = key => ({ key, title: NAMES.find(n => n[0] === key)[1](), line: SAY[sort(key)](), id: SITE[key], c: spread(...REAL[key]), far: REAL[key][1] });
let kit = null; const known = new Map(), isles = async () => { if (!root.GenesisGalaxies) throw new Error('no galaxies.js'); if (!root.GenesisGalaxyBook) await (root.GENESIS_LOAD ? root.GENESIS_LOAD('world/galaxies/book.js', 'GenesisGalaxyBook') : Promise.reject(new Error('no book.js'))); return kit = kit || root.GenesisGalaxies({ T, fmt: near, near2: x => near(x, Math.max(0, 1 - Math.floor(Math.log10(Math.abs(x) || 1)))) }); };
/// The words of a galaxy by its row; until they have come it is only «Галактика».
function rowOf(row, c, far) { const k = row + T.code; if (!known.has(k)) { const q = { row, title: T('Галактика'), line: SAY.galaxy(), c, far, wait: true }; known.set(k, q); isles().then(b => b.row(row)).then(w => { if (w) Object.assign(q, { title: w.title, type: w.type, line: w.line, id: w.id, thumb: w.galaxy.photo ? w.galaxy.photo.file : w.thumb, by: w.galaxy.photo && w.galaxy.photo.by }); }).catch(e => console.warn(e)).finally(() => { q.wait = false; if (over && over.item === q) tip(over.item, over.x, over.y); if (chosen === q) { card(); crumbs(); } }); } return known.get(k); }
const then_ = { cut: 0, near: null, far: null }, moments = (what, l) => { if (then_.cut !== st.cut) Object.assign(then_, { cut: st.cut, near: null, far: null }); return then_[what] = then_[what] && then_[what].length === l.length ? then_[what] : Float32Array.from(l, c => seen(Math.hypot(c[0], c[1]), st.cut)); };
/// What stands at this point of the screen: a real galaxy before a drawn one.
function pick(x, y, touch) {
  if (home && home.on) return home.pick(x, y, touch); if (!view || st.cut < .5) return null; const reach = touch ? 22 : 13, bent = st.bend * st.bend * (3 - 2 * st.bend), sight = horizon(st.cut); let best = null, least = 1e9;
  const near_ = (c, t, plus, make) => { const p = screen(place(c[0], c[1], t)); if (p.w < .1) return; const d = Math.hypot(p.x - x, p.y - y); if (d < reach && d + plus < least) { least = d + plus; best = make; } };
  near_([0, 0], st.cut, st.zoom < 3 ? 2 : -3, () => ({ home: true, title: T('Наша Галактика'), line: T('Нажмите, чтобы войти в неё и увидеть звёзды.') }));
  for (const key in REAL) if (REAL[key][1] < sight) near_(spread(...REAL[key]), trueAt(key)[2], -2, () => realOf(key));
  const far = moments('far', real.far); real.far.forEach((c, i) => { if (Math.hypot(c[0], c[1]) < sight) near_(c, mix(st.cut, far[i], bent), 0, () => ({ title: T(c[2] ? 'Скопление {n}' : 'Квазар {n}', { n: c[3] }), line: SAY[c[2] ? 'cluster' : 'quasar'](), c, far: Math.hypot(c[0], c[1]), z: c[4] })); });
  if (view.scale * view.broad * WIDE / EDGE * stage.unit > 60) { const t = moments('near', real.near); for (let i = 0; i < real.near.length; i++) near_(real.near[i], mix(st.cut, t[i], bent), 0, i); }
  if (typeof best === 'number') { const c = real.near[best]; return rowOf(c[2], c, Math.hypot(c[0], c[1])); } if (best) return best();
  for (const g of GAL) if (g[2] < 0 && g[3] > 1.2 && (!g[7] || bent > .5)) { const f = Math.hypot(g[0], g[1]); if (f < sight || bent < .5) near_(g, bent ? mix(st.cut, seen(f, st.cut), bent) : st.cut, 0, () => ({ drawn: true, title: T('Нарисованная галактика'), line: T('Настоящие отмечены зелёным') })); }
  return best && best();
}
let over = null, chosen = null, home = null;
const away = q => q.far != null ? T('свет шёл {x}', { x: old(NOW - seen(q.far, NOW)) }) : q.ly ? T('{n} св. лет от нас', { n: ly(q.ly) }) : '', ly = x => near(+x.toPrecision(3), x < 10 ? 1 : 0);
function tip(item, x, y) { const e = $('.tip'); over = item ? { item, x, y } : null; e.hidden = !item; $('.pad').style.cursor = item && !item.drawn ? 'pointer' : ''; if (!item) return; e.classList.toggle('drawn', !!item.drawn); e.innerHTML = '<b></b><small></small>'; e.firstChild.textContent = item.title; e.lastChild.textContent = item.home || item.drawn ? item.line : [item.bare ? item.type : '', away(item)].filter(Boolean).join(' · '); const w = e.offsetWidth, h = e.offsetHeight; e.style.transform = `translate(${clamp(x + 16, 8, stage.W - w - 8).toFixed(0)}px,${(y + 18 + h > stage.H ? y - h - 12 : y + 18).toFixed(0)}px)`; }
/// Chooses a place: the map flies to it and its card stands where the clock stood.
function choose_(q) {
  tip(null); if (!q || q.drawn) return; if (q.home) return enter(); chosen = q; card(); crumbs(); st.spin = 0; size_(); if (home && home.on) return home.fly(q);
  if (q.key) return fly(q.key); flyTo([q.c[0], q.c[1], Math.min(NOW, st.wantBend ? seen(q.far, NOW) : NOW)], true);
}
function card() {
  const e = $('.card'), q = chosen; el.classList.toggle('chosen', !!q); e.hidden = !q; if (!q) return; const link = q.id && q.id !== 'sun' ? '#' + q.id : q.id === 'sun' ? '#sun' : '', rows = [];
  if (q.far != null) rows.push([T('Свет в пути'), old(NOW - seen(q.far, NOW))], [T('Расстояние сегодня'), span(q.far)]); else if (q.ly) rows.push([T('От Земли'), T('{n} св. лет', { n: ly(q.ly) })]); if (q.z) rows.push([T('Красное смещение'), near(q.z, 2)]); if (q.planets) rows.push([T('Известно планет'), near(q.planets)]); if (q.bare) rows.push([T('Температура звезды'), T('{n} К', { n: near(+q.kelvin.toPrecision(2)) })]);
  e.innerHTML = `<img alt="" hidden><div class="who"><h3></h3><p class="type"></p><p class="line"></p></div><dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${link ? `<a class="go" href="${root.GENESIS_EXPLORE ? '' : 'https://nemi.space/'}${link}">${T(home && home.on ? 'Посмотреть вблизи' : 'Влететь в галактику')}</a>` : ''}<button type="button" class="off" aria-label="${T('Закрыть')}">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`;
  e.querySelector('h3').textContent = q.title; e.querySelector('.type').textContent = q.type || ''; e.querySelector('.line').textContent = q.line || ''; const i = e.querySelector('img'), src = q.thumb; if (src) { i.src = src + (/^data:/.test(src) ? '' : V); i.hidden = false; if (q.by) i.title = T('Снимок: {who}', { who: q.by }); } e.querySelector('.off').onclick = () => drop();
  const go = e.querySelector('.go'); if (go && root.GENESIS_EXPLORE) go.onclick = v => { v.preventDefault(); kept = { st: { ...st, pan: [...st.pan] }, home: home && home.on ? { ...home.state } : null, chosen: q }; close(); GenesisAddress.put('#cone'); GenesisAddress.put(link, true); dispatchEvent(new PopStateEvent('popstate')); };      // closing wrote the world under the map into this step of the history: «Back» belongs to the map
}
let kept = null;                                                         // where the map stood when one left it for a scene: the way back leads there
const drop = () => { chosen = null; card(); crumbs(); size_(); wake(); };
/// Вселенная › Наша Галактика › the star, or Вселенная › the galaxy: each word leads back to its place.
function crumbs() {
  const inside = !!(home && home.on), way = [[T('Вселенная'), () => { if (inside) leave(); chosen = null; card(); crumbs(); size_(); ease({ pitch: .3, zoom: 1, pan: [0, 0, 0] }); }]]; if (inside) way.push([T('Наша Галактика'), () => { drop(); home.whole(); }]); if (chosen) way.push([chosen.title]);
  const e = $('.crumbs'); e.hidden = way.length < 2; e.innerHTML = ''; way.forEach(([t, f], i) => { const last = i === way.length - 1, b = document.createElement(last ? 'span' : 'button'); b.textContent = t; if (last) b.setAttribute('aria-current', 'page'); else { b.type = 'button'; b.onclick = f; } e.append(b); if (!last) { const s = document.createElement('i'); s.textContent = '›'; s.setAttribute('aria-hidden', 'true'); e.append(s); } });
}
let entering = false;
/// Into our Galaxy: the map dives to our place, goes dark and opens again among the stars.
async function enter(at) {
  if (entering || home && home.on) return; entering = true; chosen = null; card(); tip(null); st.play = false; st.to = null; st.spin = 0; if (st.cut < NOW - 1e-3) st.cut = NOW; const dive = !at && st.zoom < DEEP / 2 && !calm; if (dive) { const v = camera(); ease({ pitch: st.pitch, zoom: DEEP, pan: [0, v.high / 2, 0] }); }
  try {
    if (!home) { if (!root.GenesisConeHome) await (root.GENESIS_LOAD ? root.GENESIS_LOAD('cone-home.js', 'GenesisConeHome') : Promise.reject(new Error('no cone-home.js'))); home = root.GenesisConeHome({ gl, T, stage, again: () => wake() }); }
    const stars = home.load(); if (dive) await new Promise(ok => setTimeout(ok, 750)); el.classList.add('dark'); await Promise.all([stars, new Promise(ok => setTimeout(ok, calm ? 0 : 260))]); if (el.hidden) return; glide = null; home.on = true; el.classList.add('inside'); if (at) Object.assign(home.state, at); else home.arrive(); told = ''; tell(true); crumbs(); size_(); wake();
  } catch (e) { console.warn(e); } finally { entering = false; el.classList.remove('dark'); }
}
/// Out of it again: the map stands at its deepest, over our place.
function leave() { if (!home || !home.on) return; home.on = false; chosen = null; el.classList.remove('inside'); $('.names').innerHTML = ''; $('.body').hidden = true; card(); crumbs(); size_(); const v = camera(); Object.assign(st, { zoom: DEEP / 2, pan: [0, v.high / 2, 0] }); told = ''; tell(true); wake(); }
function namesNow() {      // names beside the stars themselves
  const box_ = $('.names'), l = home.names(); if (chosen && chosen.at && !l.some(n => n.item === chosen)) { const p = home.at(chosen); if (p) l.unshift({ item: chosen, x: p[0], y: p[1] }); } while (box_.children.length < l.length) { const b = document.createElement('button'); b.type = 'button'; b.onclick = () => b.item && choose_(b.item); box_.append(b); } while (box_.children.length > l.length) box_.lastChild.remove();
  // A chosen nebula or cluster shows its picture, larger than it is, so that it can be made out.
  const body = $('.body'), cloud = chosen && chosen.form >= 1 && chosen.form < 2 && chosen.thumb, p = chosen && (chosen.star || cloud) && home.at(chosen); body.hidden = !p || home.state.dist > (cloud ? 1500 : 400); body.classList.toggle('cloud', !!cloud); if (!body.hidden) { if (body.dataset.of !== chosen.title) { body.dataset.of = chosen.title; body.style.backgroundImage = `url(${chosen.thumb})`; } const w = cloud ? clamp((stage.W < 760 ? 170 : 230) * 160 / p[2], 16, 460) : clamp(1500 / Math.sqrt(p[2]) / 5, 22, 240); body.style.transform = `translate(${(p[0] - w / 2).toFixed(1)}px,${(p[1] - w / 2).toFixed(1)}px)`; body.style.width = body.style.height = w.toFixed(1) + 'px'; }
  l.forEach((n, i) => { const b = box_.children[i]; if (b.item !== n.item) { b.item = n.item; b.textContent = n.item.title; b.className = n.item.id === 'sun' ? 'own' : n.item.form === 2 ? 'dark' : n.item.form >= 1 && n.item.form < 2 ? 'mist' : ''; } b.classList.toggle('now', !!chosen && n.item === chosen); const of = n.item === chosen && !body.hidden ? parseFloat(body.style.width) : 0; b.style.transform = `translate(${(n.x + (!of ? 9 : cloud ? -b.offsetWidth / 2 : of * .32 + 6)).toFixed(1)}px,${(n.y + (of && cloud ? of * .46 : -11)).toFixed(1)}px)`; });
}

/// Flies so that we and this place are both in the picture; without a place, to all the near ones.
function fly(key) {
  flyTo(key ? trueAt(key) : null);
}
/// close: the place itself in the middle, else half way between it and us.
function flyTo(spot_, close_) {
  st.spin = 0; st.play = false; st.to = null; if (st.cut < NOW - 1e-3) st.cut = NOW; const keep = st.bend; st.bend = st.wantBend; st.flat = st.wantFlat; const k = camera(), us = place(0, 0, NOW, k), at = spot_ ? place(...spot_, k) : us; st.bend = keep;
  const wide = spot_ ? Math.hypot(...at.map((v, i) => v - us[i])) : .9 * k.broad * WIDE / EDGE, mid = close_ ? at : us.map((c, i) => (c + at[i]) / 2), zoom = clamp((close_ ? .72 : spot_ ? .95 : .8) / wide / k.fit, close_ ? Math.min(DEEP, st.zoom * 1.6) : 1, DEEP); bring('near', 'galaxies.bin', nearby);
  ease({ pitch: whole() ? clamp(st.pitch, .75, 1.2) : clamp(st.pitch, .25, .7), zoom, pan: [mid[0], mid[1] - k.high / 2, mid[2]] });
}
const ERAS = [[RELIC, () => T('Раскалённый туман: свет не может через него пролететь')], [.1, () => T('Тёмные века: газ прозрачен, но звёзд ещё нет')], [.35, () => T('В самых плотных местах загораются первые звёзды')], [2, () => T('Собираются первые галактики, и в них уже растут чёрные дыры')], [4.5, () => T('Звёзды рождаются быстрее, чем когда-либо')], [speeds, () => T('Галактики растут и сливаются')], [SUN, () => T('Расширение снова набирает скорость')], [NOW - .001, () => T('Уже есть Солнце и Земля')], [99, () => T('Почти в каждой крупной галактике есть большая чёрная дыра')]];
const mil = x => ({ n: near(x, x < 10 && x % 1 ? 1 : 0), w: near(x * 100) }), span = b => b >= .9995 ? T('{n} млрд св. лет', bil(b, b < 10 ? 1 : 0)) : T('{n} млн св. лет', mil(+(b * 1e3).toPrecision(2))), old = t => t >= .9995 ? T('{n} млрд лет', bil(t)) : t >= .000995 ? T('{n} млн лет', mil(+(t * 1e3).toPrecision(2))) : T('{n} тысяч лет', { n: near(+(t * 1e6).toPrecision(2)), w: near(+(t * 1e5).toPrecision(2), 1) });
let marks = [];
function lay() {      // the marks stand in two columns; where two would cover each other they give way up and down
  const cols = { '-1': [], 1: [] }, slim = stage.W < 760, above = st.pitch > .95; let lines = '';
  named_(); for (const m of marks) { const on = m.when() && (!above || m.top); let p = null; if (on) { p = screen(place(...m.place())); if (p.w < .1 || p.x < -10 || p.x > stage.W + 10 || p.y < stage.top - 30 || p.y > stage.low + 24) p = null; } m.el.classList.toggle('on', !!p); if (p) { m.p = p; cols[m.side].push(m); } }
  for (const side of [-1, 1]) { const l = cols[side].sort((a, b) => a.p.y - b.p.y), gap = slim ? 5 : 12, upper = side < 0 ? stage.left : slim ? stage.top : stage.top + 54, room = stage.low - upper; let sum = l.reduce((a, m) => a + (m.tall = m.full) + gap, 0); const cut = new Set(); while (sum > room && cut.size < l.length) { const m = l.reduce((a, b) => cut.has(b) || !cut.has(a) && a.full >= b.full ? a : b); if (cut.has(m)) break; cut.add(m); sum -= m.full - m.head; m.tall = m.head; } for (const m of l) m.el.classList.toggle('short', cut.has(m)); let y = upper; for (const m of l) { m.y = Math.max(y, m.p.y - m.tall / 2); y = m.y + m.tall + gap; } y = stage.low; for (let i = l.length - 1; i >= 0; i--) { const m = l[i]; m.y = Math.max(upper, Math.min(m.y, y - m.tall)); y = m.y - gap; }
    const reach = slim ? stage.W / 2 - 10 : Math.min(stage.W / 2 - 24, Math.max(330, stage.unit * WIDE * 1.35 + 250));
    for (const m of l) { const x = side < 0 ? stage.x - reach : stage.x + reach - m.wide; m.el.style.transform = `translate(${x.toFixed(1)}px,${m.y.toFixed(1)}px)`; const from = side < 0 ? x + m.text + 8 : x + m.wide - m.text - 8, h = m.y + Math.min(m.head, 20) / 2, bend = from - side * (slim ? 6 : 26);
      const c = m.look === 'real' ? '#8dffd0' : m.look === 'own' ? '#ffd98a' : m.look === 'dark' ? '#ffb489' : '#dfe8fb'; if (side * (from - m.p.x) > 0) lines += `<path d="M${from.toFixed(1)} ${h.toFixed(1)}H${(side * (bend - m.p.x) > 0 ? bend : from).toFixed(1)}L${m.p.x.toFixed(1)} ${m.p.y.toFixed(1)}" stroke="${c}"/>`; lines += `<circle cx="${m.p.x.toFixed(1)}" cy="${m.p.y.toFixed(1)}" r="${slim ? 3 : 4}" fill="${c}"/>`; } }
  if (chosen && chosen.c) { const p = screen(place(chosen.c[0], chosen.c[1], mix(st.cut, Math.min(st.cut, seen(chosen.far, st.cut)), st.bend * st.bend * (3 - 2 * st.bend)))); if (p.w > .1) lines += `<circle class="aim" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="13"/>`; }
  $('.leads').innerHTML = lines;
}
function gauge() { for (const m of marks) { const b = m.el.firstChild; m.el.classList.remove('short'); m.wide = m.el.offsetWidth; m.full = m.tall = m.el.offsetHeight; m.head = b.offsetHeight || 18; m.text = Math.min(m.wide, b.offsetWidth); } }

const SEG = (name, label, list) => `<div class="seg" role="group" aria-label="${T(label)}" data-seg="${name}">${list.map((t, i) => `<button type="button" data-v="${i}">${T(t)}</button>`).join('')}</div>`, svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
function words() {
  el.querySelector('.say').innerHTML = `<nav class="crumbs" aria-label="${T('Где мы')}" hidden></nav><h2></h2><p></p><div class="key"><span><i class="true"></i>${T('настоящие галактики')}</span><span><i></i>${T('нарисованные')}</span></div><div class="ways"><button type="button" class="near">${T('К ближним галактикам')}</button><button type="button" class="near own">${T('В нашу Галактику')}</button>${root.GENESIS_MULTIVERSE ? `<button type="button" class="near other">${T('Другие вселенные')}</button>` : ''}</div>`; if ($('.near.other')) $('.near.other').onclick = () => root.GENESIS_MULTIVERSE(); $('.near').onclick = () => { drop(); fly(); }; $('.near.own').onclick = () => enter(); $('.shut').innerHTML = `<span>${T('Закрыть')}</span>${svg('<path d="M6 6l12 12M18 6L6 18"/>')}`; $('.shut').setAttribute('aria-label', T('Закрыть'));
  $('.tools').innerHTML = [['in', 'Приблизить', '<path d="M12 5v14M5 12h14"/>'], ['out', 'Отдалить', '<path d="M5 12h14"/>'], ['top', 'Смотреть на срез сверху', '<ellipse cx="12" cy="15" rx="8" ry="4"/><path d="M12 2v7M9 6.5l3 3 3-3"/>'], ['whole', 'Показать целиком', '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>']].map(([k, t, d]) => `<button type="button" class="glass-round" data-do="${k}" aria-label="${T(t)}" title="${T(t)}">${svg(d)}</button>`).join('');
  $('.choose').innerHTML = SEG('bend', 'Что показать', ['Вся Вселенная', 'Что мы видим']) + SEG('flat', 'Расстояния', ['Как были тогда', 'Как стали сегодня']); $('.run').setAttribute('aria-label', T('Пустить время')); $('input').setAttribute('aria-label', T('Момент среза')); $('.roll').innerHTML = svg('<path d="M8 5.5v13l11-6.5z"/>') + `<span>${T('Смотреть ролик')}</span>`;
  $('.marks').innerHTML = ''; marks = [...MARKS, ...NAMES.map(([key, title]) => [1, 'real', null, () => trueAt(key), title, () => T('свет шёл {x}', { x: old(NOW - seen(REAL[key][1], NOW)) }), key])].map(([side, look, when, place, title, line, to]) => { const b = document.createElement(to ? 'button' : 'div'), key = look === 'real' ? to : ''; if (to) { b.type = 'button'; b.onclick = () => { if (key) return choose_(realOf(key)); if (to === NOW && st.cut > NOW - 1e-3) return enter(); st.play = false; st.to = to; wake(); }; } b.className = 'mark ' + look + (side < 0 ? ' left' : ' right'); b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = title(); b.lastChild.textContent = line(); $('.marks').append(b); const m = { side, look, when, place, line, el: b, key, top: to === NOW || !!key }; if (key) m.when = () => m.show; return m; });
  told = ''; tell(true); crumbs(); card(); size_(); gauge();
}
let told = '';
function tell(force) {
  if (home && home.on) { const n = near(home.stars); if (!force && told === 'home' + n) return; told = 'home' + n; $('h2').textContent = T('Наша Галактика'); $('.say p').textContent = T('Точки это {n} настоящих звёзд из каталогов, в Галактике их сотни миллиардов. Рукава нарисованы по измерениям.', { n }); return; } $('h2').textContent = T('Карта Вселенной');
  const t = st.cut, key = [t.toFixed(5), st.wantBend, st.wantFlat, st.play].join(); if (!force && key === told) return; told = key; const s = C.space(t * 1e9), a = size(t), today = t > NOW - 1e-3, bent = st.wantBend > .5;
  $('.say p').textContent = bent ? T('Свет идёт к нам миллиарды лет: чем дальше галактика, тем раньше мы её видим. Поэтому плоский срез загибается вниз, к началу.') : T('Снизу вверх идёт время, от Большого взрыва до нас. Каждый срез показывает всё, что видно сегодня, но в один общий момент.');
  $('.when b').textContent = today ? T('Сегодня') : old(t); $('.when small').textContent = today ? T('{n} млрд лет от начала', bil(NOW)) : T('от начала · {x} назад', { x: old(NOW - t) }); $('.era').textContent = (ERAS.find(e => t < e[0]) || ERAS.at(-1))[1]();
  const k = 1 / a, cold = s.kelvin; $('dl').innerHTML = [['Поперечник среза', bent ? null : span(2 * EDGE * a)], ['Ширина купола', bent ? span(2 * (st.wantFlat ? horizon(t) : widest(t)[1])) : null], ['Плотность', today ? T('как сейчас') : T('в {n} раз больше', { n: dense(k ** 3) })], ['Температура света', cold < 1e4 ? T('{n} К', { n: near(+cold.toPrecision(3), cold < 10 ? 1 : 0) }) : T('{n} К', { n: near(+cold.toPrecision(2)) })]].filter(r => r[1]).map(([n, v]) => `<div><dt>${T(n)}</dt><dd>${v}</dd></div>`).join('');
  const i = $('input'); if (document.activeElement !== i || st.play || st.to != null) i.value = turn(t) * 1000; i.setAttribute('aria-valuetext', $('.when b').textContent); i.style.setProperty('--p', turn(t) * 100 + '%'); $('.run').innerHTML = svg(st.play ? '<path d="M9 6v12M15 6v12"/>' : '<path d="M8 5.5v13l11-6.5z"/>'); $('.run').setAttribute('aria-pressed', st.play);
  for (const [n, v] of [['bend', st.wantBend], ['flat', st.wantFlat]]) for (const b of el.querySelectorAll(`[data-seg=${n}] button`)) b.setAttribute('aria-pressed', +b.dataset.v === v); marks.forEach(m => { const l = m.line(); if (m.el.lastChild.textContent !== l) m.el.lastChild.textContent = l; });
}
const dense = x => x < 1e6 ? near(+x.toPrecision(2), x < 10 ? 1 : 0) : `${near(x / 10 ** Math.floor(Math.log10(x)), 0)}·10${String(Math.floor(Math.log10(x))).replace(/./g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`;
function ruler() {
  if (home && home.on) { const u = home.ruler(), want = Math.min(150, stage.W * .28) / u, p = 10 ** Math.floor(Math.log10(want)), n = want / p >= 5 ? 5 * p : want / p >= 2 ? 2 * p : p, e = $('.ruler'); e.style.width = (n * u).toFixed(1) + 'px'; const s = T('{n} св. лет', { n: near(n, n < 1 ? 1 : 0) }); if (e.firstChild.textContent !== s) e.firstChild.textContent = s; return; }
  // a round length across at the height of the cut, so nobody has to guess what a wide or a narrow map means
  const u = stage.unit * view.scale * (st.flat > .5 ? 1 : 1) * view.broad * WIDE / EDGE, want = Math.min(150, stage.W * .28) / u, p = 10 ** Math.floor(Math.log10(want)), n = want / p >= 5 ? 5 * p : want / p >= 2 ? 2 * p : p, e = $('.ruler'); e.style.width = (n * u).toFixed(1) + 'px'; const s = span(n); if (e.firstChild.textContent !== s) e.firstChild.textContent = s;
}
function size_() {
  const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, r.width < 760 ? 2 : 1.75), W = Math.round(r.width * d), H = Math.round(r.height * d); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const foot = chosen ? $('.card') : $('.deck'), base = () => { const b = foot.getBoundingClientRect(); return b.height ? b.top : r.bottom - 18; }; el.style.setProperty('--deck', Math.round(r.bottom - base()) + 'px'); const slim = r.width < 760, low = r.height < 520, deck = { top: base() }, say = $('.say').getBoundingClientRect(), side = low || !slim; Object.assign(stage, { W: r.width, H: r.height, top: side ? 18 : say.bottom - r.top + 8, left: say.bottom - r.top + 10, say: say.right - r.left + 20, low: (low && !slim ? r.height : slim ? $('.tools').getBoundingClientRect().top - r.top + 10 : deck.top - r.top) - 14, x: r.width / 2 });
  if (low && !slim) stage.x = r.width * .30; const h = Math.max(120, stage.low - stage.top); stage.y = stage.top + h / 2; WIDE = clamp(.56 * (r.width / h) / .72, .56, .82); stage.unit = h * .90 / TALL; stage.wideUnit = (low && !slim ? r.width * .27 : r.width * (slim ? .40 : .36)) / 1; wake();
}

// ---- the hand ---------------------------------------------------------------------------------------------------------------------------------------------------------
const held = new Map(); let moved = 0;
/// k times nearer to what is under the pointer; it flies in, so what is before that place goes by.
/// Near our own place it holds on to it: the near galaxies are thousands of times closer than the rim, and without that one flies past them.
function nearer(k, x = stage.x, y = stage.y) {
  tip(null); if (home && home.on) { if (!home.zoom(k, x, y)) leave(); return; }
  if (k > 1 && st.zoom > DEEP * .99 && !entering) { const p = screen(place(0, 0, st.cut)); if (st.cut > NOW - 1e-3 && Math.hypot(p.x - x, p.y - y) < Math.max(90, stage.unit * .3)) enter(); return; }
  const z = clamp(st.zoom * k, .6, DEEP), grow = z / st.zoom, r = 1 - 1 / grow; let m = shift((x - stage.x) * r, (y - stage.y) * r);
  const v = view, us = place(0, 0, st.cut), p = screen(us), miss = Math.hypot(p.x - x, p.y - y), small = v.scale * v.broad * WIDE / EDGE * stage.unit < 90; if (grow > 1 && p.w > .1 && miss < Math.max(90, stage.unit * .3)) {
    const slip = miss < 26 || small ? grow ** -.35 : grow;      // while all the near ones are a spot, a pointer beside us means us
    const to = [-v.sy * v.cp, v.sp, v.cy * v.cp], off = us.map((c, i) => c - v.mid[i]), deep = off.reduce((a, c, i) => a + c * to[i], 0) / grow ** 1.6, w = (1 - .2 * deep * v.scale * grow) / grow, side = shift((x + (p.x - x) * slip - stage.x) * w, (y + (p.y - y) * slip - stage.y) * w); m = off.map((c, i) => c - side[i] - to[i] * deep); }
  st.zoom = z; pan(m);
}
function pan(m) { const v = view, r = v.r * 1.2, by = z => clamp(z, -1, 1); st.pan = st.pan.map((p, i) => i === 1 ? clamp(p + m[1], -v.high * .56, v.high * .56) : clamp(p + m[i], -r, r)); if (st.zoom <= 1) st.pan = st.pan.map(p => p * .8 * by(st.zoom)); wake(); }
let glide = null; const ease = to => { glide = { from: { pitch: st.pitch, zoom: st.zoom, pan: [...st.pan] }, to, s: calm ? 1 : 0 }; wake(); };
function hands() {
  const pad = $('.pad'), at = () => [...held.values()], far = l => Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y);
  let from = null, tapped = ''; const inside = () => home && home.on, press = (e, kind) => { const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; choose_(pick(x, y, kind !== 'mouse')); };
  let asked = 0; const hover = e => { if (e.pointerType !== 'mouse' || held.size || glide) return tip(null); const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; cancelAnimationFrame(asked); asked = requestAnimationFrame(() => { if (!el.hidden) tip(pick(x, y), x, y); }); };
  pad.onpointerleave = () => tip(null);
  pad.onpointerdown = e => { from = held.size ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; tip(null); pad.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); glide = null; st.spin = 0; el.classList.add('held'); };
  pad.onpointermove = e => { const p = held.get(e.pointerId); if (!p) return hover(e); if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 7) from = null; const l = at(), r = el.getBoundingClientRect(), dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (l.length > 1) { const was = far(l), mx = (l[0].x + l[1].x) / 2; p.x = e.clientX; p.y = e.clientY; const n = at(), now = far(n); if (inside()) home.pan(dx / 2, dy / 2); else pan(shift(-dx / 2, -dy / 2)); if (was > 10) nearer(now / was, (n[0].x + n[1].x) / 2 - r.left, (n[0].y + n[1].y) / 2 - r.top); }
    else { p.x = e.clientX; p.y = e.clientY; if (e.shiftKey || e.buttons & 2) { if (inside()) home.pan(dx, dy); else pan(shift(-dx, -dy)); } else if (inside()) home.turn(dx, dy); else { st.yaw += -dx * .006; st.pitch = clamp(st.pitch + dy * .005, 0, 1.54); wake(); } } };
  pad.onpointerup = e => { const quick = from && performance.now() - from.t < 500; from = null; held.delete(e.pointerId); if (!held.size) el.classList.remove('held'); tapped = quick && e.button === 0 ? e.pointerType : ''; }; pad.onclick = e => { if (tapped) press(e, tapped); tapped = ''; };      // on the click, not before it: else the click would fall on what has just come under the finger
  pad.onpointercancel = pad.onlostpointercapture = e => { held.delete(e.pointerId); if (!held.size) el.classList.remove('held'); }; pad.oncontextmenu = e => e.preventDefault();
  pad.addEventListener('wheel', e => { e.preventDefault(); glide = null; const r = el.getBoundingClientRect(); nearer(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? .01 : .0022)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  $('.tools').onclick = e => { const b = e.target.closest('[data-do]'); if (!b) return; const d = b.dataset.do; st.spin = 0; if (inside() && d === 'top') { home.turn(0, (home.state.pitch > 1.2 ? .5 - home.state.pitch : 1.5 - home.state.pitch) / .005); return; } if (inside() && d === 'whole') { drop(); return home.whole(); } if (d === 'in' || d === 'out') nearer(d === 'in' ? 1.6 : 1 / 1.6); else if (d === 'top') ease({ pitch: st.pitch > 1 ? .3 : 1.5, zoom: st.zoom, pan: st.pan }); else ease({ pitch: .3, zoom: 1, pan: [0, 0, 0] }); };
  $('.choose').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st[{ bend: 'wantBend', flat: 'wantFlat' }[b.parentNode.dataset.seg]] = +b.dataset.v; if (st.zoom !== 1) ease({ pitch: st.pitch, zoom: 1, pan: [0, 0, 0] }); wake(); };
  $('input').oninput = e => { st.play = false; st.to = null; st.cut = Math.max(NOW * (e.target.value / 1000) ** 3, 3e-5); wake(); };
  $('.run').onclick = () => { st.to = null; st.play = !st.play; if (st.play && st.cut > NOW - 1e-3) st.cut = 3e-5; wake(); }; $('.shut').onclick = () => close(); $('.roll').onclick = () => { close(); if (root.GENESIS_UNIVERSE) root.GENESIS_UNIVERSE(); };      // the film of the Big Bang (universe.js), from its first words
  addEventListener('keydown', e => { if (e.key === 'Escape' && !el.hidden) { e.stopImmediatePropagation(); if (chosen) drop(); else if (home && home.on) leave(); else close(); } }, true);
  el.addEventListener('keydown', e => { if (e.target.matches('input')) return; const k = { '+': 1.4, '=': 1.4, '-': 1 / 1.4 }[e.key], a = { ArrowLeft: [-.08, 0], ArrowRight: [.08, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (k) nearer(k); else if (a && inside()) home.turn(a[0] * -170, a[1] * 200); else if (a) { st.yaw += a[0]; st.pitch = clamp(st.pitch + a[1], 0, 1.54); st.spin = 0; wake(); } else return; e.preventDefault(); });
  const fit = new ResizeObserver(() => { if (!el.hidden) { size_(); gauge(); wake(); } }); fit.observe($('.deck')); fit.observe($('.card'));      // the card grows when its words arrive addEventListener('resize', () => { if (!el.hidden) { size_(); gauge(); } }); document.addEventListener('visibilitychange', () => wake());
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; if (home) home.lost(); }); canvas.addEventListener('webglcontextrestored', () => { dead = false; build(); wake(); });
}
const wake = () => { if (!raf && el && !el.hidden && !document.hidden) { then = performance.now(); raf = requestAnimationFrame(tick); } };
function tick(now) {
  raf = 0; if (el.hidden || dead) return; const dt = Math.min(.05, (now - then) / 1000); then = now; let more = false; if (home && home.on) { more = home.draw(dt); namesNow(); tell(); ruler(); if (more) wake(); return; } const go = (k, want, pace) => { const d = want - st[k]; if (Math.abs(d) < 1e-4 || calm) { more = more || d !== 0 && !calm; st[k] = want; return; } st[k] += clamp(d, -dt * pace, dt * pace); more = true; };
  go('bend', st.wantBend, .42); go('flat', st.wantFlat, .7);
  if (st.play) { const u = turn(st.cut) + dt / 16; st.cut = Math.min(NOW, NOW * u ** 3); if (u >= 1) { st.cut = NOW; st.play = false; told = ''; } more = true; } else if (st.to != null) { const a = turn(st.cut), b = turn(st.to), d = clamp((b - a) * dt * 5, -.02, .02); if (Math.abs(b - a) < 6e-4 || calm) { st.cut = st.to; st.to = null; } else st.cut = NOW * (a + d) ** 3; more = true; }
  if (glide) { const g = glide; g.s = Math.min(1, g.s + dt / .9); const e = g.s * g.s * (3 - 2 * g.s); st.pitch = mix(g.from.pitch, g.to.pitch, e); st.zoom = Math.exp(mix(Math.log(g.from.zoom), Math.log(g.to.zoom), e)); st.pan = g.from.pan.map((p, i) => mix(p, g.to.pan[i], e)); if (g.s >= 1) glide = null; more = true; }
  if (st.spin) { st.yaw += st.spin * dt; more = true; } const b = st.bend, soft = b * b * (3 - 2 * b); st.bend = soft; draw(); lay(); st.bend = b; tell(); ruler(); if (more) wake();
}

function make() {
  el = document.createElement('section'); el.className = 'cone'; el.hidden = true; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<canvas></canvas><div class="pad"></div><svg class="leads" aria-hidden="true"></svg><div class="marks"></div><i class="body" hidden></i><div class="names"></div><header class="say"></header><button type="button" class="shut glass"></button><div class="tools"></div><div class="ruler" aria-hidden="true"><span></span></div><div class="card glass" hidden></div><div class="tip" hidden></div>
<div class="deck glass"><div class="choose"></div><button type="button" class="roll"></button><div class="tell"><div class="when"><b></b><small></small></div><p class="era" aria-live="polite"></p><dl></dl></div><div class="time"><button type="button" class="run glass-round"></button><input type="range" min="10" max="1000" step="1" value="1000"></div></div>`;
  box.append(el); canvas = $('canvas'); build(); hands();
}
const scene = () => { const f = root.GENESIS_EXPLORE && root.GENESIS_EXPLORE.flight; return f && f.view && f.view.sleep ? f.view : null; };
async function open(t) { if (!el) make(); if (!el.hidden) return true; back = document.activeElement; el.hidden = false; box.classList.add('coned'); const v = scene(); if (v) v.sleep(true); Object.assign(st, { cut: t ? t / 1e9 : NOW, play: false, to: null, zoom: 1, pan: [0, 0, 0] }); if (home) home.on = false; chosen = null; el.classList.remove('inside', 'chosen', 'dark'); const back_ = kept; kept = null; if (back_ && !t) { Object.assign(st, back_.st); chosen = back_.home ? null : back_.chosen; } $('.names').innerHTML = ''; $('.body').hidden = true; words(); if (back_ && back_.home && !t) enter(back_.home).then(() => { chosen = back_.chosen; card(); crumbs(); size_(); wake(); }); bring('far', 'far.json', afar); dispatchEvent(new Event('genesis:cone')); el.focus({ preventScroll: true }); if (document.fonts) document.fonts.ready.then(() => { if (!el.hidden) { size_(); gauge(); } }); wake(); return true; }
// `stay`: another screen takes its place and leads back, so the map keeps where it stood.
function close(stay) { if (!el || el.hidden) return; if (stay === true) kept = { st: { ...st, play: false, pan: [...st.pan] }, home: home && home.on ? { ...home.state } : null, chosen }; el.hidden = true; cancelAnimationFrame(raf); raf = 0; held.clear(); box.classList.remove('coned'); const v = scene(); if (v) v.sleep(false); if (back && back.isConnected) back.focus({ preventScroll: true }); dispatchEvent(new Event('genesis:cone')); }
T.onchange(() => { if (el && !el.hidden) { words(); wake(); } }, 1);
root.GenesisCone = { open, close, fly, enter, leave, pick, choose: choose_, get home() { return home; }, get chosen() { return chosen; }, math, state: st, at(years) { st.play = false; st.to = null; st.cut = clamp(years / 1e9, 3e-5, NOW); wake(); }, wake, real, get on() { return !!el && !el.hidden; } };
})(typeof window !== 'undefined' ? window : globalThis);
