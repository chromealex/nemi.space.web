/* The row under the picture, short: one button for each kind of thing that can be visited, with how many there are, and a list over it that opens on a press.
 * Who fills the row (explore.js, alien, ancient, films, grottos.js, wildlife.js, craft, places) keeps doing so: their buttons stand in one <div>, this file lays that <div>
 * into a panel of glass, sorts the buttons by their marks and shows one sort at a time. A press goes to the very button its owner made, so the camera is led as before.
 *
 *   GenesisMenu.open(sort)   // 'beasts', 'places', 'sky' or 'light', the first of them without a word; false: nothing to open
 *   GenesisMenu.close()
 */
(() => {
'use strict';
const T = window.T, box = document.querySelector('#top'), spots = document.querySelector('#spots'); if (!T || !box || !spots) return;
const MANY = 12;      // a longer list has a field to search in
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), plain = s => s.toLowerCase().replace(/ё/g, 'е').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// [sort, whose buttons, its name, its picture]. The first that fits takes the button, the last takes the rest. Those without a name stand in the row themselves.
const SORTS = [
  ['out', '[data-den-out],[data-film=out],[data-ice=out]'], ['own', '.craft-button'],
  ['light', '[data-beast^="light:"]', 'Свет', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400"/>'],
  ['beasts', '[data-beast],[data-folk],[data-herds],[data-shoal],[data-deep],[data-raft],[data-scene],[data-ancient]', 'Животные', '<path d="M12 12.500c-3 0-5.500 2.600-5.500 5 0 1.600 1.100 2.500 2.600 2.500 1.100 0 1.900-.500 2.900-.500s1.800.500 2.900.500c1.500 0 2.600-.900 2.600-2.500 0-2.400-2.500-5-5.500-5z"/><ellipse cx="5" cy="11" rx="1.500" ry="2"/><ellipse cx="9.300" cy="6.500" rx="1.600" ry="2.200"/><ellipse cx="14.700" cy="6.500" rx="1.600" ry="2.200"/><ellipse cx="19" cy="11" rx="1.500" ry="2"/>'],
  ['sky', '[data-sky]', 'Космос', '<path d="M12 3c3 2.200 4.500 5.400 4.500 9.500L15 16H9l-1.500-3.500C7.500 8.400 9 5.200 12 3zM7.500 12L5 15.500V19l3.500-2.500M16.500 12l2.500 3.500V19l-3.500-2.500M12 18.500V21"/><circle cx="12" cy="9.500" r="1.500"/>'],
  ['places', '*', 'Места', '<path d="M12 21s6.500-6.300 6.500-11.300a6.500 6.500 0 0 0-13 0C5.500 14.700 12 21 12 21z"/><circle cx="12" cy="9.700" r="2.300"/>']];
const ROW = ['out', 'own', 'light', 'beasts', 'places', 'sky'].map(s => SORTS.find(q => q[0] === s));      // as they stand in the row
const CROSS = '<path d="M7 7l10 10M17 7L7 17"/>', icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

const panel = document.createElement('section'); panel.className = 'menu-list glass window'; panel.id = 'menu-list'; panel.hidden = true; panel.innerHTML = '<header><h2></h2><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go"></header><p class="none" hidden></p>';
const ways = document.createElement('nav'); ways.className = 'menu-ways'; ways.hidden = true;
const title = panel.querySelector('h2'), field = panel.querySelector('input'), none = panel.querySelector('.none');
let row = null, groups = new Map(), shown = '', now = '', run = 0;

/// The <div> with the buttons: whoever comes first makes it, and a new world brings a new one.
function settle() {
  const found = [...spots.querySelectorAll('div')].find(d => !d.matches('.clock,.kinds')) || null;
  if (found && found.parentNode !== panel) { if (row && row !== found) row.remove(); found.before(panel); panel.insertBefore(found, none); }
  if (!found && row) close(); row = found; if (!row) return;
  row.classList.add('scrolls'); if (panel.nextSibling !== ways) panel.after(ways);
}
/// Which buttons there are now. Rules of other files hide some (rooms of a station from outside, places of today in another age): they are asked while the list is whole.
function sort() {
  groups = new Map(); if (!row) return; const was = row.dataset.show; delete row.dataset.show;
  for (const b of row.children) if (b.tagName === 'BUTTON') { const s = SORTS.find(q => b.matches(q[1]))[0]; if (b.dataset.sort !== s) b.dataset.sort = s; if (getComputedStyle(b).display === 'none') continue; if (!groups.has(s)) groups.set(s, []); groups.get(s).push(b); }
  if (was) row.dataset.show = was;
}
const pressed = b => b.getAttribute('aria-pressed') === 'true';
function draw() {
  run = 0; settle(); sort(); const list = []; let html = '';
  const alone = (b, d = '', s = '') => { html += `<button type="button" class="${s || 'one'}${s === 'again' && 'leave' in b.dataset ? ' leave' : ''}" data-at="${list.push(b) - 1}"${b.hasAttribute('aria-pressed') ? ` aria-pressed="${pressed(b)}"` : ''}${s === 'again' ? ` title="${esc('leave' in b.dataset ? T('Вернуться на орбиту') : T('Ещё раз'))}"` : ''}>${d}<span>${esc(b.textContent)}</span>${s === 'again' && 'leave' in b.dataset ? icon(CROSS) : ''}</button>`; };
  for (const [s, , name, d] of ROW) {
    const l = groups.get(s); if (!l) continue; if (!name) { l.forEach(b => alone(b, '', s === 'out' ? 'one out' : '')); continue; } if (l.length === 1) { alone(l[0], icon(d)); continue; }
    html += `<button type="button" class="way" data-way="${s}" aria-controls="menu-list" aria-expanded="${s === shown}">${icon(d)}<span>${esc(T(name))}</span><small>${esc(T.num(l.length))}</small></button>`;
    const on = s !== 'light' && l.find(pressed); if (on) alone(on, '', 'again');      // whom one has chosen stays in the row: a second press leads on, as it did, or out again where its owner says so (data-leave)
    for (const b of l) if ('beside' in b.dataset) alone(b, '', 'beside');      // the words over the row speak of it
  }
  if (shown && (groups.get(shown) || []).length < 2) close(); ways.items = list;
  if (html !== now) { const f = ways.contains(document.activeElement) && document.activeElement.dataset.way; now = html; ways.innerHTML = html; if (f) { const b = ways.querySelector(`[data-way="${f}"]`); if (b) b.focus({ preventScroll: true }); } } ways.hidden = !html;
  if (shown) { if (row.dataset.show !== shown) row.dataset.show = shown; head(); }
}
function head() { const q = SORTS.find(s => s[0] === shown), l = groups.get(shown) || []; if (title.textContent !== T(q[2])) title.textContent = T(q[2]); field.hidden = l.length <= MANY; field.placeholder = T('Найти в списке'); field.setAttribute('aria-label', field.placeholder); seek(); }
function seek() { const q = field.hidden ? '' : plain(field.value.trim()); let n = 0; for (const b of groups.get(shown) || []) { const off = !!q && !plain(b.textContent).includes(q); if ('off' in b.dataset !== off) off ? b.dataset.off = '' : delete b.dataset.off; if (!off) n++; } row.classList.toggle('sought', !!q); none.hidden = !!n; if (!n) none.textContent = T('Ничего не нашлось'); }
function open(s) {
  if (run) { cancelAnimationFrame(run); draw(); } s = s || [...ways.querySelectorAll('.way')].map(b => b.dataset.way)[0]; if (!s || !(groups.get(s) || []).length) return false;
  shown = s; row.dataset.show = s; field.value = ''; panel.hidden = false; head(); row.scrollTop = 0; const on = groups.get(s).find(pressed); if (on) on.scrollIntoView({ block: 'nearest' }); mark(); return true;
}
function close() { if (!shown) return; shown = ''; panel.hidden = true; if (row) delete row.dataset.show; if (panel.contains(document.activeElement)) document.activeElement.blur(); mark(); }
const mark = () => { for (const b of ways.querySelectorAll('.way')) b.setAttribute('aria-expanded', b.dataset.way === shown); now = ''; };

const later = () => { run = run || requestAnimationFrame(draw); };
new MutationObserver(l => { if (l.some(m => m.target !== panel && !ways.contains(m.target) && !panel.querySelector('header').contains(m.target) && m.target !== none)) later(); }).observe(spots, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] });
let kind = ''; new MutationObserver(() => { const k = ['epoch', 'enclosed', 'near', 'crafts', 'slim', 'mine'].filter(c => box.classList.contains(c)).join(); if (k !== kind) { kind = k; later(); } }).observe(box, { attributes: true, attributeFilter: ['class'] });
ways.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.way) { b.dataset.way === shown ? close() : open(b.dataset.way); return; } close(); const to = ways.items[+b.dataset.at]; if (to) to.click(); });
// The ground of a place is asked for while the pointer is over its button (explore.js): the one in the row speaks for it.
ways.addEventListener('pointerover', e => { const b = e.target.closest('[data-at]'), to = b && ways.items[+b.dataset.at]; if (to) to.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); }, { passive: true });
panel.addEventListener('click', e => { if (e.target.closest('div>button')) close(); });
field.addEventListener('input', seek);
field.addEventListener('keydown', e => { if (e.key === 'Escape') return; e.stopPropagation(); if (e.key !== 'Enter') return; e.preventDefault(); const b = (groups.get(shown) || []).find(b => !('off' in b.dataset)); if (b && field.value.trim()) b.click(); });
addEventListener('pointerdown', e => { if (shown && !(e.target.closest && e.target.closest('#menu-list,.menu-ways'))) close(); }, true);
addEventListener('keydown', e => { if (e.key !== 'Escape' || !shown) return; e.stopImmediatePropagation(); const s = shown; close(); const b = ways.querySelector(`[data-way="${s}"]`); if (b) b.focus({ preventScroll: true }); }, true);      // before the scene takes the key for the way to orbit
addEventListener('genesis:leave', close); if (T.onchange) T.onchange(later);
window.GenesisMenu = { open, close }; later();
})();
