// The settlements of the peoples of the page. Once the history of a people is known (works.js), the place they live in longest is
// put on the ground of their planet as it is in the year of the scale under the picture (epochs.js), and a button among the places of the world leads there. The place is the same in every year:
// the camera stays, and round it a camp grows into a village and a city. The houses are those of view.folktown() of world/world.js.
//
//   genesis:town {world, place}     place: a row for world.highlights of explore.js, null: nobody lives there in that year
//
// A telephone has no settlements yet: nobody has measured what they take there.
(() => {
'use strict';
// Clothes go with the year too, on a phone as well: a people that has learned something else since sews otherwise (dressed() of world/world.js), by whole levels, or every step of the scale would sew all of them anew.
{ let year = 0, timer = 0; const wear = () => { const E = window.GENESIS_EXPLORE, v = E && E.flight && E.flight.view, w = E && E.worlds.find(w => w.id === E.at), all = w && w.nation && w.nation.learned; if (!v || !v.dressed || !w) return; const row = all && all.filter(r => r[0] <= year).pop(); const by = row || all && all[0]; v.dressed(w.id, by ? by.slice(1).map(Math.floor) : null).catch(e => console.warn('towns: ' + e.message)); };
  const soon = ms => { clearTimeout(timer); timer = setTimeout(wear, ms); }; addEventListener('genesis:nation', () => soon(600)); addEventListener('genesis:land', () => soon(600)); addEventListener('genesis:stands', () => soon(600)); addEventListener('genesis:year', e => { year = e.detail.year || 0; soon(700); }); }
const lean = matchMedia('(pointer:coarse)').matches, slow = lean ? null : { land: 5000, year: 900 }; if (!slow) return;
const view = () => { const s = window.GENESIS_EXPLORE && window.GENESIS_EXPLORE.flight; return s && s.view; }, send = detail => dispatchEvent(new CustomEvent('genesis:town', { detail }));
let year = null, stands = null, timer = 0, turn = 0, moved = 0, ahead = null;      // stands: {id, year, exact} of what is on the ground
const here = () => { const E = window.GENESIS_EXPLORE; return E && E.worlds.find(w => w.id === E.at) || null; };
const HIDDEN = ['springs', 'roof', 'clouds'], shown = w => !!w && !!w.nation && !HIDDEN.includes(w.nation.abode);      // towns under ice and in clouds are not shown
const none = (n, y) => !!(n.steps && n.steps.length && y < n.steps[0].year || n.ended != null && y >= n.ended);

/// From over the roofs of its middle: farther off the houses are dots between the trees.
const place = (t, n, y) => { const big = t.people > 3000, camp = !big && n.steps && n.steps[1] && y < n.steps[1].year; return { town: true, title: big ? 'Город' : camp ? 'Стоянка' : 'Посёлок', count: t.people,
  text: 'На этом месте народ живёт дольше всего. Двигайте шкалу лет, и видно, как оно меняется. Дома строят из того, что есть на планете.', lat: t.lat, lon: t.lon, fair: 'clear', go: { lat: t.lat, lon: t.lon, distance: t.tall ? 160 : big ? 170 : 72, tilt: t.tall ? 64 : big ? 52 : 66, heading: Number.isFinite(t.outlook) ? t.outlook : 335, hour: 10 } }; };

/// The years that are made ready while the scale is in use, two of every step: under a moving hand the nearest of them stands, the very year comes once the hand rests.
const years = n => { const l = n.steps || [], end = Math.min(n.ended ?? Infinity, Math.max(n.to || 0, 0)); return l.flatMap((s, i) => { const a = s.year, b = Math.min(l[i + 1] ? l[i + 1].year : end, end); return b - a < 60 ? [Math.round((a + b) / 2)] : [Math.round(a + 20), Math.round((a + b) / 2)]; }).filter(y => !none(n, y) && y <= end); };
const nearest = (l, y) => l.length ? l.reduce((a, b) => Math.abs(b - y) < Math.abs(a - y) ? b : a) : null;
async function make() {
  const v = view(), w = here(); if (!v || !v.folkyears || !shown(w) || ahead === w.nation) return; const n = ahead = w.nation, y = year || 0;
  try { await v.folkyears(w.id, years(n).sort((a, b) => Math.abs(a - y) - Math.abs(b - y)), { on: () => ahead === n && here() === w && w.nation === n }); } catch (e) { console.warn('towns: ' + e.message); } if (ahead === n && w.nation !== n) ahead = null;
}
async function pass() {      // under a moving hand
  const v = view(), w = here(); if (!v || !v.folkready || !shown(w)) return; const y = year || 0, n = w.nation; if (none(n, y)) return; const i = n.steps.findLastIndex(s => s.year <= y), own = q => n.steps.findLastIndex(s => s.year <= q) === i, l = await v.folkready(w.id, years(n)), k = nearest(l.filter(own), y) ?? nearest(l, y);
  if (k == null || (year || 0) !== y || stands && stands.id === w.id && stands.year === k) return; const me = ++turn; stands = { id: w.id, year: k, exact: false }; try { await v.folktown(w.id, { year: k, index: -1, who: null }); } catch (e) { console.warn('towns: ' + e.message); } if (me === turn && here() !== w) stands = null;
}
async function raise() {
  const v = view(), w = here(); if (!v || !v.folktown) return;
  if (!shown(w)) { if (stands && w && w.id !== stands.id) { stands = null; ++turn; v.folktown(null).catch(() => {}); } return; }
  const y = year || 0, n = w.nation; if (stands && stands.exact && stands.id === w.id && stands.year === y) return; const me = ++turn;      // asked again for what is on its way: nothing to do
  if (none(n, y)) { stands = null; send({ world: w, place: null }); await v.folktown(null); return; }
  const was = stands; stands = { id: w.id, year: y, exact: true }; if (was && was.id !== w.id) { const o = window.GENESIS_EXPLORE.worlds.find(q => q.id === was.id); if (o) send({ world: o, place: null }); }
  let town = null; try { town = await v.folktown(w.id, { year: y, index: -1, stay: year != null || !!was && was.id === w.id, homes: m => { if (me === turn && town && m.town && m.town.people) send({ world: w, place: place(m.town, n, y) }); } }); } catch (e) { console.warn('towns: ' + e.message); }
  if (me !== turn) return; if (!town) stands = null; send({ world: w, place: town && town.people ? place(town, n, y) : null });
}
const soon = ms => { clearTimeout(timer); timer = setTimeout(() => raise().then(() => { if (year != null) make(); }).catch(e => console.warn('towns: ' + e.message)), ms); };
addEventListener('genesis:nation', () => { ahead = null; soon(slow.land); }); addEventListener('genesis:land', () => soon(slow.land));
addEventListener('genesis:year', e => { year = e.detail.year; moved = moved || setTimeout(() => { moved = 0; pass().catch(x => console.warn('towns: ' + x.message)); }, 120); soon(slow.year); });
window.GenesisTowns = { get stands() { return stands; } };
})();
