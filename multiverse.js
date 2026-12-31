// «Другие вселенные» (docs/multiverse.md): a screen over the main one, like the map of the Universe (cone.js). Three tabs:
//   numbers   five sliders of the constants;  made  what the universe consists of;  dims  spaces of one to six dimensions, two times.
// All that is computed is in multiverse-model.js. The picture is a plain 2D canvas and is drawn only when something changes.
//   GenesisMultiverse.open(home, tab)   home: what to open when this is closed by hand; tab: 'numbers' (left out), 'made', 'dims'
//   GenesisMultiverse.close(away)       away: another place is opened, home is not needed
(function (root) {
'use strict';
if (root.GenesisMultiverse) return;
const T = root.T, U = root.GenesisUniverses, { make, orbit, ours } = U, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, slim = matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait),(max-width:1100px) and (orientation:portrait),(max-width:1100px) and (orientation:portrait),(max-width:1100px) and (orientation:portrait),(max-width:1100px) and (orientation:portrait),(max-width:1100px) and (orientation:portrait),(max-width:1100px) and (orientation:portrait),(max-width:1100px) and (orientation:portrait),(pointer:coarse)').matches;
const box = document.querySelector('.explore') || document.body, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), glued = s => s.replace(/ /g, '\u00a0');
let el = null, back = null, home_ = null; const $ = s => el.querySelector(s);

// ---- numbers in words
const two = x => { if (!(x > 0)) return 0; const p = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; }, up = n => '10' + [...String(n)].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
const some = x => x >= 1e6 ? up(Math.round(Math.log10(x))) : T.num(x < 10 ? x : two(x), x < 10 ? 1 : 0);
function years(y, exact) {
  const n = (x, most = 1) => { const v = exact ? x : two(x); return T.num(v, v < 100 ? most : 0); };
  if (y >= 1e15) return glued(T('{n} лет', { n: up(Math.floor(Math.log10(y))) })); if (y >= 1e12) return glued(T('{n} трлн лет', { n: n(y / 1e12) }));
  if (y >= 1e9) return glued(T('{n} млрд лет', { n: n(y / 1e9), e: n(y / 1e8, 0) })); if (y >= 1e6) return glued(T('{n} млн лет', { n: n(y / 1e6), w: n(y / 1e4, 0) })); if (y >= 1e3) return glued(T('{n} лет', { n: n(y, 0) }));
  if (y >= 1) return glued(T.n(y < 10 ? Math.round(y * 10) / 10 : Math.round(y), 'год')); const d = y * 365.25; return d >= 1 ? glued(T.n(Math.round(d), 'день', 0)) : glued(T('{n} ч', { n: Math.max(1, Math.round(d * 24)) }));
}
// Russian bends the word by the number («в 3 раза»), the dictionaries do not need to
const bend = s => s.replace(/( раз)$/, '$1\u0430');
function times(x, more, less) {
  const k = x > 1 ? x : 1 / x, r = k < 10 ? Math.round(k * 10) / 10 : two(k), s = T(x > 1 ? more : less, { n: some(k) });
  return T.code === 'ru' && k < 1e6 && (r % 1 || (r % 10 > 1 && r % 10 < 5 && !(r % 100 > 10 && r % 100 < 20))) ? bend(s) : s;
}
const LIKE = () => T('как у нас'), force = v => Math.abs(Math.log(v)) < .01 ? LIKE() : times(v, 'сильнее в {n} раз', 'слабее в {n} раз'), amount = v => Math.abs(Math.log(v)) < .01 ? LIKE() : times(v, 'больше в {n} раз', 'меньше в {n} раз');

// ---- the state
const DIALS = [
  { k: 'g', name: () => T('Гравитация'), lo: -4, hi: 7, own: 0, of: x => 10 ** x, say: force },
  { k: 'l', name: () => T('Тёмная энергия'), lo: -3.2, hi: 5, own: 1, of: x => Math.sign(x) * (10 ** Math.abs(x) - 1) / 9, say: v => Math.abs(v) < .02 ? T('нет') : v < 0 ? T('притягивает') : amount(v) },
  { k: 'a', name: () => T('Электромагнетизм'), lo: -.7, hi: .35, own: 0, of: x => 10 ** x, say: force },
  { k: 's', name: () => T('Сильное взаимодействие'), lo: -.1, hi: .1, own: 0, of: x => x, say: v => Math.abs(v) < 5e-4 ? LIKE() : T(v > 0 ? 'сильнее на {n} %' : 'слабее на {n} %', { n: T.num(Math.abs(v) * 100, 1) }) },
  { k: 'q', name: () => T('Первые неровности'), lo: -2, hi: 3, own: 0, of: x => 10 ** x, say: amount }];
const READY = [[() => T('Наша'), {}], [() => T('Тяжёлая'), { g: 4 }], [() => T('Лёгкая'), { g: -3 }], [() => T('Пустая'), { l: 4.2 }], [() => T('Сжатие'), { l: -3 }], [() => T('Без углерода'), { s: .03 }], [() => T('Чёрные дыры'), { q: 2.4 }]];
const MADE = [
  { k: 'weak', name: () => T('Слабое взаимодействие'), text: () => T('Оно превращает протоны в нейтроны: с этого начинается горение Солнца.'), of: [[true, () => T('Как у нас')], [false, () => T('Нет')]] },
  { k: 'dark', name: () => T('Тёмная материя'), text: () => T('Её в пять раз больше обычной. Она первой собирается в сгустки и тянет за собой газ.'), of: [[true, () => T('Как у нас')], [false, () => T('Нет')]] },
  { k: 'even', name: () => T('Антивещество'), text: () => T('Встретившись с веществом, оно исчезает вместе с ним, остаётся свет.'), of: [[false, () => T('Почти нет')], [true, () => T('Поровну')]] }];
const x = {}, made = { weak: true, dark: true, even: false }, st = { tab: 'numbers', now: 0, play: 0, dims: 4, view: 'whole', twice: false, hid: .6, at: 0, yaw: .5, pitch: .35 }; for (const d of DIALS) x[d.k] = d.own;
let u, home; const law = (o = x) => Object.assign(Object.fromEntries(DIALS.map(d => [d.k, d.of(o[d.k])])), made), plain = () => made.weak && made.dark && !made.even, same = () => plain() && DIALS.every(d => Math.abs(x[d.k] - d.own) < 1e-6), dims = () => st.tab === 'dims', level = r => Math.min(...Object.values(r.links));

// ---- what is said of a universe
function verdict(r) {
  const L = r.links;
  if (same()) return [T('Это наша Вселенная'), T('Звёзды горят миллиарды лет, вокруг них есть планеты, а на одной из них живём мы.')];
  if (r.even) return [T('Остался почти один свет'), T('Вещество и антивещество уничтожили друг друга в первые секунды.')];
  if (!r.hydrogen) return [T('Здесь нет водорода'), T('Протоны превратились в нейтроны. Не из чего сделать ни звезду, ни воду.')];
  if (!r.dark_ && !L.stars) return [T('Газ так и не собрался'), T('Без тёмной материи обычному веществу не хватило времени стать галактиками.')];
  if (r.cold || r.firstStars === Infinity) return [T('Здесь всегда темно'), T('Газ так и не собрался, и звёзды не зажглись.')];
  if (r.holes) return [T('Почти всё упало в чёрные дыры'), T('Вещество сжалось раньше, чем успело стать звёздами.')];
  if (!L.galaxies) return [T('Галактик не будет'), T('Пространство разлетелось раньше, чем вещество собралось.')];
  if (!r.deuteron) return [T('Звёзды светят, пока сжимаются'), T('Водород в них не горит: первая же ступень распадается.')];
  if (!r.burn) return [T('Звёзды не могут загореться'), T('Гравитация разрушает их раньше, чем внутри начнётся горение.')];
  if (r.crunch && r.crunch < 2e10) return [T('Всё сожмётся обратно'), T('Эта вселенная закончится через {x} после начала.', { x: years(r.crunch) })];
  if (!L.time) return [T('Звёзды гаснут за {x}', { x: years(r.small.life) }), T('Жизни не хватило бы времени.')];
  if (!L.carbon) return [r.hoyle > 0 ? T('Здесь почти нет углерода') : T('Здесь почти нет кислорода'), T('Звёзды горят, но не создают того, из чего сделаны мы.')];
  if (!r.weak && level(r) === 2) return [T('Звёзды горят и без слабого взаимодействия'), T('Они начинают не с водорода, а с дейтерия, и светят миллиарды лет.')];
  if (level(r) === 2) return [T('Здесь могла бы быть жизнь'), T('Звезда вроде Солнца горит {x}.', { x: years(r.sun.life) })];
  if (r.crowded) return [T('Здесь слишком тесно'), T('Соседние звёзды сбивают планеты с их орбит.')];
  if (L.galaxies === 1) return [T('Галактики здесь редкость'), T('Почти всё вещество навсегда осталось рассеянным.')];
  if (L.time === 1) return [T('Жизни пришлось бы спешить'), T('Даже самые малые звёзды светят {x}.', { x: years(r.room) })];
  if (r.helium > .9) return [T('Почти весь водород сгорел в начале'), T('Воды здесь было бы очень мало.')];
  return [T('Для жизни здесь трудно'), T('Звёзды есть, но углерода или кислорода мало.')];
}
const SIGN = [['zero', 'M5 5l12 12M17 5L5 17', () => T('нет')], ['one', 'M3 12q4-6 8 0t8 0', () => T('на грани')], ['two', 'M4 12l5 5L18 6', () => T('достаточно')]];
const rows = list => { $('.links').innerHTML = list.map(([k, n, t]) => `<div>${k == null ? '' : `<svg viewBox="0 0 22 22" class="${SIGN[k][0]}" role="img" aria-label="${SIGN[k][2]()}"><path d="${SIGN[k][1]}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`}<dt>${n}</dt><dd>${t}</dd></div>`).join(''); $('.links').classList.toggle('bare', list[0] && list[0][0] == null); };
function links(r) {
  const L = r.links, p = Math.min(99, r.lumps * 100), s = r.sun, e = r.earth;
  rows([
    [L.galaxies, T('Галактики'), !L.galaxies ? r.holes ? T('вместо них чёрные дыры') : T('не собрались') : p < 1 ? T('соберут меньше 1 % вещества') : T('соберут {n} % вещества', { n: T.num(p) })],
    [L.stars, T('Свет звёзд'), !L.stars ? T('не загорелись') : !r.burn ? T('светят, пока сжимаются') : T('как Солнце: {a}, самые малые: {b}', { a: years(s.life), b: years(r.small.life) })],
    [L.planets, T('Планеты'), !L.planets ? T('не из чего или негде') : r.crowded ? T('есть, но ненадолго') : Math.abs(Math.log(e)) < .05 ? s && Math.abs(s.year - 1) > .05 && r.weak ? T('как Земля, год {x}', { x: years(s.year) }) : T('как Земля') : (e > 1 ? times(e, 'с воздухом: тяжелее Земли в {n} раз', '') : times(e, '', 'с воздухом: легче Земли в {n} раз'))],
    [L.carbon, T('Углерод и кислород'), [T('почти нет'), T('мало'), T('достаточно')][L.carbon]],
    [L.time, T('Время для жизни'), [T('не хватает'), T('на грани'), T('хватает')][L.time]]]);
}
// Spaces of other numbers of dimensions: what is known of them (Ehrenfest 1917, Tegmark 1997, Scargill 2019)
function space() {
  const n = st.dims;
  if (st.view === 'orbit') {
    if (st.twice) { rows([[1, T('Планеты'), T('одно начало, много продолжений')], [1, T('Атомы'), T('частицы могут распадаться сами')], [0, T('Предсказуемое будущее'), T('прошлого мало, чтобы узнать его')], [0, T('Сложная жизнь'), T('ей не на что опереться')]]); return [T('Будущее нельзя предсказать'), T('При двух временах одно и то же начало ведёт к разным событиям.')]; }
    const pull = n === 1 ? T('не слабеет с расстоянием') : T('вдвое дальше: слабее в {n} раз', { n: 2 ** (n - 1) });
    rows([[[0, 1, 2, 0, 0, 0][n - 1], T('Планеты'), [T('соседа не обойти, только упасть'), T('не улетят, но круг не замкнут'), T('орбиты держатся миллиарды лет'), T('орбиты не держатся')][Math.min(n, 4) - 1]],
      [[1, 1, 2, 0, 0, 0][n - 1], T('Атомы'), n < 3 ? T('электрон не оторвать, химия бедная') : n === 3 ? T('устойчивы') : T('электрон падает на ядро или улетает')],
      [n === 3 ? 2 : 1, T('Гравитация'), T.code === 'ru' && (n === 2 || n === 3) ? bend(pull) : pull], [2, T('Предсказуемое будущее'), LIKE()],
      [[0, 1, 2, 0, 0, 0][n - 1], T('Сложная жизнь'), [T('на прямой негде жить'), T('об этом спорят'), LIKE(), T('не из чего')][Math.min(n, 4) - 1]]]);
    return [
      [T('На прямой не разойтись'), T('Есть только «вперёд» и «назад». Всё, что падает, упадёт.')], [T('В плоском мире орбита не замыкается'), T('Зато улететь от звезды нельзя: тяготение держит на любом расстоянии.')],
      [T('Здесь орбиты держатся'), T('Подтолкните планету: она перейдёт на другую орбиту и останется рядом со звездой.')], [T('Орбиты не держатся'), T('Малейший толчок, и планета падает на звезду или улетает навсегда.')]][Math.min(n, 4) - 1];
  }
  if (st.view === 'closed') {
    const light = x => T('{x} световых лет', { x: T(x < 1e3 ? '{n} млрд' : '{n} трлн', { n: T.num(x < 1e3 ? x : x / 1e3, 1), e: T.num(x * 10) }) });
    if (n === 3) { rows([[null, T('Мы видим'), T('{x} во все стороны', { x: light(46) })], [null, T('Путь вокруг'), T('не меньше {x}', { x: light(Math.floor(6.28318 * ROUND / 100) * 100) })], [null, T('Замкнута ли она'), T('пока неизвестно')]]); return [T('Наша Вселенная, если она замкнута'), T('Всё пространство: поверхность четырёхмерного шара. Края нет, и летя прямо, вернёшься туда, откуда вылетел.')]; }
    rows([[null, T('Направлений'), T.num(2 * n)], [null, T('Орбиты'), [T('их нет'), T('есть, но не замкнуты'), '', T('не держатся')][Math.min(n, 4) - 1]]]);
    return [[T('Вселенная с одним измерением'), T('Вся она: кольцо. Можно лететь только вперёд и назад, и оба пути ведут по кругу.')], [T('Вселенная с двумя измерениями'), T('Вся она: поверхность обычного шара. Её жители не знают, что такое «вверх».')], 0, [T('Вселенная с четырьмя измерениями'), T('Вся она: поверхность пятимерного шара. Мы видим только её тень.')], [T('Вселенная с пятью измерениями'), T('Вся она: поверхность шестимерного шара. Мы видим только её тень.')], [T('Вселенная с шестью измерениями'), T('Вся она: поверхность семимерного шара. Мы видим только её тень.')]][n - 1];
  }
  const N = T.num, wall = [T('2 точки'), T('4 отрезка'), T('6 квадратов'), T('8 обычных кубов'), T('10 четырёхмерных кубов'), T('12 пятимерных кубов')][n - 1], name = [T('Отрезок'), T('Квадрат'), T('Куб'), T('Куб в четырёх измерениях'), T('Куб в пяти измерениях'), T('Куб в шести измерениях')][n - 1];
  rows([[null, T('Вершины'), N(2 ** n)], [null, T('Рёбра'), N(n * 2 ** (n - 1))], [null, T('Граница'), wall]]);
  if (st.view === 'cut') return [T('Он проходит сквозь наш мир'), T('Видна только часть, попавшая в наше пространство. Куб, проходя сквозь лист бумаги, был бы на нём пятном, которое растёт и тает.')];
  return [name, n < 4 ? T('Потяните, чтобы повернуть.') : T('Это его тень. Цвет показывает место в четвёртом измерении: жёлтое ближе к нам, синее дальше.')];
}

// ---- the line of time: a logarithm of years, the same for every universe
const T0 = 2, T1 = 18, part = t => clamp((Math.log10(Math.max(t, 1)) - T0) / (T1 - T0), 0, 1), year = f => 10 ** (T0 + f * (T1 - T0)), end = r => r.crunch ? part(r.crunch) : 1, late = r => Math.min(r.dark, r.galaxies * 10 + 3 * r.sun.life);
function era(r, t) {
  if (r.crunch && t >= r.crunch * .985) return T('Всё сжимается в точку'); if (t < r.light) return T('Раскалённый туман'); if (!r.links.stars) return r.holes && t >= r.firstStars ? T('Чёрные дыры и темнота') : T('Темнота');
  if (t < r.firstStars) return T('Темнота, звёзд ещё нет'); if (t >= r.dark) return T('Последние звёзды погасли'); if (t < r.galaxies) return T('Первые звёзды'); if (r.burn && t > late(r)) return T('Остались только малые звёзды');
  return r.crunch && t > r.crunch / 2 ? T('Пространство сжимается') : T('Галактики и звёзды');
}
function bloom(r) { if (same()) return 13.8e9; const top = r.dark === Infinity || r.dark <= r.firstStars ? r.firstStars < Infinity ? r.firstStars * 3 : 1e10 : r.dark, a = r.galaxies < Infinity ? r.galaxies : Math.min(r.firstStars, 1e10); return Math.min(a * 8.5, a + (top - a) * .5, (r.crunch || Infinity) * .6); }
function fit(c, most = 2) { const k = Math.min(most, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, W = Math.round(w * k), H = Math.round(h * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; }
function strip(g, r, w, y, h) {
  g.save(); g.beginPath(); g.rect(0, y, w * end(r), h); g.clip(); g.fillStyle = '#1b2440'; g.fillRect(0, y, w, h); const a = part(r.light) * w, f = g.createLinearGradient(0, 0, Math.max(a, 1), 0); f.addColorStop(0, '#fff1d0'); f.addColorStop(1, '#e8793a'); g.fillStyle = f; g.fillRect(0, y, a, h);
  if (r.links.stars && r.dark > r.firstStars) { const b = part(r.firstStars) * w, c = part(r.dark) * w, m = r.burn ? part(late(r)) * w : c, q = g.createLinearGradient(b, 0, Math.max(c, b + 1), 0), k = clamp((m - b) / Math.max(1, c - b), .02, .98); q.addColorStop(0, '#9fc0ff'); q.addColorStop(k * .5, '#fff'); q.addColorStop(k, '#ffe2a8'); q.addColorStop(1, '#c9543a'); g.fillStyle = q; g.fillRect(b, y, c - b, h); }
  g.restore();
}
const face = () => getComputedStyle(el).fontFamily;
function line() {
  const [g, w] = fit($('.line canvas')); if (!w) return; strip(g, u, w, 16, 12); g.globalAlpha = .55; strip(g, home, w, 36, 4); g.globalAlpha = 1; g.fillStyle = '#c8d2e8'; g.font = '13px ' + face(); g.textBaseline = 'top'; g.textAlign = 'center';
  const small = w < 560; for (const p of [3, 6, 9, 12, 15]) { if (small && (p % 6 !== 3 || p > 12 && !same())) continue; const X = (p - T0) / (T1 - T0) * w; g.fillRect(X, 43, 1, 5); { const t = years(10 ** p), half = g.measureText(t).width / 2; g.fillText(t, clamp(X, half, w - half), 51); } }
  if (!same()) { g.textAlign = 'right'; g.fillText(T('Наша').toLowerCase(), w, small ? 51 : 43); } if (u.crunch) { g.fillStyle = '#ff9d86'; g.fillRect(end(u) * w - 1.5, 11, 3, 22); }
  g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 6; g.beginPath(); g.arc(part(st.now) * w, 22, 11, 0, 7); g.fill(); g.shadowBlur = 0;
  const i = $('.line input'); i.value = part(st.now) * 1000; i.setAttribute('aria-valuetext', years(st.now, true) + '. ' + era(u, st.now)); $('.now b').textContent = years(st.now, true); $('.now span').textContent = era(u, st.now);
}

// ---- the web: dots of matter that gather along waves, and lumps that light up
let seed = 7; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; const dots = [], lumps = []; let glow, ember, hole;
const disc = (size, paint) => { const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size / 2); return c; }, spot = stops => disc(64, (g, r) => { const f = g.createRadialGradient(r, r, 0, r, r, r); for (const [a, c] of stops) f.addColorStop(a, c); g.fillStyle = f; g.fillRect(0, 0, 64, 64); });
function sow() {
  const waves = Array.from({ length: 46 }, () => { const k = 1.2 + rnd() * rnd() * 9, a = rnd() * 6.283; return [Math.cos(a) * k, Math.sin(a) * k, rnd() * 6.283, 1 / k ** 1.9 * (.6 + rnd() * .8)]; }), NX = slim ? 72 : 132, NY = slim ? 52 : 78;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const X = (i + rnd()) / NX * 2.2 - .1, Y = (j + rnd()) / NY * 1.3 - .1; let a = 0, b = 0, d = 0; for (const [p, q, f, m] of waves) { const w = p * X * 3 + q * Y * 3 + f, s = Math.sin(w) * m; a += s * p; b += s * q; d -= Math.cos(w) * m * (p * p + q * q); } dots.push([X, Y, a * .055, b * .055, d]); }
  for (const d of [...dots].sort((a, b) => b[4] - a[4])) { if (lumps.length >= (slim ? 34 : 80)) break; if (lumps.every(e => (e[0] - d[0]) ** 2 + (e[1] - d[1]) ** 2 > .0045)) lumps.push([...d, rnd(), rnd()]); }
  glow = spot([[0, '#fff'], [.12, '#dbe6ffcc'], [.4, '#8fb0ff44'], [1, '#6a8cff00']]); ember = spot([[0, '#ffcaa0'], [.15, '#e8683acc'], [1, '#a0301000']]);
  hole = spot([[0, '#ffe9c8'], [.14, '#ffe9c8'], [.35, '#ff9a4a99'], [1, '#ff6a2000']]); { const g = hole.getContext('2d'); g.fillStyle = '#000'; g.beginPath(); g.arc(32, 32, 9, 0, 7); g.fill(); }
}
function web(empty) {
  const [g, w, h] = fit($('.web'), 1.5), big = Math.max(w / 2, h / 1.1), X0 = w / 2, Y0 = h / 2; g.fillStyle = '#050611'; g.fillRect(0, 0, w, h);
  if (empty) { g.fillStyle = '#8fa2d8'; dots.forEach((p, i) => { if (i % 9) return; g.globalAlpha = .12 + (i % 7) * .05; g.fillRect(X0 + (p[0] - 1) * big, Y0 + (p[1] - .55) * big, 1.4, 1.4); }); g.globalAlpha = 1; return; }      // a space of another kind has no web of ours: only a faint dust
  const r = u, t = st.now, grown = t < r.light * .3 ? 0 : r.grown(t), d = Math.min(1.05, grown * .95), hot = t < r.light ? 1 : Math.max(0, 1 - Math.log10(t / r.light) * 1.6), shut = r.crunch && t > r.crunch * .8 ? ((t / r.crunch - .8) / .2) ** 3 : 0, fire = Math.min(1, Math.max(hot, shut, r.even ? .18 : 0));
  const lit = r.links.stars > 0 && t >= r.firstStars && t < r.dark, old = lit && r.burn && t > late(r), gone = r.links.stars > 0 && t >= r.dark, dim = r.even ? .12 : gone || !r.links.stars && !r.holes ? .5 : 1, wide = 1 - .35 * shut, s = slim ? 1.3 : 1.5;
  g.globalCompositeOperation = 'lighter'; g.fillStyle = gone ? '#4a5170' : '#7f93cf'; g.globalAlpha = (slim ? .5 : .42) * dim * (1 - fire * .6);
  for (const p of dots) { const X = X0 + (p[0] + p[2] * d - 1) * big * wide, Y = Y0 + (p[1] + p[3] * d - .55) * big * wide; if (X > -4 && X < w + 4 && Y > -4 && Y < h + 4) g.fillRect(X, Y, s, s); }
  if (!r.even && t >= r.firstStars && t > r.light) for (const p of lumps) {
    const k = clamp((grown * 2.4 - .35 - p[5] * .9) * 1.6, 0, 1); if (k <= 0 && !(t < r.galaxies * 1.5 || r.galaxies === Infinity)) continue; const a = k > 0 ? k : .35, q = (k > 0 ? 10 + 26 * p[6] * k : 7) * (slim ? .75 : 1) * (r.crowded ? 1.3 : 1), X = X0 + (p[0] + p[2] * d - 1) * big * wide, Y = Y0 + (p[1] + p[3] * d - .55) * big * wide;
    g.globalAlpha = a * (gone ? .12 : .95); if (r.holes && k > 0) { g.globalCompositeOperation = 'source-over'; g.drawImage(hole, X - q, Y - q, 2 * q, 2 * q); g.globalCompositeOperation = 'lighter'; } else if (lit || gone) g.drawImage(old || gone ? ember : glow, X - q, Y - q, 2 * q, 2 * q);
  }
  if (fire > 0) { const f = g.createRadialGradient(X0, Y0, 0, X0, Y0, Math.max(w, h) * .75); f.addColorStop(0, '#ffd9a0'); f.addColorStop(.5, '#e5793c'); f.addColorStop(1, '#7a2b14'); g.globalAlpha = fire * .92; g.fillStyle = f; g.fillRect(0, 0, w, h); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// ---- the star, its planet, and the Sun beside it
const tone = K => { const t = clamp(K / 100, 10, 400), c = v => Math.round(clamp(v, 0, 255)); return [t <= 66 ? 255 : c(329.7 * (t - 60) ** -.1332), t <= 66 ? c(99.47 * Math.log(t) - 161.1) : c(288.1 * (t - 60) ** -.0755), t >= 66 ? 255 : t <= 19 ? 0 : c(138.5 * Math.log(t - 10) - 305)]; };
const mix = (c, k, to = 255) => `rgb(${c.map(v => Math.round(v + (to - v) * k))})`, skin = new Map();
function ball(K) {
  const key = Math.round(Math.log(K) * 30); let c = skin.get(key); if (c) return c; const rgb = tone(K), S = slim ? 260 : 460;
  c = disc(S, (g, r) => { const f = g.createRadialGradient(r, r, 0, r, r, r); f.addColorStop(0, mix(rgb, .75)); f.addColorStop(.6, mix(rgb, .35)); f.addColorStop(.9, mix(rgb, .04, 0)); f.addColorStop(1, mix(rgb, .24, 0)); g.fillStyle = f; g.beginPath(); g.arc(r, r, r - .5, 0, 7); g.fill(); g.clip();
    for (const [n, k] of [[r * .55 | 0, .2], [r * .2 | 0, .13], [14, .1]]) { seed = 11 + n; const m = disc(n, q => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = rnd(); q.globalAlpha = Math.abs(v - .5) * 2; q.fillStyle = v > .5 ? mix(rgb, .95) : mix(rgb, .3, 0); q.fillRect(i, j, 1, 1); } }); g.globalAlpha = k; g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, 2 * r, 2 * r); } });
  if (skin.size > 30) skin.clear(); skin.set(key, c); return c;
}
const halo = (g, X, Y, R, rgb) => { g.globalCompositeOperation = 'lighter'; const q = R * 2.9 + 20, f = g.createRadialGradient(X, Y, R * .6, X, Y, q); f.addColorStop(0, `rgba(${rgb},.6)`); f.addColorStop(.35, `rgba(${rgb},.16)`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(X - q, Y - q, 2 * q, 2 * q); g.globalCompositeOperation = 'source-over'; };
const globe = (g, X, Y, q, blue = true, sx = -.5, sy = -.3) => { const b = g.createRadialGradient(X + q * sx, Y + q * sy, 0, X, Y, q * 1.05); b.addColorStop(0, blue ? '#d8efff' : '#e6d3bf'); b.addColorStop(.5, blue ? '#4b86b8' : '#94785f'); b.addColorStop(1, '#0a1222'); g.fillStyle = b; g.beginPath(); g.arc(X, Y, q, 0, 7); g.fill(); };
// Where the picture has room: between the words and the panel, over the deck; on a phone in the picture at the top
const stage = (w, h) => w > 820 ? [w * .53, (h - 170) * .5, Math.min(w * .105, h * .17)] : [w * .6, h * .36, Math.min(w * .15, h * .19)];
function star() {
  const [g, w, h] = fit($('.star')), r = u, t = st.now; if (r.even || t < r.firstStars || t >= r.dark || r.crunch && t > r.crunch * .93 || !r.links.stars || t < r.light) return;
  const wide = w > 820, [cx, cy, base] = stage(w, h), s = r.burn ? t > late(r) ? r.small : r.sun : { R: 2, T: 3600 }, R = clamp(base * Math.max(s.R, 1e-9) ** .17 * (s.R < .02 ? (s.R / .02) ** .12 : 1), 3, base * 1.75), far = wide ? w * .155 : w * .27, on = r.links.planets > 0 && r.burn;
  halo(g, cx, cy, R, tone(s.T)); const path = (a, b) => { g.beginPath(); g.ellipse(cx, cy, far, far * .24, -.12, a, b); g.stroke(); }; g.strokeStyle = r.links.planets === 2 ? '#ffffff59' : '#ffd98a59'; g.lineWidth = 1.2; const dash = r.links.planets === 1 ? [3, 7] : [];
  if (on) { g.setLineDash(dash); path(Math.PI, 2 * Math.PI); } g.setLineDash([]); g.drawImage(ball(s.T), cx - R, cy - R, 2 * R, 2 * R);
  if (on) { g.setLineDash(dash); path(0, Math.PI); g.setLineDash([]); const c = Math.cos(.75) * far, q = Math.sin(.75) * far * .24; globe(g, cx + c * Math.cos(.12) + q * Math.sin(.12), cy - c * Math.sin(.12) + q * Math.cos(.12), (wide ? 11 : 7) * clamp(r.earthR ** .17, .4, 1.9), r.links.carbon === 2); }
  g.font = `500 ${wide ? 15 : 13}px ${face()}`; g.textAlign = 'center'; g.fillStyle = '#e6ecf8'; g.shadowColor = '#050611'; g.shadowBlur = 8;
  if (r.burn && Math.abs(Math.log(s.R)) > .15) { g.save(); g.setLineDash([4, 5]); g.strokeStyle = R > base ? '#1a0f08b0' : '#ffffffa0'; g.lineWidth = 1.3; g.beginPath(); g.arc(cx, cy, base, 0, 7); g.stroke(); g.restore(); { const in_ = R > base; if (in_) { g.fillStyle = '#1a0f08'; g.shadowBlur = 0; } g.fillText(T('Солнце'), cx, cy - base + (in_ ? 20 : -9)); g.fillStyle = '#e6ecf8'; g.shadowBlur = 8; } }
  if (r.burn) { const text = T(s === r.small ? 'Малая звезда: {a} км в радиусе, {b} К' : 'Звезда: {a} км в радиусе, {b} К', { a: T.num(two(s.R * 695700)), b: T.num(two(s.T)) }), half = g.measureText(text).width / 2 + 8; g.fillText(text, wide ? cx : clamp(cx, half, w - half), cy + Math.max(R, base) + (wide ? 34 : 20)); } g.shadowBlur = 0;
}

// ---- bodies of many dimensions: the shadow of the whole, or what of it lies in our space
const near4 = [255, 217, 138], far4 = [92, 138, 255], blend = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`;
const turned = p => { const c = Math.cos(st.yaw), s = Math.sin(st.yaw), a = p[0] * c + p[2] * s, z = p[2] * c - p[0] * s, C = Math.cos(st.pitch), S = Math.sin(st.pitch); return [a, p[1] * C - z * S, p[1] * S + z * C]; };
function whole() {
  const [g, w, h] = fit($('.star')), n = st.dims, [cx, cy, base] = stage(w, h), m = U.unit(n); if (n > 3) { U.spin(m, 2, 3, st.hid); U.spin(m, 0, 3, st.hid * .5); } if (n > 4) { U.spin(m, 1, 4, st.hid * .8 + .3); U.spin(m, 3, 4, .5); } if (n > 5) { U.spin(m, 0, 5, st.hid * .6 + .4); U.spin(m, 4, 5, .6); }
  const s = U.shade(n, m), size = base * [1.3, 1.2, 1, .74, .54, .35][n - 1], P = s.points.map(p => { let k = 1, q = [p[0], p[1] || 0, p[2] || 0]; for (let i = n - 1; i > 2; i--) k *= 3.4 / (3.4 - p[i]); q = n > 2 ? turned(q.map(v => v * k)) : q; const l = n > 2 ? 7 / (7 - q[2]) : 1; return [cx + q[0] * size * l, cy - q[1] * size * l, q[2], n > 3 ? clamp((p[3] + 2) / 4, 0, 1) : .75]; });
  g.lineCap = 'round'; for (const [a, b] of s.edges.map(e => [P[e[0]], P[e[1]]]).sort((a, b) => a[0][2] + a[1][2] - b[0][2] - b[1][2])) {
    const k = clamp(.55 + (a[2] + b[2]) * .13, .28, 1), f = g.createLinearGradient(a[0], a[1], b[0] + .01, b[1]); f.addColorStop(0, blend(far4, near4, a[3])); f.addColorStop(1, blend(far4, near4, b[3])); g.strokeStyle = '#050611'; g.globalAlpha = .75; g.lineWidth = (slim ? 5 : 7) * (n > 4 ? .6 : 1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = f; g.globalAlpha = k; g.lineWidth = (slim ? 2 : 3) * (n > 4 ? .65 : 1); g.stroke(); }
  g.globalAlpha = 1; for (const p of P) { g.fillStyle = blend(far4, near4, p[3]); g.beginPath(); g.arc(p[0], p[1], (slim ? 3 : 4.5) * (n > 4 ? .65 : 1), 0, 7); g.fill(); }
}
// Our space meets the cube corner first: its longest diagonal lies along the way it moves. A small tilt keeps corners from falling together.
const slant = n => { const m = [Array(n).fill(1 / Math.sqrt(n))]; for (let i = 0; m.length < n; i++) { let v = Array.from({ length: n }, (_, j) => +(i === j)); for (const r of m) { const d = r.reduce((q, a, j) => q + a * v[j], 0); v = v.map((a, j) => a - d * r[j]); } const l = Math.hypot(...v); if (l > 1e-6) m.push(v.map(a => a / l)); } m.push(m.shift()); for (let a = 0; a < 3; a++) U.spin(m, a, n - 1, .07 + a * .05); return m; };
function cut() {
  const [g, w, h] = fit($('.star')), n = st.dims, [cx, cy, base] = stage(w, h), m = slant(n), at = Array(n - 3).fill(.11); at[n - 4] = st.at * Math.sqrt(n) * 1.06; const c = U.cut(n, m, at), size = base * [1, .84, .74][n - 4];
  const flat = p => { const q = turned(p), k = 8 / (8 - q[2]); return [cx + q[0] * size * k, cy - q[1] * size * k, q[2]]; }, L = [-.4, .65, .65], faces = c.faces.map(f => ({ ...f, N: turned(f.normal), P: f.points.map(flat) })); halo(g, cx, cy, base * .9, [90, 120, 220]);
  for (const f of faces) { const q = turned(f.points[0]), ahead = f.N[0] * -q[0] + f.N[1] * -q[1] + f.N[2] * (8 - q[2]) > 0; f.ahead = ahead; } g.lineJoin = 'round';
  for (const f of faces.sort((a, b) => a.ahead - b.ahead)) { const light = clamp(f.N[0] * L[0] + f.N[1] * L[1] + f.N[2] * L[2], 0, 1), rgb = [[255, 217, 138], [141, 255, 208], [142, 176, 255], [255, 157, 134], [205, 160, 255], [160, 226, 255]][f.wall >> 1].map(v => v * (.45 + .55 * light)); g.beginPath(); f.P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.globalAlpha = f.ahead ? .86 : .5; g.fillStyle = `rgb(${rgb.map(Math.round)})`; g.fill(); g.globalAlpha = f.ahead ? .95 : .3; g.strokeStyle = '#f3f6fb'; g.lineWidth = slim ? 1.2 : 1.6; g.stroke(); }
  g.globalAlpha = 1; if (!c.corners.length) { g.fillStyle = '#c8d2e8'; g.font = `500 ${slim ? 14 : 17}px ${face()}`; g.textAlign = 'center'; g.fillText(T('Он рядом, но его не видно'), clamp(cx, 110, w - 110), cy); }
}

// ---- a whole universe of n dimensions, if its space is closed: the surface of a ball of n + 1 dimensions. It has no edge, and whoever flies straight comes back.
// Ours is n = 3. Its radius is the smallest that the measured curvature allows (Planck 2018, paper X: above 81 Gpc at 95 %), so the part we see is a cap of SEEN radians.
const ROUND = 81 * 3.2616, SEEN = 46.5 / ROUND, crowds = {}, norm = v => { const l = Math.hypot(...v); return v.map(a => a / l); };
function people(n) {      // drawn galaxies: gathered along threads between knots, as in the web
  if (crowds[n]) return crowds[n]; seed = 21; const N = n + 1, any = () => norm(Array.from({ length: N }, () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.28318 * rnd()))), knots = Array.from({ length: n === 1 ? 14 : 90 }, any), many = (slim ? 1100 : 2600) * (n === 1 ? .25 : 1), dots = [];
  const pairs = knots.flatMap((a, i) => knots.map((b, j) => [a.reduce((q, v, k) => q + v * b[k], 0), a, b, j]).filter(q => q[3] !== i).sort((x, y) => y[0] - x[0]).slice(0, 3));
  while (dots.length < many) { const [, a, b] = pairs[Math.floor(rnd() * pairs.length)], t = rnd() < .35 ? rnd() * .1 : rnd(), w = .02 + .05 * rnd(), q = any(); dots.push([norm(a.map((v, k) => v * (1 - t) + b[k] * t + q[k] * w)), .5 + rnd() * rnd() * 1.6]); }
  const c = U.shade(N, U.unit(N)), bits = n > 4 ? 3 : 8; return crowds[n] = { dots, ribs: n === 1 ? [Array.from({ length: 73 }, (_, i) => [Math.cos(i * Math.PI / 36), Math.sin(i * Math.PI / 36)])] : c.edges.map(([a, b]) => Array.from({ length: bits + 1 }, (_, i) => norm(c.points[a].map((v, k) => v + (c.points[b][k] - v) * i / bits)))) };      // the edges of the cube, laid upon the ball
}
const SHADES = Array.from({ length: 33 }, (_, i) => blend(far4, near4, i / 32)), shade_ = k => SHADES[Math.round(clamp(k, 0, 1) * 32)];
function closed() {
  const n = st.dims, { dots, ribs } = people(n), [g, w, h] = fit($('.star')), [cx, cy, base] = stage(w, h), m = U.unit(n + 1); U.spin(m, 0, n, st.hid); if (n > 2) U.spin(m, 1, 2, .5); if (n > 3) U.spin(m, 1, n, .6); const size = base * (n > 2 ? 1.3 : 1.45);
  const on = v => { const p = m.map(r => { let q = 0; for (let i = 0; i <= n; i++) q += r[i] * v[i]; return q; }); let k = 1; for (let i = n; i > 2; i--) k *= 2.3 / (2.3 - p[i]); const q = turned(n === 1 ? [p[0], 0, p[1]] : [p[0] * k, p[1] * k, p[2] * k]), l = 7 / (7 - q[2]); return [cx + q[0] * size * l, cy - q[1] * size * l, q[2], n > 2 ? (p[n] + 1) / 2 : (q[2] + 1) / 2, k * l]; };
  { const f = g.createRadialGradient(cx, cy, 0, cx, cy, size * 1.7); f.addColorStop(0, `rgba(70,100,200,${n > 2 ? .2 : .09})`); f.addColorStop(1, 'rgba(70,100,200,0)'); g.fillStyle = f; g.fillRect(cx - size * 1.7, cy - size * 1.7, size * 3.4, size * 3.4); } g.lineWidth = n === 1 ? 2 : 1; for (const a of ribs) { const P = a.map(on); for (let i = 1; i < P.length; i++) { g.globalAlpha = (.1 + .3 * P[i][3]) * (n > 4 ? .5 : 1); g.strokeStyle = shade_(P[i][3]); g.beginPath(); g.moveTo(P[i - 1][0], P[i - 1][1]); g.lineTo(P[i][0], P[i][1]); g.stroke(); } }
  g.globalCompositeOperation = 'lighter'; for (const [v, big] of dots) { const p = on(v), q = big * p[4] * (slim ? 1.25 : 1.6) * (n === 1 ? 1.6 : 1); g.globalAlpha = .35 + .65 * p[3]; g.fillStyle = shade_(p[3]); g.fillRect(p[0] - q / 2, p[1] - q / 2, q, q); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; if (n !== 3) return;
  // the part we see: a ball in our space, drawn by three rings around us
  const c = Math.cos(SEEN), z = Math.sin(SEEN), me = on([1, 0, 0, 0]); g.strokeStyle = '#8dffd0'; g.lineWidth = slim ? 1.5 : 2; g.globalAlpha = .55 + .45 * me[3]; for (const [i, j] of [[1, 2], [2, 3], [1, 3]]) { g.beginPath(); for (let t = 0; t <= 36; t++) { const v = [c, 0, 0, 0]; v[i] = z * Math.cos(t * Math.PI / 18); v[j] = z * Math.sin(t * Math.PI / 18); const p = on(v); t ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(me[0], me[1], slim ? 2.5 : 3.5, 0, 7); g.fill(); g.font = `500 ${slim ? 13 : 15}px ${face()}`; g.textAlign = 'center'; g.fillStyle = '#c9ffe8'; g.shadowColor = '#050611'; g.shadowBlur = 8; const text = T('Всё, что мы видим'), half = g.measureText(text).width / 2 + 8, lim = w > 820 ? $('.panel').offsetLeft : w; for (let i = 0; i < 2; i++) g.fillText(text, clamp(me[0], half, lim - half), me[1] - size * z * me[4] - 9); g.shadowBlur = 0;
}

// ---- one planet at one star
let bodies = [], sign = 1, rest = 0;
const SPEED = { 1: 0, 2: .8, 3: .92 };
function launch() { rest = 0; const n = st.dims; sign = -sign; bodies = st.twice ? Array.from({ length: slim ? 16 : 26 }, (_, i, a) => orbit(3, .62 + i * (slim ? 1.6 : 1) * .026)) : [orbit(n, SPEED[n] ?? 1 + sign * .003)]; for (const b of bodies) b.way = [[b.x, b.y]]; }
function step(dt) {
  let on = false; for (const b of bodies) { if (b.state !== 'flies') continue; on = true; for (let k = 0; k < 3; k++) { b.step(dt / 3); b.way.push([b.x, b.y]); } const most = st.twice ? 170 : 620; if (b.way.length > most) b.way.splice(0, b.way.length - most); }
  if (st.twice && bodies.length && (bodies.age = (bodies.age || 0) + dt) > 9) on = false; if (!on) { rest += dt; if (rest > (calm ? 1e9 : 3.4)) launch(); }
}
function planet() {
  const [g, w, h] = fit($('.star')), [cx, cy, base] = stage(w, h), k = base * (st.dims > 3 && !st.twice ? 1.05 : 1.15), R = Math.max(7, .13 * k), wide = w > 820, two_ = st.twice;
  if (st.dims === 1 && !two_) { g.strokeStyle = '#ffffff40'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - k * 1.7, cy); g.lineTo(cx + k * 1.7, cy); g.stroke(); } halo(g, cx, cy, R, tone(5772)); g.drawImage(ball(5772), cx - R, cy - R, 2 * R, 2 * R); g.lineWidth = two_ ? 1.1 : 1.6; g.lineCap = 'round';
  for (const [i, b] of bodies.entries()) {
    const rgb = two_ ? tone(2600 + i * 900 * (slim ? 1.6 : 1)) : [168, 205, 255], n = b.way.length, bits = two_ ? 5 : 14; for (let j = 0; j < bits; j++) { const a = Math.floor(n * j / bits), z = Math.min(n - 1, Math.floor(n * (j + 1) / bits)); if (z <= a) continue; g.strokeStyle = `rgba(${rgb},${(.08 + .75 * (j + 1) / bits) * (two_ ? .7 : 1)})`; g.beginPath(); for (let q = a; q <= z; q++) { const p = b.way[q]; q === a ? g.moveTo(cx + p[0] * k, cy - p[1] * k) : g.lineTo(cx + p[0] * k, cy - p[1] * k); } g.stroke(); }
    if (b.state !== 'fell') globe(g, cx + b.x * k, cy - b.y * k, two_ ? 3.5 : wide ? 9 : 6.5, true, -b.x * .4, b.y * .4);
  }
  if (st.view !== 'orbit') return; const b = bodies[0]; if (!b) return; $('.now b').textContent = two_ ? T('Одно начало') : b.state === 'fell' ? T('Упала на звезду') : b.state === 'gone' ? T('Улетела навсегда') : T('Оборотов: {n}', { n: T.num(Math.floor(b.turns)) }); $('.now span').textContent = two_ ? T('Каждая линия возможна') : '';
}

// ---- drawing only when there is something new
let raf = 0, then = 0; const wake = () => { if (!raf && el && !el.hidden && !document.hidden) { then = performance.now(); raf = requestAnimationFrame(tick); } };
function tick(t) {
  raf = 0; if (!el || el.hidden) return; const dt = clamp((t - then) / 1000, 0, .05); then = t; let more = false;
  if (!dims()) { if (st.play) { more = true; const lo = Math.max(0, part(u.light) - .06), hi = u.crunch ? end(u) : Math.min(1, part(u.dark === Infinity ? 1e13 : u.dark) + .05), f = part(st.now) + (hi - lo) * dt / (calm ? 6 : 15); st.now = f >= hi ? u.crunch ? u.crunch * .999 : year(hi) : year(f); if (f >= hi) { stop(); more = false; } } web(); star(); line(); }
  else {
    if (st.fresh) { st.fresh = false; web(true); }
    if (st.view === 'orbit') { if (st.play) { step(dt * 2.2); more = true; } planet(); }
    else { const i = $('.line input'); if (st.play) { more = true; if (st.view === 'cut') { st.at += dt * .2; if (st.at > 1) st.at = -1; } else if (st.dims < 4 && st.view !== 'closed') st.yaw += dt * .5; else st.hid = (st.hid + dt * (st.view === 'closed' ? .16 : .45)) % 6.28318; } st.view === 'cut' ? cut() : st.view === 'closed' ? closed() : whole(); const v = st.view === 'cut' ? (st.at + 1) * 500 : (st.dims < 4 && st.view !== 'closed' ? ((st.yaw / 6.28318) % 1 + 1) % 1 : st.hid / 6.28318) * 1000; i.value = v; i.style.setProperty('--p', v / 10 + '%'); i.setAttribute('aria-valuetext', T.num(v / 10) + ' %'); }
  }
  if (more) wake();
}
const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
function sign_() { $('.run').innerHTML = svg(st.play ? '<path d="M9 6v12M15 6v12"/>' : '<path d="M8 5.5v13l11-6.5z"/>'); $('.run').setAttribute('aria-label', T(st.play ? 'Остановить' : 'Показать движение')); }
function stop() { st.play = 0; sign_(); }
function play() { if (!dims()) { const lo = Math.max(0, part(u.light) - .06), hi = u.crunch ? end(u) : part(u.dark === Infinity ? 1e13 : u.dark) + .05, f = part(st.now); if (f < lo || f > hi - .35 * (hi - lo)) st.now = year(lo); } st.play = 1; sign_(); wake(); }

// ---- the panel
const COLOR = ['#5a6072', '#c79a4a', '#58d6a4']; let wait = 0;
// The colour under a slider: what would become of life if only this one were moved
function rails() { clearTimeout(wait); if (st.tab !== 'numbers') return; wait = setTimeout(() => { let i = 0; const next = () => { const d = DIALS[i++], c = d && $(`[data-dial=${d.k}] canvas`); if (!c) return; const n = slim ? 60 : 90, g = c.getContext('2d'); c.width = n * 4; c.height = 8; for (let j = 0; j < n; j++) { g.fillStyle = COLOR[level(make(law({ ...x, [d.k]: d.lo + (j + .5) / n * (d.hi - d.lo) })))]; g.fillRect(j * 4, 0, 4, 8); } wait = setTimeout(next); }; next(); }, 110); }
function told(keep) {
  let a, b; if (dims()) [a, b] = space(); else { u = make(law()); [a, b] = verdict(u); links(u); if (!keep) stop(); st.now = bloom(u); } $('.say h2').textContent = a; $('.say p').textContent = b;
  if (st.tab === 'numbers') { for (const d of DIALS) { const e = $(`[data-dial=${d.k}]`), i = e.querySelector('input'), s = d.say(d.of(x[d.k])); e.querySelector('output').textContent = s; i.setAttribute('aria-valuetext', s); e.classList.toggle('moved', Math.abs(x[d.k] - d.own) > 1e-6); if (document.activeElement !== i || !keep) i.value = (x[d.k] - d.lo) / (d.hi - d.lo) * 1000; }
    el.querySelectorAll('[data-ready]').forEach(e => e.setAttribute('aria-pressed', DIALS.every(d => Math.abs(x[d.k] - (READY[e.dataset.ready][1][d.k] ?? d.own)) < 1e-6))); rails(); }
  wake();
}
const seg = (name, label, list, chosen) => `<div class="seg" role="group" aria-label="${label}" data-seg="${name}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(chosen)}">${t}</button>`).join('')}</div>`;
// The little cube of n dimensions on its button, drawn by the same rule as the big one
const icon = n => { const m = U.unit(n); if (n > 2) { U.spin(m, 0, 2, .5); U.spin(m, 1, 2, .4); } if (n > 3) { U.spin(m, 2, 3, .5); } if (n > 4) U.spin(m, 1, 4, .7); if (n > 5) U.spin(m, 0, 5, .7); const s = U.shade(n, m), P = s.points.map(p => { let k = 9 / Math.sqrt(n); for (let i = 3; i < n; i++) k *= 3.4 / (3.4 - p[i]); return [16 + p[0] * k, 16 - (p[1] || 0) * k].map(v => v.toFixed(1)); }); return `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="${n > 4 ? .5 : n > 3 ? .9 : 1.6}" stroke-linecap="round" aria-hidden="true"><path d="${s.edges.map(([a, b]) => `M${P[a]}L${P[b]}`).join('')}"/></svg>`; };
function words() {
  $('.say h1').innerHTML = `${T('Другие вселенные')} <span>${T('гипотеза')}</span>`; $('.shut').innerHTML = `<span>${T('Закрыть')}</span>${svg('<path d="M6 6l12 12M18 6L6 18"/>')}`; $('.shut').setAttribute('aria-label', T('Закрыть')); $('.from').textContent = T('Источники');
  const p = $('.panel-in'), head = seg('tab', T('Что изменить'), [['numbers', T('Силы')], ['made', T('Состав')], ['dims', T('Измерения')]], st.tab), scroll = p.scrollTop;
  if (st.tab === 'numbers') p.innerHTML = head + DIALS.map(d => `<div class="dial-of" data-dial="${d.k}"><label for="mv-${d.k}">${d.name()}</label><output for="mv-${d.k}"></output><div class="rail"><canvas aria-hidden="true"></canvas><i style="left:calc(13px + (100% - 26px)*${(d.own - d.lo) / (d.hi - d.lo)})"></i><input type="range" id="mv-${d.k}" min="0" max="1000" step="1"></div></div>`).join('') + `<div class="ready">${READY.map(([n], i) => `<button type="button" class="chip" data-ready="${i}">${n()}</button>`).join('')}<button type="button" class="chip any">${T('Случайная')}</button></div>`;
  else if (st.tab === 'made') p.innerHTML = head + MADE.map(q => `<div class="part"><h3>${q.name()}</h3><p>${q.text()}</p>${seg(q.k, q.name(), q.of.map(([v, t]) => [v, t()]), made[q.k])}</div>`).join('');
  else p.innerHTML = head + `<div class="part"><h3>${T('Измерений пространства')}</h3><div class="many" role="group" aria-label="${T('Измерений пространства')}">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" data-n="${n}" aria-pressed="${n === st.dims}">${icon(n)}<b>${n}</b></button>`).join('')}</div></div><div class="part"><h3>${T('Что показать')}</h3><div class="shows">${[['whole', T('Тело целиком')], ['cut', T('Проход сквозь наш мир')], ['orbit', T('Планета у звезды')], ['closed', T('Вселенная целиком')]].map(([v, t]) => `<button type="button" class="chip" data-show="${v}" aria-pressed="${v === st.view}"${v === 'cut' && st.dims < 4 ? ' disabled' : ''}>${t}</button>`).join('')}</div></div>${st.view === 'orbit' ? `<div class="part"><h3>${T('Измерений времени')}</h3>${seg('twice', T('Измерений времени'), [[false, T('Одно')], [true, T('Два')]], st.twice)}</div>` : ''}`;
  p.scrollTop = scroll; el.dataset.tab = st.tab; el.dataset.view = dims() ? st.view : ''; el.classList.toggle('twice', st.twice); $('.line input').setAttribute('aria-label', dims() ? T('Движение') : T('Время от начала'));
  if (dims() && st.view !== 'orbit') { $('.now b').textContent = st.view === 'closed' ? T('Путь вокруг Вселенной') : st.view === 'cut' ? T('Четвёртое измерение') : st.dims < 4 ? T('Поворот') : T('Четвёртое измерение'); $('.now span').textContent = ''; } $('.push').innerHTML = `<button type="button" class="chip" data-push="1.05">${T('Подтолкнуть')}</button><button type="button" class="chip" data-push=".95">${T('Притормозить')}</button><button type="button" class="chip" data-push="0">${T('Заново')}</button>`; sign_(); told(true);
}
function pick(tab, more = {}) { Object.assign(st, { tab }, more); if (st.view === 'cut' && st.dims < 4) st.view = 'whole'; stop(); words(); if (dims()) { st.fresh = true; if (st.view === 'orbit') launch(); if (st.view === 'cut' && st.at === 0) st.at = -.55; if (!calm || st.view === 'orbit') play(); wake(); } else { st.now = bloom(u); wake(); } }

// ---- the sources: works by their own titles
const WORKS = [[() => T('Гравитация'), [['Adams 2008. Stars in other universes: stellar structure with different fundamental constants', 'https://arxiv.org/abs/0807.3697'], ['Adams 2015. Constraints on alternate universes: stars and habitable planets with different fundamental constants', 'https://arxiv.org/abs/1511.06958'], ['Adams 2019. The degree of fine-tuning in our universe – and others', 'https://arxiv.org/abs/1902.03928']]],
  [() => T('Тёмная энергия'), [['Martel, Shapiro, Weinberg 1998. Likely values of the cosmological constant', 'https://arxiv.org/abs/astro-ph/9701099'], ['Barnes et al. 2018. Galaxy formation efficiency and the multiverse explanation of the cosmological constant with EAGLE simulations', 'https://arxiv.org/abs/1801.08781'], ['Peacock 2007. Testing anthropic predictions for Λ and the CMB temperature', 'https://arxiv.org/abs/0705.0898']]],
  [() => T('Электромагнетизм'), [['Borsányi et al. 2015. Ab initio calculation of the neutron–proton mass difference', 'https://arxiv.org/abs/1406.4088']]],
  [() => T('Сильное взаимодействие'), [['Oberhummer, Csótó, Schlattl 2000. Stellar production rates of carbon and its abundance in the universe', 'https://arxiv.org/abs/astro-ph/0007178'], ['Huang, Adams, Grohs 2018. Sensitivity of carbon and oxygen yields to the triple-alpha resonance in massive stars', 'https://arxiv.org/abs/1809.09168'], ['Barnes 2015. Binding the diproton in stars: anthropic limits on the strength of gravity', 'https://arxiv.org/abs/1512.06090'], ['Adams, Grohs 2016. On the habitability of universes without stable deuterium', 'https://arxiv.org/abs/1612.04741']]],
  [() => T('Первые неровности'), [['Tegmark, Rees 1998. Why is the CMB fluctuation level 10⁻⁵?', 'https://arxiv.org/abs/astro-ph/9709058']]],
  [() => T('Слабое взаимодействие'), [['Harnik, Kribs, Perez 2006. A universe without weak interactions', 'https://arxiv.org/abs/hep-ph/0604027']]],
  [() => T('Тёмная материя'), [['Dodelson, Liguori 2006. Can cosmic structure form without dark matter?', 'https://arxiv.org/abs/astro-ph/0608602']]],
  [() => T('Вселенная целиком'), [['Planck Collaboration 2018. Planck 2018 results. X. Constraints on inflation (curvature radius)', 'https://arxiv.org/abs/1807.06211']]],
  [() => T('Измерения'), [['Tegmark 1997. On the dimensionality of spacetime', 'https://arxiv.org/abs/gr-qc/9702052'], ['Scargill 2019. Existence of life in 2 + 1 dimensions', 'https://arxiv.org/abs/1906.05336']]]];
function paper() {
  const d = $('dialog'); d.setAttribute('aria-label', T('Источники')); d.innerHTML = `<div class="scrolls"><h2>${T('Источники')}</h2><p><b>${T('Гипотеза')}.</b> ${T('Других вселенных никто не наблюдал.')}</p><p><b>${T('Посчитано')}.</b> ${T('Жизнь звёзд, рост галактик, расширение, орбиты и тела в любом числе измерений.')}</p><p><b>${T('Допущения')}.</b> ${T('Массы частиц и начальная температура как у нас, для жизни нужны звезда, планета, углерод и миллиарды лет. Размеры звёзд на картинке сближены, галактики на вселенных целиком нарисованы.')}</p>${WORKS.map(([n, l]) => `<h3>${n()}</h3><ul>${l.map(([t, a]) => `<li lang="en"><a href="${a}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul>`).join('')}</div><button type="button" class="glass-round off" aria-label="${T('Закрыть')}">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`;
  d.querySelector('.off').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; d.showModal();
}

function make_() {
  sow(); home = make(ours); u = home; el = document.createElement('section'); el.className = 'multi'; el.hidden = true; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="view"><canvas class="web" aria-hidden="true"></canvas><canvas class="star" aria-hidden="true"></canvas></div><header class="say"><h1></h1><h2 aria-live="polite"></h2><p></p></header><button type="button" class="shut glass"></button><dl class="links"></dl><div class="panel glass"><div class="panel-in scrolls"></div></div>
<div class="deck glass"><button type="button" class="run glass-round"></button><div class="now"><b></b><span></span></div><div class="push"></div><button type="button" class="from"></button><div class="line"><canvas aria-hidden="true"></canvas><input type="range" min="0" max="1000" step="1"></div></div><dialog class="paper glass window"></dialog>`;
  box.append(el); hands();
}
function hands() {
  const p = $('.panel'); p.addEventListener('input', e => { const k = e.target.closest('[data-dial]'); if (!k) return; const d = DIALS.find(q => q.k === k.dataset.dial); let v = d.lo + e.target.value / 1000 * (d.hi - d.lo); if (Math.abs(v - d.own) < (d.hi - d.lo) * (d.k === 's' ? .004 : .012)) v = d.own; x[d.k] = v; if (st.play) stop(); told(true); });
  p.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const s = b.parentNode.dataset.seg, v = b.dataset.v, again = q => { const f = $(q); if (f) f.focus({ preventScroll: true }); };
    if (s === 'tab') { if (v !== st.tab) { pick(v); again('[data-seg=tab] [aria-pressed=true]'); } } else if (s === 'twice') { pick('dims', { twice: v === 'true', dims: v === 'true' ? 3 : st.dims }); again('[data-seg=twice] [aria-pressed=true]'); } else if (s) { made[s] = v === 'true'; words(); st.now = bloom(u); again(`[data-seg=${s}] [aria-pressed=true]`); }
    else if (b.dataset.n) { pick('dims', { dims: +b.dataset.n, twice: false }); again('.many [aria-pressed=true]'); } else if (b.dataset.show) { pick('dims', { view: b.dataset.show, twice: false, ...(b.dataset.show === 'closed' ? { dims: 3 } : {}) }); again('.shows [aria-pressed=true]'); }
    else if (b.dataset.ready || b.classList.contains('any')) { const to = b.dataset.ready ? READY[b.dataset.ready][1] : null; for (const d of DIALS) x[d.k] = to ? to[d.k] ?? d.own : d.lo + Math.random() * (d.hi - d.lo); if (b.dataset.ready === '0') Object.assign(made, { weak: true, dark: true, even: false }); told(); } });
  $('.line input').addEventListener('input', e => { stop(); const v = e.target.value / 1000; if (!dims()) st.now = Math.min(year(v), u.crunch ? u.crunch * .999 : Infinity); else if (st.view === 'cut') st.at = v * 2 - 1; else if (st.dims < 4 && st.view !== 'closed') st.yaw = v * 6.28318; else st.hid = v * 6.28318; wake(); });
  $('.run').onclick = () => { if (st.play) stop(); else play(); wake(); }; $('.from').onclick = paper; $('.shut').onclick = () => close();
  $('.push').onclick = e => { const b = e.target.closest('[data-push]'); if (!b) return; const k = +b.dataset.push, q = bodies[0]; if (!k || st.twice || !q || q.state !== 'flies') launch(); else q.push(k); if (!st.play) play(); };
  // the body turns under the hand; on a phone a move up or down still scrolls the page
  const c = $('.view'); let from = null; c.onpointerdown = e => { if (!dims() || st.view === 'orbit') return; from = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (!from) return; st.yaw += (e.clientX - from[0]) * .009; st.pitch = clamp(st.pitch + (e.clientY - from[1]) * .008, -1.4, 1.4); from = [e.clientX, e.clientY]; wake(); }; c.onpointerup = c.onpointercancel = c.onlostpointercapture = () => { from = null; };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !el.hidden && !$('dialog').open) { e.stopImmediatePropagation(); close(); } }, true);
  const seen = new ResizeObserver(() => { st.fresh = true; wake(); }); seen.observe($('.view')); seen.observe($('.line')); document.addEventListener('visibilitychange', () => wake());
}
const scene = () => { const f = root.GENESIS_EXPLORE && root.GENESIS_EXPLORE.flight; return f && f.view && f.view.sleep ? f.view : null; };
async function open(way, tab) { if (!el) make_(); if (!el.hidden) return true; home_ = way || null; back = document.activeElement; el.hidden = false; box.classList.add('multied'); const v = scene(); if (v) v.sleep(true); pick(tab || st.tab); dispatchEvent(new Event('genesis:multiverse')); el.focus({ preventScroll: true }); if (document.fonts) document.fonts.ready.then(() => wake()); return true; }
function close(away) { if (!el || el.hidden) return; if ($('dialog').open) $('dialog').close(); stop(); el.hidden = true; cancelAnimationFrame(raf); raf = 0; clearTimeout(wait); box.classList.remove('multied'); const v = scene(); if (v) v.sleep(false); if (back && back.isConnected) back.focus({ preventScroll: true }); const way = home_; home_ = null; if (way && !away) way(); dispatchEvent(new Event('genesis:multiverse')); }
T.onchange(() => { if (el && !el.hidden) { const t = st.now; words(); if (!dims()) st.now = t; st.fresh = true; wake(); } }, 1);
root.GenesisMultiverse = { open, close, state: st, get on() { return !!el && !el.hidden; } };
})(window);
