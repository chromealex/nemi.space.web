// The settlements of the peoples of the page. Once the history of a people is known (works.js), the place they live in longest is
// put on the ground of their planet as it is in the year of the scale under the picture (epochs.js), and a button among the places of the world leads there. The place is the same in every year:
// the camera stays, and round it a camp grows into a village and a city. Whoever comes down anywhere else finds what is seen from above (world/TownLights.h): the settlement next to the
// camera takes its place, of a large town the quarter that lies there. The houses are those of view.folktown() of world/world.js.
//
//   genesis:town {world, place}     place: rows for world.highlights of explore.js, the first is the town, null: nobody lives there in that year
//
// A row with `asks` is a town of floats that this people would not build, for the shore costs it less (docs/raft-town.md): it is built only for whoever presses the button (genesis:spot), and says so.
//
// A telephone has no settlements yet: nobody has measured what they take there.
(() => {
'use strict';
// Clothes go with the year too, on a phone as well: a people that has learned something else since sews otherwise (dressed() of world/world.js), by whole levels, or every step of the scale would sew all of them anew.
{ let year = 0, timer = 0; const wear = () => { const E = window.GENESIS_EXPLORE, v = E && E.flight && E.flight.view, w = E && E.worlds.find(w => w.id === E.at), all = w && w.nation && w.nation.learned; if (!v || !v.dressed || !w) return; const row = all && all.filter(r => r[0] <= year).pop(); const by = row || all && all[0]; v.dressed(w.id, by ? by.slice(1).map(Math.floor) : null).catch(e => console.warn('towns: ' + e.message)); };
  const soon = ms => { clearTimeout(timer); timer = setTimeout(wear, ms); }; addEventListener('genesis:nation', () => soon(600)); addEventListener('genesis:land', () => soon(600)); addEventListener('genesis:stands', () => soon(600)); addEventListener('genesis:year', e => { year = e.detail.year || 0; soon(700); }); }
const lean = matchMedia('(pointer:coarse)').matches, slow = lean ? null : { land: 5000, year: 900 }; if (!slow) return;
const view = () => { const s = window.GENESIS_EXPLORE && window.GENESIS_EXPLORE.flight; return s && s.view; }, send = detail => dispatchEvent(new CustomEvent('genesis:town', { detail }));
const WIDE = 40;      // years that one settlement of the scene holds: houses rise and go one by one within them
let year = null, stands = null, timer = 0, turn = 0, moved = 0, at = null;      // stands: {id, year, index, exact} of what is on the ground; at: {id, index} of the settlement the camera is near to, null: the one they live in longest
const here = () => { const E = window.GENESIS_EXPLORE; return E && E.worlds.find(w => w.id === E.at) || null; };
const HIDDEN = ['springs', 'roof'], shown = w => !!w && !!w.nation && !HIDDEN.includes(w.nation.abode);      // towns under ice are not shown
const which = w => at && at.id === w.id ? at.index : -1;
const none = (n, y) => !!(n.steps && n.steps.length && y < n.steps[0].year || n.ended != null && y >= n.ended);

/// From over the roofs of its middle: farther off the houses are dots between the trees.
const place = (t, n, y) => { const big = t.people > 3000, camp = !big && n.steps && n.steps[1] && y < n.steps[1].year; return { town: true, title: big ? 'Город' : camp ? 'Стоянка' : 'Посёлок', count: t.people,
  text: 'На этом месте народ живёт дольше всего. Двигайте шкалу лет, и видно, как оно меняется. Дома строят из того, что есть на планете.', lat: t.lat, lon: t.lon, fair: 'clear', go: { lat: t.lat, lon: t.lon, distance: t.tall ? 160 : big ? 170 : 72, tilt: t.tall ? 64 : big ? 52 : 66, heading: Number.isFinite(t.outlook) ? t.outlook : 335, hour: 10 } }; };

/// The settlement goes along with the years that run on or are dragged (epochs.js): true: the scene shows that year, or there is nothing to wait for; false: it is still being reckoned, the last one stays.
const FAR = 1e5;      // m
let raising = 0, lived = 0;
function pass(w, y, pace = 10) {
  const v = view(); if (!v || !v.folkyear || !w || here() !== w || !shown(w) || w.nation.abode === 'clouds' || none(w.nation, y)) return true;
  const s = v.state(); if (s.body !== w.id || s.distance > FAR) { if (stands) stands.exact = false; return true; }      // nobody sees the houses from up there: the years need not wait for them
  if (raising) return false;
  const now = performance.now(), lives = now - lived > 2500, r = v.folkyear(w.id, y, { wide: pace > 10 ? 200 : WIDE, lives, runs: true }); if (r === null) { soon(0); return true; } if (r) { if (lives) lived = now; stands = { id: w.id, year: y, index: stands && stands.id === w.id ? stands.index : which(w), exact: false }; } return r;
}
/// Those who live on the water: by themselves, or as they would if the button is pressed.
const afloat = () => {
  const a = view().townAfloat && view().townAfloat(); if (!a || !a.elsewhere && !(a.shares[3] > 0)) return []; const won = a.lives && !a.asked, wide = Math.min(420, Math.max(60, 14 * Math.sqrt(a.floats || 60)));
  const text = won ? 'Этот народ живёт на воде сам: здесь так дешевле, чем на берегу. Каждый поплавок качается на волнах.' : 'Этот народ так не живёт: дом на поплавке ему дороже, чем на суше. Так выглядел бы его город на воде.';
  return [{ town: true, water: true, asks: !won, title: won ? 'Город на воде' : 'Если бы жили на воде', text, lat: a.lat, lon: a.lon, fair: 'clear', go: { lat: a.lat, lon: a.lon, distance: wide, tilt: 64, heading: 30, hour: 10 } }];
};
let adrift = null;      // the world whose people was asked onto the water
let water = null;       // {id, lat, lon} of the floats that the town they live in longest has of its own accord
addEventListener('genesis:spot', async e => {
  const { world: w } = e.detail, v = view(); if (!v || !v.folktown || adrift === w.id) return; adrift = w.id; at = stands = null; await raise(); const a = v.townAfloat && v.townAfloat(); if (!a || !a.lives || here() !== w) return;
  const row = afloat()[0]; if (row) v.go(row.go);      // it may lie a little farther out than was thought
});
async function raise() {
  const v = view(), w = here(); if (!v || !v.folktown) return;
  if (!shown(w)) { if (stands && w && w.id !== stands.id) { stands = null; ++turn; v.folktown(null).catch(() => {}); } return; }
  const y = year || 0, n = w.nation, index = which(w); if (stands && stands.exact && stands.id === w.id && stands.year === y && stands.index === index) return; const me = ++turn;      // asked again for what is on its way: nothing to do
  if (none(n, y)) { stands = null; send({ world: w, place: null }); await v.folktown(null); return; }
  const was = stands; stands = { id: w.id, year: y, index, exact: true }; if (was && was.id !== w.id) { const o = window.GENESIS_EXPLORE.worlds.find(q => q.id === was.id); if (o) send({ world: o, place: null }); }
  const clouds = n.abode === 'clouds', deep = clouds && v.cloudtown && window.GenesisWorks && window.GenesisWorks.numbers(w); if (clouds) {      // it hangs where water is liquid: the way there leads down through the clouds
    let t = null; try { t = deep ? await v.cloudtown(w.id, deep, { year: y }) : null; } catch (e) { console.warn('towns: ' + e.message); } if (me !== turn) return; if (!t) stands = null;
    return send({ world: w, place: t ? { town: true, title: 'Город в облаках', count: t.people, text: 'Земли здесь нет. Каждая семья живёт под своим садом: это подушка лёгкого газа, и она держит дом. Сады связаны канатами.', lat: t.lat, lon: t.lon, fair: 'clear', go: { lat: t.lat, lon: t.lon, distance: 200, tilt: 84, heading: 30, hour: 10 } } : null });
  }
  const all = t => { const rows = afloat(), own = rows.find(r => !r.asks); water = own ? { id: w.id, lat: own.lat, lon: own.lon } : null; return [place(t, n, y), ...rows]; }; let town = null; raising = me; try { town = await v.folktown(w.id, { year: y, index, wide: WIDE, adrift: index === -1 && adrift === w.id, stay: index !== -1 || year != null || !!was && was.id === w.id, homes: m => { if (me === turn && index === -1 && town && m.town && m.town.people) send({ world: w, place: all(m.town) }); } }); } catch (e) { console.warn('towns: ' + e.message); } finally { if (raising === me) raising = 0; }
  if (me !== turn) return; if (!town) stands = null; if (index === -1) send({ world: w, place: town && town.people ? all(town) : null });
}
const soon = ms => { clearTimeout(timer); timer = setTimeout(() => raise().catch(e => console.warn('towns: ' + e.message)), ms); };
addEventListener('genesis:nation', () => soon(slow.land)); addEventListener('genesis:land', () => soon(slow.land));
const runs = () => !!(window.GenesisEpochs && window.GenesisEpochs.runs);
/// Under a moving hand the years between are shown as soon as they are reckoned; the very year with all who live in it comes once the hand rests.
const drag = () => { moved = 0; if (!runs() && !pass(here(), year || 0)) moved = setTimeout(drag, 120); };
addEventListener('genesis:year', e => { year = e.detail.year; if (runs()) return clearTimeout(timer); moved = moved || setTimeout(drag, 60); soon(slow.year); });
addEventListener('genesis:run', e => { year = e.detail.year || null; if (e.detail.on) clearTimeout(timer); else soon(0); });
/// Who comes down goes to the settlement below, wherever it is. It is begun while the camera is still high, for it takes seconds; from one place to the next only when the next one is clearly nearer.
const NEAR = 1.5e5, R = Math.PI / 180, apart = (a, b) => { const c = Math.sin(a.lat * R) * Math.sin(b.lat * R) + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.cos((a.lon - b.lon) * R); return Math.acos(Math.min(1, c)) * a.radius; };
let asked = null, asking = false;
async function follow() {
  const v = view(), w = here(); if (asking || raising || runs() || !v || !v.folknear || !shown(w) || w.nation.abode === 'clouds' || document.hidden) return; if (at && at.id !== w.id) at = null; const s = v.state(), y = year || 0; if (s.body !== w.id || !(s.distance < NEAR) || none(w.nation, y)) return;
  if (adrift === w.id) { const t = v.townState(); if (!t || !t.people || apart(s, t) < 3e4) return; adrift = null; }      // the town on the water stands until one has gone elsewhere
  // The floats belong to the town they live in longest, though another quarter may lie nearer to them: by them it is that town that stands, or they would go under the eye of whoever comes to see them.
  if (water && water.id === w.id && apart(s, water) < 3000 + s.distance / 4) { if (which(w) !== -1) { at = asked = null; clearTimeout(timer); raise().catch(e => console.warn('towns: ' + e.message)); } return; }
  if (asked && asked.id === w.id && asked.year === y && apart(s, asked) < Math.min(300, s.distance / 4 + 60)) return; asking = true;
  try {
    const q = await v.folknear(w.id, { year: y, lat: s.lat, lon: s.lon }); if (q === undefined) return; asked = { id: w.id, year: y, lat: s.lat, lon: s.lon }; if (!q || raising || runs() || (year || 0) !== y || here() !== w || q.off > Math.max(6000, s.distance / 3)) return; const t = v.townState();
    if (stands && stands.id === w.id && t && t.people && apart(s, t) < q.off + 400 || which(w) === q.index) return; at = { id: w.id, index: q.index }; clearTimeout(timer); await raise();
  } catch (e) { console.warn('towns: ' + e.message); } finally { asking = false; }
}
setInterval(follow, 500);
window.GenesisTowns = { pass, get stands() { return stands; } };
})();
