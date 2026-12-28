// The camera goes along with an animal, and a panel beside it says why that animal is the way it is (why.js). scene.js gives it the presses on the picture.
//
//   const along = GenesisFollow(canvas, {view, kinds, say});      // kinds(): the rows of who lives here; say(null | {name}): what the pointer is on
//   along.at(x, y, touch);  along.open(animal);  along.hover(animal);  along.tick();  along.close();  along.dispose();
//
// Esc, the button and any step of one's own let the camera go where it is. `genesis:follow` on the window tells of both: {body, file, id, name} or null.
(() => {
'use strict';
const T = window.T;
const DOES = { stand: 'стоит', walk: 'идёт', graze: 'кормится', look: 'смотрит вокруг', fly: 'летит', glide: 'парит', run: 'бежит', forage: 'ищет корм', alert: 'прислушивается', shake: 'отряхивается', groom: 'чистится', spar: 'меряется силой', lie: 'лежит', work: 'работает', guard: 'защищается', greet: 'приветствует', threat: 'угрожает', fear: 'боится', play: 'играет', rest: 'отдыхает', swim: 'плывёт', float: 'дрейфует', bed: 'идёт по дну', hop: 'прыгает по дну', drift: 'качается на воде', dive: 'погружается', under: 'плывёт под водой', rise: 'всплывает', drink: 'пьёт', eat: 'ест', dead: 'лежит мёртвым' };
// The same by how its body gets about (gait of world.js): who has no feet does not walk, and nobody who lies on the belly stands.
const WAYS = { belly: { stand: 'лежит', walk: 'ползёт', run: 'быстро ползёт', forage: 'ползёт, ищет корм' }, wheel: { walk: 'катится', run: 'быстро катится', forage: 'катится, ищет корм' }, gas: { stand: 'висит в воздухе', walk: 'плывёт по воздуху', run: 'плывёт по воздуху', fly: 'плывёт по воздуху', glide: 'плывёт по воздуху', forage: 'висит в воздухе, ищет корм' } };
const doing = b => T((WAYS[b.gait] || {})[b.act] || DOES[b.act] || 'стоит');
const need = (name, src) => window[name] ? Promise.resolve() : window.GENESIS_LOAD(src, name);
const dress = () => { if (!document.querySelector('link[href*="craft/craft.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'craft/craft.css' + (window.GENESIS_V || ''); document.head.append(l); } return need('GenesisSheet', 'craft/sheet.js'); };

window.GenesisFollow = (canvas, { view, kinds, say }) => {
  const box = canvas.closest('.explore') || canvas.parentElement, panel = document.createElement('aside'); panel.className = 'craft-panel beast-panel'; panel.hidden = true; panel.setAttribute('aria-live', 'off'); box.append(panel);
  let shown = null, gone = false, over = null, last = 0, now = null, asked = 0, sight = false;      // sight: it is known how this animal sees (gaze.js)
  const others = () => [window.GenesisCraft && window.GenesisCraft.fleet, window.GenesisPlaces && window.GenesisPlaces.atlas].filter(f => f && f.panel && !f.panel.hidden);
  const tell = d => dispatchEvent(new CustomEvent('genesis:follow', { detail: d })), kind = b => b.sea ? b : kinds().find(k => (k.id || k.file) === b.file) || b;
  const numbers = () => [[T('Сейчас'), gone ? T('скрылось из виду') : doing(now)], ...shown.facts, ...together()];
  // Between the herds of a land small groups go by themselves (few() of examples/world/Fauna.h), down to a single animal: a bare 1 beside words about herds reads as a mistake.
  const together = () => { if (now.sea) return now.count > 1 ? [[T('Держатся вместе'), T.num(now.count)]] : []; const n = now.count || 1, [a, b] = kind(shown).herd || [0, 0]; return [n > 1 ? [T('Держатся вместе'), T.num(n)] : [T('Рядом с ним'), T(b > 1 ? 'никого, отошёл от стада' : 'никого')], ...b > 1 && (n < a || n === 1) ? [[T('Обычное стадо'), a < b ? T('от {a} до {b}', { a: T.num(a), b: T.num(b) }) : T.num(b)]] : []]; };
  const opens = () => { const k = shown && kind(shown); return view.insideOf && k && k.wears && /^gen:/.test(k.file || '') ? k : null; };      // one of a people from parts
  function card(keep) {
    const S = window.GenesisSheet; if (!S || !shown) return; shown = { ...shown, ...window.GenesisWhy.of(kind(shown), kinds()) }; const touch = matchMedia('(pointer:coarse)').matches;
    const why = (shown.why || []).map(w => `<li><h3>${S.esc(w.topic)}</h3><p>${S.esc(w.text)}</p><small data-from="${w.from}">${S.esc(window.GenesisWhy.label(w.from))}</small></li>`).join('');
    const hint = gone ? 'Животное скрылось из виду, камера остановилась.' : touch ? 'Проведите пальцем, чтобы обойти его, сведите пальцы, чтобы отойти.' : 'Потяните мышью, чтобы обойти его, колесо приближает. Esc отпускает камеру.';
    S.put(panel, S.head({ title: shown.name, sub: [shown.latin, now.calf && T('детёныш')].filter(Boolean).join(', ') }) + (window.GenesisBeside ? window.GenesisBeside.draw(shown.side, shown.name) : '') + S.acts(gone ? [] : [{ do: 'close', icon: 'up', main: true, name: T('Отпустить камеру') }, ...sight ? [{ do: 'gaze', icon: 'eye', on: window.GenesisGaze.worn, name: T('Его глазами') }] : [], ...opens() ? [{ do: 'inside', name: T('Строение тела') }] : []]) + (sight && window.GenesisGaze.words || []).map(t => `<p class="sheet-aside">${S.esc(t)}</p>`).join('')
      + (why ? `<h3 class="why-head">${S.esc(T('Почему такое'))}</h3><ul class="why">${why}</ul>` : '') + (shown.inside && window.GenesisWithin && !opens() ? window.GenesisWithin.draw(shown.inside, shown.layer, shown.name) : '') + S.tiles(numbers().map(([name, value]) => ({ name, value }))) + `<p class="sheet-aside">${S.esc(T(hint))}</p>`, keep);
  }
  function refresh() {
    if (!shown) return; const f = view.following;
    if (!f || !f.gone && f.id !== shown.id || f.body && f.body !== shown.body) { if (!gone) close(true); else if (view.state().body !== shown.body || view.state().flying) close(true); return; }      // a step of one's own, a flight elsewhere
    if (f.gone) { gone = true; tell(null); card(true); return; } if (!f.act) return;
    now = f; const n = numbers(); panel.querySelectorAll('.sheet-tiles dd').forEach((e, i) => { if (n[i] && e.textContent !== n[i][1]) e.textContent = n[i][1]; });
  }
  async function open(b) {
    const me = ++asked; hover(null); if (!b || !view.follow(b.id)) return false; for (const o of others()) o.close(); for (const p of document.querySelectorAll('.plane-panel:not([hidden]) [data-do=close], .thing-panel:not([hidden]) [data-do=close]')) p.click();
    gone = sight = false; now = b; shown = { ...b.sea ? { sea: true, line: b.line, film: b.film, long: b.long } : {}, id: b.id, file: b.file, latin: b.latin, body: b.body || view.state().body, name: T(b.name), facts: [], why: [], side: view.sideOf ? view.sideOf(b.id) : null }; const mine = shown; tell({ body: shown.body, file: shown.file, id: shown.id, name: b.name });
    await Promise.all([dress(), need('GenesisWhy', 'why.js'), need('GenesisBeside', 'beside.js')]).then(() => { if (me !== asked || !shown || shown.id !== mine.id) return; card(); box.classList.add('crafts'); if ((window.GENESIS_TALL||(window.GENESIS_TALL=matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)'))).matches) scrollTo(0, 0); inner(mine); }).catch(e => console.warn('follow.js: ' + e.message)); return true;
  }
  /// What it has inside comes after the card, for a worker has to tell it. Only of those the model has grown is that known (view.insides).
  async function inner(mine) {
    const got = view.insides && await view.insides(mine.file).catch(e => { console.warn('follow.js: ' + e.message); return null; }); if (!got) return; await need('GenesisWithin', 'within.js');
    if (!shown || shown.id !== mine.id) return; shown.inside = got; card(true);
  }
  /// left: the camera has gone its own way already.
  function close(left) { if (!shown) return; const was = gone; shown = null; asked++; if (left !== true) view.follow(0); panel.hidden = true; if (!others().length) box.classList.remove('crafts'); if (!was) tell(null); }
  function hover(b) { if ((b && b.id) === (over && over.id)) return; over = b; say(b ? { name: T(b.name) } : null); }
  panel.onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.do === 'close') close(); if (b && b.dataset.do === 'gaze') window.GenesisGaze.press(); if (b && b.dataset.within) { shown.layer = b.dataset.within; card(true); const now = panel.querySelector(`[data-within=${shown.layer}]`); if (now) now.focus({ preventScroll: true }); }
    const k = b && b.dataset.do === 'inside' && opens(); if (k) need('GenesisInside', 'inside.js').then(() => GenesisInside({ name: k.name, body: () => view.insideOf(k.file) })).catch(x => console.warn('follow.js: ' + x.message)); };
  const looks = e => { sight = e.detail.known; if (shown && !panel.hidden && !gone) card(true); }; addEventListener('genesis:gaze', looks);
  // Before the keys of the page: there Esc leads back to orbit, and the camera would not stay.
  const esc = e => { if (e.key !== 'Escape' || !shown || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return; e.preventDefault(); e.stopImmediatePropagation(); close(); }; addEventListener('keydown', esc, true);
  T.onchange(() => setTimeout(() => { if (shown && !panel.hidden) card(true); }, 0));
  return {
    at: (x, y, touch) => view.beastAt ? view.beastAt(x, y, touch ? .022 : .008) : null, open, close, hover, get shown() { return shown; },
    tick() { const t = performance.now(); if (!shown || t - last < 200) return; last = t; refresh(); },
    dispose() { close(); removeEventListener('keydown', esc, true); removeEventListener('genesis:gaze', looks); panel.remove(); }
  };
};
})();
