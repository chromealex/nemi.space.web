// What a grown animal has inside, for its card (follow.js): bones or shell, muscles and organs from its side, out of the very numbers its body was reckoned with (examples/world/Within.h).
// Of an animal that was not grown by the model nobody has reckoned that, and there the card says nothing.
//
//   GenesisWithin.draw(inside, layer, name)   // inside: what view.insides() of world.js gives; layer: 'hard' | 'muscle' | 'organs'. Markup of one <section>, '' where there is nothing
//   GenesisWithin.layers(inside)              // [[layer, word], ...] that this body has
(() => {
'use strict';
const T = window.T, K = s => s, W = 320, H = 190, EDGE = 12;
const ORGANS = { breath: K('дыхание'), pump: K('сердце'), clears: K('очистка крови'), gut: K('пищеварение'), wits: K('мозг') };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mass = kg => kg < .001 ? T('{x} мг', { x: T.num(kg * 1e6, kg < 1e-5 ? 1 : 0) }) : kg < 1 ? T('{x} г', { x: T.num(kg * 1000, kg < .01 ? 1 : 0) }) : kg >= 1000 ? T('{x} т', { x: T.num(kg / 1000, 1) }) : T('{x} кг', { x: T.num(kg, kg < 10 ? 1 : 0) });
const f = x => (Math.round(x * 100) / 100).toString();
/// The skin round two circles, one at each end.
const cone = (x, y, r, X, Y, R) => {
  const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy); if (d <= Math.abs(R - r) + 1e-9) { const [a, b, c] = r > R ? [x, y, r] : [X, Y, R]; return `M${f(a - c)} ${f(b)}a${f(c)} ${f(c)} 0 1 1 ${f(2 * c)} 0a${f(c)} ${f(c)} 0 1 1 ${f(-2 * c)} 0z`; }
  const at = Math.atan2(dy, dx), open = Math.acos((r - R) / d), p = (a, b, c, t) => `${f(a + c * Math.cos(t))} ${f(b + c * Math.sin(t))}`, u = at + open, v = at - open;
  return `M${p(x, y, r, u)}A${f(r)} ${f(r)} 0 ${r > R ? 1 : 0} 1 ${p(x, y, r, v)}L${p(X, Y, R, v)}A${f(R)} ${f(R)} 0 ${R > r ? 1 : 0} 1 ${p(X, Y, R, u)}z`;
};
/// A muscle between two points, r: half its belly.
const spindle = (x, y, X, Y, r) => { const d = Math.hypot(X - x, Y - y) || 1, nx = -(Y - y) / d * r, ny = (X - x) / d * r, at = (t, s) => `${f(x + (X - x) * t + nx * s)} ${f(y + (Y - y) * t + ny * s)}`; return `M${at(0, 0)}C${at(.2, 1.33)} ${at(.8, 1.33)} ${at(1, 0)}C${at(.8, -1.33)} ${at(.2, -1.33)} ${at(0, 0)}z`; };
let drawn = 0;
const layers = q => !q ? [] : [['hard', q.shell > .5 ? K('Панцирь') : K('Скелет'), q.hard], ['muscle', K('Мышцы'), q.muscle], ['organs', K('Органы'), q.organs]].filter(l => l[2] && l[2].length).map(l => l.slice(0, 2));
/// Metres into the picture: the whole body inside of the frame, the ground below.
function frame(q) {
  let l = 1e9, r = -1e9, t = -1e9, b = 1e9; const see = (x, y, k = 0) => { l = Math.min(l, x - k); r = Math.max(r, x + k); t = Math.max(t, y + k); b = Math.min(b, y - k); };
  for (const c of q.flesh) { see(c[0], c[1], c[2]); see(c[3], c[4], c[5]); } for (const s of q.skins) for (let i = 1; i < s.length; i += 2) see(s[i], s[i + 1]);
  const k = Math.min((W - 2 * EDGE) / (r - l), (H - 2 * EDGE) / (t - b)), high = Math.round((t - b) * k + 2 * EDGE), x0 = (W - (r - l) * k) / 2; return { k, high, x: v => x0 + (v - l) * k, y: v => high - EDGE - (v - b) * k };
}
function draw(q, layer, name) {
  const all = layers(q); if (!all.length || !(q.flesh || []).length) return ''; if (!all.some(l => l[0] === layer)) layer = all[0][0];
  const F = frame(q), { k, x, y } = F, two = (list, one) => [1, 0].map(far => { const d = list.filter(c => far === (one.far(c) ? 1 : 0)).map(one.path).join(''); return d && `<path class="${far ? 'far' : 'near'}" d="${d}"/>`; }).join('');
  const round = c => cone(x(c[0]), y(c[1]), Math.max(c[2] * k, .35), x(c[3]), y(c[4]), Math.max(c[5] * k, .35)), skins = q.skins.map(s => 'M' + s.slice(1).map((v, i) => i % 2 ? f(y(v)) + (i < s.length - 2 ? 'L' : '') : f(x(v)) + ' ').join('') + 'z').join('');
  let inner = '', rows = [];
  const part = kg => kg / q.kg >= .0005 ? T('{p} % веса', { p: T.num(kg / q.kg * 100, kg / q.kg < .1 ? 1 : 0) }) : '';
  if (layer === 'hard') {      // of a shell only the wall is hard: what lies in it is cut out of all its pieces at once
    const shell = q.hard.filter(c => c[7] < 1), id = 'within-' + (++drawn), all = m => shell.map(c => cone(x(c[0]), y(c[1]), Math.max(c[2] * k * m(c), .2), x(c[3]), y(c[4]), Math.max(c[5] * k * m(c), .2))).join('');
    if (shell.length) inner = `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${F.high}"><path fill="#fff" d="${all(() => 1)}"/><path fill="#000" d="${all(c => Math.min(1 - c[7], 1 - 1.2 / Math.max(c[2] * k, c[5] * k, 1.5)))}"/></mask><rect width="${W}" height="${F.high}" mask="url(#${id})"/>`;
    inner += two(q.hard.filter(c => c[7] >= 1), { far: c => c[6], path: round }); rows = [[q.shell > .5 ? K('панцирь') : K('кости'), q.share.hard, '', part(q.share.hard)]];
  } else if (layer === 'muscle') { const id = 'within-' + (++drawn);      // a belly is drawn straight where the flank it lies in is round: the skin bounds it
    inner = `<clipPath id="${id}"><path d="${skins + q.flesh.map(round).join('')}"/></clipPath><g clip-path="url(#${id})">` + two(q.muscle, { far: c => c[5], path: c => spindle(x(c[0]), y(c[1]), x(c[2]), y(c[3]), Math.max(c[4] * k, .5)) }) + '</g>'; rows = [[K('мышцы'), q.share.muscle], [K('жир'), q.share.fat]].filter(r => r[1] > 0).map(([w, kg]) => [w, kg, '', part(kg)]);
  } else {
    inner = q.organs.map(o => { let d = ''; for (let i = 2; i + 5 < o.length; i += 3) d += cone(x(o[i]), y(o[i + 1]), Math.max(o[i + 2] * k, .6), x(o[i + 3]), y(o[i + 4]), Math.max(o[i + 5] * k, .6)); return `<path class="${o[0]}" d="${d}"/>`; }).join('');
    const sum = {}; for (const o of q.organs) sum[o[0]] = (sum[o[0]] || 0) + o[1]; rows = Object.keys(ORGANS).filter(w => sum[w] > 0).map(w => [ORGANS[w], sum[w], w]);
  }
  const told = rows.map(([word, kg]) => T(word) + ' ' + mass(kg)).join(', '), said = T('{a}: внутреннее строение, вид сбоку. {b}.', { a: name || '', b: told });
  return `<section class="within"><h3 class="why-head">${esc(T('Внутреннее строение'))}</h3><div class="within-box"><div class="within-tabs" role="group" aria-label="${esc(T('Внутреннее строение'))}">${all.map(([l, w]) => `<button type="button" data-within="${l}" aria-pressed="${l === layer}">${esc(T(w))}</button>`).join('')}</div>`
    + `<svg viewBox="0 0 ${W} ${F.high}" role="img" aria-label="${esc(said)}"><g class="within-flesh">${skins && `<path d="${skins}"/>`}<path d="${q.flesh.map(round).join('')}"/></g><g class="within-${layer}">${inner}</g></svg>`
    + `<ul>${rows.map(([word, kg, w, more]) => `<li${w ? ` class="${w}"` : ''}><span>${esc(T(word))}</span><b>${esc(mass(kg) + (more ? ', ' + more : ''))}</b></li>`).join('')}</ul>${(q.hard || []).length ? '' : `<p>${esc(T('Костей и панциря нет. Форму тела держат мышцы и давление внутри.'))}</p>`}<small data-from="model">${esc(window.GenesisWhy ? window.GenesisWhy.label('model') : T('выведено моделью'))}</small></div></section>`;
}
window.GenesisWithin = { draw, layers, cone };
})();
