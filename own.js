// Whose world it is (src/Own.h). A planet with its air, sea and beasts is one for all; whoever thinks on it is each visitor's own, and the same at every visit.
//
//   GenesisOwn.who              // a word made up once for this browser and kept in it; it says nothing of the visitor and is sent nowhere
//   GenesisOwn.numbers(planet)  // the numbers of a planet (systems.json, worlds.json) as this visitor meets it
//   GenesisOwn.asked(planet)    // {k, year}: the visitor has put a people on this planet with the slider of its development (epochs.js), the k-th throw of the dice, and sees it in that year; null: nobody was asked for
//   GenesisOwn.ask(planet, {k, year})   // the same, to be kept; a planet that is too young for a mind counts as four billion years old for its people
//   GenesisOwn.guest(planet, k) // the numbers with the k-th people that could have come there
//   GenesisOwn.far(row, gas)    // the same for a planet of the invented systems without beasts to be seen, whose people the scene does not show: under the ice, or in the clouds of a gas planet
//                               // (make.world of docs/peoples.md). row: {star, planet, body} of systems.json; gas, of a gas planet: level() of world/gas.js and `seeds`, whether a world with life goes
//                               // round the same star. null: a moon, or nobody can live there
//
// ?who=<word> in the address shows the planet as somebody else meets it, and keeps nothing.
(() => {
'use strict';
const KEY = 'genesis-own', FORM = /^[\w-]{1,40}$/, asked = new URLSearchParams(location.search).get('who');
const made = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
let who = FORM.test(asked || '') ? asked : '';
if (!who) { try { who = localStorage.getItem(KEY) || ''; } catch (e) { /* a closed storage: a word for this visit */ } if (!FORM.test(who)) { who = made(); try { localStorage.setItem(KEY, who); } catch (e) { /* the same */ } } }
// ?treefolk in the address: peoples have bodies put together from parts (docs/people-parts.md), until they are the usual ones.
const parts = new URLSearchParams(location.search).has('treefolk') ? { treefolk: true, assembled: true } : {};
// A planet of a film and one with a folk drawn for it keep those they have.
const free = n => !!n && n.stage === 'animals' && !n.folk && !n.small && !n.homes && !n.hive && !n.cast;
const meets = (n, word) => ({ ...n, who: word, upright: true, strange: true, lives: true, ...parts }), OLD = 4;      // kOldEnough of src/Kindred.h
// GIVEN(invited): whoever is asked for has had the time and the air a mind needs, 21 % of oxygen as on the Earth, where the numbers of the planet give less: its air is not measured, this is the best case.
const guest = (n, k) => { const o = meets(n, k ? who + '-' + k : who), m = n.make, e = m && m.env; return !m || m.ageGyr >= OLD && !(e && e[2] < 210) ? o : { ...o, make: { ...m, ageGyr: Math.max(OLD, m.ageGyr || OLD), ...e && { env: e.map((v, i) => i === 2 ? Math.max(210, v) : v) } } }; };
// Whom the visitor has put on planets where the model has nobody, or of which it says nothing because they are real: {seed of the planet: {k, year}}.
const GUESTS = 'genesis-guests', most = 200; let guests = {}; if (!asked) try { guests = JSON.parse(localStorage.getItem(GUESTS) || '{}') || {}; } catch (e) { guests = {}; }
const invited = n => free(n) && guests[n.seed] || null;
function ask(n, q) { if (!free(n)) return; delete guests[n.seed]; if (q) guests[n.seed] = q; for (const k of Object.keys(guests).slice(0, -most)) delete guests[k]; if (!asked) try { localStorage.setItem(GUESTS, JSON.stringify(guests)); } catch (e) { /* a closed storage: for this visit */ } }
const numbers = n => { const q = invited(n); return q ? guest(n, q.k) : free(n) ? meets(n, who) : n; };
const seed = s => { let a = 2166136261; for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 16777619); return a >>> 0; };
// The sea of the Earth is 2.72 km deep if spread evenly. Under -5 C the ice over it is thick enough for a roof.
const far = ({ star, planet, body: b }, gas) => {
  if (b !== planet) return null; const n = b.numbers, g = b.gas, mind = { who, upright: true, strange: true };
  if (n) return n.stage === 'subsurface' && n.surfaceC < -5 && !n.cast ? { ...n, ...mind, make: { ...n.make, world: { kind: 'shell', waterKm: 2.72 * n.make.oceans / (b.radiusEarth || b.radiusKm / 6371) ** 2 } } } : null;
  if (!g || g.breath || !gas) return null; const { barK, bar, mu, seeds } = gas, old = star.ageGyr || 5;
  return { name: b.name || b.id, seed: seed(b.id), radiusKm: b.radiusEarth * 6371, gravityG: g.gravityG, dayHours: g.hours, tiltDeg: 0, locked: !!g.locked, stage: 'none', surfaceC: Math.round(barK - 273), pressurePa: 1e5, sea: 'none', star: { temperatureK: star.kelvin }, ...mind,
    make: { env: [Math.round(g.gravityG * 1000), 1e5, 0, Math.round(barK - 273), Math.round(g.fluxEarth * 1000), 511, 0, 0, 0, g.locked ? 1 : 0, 0, Math.round(g.hours), Math.round(b.au * 1000), 0], ageGyr: old, oceans: 0, world: { kind: 'giant', barK: Math.round(barK), bar: +bar.toFixed(2), mu: +mu.toFixed(2), seeds: !!seeds } } };
};
window.GenesisOwn = { who, numbers, far, asked: invited, ask, guest };
})();
