// The age of the whole system: one scale at the foot of the main screen. The moment chosen on it holds for everything, the star, the planets,
// their orbits, the disc they were born in, and stays when the camera flies to another world.
//
//   GenesisEpochs.t            the age shown, billions of years after the birth of the star; null is today
//   GenesisEpochs.set(t)       another age; null: back to today
//   GenesisEpochs.follow(t)    the same from another slider (article.js), which has its own words
//   GenesisEpochs.year         of a planet with a people: the year of their history while the age is today's, null is now, the past is negative
//   GenesisEpochs.level(i)     how far that people has come: 0 nobody, 1 its first stage and so on to the last it reaches; from there it goes on with time. Where the model has nobody it makes a people first
//   GenesisEpochs.setYear(y)   another year; the age goes back to today, and the ground, the climate and the stars stay as they are
//   GenesisEpochs.hold()       of a planet of one's own that stands in another age: its numbers are about to be changed there. The age stays, the old history is seen till the new one is worked out,
//                              and from then on the old one goes to the moment of the change and the new one on from it. false: the age is today's. GenesisEpochs.held: that moment while it is waited for
//   GenesisEpochs.run(on, pace)   the years of the people run on by themselves, so many a second (1, 10 or 100), and do not end today: the scale grows with them. GenesisEpochs.runs: whether they do
//   genesis:year               {world, year} after each change, and while the years run a few times a second. genesis:nation {world}: its world.nation has come or changed (nationTold() of world/NationLand.h):
//                              {from, to, ended, stalled, steps: [{year, name, ru, life: {ru}}], chapters: [{year, say: [ru]}]}; without it there is no scale of years. The neighbours such a people can come to have
//                              the same scale (works.js), and a body with no story of its own has that scale alone
//
// Numbers: world/era.js (the star, orbits, which bodies are there), atlas/<planet>/evolution/ by atlas/time.js (the planet itself).
// Drawing: view.era() and view.age() of world/world.js. A body without a story of its own keeps today's look, and the panel says so.
(() => {
'use strict';
const V = window.GENESIS_V || '', T = window.T, box = document.querySelector('#top'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const once = {}, script = u => once[u] = once[u] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = u + V; s.onload = ok; s.onerror = () => { delete once[u]; no(new Error(u)); }; document.head.append(s); });
const icon = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const el = document.createElement('section'); el.className = 'epochs glass folded'; el.id = 'epochs'; el.hidden = true;
el.innerHTML = `<button type="button" class="fold" aria-expanded="false">${icon('<circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M21 12a9 9 0 1 1-2.640-6.360M21 3.500v4.500h-4.500"/>')}<span></span><b></b></button>
<div class="head"><button type="button" class="glass-round run">${icon('<path class="go-on" d="M8 5.5v13l10.5-6.500z" fill="currentColor"/><path class="halt" d="M8.500 6v12M15.500 6v12"/>')}</button>
<div class="age"><small></small><div><b></b><span class="when"></span></div></div><button type="button" class="now"></button><button type="button" class="all">${icon('<circle cx="12" cy="12" r="2.6" fill="currentColor"/><ellipse cx="12" cy="12" rx="9.500" ry="4.600" transform="rotate(-18 12 12)"/>')}<span></span></button></div>
<div class="rail"><canvas width="900" height="1"></canvas><canvas class="sunny" width="900" height="1"></canvas><div class="marks"></div><i class="today"></i><div class="dots"></div><i class="knob"></i><input type="range" min="0" max="10000" step="1"></div>
<div class="say" aria-live="polite"><button type="button" class="step" data-step="-1">${icon('<path d="M14.500 6 8.500 12l6 6"/>')}</button><p><b></b> <em></em> <span></span></p><button type="button" class="step" data-step="1">${icon('<path d="m9.500 6 6 6-6 6"/>')}</button></div>
<div class="years" hidden><div class="flow"><button type="button" class="glass-round go">${icon('<path class="go-on" d="M8 5.5v13l10.5-6.500z" fill="currentColor"/><path class="halt" d="M8.500 6v12M15.500 6v12"/>')}</button><div class="pace" role="group"></div><button type="button" class="today-too"></button></div><div class="told"><button type="button" class="step" data-stage="-1">${icon('<path d="M14.500 6 8.500 12l6 6"/>')}</button><p aria-live="polite"><small></small><b></b> <span></span></p><button type="button" class="step" data-stage="1">${icon('<path d="m9.500 6 6 6-6 6"/>')}</button></div>
<details><summary></summary><small></small></details><button type="button" class="finds-open"></button>
<div class="rail"><div class="line"></div><i class="today"></i><i class="knob"></i><input type="range" min="0" max="1" step="any"></div><div class="stages"></div><div class="ends"><span></span><span></span></div></div>`;
const $ = s => el.querySelector(s), rail = $('.rail'), input = $('input');
document.querySelector('#spots').after(el);

// ---- words ------------------------------------------------------------------------------------------
const num = (x, d) => T.num(x, d), span = g => g >= .9995 ? T('{n} млрд лет', { n: num(g, g < 10 || g > 12.1 && g < 12.4 ? 2 : 1), e: num(g * 10, g < 10 ? 1 : 0) }) : T('{n} млн лет', { n: num(g * 1000, g < .01 ? 1 : 0), w: num(g * 1e5, 0) });
const MADE = { model: () => T('расчёт'), rocks: () => T('по измерениям пород'), papers: () => T('расчёт по научным работам'), guess: () => T('предположение') };
// The system itself: what happens to the star and to the family as a whole. `at` in billions of years.
const SUN = [
  [0, 'papers', () => [T('Солнце зажигается'), T('Вокруг него вращается диск из газа и пыли. Планет ещё нет.')]],
  [.003, 'papers', () => [T('Родились гиганты'), T('Юпитер и Сатурн успели собраться, пока в диске был газ. Они прорезали в нём щели.')]],
  [.01, 'papers', () => [T('Диск рассеялся'), T('Свет Солнца выдул газ. Каменные планеты ещё растут, сталкиваясь друг с другом.')]],
  [.06, 'rocks', () => [T('Появилась Луна'), T('Она собралась из обломков удара о Землю и висела в небе во много раз ближе, чем сейчас.')]],
  [10, 'papers', () => [T('Солнце сходит с ровного пути'), T('Водород в ядре кончился. Дальше оно раздувается и краснеет.')]],
  [12.1674, 'papers', () => [T('Солнце поглощает Меркурий'), T('Через пару миллионов лет та же судьба ждёт Венеру.')]],
  [12.17, 'papers', () => [T('Красный гигант'), T('Солнце в 256 раз больше сегодняшнего и потеряло треть массы, поэтому орбиты разошлись. Земля сгорает у самого края, но тут расчёты спорят.')]],
  [12.2, 'papers', () => [T('Солнце ненадолго сжалось'), T('Теперь в ядре горит гелий. Так пройдёт около ста миллионов лет.')]],
  [12.3, 'papers', () => [T('Последнее раздувание'), T('Солнце сбрасывает оболочку и теряет ещё часть массы.')]],
  [12.31, 'papers', () => [T('Белый карлик'), T('От Солнца осталось раскалённое ядро размером с Землю. Оно больше не горит и только остывает. Планеты-гиганты всё ещё кружат вокруг.')]] ];
const between = t => { let r = SUN[0]; for (const e of SUN) if (e[0] <= t + 1e-9) r = e; return r; };
const calmDay = t => t < .06 ? null : t < 4.57 ? [T('Молодое Солнце'), T('Оно светит на {n} % слабее, чем сейчас.', { n: num(100 * (1 - GenesisEra.sun(t).L), 0) })] : [T('Солнце разгорается'), T('Оно светит на {n} % ярче, чем сейчас.', { n: num(100 * (GenesisEra.sun(t).L - 1), 0) })];

// ---- the moment ---------------------------------------------------------------------------------------
let world = null, story = null, base = '', view = null, t = null, playing = false, raf = 0, then = 0, turn = 0, told = null, events = [], kin = {}, busy = 0;
const stories = {}, tale = b => stories[b] = stories[b] || window.GenesisTime.story(b).catch(e => { delete stories[b]; throw e; });
const solar = () => world && world.set === 'solar', stars = () => !!(story && story.set), folk = () => !!world && !solar() && !story, END = () => solar() ? GenesisEra.END : story ? story.endGyr : 0, NOW = () => solar() ? GenesisEra.NOW : story ? story.nowGyr : 0;
const toX = q => folk() ? 0 : solar() ? GenesisEra.toX(q) : story.x(q), toT = x => solar() ? GenesisEra.toT(x) : story.t(x), age = () => t ?? NOW();
const where = w => w && w.maps && w.atlas && w.atlas.ages ? `atlas/${w.atlas.slug}/` : '';
const scene = () => window.GENESIS_EXPLORE && window.GENESIS_EXPLORE.flight;
const era = () => solar() ? GenesisEra.solar(age(), kin[world.id] = kin[world.id] || view.kin(world.id)) : GenesisEra.other(tale_().story, age());
const own = () => story && !stars() && age() <= tale_().story.endGyr + 1e-9;
// Changes made in the past: [{t, story, base}], the history that was there before each moment, the first one first. After the last of them it is `story`.
let forks = [], held = null, swaps = 0, swapping = false, back = null; const tale_ = (q = age()) => forks.find(f => q < f.t - 1e-6) || { story, base }, shed = l => { for (const f of l) if (f.story !== story && f.story.end) f.story.end(); };
const unfork = () => { const l = forks; forks = []; held = null; swapping = false; swaps++; shed(l); };

function draw() {      // everything the scene shows of the moment
  if (!view || !world || swapping) return; if (stars()) { shine(); return; } const e = t == null ? null : era(); told = e; const id = world.id; clearTimeout(draw.back);
  // Today comes back when a flight away from a world of another age is over: its ground is the start of the way.
  if (!e && view.aged && view.state().flying) { draw.back = setTimeout(draw, 300); gauges(e); return; }
  // The scene never shrinks a world to nothing while the camera is at it: the world stays until the camera has come to the star.
  clearTimeout(draw.late); if (e && e.bodies[id] && !e.bodies[id][0]) { const s = view.state(); if (s.body === id || s.flying) { e.bodies = { ...e.bodies, [id]: [1, e.bodies[id][1]] }; draw.late = setTimeout(() => { away(); draw(); }, 500); } }
  if (e && dooms.length) for (const d of dooms) if (d.t <= t + 1e-9 && d.kind !== 'nova') { const s = view.state(); for (const b of family(d.body)) if (b === id && (s.body === id || s.flying)) draw.late = setTimeout(draw, 600); else e.bodies[b] = [0, 1]; }
  if (world.set === 'mine') { const f = window.GENESIS_EXPLORE.forge; if (f && f.aging) f.aging(); }
  const there = view.there(id); if (e) { view.era(e, id); if (story && !story.airy && view.has(id) && view.there(id)) { const a = tale_(); view.age(a.story, Math.min(t, a.story.endGyr), a.base, id); } }
  else { view.age(null, null, '', view.aged || id); view.era(null, id); }      // the camera may be at the star by now: the world of another age is another one
  if (view.there(id) !== there) words(); gauges(e);
}
// Double and multiple stars (lives.js): every star of the system has a life of its own.
let near_ = 0, drawn_ = 0; function shine() {
  const s = story.set(t); told = s; view.lives(s); quiet = !s; dispatchEvent(new CustomEvent('genesis:world', s ? { detail: { then: true } } : {}));
  // What was a star a moment ago may be a ball of 24 km now, or wider than the orbit of Neptune: the camera goes to where it is seen. A star that shrinks
  // is watched from where the camera stands, and only then come up to.
  words(); drawn_ = drawn_ || setTimeout(() => { drawn_ = 0; window.GENESIS_EXPLORE.renew(); }, 150); near_ = near_ || setTimeout(follow, 400);
}
function follow() {
  near_ = 0; if (!world || !stars()) return; const q = view.state(), R = world.radiusKm * 1000, was = shine.R || R; if (q.body !== world.id) return; if (q.flying) { if (Math.max(R / was, was / R) > 4) near_ = setTimeout(follow, 400); return; }
  const small = was / R > 8; if (!small && R / was < 4) { shine.since = 0; return; }
  const now = performance.now(); if (small && !(shine.since && now - shine.since > 1600)) { shine.since = shine.since || now; near_ = setTimeout(follow, 300); return; }
  shine.since = 0; shine.R = R; window.GENESIS_EXPLORE.again(world);
}
// To an event of the stars one does not jump: the way there passes before the eyes.
let way_ = 0; function glide(q) {
  cancelAnimationFrame(way_); if (!stars() || q == null || matchMedia('(prefers-reduced-motion: reduce)').matches) { set(q); return; }
  play(false); const a = toX(age()), b = toX(q), t0 = performance.now(), go = now => { const k = clamp((now - t0) / 2600, 0, 1), e = k * k * (3 - 2 * k); if (k >= 1) { set(q); return; } set(toT(a + (b - a) * e), true); way_ = requestAnimationFrame(go); }; way_ = requestAnimationFrame(go);
}
// The panel on the right takes the numbers of the moment; no detail brings today back.
let quiet = true; function gauges(e) {
  if (!e) { if (!quiet) dispatchEvent(new CustomEvent('genesis:world', {})); quiet = true; return; } quiet = false; const d = { starK: e.kelvin, starL: e.lum, was: null, then: true };
  if (own()) { const f = tale_().story.facts(t); Object.assign(d, { meanC: f.meanC, minC: f.minC, maxC: f.maxC, pressurePa: f.pressurePa, gases: f.gases || [] }); if (Math.abs(f.grow - 1) > .005 && world.radiusKm) Object.assign(d, { radiusKm: world.radiusKm * f.grow, gravity: f.grow > 1 ? world.gravity / f.grow ** 2 : world.gravity * f.grow }); }
  else if (solar() && world.kind !== 'star' && world.kind !== 'belt') { Object.assign(d, GenesisEra.body(world, e.t)); d.notes = { heat: T('Расчёт только по свету Солнца того времени') }; }
  if (world.kind === 'star') { const c = e.kelvin - 273; Object.assign(d, { meanC: c, minC: c * .985, maxC: c * 1.015, radiusKm: world.radiusKm * e.size, gravity: world.gravity * e.mass / e.size ** 2, layers: null, cls: GenesisStar.klass(e.kelvin, world.radiusKm * e.size / 695700) }); }
  if (world.set === 'solar' && world.au && e.mass !== 1) { d.au = world.au / e.mass; if (world.periodDays) d.periodDays = world.periodDays / e.mass ** 2; }
  // Where the Earth stands that day nobody can tell, nor how fast most worlds turned; the Earth's own day follows from the place of the Moon.
  if (world.set === 'solar') { d.awayKm = null; if (!/^(mars|jupiter|saturn|uranus|neptune)$/.test(world.id)) d.dayHours = world.id === 'earth' && t < NOW() ? GenesisEra.day(NOW() - t) : null; }
  if (world.set === 'solar' && !own() && world.kind !== 'star' && world.radiusKm) { const w = GenesisEra.wide(world.id, e.t), s = (e.bodies[world.id] || [1])[0] || 1; if (s !== 1) Object.assign(d, { radiusKm: world.radiusKm * s, gravity: world.gravity * s / w ** 3 }); }
  if (world.id === 'moon' && e.bodies.moon) { d.orbitKm = world.orbitKm * e.bodies.moon[1]; d.periodDays = world.periodDays * e.bodies.moon[1] ** 1.5; d.awayKm = null; }
  dispatchEvent(new CustomEvent('genesis:world', { detail: d }));
}
/// From one planet of one's own to another the age stays: it waits here till the history of the next one is worked out.
let keep = null; const drop = now => { if (keep == null && !now) return; keep = null; const f = window.GENESIS_EXPLORE.forge; if (f && f.aging) f.aging(); };
/// A planet that is lost by today stands on its old orbit again before the first other age is shown.
function unlose() { const f = dooms.length && window.GENESIS_EXPLORE.forge, p = f && f.unlose && f.unlose(); if (!p) return; const me = swaps; swapping = true; p.finally(() => { if (me === swaps) { swapping = false; draw(); } }); }
function set(q, still) {
  if (!world) return; if (folk()) { turnYear(null); return; } turnYear(null); if (!still) cancelAnimationFrame(way_); if (q != null) { q = clamp(q, 0, END()); if (Math.abs(q - NOW()) < 1e-6) q = null; } const was = age(), was_ = t; t = q; if (t == null || age() < was) fated = null; if (dooms.length) pass(was, age()); if (!still) play(false);
  if (q != null && was_ == null && !swapping) unlose();
  if (q == null) draw();      // at once: a flight that is asked for next starts from the world of today
  else if (!busy) busy = requestAnimationFrame(() => { busy = 0; draw(); }); words(); if (stars()) return; clearTimeout(set.late); set.late = setTimeout(away, 700);
}
// The world the camera is at has not been born yet, or is gone: the star is there always.
const gone = (id, q) => { const b = q == null ? null : GenesisEra.solar(q, view.kin(id)).bodies[id]; return !!b && !b[0]; };
function away() { if (view && world && t != null && told && solar() && gone(world.id, t) && view.state().body === world.id && !view.state().flying) window.GENESIS_EXPLORE.go('sun'); }

// ---- the panel ------------------------------------------------------------------------------------------
// The Moon has a story of its own: its seas are lava (Maria.h).
function moon(ago) {
  const [a, b] = ago > 4 ? [T('Луна без морей'), T('Тёмных равнин ещё нет: лава начнёт заливать низины около 4 млрд лет назад.')] : ago > 3 ? [T('Лава заполняет низины'), T('Застывая, она становится тёмными морями. Больше всего её вышло 3,8–3,6 млрд лет назад.')]
    : ago > 1.2 ? [T('Последняя лава'), T('Она выходит всё реже, позже всего на западе видимой стороны, около 1,2 млрд лет назад.')] : ago > .11 ? [T('Моря готовы'), T('Лучей Тихо ещё нет: кратер появился 110 млн лет назад.')] : [T('Луна почти как сейчас'), T('Кратер Тихо уже раскинул свои лучи.')];
  return [a, b + ' ' + T('Разлив и рельеф условны.'), 'papers'];
}
function line() {      // what is told of the moment: [title, text, from]
  if (held) return [T('Пересчитываю историю'), T('Настройки изменены в этот момент. Дальше всё пойдёт по-новому, а то, что было раньше, останется.'), 'model'];
  const q = age(), hit = events.find(e => Math.abs(e.t - q) < (stars() ? 1e-13 : 1e-6)); if (hit) return [...hit.words(), hit.from];
  const late = solar() && (q >= 12.1674 || q < .06), gone = told && !view.there(world.id);
  if (gone) return [q < 1 ? T('{name}: этого мира ещё нет', { name: world.title }) : T('{name}: этого мира больше нет', { name: world.title }), between(q)[2]()[0] + '.', 'papers'];
  if (t == null && stars()) return [T('Так всё выглядит сейчас'), T('Потяните бегунок: звёзды постареют, каждая по своей массе.'), ''];
  if (stars()) return story.line(world);
  if (t == null && story) { const f = story.facts(q), b = GenesisTime.blur(story.data); if (b && b[0] <= q) return [f.title, f.text, f.from]; }      // at the edge already today: that is the news
  if (t == null) return story ? [story.facts(q).title, T('Потяните бегунок: в прошлое влево, в будущее вправо.'), ''] : [T('Так всё выглядит сейчас'), T('Потяните бегунок: в прошлое влево, в будущее вправо.'), ''];
  if (own()) { const f = tale_(q).story.facts(q); return [f.title, f.land ? f.text + ' ' + f.land : f.text, f.from]; }
  if (world.id === 'moon' && !late && q < NOW()) return moon(NOW() - q);
  if (solar() && world.kind !== 'star' && world.kind !== 'belt' && q > NOW() && GenesisEra.body(world, q).melts) return [T('Льды тают'), T('Солнце греет так сильно, что лёд здесь стал бы водой и паром. Поверхность показана сегодняшняя: какой она станет, посчитать не по чему.'), 'model'];
  const own_ = q > .01 && q < NOW() && (q < 3 && GenesisEra.wide(world.id, q) > 1.0055 ? [T('Молодой гигант'), T('Он ещё не остыл после рождения и на {n} % шире, чем сейчас. Облака показаны сегодняшние.', { n: num(100 * (GenesisEra.wide(world.id, q) - 1), 0) })]
    : world.id === 'mercury' && q > .06 ? q < 1.07 ? [T('Лава заливает Меркурий'), T('Гладкие равнины ещё не застыли, большие извержения закончились около 3,5 млрд лет назад. Поверхность показана сегодняшняя.')] : [T('Меркурий остывает'), T('С тех пор как застыла лава, он сжался на несколько километров и покрылся уступами. Поверхность показана сегодняшняя.')] : null);
  if (own_) return [...own_, 'papers'];
  const [a, b] = late || q >= 10 ? between(q)[2]() : calmDay(q), same = world.kind !== 'star' && world.kind !== 'belt';
  return [a, b + (same ? ' ' + (q > NOW() ? T('Сама поверхность показана сегодняшней: какой она станет, точно не известно.') : T('Сама поверхность показана сегодняшней: какой она была, точно не известно.')) : ''), 'papers'];
}
function words() {
  if (!world) return; el.classList.toggle('folk', folk());
  if (folk()) { years(); $('.fold span').textContent = T('Развитие народа'); $('.fold b').textContent = ''; $('.fold').setAttribute('aria-label', T('Развитие народа')); el.classList.remove('past'); box.classList.remove('epoch', 'adrift'); return; }
  const q = age(), d = NOW() - q, x = toX(q);
  $('.age small').textContent = solar() ? T('Возраст Солнечной системы') : stars() ? T('Возраст звёзд') : T('Возраст звезды и планеты'); $('.age b').textContent = span(q);
  $('.when').textContent = t == null ? T('Сегодня') : d > 0 ? T('{span} назад', { span: span(d) }) : T('Через {span}', { span: span(-d) });
  const [a, b, from] = line(); $('.say b').textContent = a + (/[.!?]$/.test(a) ? '' : '.'); $('.say span').textContent = b; $('.say em').textContent = MADE[from] ? MADE[from]() : ''; $('.say p').title = a + '. ' + b;
  $('.now').textContent = T('Сегодня'); $('.now').disabled = t == null && !year; $('.all span').textContent = solar() ? T('Вся система') : ''; $('.all').hidden = !solar(); $('.all').title = T('Посмотреть на всю систему');
  $('.run').setAttribute('aria-pressed', playing); $('.run').setAttribute('aria-label', playing ? T('Остановить') : T('Показать всю историю')); $('.run').title = $('.run').getAttribute('aria-label');
  for (const s of el.querySelectorAll('.say .step')) { const n = near(+s.dataset.step) || +s.dataset.step < 0 && before(); s.disabled = n == null; s.title = n ? n.words()[0] : ''; s.setAttribute('aria-label', +s.dataset.step < 0 ? T('Предыдущее событие') : T('Следующее событие')); }
  input.value = Math.round(x * 1e4); input.setAttribute('aria-label', $('.age small').textContent); input.setAttribute('aria-valuetext', span(q) + '. ' + $('.when').textContent + '. ' + a);
  years(); $('.fold span').textContent = t != null ? $('.when').textContent : year ? ago(year) : $('.age small').textContent; $('.fold b').textContent = t == null && !year ? span(q) : ''; $('.fold').setAttribute('aria-label', $('.age small').textContent + ': ' + span(q));
  $('.knob').style.left = x * 100 + '%'; el.classList.toggle('past', t != null); box.classList.toggle('epoch', t != null); box.classList.toggle('adrift', t != null && !!(story && story.data && story.data.drift));
}
// Before the Sun there was a Universe: the first step back from the birth of the star goes there.
const before = () => solar() && window.GENESIS_UNIVERSE ? { words: () => [T('История Вселенной')], go: () => window.GENESIS_UNIVERSE(127) } : null;
const near = way => { const q = age(), least = stars() ? 1e-13 : 1e-6, l = [...events, { t: NOW(), words: () => [T('Сегодня')] }].sort((a, b) => a.t - b.t); return way < 0 ? l.filter(e => e.t < q - least).pop() : l.find(e => e.t > q + least); };
// ---- how the worlds of one's own system end (forge/fates.js) ----
// Reckoned anew from the system whenever the track is dressed. A mark for each; whoever comes to one from before sees it happen.
let dooms = [], fated = null;
/// Who goes with a planet that is lost: its moons.
const family = body => { const f = window.GENESIS_EXPLORE.forge, p = f && f.state.planets.find(p => p.id === body); return [body, ...(p ? p.moons.map(m => m.id) : [])].map(id => 'my-' + id); };
const lost = () => { const f = world && world.set === 'mine' && window.GenesisFates && window.GENESIS_EXPLORE.forge, q = f && f.state; if (!q || !story || !q.planets) return []; try { return window.GenesisFates.fates(q, { from: 0, to: END() }); } catch (e) { console.warn(e); return []; } };
const named = id => { const w = window.GENESIS_EXPLORE.worlds.find(w => w.id === 'my-' + id); return w ? w.title : T('Планета'); };
const ENDS = { torn: n => T('{name}: разрывают приливы', { name: n }), eaten: n => T('{name}: падает на звезду', { name: n }), gone: n => T('{name}: улетает от звезды', { name: n }), nova: () => T('Звезда взрывается') };
const doom = e => ({ t: e.t, from: 'model', doom: e, words: () => [ENDS[e.kind] ? ENDS[e.kind](named(e.body)) : T('{name}: этого мира больше нет', { name: named(e.body) }), e.why || ''] });
/// was: the age shown before this one. Only a mark that was passed on the way there is shown, not all that a jump goes over.
function pass(was, q) { const f = dooms.length && window.GENESIS_EXPLORE.forge; if (!f || !f.fate || q <= was) return; const e = dooms.filter(e => e.t > was + 1e-9 && e.t <= q + 1e-9).pop(); if (!e || toX(q) - toX(was) > .06 && Math.abs(q - e.t) > 1e-6 || fated === e.id) return; fated = e.id; f.fate(e); }
let dressed = 0;
function dress() {      // the track: the planet from afar above, the light of its star below
  if (folk()) { words(); return; }
  const N = 900, me = ++dressed, when = Array.from({ length: N }, (_, i) => toT((i + .5) / N)), story_ = story, w = world, ours = solar(), rgb = k => `rgb(${GenesisStar.colour(k).map(v => Math.round(255 * v))})`;
  // A few milliseconds at a time: some lines take a tenth of a second and more to work out.
  const paint = (c, f) => { const g = c.getContext('2d'); let i = 0; (function go() { if (me !== dressed) return; for (const t = performance.now(); i < N && performance.now() - t < 6; i++) { g.fillStyle = f(when[i]); g.fillRect(i, 0, 1, 1); } if (i < N) setTimeout(go); })(); };
  if (stars()) { shades(paint, rgb); return; }
  const star = q => ours ? GenesisEra.sun(q).K : tale_(q).story.at(q).starK; paint($('.sunny'), q => rgb(star(q))); $('canvas').hidden = !story; $('.sunny').classList.toggle('only', !story);
  if (story) paint($('canvas'), q => q <= story_.endGyr + 1e-9 ? GenesisTime.shade(tale_(q).story.data, q) : w.id === 'mars' ? 'rgb(70,58,54)' : 'rgb(12,12,16)');
  const heard = s => s.data.events.filter(e => s.event(e.t) && !(solar() && /^(disc|giant|tip)$/.test(e.id))).map(e => ({ t: e.t, from: e.from, words: () => s.event(e.t).words }));
  const mine = !story ? [] : forks.length ? [...forks, { story, t: Infinity }].flatMap((f, i, l) => [...heard(f.story).filter(e => e.t < f.t && e.t >= (i ? l[i - 1].t : 0)), ...(f.t < Infinity ? [{ t: f.t, from: '', turn: true, words: () => [T('Здесь вы поменяли настройки'), T('До этого момента история прежняя, после него посчитана заново.')] }] : [])]) : heard(story);
  dooms = lost(); events = [...mine, ...dooms.map(doom), ...(solar() ? SUN.filter(e => !mine.some(m => Math.abs(m.t - e[0]) < 1e-3)).map(e => ({ t: e[0], from: e[1], words: e[2] })) : [])].sort((a, b) => a.t - b.t);
  $('.marks').innerHTML = story ? GenesisTime.marks(story.data, toX, 'ep') : '';
  $('.dots').innerHTML = events.map(e => `<i ${e.turn || e.doom ? `class="${e.turn ? 'turned' : 'doom'}" ` : ''}style="left:${toX(e.t) * 100}%" title="${esc(e.words()[0])}"></i>`).join(''); $('.today').style.left = toX(NOW()) * 100 + '%'; words();
}
// Two or more stars: the star at hand above, the heaviest other below; a dead one is dark.
function shades(paint, rgb) {
  const L = window.GenesisLives.of(world.kept ? world.kept.sun : world.sun), others = L.stars.filter(i => i !== world.id), tone = id => q => { const v = L.at(q).stars[id]; return v.kind === 'gone' || v.kind === 'hole' ? 'rgb(12,12,16)' : v.kind === 'neutron' ? 'rgb(92,110,150)' : rgb(v.K); };
  $('canvas').hidden = !others.length; $('.sunny').classList.toggle('only', !others.length); paint($('.sunny'), tone(others.length ? others[0] : world.id)); if (others.length) paint($('canvas'), tone(world.id));
  events = story.events; $('.marks').innerHTML = ''; $('.dots').innerHTML = events.map(e => `<i style="left:${toX(e.t) * 100}%" title="${esc(e.words()[0])}"></i>`).join(''); $('.today').style.left = toX(NOW()) * 100 + '%'; words();
}

// ---- the years of a people ----------------------------------------------------------------------------------
// All they ever did is narrower than a hair on the scale of billions, so it has one of its own, under it. The settlements follow genesis:year.
const stepped = s => s.say ? s.say.map(v => T(v)).join(', ').replace(/^./u, c => c.toUpperCase()) : s.ru ? T(s.ru) : s.name;      // every people has steps of its own; the words of all of them are kSteps of src/Nation.h
// A people whose history is reckoned from what it found has stages of its own, as many as came (src/Course.h). The others have the ten of kEraNames.
const rows = n => n.chapters && n.chapters.length ? n.chapters : n.steps;
const lived = (n, i) => { const l = rows(n), end = i + 1 < l.length ? l[i + 1].year : lastOf(n), p = (n.power || []).reduce((a, b) => b[0] < end ? b : a, null), first = p && p[0] <= end && l[i].year >= (n.power[0] || [1e9])[0] - 50; return first ? T('К концу этапа жителей {n}, на каждого {w} Вт.', { n: num(+p[1].toPrecision(2), 0), w: num(+(p[2] / Math.max(p[1], 1)).toPrecision(2), 0) }) : ''; };
const STALLS = { time: () => T('Дальше они ещё не продвинулись: нужно больше времени.'), barren: () => T('Дальше не пройти: земля почти ничего не родит.'), heavy: () => T('Дальше не пройти: с этой планеты не взлетит ни один корабль.'), noMoon: () => T('Дальше не пройти: у планеты нет луны, на которой можно поселиться.'),
  hot: () => T('Дальше не пройти: городу на всю сушу некуда деть тепло.'), narrow: () => T('Дальше не пройти: суши слишком мало для города во всю планету.'),
  starved: () => T('Дальше не пройти: света хватает на пищу, но не на большее.'), bare: () => T('Дальше не пройти: нет ни металла, ни огня, корабль построить не из чего.'),
  few: () => T('Дальше не пройти: пищи мало, и на металл, машины и корабль не хватит рук.') };
const STAGES = ['wander', 'rooted', 'shaped', 'driven', 'woven', 'leap', 'aloft', 'landed', 'ships', 'whole'];      // kEraNames of src/Nation.h
// What carries their loads and themselves at a step: rows of carriedTold() of world/CarriedTold.h. GOODS: where loads go, the rest are they themselves.
const GOODS = { town: () => T('По городу'), far: () => T('Между городами'), sea: () => T('За море') }, THEY = { folk: () => T('Сами между городами'), over: () => T('Сами за море') }, ERRANDS = { ride: () => T('Сами по городу'), build: () => T('Тяжёлое на стройку'), save: () => T('Спасение') };      // ERRANDS are told only where it says how it was counted
const CARRIERS = { porter: () => T('носильщик'), packbeast: () => T('вьючный зверь'), drag: () => T('волокуша'), sled: () => T('сани за зверем'), skids: () => T('сани на гладкой колее'), barrow: () => T('ручная тележка'), wagon: () => T('повозка за зверем'), car: () => T('самоходная повозка'), landsail: () => T('повозка под парусом'), railcart: () => T('вагон за зверем'), cablecar: () => T('вагон на тяговой нити'), train: () => T('поезд'), capsule: () => T('капсула в трубе'), rowboat: () => T('лодка на вёслах'), barge: () => T('баржа за зверем'), raft: () => T('плот по течению'), sailboat: () => T('парусное судно'), ship: () => T('судно с двигателем'), airship: () => T('воздушный корабль на лёгком газе'), wings: () => T('крылатая машина'), cabin: () => T('кабина на нити'), cushion: () => T('машина на сжатом воздухе'), magnet: () => T('поезд на магнитах'), float: () => T('поплавок, который тянут сами'), beastfloat: () => T('поплавок за зверем'), diver: () => T('подводное судно'), foot: () => T('пешком'), rollers: () => T('груз на катках'), walker: () => T('машина на ногах'), crawler: () => T('машина на гусеницах'), creeper: () => T('ползущая машина'), rotor: () => T('машина на винтах'), skimmer: () => T('машина на крыльях у самой воды') };
const carried = (rows, whole) => rows.map(([where, by, of, kg, v]) => { const word = CARRIERS[by](), what = whole && of ? T('{what} ({of})', { what: word, of: T(of) }) : word; return T('{where}: {what}', { where: (GOODS[where] || THEY[where] || ERRANDS[where])(), what: whole ? T('{what}, {kg} кг, {v} м/с', { what, kg: num(kg, 0), v: num(v, v < 10 && v % 1 ? 1 : 0) }) : what }); }).join('. ') + '.';
let year = null; const Y = $('.years'), yearIn = Y.querySelector('input'), works = () => window.GenesisWorks || null, whose = w => works() ? works().home(w) : w && w.nation ? w : null, nation = () => { const h = whose(world), n = h && h.nation; return n && n.steps && n.steps.length && Math.max(n.to || 0, 0) > n.from ? n : null; }, lastOf = n => Math.max(n.to || 0, 0);      // how far their history is told in words
// The scale ends today, or in the farthest year of the future anybody has gone to on it.
const reach = new Map(), endOf = n => Math.max(0, reach.get(whose(world).id) || 0), FAR = 1e6
const ago = y => { const n = Math.max(10, Math.round(Math.abs(y) / 10) * 10); return y < 0 ? T('{n} лет назад', { n: num(n, 0) }) : T('Через {n} лет', { n: num(n, 0) }); }, when = y => y ? ago(y) : T('Сегодня');
function turnYear(y) { if (y === year) return; year = y; if (y == null) since = null; if (world) words(); dispatchEvent(new CustomEvent('genesis:year', { detail: { world, year } })); }
function setYear(y) {
  const n = nation(); if (!n) return; y = y == null ? null : Math.round(clamp(y, n.from - 1, FAR)) || null; if (!setYear.runs) run(false); if (y > endOf(n)) reach.set(whose(world).id, y); if (t != null) set(null); else if (y != null) play(false); turnYear(y);
}
/// The slider of development: a place of the same width for nobody and for every stage, whatever its length in years. x: 0..1 along it; a year between two stages lies between their places.
const ladder = n => { const l = n ? rows(n).map(s => s.year) : [], N = (n ? l.length : STAGES.length) + 1, last = l.length - 1, end = n && Math.max(n.ended != null ? n.ended : Math.max(lastOf(n), endOf(n)), l[last] + 1);
  return { N, at: i => (i + .5) / N, x: y => { const i = l.reduce((k, v, j) => v <= y ? j : k, -1); if (i < 0) return .5 / N; const to = i < last ? l[i + 1] : end; return (i + 1.5 + clamp((y - l[i]) / (to - l[i]), 0, 1) * (i < last ? 1 : .5)) / N; },
    year: x => { const p = clamp(x, 0, 1) * N - .5; if (p < .5) return n.from - 1; if (p < 1) return l[0]; const i = Math.min(last, Math.floor(p) - 1), to = i < last ? l[i + 1] : end; return Math.round(l[i] + (to - l[i]) * clamp((p - i - 1) / (i < last ? 1 : .5), 0, 1)); } }; };
const here = () => !!works() && works().real(world) && (!nation() || whose(world) === world), nobody = (n, y) => !n || y < n.from; let since = null, asks = null, refused = null;      // since: the year the slider was let go in; asks: {id, x} of a people that is being reckoned; refused: {id, no}
const could = w => !!(works() && works().could && works().could(w));
const REAL = () => T('Народ здесь придумала модель: жизни на этой планете никто не находил.'), REFUSED = { young: () => T('Планета слишком молода, разум не успел бы появиться.'), deep: () => T('По расчёту жить здесь могли бы только под водой, сверху их не видно.') };
function years() {
  const n = nation(); Y.hidden = !n && !could(world) || t != null; if (Y.hidden) return; const y = year || 0, none = nobody(n, y), dead = !!n && n.ended != null && y >= n.ended, all = n ? rows(n) : [], own = !!n && all !== n.steps, i = all.reduce((k, s, j) => s.year <= y ? j : k, -1), step = all[Math.max(i, 0)], more = n && STALLS[n.stalled], L = ladder(n), real = here(), known = !n && real && works().invited(world), waits = asks && asks.id === world.id || !!known, no = refused && refused.id === world.id && refused.no;
  const told = !none && works() && works().line(world, y), word = none ? waits ? T('Считаю, кто мог бы здесь жить…') : T('Без народа') : dead ? T('Этот народ вымер') : told && told.title || stepped(step), full = v => v + (/[.!?…]$/.test(v) ? '' : '.');
  const q = f => Y.querySelector(f), tail = !dead && !none && !(told && told.title) && more && (!own || real) && i === all.length - 1 ? ' ' + more() : '', gone_ = since != null && y > since ? T('Прошло лет: {n}', { n: num(y - since, 0) }) : '';
  q('small').textContent = none ? T('Развитие народа') : [real ? gone_ || (since === y ? T('Выбранный уровень') : '') : [when(y), gone_].filter(Boolean).join(' · '), dead ? '' : T('Этап {n} из {m}', { n: own ? i + 1 : STAGES.indexOf(step.name) + 1, m: own ? all.length : STAGES.length })].filter(Boolean).join(' · '); q('b').textContent = full(word);
  q('.told span').textContent = none ? waits ? known ? '' : T('Модель несколько раз прогоняет историю этой планеты. Это занимает до минуты.') : no ? (REFUSED[no] || (() => T('По расчёту разум здесь не появился ни разу: мало кислорода, пищи или времени.')))() : T('Здесь живут только звери. Сдвиньте ползунок, и появится народ. С выбранного уровня он будет развиваться сам.')
    : dead ? '' : ([own ? lived(n, i) : '', told && told.text].filter(Boolean).join(' ') || (!own && step.life ? T(step.life.ru) : '')) + tail + (real ? ' ' + REAL() : '');
  const by = !none && !dead && !(told && told.title) && step.carry || [], more_ = none ? '' : [by.length ? carried(by, true) + ' ' + T('Для каждого года расчёт сравнил всё, что они умели сделать, и оставил то, что берёт меньше всего труда.') : '', told && told.more].filter(Boolean).join(' ');
  if (by.length) q('.told span').textContent += ' ' + carried(by.filter(c => c[0] in GOODS), false);
  q('details').hidden = !more_; q('summary').textContent = T('Как это посчитано'); q('details small').textContent = more_;
  const found = own && n.tree && n.tree.all && n.tree.all[0] && n.tree.all[0].kind ? n.tree.all.filter(f => f.year != null && f.year <= y).length : 0; q('.finds-open').hidden = !found; q('.finds-open').textContent = T('Открытия: {n}', { n: num(found, 0) });
  const html = Array.from({ length: L.N }, (_, k) => { const s = k ? all[k - 1] : null, what = !k ? T('Без народа') : s ? stepped(s) + (real ? '' : '. ' + when(s.year)) : T('Этап {n} из {m}', { n: k, m: L.N - 1 }); return `<button type="button" data-level="${k}" ${no ? 'disabled' : ''} ${(none ? k === 0 : k === i + 1 && !dead) ? 'aria-current="step"' : ''} title="${esc(what)}" aria-label="${k}. ${esc(what)}">${k}</button>`; }).join('');
  if (years.html !== html) { const held = q('.stages').contains(document.activeElement) && document.activeElement.dataset.level; q('.stages').innerHTML = years.html = html; if (held && q('.stages').children[held]) q('.stages').children[held].focus(); }
  for (const b of Y.querySelectorAll('[data-stage]')) { const to = (none ? 0 : i + 1) + +b.dataset.stage, s = all[to - 1]; b.disabled = to < 0 || to >= L.N || !!no || !!waits; b.title = to === 0 ? T('Без народа') : s ? stepped(s) : ''; b.setAttribute('aria-label', +b.dataset.stage < 0 ? T('Предыдущий этап') : T('Следующий этап')); b.dataset.level = to; }
  const x = waits && !n && asks && asks.id === world.id ? asks.x : L.x(none ? -Infinity : y); yearIn.disabled = !!no; yearIn.value = x; yearIn.setAttribute('aria-label', T('Развитие народа')); yearIn.setAttribute('aria-valuetext', (none || real ? '' : when(y) + '. ') + word);
  q('.knob').style.left = x * 100 + '%'; q('.today').hidden = !n || real; if (n) q('.today').style.left = L.x(0) * 100 + '%'; q('.line').style.setProperty('--from', L.at(.5) * 100 + '%'); q('.ends').children[0].textContent = T('Без народа'); q('.ends').children[1].textContent = T('Максимальное развитие'); Y.classList.toggle('counts', !!waits); flow();
}
/// The slider or a button of a stage was moved: from there on the years count.
function pick(y) { const n = nation(); if (!n) return; setYear(y); since = year || 0; words(); if (works() && works().keepYear) works().keepYear(world, year || 0); }
function level(i) { const n = nation(), L = ladder(n); if (n) pick(i <= 0 ? n.from - 1 : rows(n)[Math.min(i, L.N - 1) - 1].year); else if (i > 0) come_(L.at(i), i / (L.N - 1)); }
/// Nobody lives there yet: the model is asked for a people, and the knob waits where the hand left it. share: of the whole way up.
async function come_(x, share) {
  const w = world; if (!could(w)) return; if (asks) { if (asks.id === w.id) { asks.x = x; asks.share = share; words(); } return; } const me = asks = { id: w.id, x, share }; words(); let got = null;
  try { got = await works().invite(w); } catch (e) { console.warn('epochs: ' + e.message); got = {}; } if (asks === me) asks = null; if (got.no) refused = { id: w.id, no: got.no };
  if (world !== w) return; const n = nation(); if (n) level(Math.max(me.share > 0 ? 1 : 0, Math.round(me.share * rows(n).length))); else words();
}
Y.querySelector('.finds-open').addEventListener('click', () => { const n = nation(), h = whose(world); run(false); if (n) script('finds.js').then(() => window.GenesisFinds.open({ title: h.title, tree: n.tree, year: year || 0, when })).catch(e => console.warn(e)); });
Y.addEventListener('click', e => { const b = e.target.closest('button[data-level]'); if (b) level(+b.dataset.level); });
// The places of the stages and today catch the knob.
yearIn.addEventListener('input', () => { const n = nation(), L = ladder(n), x = +yearIn.value, k = Math.round(x * L.N - .5), near = Math.abs(x - L.at(k)) < .14 / L.N; if (!n) { const q = L.at(k); if (k > 0) come_(q, k / (L.N - 1)); else words(); return; }
  if (near || k === 0) return level(k); pick(!here() && Math.abs(x - L.x(0)) < .1 / L.N ? null : L.year(x)); });
yearIn.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault(); const n = nation(), L = ladder(n), y = year || 0;
  if (!n) { if (d > 0 || e.key === 'End') level(e.key === 'End' ? L.N - 1 : 1); return; } if (!d) return level(e.key === 'End' ? L.N - 1 : 0);
  const i = nobody(n, y) ? 0 : rows(n).reduce((k, s, j) => s.year <= y ? j + 1 : k, 0); if (!e.shiftKey) return level(clamp(d > 0 ? i + 1 : i && rows(n)[i - 1].year < y ? i : i - 1, 0, L.N - 1)); pick(L.year(L.x(y) + d * .1 / L.N)); });
// Time that is sped up on the clock of the world (daytime.js) goes for the people too: a year of the date is a year for them.
let dated = null, days = 0; setInterval(() => {
  const f = window.GENESIS_EXPLORE && window.GENESIS_EXPLORE.flight, n = world && !el.hidden && t == null && nation(), d = f && f.date, now = performance.now(), was = dated; dated = n && Number.isFinite(d) ? { id: world.id, d, now } : null;
  if (!was || !dated || was.id !== dated.id || runs) { days = 0; return; } const step = d - was.d, s = (now - was.now) / 1000; if (!(step > .5 * s) || step > 45 * s) return; days += step; const v = Math.floor(days / 365.25); if (!v) return; days -= v * 365.25;
  const w = window.GenesisTowns, y = (year || 0) + v; if (n.ended != null && (year || 0) >= n.ended || w && w.pass && !w.pass(world, y, 1)) { days += v * 365.25; return; } setYear.runs = true; setYear(y); setYear.runs = false; }, 1000);
// The years run on by themselves. The settlement on the ground goes along (towns.js) and tells whether it is ready for the next year; until then the year waits. Whoever stops them sees that year in ordinary time.
const PACES = [1, 10, 100]; let pace = 10, runs = 0, run_ = 0, shown_ = 0, exact = null, held_ = false;
function flow() {
  const on = !!runs, b = Y.querySelector('.go'), p = Y.querySelector('.pace'), n = nation(), dead = n && n.ended != null && (year || 0) >= n.ended; b.setAttribute('aria-pressed', on); b.title = on ? T('Остановить и смотреть, как они живут') : T('Пустить годы'); b.setAttribute('aria-label', b.title); b.disabled = !!dead && !on;
  const html = PACES.map(v => `<button type="button" data-pace="${v}" aria-pressed="${v === pace}">${esc(v === 1 ? T('1 год') : T('{n} лет', { n: num(v, 0) }))}</button>`).join(''); if (flow.html !== html) p.innerHTML = flow.html = html, p.title = T('Лет в секунду'), p.setAttribute('aria-label', p.title); Y.classList.toggle('waits', on && held_);
  const now = Y.querySelector('.today-too'); now.textContent = T('Сегодня'); now.disabled = !year && !on; now.hidden = !n || here(); b.disabled ||= !n;
}
function run(on, v) {
  if (v) pace = v; const n = nation(); on = !!on && !!n; if (on === !!runs) { if (v && Y.isConnected && n) flow(); return; }
  if (on) { if (t != null) set(null); runs = performance.now(); exact = year || 0; held_ = false; run_ = requestAnimationFrame(goes); } else { cancelAnimationFrame(run_); runs = 0; held_ = false; const y = Math.round(exact); exact = null; if (y !== (year || 0)) { setYear.runs = true; setYear(y); setYear.runs = false; } }
  dispatchEvent(new CustomEvent('genesis:run', { detail: { world, on, year: year || 0 } })); if (n) flow();
}
function goes(now) {
  if (!runs) return; const n = nation(); if (!n || Y.hidden || el.hidden || t != null) { run(false); return; } const dt = Math.min(.1, (now - runs) / 1000); runs = now; run_ = requestAnimationFrame(goes);
  let to = Math.min(exact + dt * pace, FAR); if (n.ended != null && exact < n.ended && to >= n.ended) to = n.ended; const w = window.GenesisTowns, may = !w || !w.pass || w.pass(world, to, pace); if (held_ === may) { held_ = !may; flow(); } if (!may) return; exact = to;
  if (now - shown_ > 200) { shown_ = now; setYear.runs = true; setYear(to); setYear.runs = false; } if (n.ended != null && to >= n.ended || to >= FAR) run(false);
}
Y.querySelector('.flow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.pace) run(true, +b.dataset.pace); else if (b.classList.contains('go')) run(!runs); else { since = null; setYear(null); } });
/// A people the visitor asked for stands where he left it, on a real planet too, where there is no today of theirs.
function recall() { const q = nation() && year == null && whose(world) === world && works() && works().invited && works().invited(world); if (!q || t != null) return; const y = q.year ?? nation().from - 1; if (y) { setYear(y); since = y; words(); } }
addEventListener('genesis:could', e => { const w = e.detail.world, at = window.GENESIS_EXPLORE && window.GENESIS_EXPLORE.at; if (w.id === at && !whose(w) && (el.hidden || world !== w)) come(w).catch(x => console.warn(x)); else if (world === w) words(); });
addEventListener('genesis:nation', e => { const h = e.detail && e.detail.world, at = window.GENESIS_EXPLORE && window.GENESIS_EXPLORE.at; if (!h) return;
  if (world && world.set === 'mine' && !whose(world) && !Y.hidden) { turnYear(null); years(); if (!story) { el.hidden = true; world = null; } return; }      // its numbers were changed: that people is no more
  if (el.hidden || !world || world.id !== at) { const w = window.GENESIS_EXPLORE && window.GENESIS_EXPLORE.find(at); if (w && whose(w) && whose(w).id === h.id) come(w).catch(x => console.warn(x)); return; }
  if (whose(world) && whose(world).id === h.id) { if (!nation()) turnYear(null); else if (back && back.id === h.id && year == null && t == null) { const y = back.year; back = null; setYear(y); } else if (year != null) setYear(year); else recall(); years(); } });

input.addEventListener('input', () => { const x = input.value / 1e4, n = toX(NOW()); set(Math.abs(x - n) < .006 ? null : toT(x)); });      // today catches the knob
input.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault();
  if (e.shiftKey) { const n = near(d); if (n) glide(n.t); } else { const x = clamp(toX(age()) + d * .01, 0, 1); set(Math.abs(x - toX(NOW())) < .006 ? null : toT(x)); } });      // a step longer than the reach of today
el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('run')) play(!playing); else if (b.classList.contains('now')) set(null); else if (b.dataset.step) { const n = near(+b.dataset.step) || +b.dataset.step < 0 && before(); if (n) n.go ? n.go() : glide(n.t); }
  else if (b.classList.contains('all')) overview(); });
// The maps of other ages take seconds to open: they are asked for as soon as a hand comes near the scale.
el.addEventListener('pointerenter', () => { if (t == null && story && !stars() && !story.airy && view && world) view.ready(story, base, world.id).catch(() => {}); });

// ---- folded, till a hand comes ------------------------------------------------------------------------------
// A small plate with the age at rest. The mouse opens it by coming, a finger or a key by pressing; it closes when they are elsewhere, never in the middle of a drag.
let wait = 0; const hot = () => el.matches(':hover');
function unfold(on, ms = 0) {
  clearTimeout(wait); if (ms) { wait = setTimeout(() => unfold(on), ms); return; }
  if (on !== el.classList.contains('folded')) return; el.classList.toggle('folded', !on); box.classList.toggle('ages', on); $('.fold').setAttribute('aria-expanded', on);
}
el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') unfold(true, 90); });
el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !e.buttons && !el.querySelector(':focus-visible')) unfold(false, 450); });
addEventListener('pointerup', e => {      // let go away from it, after a drag
  const r = el.getBoundingClientRect(); if (e.pointerType !== 'touch' && !el.classList.contains('folded') && !(e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)) unfold(false, 450); }, true);
addEventListener('pointerdown', e => { if (!el.contains(e.target)) unfold(false); }, true);
el.addEventListener('focusout', e => { if (e.relatedTarget && !el.contains(e.relatedTarget) && !hot()) unfold(false); });
el.addEventListener('keydown', e => { if (e.key === 'Escape' && !el.classList.contains('folded')) { e.stopPropagation(); unfold(false); $('.fold').focus(); } });
$('.fold').addEventListener('click', () => unfold(true));
$('.fold').addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); unfold(true); input.focus(); });      // the scene has uses of its own for keys
async function overview() { const x = window.GENESIS_EXPLORE; if (world.id !== 'sun') await x.go('sun'); view.go({ body: 'sun', lat: 32, lon: 0, distance: 3.2e12, tilt: 0, heading: 0, fly: !calm.matches }); }
function play(on) { if (on) cancelAnimationFrame(way_); if (on === playing) return; playing = on; if (on) { if (age() >= END() - 1e-6) set(0, true); then = performance.now(); raf = raf || requestAnimationFrame(tick); } words(); }
function tick(now) {      // the whole history in a minute and a half, slower beside an event
  raf = 0; if (!playing) return; const dt = Math.min(.1, (now - then) / 1000), x = toX(age()); then = now; if (el.hidden) { play(false); return; }
  const d = Math.min(...events.map(e => Math.abs(toX(e.t) - x)), 1), v = d < .004 ? .3 : 1, y = Math.min(1, x + v * dt / 60); set(toT(y), true); if (y >= 1) play(false); raf = requestAnimationFrame(tick);
}

// ---- the world on the screen ------------------------------------------------------------------------------
async function come(w) {
  const me = ++turn, s = scene(), sunny = w && w.sun && !w.candidate && window.GenesisStarLives, known = w && (w.set === 'solar' || where(w) || sunny || w.past || whose(w) || could(w)) && !(w.kind === 'craft'); if (!w || !s || !s.view || !s.view.era) return;
  const kin_ = !!w && !!world && w !== world && whose(w) && whose(w) === whose(world); if (w !== world && !kin_) turnYear(null);      // among the worlds of one people its year stays
  if (w.kind === 'craft') { drop(); if (t != null) set(null); el.hidden = true; return; }      // craft belong to our days
  if (!known) { drop(); if (t != null) { set(null); } el.hidden = true; return; }
  if (w.past && w !== world) { if (t != null) { if (world.set === 'mine' && w.set === 'mine') keep = t; set(null); } el.hidden = true; } else if (!w.past) keep = null;      // the history of a planet of one's own takes seconds to work out
  if (t != null && solar() && w.set === 'solar' && gone(w.id, t)) set(null);      // who asks for a world that is no more gets it as it is today
  await Promise.all([script('world/era.js'), script(sunny ? 'world/lives.js' : 'atlas/time.js')]); let b = where(w); const next = sunny ? GenesisStarLives.story(w) : w.past ? await w.past() : b ? await tale(b).catch(() => null) : null; if (me !== turn) return;
  if (w.past && next) { b = next.made.base; mine(next); } else if (w.past && !whose(w) && !could(w)) { el.hidden = true; world = null; return; }
  if (sunny && !next || !next && !sunny && w.set !== 'solar' && !whose(w) && !could(w)) { if (t != null) set(null); el.hidden = true; return; }      // a star of another sort: nobody has worked out its life here
  if (sunny && next === story && world) { world = w; shine.R = (w.radiusKm || 0) * 1000; shine.since = 0; el.hidden = false; dress(); if (t != null) draw(); else words(); return; }      // from star to star of one system the moment stays
  if (stars()) { story.set(null); view.lives(null); t = null; } if (next !== story || w !== world) unfork();
  if (t != null && next && !sunny && !next.airy && w !== world) s.view.ready(next, b, w.id).catch(() => {});
  // the planet left behind keeps its age until the camera is over half way: one body at a time stands at another age
  if (t != null && world && w !== world && s.view.state().flying) { const t0 = performance.now(); while (s.view.state().flying && s.view.state().body !== w.id && performance.now() - t0 < 25000) { await new Promise(ok => setTimeout(ok, 120)); if (me !== turn) return; } }
  const same = world && (world.set === 'solar') === (w.set === 'solar') && (w.set === 'solar' || world.id === w.id), left = world; if (!same && t != null) { view.era(null, left.id); t = null; }
  view = s.view; world = w; shine.R = (w.radiusKm || 0) * 1000; shine.since = 0; story = next; base = b; el.hidden = false; dress(); if (t != null) draw(); else { told = null; quiet = true; } words(); if (keep != null) { const k = keep; keep = null; if (story && story === next) set(Math.min(k, END())); else drop(true); }
  recall();
  if (kin_ && year != null) dispatchEvent(new CustomEvent('genesis:year', { detail: { world, year } }));
}
// A planet put together on the page (forge/past.js): its maps are made here, one after another; the track takes its colours from them as they come.
let still = null; function mine(next) {
  if (still === next) return; still = next; let wait = 0; next.made.onpaint(() => { wait = wait || setTimeout(() => { wait = 0; if (story === next && !el.hidden) dress(); }, 600); }); if (!matchMedia('(pointer:coarse)').matches) setTimeout(() => { if (story === next) next.made.ahead(); }, 2500);
}
addEventListener('genesis:past', e => { const { world: w, none, put } = e.detail; if (!window.GENESIS_EXPLORE || window.GENESIS_EXPLORE.at !== w.id) return; if (t != null && world === w && put && !none) { swap(w, put).catch(x => { console.warn(x); swapping = false; }); return; } if (none) drop(); unfork(); if (t != null && world === w) set(null); come(w).catch(x => console.warn(x)); });
function hold() { if (year != null && world && world.set === 'mine') back = { id: world.id, year }; if (t == null || !world || world.set !== 'mine' || !story || stars() || !story.made) return false; play(false); story.made.rest(); held = Math.min(held ?? t, t); words(); return true; }
/// The new history takes the place of the old one from the moment of the change on. The scene gets the new system as it is today, and at once the age again.
async function swap(w, put) {
  const me = ++swaps, next = await w.past(), mineStill = () => me === swaps && world === w; if (!mineStill() || !next || held == null && next === story) return;      // none yet: its ground is still being drawn, and we are called again
  if (t == null) { unfork(); await come(w); return; }
  // Its maps of the moment are opened behind the old view, or the planet of today would stand there meanwhile. Whoever moves the scale on waits for those of another moment.
  if (!!next.airy !== !!story.airy) { unfork(); set(null); await come(w); return; }      // rock that has become gas, or gas that has lost its air: one history does not go on into the other
  if (next !== story && !next.airy) { const a = await view.ready(next, next.made.base, w.id).catch(() => null); for (let q = null; a && t != null && q !== t && mineStill();) { q = t; await Promise.resolve(a.go(Math.min(q, next.endGyr))).catch(() => {}); } if (!mineStill()) return; if (t == null) { unfork(); await come(w); return; } }
  swapping = true; view.age(null, null, '', w.id); view.era(null, w.id); try { await put(); } finally { if (me === swaps) swapping = false; } if (!mineStill()) return;
  const at = held, had = forks, was = { story, base }; held = null; if (next !== story) {
    const before = had.filter(f => f.t < at - 1e-6), last = had.find(f => f.t >= at - 1e-6) || was; forks = at == null ? [] : [...before, { t: at, story: last.story, base: last.base }].slice(-3);
    story = next; base = next.made.base; mine(next); shed([...had, was].filter(f => !forks.some(k => k.story === f.story))); }
  dress(); if (t != null) set(Math.min(t, END()), true); }
addEventListener('genesis:leave', e => { const w = e.detail && e.detail.world; if (world && w && !el.hidden) come(w).catch(x => console.warn(x)); });
addEventListener('genesis:land', e => { if (e.detail.world !== world || el.hidden) come(e.detail.world).catch(x => console.warn(x)); else if (t != null) draw(); });
T.onchange(() => { if (world && !el.hidden) { dress(); if (t != null) draw(); } }, 2);
window.GenesisEpochs = { set, setYear, level, run, get runs() { return !!runs; }, get exact() { return exact ?? (year || 0); }, hold, get held() { return held; }, get keep() { return keep; }, get year() { return year; }, follow(q) { set(q); }, get t() { return t; }, get world() { return world; } };
})();
