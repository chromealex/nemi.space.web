// Any planet, copied into a system somebody has put together: the Sun's, those of other stars, invented ones and those of other people's systems.
//
//   GenesisCopy.from(w, {worlds, raw, up})   a world of the page as a body of system.js, with its moons and its star; null: too little is known of it
//        raw: the bodies of solar/bodies.json, up(w): the world it goes round (explore.js)
//   GenesisCopy.own(system, id)              the same for a planet or a moon of «Мои системы»
//   GenesisCopy.fresh(copy, name, giant)                  an empty system under a star like the one it had; a moon brings its planet along, a dwarf gets a Neptune named `giant`
//   GenesisCopy.place(system, copy)          {system, id, host, light, trimmed, notes}: a new system with the copy in it, or {why: 'full' | 'room' | 'host'}
//   GenesisCopy.star(w)                      a star, a white dwarf, a neutron star or a black hole of the page: {sun, title, id, trimmed, told: its mass}; null: nothing is known of it
//   GenesisCopy.swap(system, copy)           the system with that star in the middle: {system, rows, age, years}; rows: what comes of each planet {id, name, was, now: light, the Earth's, from, to: au, moons: [before, after], gone}
//
// copy: {body, moon, flux, au, star, home, spot, trimmed}: body as in system.js without an id, moon: it goes round a planet, flux: light at home, the Earth's, or null.
// Mass, size, air and water stay as they were. The orbit is that of the same light under the new star, or the nearest free one: nobody who is there already moves for a guest.
// What the climate, the ground and life come to there the model reckons anew, so the coasts of the Earth do not go with it.
(root => {
'use strict';
const need = (name, file) => root[name] || require(file), O = need('GenesisOrbits', './orbits.js'), A = need('GenesisAir', './air.js'), N = need('GenesisNature', './nature.js'), I = need('GenesisInterior', './interior.js'), S = need('GenesisSystem', './system.js');
const EARTH = 5.9722e24, SMALL = N.SOLID[0], LEAST = S.LIMITS.moonR[0], clamp = (x, a, b) => Math.max(a, Math.min(b, x)), four = x => +x.toPrecision(4);
// Water no list of the page tells of, the Earth's oceans: as in the ready Solar System (system.js). Ice that shows in the density nature.js finds itself.
const WATER = { earth: 1, mars: .01, europa: 2, ganymede: 25, callisto: 18, titan: 25, triton: 2 }, AIR = { earth: 'earth', venus: 'venus', mars: 'mars', titan: 'titan' }, GROUND = { mars: 'rust', io: 'sulphur' };
const SIGN = { 'CO₂': 'co2', 'O₂': 'o2', 'CH₄': 'ch4', 'NH₃': 'nh3', 'SO₂': 'so2', 'H₂': 'h2', He: 'he', Ar: 'ar' };
const seedOf = id => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0) % 1e6; };
const nameOf = s => String(s || '').replace(/\u2060/g, '').replace(/\u00a0/g, ' ');
/// The oceans under which this share of the globe is water: the other way round in climate() of system.js and src/Exoplanet.h.
const oceans = (share, m, r) => -Math.log(1 - clamp(share, 0, .995)) * r * r / (1.238 * Math.max(.35, m / r ** 2));
/// The nearest of the grounds the page has, by the colour of the soil.
const nearest = soil => Object.entries(S.ROCKS).map(([k, c]) => [soil.reduce((d, v, i) => d + Math.log(Math.max(v, .01) / c.soil[i]) ** 2, 0), k]).sort((a, b) => a[0] - b[0])[0][1];

/// The mass of a planet by its size alone; above the size of Jupiter that says nothing of it.
function usual(r) { if (r < 1.6) return r ** 3.7; let a = N.GAS[0], b = N.GAS[1]; for (let i = 0; i < 40; i++) { const x = Math.sqrt(a * b); if (O.radius(x, 'gas') < r) a = x; else b = x; } return r < 11 ? Math.min(a, 317.8) : 317.8; }
/// Mass is what is known best: where no world of these systems has both, the size goes to the nearest that this mass can have, bare or under an envelope of gas.
function fit(m, r, gas) {
  if (O.made(m, r) === 'gas' && m >= N.GAS[0]) return r; const wet = I.of(m, 99, 0), most = I.radius(m, wet.core, wet.water), puffed = Math.max(1.56 * m ** (1 / 3.7), .7 * O.radius(m, 'gas')) * 1.001;
  if (gas && m >= N.GAS[0] && puffed / r < 1.3) return puffed; if (r <= most && m <= N.SOLID[1]) return Math.max(r, I.radius(m, I.MOST_CORE, 0)); return m > N.SOLID[1] || m >= N.GAS[0] && puffed / r < r / most ? puffed : most * .999;
}
/// Mass, size, air and water of one world out of whatever the page has of it: facts of the Solar System, a line of the archive, or the numbers of an invented one.
function made(w, facts, row) {
  const f = facts || {}, q = row || {}, c = w.cat || {}, lone = w.rogue || {}, gas = q.gas || {}, n = q.numbers || q.preview, moon = w.kind === 'moon';
  let r = c.radius || lone.radiusEarth || w.radiusKm / O.RE || 0, m = f.massKg / EARTH || q.massEarth || gas.massEarth || c.mass || lone.massEarth || 0; if (!m && w.gravity > 0 && r) m = w.gravity * r * r;
  if (!m && !r) return null; if (!r) r = O.radius(m, m < 2.04 ? 'rock' : 'gas'); if (!m) m = moon ? O.moonMass(r * O.RE) : usual(r);
  // Nobody has weighed it, only a limit or a guess is known: no heavier than planets of this size are, and with an envelope of gas light enough to have one.
  const told = m; if (c.radius && c.mass && /m/.test((c.est || '') + (c.lim || ''))) { m = Math.min(m, 2 * usual(r)); if (w.gassy && O.made(m, r) !== 'gas') m = Math.max(N.GAS[0], Math.min(m, (r / 1.57) ** 3.7)); }
  const seen = r; if (!moon && m >= SMALL) r = fit(m, r, w.gassy); const trimmed = Math.abs(r / seen - 1) > .03 || Math.abs(m / told - 1) > .03 || m > N.GAS[1], b = { n: nameOf(w.title), water: 0, air: 0, seed: seedOf(w.id) }, solid = moon || O.made(m, r) !== 'gas'; if (!solid) return { b: { ...b, m: four(m), r: four(r), air: 1000 }, m, r, trimmed };
  const share = w.atlas ? (w.atlas.facts || {}).ocean : c.ocean ? c.ocean / 1000 : 0; b.water = WATER[w.id] ?? (n && n.make ? (n.sea === 'none' && n.climate !== 'frozen' ? Math.min(n.make.oceans, .02) : n.make.oceans) : share ? oceans(share, m, r) : 0); if (!(b.water > 1e-6)) b.water = 0; b.water = four(b.water);
  const pa = c.pa ?? w.pressurePa ?? 0; if (pa >= 1) {
    b.air = four(pa / A.pressure(m / 1000, m, r)); const like = A.LIKE[AIR[w.id]], mix = like ? Object.entries(like) : (w.gases || []).map(([g, x]) => [SIGN[g], x]);
    if (pa >= 100 && mix.length) for (const [g, x] of mix) if (S.GASES.includes(g) && x > 0) b[g] = four(x * 1e6);
  }
  const ground = n && n.sea === 'none' && n.ground; if (GROUND[w.id]) b.rock = GROUND[w.id]; else if (ground && ground.soil) b.rock = nearest(ground.soil);
  return { b: moon ? { ...b, r: Math.round(r * O.RE), rho: Math.round(m * EARTH / (4 / 3 * Math.PI * (r * O.RE * 1e3) ** 3)) } : { ...b, m: four(m), r: four(r) }, m, r, trimmed };
}
function from(w, { worlds = [], raw = [], up = () => null }) {
  if (w.set === 'films' && !w.gravity) return null;      // a station or a ship
  const star = (() => { let h = w; for (let i = 0; h && !h.system && i < 4; i++) h = up(h); return h && h.system ? h : null; })(), told = star && star.system(), rows = told ? told.planets.flatMap(p => [p, ...(p.moons || [])]) : [];
  const one = w => made(w, (raw.find(b => b.id === w.id) || {}).facts, rows.find(p => p.id === w.id) || w.moonlet), got = one(w); if (!got) return null;
  const near = star && star.kids || [], all = [...worlds, ...near.filter(k => !worlds.includes(k))], tilt = w => { const f = (raw.find(b => b.id === w.id) || {}).facts, q = rows.find(p => p.id === w.id); return f ? f.tiltDeg : q && (q.numbers || q.preview || q).tiltDeg; };
  const orbit = (w, b) => ({ ...b, a: w.orbitKm || 4e5, e: Math.min(w.ecc || 0, .6), f: w.M0 || 0 }), whole = (w, got) => {      // a planet with what it turns with; how it turns under its new star the model says where the old one had stopped it
    const q = rows.find(p => p.id === w.id), t = tilt(w); return { ...got.b, e: Math.min(w.ecc || 0, .9), ring: w.id === 'saturn' || q && q.rings ? 1 : 0, day: w.locked ? 0 : clamp(w.dayHours || 0, 0, 5000), ...(t != null && { tilt: t }), moons: [] };
  };
  const planet = w.kind === 'moon' ? all.find(p => p.id === w.around) || up(w) : w, lit = planet || w, flux = lit.cat && lit.cat.flux || (lit.au && lit.starL ? lit.starL / lit.au ** 2 : (rows.find(p => p.id === lit.id && p.numbers) || { numbers: { make: { env: [] } } }).numbers.make.env[4] / 1000 || null);      // the planets of Gargantua have the light of its disc
  const sun = { m: w.starM > O.HEAVIEST ? 1 : clamp(w.starM || 1, O.LIGHTEST, O.HEAVIEST) }, wide = w.starL > 0 && w.starK ? Math.sqrt(w.starL) * (5772 / w.starK) ** 2 : 0; if (w.starM && sun.m !== 1 && w.starK >= 2000 && w.starK <= 5e4 && wide >= .05 && wide <= 30) Object.assign(sun, { k: w.starK, r: four(wide) });
  const out = { flux, au: lit.au || null, star: sun, title: nameOf(w.title), id: w.id, trimmed: got.trimmed };
  if (w.kind === 'moon') { const home = planet && planet.kind !== 'star' && one(planet); return { ...out, moon: true, body: orbit(w, got.b), home: home && home.m >= SMALL ? whole(planet, home) : null }; }
  // Lighter than a hundredth of the Earth a body is no planet for these systems: Pluto can go round one.
  if (got.m < SMALL) return got.r * O.RE < LEAST ? null : { ...out, moon: true, body: { n: got.b.n, r: Math.round(got.r * O.RE), rho: clamp(Math.round(got.m * EARTH / (4 / 3 * Math.PI * (got.r * O.RE * 1e3) ** 3)), 900, 15000), water: got.b.water, air: got.b.air, seed: got.b.seed, a: 4e5, e: 0, f: 0 }, home: null };
  const body = whole(w, got); body.moons = all.filter(m => m.kind === 'moon' && (m.around || m.parent) === w.id && m.radiusKm >= LEAST && !(w.set === 'films' && !m.gravity)).sort((a, b) => b.radiusKm - a.radiusKm).slice(0, S.MOONS).map(m => { const g = one(m); return g && orbit(m, g.b); }).filter(Boolean).sort((a, b) => a.a - b.a);
  return { ...out, moon: false, body };
}
// ---- stars -----------------------------------------------------------------------------------------------------------------
const round3 = x => +x.toPrecision(3), bound = (x, [a, b]) => clamp(x, a, b);
function sunOf(w) {
  if (!w || !/^(star|hole|companion)$/.test(w.kind)) return null; const m = w.starM || w.massSun || 0, base = { title: nameOf(w.title), id: w.id };
  if (w.kind === 'hole' || w.hole) { const v = bound(m || 10, O.DEAD[1].m); return m ? { ...base, sun: { d: 1, m: round3(v) }, told: m, trimmed: Math.abs(v / m - 1) > .02 } : null; }
  const n = w.neutron || w.mate && w.mate.kind === 'neutron' && { massSun: w.mate.massSun, kelvin: w.mate.kelvin, ms: w.mate.ms };
  if (n) { const v = bound(n.massSun || 1.4, O.DEAD[2].m); return { ...base, sun: { d: 2, m: round3(v), k: Math.round(bound(n.kelvin || 6e5, O.DEAD[2].k)), ...(n.ms && { ms: four(clamp(n.ms, 1.3, 12e3)) }) }, told: n.massSun || 1.4, trimmed: false }; }
  const k = w.starK || 0, r = w.starR || (w.radiusKm ? w.radiusKm * 1e3 / 6957e5 : 0) || (w.starL > 0 && k ? Math.sqrt(w.starL) * (5772 / k) ** 2 : 0); if (!m && !(k && r)) return null;
  if (r && r < O.DEAD[3].r[1] && k >= O.DEAD[3].k[0]) { const v = bound(m || .6, O.DEAD[3].m); return { ...base, sun: { d: 3, m: round3(v), k: Math.round(bound(k, O.DEAD[3].k)), r: round3(bound(r, O.DEAD[3].r)) }, told: m || .6, trimmed: false }; }
  // One nobody has weighed: by its light, as dwarfs have it (src/Exoplanet.h).
  const light = r && k ? r * r * (k / 5772) ** 4 : 0, told = m || (light > .033 ? light ** .25 : (light / .23) ** (1 / 2.3)), v = clamp(told, O.LIGHTEST, O.HEAVIEST), sun = { m: round3(v) }; let trimmed = Math.abs(v / told - 1) > .02;
  if (w.id !== 'sun' && k && r) { sun.k = Math.round(clamp(k, 2000, 5e4)); sun.r = round3(clamp(r, .05, 100)); trimmed = trimmed || Math.abs(sun.k / k - 1) > .02 || Math.abs(sun.r / r - 1) > .02; }
  return { ...base, sun, told, trimmed };
}
/// A star of these numbers as it shines today, in a system of this age: star() of orbits.js lets it brighten with the years, and here the light is what has been measured.
function lit(sun, age) {
  const s = { ...sun, age }; if (s.d) return s; const lives = O.star(sun).lives; if (s.age > lives) s.age = +(lives * .95).toPrecision(2); if (s.r) s.r = four(clamp(s.r * s.r / O.star(s).radius, .05, 100)); return s;
}
function swap(q, c) {
  q = S.clean(q); N.settle(q); q = S.clean(q); const years = q.star.age || 4.57, t = S.clean({ ...copy(q), star: lit(c.sun, years) }); N.settle(t); const out = S.clean(t), by = new Map(out.planets.map(p => [p.id, p]));
  return { system: out, years, age: out.star.age || 4.57, rows: q.planets.map(p => { const n = by.get(p.id); return { id: p.id, name: p.n, was: light(q, p), now: n ? light(out, n) : null, from: p.a, to: n ? n.a : null, moons: [p.moons.length, n ? n.moons.length : 0], gone: !n }; }) };
}
const copy = q => JSON.parse(JSON.stringify(q)), light = (q, p) => O.star(q.star).light / p.a ** 2;
function own(q, id) {
  id = String(id).replace(/^my-/, ''); const p = q.planets.find(p => p.id === id || p.moons.some(m => m.id === id)); if (!p) return null; const m = p.moons.find(m => m.id === id), out = { flux: light(q, p), au: p.a, star: copy(q.star), spot: q.place, title: (m || p).n, id };
  return m ? { ...out, moon: true, body: copy(m), home: { ...copy(p), moons: [] } } : { ...out, moon: false, body: copy(p) };
}
function fresh(c, name = '', giant = '') {      // what is too light for a planet and had none gets one to go round: a Neptune in the same light
  if (c.moon && !c.home) c = { ...c, home: { n: giant, m: 17, r: 3.9, a: c.au || 1, water: 0, air: 1000, ring: 0, day: 16, tilt: 28, seed: seedOf(giant), moons: [] } };
   const q = S.clean({ v: 1, name, star: c.star, place: c.spot, planets: [] }); if (!c.moon || !c.home) return q; const got = place(q, { ...c, moon: false, body: c.home }); return got.why ? q : got.system; }

const free = (q, sign) => { const l = new Set(q.planets.flatMap(p => [p.id, ...p.moons.map(m => m.id)])); return () => { for (let i = 1; ; i++) if (!l.has(sign + i)) { l.add(sign + i); return sign + i; } }; };
/// Whoever is there already stays as it was: the copy looks for a place, not they.
const bare = (q, id) => JSON.stringify(q.planets.filter(p => p.id !== id).map(p => ({ ...p, moons: p.moons.filter(m => m.id !== id) })));
function place(q, c) {
  q = S.clean(q); N.settle(q); q = S.clean(q); if (!c.moon) return alone(q, c); const got = round(q, c), off = g => g.why ? 9 : g.light ? Math.abs(Math.log(g.light)) : 0, m = O.moonMass(c.body.r, c.body.rho || 3300); if (off(got) < 1 || m < SMALL) return got;
  const { rho, a, e, w, f, tip, moons, ...b } = copy(c.body), lone = alone(q, { ...c, body: { ...b, m: four(m), r: four(b.r / O.RE), e: 0, day: 0, tilt: 0, ring: 0, moons: [] } }); return off(lone) < off(got) - .5 ? lone : got;      // no planet to go round in a light like that at home: big enough to stand by itself, it does
}
function alone(q, c) {
  if (q.planets.length >= S.MOST) return { why: 'full' }; const s = O.star(q.star), id = free(q, 'p')(), moon = free(q, 'm'), last = { id, field: 'a' };
  const a = clamp(c.flux > 0 ? Math.sqrt(s.light / c.flux) : c.au || 1.8 * Math.max(Math.sqrt(s.light), ...q.planets.map(p => p.a)), ...S.LIMITS.a), body = { ...copy(c.body), id, a: four(a), moons: c.body.moons.map(m => ({ ...copy(m), id: moon() })) };
  for (const o of [{ last, tight: [id], room: 10 }, { last }]) {      // first with room enough for billions of years, then wherever it does not meet its neighbours
    const t = S.clean({ ...copy(q), planets: [...copy(q.planets), body] }), was = bare(t, id), notes = N.settle(t, o), out = S.clean(t), p = out.planets.find(p => p.id === id); if (p && bare(t, id) === was && !O.check(out).some(f => f.moon === undefined && /burnt|cross|close/.test(f.what) && (out.planets[f.at] === p || out.planets[f.with] === p))) return { system: out, id, host: null, light: c.flux > 0 ? light(out, p) / c.flux : null, trimmed: c.trimmed || Math.abs(p.m / body.m - 1) > .03 || Math.abs(p.r / body.r - 1) > .03, notes: notes.filter(n => n.id === id || p.moons.some(m => m.id === n.id)) };
  }
  return { why: 'room' };
}
function round(q, c) {      // to the planet whose light is nearest to that at home and that can hold it
  const id = free(q, 'm')(), last = { id, field: 'a' }, far = p => c.flux > 0 ? Math.abs(Math.log(light(q, p) / c.flux)) : 0;
  for (const host of [...q.planets].filter(p => p.moons.length < S.MOONS).sort((a, b) => far(a) - far(b))) {
    const t = S.clean({ ...copy(q), planets: copy(q.planets).map(p => p.id === host.id ? { ...p, moons: [...p.moons, { ...copy(c.body), id }] } : p) }), was = bare(t, id), notes = N.settle(t, { last }), out = S.clean(t), p = out.planets.find(p => p.id === host.id), m = p && p.moons.find(m => m.id === id);
    if (m && bare(t, id) === was && Math.abs(m.r / c.body.r - 1) < .02) return { system: out, id, host: p, light: c.flux > 0 ? light(out, p) / c.flux : null, notes: notes.filter(n => n.id === id) };
  }
  return { why: 'host' };
}
const out = { from, own, fresh, place, star: sunOf, swap, lit };
root.GenesisCopy = out; if (typeof module !== 'undefined') module.exports = out;
})(typeof self !== 'undefined' ? self : globalThis);
