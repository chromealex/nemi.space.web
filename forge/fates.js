// How a planet of a system somebody has put together can be lost: torn by the tides of its star, swallowed, carried away, or set free when the star explodes.
// Only numbers, no page (docs/own-system.md). The laws are the same for any middle: a star, a white dwarf, a neutron star, a black hole.
//
//   GenesisFates.of(system, planet)          {state: 'holds' | 'torn' | 'eaten' | 'gone', by: 'fast' | 'galaxy' | 'stars', ...}, what becomes of it where it is now
//   GenesisFates.stretch(system, planet)     {a, b, c, x}: half axes against its mean radius, a towards the star; x: the pull of the tide against the most a body can bear
//   GenesisFates.edge(system), stays(system, au)   au where the Galaxy takes over; 10^9 years until passing stars have pulled away a planet so far out
//   GenesisFates.launch(planet, k)           the planet starts from where it is with k times the speed of a round orbit; its orbit follows
//   GenesisFates.nova(system)                {t, before, left, d, bright} of a star heavy enough to explode, or null
//   GenesisFates.explode(system)             {system, gone, eaten}: the same system a moment after
//   GenesisFates.fates(system, {from, to})   [{id, t, body, kind: 'torn' | 'gone' | 'eaten' | 'nova', by, why, left}] in the order of time; t: 10^9 years after the birth of the star
//   GenesisFates.wreck(system, planet)       what is left of a torn one, for the scene: {au, half, span, days, heat}
//   GenesisFates.mark(system, planet, was, moon)   after a hand has moved it: a body that cannot stay where it was put is lost, one that can is whole again
//   GenesisFates.heed(system)                what is lost at the age the star has now; before the loss the body goes on along its old orbit
//
// A body that somebody has put where it cannot stay keeps a few numbers (OWN of system.js): since, the age of the star when it was done, 10^9 years; lost: 1 torn, 2 swallowed, 3 gone;
// a0, e0, v0: its orbit before (in a, e, v while it is lost; while the star is younger than `since` the two have changed places). A moon has the same, from its planet.
(root => {
'use strict';
const O = root.GenesisOrbits || require('./orbits.js'), W = root.GenesisUniverse || require('./universe.js');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = 2 * Math.PI, LY = 63241.08, FREE = Math.SQRT2;

// ---- too near ---------------------------------------------------------------------------------------------------------
// The shape of a body that flows and always turns the same side to a heavy neighbour: Roche's ellipsoids, solved from the equations of Chandrasekhar 1969 (Ellipsoidal Figures of
// Equilibrium, ch. 8). x is M / (pi rho d^3) against the largest it can be, .0901: beyond that no shape holds. Rows: x, then the three half axes against the mean radius.
const SHAPES = [[0, 1, 1, 1], [.0296, 1.0059, .9983, .9958], [.0884, 1.018, .9947, .9875], [.1466, 1.0307, .9909, .9791], [.2892, 1.0647, .9802, .9582], [.4257, 1.1026, .9678, .9372], [.5537, 1.1449, .9536, .9159], [.6708, 1.1926, .9375, .8944],
  [.7743, 1.2465, .9194, .8726], [.8615, 1.308, .8993, .8502], [.9297, 1.3786, .8769, .8272], [.9761, 1.4605, .8523, .8033], [.9925, 1.5163, .8364, .7885], [1, 1.594, .8153, .7694]];
const near = p => p.a * (1 - (p.e || 0)), body = s => s.radius * O.SUN / O.AU;
/// Where the middle swallows whatever comes: the face of a star, the last orbit round a hole that does not turn.
const mouth = s => s.dead === 'hole' ? 3 * body(s) : body(s);
function stretch(q, p) {
  const s = O.star(q.star), x = clamp((O.torn(p, s) / near(p)) ** 3, 0, 1); let i = 0; while (i < SHAPES.length - 2 && SHAPES[i + 1][0] < x) i++;
  const m = SHAPES[i], n = SHAPES[i + 1], t = (x - m[0]) / (n[0] - m[0]), at = k => m[k] + (n[k] - m[k]) * t; return { a: at(1), b: at(2), c: at(3), x };
}

// ---- too far ----------------------------------------------------------------------------------------------------------
/// The Galaxy pulls the near side of a wide orbit more than the far one: beyond (G M / 2 W^2)^(1/3) it wins, 1.4 parsecs for the Sun; W: the turning of the Galaxy there, 230 km/s
/// at any distance (Jiang & Tremaine 2010, MNRAS 401, 977). In other galaxies nobody has measured it for this place: as at the Sun. Between the galaxies nothing pulls.
function edge(q) {
  const s = O.star(q.star), w = W.of(q.place); if (w.dense === 0) return Infinity; const own = !q.place || !w.gal && w.key !== 'lmc', at = own ? W.map(q.place) : { x: 0, y: -8.15 }, r = Math.max(.1, Math.hypot(at.x, at.y));
  return Math.cbrt(4.30091e-3 * s.mass / (2 * (230 / (r * 1000)) ** 2)) * 206264.8;
}
/// Stars that pass by give a wide orbit a small push each, until it is open: Binney & Tremaine 2008, Galactic Dynamics, eq. 8.59, with stars of mean square .5 Suns.
function stays(q, a) {
  const w = W.of(q.place), n = w.dense == null ? W.NEAR : w.dense; if (!(n > 0)) return Infinity; return 7.5 * O.star(q.star).mass * (Math.max(w.speed, .5) / 40) * (.1 / n) * (1e4 / a);
}

/// What becomes of a planet on the orbit it has now.
function of(q, p) {
  const s = O.star(q.star), d = near(p), far = p.a * (1 + (p.e || 0));
  if (p.v >= FREE) return { state: 'gone', by: 'fast', kms: 29.7847 * Math.sqrt(s.mass / p.a), k: p.v };
  if (d < mouth(s)) return { state: 'eaten', by: s.dead || 'star' }; if (d < O.torn(p, s)) return { state: 'torn', limit: O.torn(p, s) };
  const e = far > 50 ? edge(q) : Infinity; if (far > e) return { state: 'gone', by: 'galaxy', limit: e };
  const left = far > 50 ? stays(q, p.a) : Infinity; return { state: 'holds', ...(left < 2e4 && { left, by: 'stars' }) };
}
const doomed = (q, p) => of(q, p).state !== 'holds';
/// A moon and its planet: Roche's limit there, and where the star takes it away. One rule for every pair.
const moonOf = (q, p, m) => m.a * (1 - (m.e || 0)) < O.roche(p, m.rho) ? { state: 'torn', limit: O.roche(p, m.rho) } : m.a * (1 + (m.e || 0)) > O.leash(p, O.star(q.star).mass) ? { state: 'gone', by: 'star', limit: O.leash(p, O.star(q.star).mass) } : { state: 'holds' };
const state = (q, p, m) => m ? moonOf(q, p, m) : of(q, p), CODE = { torn: 1, eaten: 2, gone: 3 }, KEEPS = ['a', 'e', 'v'];
const forget = b => { for (const k of ['since', 'lost', 'a0', 'e0', 'v0']) delete b[k]; return b; }, trade = b => { for (const k of KEEPS) { const x = b[k]; if (b[k + '0'] === undefined) delete b[k]; else b[k] = b[k + '0']; if (x) b[k + '0'] = x; else delete b[k + '0']; } b.e = b.e || 0; return b; };
const now = q => { const s = O.star(q.star); return Math.min(q.star.age || 4.57, s.lives); };
function mark(q, p, was, m) {
  const b = m || p, f = state(q, p, m), had = KEEPS.map(k => b[k + '0']); forget(b); if (f.state === 'holds') return b; b.since = +now(q).toPrecision(6); b.lost = CODE[f.state];
  if (was && !was.lost) for (const k of KEEPS) { if (was[k]) b[k + '0'] = was[k]; } else KEEPS.forEach((k, i) => { if (had[i] !== undefined) b[k + '0'] = had[i]; }); return b;
}
/// at: another age than today's, 10^9 years; heed(q) afterwards brings back what was there.
function heed(q, at) {
  const t = (at ?? now(q)) * (1 + 1e-5), one = (p, m) => { const b = m || p; if (b.since === undefined) { if (b.lost || b.a0) forget(b); return; }
    if (t < b.since && b.a0) { if (b.lost) trade(b); delete b.lost; } else { if (!b.lost && b.a0) trade(b); const f = state(q, p, m); if (f.state === 'holds') forget(b); else b.lost = CODE[f.state]; } };
  for (const p of q.planets) { one(p); for (const m of p.moons || []) one(p, m); } return q;
}
/// The body on the orbit it had before its loss, a copy; itself when it is not lost or never had another.
const whole = b => { if (!b.lost || !b.a0) return b; const o = trade({ ...b }); delete o.lost; return o; };
/// The system before any of its losses, for the scale of ages: whatever has an orbit of before is on it again. The same system when nothing can come back.
function before(q) {
  const back = b => b.lost && b.a0; if (!q.planets.some(p => back(p) || (p.moons || []).some(back))) return q;
  return { ...q, planets: q.planets.map(p => ({ ...whole(p), moons: (p.moons || []).map(whole) })) };
}
/// The planets that are a ring of pieces at the age t, on the orbits where they were torn.
const wrecked = (q, t) => q.planets.filter(p => p.since !== undefined && p.since <= t * (1 + 1e-5)).map(p => !p.lost && p.a0 ? trade({ ...p }) : p).filter(p => of(q, p).state === 'torn');
/// k: the speed against that of a round orbit there. Below 1 the planet falls inwards first, above it rises; from the root of two nothing holds it.
function launch(p, k) {
  const v = p.v || Math.sqrt(1 + (p.e || 0)), r = p.v >= FREE ? p.a : p.a * (2 - v * v); p.v = +k.toFixed(3); p.a = r; p.e = 0; if (k >= FREE) return p;
  p.e = +Math.min(.9, Math.abs(k * k - 1)).toFixed(3); p.a = +(r / (k > 1 ? 1 - p.e : 1 + p.e)).toPrecision(5); p.v = +Math.sqrt(k > 1 ? 1 + p.e : 1 - p.e).toFixed(4); if (k < 1) { p.w = (p.w + Math.PI) % TAU; p.f = Math.PI; } else p.f = 0; if (!p.e) delete p.v; return p;
}

// ---- the star explodes ----------------------------------------------------------------------------------------------------
// A star of eight Suns and more ends so. Its wind has taken a part before; up to some twenty Suns a neutron star of 1.4 is left, heavier ones fall into a hole almost whole, and it may
// hardly be seen (Mandel & Mueller 2020, arXiv 2006.08360; the shares of the wind as in world/lives.js). Before it, the star has swelled to some four au and swallowed what went there.
// The kick a neutron star gets at its birth is left out: with it hardly any planet would stay.
const SWELLS = 4;
function nova(q) {
  const s = O.star(q.star); if (s.dead || s.mass < 8) return null; const hole = s.mass >= 20, before = s.mass * (hole ? .6 : .8), left = hole ? Math.max(3, .9 * before) : 1.4; return { t: +(s.lives * 1.1).toPrecision(4), before, left, d: hole ? 1 : 2, bright: !hole };
}
/// The star loses the mass in a moment, the planet keeps its place and its speed. On a round orbit it goes free when more than half is lost.
function shed(p, M, left) {
  const e = p.e || 0; let E = p.f || 0; for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - (p.f || 0)) / (1 - e * Math.cos(E)); const r = p.a * (1 - e * Math.cos(E)), mu = M / left, k2 = mu * (2 - r / p.a), o = forget({ ...p }); delete o.v;
  if (k2 >= 2) return { ...o, a: +r.toPrecision(5), e: 0, f: (Math.atan2(Math.sqrt(1 - e * e) * Math.sin(E), Math.cos(E) - e) + TAU) % TAU, v: +Math.sqrt(k2).toFixed(3) };
  const a = r / (2 - k2), h2 = mu * p.a * (1 - e * e), e2 = Math.sqrt(Math.max(0, 1 - h2 / a)), th = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(E), Math.cos(E) - e), rv = Math.sin(E) * e * Math.sqrt(p.a * mu);      // rv: r times the speed outwards, in units of the new mass
  const c = clamp((1 - r / a) / (e2 || 1), -1, 1), E2 = rv >= 0 ? Math.acos(c) : TAU - Math.acos(c), th2 = Math.atan2(Math.sqrt(1 - e2 * e2) * Math.sin(E2), Math.cos(E2) - e2); return { ...o, a: +a.toPrecision(5), e: +Math.min(.9, e2).toFixed(4), w: (((p.w || 0) + th - th2) % TAU + TAU) % TAU, f: ((E2 - e2 * Math.sin(E2)) % TAU + TAU) % TAU };
}
function explode(q) {
  const n = nova(q); if (!n) return null; const wide = O.star(q.star).mass / n.before, out = JSON.parse(JSON.stringify(q)), gone = [], eaten = [];
  out.star = { m: +n.left.toPrecision(3), d: n.d, age: n.t, ...(n.d === 2 && { k: 2e6, ms: 30 }) };
  out.planets = out.planets.flatMap(p => { if (near(p) < SWELLS || doomed(q, p)) { if (!p.lost) eaten.push(p.id); return []; } const o = shed({ ...p, a: p.a * wide }, n.before, n.left); if (doomed(out, o)) { gone.push(p.id); o.since = n.t; o.lost = 3; } return [o]; });
  return { system: out, gone, eaten, ...n };
}

// ---- all of it on the scale of time -----------------------------------------------------------------------------------------
const say = (t, v) => root.T ? root.T(t, v) : t.replace(/\{(\w+)\}/g, (_, k) => v && v[k] !== undefined ? v[k] : k);
const WHY = {
  ring: 'Ближняя сторона падает на планету сильнее дальней: приливы разорвали спутник', led: 'Так далеко от планеты звезда тянет сильнее и увела спутник',
  torn: 'Ближняя сторона падает на звезду сильнее дальней: приливы разорвали планету', eaten: 'Она упала на звезду', hole: 'Она упала в чёрную дыру', fast: 'Она быстрее, чем нужно, чтобы звезда её удержала',
  galaxy: 'Так далеко притяжение Галактики сильнее притяжения звезды', stars: 'Соседние звёзды, пролетая мимо, понемногу утянули её', nova: 'Топливо кончилось, ядро звезды рухнуло', shed: 'Звезда взорвалась и потеряла больше половины массы: держать планету стало нечем', swell: 'Перед взрывом звезда раздулась и поглотила её' };
function fates(q, { from = 0, to = Infinity } = {}) {
  const out = [], star = 'star', n = nova(q), end = n ? n.t : Infinity, put = (body, kind, t, why, more) => { t = Math.max(t, from); if (t <= to) out.push({ id: kind + '-' + body, t, body, kind, by: star, why: say(WHY[why]), ...more }); };
  const lost = new Set();
  for (const p of q.planets) {
    const f = of(q, p.since !== undefined && !p.lost && p.a0 ? trade({ ...p }) : p), t0 = p.since ?? now(q); let t = Infinity;      // before its loss it goes along its old orbit
    if (f.state === 'torn') put(p.id, 'torn', t = t0, 'torn', { left: 'ring' }); else if (f.state === 'eaten') put(p.id, 'eaten', t = t0, f.by === 'hole' ? 'hole' : 'eaten'); else if (f.state === 'gone') put(p.id, 'gone', t = t0, f.by, f.by === 'galaxy' ? { by: 'galaxy' } : {});
    else if (f.left !== undefined && (t = (p.since ?? Math.max(from, 0)) + f.left) < Math.min(end, 14)) put(p.id, 'gone', t, 'stars', { by: 'stars' }); if (t < end) lost.add(p.id);
    for (const m of p.moons || []) { if (m.since === undefined) continue; const f = moonOf(q, p, !m.lost && m.a0 ? trade({ ...m }) : m); if (f.state !== 'holds' && m.since < t) put(m.id, f.state, m.since, f.state === 'torn' ? 'ring' : 'led', { by: f.state === 'torn' ? p.id : star, ...(f.state === 'torn' && { left: 'ring' }) }); }
  }
  if (n && end >= from) {
    const b = explode(q); put(star, 'nova', end, 'nova', { left: n.d === 1 ? 'hole' : 'neutron' });
    for (const id of b.eaten) if (!lost.has(id)) put(id, 'eaten', end * .999, 'swell'); for (const id of b.gone) if (!lost.has(id)) put(id, 'gone', end, 'shed');
  }
  return out.sort((a, b) => a.t - b.t || (b.kind === 'nova') - (a.kind === 'nova'));
}

/// The stream a torn planet leaves (Rees 1988, Nature 333, 523, for its spread): parts nearer to the star go round faster, so the pieces draw out into a ring in some (M / m)^(1/3) turns. Near a dead
/// star the inner ones fall on and are heated by their own fall; round a living one the ring glows from its light and from the blows of its pieces.
function wreck(q, p) {
  const s = O.star(q.star), m = p.m * O.EARTH, a = Math.max(near(p), mouth(s) * 1.5), half = clamp(Math.cbrt(m / s.mass) * 3, .012, .2), days = O.period(a, s.mass);
  return { au: a, half, span: 1 / (3 * half), days, inner: s.dead ? Math.max(mouth(s) / a, .02) : clamp(1.3 * body(s) / a, .1, .97), falls: s.dead ? 1 : 0, km: 2 * Math.PI * a * O.AU, seed: p.seed || 1, lean: p.tip || 0, node: p.tip ? O.node(p) : 0, tone: O.made(p.m, p.r) };
}
// ---- in words -----------------------------------------------------------------------------------------------------------------
/// What stands on the panel: lines [text, numbers]; d a distance in au, t years in 10^9, k km/s, n a share. forge.js writes the numbers out.
function story(q, p, m) {
  const b = m || p, s = O.star(q.star), l = [];
  if (b.since !== undefined && !b.lost) { l.push(['Пока {name} на прежней орбите. Когда звезде будет {t}, всё изменится', { t: b.since }]); return l; }
  if (m) { if (p.lost && p.lost < 3) return [['Погиб вместе с планетой']]; if (m.lost === 1) l.push([WHY.ring]); if (m.lost === 3) l.push([WHY.led]); return l; }
  const f = of(q, p);
  if (f.state === 'torn') l.push([WHY.torn], [s.dead ? 'Обломки растянулись в раскалённое кольцо, часть их падает вниз' : 'Обломки растянулись в раскалённое кольцо'], ['Целой она останется не ближе {d}', { d: f.limit }]);
  if (f.state === 'eaten') l.push([f.by === 'hole' ? 'Она упала в чёрную дыру' : 'Она упала на звезду'], ['Целой она останется не ближе {d}', { d: O.torn(p, s) }]);
  if (f.state === 'gone') {
    l.push(f.by === 'fast' ? ['Чтобы уйти от звезды навсегда, здесь хватает {k} км/с. Она летит быстрее: {v} км/с', { k: speed(q, p, FREE), v: speed(q, p, p.v) }] : [WHY.galaxy]); if (f.by === 'galaxy') l.push(['Граница здесь в {d}', { d: f.limit }]);
    l.push(['Теперь это планета-бродяга без своей звезды. Вокруг темно'], ...(O.made(p.m, p.r) === 'gas' ? [] : [['Моря покрылись льдом, а воздух замёрз и лёг снегом']]));
  }
  if (f.state === 'holds') { const x = stretch(q, p), n = 100 * (x.a / x.c - 1); if (n >= 1) l.push(['Звезда вытягивает её: к звезде она на {n} % длиннее, чем от полюса к полюсу', { n }]); if (f.left !== undefined && f.left < 14) l.push(['Соседние звёзды, пролетая мимо, отнимут её примерно через {t}', { t: f.left }]); }
  return l;
}
const speed = (q, p, k) => 29.7847 * Math.sqrt(O.star(q.star).mass / (p.v >= FREE ? p.a : p.a * (1 - (p.e || 0)))) * k, pace = p => p.v || Math.sqrt(1 + (p.e || 0));
/// Back on the orbit it had before.
const restore = b => { if (b.lost && b.a0) trade(b); return forget(b); };
/// The way of one that flies off, for the show: how far it is and which way, u 0..1 of the show; an open orbit from the place where it started.
function flight(p, u) {
  const r0 = p.v >= FREE ? p.a : p.a0 || p.a, e = Math.max(1.02, (p.v || 1.5) ** 2 - 1), r = r0 * Math.exp(6.5 * u ** 1.6), turn = Math.acos(clamp((r0 * (1 + e) / r - 1) / e, -1, 1)); return { au: r, phase: ((p.f || 0) + turn) % TAU, apsis: p.w || 0 };
}
const out = { FREE, LY, story, speed, pace, restore, flight, CODE, SHAPES, of, moonOf, state, doomed, heed, whole, before, wrecked, forget, stretch, edge, stays, mark, launch, nova, shed, explode, fates, wreck, mouth, now };
root.GenesisFates = out; if (typeof module !== 'undefined') module.exports = out;
})(typeof self !== 'undefined' ? self : globalThis);
