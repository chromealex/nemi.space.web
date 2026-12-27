// A star that carries its planets away: the engine at it, the way, and what is left on arrival (docs/star-voyage.md). Only numbers, no page.
//
//   GenesisVoyage.push(star, by)        {a, burn}: m/s2, and the share of the star thrown out in 10^6 years; by: 'mirror' | 'jet', star: of a system
//   GenesisVoyage.GOALS                 where to: 'near' the next star, 'bh1' Gaia BH1, 'sgra' round the hole in the middle of the Galaxy, 'sling' past a pair of holes there and out of the Galaxy
//   GenesisVoyage.plan(system, {by, to, near})   {ok, why, years, ly, top, burnt, lost: [ids], ...}: years in 10^9, ly light years, top km/s; near: au from the pair of holes, for 'sling'
//   GenesisVoyage.at(plan, u)           u 0..1 of the way: {years, ly, kms, place}
//   GenesisVoyage.arrive(system, plan)  the system at the end, a copy
//   GenesisVoyage.works(star, by)       what stands at the star, for view.collectors of the scene
//
// Known laws and published engines, numbers of the way right to a factor of two. The Galaxy is a flat curve of 230 km/s; what the goal itself does meanwhile is left out.
(root => {
'use strict';
const O = root.GenesisOrbits || require('./orbits.js'), W = root.GenesisUniverse || require('./universe.js'), F = root.GenesisFates || require('./fates.js');
const LSUN = 3.828e26, MSUN = 1.98841e30, C = 299792458, MYR = 3.15576e13, LYM = 9.4607e15, PCLY = 3.261564, ROUND = 230, GAU = 887.13;      // GAU: G in au (km/s)^2 / Sun
const copy = q => JSON.parse(JSON.stringify(q)), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), age = (q, s) => Math.min(q.star.age || 4.57, s.lives);

// ---- engines --------------------------------------------------------------------------------------------------------------
// Mirror (Shkadov 1987): sheets that hang on the light itself on one side of the star, COVER of its whole sky. The rest of the light goes out free, what they catch goes out as one beam past the
// star: the push is COVER (2 - COVER) of L / c. The caps leave the plane of the planets free, so the day there stays as it was.
// Jet (Caplan 2019, Acta Astronautica 165, 96): the light lifts matter off the star, which is burnt and thrown out at .004 c. For the Sun 1e-9 m/s2; lifting goes as L R / M, the push of it on the star as L R / M^2.
const COVER = .45, EXHAUST = .004 * C, JET = 1e-9, MOST = .3;      // MOST: no more than this share of the star is thrown out, or it is another star
function push(q, by) {
  const s = O.star(q); if (s.dead) return null; if (by === 'jet') { const a = JET * s.light * s.radius / s.mass ** 2; return { a, burn: a / EXHAUST * MYR }; }
  return { a: COVER * (2 - COVER) * s.light * LSUN / (C * s.mass * MSUN), burn: 0 };
}
/// As StarWork.h finds it for a people like ours: silvered glass that hangs on light where it bears the heat. Closer to a faint star, farther from a bright one.
const works = (q, by) => { const s = O.star(q); return { bears: 2, way: 1, stuff: by === 'jet' ? 5 : 4, grams: .8, au: +(Math.max(.035 * Math.sqrt(s.light), 5 * s.radius * O.SUN / O.AU)).toPrecision(3), piece: 5e7, push: 1, cover: COVER, most: COVER, kelvin: 500, seed: 7, one: true, jet: by === 'jet' ? 1 : 0 }; };

// ---- where to ----------------------------------------------------------------------------------------------------------------
const HOLES = { bh1: { sun: 9.62, au: 2000 }, sgra: { sun: 4.297e6, au: 1000 } };      // GRAVITY 2023; El-Badry et al. 2023. au: how near the system comes to stand, as W.LIST has it
const SECOND = 1e5;      // Suns: the other hole of the pair. Nobody has seen one there, orbits of the stars leave room only for a lighter one: the panel says so
const GOALS = ['near', 'bh1', 'sgra', 'sling'], BULGE = .3;
/// A planet stays with its star round a mass of `sun` Suns at r au when its orbit is within .49 of the Hill radius (Domingos et al. 2006, MNRAS 373, 1227). Past it, once: within half of the
/// radius at which their pulls are equal in the tide, an estimate.
const leash = (s, sun, r, past) => r * (past ? .5 * Math.cbrt(s.mass / sun) : .49 * Math.cbrt(s.mass / (3 * sun))), keeps = (s, sun, r, past) => p => p.lost || p.a * (1 + (p.e || 0)) < leash(s, sun, r, past);
const strays = (q, s, sun, r, past) => q.planets.filter(p => !keeps(s, sun, r, past)(p)).map(p => p.id);
/// Average speed of a star thrown out by a pair of holes r au apart (Yu & Tremaine 2003, ApJ 599, 1129), km/s, and what is left of it R kpc from the middle.
const thrown = r => Math.sqrt(3.2 * GAU * HOLES.sgra.sun * SECOND / (HOLES.sgra.sun + SECOND) / r), climbed = (v, R) => Math.sqrt(Math.max(0, v * v - 2 * ROUND ** 2 * Math.log(Math.max(R, BULGE) / BULGE)));
/// Nearer than this the hole pulls the star itself apart, au.
const rent = (s, sun) => s.radius * O.SUN / O.AU * Math.cbrt(sun / s.mass);
const inside = m => Math.hypot(m.x, m.y) < W.RIM + 3 && Math.abs(m.z) < 20;

function plan(q, { by = 'mirror', to = 'near', near = 550 } = {}) {
  const s = O.star(q.star), e = push(q.star, by), from = W.map(q.place), here = W.of(q.place), o = { ok: false, by, to, from, near, lost: [], burnt: 0, top: 0 }; if (!e) return { ...o, why: 'dead' };
  const middle = to === 'sgra' || to === 'sling'; if (to !== 'near' && !inside(from)) return { ...o, why: 'outside' }; if (q.place && q.place.k === to || middle && q.place && q.place.k === 'sgra' && to === 'sgra') return { ...o, why: 'here' }; if (to === 'near' && here.dense === 0) return { ...o, why: 'alone' };
  const end = to === 'near' ? from : W.map({ k: to === 'bh1' ? 'bh1' : 'sgra' }), ly = to === 'near' ? .554 / Math.cbrt(here.dense || W.NEAR) * PCLY : Math.hypot(end.x - from.x, end.y - from.y, end.z - from.z) * 1e3 * PCLY, D = ly * LYM;
  // The next star is only passed by, and the pair of holes too. Elsewhere it brakes from half way; the jet stops when it has burnt what may be burnt.
  const brakes = to === 'near' || to === 'sling' ? 1 : 2, most = e.burn ? -EXHAUST * Math.log(1 - MOST) / brakes : Infinity, top = Math.min(Math.sqrt(2 * e.a * D / brakes), most), up = top / e.a; let t = up * brakes + Math.max(0, D - brakes * top * up / 2) / top;
  // Round the Galaxy a weak push does not add up along a line: it only makes the circle slowly narrower or wider, dR/dt = a R / v.
  const R = m => Math.max(BULGE, Math.hypot(m.x, m.y)), wind = Math.max(Math.abs(Math.log(R(from) / R(end))), to === 'bh1' ? ly / PCLY / 1e3 / R(from) : 0) * ROUND * 1e3 / e.a, spiral = !e.burn && wind > t; if (spiral) t = wind;
  Object.assign(o, { ly, spiral, years: t / MYR / 1e3, top: (spiral ? D / t : top) / 1e3, burnt: e.burn ? 1 - Math.exp(-brakes * top / EXHAUST) : 0, a: e.a, up: up / t, brakes, end }); const after = { mass: s.mass * (1 - o.burnt) }, wide = { planets: q.planets.map(p => ({ ...p, a: p.a / (1 - o.burnt) })) };
  if (to === 'sgra') { o.lost = strays(wide, after, HOLES.sgra.sun, HOLES.sgra.au); Object.assign(o, hover(HOLES.sgra.sun, HOLES.sgra.au)); }
  if (to === 'sling') {
    o.lost = strays(wide, after, HOLES.sgra.sun, near, true); o.kick = thrown(near); const out = W.map({ k: 'above' }), far = Math.hypot(out.x, out.y, out.z), v = climbed(o.kick, far); o.out = out; o.flies = v > 50; o.left = v; o.first = o.years;
    if (o.flies) { let sum = 0; for (let i = 0; i < 40; i++) sum += far / 40 / climbed(o.kick, far * (i + .5) / 40); o.years += sum * 3.0857e16 / MYR / 1e3; o.ly += far * 1e3 * PCLY; }
    if (rent(s, HOLES.sgra.sun) > near) return { ...o, why: 'torn' }; if (!o.flies) return { ...o, why: 'slow' };
  }
  if (age(q, s) + o.years > s.lives) return { ...o, why: 'old', lives: s.lives - age(q, s) }; return { ...o, ok: true };
}
/// On a round orbit r au from a hole that does not turn: km/s, years of a round, and how many times slower the clocks go. Nearer than three radii of the horizon no orbit holds: there it is 1.41 times.
function hover(sun, r) { const rs = 1.97412e-8 * sun; return { round: Math.sqrt(GAU * sun / r), turn: Math.sqrt(r ** 3 / sun), slow: 1 / Math.sqrt(1 - 1.5 * rs / Math.max(r, 3 * rs)) }; }
const mix = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u });
/// The share of the way behind it at the share u of the time.
function gone(p, u) { if (p.spiral) return u; const b = p.brakes, w = clamp(p.up, 0, 1 / b), all = 1 - b * w / 2, f = u < w ? u * u / (2 * w) : u < 1 - (b - 1) * w || b === 1 ? w / 2 + (u - w) : all - (1 - u) ** 2 / (2 * w); return clamp(f / all, 0, 1); }
function at(p, u) {
  u = clamp(u, 0, 1); const years = p.years * u, far = p.first ? p.first / p.years : 1; if (p.to === 'near' || !p.end) return { years, ly: (p.ly || 0) * (p.end ? gone(p, u) : 0), kms: 0, place: null };
  if (u <= far) { const g = gone(p, Math.min(1, u / far)), first = p.out ? p.ly - Math.hypot(p.out.x, p.out.y, p.out.z) * 1e3 * PCLY : p.ly; return { years, ly: first * g, place: u === 1 ? { k: p.to } : mix(p.from, p.end, g) }; }
  const g = (u - far) / (1 - far), out = Math.hypot(p.out.x, p.out.y, p.out.z) * 1e3 * PCLY; return { years, ly: p.ly - out + out * g, place: u === 1 ? { k: 'above' } : mix(p.end, p.out, g) };
}
/// Matter thrown out makes the star lighter, slowly, so the orbits widen as its mass goes down. Whoever went astray goes on alone.
function arrive(q, p) {
  const o = copy(q), s = O.star(q.star); if (!p.ok) return o; o.star.age = +(age(q, s) + p.years).toPrecision(6); if (p.burnt) { o.star.m = +(s.mass * (1 - p.burnt)).toPrecision(4); delete o.star.k; delete o.star.r; for (const b of o.planets) if (!b.lost) b.a = +(b.a / (1 - p.burnt)).toPrecision(5); }
  const w = at(p, 1).place; if (w) o.place = w; stray(o, p.lost); return o;
}
function stray(o, lost) { for (const b of o.planets) if (lost.includes(b.id)) { const was = b.a; F.forget(b); b.since = o.star.age || 4.57; b.lost = 3; b.a0 = was; if (b.e) b.e0 = b.e; b.v = 1.5; b.e = 0; } }

const out = { GOALS, HOLES, SECOND, COVER, MOST, push, works, plan, at, arrive, rent, hover, thrown, climbed, leash };
root.GenesisVoyage = out; if (typeof module !== 'undefined') module.exports = out;
})(typeof self !== 'undefined' ? self : globalThis);
