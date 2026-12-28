// The world through the eyes of those who live there: a round button with an eye where a people is known (works.js), and the same for the animal the camera goes along with (follow.js).
// What such an eye catches is worked out by the model (world/GazeOf.h, docs/gaze.md); the scene repaints its finished picture by it, view.eyes() of world/world.js.
//
//   genesis:gaze {known, on}        known: the animal that is followed, or else the people of this world, has eyes one can look through; on: it is being done
//   GenesisGaze.press()             there and back;  GenesisGaze.worn: is it on;  GenesisGaze.words: two texts for the card of an animal, what it sees and how far that is known
//
// Our screen has three colours, and part of what they see is no colour for us at all: the words beside the button say that the picture is a sign and not their feeling.
(() => {
'use strict';
const T = window.T, box = document.querySelector('.explore'); if (!box) return;
const view = () => { const s = window.GENESIS_EXPLORE && window.GENESIS_EXPLORE.flight; return s && s.view; }, here = () => { const E = window.GENESIS_EXPLORE; return E && E.worlds.find(w => w.id === E.at) || null; };
const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.9"/></svg>';
const el = document.createElement('div'); el.className = 'gaze'; el.hidden = true; el.innerHTML = `<button type="button" class="glass" aria-pressed="false">${EYE}</button><section class="glass" role="status" hidden><b></b><p></p><small></small></section>`; box.append(el);
const [button, card] = el.children, OURS = 1.45e-4;      // OURS: half a pair of lines a good human eye still parts, radians
let beast = null, told = null, worn = false, turn = 0, landed = null;      // told: what view.eyesOf() said of the one whose eyes these would be

/// What there is to say: how many colours, of which waves, how sharp, by night, and how much of it is known.
function words(g) {
  const say = [], nm = g.nm.map(x => Math.round(x)), list = nm.map(x => T.num(x)).join(', ');
  if (!g.kinds) say.push(T('Глаз нет. Показано, что рассказывает звук: близкое светлее, дальше {m} м почти тишина.', { m: T.num(Math.max(1, Math.round(g.sound * 3))) }));
  else {
    say.push(g.kinds < 2 ? T('Видит только светлое и тёмное, цветов не различает.') : T(g.kinds < 3 ? 'Два вида цветовых клеток, у нас три: часть цветов сливается.' : g.kinds < 4 ? 'Три вида цветовых клеток, как у нас, но настроены они иначе.' : 'Четыре вида цветовых клеток, на один больше, чем у нас.'));
    say.push(T(g.kinds < 2 ? 'Лучше всего ловит свет {list} нм.' : 'Лучше всего они ловят {list} нм.', { list })); if (nm.some(x => x < 400 || x > 700)) say.push(T('Часть этого света нам не видна.'));
    const much = OURS / g.finest; if (much < .77) say.push(T('Мелкое видит хуже нас.')); else if (much > 1.3) say.push(T('Мелкое видит лучше нас, экран этого не покажет.'));
    if (g.night > .25) say.push(T('В темноте видит лучше нас.'));
  }
  return [say.join(' '), T(g.kinds ? 'Краски условные: чужой свет переложен в три цвета экрана.' : 'Яркость здесь условная, это громкость отзвука.') + ' ' + T(!g.kinds ? 'Слух вывела модель по телу и воздуху.' : g.known ? 'Глаза измерены у живых животных.' : beast && !beast.file.startsWith('gen:') ? 'Глаза не сохранились, взято по живым родственникам.' : 'Глаза вывела модель из света звезды и воздуха.')];
}
function show() {
  el.hidden = !told || !!beast; button.setAttribute('aria-pressed', worn); const name = T(worn ? 'Смотреть своими глазами' : 'Посмотреть глазами жителя'); button.title = name; button.setAttribute('aria-label', name);
  card.hidden = !worn || !told; if (!card.hidden) { const [a, b] = words(told); card.children[0].textContent = T('Глазами жителя'); card.children[1].textContent = a; card.children[2].textContent = b; }
  dispatchEvent(new CustomEvent('genesis:gaze', { detail: { known: !!told, on: worn } }));
}
function off() { if (!worn) return; worn = false; const v = view(); if (v && v.eyes) v.eyes(null); }
/// Asks anew whose eyes there are: whoever is followed, else the people of this world. Those who look elsewhere get their own eyes back.
async function ask() {
  const me = ++turn, v = view(), w = here(); off(); told = null; show(); if (!v || !v.eyesOf || !w || !landed) return; let got = null;
  try { if (beast) got = await v.eyesOf({ file: beast.file }); else if (w.nation && window.GenesisWorks) { const numbers = window.GenesisWorks.numbers(w); got = numbers && await v.eyesOf({ numbers }); } } catch (e) { console.warn('gaze: ' + e.message); }
  if (me === turn) { told = got; show(); }
}
function press() { if (!told) return; if (worn) off(); else { const v = view(); worn = !!v && !!v.eyes && v.eyes(told.view); } show(); }
button.onclick = press;
addEventListener('genesis:land', e => { landed = e.detail && e.detail.world; ask(); }); addEventListener('genesis:leave', () => { landed = beast = null; ask(); });
addEventListener('genesis:nation', e => { const w = here(); if (!beast && w && e.detail && e.detail.world === w) ask(); });
addEventListener('genesis:follow', e => { beast = e.detail || null; ask(); });
addEventListener('keydown', e => { if (e.key !== 'Escape' || !worn || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return; e.preventDefault(); e.stopImmediatePropagation(); off(); show(); }, true);
T.onchange(() => setTimeout(show, 0));
window.GenesisGaze = { press, get worn() { return worn; }, get told() { return told; }, get words() { return worn && told ? words(told) : null; } };
})();
