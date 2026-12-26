// Our Galaxy inside the map of the Universe (cone.js, docs/cone.md): real stars at their own places, to point at, to name and to fly to.
//
//   const home=GenesisConeHome({gl,T,stage,again});      again() asks for another frame
//   await home.load()                                    the stars; asked for once
//   home.draw(dt)            draws; true: it still moves
//   home.pick(x,y,touch)     what stands under the pointer: {id,title,...} of ITEMS below, or null
//   home.fly(item)           to a star;  home.whole() the Galaxy;  home.arrive() the same, from afar
//   home.names()             the names that have a place now: [{item,x,y}]
//
// Lengths are light years from the Sun. x: right on the picture of galaxy.js, z: away from the centre of the Galaxy, y: to its north.
// Stars: world/sky/stars.bin (tools/world/sky.py) without names, catalog/planets.json, suns, neutrons, holes, clusters and nebulae .json with names. The disc is the drawn galaxy.webp.
(root => {
'use strict';
const LY = 3.261564, SUN = 26582, HALF = 58708, R = Math.PI / 180, FAR = 9e5, NEAR = 1.5, WHOLE = 125000, LENS = 1 / Math.tan(20 * R);      // SUN, HALF: 8.15 and 18 kpc of galaxy.js
const unit = (ra, dec) => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const POLE = unit(192.8595 * R, 27.1284 * R), CENTRE = unit(266.405 * R, -28.9362 * R), SIDE = cross(POLE, CENTRE), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const turned = v => [-dot(v, SIDE), dot(v, POLE), -dot(v, CENTRE)], spot = (ra, dec, ly) => turned(unit(ra * R, dec * R)).map(x => x * ly);
/// Stars of stars.bin as [x, y, z, absolute magnitude, temperature]; those whose distance nobody has measured stand at 1000 pc there and are left out.
function sky(bin) { const b = new DataView(bin), out = []; for (let k = 0; k + 10 <= bin.byteLength; k += 10) { const n = b.getUint16(k + 6, true), pc = .5 * 2 ** (n / 2048); if (Math.abs(pc - 1000) < .6) continue; const v = [b.getInt16(k, true) / 32767, b.getInt16(k + 2, true) / 32767, b.getInt16(k + 4, true) / 32767]; out.push([...turned(v).map(x => x * pc * LY), b.getUint8(k + 8) / 8 - 12, 2000 * 20 ** (b.getUint8(k + 9) / 255)]); } return out; }
const slug = n => n.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/// The stars of the archive that have planets, one a host, with the address the site gives them (stars.js).
function hosts(doc) {
  const C = doc.columns, by = new Map(), planets = new Set(C.name.map(slug)); C.host.forEach((h, i) => { let s = by.get(h); if (!s) by.set(h, s = { host: h, id: planets.has(slug(h)) ? slug(h) + '-star' : slug(h), planets: 0 }); s.planets++; for (const [k, c] of [['pc', 'pc'], ['ra', 'ra'], ['dec', 'dec'], ['kelvin', 'teff'], ['lum', 'lum'], ['r', 'rstar'], ['spectrum', 'spectrum']]) if (s[k] == null && C[c][i] != null) s[k] = C[c][i]; });
  return [...by.values()].filter(s => s.pc);
}
const math = { spot, sky, hosts, slug, SUN, HALF }; if (typeof module !== 'undefined') { module.exports = math; return; }

const VIEW = `uniform vec3 target;uniform vec4 aim;uniform vec2 lens,at;uniform float dist;
vec4 seen(vec3 p){p-=target;float x=p.x*aim.x+p.z*aim.y,z=p.z*aim.x-p.x*aim.y;vec3 q=vec3(x,p.y*aim.z-z*aim.w,p.y*aim.w+z*aim.z);float w=dist-q.z;return vec4(q.xy*lens+at*w,w*.999-dist*.001,w);}`;
const DISC = [`#version 300 es
precision highp float;out vec2 uv;uniform float up;${VIEW}
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);uv=vec2(k.x,k.y);gl_Position=seen(vec3((k.x*2.-1.)*${HALF}.,up,-${SUN}.+(k.y*2.-1.)*${HALF}.));}`, `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D face;uniform float dim;void main(){vec2 d=abs(uv-.5)*2.;vec3 c=texture(face,uv).rgb;o=vec4(c*c*1.15*dim*smoothstep(1.,.9,max(d.x,d.y)),0.);}`];
const STAR = [`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec4 a;out vec4 col;out float form;uniform float dot_,dim,gain;${VIEW}
vec3 heat(float k){float t=clamp((k-2400.)/9000.,0.,1.);return mix(mix(vec3(1.,.55,.28),vec3(1.,.93,.82),smoothstep(0.,.36,t)),vec3(.62,.76,1.),smoothstep(.36,1.,t));}
void main(){float thin=mix(dim,min(1.,dim*5.),smoothstep(100.,1200.,length(p)));      // the catalogues thin out away from the Sun: the crowd round it is dimmed the most
gl_Position=seen(p);float d=max(gl_Position.w,1e-3),light=a.x+5.*log2(d/32.616)*.30103-gain;float f=clamp(pow(10.,-.13*light),.25,3.4);form=a.z;
gl_PointSize=dot_*(a.z>.5?9.+min(9.,a.w/d*900.):1.5+2.6*f);float on=a.z>.5?.95:clamp(.25+.55*f,.2,1.1);if(a.z>.1)on=max(on,.6);on*=smoothstep(dist*.02,dist*.12,d);
col=vec4((a.z>3.5?vec3(1.,.85,.45):a.z>2.5?vec3(.55,.85,1.):a.z>1.5?vec3(1.,.55,.28):a.z>1.2?vec3(1.,.55,.72):a.z>.5?vec3(1.,.90,.70):heat(a.y))*on*(a.z>.5?mix(thin,1.,.6):thin),1.);}`, `#version 300 es
precision highp float;in vec4 col;in float form;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float v;
if(form>1.5&&form<2.5)v=exp(-pow((r-.6)/.14,2.));                      // a black hole: a ring
else if(form>.5&&form<1.5)v=exp(-r*r*5.)*.55+exp(-pow((r-.75)/.08,2.))*.5;      // a cluster or a nebula: a soft spot in a thin circle
else v=exp(-r*r*7.)*1.25;o=vec4(col.rgb*v*smoothstep(1.,.8,r),0.);}`];

function make({ gl, T, stage, again }) {
  const link = ([v, f]) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('cone-home: ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const at = {}; return { p, u: n => n in at ? at[n] : at[n] = gl.getUniformLocation(p, n) }; };
  const st = { x: 0, y: 0, z: -SUN, dist: FAR, yaw: .35, pitch: .85, spin: 0 }, V = root.GENESIS_V || '', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let prog, face, vao, count = 0, named = [], bare = [], asked = null, trip = null, tongue = '';
  const get = (f, how = 'json') => fetch(f + V).then(r => { if (!r.ok) throw new Error(f + ': ' + r.status); return r[how](); }), soft = (f, how) => get(f, how).catch(e => { console.warn(e); return null; });
  function build() {
    prog = { disc: link(DISC), star: link(STAR) }; face = null; const i = new Image(); i.onload = () => { if (gl.isContextLost()) return; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); face = t; again(); }; i.src = 'galaxy.webp' + V; if (named.length) fill();
  }
  function fill() {
    const d = []; for (const s of bare) d.push(s[0], s[1], s[2], s[3], s[4], 0, 0); for (const s of named) d.push(...s.at, s.mag, s.kelvin, s.form || .3, s.half || 0); count = d.length / 7; vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    for (const [i, n, o] of [[0, 3, 0], [1, 4, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); } gl.bindVertexArray(null);
  }
  const kind = (k, r, s) => { try { return root.GenesisStar.klass(k, r, s); } catch (e) { return null; } }, faces = new Map();
  /// A star as it is drawn all over the site, for its card and for the place where the camera stops.
  function face_(k, r = 1) { const id = Math.round(k / 100) + '/' + Math.round(4 * Math.log10(r)); if (!root.GenesisStar) return ''; if (!faces.has(id)) { const n = 176, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), R = n / 2 * clamp(.5 + .16 * Math.log10(r), .2, .7); root.GenesisStar.paint(g, n / 2, n / 2, R, k, 1, n / 2); faces.set(id, c.toDataURL('image/png')); } return faces.get(id); }
  // ITEMS: {id, title, type, line, thumb, at, ly, rank: the less, the sooner it is named, form of the mark, planets}. Words come from the modules of the main screen, which know them in every language.
  let raw = null;
  function words() {
    const fmt = (x, d = 0) => T.num(x, d), near2 = x => fmt(x, Math.max(0, 1 - Math.floor(Math.log10(Math.abs(x) || 1)))), kit = { T, fmt, near2 }, l = [], klass = (k, r, s) => { const c = kind(k, r, s); return c ? T(c.name) : T('звезда'); }, told = (k, r, s) => { const c = kind(k, r, s); return c ? T(c.line) : ''; };
    const add = (w, form, rank, more) => { if (!w || !w.star || !(w.ly < 3e5)) return; const L = w.starL || (w.starR ? w.starR ** 2 * (w.starK / 5772) ** 4 : 1); l.push({ id: w.id, title: w.title, type: w.type || w.sub || '', line: w.line || '', get thumb() { return w.thumb; }, at: spot(...w.star), ly: w.ly, kelvin: w.starK || 5000, mag: clamp(4.74 - 2.5 * Math.log10(Math.max(L, 1e-6)), -9, 17), form, rank, star: !form, half: 0, ...more }); };
    const tell = (maker, list, form, rank) => { try { if (!list || !root[maker]) return; const m = root[maker](kit), worlds = maker === 'GenesisHoles' ? m.worlds(list) : m.stars(list); worlds.forEach((w, i) => add(w, form(w), rank(w, i))); } catch (e) { console.warn(e); } };
    l.push({ id: 'sun', title: T('Солнце'), type: klass(5772, 1, 'G2 V'), line: T('Здесь живём мы. До середины Галактики 26 тысяч световых лет.'), at: [0, 0, 0], star: true, get thumb() { return face_(5772); }, ly: 0, kelvin: 5772, mag: 4.8, form: 4, rank: 0, planets: 8 });
    const [cat, suns, dense, pits, herds, mists] = raw;
    tell('GenesisHoles', pits, () => 2, w => w.id === 'sgr-a' ? 0 : /cyg-x-1|gaia-bh1$/.test(w.id) ? 2 : 5); tell('GenesisSuns', suns, () => 0, (w, i) => /betelgeuse|sirius|alpha-centauri-a|rigel|vega|antares/.test(w.id) ? 1 : 3); tell('GenesisNeutrons', dense, () => 3, w => /crab|vela/.test(w.id) ? 3 : 5);
    tell('GenesisClusters', herds, () => 1, w => /pleiades|omega-centauri|47-tucanae|^m13$/.test(w.id) ? 1 : w.cluster.kind === 'open' ? 3 : 5); tell('GenesisNebulae', mists, () => 1.4, w => /orion|pillars|carina|tarantula/.test(w.id) ? 1 : 3);
    const have = new Set(l.map(s => s.id)); for (const s of cat ? hosts(cat) : []) { if (have.has(s.id)) { l.find(q => q.id === s.id).planets = s.planets; continue; } const k = s.kelvin || 4500; l.push({ id: s.id, title: s.host === 'Proxima Cen' ? T('Проксима Центавра') : s.host, type: klass(k, s.r || 1, s.spectrum), line: told(k, s.r || 1, s.spectrum), get thumb() { return face_(k, s.r || 1); }, star: true, at: spot(s.ra, s.dec, s.pc * LY), ly: s.pc * LY, kelvin: k, mag: clamp(4.74 - 2.5 * Math.log10(s.lum || (s.r || 1) ** 2 * (k / 5772) ** 4), -9, 17), form: 0, rank: /^(TRAPPIST-1|Proxima Cen|51 Peg)$/.test(s.host) ? 2 : s.planets > 4 ? 4 : 6 - Math.min(1, s.planets / 5), planets: s.planets }); }
    named = l.sort((a, b) => a.rank - b.rank || a.ly - b.ly); tongue = T.code; if (gl && !gl.isContextLost()) fill();
  }
  const load = () => asked = asked || Promise.all([soft('catalog/planets.json'), soft('world/suns.json'), soft('world/neutrons.json'), soft('world/holes.json'), soft('world/clusters.json'), soft('world/nebulae.json'), soft('world/sky/stars.bin', 'arrayBuffer')]).then(a => { bare = a[6] ? sky(a[6]) : []; raw = a; words(); again(); return home; });
  const axes = () => { const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch); return { cy, sy, cp, sp, px: stage.H / 2 * LENS * .8 }; };
  function project(p, k) { const X = p[0] - st.x, Y = p[1] - st.y, Z = p[2] - st.z, x = X * k.cy + Z * k.sy, z = Z * k.cy - X * k.sy, w = st.dist - (Y * k.sp + z * k.cp); return w < st.dist * .05 ? null : [stage.x + x / w * k.px, stage.y - (Y * k.cp - z * k.sp) / w * k.px, w]; }
  function pick(x, y, touch) {
    const k = axes(), reach = touch ? 24 : 15; let best = null, least = 1e9; const near = (p, s, plus) => { const q = project(p, k); if (!q) return; const d = Math.hypot(q[0] - x, q[1] - y); if (d < reach - plus / 2 && d + plus < least) { least = d + plus; best = s; } };
    for (const s of named) near(s.at, s, s.rank * 1.4); if (st.dist < 2e4) for (let i = 0; i < bare.length; i++) near(bare[i], i, 10);
    if (typeof best === 'number') { const s = bare[best], ly = Math.hypot(s[0], s[1], s[2]); const k_ = s[4], r_ = Math.max(.01, Math.sqrt(10 ** ((4.74 - s[3]) / 2.5)) * (5772 / k_) ** 2), c = kind(k_, r_), name = c ? T(c.name) : T('звезда'); return { bare: true, title: name[0].toUpperCase() + name.slice(1), type: T('настоящая звезда, имени в нашем каталоге нет'), line: c ? T(c.line) : '', get thumb() { return face_(k_, r_); }, star: true, at: s.slice(0, 3), ly, kelvin: k_ }; }
    return best;
  }
  function names() {
    const k = axes(), out = [], most = stage.W < 760 ? 9 : 16, wide = stage.W < 760 ? 118 : 150; for (const s of named) { if (out.length >= most) break; if (s.rank > 3 && st.dist > 4000 || s.rank > 1 && st.dist > 5e4) continue; const q = project(s.at, k); if (!q || q[0] < 8 || q[0] + 20 + s.title.length * 8 > stage.W - (stage.W < 760 ? 0 : q[1] < stage.top + 54 ? 150 : 60) || q[1] < stage.top + 6 || q[1] > stage.low - 6 || q[1] < stage.left + 8 && q[0] < stage.say || q[2] > st.dist * (s.rank < 2 && s.form < .5 ? 60 : 9)) continue; if (out.some(o => Math.abs(o.y - q[1]) < 20 && Math.abs(o.x - q[0]) < wide)) continue; out.push({ item: s, x: q[0], y: q[1] }); } return out;
  }
  const go = (to, dist, yaw = st.yaw, pitch = st.pitch) => { trip = { from: { ...st }, to: { x: to[0], y: to[1], z: to[2], dist, yaw, pitch }, s: calm ? 1 : 0, way: Math.hypot(to[0] - st.x, to[1] - st.y, to[2] - st.z) }; again(); };
  /// Near enough that the neighbours are still in the picture; a cluster or a nebula is seen whole.
  const fly = s => go(s.at, s.form >= 1 && s.form < 2 ? 160 : s.ly < 100 ? 22 : 45), whole = () => go([0, 0, -SUN * .72], WHOLE * (stage.W < 760 ? 1.45 : 1), st.yaw, .85), arrive = () => { Object.assign(st, { x: 0, y: 0, z: 0, dist: FAR, pitch: .85 }); trip = null; whole(); };
  const pan = (dx, dy) => { trip = null; const k = axes(), u = st.dist / k.px, x = -dx * u, y = dy * u; st.x += x * k.cy + y * k.sp * k.sy; st.y += y * k.cp; st.z += x * k.sy - y * k.sp * k.cy; const far = Math.hypot(st.x, st.y, st.z + SUN); if (far > 2e5) for (const q of ['x', 'y', 'z']) st[q] *= 2e5 / far; again(); };
  /// Nearer to what is under the pointer; false: farther than the Galaxy is wide.
  function zoom(f, x = stage.x, y = stage.y) { trip = null; const to = clamp(st.dist / f, NEAR, FAR), r = 1 - to / st.dist; if (f < 1 && st.dist / f > 6e5) return false; if (f > 1) { const over = st.dist < 2e5 && pick(x, y, true); if (over) { const g = Math.min(1, r * 1.4); st.x = mix(st.x, over.at[0], g); st.y = mix(st.y, over.at[1], g); st.z = mix(st.z, over.at[2], g); } else pan(-(x - stage.x) * r, -(y - stage.y) * r); } st.dist = to; again(); return true; }
  function draw(dt) {
    let more = false; if (trip) { const g = trip; g.s = Math.min(1, g.s + dt / 2); const e = g.s * g.s * (3 - 2 * g.s), a = g.from, b = g.to, lift = Math.max(0, g.way * .8 - Math.max(a.dist, b.dist)); for (const q of ['x', 'y', 'z', 'yaw', 'pitch']) st[q] = mix(a[q], b[q], a.dist > b.dist * 4 ? 1 - (1 - e) ** 4 : e); st.dist = Math.exp(mix(Math.log(a.dist), Math.log(b.dist), e)) + lift * 4 * e * (1 - e); if (g.s >= 1) { Object.assign(st, b); trip = null; } more = true; }
    if (raw && tongue !== T.code) words(); if (!prog) build(); const k = axes(), W = gl.canvas.width, H = gl.canvas.height, d = W / stage.W; gl.viewport(0, 0, W, H); gl.clearColor(.018, .02, .05, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
    const use = q => { gl.useProgram(q.p); gl.uniform3f(q.u('target'), st.x, st.y, st.z); gl.uniform4f(q.u('aim'), k.cy, k.sy, k.cp, k.sp); gl.uniform2f(q.u('lens'), 2 * k.px / stage.W, 2 * k.px / stage.H); gl.uniform2f(q.u('at'), 2 * stage.x / stage.W - 1, 1 - 2 * stage.y / stage.H); gl.uniform1f(q.u('dist'), st.dist); };
    const dim = clamp((Math.log(st.dist) - Math.log(400)) / Math.log(70), 0, 1); if (face && dim > .003) { use(prog.disc); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, face); gl.uniform1i(prog.disc.u('face'), 3); for (const up of [-500, 0, 500]) { gl.uniform1f(prog.disc.u('up'), up); gl.uniform1f(prog.disc.u('dim'), dim * (up ? .14 : .5)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
    if (vao) { use(prog.star); gl.uniform1f(prog.star.u('dot_'), d); gl.uniform1f(prog.star.u('dim'), clamp((800 / st.dist) ** 1.9, .006, 1)); gl.uniform1f(prog.star.u('gain'), 5 * Math.log10(st.dist / 32.616) + 5.2); gl.bindVertexArray(vao); gl.drawArrays(gl.POINTS, 0, count); gl.bindVertexArray(null); }
    return more;
  }
  const home = { state: st, load, draw, pick, names, fly, whole, arrive, pan, zoom, turn(dx, dy) { trip = null; st.yaw -= dx * .006; st.pitch = clamp(st.pitch + dy * .005, -1.5, 1.54); again(); }, lost() { prog = null; vao = null; face = null; }, at: s => project(s.at, axes()), get stars() { return bare.length + named.length; }, get list() { return named; }, ruler: () => axes().px / st.dist };
  return home;
}
root.GenesisConeHome = make;
})(typeof window !== 'undefined' ? window : globalThis);
