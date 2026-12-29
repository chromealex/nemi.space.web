// The laws of nature as one setting for the whole of the main screen (docs/laws.md): a button in the corner, and in its panel gravity, electromagnetism and the
// number of dimensions. The star, its planets and their numbers are shown as those laws would have them, and it stays so from world to world till it is taken back.
//
//   GenesisRules.laws            {g, a, d} against ours; GenesisRules.set({g: 2}) changes some of them, set(null) brings ours back
//   GenesisRules.on              whether they are not ours
//
// Numbers: laws-model.js and multiverse-model.js, loaded when a hand comes. Drawing: view.era() and view.lives() of world/world.js, the numbers at the right by genesis:world.
// Another age (epochs.js) and other laws are never shown together: each sends the other back.
(() => {
'use strict';
const T = window.T, box = document.querySelector('#top'), bar = document.querySelector('.explore#top nav.bar'), spots = document.querySelector('#spots'); if (!T || !box || !bar || !spots || window.GENESIS_SCENE !== 'new') return;
const V = window.GENESIS_V || '', calm = matchMedia('(prefers-reduced-motion:reduce)'), X = () => window.GENESIS_EXPLORE, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), SUN = 695700;
const once = {}, script = u => once[u] = once[u] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = u + V; s.onload = ok; s.onerror = () => { delete once[u]; s.remove(); no(new Error(u)); }; document.head.append(s); });
const load = () => script('multiverse-model.js').then(() => script('laws-model.js')).then(() => script('flat.js'));
const icon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h7M17 7h3M4 17h3M13 17h7"/><circle cx="14" cy="7" r="2.800"/><circle cx="10" cy="17" r="2.800"/></svg>';

const knob = document.createElement('button'); knob.type = 'button'; knob.className = 'laws-knob'; knob.innerHTML = icon; knob.setAttribute('aria-controls', 'laws');
const el = document.createElement('section'); el.className = 'laws glass'; el.id = 'laws'; el.hidden = true;
el.innerHTML = `<button type="button" class="fold">${icon}<span></span></button>
<header><h2></h2><button type="button" class="shut">×</button></header>
<label class="row"><span></span><i class="rail"><input type="range" min="-100" max="100" step="1" data-law="g"></i><output></output></label>
<label class="row"><span></span><i class="rail"><input type="range" min="-100" max="100" step="1" data-law="a"></i><output></output></label>
<div class="row"><span id="laws-d"></span><div class="many" role="group" aria-labelledby="laws-d">${[1, 2, 3, 4, 5, 6].map(d => `<button type="button" data-d="${d}">${d}</button>`).join('')}</div></div>
<div class="told" aria-live="polite"></div>
<footer><button type="button" class="ours"></button><button type="button" class="again"></button><button type="button" class="more"></button></footer>`;
const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
const dock = () => { const l = bar.querySelector('.sound') || bar.querySelector('.langs'); l ? bar.insertBefore(knob, l) : bar.append(knob); }; dock(); spots.after(el);

let laws = { g: 1, a: 1, d: 3 }, world = null, view = null, open = false, shown = null, star = null, moving = null, raf = 0, queued = 0, flying = false, hand = null;
const strange = () => laws.g !== 1 || laws.a !== 1 || laws.d !== 3, one = id => worlds.get(id) || (worlds = new Map(X().worlds.map(w => [w.id, w]))).get(id); let worlds = new Map();

// ---- the star of a world -------------------------------------------------------------------------------------------------
/// Its mass, size and light of today as the page knows them; null: a place these laws are not reckoned for.
function hostOf(w) {
  if (!w || w.kind === 'craft' || w.set === 'holes' || w.deep || w.rogue || w.neutron || w.beside || w.path || w.hole || w.dead) return null;
  if (w.set === 'solar') return { M: 1, R: 1, K: 5772, L: 1, age: 4.57 };
  if (w.sun) { const b = w.member; return b && b.massSun && b.radiusSun && b.kelvin ? { M: b.massSun, R: b.radiusSun, K: b.kelvin } : null; }
  const K = w.starK, L = w.starL; if (!K || !L) return null; const R = w.kind === 'star' && w.starR || Math.sqrt(L) * (5772 / K) ** 2;
  return { M: w.massSun || w.starM || (w.au && w.periodDays ? w.au ** 3 / (w.periodDays / 365.25) ** 2 : L ** (1 / 3.5)), R, K, L };
}
const lightOf = K => { const S = window.GenesisStar, w = S.linear(K), b = S.balance(w), v = w.map((x, i) => x * b[i]), y = .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; return v.map(q => q / y); };
const ballOf = w => GenesisLaws.ball({ gravity: w.gravity, radiusKm: w.radiusKm, gassy: w.gassy || w.kind === 'planet' && w.radiusKm > 20000 }, laws);

// ---- the way of the planets where no orbit holds --------------------------------------------------------------------------
const wild = () => laws.d === 1 || laws.d > 3;
/// Seconds of the screen for a year of the body; those far out go slower, though not by as much as they would.
const pace = w => 7 * clamp(Math.pow((w && w.au || 1) / moving.au, .6), .3, 5);
const wayOf = (id, w) => { if (!wild() || !moving || flying) return 1; const f = GenesisLaws.fate(laws.d, id); return f.at((moving.now - moving.from) / 1000 / (w && w.orbitKm ? 2.5 : pace(w))); };
function begin() { born = performance.now(); if (laws.d === 3 || !world) { moving = null; return; } const now = performance.now(), near = world.kind === 'star' ? (world.kids || []).map(k => k.au).filter(Boolean).sort((p, q) => p - q) : []; moving = { from: now, now, au: world.au || near[near.length >> 1] || 1, drawn: 0 }; if (calm.matches) moving.now = now + 3e4; else if (wild() && !raf) raf = requestAnimationFrame(tick); }
function tick(now) {
  raf = 0; if (!moving || flying || !strange()) return; raf = requestAnimationFrame(tick); if (now - moving.drawn < 32) return; moving.drawn = now; moving.now = now;
  const on = now - moving.from < 45000; if (on || laws.d > 3) draw(true, !on); if (!on && (laws.d < 4 || view && view.state().altitude < .2 * view.state().radius)) { cancelAnimationFrame(raf); raf = 0; if (laws.d > 3) setTimeout(() => { if (moving && !raf) raf = requestAnimationFrame(tick); }, 700); tell(); }
}

// ---- the worlds themselves ------------------------------------------------------------------------------------------------------
// On a line and on a plane they are drawn anew (flat.js) over the scene. From four dimensions on the world at hand drifts along the axes we do not see: the piece
// of it that lies in our space grows and melts away, and the camera keeps its distance.
let flat = null, born = 0, size = 1, tints = {}, list = null; const TAU = 2 * Math.PI, hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); return (h >>> 0) / 4294967296; };
const inks = v => { const m = Math.max(...v); return '#' + v.map(x => { x = clamp(x / m, 0, 1); return Math.round(255 * (x < .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055)).toString(16).padStart(2, '0'); }).join(''); };
/// The mean colour of a world, from its picture on the wheel.
function tint(w) { if (w.id in tints || !w.thumb) return tints[w.id] || '#c9c2b8'; tints[w.id] = ''; const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 16, 16); const p = g.getImageData(4, 4, 8, 8).data, v = [0, 0, 0]; let n = 0; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { n++; for (let k = 0; k < 3; k++) v[k] += p[i + k]; } if (n) { const m = Math.max(...v) / n, k = clamp(170 / m, 1, 2.2); tints[w.id] = '#' + v.map(x => Math.round(Math.min(255, x / n * k)).toString(16).padStart(2, '0')).join(''); } } catch (e) { console.warn(e); } }; im.src = w.thumb; return '#c9c2b8'; }
const AU = 149597870.7, moonOf = w => w.orbitKm && one(w.parent) && one(w.parent).kind !== 'star';
/// What is drawn: the star, its planets, and the moons of the planet at hand. Sizes of these laws, true distances.
const broods = new Map();      // the planets of a star far away, known once one has been there
function gather() {
  const w = world, key = [w.id, laws.g, laws.a, laws.d, T.code].join(); if (list && list.key === key) return list; const up = moonOf(w) ? one(w.parent) : w, out = []; out.key = key;
  const skin = b => { const v = ballOf(b); return { id: b.id, name: b.title, km: (b.radiusKm || 1000) * v.size, layers: b.layers && b.layers.length ? b.layers.map(l => ({ name: l.name, to: l.toKm / b.radiusKm })) : null, get tint() { return tint(b); }, sea: b.meanC > -20 && b.meanC < 100 && b.atlas && b.atlas.facts && b.atlas.facts.ocean || 0, gassy: b.gassy || b.radiusKm > 20000, g: b.gravity, air: b.pressurePa > 600 || b.gassy || b.radiusKm > 20000 ? (b.gases || []).some(q => /CO/.test(q[0]) && q[1] > .5) ? '#e6c79c' : '#7db4ff' : null, ring: b.id === 'saturn' ? [1.24, 2.27] : null, w: b }; };
  if (w.sun) for (const [i, b] of w.sun.bodies.entries()) { if (!b.massSun || !b.radiusSun || !b.kelvin) continue; const v = GenesisLaws.star({ M: b.massSun, R: b.radiusSun, K: b.kelvin }, laws); out.push({ id: b.id, name: (one(b.id) || {}).title || b.name && (b.name[T.code] || b.name.en) || '', km: b.radiusSun * v.size * SUN, kelvin: v.kelvin, tint: inks(lightOf(v.kelvin)), layers: GenesisLaws.inside(v, b.radiusSun), blend: true, au: b.parent >= 0 ? b.au || 1 : 0, up: b.parent >= 0 ? w.sun.bodies[b.parent].id : null, i }); }
  else {
    const s = w.kind === 'star' ? w : one(up.parent) || (w.set === 'solar' ? one('sun') : null), is = star.is, sid = s ? s.id : 'star:' + w.id; out.push({ id: sid, name: s ? s.title : '', km: star.R * is.size * SUN, kelvin: is.kelvin, tint: inks(lightOf(is.kelvin)), layers: s && s.layers && s.layers.length && is.kind === 'main' ? s.layers.map(l => ({ name: l.name, to: l.toKm / s.radiusKm })) : GenesisLaws.inside(is, star.R), blend: !(s && s.layers && s.layers.length), au: 0, up: null });
    if (w.kids && w.kind === 'star') broods.set(w.id, w.kids); const brood = (broods.get(w.kind === 'star' ? w.id : up.parent) || []).filter(b => !one(b.id)), near = X().worlds.concat(brood).filter(b => b.kind !== 'star' && b.kind !== 'belt' && b.kind !== 'craft' && b.au && b.radiusKm && (w.set === 'solar' ? b.set === 'solar' && !b.orbitKm && (b.kind === 'planet' || b.id === up.id) : s && b.parent === s.id || brood.includes(b))); if (up !== s && !near.includes(up)) near.push(up);
    for (const b of near) out.push({ ...skin(b), tint: null, w: b, au: b.au || .1, up: sid }); for (const b of X().worlds) if (moonOf(b) && b.parent === up.id && b.radiusKm && (b.radiusKm > 150 || b.id === w.id)) out.push({ ...skin(b), tint: null, w: b, au: b.orbitKm / AU, up: up.id, moon: true });
  }
  return list = out;
}
/// Where they are now, in km, and the way they came by.
function bodies() {
  const all = gather().filter(b => !(laws.d === 1 && moving && b.up && b.id !== world.id && (calm.matches ? moving.now : performance.now()) - moving.from > 1000 * (GenesisLaws.fate(1, b.id).lasts + .04) * (b.moon ? 5 : pace({ au: b.au })))), now = moving ? calm.matches ? moving.now : performance.now() : 0, at = {}, d = laws.d; for (const b of all) {
    if (b.w) b.tint = tint(b.w); if (!b.up) { b.at = at[b.id] = [0, 0]; continue; } const f = GenesisLaws.fate(d, b.id), y = moving ? (now - moving.from) / 1000 / (b.moon ? 5 : pace({ au: b.au })) : 0, A = b.au * AU, o = at[b.up] || [0, 0], from = d === 1 ? hash(b.id) > .5 || b.id === world.id ? 0 : Math.PI : hash(b.id) * TAU;
    const n = f.path.length - 1, spot = x => { const q = x / f.step % (2 * n), i = Math.min(n, q > n ? 2 * n - q : q), j = Math.min(n - 1, Math.floor(i)), k = i - j, turn = q > n ? 2 * f.turn[n] - (f.turn[j] + (f.turn[j + 1] - f.turn[j]) * k) : f.turn[j] + (f.turn[j + 1] - f.turn[j]) * k; return [(f.path[j] + (f.path[j + 1] - f.path[j]) * k) * A, from + turn]; };
    let p; if (d === 1) { const host = all.find(h => h.id === b.up), rest = (host ? host.km : 0) + b.km; p = [Math.max(rest, y < f.lasts ? f.at(y) * A : .02 * A * (1 - (y - f.lasts) * 25)), from]; } else p = spot(y);
    b.at = at[b.id] = [o[0] + p[0] * Math.cos(p[1]), o[1] + p[0] * Math.sin(p[1])]; if (d === 2) b.trail = Array.from({ length: 181 }, (_, i) => { const [r, t] = spot(Math.max(0, y - 2.5 * (1 - i / 180))); return [o[0] + r * Math.cos(t), o[1] + r * Math.sin(t)]; });
  }
  return all;
}
function paint() {      // brings the drawing, or takes it away
  const live = view && world && star && (!flying || laws.d < 3) && laws.d !== 3 && window.GenesisFlat, on = !!live && laws.d < 3 && !(world.kind === 'belt'); box.classList.toggle('laws-flat', on); const c = document.querySelector('#sky canvas'); if (!live || !c) { if (flat) { flat.gone(); flat = null; } return; }
  if (flat && (flat.d < 3) !== (laws.d < 3)) { flat.gone(); flat = null; } if (flat) flat.show({ d: laws.d, focus: world.id, size }); else flat = window.GenesisFlat(c, view, { d: laws.d, focus: world.id, bodies, size });
}
// Every body drifts in its own time; the world at hand is whole at first and stays so close to its ground.
function cutOf(id) {
  if (!(laws.d > 3) || flying || calm.matches || !view || !world) return 1; const t = (performance.now() - born) / 1000, mine = id === world.id; let part = clamp(t / 3, 0, 1);
  if (mine) { const s = view.state(); part = s.body === id ? clamp((s.altitude / s.radius - .3) / .6, 0, 1) : 0; } return 1 - (1 - GenesisLaws.slice(laws.d, mine ? t : t + 300 * hash(id))) * part;
}
// Seen whole, a world holds its share of the picture whatever its size: a touch of the zoom lets go of that, and the camera keeps its height instead.
let stood = 0; function keep(k) { const s = view.state(); if (s.body === world.id && !s.flying && (k !== size || k < 1)) { if (size === 1 && k < 1 || stood && Math.abs(k / size - 1) > 1e-3 && Math.abs(s.distance / stood / (k / size) - 1) < 4e-4) view.zoom(.9998); stood = view.state().distance; } else stood = 0; size = k; }

// ---- the scene and the numbers ----------------------------------------------------------------------------------------------
function draw(quick, still) {
  try { scene_(quick, still); } finally { paint(); }
}
function scene_(quick, still) {
  if (!view || !world) return; const w = world, s = star = strange() && window.GenesisLaws ? hostOf(w) : null;
  if (!s) { calmDown(); if (!quick) tell(); return; }
  const is = star.is = GenesisLaws.star(s, laws); if (w.sun) many(w); else {
    const cut = cutOf(w.id), host = w.kind === 'star' ? cut : cutOf('star:' + (w.set === 'solar' ? 'sun' : w.parent || w.id)), bodies = {}; for (const [id, up] of kin(w)) { if (!up) continue; const b = one(id); if (b && b.kind === 'star') continue; const size = b ? ballOf(b).size : 1, r = wayOf(id, b), end = wild() && moving && !flying ? GenesisLaws.fate(laws.d, id) : null; bodies[id] = [end && end.end === 'fell' && r <= .0201 && id !== w.id ? 0 : size * (id === w.id ? cut : cutOf(id)), r]; }
    // A star that only glows leaves its planets in the dark; the eye gets used to most of it.
    const dim = clamp(is.lum / (s.L || s.R * s.R * (s.K / 5772) ** 4), 0, 1) ** .12; view.era({ size: is.size * host, kelvin: is.kelvin, light: lightOf(is.kelvin).map(v => v * dim), dust: 0, hole: .05, today: false, rings: true, mass: laws.g, ago: 0, bodies }, w.id); shown = 'era'; keep(cut);
  }
  drawn = w; if (still) return; if (!quick || !(draw.last > performance.now() - 250)) { draw.last = performance.now(); numbers(w, s, is); } if (!quick) tell();
}
let drawn = null; const kins = {}, kin = w => { const k = w.set === 'solar' ? 'solar' : w.id; return kins[k] && kins[k].length ? kins[k] : kins[k] = view.kin(w.id); };
/// Two stars and more: each has laws of its own mass to follow.
function many(w) {
  const q = w.sun, stars = {}, orbits = {}, cut = cutOf(w.id), far = view.state().distance; for (const b of q.bodies) {
    if (!b.massSun || !b.radiusSun || !b.kelvin) continue; const v = GenesisLaws.star({ M: b.massSun, R: b.radiusSun, K: b.kelvin }, laws); if ((b.odd || v.kind === 'late') && laws.d < 4) continue;
    stars[b.id] = { R: b.radiusSun * v.size * (b.id === w.id ? cut : cutOf(b.id)), K: v.kelvin, M: b.massSun * laws.g, kind: 'main' }; const up = b.parent >= 0 && q.bodies[b.parent]; if (up && b.au) orbits[b.id] = { au: b.au * wayOf(b.id, null), e: b.e || 0, m: (b.massSun + (up.massSun || 0)) * laws.g };
  }
  view.lives({ stars, orbits }); shown = 'lives'; keep(cut);
  if (laws.d > 3 && !flying) { const now = view.state().distance; if (now > far * 1.00001) view.zoom(far / now); }      // a star that grows pushes the camera away, and here it grows again and again
}
function calmDown() {
  if (view) look(''); if (!shown || !view) { size = 1; return; }  if (shown === 'lives') view.lives(null); else view.era(null, (drawn || world).id); shown = null; size = 1; dispatchEvent(new CustomEvent('genesis:world', {}));
}
function numbers(w, s, is) {
  const was = s.L || s.R * s.R * (s.K / 5772) ** 4, year = laws.g ** -.5, d = { starK: is.kelvin, starL: is.lum, was: null, then: 'laws', awayKm: null };
  if (w.kind === 'star') { const c = is.kelvin - 273; Object.assign(d, { meanC: c, minC: c, maxC: c, radiusKm: w.radiusKm * is.size, layers: null, cls: GenesisStar.klass(is.kelvin, w.radiusKm * is.size / SUN) }); if (w.gravity) d.gravity = w.gravity * laws.g / is.size ** 2; }
  else if (w.kind !== 'belt') {
    const far = wayOf(one(w.parent) && one(w.parent).kind !== 'star' && w.orbitKm ? w.parent : w.id, w.orbitKm ? one(w.parent) : w), flux = is.lum / was * GenesisLaws.dim(far, laws.d), b = ballOf(w), air = GenesisLaws.air(w, laws, flux, b.size), H = c => c == null ? null : GenesisLaws.heat(c, flux);
    Object.assign(d, { meanC: H(w.meanC), minC: H(w.minC), maxC: H(w.maxC), notes: { ...(w.notes || {}), heat: T('Расчёт по свету звезды') } }); is.flux = flux; is.air = air; is.far = far;
    if (w.meanC != null && (!wild() || far <= .0201 || far > 2)) { const c = H(w.meanC), k = GenesisLaws.water(c, laws); look((c + 273) / laws.a ** 2 > 1400 ? 'melt' : air === 'lost' ? '' : k === 'steam' ? 'steam' : k === 'ice' && w.meanC > -20 ? 'ice' : ''); } else look('');
    if (w.radiusKm) d.radiusKm = w.radiusKm * b.size; if (w.gravity) d.gravity = b.gravity; if (w.au) d.au = w.au * far;
    if (air === 'lost' || air === 'frozen') Object.assign(d, { pressurePa: 0, gases: [] }); else if (air && Math.abs(flux ** .25 - 1) > .1 && !(w.radiusKm > 20000)) Object.assign(d, { pressurePa: null, gases: [] });      // how much of it there would be nobody can tell from this
    const up = w.orbitKm && one(w.parent); if (laws.d !== 3) Object.assign(d, { periodDays: null, au: w.kind === 'moon' || w.orbitKm ? null : d.au }); else { if (w.periodDays) d.periodDays = w.periodDays * year; if (up && up.periodDays) d.yearDays = up.periodDays * year; }
  }
  dispatchEvent(new CustomEvent('genesis:world', { detail: d }));
}

// ---- the look of a world ----------------------------------------------------------------------------------------------------
// A planet whose history the page knows (atlas/time.js) has been frozen over, boiled dry or molten, or will be: it takes that look of its own. Others keep today's.
let aged = null, seen = false, wanted = '', tales = {}; const where = w => w && w.maps && w.atlas && w.atlas.ages ? `atlas/${w.atlas.slug}/` : '';
const moment = (story, state) => { const at = Array.from({ length: 240 }, (_, i) => story.endGyr * (i + .5) / 240), hot = t => story.facts(t).meanC, now = story.nowGyr;
  if (state === 'melt') return at.find(t => hot(t) > 1000) ?? moment(story, 'steam'); if (state === 'steam') return at.find(t => t > now && hot(t) > 100) ?? null;
  const ice = at.map(t => [story.at(t).ice, t]).filter(q => q[0] > .8).sort((a, b) => Math.abs(a[1] - now) - Math.abs(b[1] - now))[0]; return ice ? ice[1] : null; };
function look(state) {      // '' is today's
  const w = world, base = where(w), key = state && base && !flying ? w.id + ' ' + state : ''; if (key === wanted) return; wanted = key; seen = false; if (!key) { if (aged) { view.age(null, null, '', aged); aged = null; if (strange()) draw(); } return; }
  const v = view; script('atlas/time.js').then(() => tales[base] = tales[base] || window.GenesisTime.story(base)).then(async story => {
    if (wanted !== key) return; const t = moment(story, state); if (t == null) { if (aged) { v.age(null, null, '', aged); aged = null; draw(); } return; }
    aged = w.id; await v.age(story, t, base, w.id); if (wanted === key) { seen = true; draw(); } }).catch(e => { delete tales[base]; if (wanted === key) wanted = ''; console.warn(e); });
}

// ---- words ------------------------------------------------------------------------------------------------------------------------
const num = (x, d) => T.num(x, d), round = x => +x.toPrecision(2), times = x => '×' + num(x, x < 1 ? 2 : x < 10 ? 1 : 0);
const span = g => { const y = round(g * 1e9), n = v => num(v, v < 10 ? 1 : 0); return y >= 1e12 ? T('{n} трлн лет', { n: n(y / 1e12) }) : y >= 1e9 ? T('{n} млрд лет', { n: n(y / 1e9), e: num(y / 1e8, 0) }) : y >= 1e6 ? T('{n} млн лет', { n: n(y / 1e6), w: num(y / 1e4, 0) }) : T('{n} лет', { n: num(y, 0) }); };
const bright = x => '×' + (x >= 100 || x >= 10 ? num(round(x), 0) : x >= .01 ? num(round(x), x < .1 ? 3 : x < 1 ? 2 : 1) : num(round(x), clamp(1 - Math.floor(Math.log10(x)), 2, 7)));
/// What becomes of the star, of the world at hand, and of the orbits: a line for each.
function lines() {
  if (!strange()) return [T('Измените законы и летите к любой звезде или планете: они станут такими, какими были бы в той вселенной.')]; if (!world) return [];
  if (!window.GenesisLaws) return []; if (!star || !star.is) return [T('Для этого места другие законы не посчитаны.')]; const w = world, is = star.is, was = star.L || star.R ** 2 * (star.K / 5772) ** 4, out = [];
  if (is.kind === 'late') { if (laws.g !== 1 || laws.a !== 1) out.push(T('Эта звезда уже доживает свой век, её свет для других законов не посчитан.')); } else if (is.kind === 'torn') out.push(T('Такую звезду разорвал бы её собственный свет.'));
  else if (is.kind === 'ember') out.push(is.was ? T('Эта звезда и у нас только тлеет.') : T('Звезда не зажглась бы: ей не хватает тяжести. Она только тлеет.'));
  else if (laws.g !== 1 || laws.a !== 1) out.push(T('Звезда светит {x} и прогорела бы за {span}.', { x: bright(is.lum / was), span: span(is.life) }));
  if (laws.d !== 3 && w.kind !== 'belt') out.push(laws.d === 1 ? (w.kind === 'star' ? T('Весь мир здесь лишь прямая, а звезда её отрезок. Обойти её негде: планеты падают прямо на неё.') : T('Весь мир здесь лишь прямая, а планета её отрезок. Обойти звезду негде: планеты падают прямо на неё.')) : laws.d === 2 ? (w.kind === 'star' ? T('Мир здесь плоский: звезда стала диском, и нам снаружи видны её недра. Улететь от неё нельзя, но и круг орбиты не замыкается.') : T('Мир здесь плоский: планета стала диском, и нам снаружи видны её недра. Улететь от звезды нельзя, но и круг орбиты не замыкается.'))
    : (calm.matches ? '' : T('Мы видим только срез шара. Он проплывает сквозь наше пространство, поэтому растёт и тает, а пунктир показывает весь шар.') + ' ') + T('Орбиты не держатся: планеты падают на звезду или улетают прочь.'));
  if (w.kind !== 'star' && w.kind !== 'belt' && w.meanC != null && !(w.gassy || w.radiusKm > 20000) && is.flux != null && laws.d === 3) { const wet = GenesisLaws.water(GenesisLaws.heat(w.meanC, is.flux), laws);
    out.push([is.air === 'lost' ? T('Воздух улетел бы в космос.') : is.air === 'frozen' ? T('Замёрз бы даже воздух.') : !(w.pressurePa > 600) ? '' : wet === 'steam' ? T('Вода здесь выкипела бы.') : wet === 'ice' ? T('Вода здесь замёрзла бы.') : T('Вода здесь могла бы течь.'), seen ? T('Такой облик у планеты бывал или будет и у нас.') : T('Поверхность показана сегодняшняя.')].filter(Boolean).join(' ')); }
  return out;
}
let said = ''; function tell() {
  const html = lines().map(s => `<p>${s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</p>`).join(''); if (html !== said) $('.told').innerHTML = said = html;
  $('.again').hidden = laws.d === 3 || !star || calm.matches;
}
function words() {
  const names = [T('Гравитация'), T('Электромагнетизм'), T('Измерения')], on = strange(); $('h2').textContent = T('Законы природы'); $$('.row>span').forEach((s, i) => s.textContent = names[i]);
  $('.ours').textContent = T('Вернуть наши'); $('.ours').hidden = !on; $('.shut').setAttribute('aria-label', T('Закрыть')); $('.again').textContent = T('Показать ещё раз'); $('.more').textContent = T('Другие вселенные');
  for (const i of $$('input')) { const k = i.dataset.law, x = back(k, laws[k]); if (hand !== i) i.value = x; i.style.setProperty('--at', (x + 100) / 200); const o = i.closest('.row').querySelector('output'); o.textContent = laws[k] === 1 ? T('Как у нас') : times(laws[k]); i.setAttribute('aria-valuetext', o.textContent); }
  for (const b of $$('[data-d]')) b.setAttribute('aria-pressed', +b.dataset.d === laws.d);
  const short = [laws.g !== 1 && names[0] + ' ' + times(laws.g), laws.a !== 1 && names[1] + ' ' + times(laws.a), laws.d !== 3 && names[2] + ': ' + laws.d].filter(Boolean); $('.fold span').textContent = short.length > 1 ? T('Другие законы') : short[0] || ''; $('.fold').title = short.join(', ');
  knob.title = T('Законы природы'); knob.setAttribute('aria-label', knob.title); knob.setAttribute('aria-expanded', open); knob.classList.toggle('on', on); el.classList.toggle('folded', !open); el.hidden = !open && !on; box.classList.toggle('laws-on', on); box.classList.toggle('laws-open', open); tell();
}
// The slider is even in times; the middle is ours and catches the knob.
const ENDS = { g: [.1, 10], a: [.5, 1.6] }, value = (k, x) => Math.abs(x) < 4 ? 1 : +(x < 0 ? ENDS[k][0] ** (-x / 100) : ENDS[k][1] ** (x / 100)).toPrecision(2), back = (k, v) => v < 1 ? -100 * Math.log(v) / Math.log(ENDS[k][0]) : 100 * Math.log(v) / Math.log(ENDS[k][1]);

function set(v) {
  const was = laws; laws = v ? { g: clamp(v.g ?? laws.g, ...ENDS.g), a: clamp(v.a ?? laws.a, ...ENDS.a), d: clamp(Math.round(v.d ?? laws.d), 1, 6) } : { g: 1, a: 1, d: 3 };
  const E = window.GenesisEpochs; if (strange() && E) { if (E.t != null) E.set(null); if (E.year != null) E.setYear(null); }
  if (was.d !== laws.d) begin(); words(); if (!strange()) { draw(); return; }
  if (!queued) queued = requestAnimationFrame(() => load().then(() => { queued = 0; draw(); }).catch(e => { queued = 0; console.warn(e); $('.told').textContent = said = T('Не загрузилось. Проверьте связь и попробуйте ещё раз.'); }));
}
function unfold(on) { open = on; if (on) load().catch(() => {}); words(); if (on && !(window.GENESIS_TALL||(window.GENESIS_TALL=matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)'))).matches) $('input').focus({ preventScroll: true }); }

el.addEventListener('input', e => { const k = e.target.dataset.law; if (!k) return; hand = e.target; set({ [k]: value(k, +e.target.value) }); hand = null; });
el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) set({ d: +b.dataset.d }); else if (b.matches('.ours')) set(null); else if (b.matches('.shut')) { unfold(false); knob.focus(); } else if (b.matches('.fold')) unfold(true); else if (b.matches('.again')) { begin(); draw(); } else if (b.matches('.more') && window.GENESIS_MULTIVERSE) { unfold(false); window.GENESIS_MULTIVERSE(); } });
el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && open) { unfold(false); knob.focus(); } });      // the scene has uses of its own for keys
knob.addEventListener('click', () => unfold(!open)); knob.addEventListener('pointerenter', () => load().catch(() => {}), { once: true });

// ---- from world to world --------------------------------------------------------------------------------------------------------------------
let turn = 0; addEventListener('genesis:leave', async e => {      // the camera flies: where nothing holds, the bodies stand on their places till it has come
  const next = e.detail && e.detail.world, me = ++turn; if (!strange() || !view || !next) return; flying = true; if (wild()) draw(true);
  // The star ahead takes its other looks when the camera is over half way, so that nobody sees them change.
  if (next === world || shown === 'lives' || next.sun || !hostOf(next) || next.set === world.set && next.set === 'solar') return; await new Promise(ok => setTimeout(ok, 300));
  for (let n = 0; n < 200 && me === turn; n++) { const s = view.state(); if (s.flying && s.body === next.id) { world = next; draw(true); return; } await new Promise(ok => setTimeout(ok, 120)); }
});
addEventListener('genesis:land', e => {
  turn++; flying = false; const w = e.detail.world, x = X(), scene = x && x.flight; if (!scene || !scene.view || !scene.view.era) return;
  if (shown === 'lives' && !(w.sun && world && world.sun === w.sun)) { scene.view.lives(null); shown = null; } else if (shown && world && w !== world && !hostOf(w)) { view.era(null, (drawn || world).id); shown = null; }
  if (aged && aged !== w.id) { scene.view.age(null, null, '', aged); aged = null; } wanted = ''; seen = false; view = scene.view; world = w; if (!strange()) { tell(); return; } begin(); words(); load().then(() => { if (world === w && !flying) draw(); }).catch(q => console.warn(q));
});
T.onchange(() => { words(); if (strange()) draw(); }, 2); words();
window.GenesisRules = { set, open: () => unfold(true), close: () => unfold(false), get laws() { return { ...laws }; }, get on() { return strange(); }, at: (x, y) => flat && laws.d < 3 ? flat.at(x, y) : undefined, get star() { return star && star.is; } };
})();
