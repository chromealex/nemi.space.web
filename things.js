// What a thing in the scene is: a press on a plant, a stone, a house, a cart, the ground, the water or the sky opens a card with its sizes, what it is of and why it is so. Animals and
// people have theirs in follow.js, ships of the air and trains in planes.js. scene.js gives it the presses.
//
//   GenesisThings.of(thing, world)     // thing: of view.thingOf(); world: {id, name, numbers} (numbers of the planet, null for one of ours)
//     -> {name, sub, facts: [[name, value]], why: [{topic, text, from}]} in the language of the page, null: nothing to say
//   const on = GenesisCards(canvas, {view, world, say});  on.open(thing);  on.close();  on.shown;  on.dispose();
//
// Every number comes from what the thing was made from (World::told(), examples/world/Told.h). Of what lives on the Earth it says what is known, of an invented world the rule of the model that put the
// thing there. A new rule there wants its line here, and none is written here without one there.
(() => {
'use strict';
const T = window.T, K = s => s;      // K: a key of atlas/lang that is translated later
const num = (x, d = 1) => T.num(x, d), whole = x => num(Math.round(x), 0), few = x => num(+x.toPrecision(2), 2);
const metres = m => m < .01 ? T('{x} мм', { x: few(m * 1000) }) : m < 1 ? T('{x} см', { x: few(m * 100) }) : m < 1000 ? T('{x} м', { x: num(m, m < 20 ? 1 : 0) }) : T('{x} км', { x: num(m / 1000) });
const mass = kg => kg < 1 ? T('{x} г', { x: few(kg * 1000) }) : kg < 1000 ? T('{x} кг', { x: few(kg) }) : T('{x} т', { x: few(kg / 1000) });
const degrees = c => num(Math.round(c), 0) + ' °C', share = x => num(Math.round(x * 100), 0) + ' %', years = n => n >= 1 ? T.n(Math.round(n), 'год', 0) : T('меньше года');
const line = (topic, text, from = 'model', v) => ({ topic: T(topic), text: T(text, v), from });
const has = x => typeof x === 'number' && isFinite(x);

// ---- plants
// Real ones: what is known of them. The last word is their name in Latin.
const TREES = {
  oak: ['Дуб', 'Quercus robur', [['Древесина', 'Дуб растёт медленно и живёт сотни лет, поэтому древесина у него плотная и крепкая.'], ['Жёлуди', 'Сойки зарывают жёлуди про запас и находят не все. Так дуб попадает на новые места.']]],
  spruce: ['Ель', 'Picea abies', [['Форма', 'Ветви наклонены вниз, и снег съезжает с них, не ломая.'], ['Хвоя', 'Хвоя узкая и покрыта воском: зимой, когда земля замёрзла, она почти не теряет воду.']]],
  pine: ['Сосна', 'Pinus sylvestris', [['Форма', 'Сосне нужно много света. Нижние ветви в тени отмирают, поэтому ствол внизу голый.'], ['Кора', 'Толстая кора у земли защищает ствол, когда по лесу проходит слабый пожар.']]],
  birch: ['Берёза', 'Betula pendula', [['Кора', 'Белая кора отражает свет, и ствол меньше трескается, когда зимой солнце греет его с одного бока.'], ['Семена', 'Семена такие лёгкие, что ветер уносит их далеко. Берёза одной из первых занимает пустую землю.']]],
  cocos: ['Кокосовая пальма', 'Cocos nucifera', [['Орех', 'Орех может долго плыть по морю и прорасти на другом берегу.'], ['Листья', 'Лист разрезан на узкие полосы, и сильный ветер проходит сквозь него.']]],
  'umbrella-acacia': ['Зонтичная акация', 'Vachellia tortilis', [['Корни', 'Корни уходят глубоко и достают воду в сухое время года.'], ['Шипы', 'Длинные шипы мешают животным объедать листья.']]],
  'fever-tree': ['Акация жёлтокорая', 'Vachellia xanthophloea', [['Кора', 'Кора зелёная: она ловит свет, как листья.'], ['Место', 'Растёт у воды. Раньше люди думали, что от неё бывает малярия, но болезнь разносили комары.']]],
  baobab: ['Баобаб', 'Adansonia digitata', [['Ствол', 'В толстом мягком стволе много воды, она помогает пережить сухое время года.'], ['Цветы', 'Цветы раскрываются к ночи, и их опыляют летучие мыши.']]],
  'thorn-bush': ['Колючий кустарник', '', [['Шипы', 'Шипы мешают животным объедать листья.']]],
  shrub: ['Кустарник', '', [['Форма', 'Много стволов от земли: если один сломают или объедят, остальные живут.']]],
  linden: ['Липа', 'Tilia cordata', [['Цветы', 'В цветах много нектара, и летом к липе слетаются пчёлы.'], ['В городе', 'Липа хорошо переносит обрезку, поэтому её часто сажают на улицах.']]],
  maple: ['Клён', 'Acer platanoides', [['Семена', 'У семян есть крылышко: они крутятся в воздухе, падают медленно, и ветер уносит их дальше.']]],
  plane: ['Платан', 'Platanus × hispanica', [['Кора', 'Кора отпадает пластинами, поэтому ствол пятнистый.'], ['В городе', 'Платан хорошо переносит городской воздух и обрезку.']]],
  chestnut: ['Конский каштан', 'Aesculus hippocastanum', [['Цветы', 'Жёлтое пятно на цветке краснеет, когда нектар кончается: пчёлы летят только к жёлтым.']]],
  poplar: ['Пирамидальный тополь', 'Populus nigra', [['Форма', 'Ветви растут почти вертикально, поэтому крона узкая.'], ['Род', 'Почти все такие тополя выращены из черенков и повторяют одно и то же дерево.']]],
  'blue-spruce': ['Голубая ель', 'Picea pungens', [['Цвет', 'Голубой цвет даёт слой воска на хвое.']]],
  elder: ['Бузина', 'Sambucus nigra', [['Ягоды', 'Ягоды едят птицы и разносят семена.']]],
};
TREES['silver-birch'] = TREES.birch;
// Bodies made for invented worlds (examples/planet/Flora.h): what is seen of them.
const FORMS = { terrace: 'Ярусное дерево', skyroof: 'Дерево с плоской кроной', veil: 'Плакучее дерево', cloudtree: 'Дерево с круглыми кронами', redwood: 'Дерево-великан', woven: 'Дерево с плетёным стволом', column: 'Столбчатое растение', frondtree: 'Дерево с перистыми листьями', fern: 'Папоротниковидный куст' };
const LAND = { sand: 'песок', soil: 'почва', rock: 'камень', snow: 'снег', grass: 'трава', trees: 'деревья', ice: 'лёд', lava: 'лава' };

const lives = (t, p) => {      // the warmth and the rain a kind lives by, against those of the place
  const out = [], s = t.species, low = s ? s.warmFrom : t.from, high = s ? s.warmTo : t.to, here = !p ? NaN : s || t.yearly ? p.year : p.warmth;
  if (has(low) && has(high) && (low > -100 || high < 100)) { const v = { a: degrees(low), b: degrees(high), c: has(here) ? degrees(here) : '' }, yearly = s || t.yearly, open = high >= 100, k = (yearly ? 0 : 1) * 2 + (open ? 1 : 0);
    out.push(line('Тепло', ['Модель селит этот вид там, где средняя температура года от {a} до {b}.', 'Модель селит этот вид там, где средняя температура года выше {a}.', 'Модель селит этот вид там, где в тёплое полугодие от {a} до {b}.', 'Модель селит этот вид там, где в тёплое полугодие теплее {a}.'][k], 'model', v)); if (has(here)) out[0].text += (/^(ja|zh)/.test(T.code) ? '' : ' ') + T('Здесь {c}.', v); }
  return out;
};
function plant(t, w) {
  const s = t.species, real = TREES[t.model], earth = w.id === 'earth', p = t.place, low = t.storey > 0, why = [], n = w.numbers;
  let name = s ? T(s.name) : earth && real ? T(real[0]) : FORMS[t.model] ? T(FORMS[t.model]) : T(t.bush || low ? 'Кустарник' : 'Дерево'), sub = earth && real ? real[1] : !earth && !s && real ? T('похоже на земной вид: {x}', { x: T(real[0]).toLowerCase() }) : '';
  if (t.dead) sub = [sub, T('засохло на корню')].filter(Boolean).join(', '); else if (t.sapling) sub = [sub, T('подрост')].filter(Boolean).join(', ');
  if (s) { if (s.line) why.push(line('Почему такое', s.line)); }
  else if (earth && real) for (const [a, b] of real[2]) why.push(line(a, b, 'known'));
  else if (FORMS[t.model] || real) why.push(line('Почему здесь', 'Модель подбирает деревья планеты по теплу, дождям, тяжести и высоте леса. Такое подходит для её условий.'));
  if (!t.street) why.push(...lives(t, p)); else why.push(line('Место', earth ? 'Дерево посажено в городе. Место и вид выбрала программа.' : 'Дерево посажено жителями.', 'made'));
  // Rain falls unevenly, and only the mean of the planet is known here: where that does not answer for the place, nothing is said.
  if (s && has(s.rainFrom) && n && n.rainMm >= s.rainFrom && !(n.rainMm > s.rainTo)) why.push(line('Дожди', s.rainTo < 2e4 ? 'Виду нужно от {a} до {b} мм осадков в год. На планете в среднем {c} мм.' : 'Виду нужно не меньше {a} мм осадков в год. На планете в среднем {c} мм.', 'model', { a: whole(s.rainFrom), b: whole(s.rainTo), c: whole(n.rainMm) }));
  if (!t.street && t.open) why.push(line('Свет', t.open > 0 ? 'Растёт на открытых местах, где деревьев мало.' : 'Растёт только под другими деревьями, в тени.'));
  if (t.bare) why.push(line('Листья', 'Сейчас холодное время года, и листья опали.'));
  if (earth && !t.street) why.push(line('Место', 'Сколько здесь леса, известно по спутниковым снимкам. Где стоит каждое дерево, решила программа.', 'made'));
  const grown = t.grown, age = !has(grown) ? '' : T(grown < .3 ? 'молодое' : grown < .75 ? 'взрослое' : 'старое');
  return { name, sub, facts: [['Высота', metres(t.high)], ['Ширина кроны', metres(t.wide)], ['Возраст', age], ['Доля в лесу', has(t.share) && t.share < .995 ? share(Math.max(t.share, .01)) : '']], why };
}

// ---- stones
function stone(t, w) {
  const p = t.place, n = w.numbers, icy = n && n.ground && n.ground.kind === 'ice', nodule = t.green === 255, why = [], kg = t.volume * 2700, G = n && n.gravityG;
  const name = T(nodule ? 'Рудный комок' : icy ? 'Глыба льда' : t.slab ? 'Каменная плита' : t.wide > 1 ? 'Валун' : t.wide > .06 ? 'Камень' : 'Галька');
  if (nodule) why.push(line('Откуда', 'Металлы, растворённые в воде, оседают на дне слой за слоем и за долгое время нарастают комком.'));
  else if (t.slab) why.push(line('Откуда', 'Порода здесь раскололась на плиты, это её обломок.'));
  else if (p) { const bare = Math.max(p.rock || 0, 0); why.push(line('Откуда', bare > .35 ? 'Открытой породы здесь {x}. Чем больше её видно, тем больше вокруг обломков.' : 'Открытой породы здесь мало, {x}, поэтому камни лежат редко.', 'model', { x: share(bare) })); }
  if (t.sunk > .05) why.push(line('Лежит', 'Камень ушёл в грунт на {x} своей высоты и поэтому не качается.', 'model', { x: share(t.sunk) }));
  if (!icy) { why.push(line('Вес', has(G) && Math.abs(G - 1) > .05 ? 'Если это обычная порода, 2,7 т на кубометр, в нём {m}. При здешней тяжести {g} g он давит на грунт как {k} на Земле.' : 'Если это обычная порода, 2,7 т на кубометр, он весит {m}.', 'guess', { m: mass(kg), g: num(G || 1, 2), k: mass(kg * (G || 1)) })); }
  if (!nodule) why.push(line('Цвет', t.green > 60 && t.green < 255 ? 'Цвет взят от породы под ним. Зеленоватым его делают растения на поверхности.' : 'Цвет взят от породы и грунта под ним.'));
  why.push(line('Место', 'Сколько здесь камней, решает грунт. Где лежит каждый, решил жребий модели.', 'made'));
  return { name, sub: '', facts: [['Ширина', metres(t.wide)], ['Высота', metres(t.high)], ['Над землёй', t.sunk > .05 ? metres(t.over) : '']], why };
}

// ---- what people have built
const BUILT = {
  hearth: ['Очаг', 'Середина поселения: здесь собираются, греются и готовят.'], home: ['Жилой дом', 'Здесь спят, едят и растят детей.'], store: ['Склад', 'Запасы держат сухими и вместе, чтобы хватило до следующего урожая.'], pen: ['Загон', 'Здесь держат животных.'], well: ['Колодец', 'Отсюда берут воду.'],
  workshop: ['Мастерская', 'Здесь делают вещи и инструменты.'], smithy: ['Горячая мастерская', 'Здесь делают главный материал этого народа.'], hall: ['Дом собраний', 'Здесь решают общие дела.'], market: ['Рынок', 'Сюда приносят то, что меняют друг у друга.'], mill: ['Мельница', 'Здесь готовят еду к хранению.'],
  factory: ['Фабрика', 'Здесь делают много одинаковых вещей для всего города.'], power: ['Силовая станция', 'Отсюда идёт сила, которая крутит машины.'], mast: ['Мачта связи', 'Отсюда расходятся вести в другие города.'], pad: ['Стартовая площадка', 'Отсюда поднимаются корабли.'], yard: ['Верфь', 'Здесь собирают ракеты.'], dock: ['Причал', 'Здесь грузят лодки.'], shrine: ['Святилище', 'Сюда приходят побыть вместе с тем, что считают важным.'], tower: ['Башня', 'Сверху видно всё вокруг.'],
};
const WALL = ['Ограда', 'Она закрывает поселение, проходы оставлены у дорог.'], LAMP = ['Фонарь', 'Стоит у дороги и светится сам.'], PIECE = { fence: WALL, light: LAMP, lamp: LAMP, wall: WALL, gate: WALL, tree: ['Дерево', 'Дерево посажено жителями.'], car: ['Повозка', 'Едет на колёсах по дороге.'], trunk: ['Опорное дерево', 'На его стволе держится дом.'], way: ['Подвесная дорога', 'В лесу проще пройти от дерева к дереву, чем по земле.'], heart: BUILT.hearth, hood: ['Спуск в дом', 'Отсюда спускаются в комнаты под землёй.'], court: ['Двор под землёй', 'Комнаты выходят в этот двор: под землёй теплее зимой и прохладнее летом.'] };
// Houses that fill a quarter have no plot of their own in the plan of the town: their form says what they are for.
const ROLE = { block: 'home', stall: 'market', works: 'factory', watch: 'tower', quay: 'dock', tower: 'none' };
const ERA = ['кочевье', 'первые деревни', 'ремесло', 'машины', 'связь', 'первые полёты', 'жизнь на орбите', 'высадка на луну', 'межпланетные корабли', 'единый город'];
// What a place of all gives, and what the town is short of (nation::Needs: 0 enough, 1 the worst).
const LACK = { well: ['Нужда в воде', 'Воды сейчас хватает.', 'Воды сейчас мало: нехватка {x} из 100.'], store: ['Нужда в еде', 'Еды сейчас хватает.', 'Еды сейчас мало: нехватка {x} из 100.'], tower: ['Нужда в защите', 'Сейчас вокруг спокойно.', 'Сейчас вокруг опасно: угроза {x} из 100.'] };
LACK.pen = LACK.mill = LACK.dock = LACK.store;
const FIGURES = ['Встают спиралью, лицом к середине.', 'Встают кругами, лицом к середине.', 'Встают рядами, лицом к звезде.', 'Встают полукругом, открытым к звезде.'];
const ROOM = /^(pen|factory|power|smithy)$/;      // free() of src/Nation.h: these take a place behind the houses
function served(t) {
  const why = [], l = LACK[t.what];
  if (l && has(t.lack)) why.push(line(l[0], t.lack < .05 ? l[1] : l[2], 'model', { x: whole(t.lack * 100) }));
  if (t.what === 'hearth' && has(t.figure)) why.push(line('Общий сход', t.relay ? 'Общей ночи здесь нет, кто-то всегда спит. На сход приходят те, кто проснулся.' : t.rounds > 1 ? 'День здесь длинный, и на сход собираются несколько раз за день.' : 'Раз в день сюда приходят все, кто не спит.'), line('Как стоят', FIGURES[t.figure]), line('Речь', SPEECH[t.speech]));
  if (t.alike === 1) why.push(line('Сколько таких', 'Это единственное такое место в поселении.')); else if (t.alike > 1) why.push(line('Сколько таких', t.before === 0 ? 'Таких мест в поселении {n}, это самое старое.' : 'Таких мест в поселении {n}.', 'model', { n: whole(t.alike) }));
  if (has(t.off) && t.off > 1) why.push(line('Место', ROOM.test(t.what) ? 'До очага в середине {x}. Такое место модель ставит за жилыми домами.' : 'До очага в середине {x}. Общее место занимает ближний к середине свободный участок.', 'model', { x: metres(t.off) }));
  return why;
}
const town = t => has(t.people) ? T(t.people > 3000 ? 'город, жителей: {n}' : 'поселение, жителей: {n}', { n: whole(t.people) }) : '';
const FLESH = ['живая древесина', 'грибница', 'известь, как у кораллов', 'морские водоросли'], GROWN = ['Сросшиеся дома', 'Дома здесь выращены и срослись в одно тело. По общим жилам к ним идёт еда, а жители ходят из дома в дом, не выходя наружу.'];
function building(t) {
  const why = [], piece = PIECE[t.form], b = has(t.flesh) ? GROWN : piece && !(t.form === 'heart' && t.what) ? piece : BUILT[t.what] || BUILT[ROLE[t.form] || t.form] || (/^(city|whole|hive)/.test(t.form) ? ['Часть города', 'Город один на всю сушу: он вырос из всех прежних.'] : ['Постройка', '']), age = t.year - t.built, inside = t.what && (!piece || t.form === 'heart');
  if (b[1]) why.push(line('Зачем', b[1]));
  if (inside && has(t.least)) why.push(line('Почему здесь', 'Такую постройку ставят, когда в поселении не меньше {a} жителей. Одна служит примерно {b} жителям.', 'model', { a: whole(t.least), b: whole(t.each) }));
  if (inside && t.what !== 'home') why.push(...served(t));
  if (inside && t.what === 'home' && t.beds) why.push(line('Жители', 'Мест для сна {a}, живут здесь {b}.', 'model', { a: whole(t.beds), b: whole(t.sleepers || 0) }));
  if (inside && t.jobs) why.push(line('Работа', 'Мест для работы {a}, работают здесь {b}.', 'model', { a: whole(t.jobs), b: whole(t.workers || 0) }));
  if (has(t.hangs)) why.push(line('Висит', 'Пол поднят на {x} над землёй: дом держится на стволе.', 'model', { x: metres(t.hangs) }));
  if (t.below) why.push(line('Под землёй', 'Этажей под землёй: {n}.', 'model', { n: whole(t.below) }));
  if (FLESH[t.flesh]) why.push(line('Из чего', 'Стены живые: {x}.', 'model', { x: T(FLESH[t.flesh]) }), line('Почему так', 'Модель сравнила часы труда: растить дома вместе здесь дешевле, чем строить их по отдельности.'));
  const read = !has(t.flesh) && t.built_ && window.GenesisBuilt && window.GenesisBuilt.read(t.built_); if (read && t.form !== 'light') why.push({ topic: T('Из чего'), text: read.lines.filter(q => !/^\s*$/.test(q)).slice(0, 4).join('. ') + (/^(ja|zh)/.test(T.code) ? '。' : '.'), from: 'model' });
  if (t.left || t.gone) why.push(line('Сейчас', 'Здесь больше никто не живёт, постройка разрушается.'));
  else if (has(t.done) && t.done < .98) why.push(line('Сейчас', 'Ещё строится, готово {x}.', 'model', { x: share(t.done) }));
  if (has(t.era) && ERA[t.era]) why.push(line('Время', 'У этого народа сейчас: {x}. История посчитана моделью от первых стоянок.', 'model', { x: T(ERA[t.era]) }));
  return { name: T(b[0]), sub: town(t), facts: [['Высота', has(t.high) ? metres(t.high) : ''], ['Ширина', metres(inside && t.width || t.wide)], ['Этажи', inside && t.storeys ? whole(t.storeys) : ''], ['Возраст', inside && has(age) && age >= 0 && age < 1e5 ? years(age) : '']], why };
}

// ---- what goes about, and what is carried
const CARRY = [['Повозка-обруч', 'Груз лежит внутри одного большого колеса.', 'Дождей на планете {r} мм в год. Дороги сухие и твёрдые, и груз легче катить.'], ['Носильщик', 'Груз лежит в корзинах на спине.', 'Ноги не рвут живую корку на земле и не вязнут. Кормить носильщиков здесь есть чем.'], ['Капсула на нити', 'Капсула висит на нити между мачтами.', 'При тяжести {g} g прочную нить можно натянуть далеко, и дороги по земле не нужны.'],
  ['Летающая повозка', 'Летит над крышами и садится, чтобы взять груз.', 'Воздух здесь плотный для такой тяжести, {a} кг/м³ при {g} g, и летать выгодно.'], ['Капсула подземной дороги', 'Выходит на поверхность, чтобы взять груз, и уходит обратно.', 'Города этого народа и так под землёй, поэтому дороги идут там же.'], ['Сани', 'Груз едет на полозьях.', 'По льду груз скользит сам.'], ['Лодка', 'Возит грузы от причала.', 'Поселение стоит у воды.'], ['Повозка', 'Едет на колёсах по дороге.', 'Есть дерево для колёс и железо для ободов.']];
function carrier(t, w) {
  const c = CARRY[t.carry]; if (!c) return null; const n = w.numbers || {}, air = n.air && n.air.densityPermille * 1.225 / 1000, why = [line('Что это', c[1])];
  if (!/\{r\}/.test(c[2]) && !/\{[ga]\}/.test(c[2]) || /\{r\}/.test(c[2]) && has(n.rainMm) || /\{g\}/.test(c[2]) && has(n.gravityG) && (!/\{a\}/.test(c[2]) || air)) why.push(line('Почему так возят', c[2], 'model', { r: whole(n.rainMm || 0), g: num(n.gravityG || 1, 2), a: num(air || 0, 2) }));
  why.push(line('Что движет', t.driven ? 'Идёт своей силой: народ уже умеет делать двигатели.' : t.led ? 'Кто-то идёт рядом и ведёт: двигателей у народа ещё нет.' : 'Двигателей у народа ещё нет.'));
  if (BUILT[t.from] && BUILT[t.to] && t.from !== t.to) why.push(line('Откуда и куда', 'Откуда: {a}. Куда: {b}.', 'model', { a: T(BUILT[t.from][0]), b: T(BUILT[t.to][0]) }));
  return { name: T(c[0]), sub: town(t), facts: [['Груз', t.load > .02 ? T('загружено на {x}', { x: share(t.load) }) : T('пусто')], ['Скорость сейчас', has(t.pace) ? T('{x} км/ч', { x: num(t.pace * 3.6) }) : ''], ['Высота полёта', t.lift > 1 ? metres(t.lift) : '']], why };
}
// What is borne by hand (src/Borne.h): in what, how, and what it is.
const VESSEL = ['Ноша', 'Связка', 'Сосуд', 'Мешок', 'Плетёная корзина'], LOAD = { water: 'вода', food: 'еда', fuel: 'топливо', earth: 'земля для стен', build: 'материал для дома' };
const BEARS = ['Несут в руках.', 'Несут на спине.', 'Несут на голове.', 'Несут на плече.', 'Несут на двух концах жерди.', 'Несут под собой, в полёте.', 'Тянут за собой по воде.', 'Везут на своей спине.'];
function held(t) {
  const why = [line('Груз', t.full ? 'Внутри: {x}.' : 'Сейчас пусто, за грузом ещё идут. Сюда положат: {x}.', 'model', { x: T(LOAD[t.load] || 'еда') })];
  if (BEARS[t.by]) why.push(line('Как несут', BEARS[t.by]), line('Почему так', 'Модель сравнила все способы, которые позволяет это тело, и взяла тот, где на килограмм груза уходит меньше всего времени.'));
  return { name: T(VESSEL[t.in] || 'Ноша'), sub: town(t), facts: [['Груз', has(t.kg) ? mass(t.kg) : '']], why };
}
const small = (name, text, t, facts = []) => ({ name: T(name), sub: town(t), facts, why: [line('Что это', text)] });

// ---- who lives there
// By the trade Dwellers.h gave them: a workplace takes so many hands, the others go where the town is short of something.
const TRADES = {
  child: ['Ребёнок', 'Ещё растёт. Взрослыми здесь становятся примерно в {g}.'], elder: ['Пожилой житель', 'Тяжёлой работы уже не делает. Обычный срок жизни у этого народа {l}.'],
  gather: ['Собиратель', 'Приносит в поселение еду и топливо из округи.'], hunt: ['Охотник', 'Уходит за дичью. Если к поселению подойдёт хищник, охотники выйдут ему навстречу.'], farm: ['Земледелец', 'Растит еду на поле.'], herd: ['Пастух', 'Смотрит за животными в загоне.'],
  craft: ['Мастер', 'Делает вещи и инструменты.'], smith: ['Мастер', 'Делает главный материал этого народа.'], build: ['Строитель', 'Строит новые дома и чинит старые.'], trade: ['Торговец', 'Меняет на рынке одни вещи на другие.'], study: ['Хранитель знаний', 'Занят общими делами поселения и тем, что нужно помнить.'],
  fish: ['Рыбак', 'Ловит рыбу у причала.'], digger: ['Землекоп', 'Добывает в карьере землю для стен.'], driver: ['Возчик', 'Идёт рядом с грузом и ведёт его.'],
};
const CASTES = [['Строитель', 'Строит город и чинит его.'], ['Говорящий', 'Передаёт другим, что нужно делать.'], ['Хранитель', 'Следит за порядком внутри города.'], ['Носильщик', 'Разносит грузы.']];
const ACTS = ['стоит', 'идёт', 'ест', 'смотрит вокруг', 'летит', 'парит', 'бежит', 'ищет еду', 'прислушивается', 'отряхивается', 'чистится', 'меряется силой', 'лежит', 'работает', 'защищается', 'несёт груз', 'копает', 'строит', 'сидит', 'разговаривает', 'приветствует', 'угрожает', 'боится', 'играет', 'отдыхает'];
const AIMS = ['Пора спать, идёт домой.', '', 'Время еды.', 'Идёт на общий сход у очага.', 'Работа на сегодня закончена.', 'Погода плохая, ищет укрытие.', 'Рядом хищник, спасается.', 'Рядом хищник, защищает остальных.'];
const WORN = ['рубаха', 'штаны', 'юбка', 'накидка', 'капюшон', 'сапоги'], OF = ['растительная ткань', 'шерстяная ткань', 'войлок', 'кожа', 'мех', 'листья', 'плёнка из сока растений', 'ткань на пуху', 'нить коконов', 'древесная кора', 'стебли травы'];
const SPEECH = ['Говорят они светом под кожей.', 'Говорят они через живую землю, касаясь её.', 'Говорят они низким гулом, который чувствуют телом.', 'Говорят они стуком.', 'Говорят они голосом.'];
const on = t => (t.kind_ && t.kind_.wear || []).filter(([role], i, all) => !(t.off >> role & 1) && all.findIndex(q => q[0] === role) === i);
function clad(t) {
  const row = t.kind_, why = []; if (!row) return why; const has_ = on(t), all = (row.wear || []).length, reasons = window.GenesisWhy.clothes(row), dressed = has(t.off);
  if (has_.length) why.push(line(dressed ? 'Одежда сейчас' : 'Одежда', '{list}.', 'model', { list: has_.map(([role, of]) => T(WORN[role]) + ' (' + T(OF[of]) + ')').join(', ').replace(/^./, c => c.toUpperCase()) }));
  else if (all && dressed) why.push(line('Одежда сейчас', 'Верхние вещи остались дома.'));
  const left = dressed ? (row.wear || []).filter(([role]) => t.off >> role & 1).length : 0;
  if (left) why.push(line('Что не надето', t.lasts > 2.4 ? 'Не хватает части вещей: у этого дома мало времени, чтобы шить новое.' : t.airC > 12 ? 'Часть вещей осталась дома: на улице {t}, и в них было бы жарко.' : 'Часть вещей осталась дома: для этой работы и погоды хватает остального.', 'model', { t: degrees(t.airC) }));
  if (t.lasts > 1.35 && has_.length) why.push(line('Износ', 'Вещи носят в {x} раза дольше обычного: ткань стоит многих часов труда, а этот дом может потратить меньше других.', 'model', { x: num(t.lasts) }));
  return why.concat(reasons.slice(0, 5));
}
function person(t) {
  const why = [], caste = CASTES[t.caste], d = caste || TRADES[t.does] || ['Житель', ''], row = t.kind_, G = window.GenesisWhy;
  if (d[1]) why.push(line('Чем занимается', d[1], 'model', { g: years(t.grown || 0), l: years(t.life || 0) }));
  if (caste) why.push(line('Почему эта работа', 'Город живёт как одно тело: каждое тело с рождения устроено для своего дела.'));
  else if (t.work && BUILT[t.work] && t.hands) why.push(line('Почему эта работа', '{place}: там нужно рук {n}, и часть жителей работает там.', 'model', { place: T(BUILT[t.work][0]), n: whole(t.hands) }));
  else if (t.work === 'field') why.push(line('Почему эта работа', 'Полю нужны руки, пока на нём растёт еда.'));
  else if (/^(gather|hunt|build)$/.test(t.does)) why.push(line('Почему эта работа', 'Собирателей, охотников и строителей столько, сколько поселению сейчас нужно еды, топлива и домов. Кому что досталось, решил жребий модели.'));
  const aim = t.meets ? 'Сейчас на общем сходе: раз в день собираются все, кто не спит.' : t.talks ? 'Разговаривает с другими жителями.' : t.aim === 3 ? AIMS[3] : AIMS[t.aim]; if (aim && !caste) why.push(line('Сейчас', aim)); if (t.meets || t.talks) if (SPEECH[t.speech]) why.push(line('Речь', SPEECH[t.speech]));
  if (LOAD[t.load] && t.does !== 'driver') why.push(line('Ноша', t.full ? 'Несёт: {x}.' : 'Идёт за грузом: {x}.', 'model', { x: T(LOAD[t.load]) }));
  if (t.home === 'home' && t.kin > 0) why.push(line('Дом', t.kin === 1 ? 'В доме живёт один житель.' : t.young > 0 ? 'Жителей в доме {n}, из них детей {k}. Родные похожи друг на друга, и ткань у них из одного котла с краской.' : 'Жителей в доме {n}. Родные похожи друг на друга, и ткань у них из одного котла с краской.', 'model', { n: whole(t.kin), k: whole(t.young) }));
  why.push(...clad(t));
  if (row && G) why.push(...(row.mind ? G.body(row).slice(0, 5) : row.line ? [line('Почему такое тело', row.line)] : []));
  if (t.grey > .25) why.push(line('Возраст', 'Волосы седеют с возрастом.')); if (t.scars > 0) why.push(line('Шрамы', 'Шрамов: {n}. Раны приходят случайно, чаще к охотникам и к тем, кто прожил дольше.', 'model', { n: whole(t.scars) }));
  const tall = has(t.up) ? t.up : t.tall; if (has(t.mean) && has(t.tall) && !/^child$/.test(t.does) && Math.abs(t.tall / t.mean - 1) > .06) why.push(line('Рост', t.tall > t.mean ? 'Выше среднего: у народа обычный рост {x}. Рост зависит от родителей и от того, как прошла жизнь.' : 'Ниже среднего: у народа обычный рост {x}. Рост зависит от родителей и от того, как прошла жизнь.', 'model', { x: metres(t.mean) }));
  return { name: T(d[0]), sub: [row && T(row.name), town(t)].filter(Boolean).join(', '), facts: [['Рост', has(tall) ? metres(tall) : ''], ['Возраст', has(t.age) ? years(t.age) : ''], ['Сейчас', T(ACTS[t.act] || 'стоит')]], why };
}
function tame(t) {
  const row = t.kind_, G = window.GenesisWhy, why = [line('Зачем его держат', has(t.carry) ? 'Помогает возить груз.' : 'Живёт в загоне. Жители выбрали вид, который кормится травой и не намного тяжелее их самих.')];
  if (t.led) why.push(line('Сейчас', 'Его ведёт житель.')); if (row && G) why.push(...G.of(row).why.slice(0, 5));
  return { name: row ? T(row.name) : T('Домашнее животное'), sub: town(t), facts: [['Вес', row && row.massKg ? mass(row.massKg) : ''], ['Сейчас', has(t.act) ? T(ACTS[t.act] || 'стоит') : '']], why };
}

// ---- ground and water
const snowChanged = t => t.kind === 'ground' && has(t.snowDelta) && t.snowDelta !== 0 && has(t.snowDepth) && t.snowDepth >= 0;
const meltwater = t => t.kind === 'ground' && has(t.meltDepth) && t.meltDepth > 0;
const frozenMelt = t => t.kind === 'ground' && has(t.meltIce) && t.meltIce > 0;
const snowSite = t => snowChanged(t) || meltwater(t) || frozenMelt(t);
const lossRate = x => has(x) && x >= .001 ? T('{x} мм/ч', { x: num(x, x < .01 ? 3 : 2) }) : '';
const snowProcess = t => !has(t.snowRate) ? '' :
  t.snowDelta < 0 && t.snowRate > 0 ? 'Свежий снег постепенно заполняет след лавины.' :
  t.snowDelta > 0 && t.snowRate < 0 ? 'Снег в отвале постепенно тает.' : '';
function ground(t, w) {
  const p = t.place || {}, facts = [['Высота над морем', has(t.height) ? (t.height < 0 ? '\u2212' : '') + metres(Math.abs(t.height)) : ''], ['Уклон', has(t.slope) ? whole(t.slope) + '°' : ''], ['В тёплое время', has(p.warmth) ? degrees(p.warmth) : ''], ['Ширина', t.town === 'road' && t.broad ? metres(t.broad) : '']].filter(([k]) => k !== 'Высота над морем' || w.sea !== false);
  // The terrain worker still describes the original cover. Only the local snow model knows what remains here.
  if (snowSite(t)) {
    const thin = t.snowDelta < 0, process = snowProcess(t), why = [];
    const liquid = meltwater(t), ice = frozenMelt(t);
    const water = liquid ? T(t.stream ? 'Ручей талой воды' : 'Талая вода') : ice ? T('Замёрзшая талая вода') : '';
    if (water) {
      const layers = [];
      if (liquid) layers.push(['Слой талой воды', metres(t.meltDepth)]);
      if (ice) layers.push(['Запас воды во льду', metres(t.meltIce)]);
      if (liquid && lossRate(t.evapMmh)) layers.push(['Испарение', lossRate(t.evapMmh)]);
      if (liquid && lossRate(t.soakMmh)) layers.push(['Впитывание в грунт', lossRate(t.soakMmh)]);
      facts.unshift(...layers);
      if (liquid && t.freezing) why.push(line('Сейчас', 'Вода замерзает.'));
      if (ice && t.thawing) why.push(line('Сейчас', 'Лёд тает.'));
      why.push(line('Что это', 'Вода из тающего снежного отвала стекает по склону и собирается в низинах.'));
      if (!snowChanged(t)) return { name: water, sub: '', facts, why };
    }
    facts.unshift([thin ? 'Тоньше, чем вокруг' : 'Толще, чем вокруг', metres(Math.abs(t.snowDelta))],
      ['Толщина снега сейчас', t.snowDepth === 0 ? T('{x} см', { x: whole(0) }) : metres(t.snowDepth)]);
    if (process) why.push(line('Сейчас', process));
    if (!water) why.push(line('Что это', 'Модель показывает, как изменилась толщина снега в этом месте. Она не предсказывает сход лавин.'));
    return { name: T(thin ? 'След лавины' : 'Снежный отвал'), sub: water, facts, why };
  }
  const n = w.numbers, earth = w.id === 'earth', why = [], parts = Object.keys(LAND).filter(k => has(p[k]) && p[k] > .06).sort((a, b) => p[b] - p[a]).slice(0, 4), top = t.white > .5 ? 'snow' : parts[0], mats = n && n.plants && n.plants.ground && n.plants.ground.habit === 'mat';
  const TOWN = { road: 'Дорога', yard: 'Двор', field: 'Поле', pit: 'Карьер', hard: 'Мостовая или площадка', lawn: 'Газон', park: 'Участок в городе' }, NAME = { sand: 'Песок', soil: 'Почва', rock: 'Голая порода', snow: 'Снег', grass: mats ? 'Живой ковёр' : 'Трава', trees: 'Лесная земля', ice: 'Лёд', lava: 'Лава' };
  const name = T(TOWN[t.town] || (t.mire > .5 ? 'Болото' : NAME[top] || 'Грунт')); if (!t.town && !t.place && !(t.mire > .5)) why.push(line('Что это', 'Поверхность планеты в этом месте.'));
  if (t.town === 'road') why.push(line('Дорога', ['Тропа: её протоптали жители.', 'Грунтовая дорога.', 'Мощёная дорога.', 'Большая дорога для машин.'][t.grade] || 'Дорога между домами.')); if (t.town === 'yard') why.push(line('Двор', 'Земля у домов: её вытоптали или расчистили, поэтому здесь ничего не растёт.'));
  if (t.town === 'field') why.push(line('Поле', has(t.bears) ? 'Здесь растят еду. Земля даёт {x} полного урожая.' : 'Здесь растят еду.', 'model', { x: share(t.bears || 0) })); if (t.town === 'pit') why.push(line('Карьер', 'Отсюда берут материал для домов, рядом лежит отвал.')); if (/^(hard|lawn|park)$/.test(t.town)) why.push(line('Откуда известно', 'Улицы и дома взяты с карты OpenStreetMap.', 'known'));
  const mix = keys => parts.filter(k => /^(grass|trees)$/.test(k) === keys).map(k => T(LAND[k]) + ' ' + share(p[k])).join(', ').replace(/^./, c => c.toUpperCase());      // what grows stands on the ground: two sums, not one
  if (!(t.town && t.town !== 'field')) for (const [topic, list] of [['Из чего', mix(false)], ['Что растёт', mix(true)]]) if (list && !((mats || t.town) && topic === 'Что растёт')) why.push(line(topic, '{list}.', 'model', { list }));
  if (!(t.town && t.town !== 'field')) {
    const year = has(p.year) ? p.year : NaN, rain = n && n.rainMm;
    if (!t.town && t.air && top === 'snow' && (t.white > .5 || p.snow > .5) && t.slope >= 30 && t.slope <= 60)
      why.push(line('Лавина', 'Когда слой снега теряет опору, он скользит вниз и увлекает за собой другой снег. Модель показывает уклон и снег, но не рассчитывает момент схода.'));
    if (t.white > .5 && !(p.snow > .5)) why.push(line('Почему', 'Сейчас холодное время года, и здесь лежит снег. К теплу он растает.'));
    else if (top === 'snow' || top === 'ice') why.push(line('Почему', has(p.warmth) && p.warmth < 3 ? 'Здесь {t} в тёплое время года, поэтому снег и лёд не успевают растаять.' : 'Снега выпадает больше, чем успевает растаять.', 'model', { t: degrees(p.warmth || 0) }));
    else if (top === 'sand' && has(rain) && rain < 500) why.push(line('Почему', 'Осадков на планете всего {r} мм в год: растениям не хватает воды, и ветер гонит песок.', 'model', { r: whole(rain) }));
    else if (top === 'rock' && t.slope > 25) why.push(line('Почему', 'Склон крутой, {s}°: почва с него осыпается.', 'model', { s: whole(t.slope) }));
    else if (top === 'grass' && has(p.wood) && p.wood < .5 && !earth && has(p.warmth)) why.push(line('Почему', 'Света и тепла для травы хватает, {t} в тёплое время года, а деревья стоят редко.', 'model', { t: degrees(p.warmth) }));
    else if (top === 'lava') why.push(line('Почему', 'Порода здесь расплавлена жаром планеты.'));
    if (t.mire > .5) why.push(line('Болото', p.warmMire > .5 ? 'Место низкое и тёплое, вода не уходит.' : 'Место низкое и прохладное: вода не уходит, а растения гниют медленно и копятся торфом.'));
    if (has(year)) why.push(line('Тепло', 'Средняя температура года здесь {a}, в самый холодный месяц {b}.', earth ? 'known' : 'model', { a: degrees(year), b: degrees(has(p.cold) ? p.cold : year) }));
  }
  return { name, sub: '', facts, why };
}
function water(t, w) {
  const p = t.place || {}, n = w.numbers, earth = w.id === 'earth', why = [], name = T(t.mire > .5 ? 'Болотная вода' : t.fresh ? 'Пресная вода' : 'Море'), other = w.id === 'titan';
  if (other) return { name, sub: T('жидкий метан и этан'), facts: [['Глубина', has(t.deep) ? metres(t.deep) : '']], why: [line('Почему не вода', 'Здесь около 180 градусов мороза. Вода при таком холоде тверда как камень, а метан и этан остаются жидкими.', 'known')] };
  if (has(t.sight)) why.push(line('Прозрачность', 'Под водой видно примерно на {x}.', 'model', { x: metres(t.sight) }));
  const inside = [['silt', 'ил'], ['algae', 'водоросли'], ['peat', 'торф']].filter(([k]) => t[k] > .05); why.push(line('Цвет', inside.length ? 'Сама вода поглощает красный свет, поэтому глубокая вода синяя. Здесь цвет меняют: {list}.' : 'Вода поглощает красный свет, а синий возвращает. Чем глубже, тем темнее.', 'known', { list: inside.map(q => T(q[1])).join(', ') }));
  if (has(t.murk) && t.murk > .15) why.push(line('Муть', 'Течение несёт ил, вода мутная.'));
  if (n && has(n.surfaceC)) why.push(line('Почему жидкая', 'Средняя температура планеты {t}, давление {p} от земного: при таких вода не замерзает вся и не кипит.', 'model', { t: degrees(n.surfaceC), p: num(n.pressurePa / 101325, 2) }));
  return { name, sub: '', facts: [['Глубина', has(t.deep) ? metres(t.deep) : ''], ['Воздух в тёплое время', has(p.warmth) ? degrees(p.warmth) : '']], why };
}

// ---- the sky
const DROPS = { water: 'вода', methane: 'метан', acid: 'серная кислота', ammonia: 'аммиак', carbonDioxide: 'углекислый газ', dust: 'пыль' };
function sky(t, w) {
  const q = t.weather, n = w.numbers, why = [], cloudy = q && q.cover > .3, dense = n && n.air && n.air.densityPermille * 1.225 / 1000, night = has(t.star) && t.star < -6;
  if (q && q.layer) why.push(line('Облака', 'Слой облаков лежит на высоте от {a} до {b}. Из чего он: {x}.', 'model', { a: metres(q.layer.km * 1000), b: metres(q.layer.endKm * 1000), x: T(DROPS[q.layer.of] || 'вода') })); else if (cloudy && DROPS[q.kind]) why.push(line('Облака', 'Воздух поднимается, остывает, и в нём появляются капли. Из чего они: {x}.', 'model', { x: T(DROPS[q.kind]) }));
  if (q && q.mmH > .05) why.push(line('Осадки', 'Сейчас выпадает {x} мм в час.', 'model', { x: num(q.mmH) }));
  if (!(n && !(n.pressurePa > 100)) && w.air !== false) why.push(night ? line('Цвет', 'Звезда зашла, и воздух почти ничего не рассеивает: небо тёмное.') : line('Цвет', n && n.star && n.star.temperatureK < 4000 ? 'Воздух рассеивает синий свет сильнее красного. Звезда красная, {t} К, синего в её свете мало, и небо не такое синее, как наше.' : 'Воздух рассеивает синий свет сильнее красного, поэтому ясное небо днём синее, а у горизонта светлее.', n ? 'model' : 'known', { t: whole(n && n.star ? n.star.temperatureK : 0) }));
  else why.push(line('Цвет', 'Воздуха почти нет, рассеивать свет нечему, поэтому небо чёрное и днём.', n ? 'model' : 'known'));
  return { name: T('Небо'), sub: '', facts: [['Закрыто облаками', q && has(q.cover) ? share(Math.min(1, q.cover)) : ''], ['Ветер', q && has(q.speed) ? T('{x} м/с', { x: num(q.speed) }) : ''], ['Давление у земли', n && n.pressurePa > 100 ? T('{x} земного', { x: num(n.pressurePa / 101325, 2) }) : ''], ['Плотность воздуха', dense > .001 ? T('{x} кг/м³', { x: num(dense, 2) }) : '']], why };
}
function disc(t) {
  const o = t.other || {}, why = [], wide = o.radiusKm && o.km ? 2 * Math.asin(Math.min(1, o.radiusKm / o.km)) * 180 / Math.PI : NaN;
  if (has(wide)) why.push(line('Размер на небе', 'Отсюда диск виден под углом {a}°. Луна с Земли занимает полградуса.', 'model', { a: num(wide, wide < 1 ? 2 : 1) })); why.push(line('Как попасть', 'Нажмите на имя рядом с диском, и камера полетит туда.', 'model')); if (o.star) why[why.length - 1] = line('Что это', 'Звезда этой системы: от неё здесь свет и тепло.', 'model');
  return { name: T(o.name || 'Небесное тело'), sub: T(o.star ? 'звезда' : 'другой мир на небе'), facts: [['Расстояние', o.km ? T('{x} тыс. км', { x: num(o.km / 1000, o.km < 1e5 ? 1 : 0) }) : ''], ['Поперечник', o.radiusKm ? T('{x} км', { x: num(o.radiusKm * 2, 0) }) : '']], why };
}

// Places that are drawn by hand of a scene and not grown by a model say so.
const MADE = { camp: ['База поселенцев', 'Временная база: укрытия, склад, вышка и приборы.'], refuge: ['Убежище', 'Здесь пережидают рассвет, который сжигает всё снаружи. Ворота закрываются за десять минут до него.'], skytown: ['Город в облаках', 'Он держится на лёгком газе в толще воздуха: внизу слишком горячо и тесно от давления.'], isles: ['Парящая скала', 'Такие скалы придуманы для фильма: в природе камень не парит.'], stoneworks: ['Каменная кладка', 'Блоки стоят на своём весе. Размеры взяты с настоящей постройки.'], station: ['Боевая станция', 'Сделана по фильму «Звёздные войны».'], destroyer: ['Звёздный крейсер', 'Сделан по фильму «Звёздные войны».'], settlement: ['Здание базы', 'Часть базы поселенцев.'] };
// The parts of what is built by hand: the camp and the base tell which of their things it is.
const PART = {
  camp: ['Жилой модуль', 'Склад', 'Теплица', 'Солнечные панели', 'Мачта связи', 'Метеостанция', 'Бак', 'Бур', 'Ящики', 'Ящики', 'Ящики', 'Вездеход', 'Посадочный модуль', 'Фонарь', 'Жилой модуль', 'Лаборатория', 'Шлюз', 'Круглый модуль', 'Дорожка', 'Сани', 'Флаг', 'Плавильная печь', 'Труба печи', 'Литейная', 'Кран', 'Каменные блоки', 'Рабочий стол', 'Баки', 'Маяк'],
  settlement: { farm: ['Ферма', 'Дом и постройки фермы, которая собирает воду из воздуха.'], crawler: ['Ползущая крепость', 'Гусеничная машина, в которой живут и возят лом.'], shell: ['Дом из раковины', 'Жилище в большой раковине.'], house: ['Дом посёлка', 'Толстые стены держат прохладу днём и тепло ночью.'] },
  stoneworks: { pyramid: ['Пирамида', 'Гробница фараона в Гизе. Ей около четырёх с половиной тысяч лет.'], sphinx: ['Большой сфинкс', 'Вырублен из цельной скалы рядом с пирамидами.'], wall: ['Великая Китайская стена', 'Кирпичная стена с зубцами и башнями, построена при династии Мин.'] },
};
const made = t => {
  const m = MADE[t.layer] || ['Сооружение', 'Оно построено, а не выросло само. Подробнее модель о нём не говорит.'], film = /^(isles|station|destroyer)$/.test(t.layer) || t.layer === 'settlement' && t.part !== 'house', known = t.layer === 'stoneworks', p = PART[t.layer] && PART[t.layer][t.layer === 'camp' ? t.which : t.part];
  const own = Array.isArray(p) ? p : p ? [p, ''] : m, why = [line('Что это', own[1] || m[1], film ? 'film' : known ? 'known' : 'made')];
  return { name: T(own[0]), sub: own !== m && !known ? T(m[0]) : '', facts: [['Высота', has(t.high) ? metres(t.high) : ''], ['Ширина', has(t.wide) ? metres(t.wide) : '']], why };
};

// ---- a house, a bridge of the map of the Earth
const USES = { unknown: 'Дом', flats: 'Многоквартирный дом', house: 'Жилой дом', office: 'Офисное здание', shop: 'Магазин', works: 'Промышленное здание', temple: 'Храм', hall: 'Общественное здание', shed: 'Небольшая постройка', canopy: 'Навес', left: 'Брошенный дом', bridge: 'Мост' };
const STUFF = { plaster: 'штукатурка', brick: 'кирпич', concrete: 'бетон', glass: 'стекло', metal: 'металл', stone: 'камень', wood: 'дерево' };
function house(t) {
  const bridge = t.use === 'bridge', why = [line('Откуда', bridge ? 'Линия моста взята с карты OpenStreetMap. Опоры и пролёты достроила программа.' : 'Контур дома взят с карты OpenStreetMap. Её составляют люди по снимкам и обходам.', 'known')];
  if (!bridge) {
    if (STUFF[t.stuff]) why.push(line('Из чего', 'Стены в модели: {x}. Если на карте материал не указан, его выбирает программа по месту и размеру дома.', 'made', { x: T(STUFF[t.stuff]) }));
    why.push(line('Высота', 'Высота или число этажей берутся с карты. Где их нет, программа ставит обычную высоту для таких домов в этой стране.', 'made'), line('Жители', 'Кто хозяин и сколько человек здесь живёт, карта не сообщает.', 'known'));
  }
  return { name: T(USES[t.use] || 'Дом'), sub: '', facts: [['Высота', metres(t.high)], ['Этажи', /^(flats|house|office)$/.test(t.use) && t.high > 2 ? '≈ ' + whole(Math.max(1, Math.round(t.high / 3.1))) : ''], ['Площадь под домом', !bridge && t.area ? T('{x} м²', { x: few(t.area) }) : '']], why };
}

// ---- models of real places (examples/planet/Landmarks.h). at: the place of the atlas that tells of it (places/earth.json); its card opens instead
const LANDMARKS = {
  basil: ['Собор Василия Блаженного', 'Построен при Иване Грозном в честь взятия Казани, освящён в 1561 году.'], notredame: ['Собор Парижской Богоматери', 'Его начали строить в 1163 году. После пожара 2019 года собор восстановили и открыли в декабре 2024 года.'], kremlin: ['Московский Кремль', 'Кирпичные стены и башни построены в конце XV века.'], eiffel: ['Эйфелева башня', 'Построена к Всемирной выставке 1889 года. Высота с антеннами 330 метров.'],
  tokyotower: ['Токийская башня', 'Телебашня 1958 года высотой 333 метра.'], zojohall: ['Храм Дзодзёдзи', 'Буддийский храм в Токио, где похоронены шесть сёгунов Токугава.'], esb: ['Эмпайр-стейт-билдинг', 'Небоскрёб 1931 года. Почти сорок лет был самым высоким зданием в мире.'], chrysler: ['Крайслер-билдинг', 'Небоскрёб 1930 года со стальным шпилем.'], onewtc: ['Всемирный торговый центр 1', 'Самое высокое здание Нью-Йорка, открыто в 2014 году.'],
  wtcmuseum: ['Мемориал 11 сентября', 'Два бассейна лежат на месте разрушенных башен-близнецов.'], oculus: ['Окулус', 'Вокзал и торговый центр Сантьяго Калатравы, открыт в 2016 году.'], lagos: ['Национальный театр в Лагосе', 'Построен к фестивалю африканского искусства 1977 года.'], westerkerk: ['Вестеркерк', 'Протестантская церковь XVII века в Амстердаме. В ней похоронен Рембрандт.'],
  tverpalace: ['Путевой дворец в Твери', 'Построен в XVIII веке для остановок царской семьи по дороге из Петербурга в Москву.'], tvercathedral: ['Спасо-Преображенский собор в Твери', 'Собор взорвали в 1935 году и построили заново в XXI веке.'], tverchapel: ['Часовня в Твери', 'Модель сделана отдельно от карты.'], tverprince: ['Памятник Михаилу Тверскому', 'Конный памятник тверскому князю.'],
  gum: ['ГУМ', 'Торговые ряды 1893 года со стеклянной крышей.'], museum: ['Исторический музей', 'Здание из красного кирпича, открыто для посетителей в 1883 году.'], kazan: ['Казанский собор на Красной площади', 'Собор снесли в 1936 году и восстановили в 1993 году.'], senate: ['Сенатский дворец', 'Построен в XVIII веке. Сейчас это резиденция президента России.'], necropolis: ['Некрополь у Кремлёвской стены', 'Мавзолей Ленина и могилы у стены.'], lobnoye: ['Лобное место', 'Каменное возвышение, с которого объявляли царские указы.'], minin: ['Памятник Минину и Пожарскому', 'Открыт в 1818 году на народные деньги.'], redsquare: ['Красная площадь', 'Главная площадь Москвы.'],
  chaillot: ['Дворец Шайо', 'Построен к Всемирной выставке 1937 года.'], iena: ['Йенский мост', 'Мост через Сену к Эйфелевой башне, построен при Наполеоне.'], seine: ['Набережная Сены', 'Набережные Сены в Париже внесены в список Всемирного наследия.'], invalides: ['Дом инвалидов', 'Построен при Людовике XIV для старых солдат. Здесь гробница Наполеона.'], charlemagne: ['Памятник Карлу Великому', 'Конный памятник перед собором Парижской Богоматери.'], virgin: ['Статуя Девы Марии', 'Стоит у собора Парижской Богоматери.'],
  gate: ['Мост «Золотые Ворота»', 'Подвесной мост 1937 года. Главный пролёт 1280 метров.'],
};
Object.assign(LANDMARKS, { zojogate: LANDMARKS.zojohall, wtcpool: LANDMARKS.wtcmuseum, varsovie: LANDMARKS.chaillot });
const ATLAS = { nsc: 'chernobyl', chnpp: 'chernobyl', pripyatpark: 'chernobyl', energetik: 'chernobyl', moynaq: 'aral', moynaqsouth: 'aral', banqiao: 'banqiao', halifaxbell: 'halifax', vajont: 'vajont', bhopal: 'bhopal', beirutsilos: 'beirut', fukushima: 'fukushima', fukutanks: 'fukushima', fukutanksouth: 'fukushima', carmo: 'lisbon', portauprince: 'haiti', catalani: 'messina', apung: 'sumatra', rikuzentakata: 'tohoku', olema: 'sanfrancisco', yaodong: 'shaanxi', lakehurst: 'hindenburg', hindenburg: 'hindenburg', hindenburgsite: 'hindenburg', mesamota: 'tenerife', osutaka: 'jal123', saintpierre: 'pelee', armero: 'armero', armerowalls: 'armero', nyos: 'nyos', chebarkul: 'chelyabinsk', vredefort: 'vredefort' };
const landmark = t => { const m = LANDMARKS[/^gate/.test(t.name) ? 'gate' : t.name] || ['Памятное место', 'Модель сделана отдельно от карты.']; return { name: T(m[0]), sub: '', facts: [['Высота', t.high > .5 ? metres(t.high) : '']], why: [line('Что это', m[1], /отдельно от карты/.test(m[1]) ? 'made' : 'known'), line('Модель', 'Эта модель сделана отдельно, по снимкам и чертежам. Соседние дома построены по карте.', 'made')] }; };

// ---- all the rest there is to see: name, what it is, whose word that is
const SEEN = {
  grass: ['Трава', 'Из одного основания растут сразу несколько стеблей. На ветру они гнутся, а под ногами приминаются.'],
  cloud: ['Облака', 'Мелкие капли или кристаллы рассеивают свет. Чем плотнее облако, тем хуже видно то, что за ним.'],
  rain: ['Дождь', 'Капли падают, а ветер сносит их в сторону. Поэтому в полёте они оставляют косые следы.'],
  tornado: ['Смерч', 'Вращающийся столб воздуха тянется от облака к поверхности. Внизу он поднимает пыль или брызги.'],
  seaIce: ['Морской лёд', 'Море замерзает с поверхности. Ветер и течение раздвигают льдины, и между ними открывается вода.'],
  berg: ['Айсберг', 'Обломок ледника, который дошёл до моря. Под водой почти девять десятых льда.', 'known'], drifter: ['Плавучий гигант', 'Огромное животное, которое держится у поверхности и не спешит.'], spire: ['Известковая башня', 'Горячая вода выносит известь, и та оседает вокруг струи. Так за долгое время вырастает башня.'], pillar: ['Башня до облаков', 'Её построили жители. Она выше любого дома и видна издалека.', 'made'],
  steam: ['Столб пара', 'Горячая вода выходит из-под земли и на холоде превращается в пар.'], smoke: ['Столб дыма', 'Дым поднимается, пока он теплее воздуха вокруг, а потом стелется.'], machine: ['Рабочая машина', 'Она работает там, где модель нашла для неё дело: копает, возит или строит.', 'made'], ridger: ['Гребнеспин', 'Огромный зверь, который ходит под поверхностью и поднимается наверх спиной.', 'made'], sandworm: ['Песчаный червь', 'Огромный червь, который движется в песке. Он сделан по книгам и фильмам о Дюне.', 'film'],
  chimney: ['Чёрный курильщик', 'Из дна бьёт горячая вода с растворёнными металлами. На холоде они оседают и строят трубу.', 'known'], seep: ['Выход тёплой воды', 'Тёплая вода сочится со дна, и у неё живут бактерии.', 'known'], pillow: ['Подушечная лава', 'Лава, вытекшая под водой, быстро застывает снаружи и ложится округлыми подушками.', 'known'], lava: ['Лавовое озеро', 'Расплавленная порода стоит в жерле. Тёмная корка на ней всё время лопается.', 'known'], lavajet: ['Фонтан лавы', 'Газ выходит из расплава и выбрасывает его вверх, как пену из бутылки.', 'known'], ash: ['Столб пепла', 'Горячий газ с пеплом легче воздуха вокруг и поднимается, пока не остынет.', 'known'],
  porch: ['Вход в пещеру', 'За этим входом начинается пещера, в неё можно войти.', 'made'], flyer: ['Летающая машина', 'Жители летают на таких по городу.'], ring: ['Кольца', 'Это не сплошной диск, а множество отдельных глыб и крупинок. Каждая летит вокруг планеты сама.', 'known'], wreck: ['Затонувший корабль', 'Модель стоит на настоящем месте крушения.', 'made'], passer: ['Прохожий', 'Людей на улицы ставит программа. Это никто из настоящих жителей.', 'made'], street: ['Уличный предмет', 'Такие вещи есть на улицах города. Место для этой выбрала программа по ширине улицы.', 'made'],
  avalanche: ['Снежная лавина', 'В модели сила тяжести тянет снег вниз по склону, а трение замедляет движение. Скорость указана для той части лавины, которой вы коснулись.'],
  trunk: ['Поваленный ствол', 'Дерево свалил взрыв. Стволы лежат вершинами в ту сторону, куда шла ударная волна.', 'known'], sitter: ['Обитатель дна', 'Живёт на дне и почти не сходит с места.'],
};
// Things of a street, in the order of town::Thing (examples/planet/Street.h).
const STREET = ['Легковая машина', 'Легковая машина', 'Легковая машина', 'Старая машина', 'Внедорожник', 'Фургон', 'Грузовик', 'Автобус', 'Фонарь', 'Фонарь', 'Светофор', 'Скамейка', 'Урна', 'Скамейка', 'Урна', 'Мусорный бак', 'Мусорный бак', 'Столбик', 'Столбик', 'Велосипед', 'Стойка для велосипедов', 'Остановка', 'Остановка', 'Дорожный знак', 'Шкаф с проводами', 'Люк', 'Решётка стока', 'Афишная тумба', 'Киоск', 'Почтовый ящик', 'Пожарный гидрант', 'Торговый автомат', 'Столб', 'Провода', 'Столик кафе', 'Стул кафе', 'Зонт кафе', 'Кадка с растением', 'Дорожный конус', 'Мешки с мусором', 'Вывеска', 'Вывеска', 'Светофор', 'Мотороллер', 'Решётка у дерева', 'Перила', 'Перила', 'Ограждение', 'Живая изгородь', 'Клумба'];
const CRAFT = { stage: ['Ступень ракеты', 'Разгоняет корабль и возвращается, чтобы лететь снова.'], carrier: ['Транспортная платформа', 'Возит ступени от завода к старту.'], nose: ['Носовой обтекатель', 'Закрывает груз от встречного воздуха.'], load: ['Груз ракеты', 'Его выводят на орбиту.'], ferry: ['Челнок', 'Возит людей и грузы между поверхностью и станцией.'], satellite: ['Спутник связи', 'Передаёт вести через полпланеты.'], building: ['Корабль на стапеле', 'Его собирают на орбите: с поверхности такой не поднять целиком.'], dock: ['Стапель', 'Здесь на орбите собирают большие корабли.'], starship: ['Большой корабль', 'Он не садится на планету и живёт в космосе.'], pad: ['Космодром', 'Отсюда поднимаются ракеты жителей.'] };
function seen(t) {
  const m = t.what === 'craft' ? CRAFT[t.part] || CRAFT.pad : SEEN[t.what]; if (!m) return null; const own = t.name && t.what === 'sitter', why = [], facts = [['Длина', has(t.long) ? metres(t.long) : ''], ['Высота', has(t.high) && t.high > .01 ? metres(t.high) : ''], ['Ширина', has(t.wide) ? metres(t.wide) : ''], ['Размер', has(t.size) ? metres(t.size) : '']];
  why.push(own && t.line ? line('Кто это', t.line) : line('Что это', m[1], m[2] || 'model'));
  let name = m[0];
  if (t.what === 'grass' && t.mown) name = 'Газон';
  if (t.what === 'cloud') facts.push(['Нижняя граница облаков', has(t.base) && t.base >= 0 ? metres(t.base) : ''], ['Закрывают свет', has(t.dense) ? share(t.dense) : '']);
  if (t.what === 'rain') {
    name = ({ methane: 'Метановый дождь', acid: 'Кислотный дождь', ammonia: 'Аммиачный дождь' })[t.weather && t.weather.kind] || name;
    facts.push(['Осадки', has(t.mmh) ? T('{x} мм/ч', { x: few(t.mmh) }) : ''], ['Скорость падения', has(t.speed) ? T('{x} м/с', { x: few(t.speed) }) : '']);
  }
  if (t.what === 'tornado' && t.sea) name = 'Водяной смерч';
  if (t.what === 'seaIce') facts.push(['Над водой', has(t.over) ? metres(t.over) : ''], ['Глубина', has(t.depth) ? metres(t.depth) : ''], ['Доля льда', has(t.cover) ? share(t.cover) : '']);
  if (t.what === 'berg') { facts.push(['Над водой', metres(t.over)]); if (t.shelf) why.push(line('Форма', 'Вершина плоская: он откололся от шельфового ледника.', 'known')); }
  if (t.what === 'ring') { facts.length = 0; facts.push(['Внутренний край', T('{x} км', { x: whole(t.inner / 1000) })], ['Внешний край', T('{x} км', { x: whole(t.outer / 1000) })], ['Закрывают свет', share(t.dense)]); }
  if (t.what === 'avalanche') facts.push(
    ['Скорость в момент касания', has(t.speed) && t.speed >= 0 ? T('{x} м/с', { x: num(t.speed) }) : ''],
    ['Уклон в месте отрыва', has(t.slope) && t.slope >= 0 && t.slope <= 90 ? whole(t.slope) + '°' : '']);
  if (t.what === 'craft') why.push(line('Почему есть', 'История этого народа в модели дошла до полётов в космос.'));
  if (t.what === 'flyer') { facts.push(['Мест', has(t.seats) ? whole(t.seats) : ''], ['Скорость сейчас', t.pace ? T('{x} км/ч', { x: whole(t.pace * 3.6) }) : T('стоит')]); why.push(line('Почему такая', 'Модель подобрала размер, винты и крылья по тяжести, плотности воздуха и весу жителей.')); }
  if (t.what === 'street' && t.goes) facts.push(['Сейчас', T('едет')]);
  if (t.what === 'machine') facts.push(['Работников', t.hands ? whole(t.hands) : '']);
  if (t.what === 'wreck') facts.push(['Глубина', has(t.depth) ? metres(Math.abs(t.depth)) : '']);
  return { name: T(own ? t.name : t.what === 'street' && STREET[t.thing] || name), sub: own ? t.latin || '' : '', facts, why };
}

window.GenesisThings = {
  of(t, world) {
    if (!t) return null; const w = world || {}, q = { ...t, built_: t.fabric }, r = { plant, stone, building, carrier, ground, water, sky, disc, made, house, landmark, seen, mast: t => small('Мачта с нитью', 'Она держит нить, по которой ходят грузы. Дороги по земле не нужны.', t, [['Высота', metres(t.high)]]), mouth: t => small('Вход в подземную дорогу', 'Отсюда грузы уходят под землю и выходят в другом месте поселения.', t), held, person, tame, clinker: () => ({ name: T('Сборщик лома'), sub: '', facts: [], why: [line('Кто это', 'Маленький народ в плащах с капюшоном. Они собирают лом и чинят его.', 'made')] }) }[t.kind];
    const c = r && r(q, w); if (!c) return null; return { ...c, side: t.outline ? { outline: t.outline, along: t.along, up: t.up, wide: !/^(carrier|person|tame)$/.test(t.kind) } : null, facts: c.facts.filter(f => f[1]).map(([a, b]) => [T(a), b]), why: c.why.filter(q => q.text) };
  }, TREES, FORMS, BUILT, CARRY, MADE, PART, USES, STUFF, LANDMARKS, ATLAS, SEEN, STREET, CRAFT, TRADES, CASTES, ROOM, VESSEL, LOAD,
};

// The card. The camera stays where it is; the place of the press is marked by the words alone.
const need = (name, src) => window[name] ? Promise.resolve() : window.GENESIS_LOAD(src, name);
const dress = () => { if (!document.querySelector('link[href*="craft/craft.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'craft/craft.css' + (window.GENESIS_V || ''); document.head.append(l); } return need('GenesisSheet', 'craft/sheet.js'); };
window.GenesisCards = (canvas, { view, world }) => {
  const box = canvas.closest('.explore') || canvas.parentElement, panel = document.createElement('aside'); panel.className = 'craft-panel beast-panel thing-panel'; panel.hidden = true; panel.setAttribute('aria-live', 'polite'); box.append(panel);
  const frame = document.createElement('div'); frame.className = 'thing-frame'; frame.hidden = true; canvas.after(frame);
  // Four corners round the whole of the thing, as long as its card is open. What goes about without a number is marked where it was pressed, for a moment.
  let held_ = null; const GOES = /^(carrier|held)$/, MOVES = /^(flyer|passer|machine|drifter|ridger|sandworm|craft|tornado)$/;
  const mark = t => { const own = t && (t.kind === 'person' || t.kind === 'tame') && t.id; held_ = t && view.frameOf && (own || t.mark) ? { id: own || 0, at: t.mark, until: own || !(GOES.test(t.kind) || t.goes || MOVES.test(t.what)) ? Infinity : performance.now() + 1600 } : null; if (!held_) frame.hidden = true; };
  const ring = () => {
    const b = held_ && performance.now() < held_.until && view.frameOf(held_.id, held_.at); if (!b || b[2] < 0 || b[3] < 0 || b[0] > 1 || b[1] > 1) { frame.hidden = true; return; }
    const W = canvas.clientWidth, H = canvas.clientHeight, pad = 6, least = 26; let [l, t, r, d] = [b[0] * W - pad, b[1] * H - pad, b[2] * W + pad, b[3] * H + pad]; const x = Math.max(least - r + l, 0) / 2, y = Math.max(least - d + t, 0) / 2; l = Math.max(l - x, 4); r = Math.min(r + x, W - 4); t = Math.max(t - y, 4); d = Math.min(d + y, H - 4);
    if (r - l < 8 || d - t < 8) { frame.hidden = true; return; } frame.hidden = false; frame.style.cssText = `width:${(r - l).toFixed(1)}px;height:${(d - t).toFixed(1)}px;transform:translate(${l.toFixed(1)}px,${t.toFixed(1)}px)`;
  };
  let shown = null, asked = 0; const others = () => [window.GenesisCraft && window.GenesisCraft.fleet, window.GenesisPlaces && window.GenesisPlaces.atlas].filter(f => f && f.panel && !f.panel.hidden);
  const canSlide = t => t.kind === 'ground' && t.slide === true && typeof view.avalanche === 'function';
  function card(keep) {
    const S = window.GenesisSheet, c = shown && S && window.GenesisThings.of(shown.thing, shown.world); if (!c) { close(); return; }
    const why = c.why.map(w => `<li><h3>${S.esc(w.topic)}</h3><p>${S.esc(w.text)}</p><small data-from="${w.from}">${S.esc(window.GenesisWhy.label(w.from))}</small></li>`).join('');
    const action = canSlide(shown.thing) ? S.acts([{ do: 'avalanche', icon: 'eye', main: true, name: T('Показать сход снега') }]) : '';
    const error = shown.slideFailed ? `<p class="sheet-aside">${S.esc(T('Здесь сейчас нельзя показать сход снега.'))}</p>` : '';
    S.put(panel, S.head({ title: c.name, sub: c.sub }) + action + error + (window.GenesisBeside ? window.GenesisBeside.draw(c.side, c.name) : '') + S.tiles(c.facts.map(([name, value]) => ({ name, value }))) + `<h3 class="why-head">${S.esc(T('Что известно'))}</h3><ul class="why">${why}</ul>`, keep);
  }
  /// A thing of view.thingAt(); its words come in a moment, and what the workers know of the place a little later.
  async function open(t) {
    const me = ++asked, id = t.body || view.state().body; for (const o of others()) o.close(); for (const p of document.querySelectorAll('.plane-panel:not([hidden]) [data-do=close], .beast-panel:not(.thing-panel):not([hidden]) [data-do=close]')) p.click();
    // The snow keeps moving after the press. Its speed is a snapshot, with no fixed frame on the ground.
    mark(t.what === 'avalanche' ? null : t); const place = t.kind === 'landmark' && ATLAS[t.name]; if (place && window.GenesisPlaces && window.GenesisPlaces.open(place, false)) { close(); mark(t); if (held_) held_.until = performance.now() + 6000; return; }
    const more = Promise.resolve(view.thingOf ? view.thingOf(t) : t).catch(e => { console.warn('things.js: ' + e.message); return t; }), about = Promise.resolve(world(id)).catch(() => ({ id }));
    await Promise.all([dress(), need('GenesisWhy', 'why.js'), t.outline ? need('GenesisBeside', 'beside.js') : null, t.kind === 'building' ? need('GenesisBuilt', 'atlas/built.js').catch(() => {}) : null]); const w = await about; if (me !== asked) return;
    const soon = new Promise(ok => setTimeout(ok, 350, null)), first = await Promise.race([more, soon]); if (me !== asked) return; shown = { thing: first || t, world: w, body: id, followSnow: snowSite(t) }; card(); if (!shown) return; box.classList.add('crafts'); if ((window.GENESIS_TALL||(window.GENESIS_TALL=matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)'))).matches) scrollTo(0, 0);
    if (!first) {
      const all = await more; if (me !== asked || !shown) return;
      // The place can arrive after several snow updates. Keep the latest snow at the selected coordinates.
      shown.thing = snowSite(t) ? { ...all, ...shown.thing } : all; card(true);
    }
  }
  function followSnow_(t) {
    const now = view.snowOf(t); if (!now) return;
    const next = shown.thing = { ...t, white: now.white, slide: now.slide, snowDelta: now.snowDelta, snowDepth: now.snowDepth, snowRate: now.snowRate,
      meltDepth: now.meltDepth, stream: now.stream, meltIce: now.meltIce, freezing: now.freezing, thawing: now.thawing,
      evapMmh: now.evapMmh, soakMmh: now.soakMmh };
    if (!next.slide) shown.slideFailed = false;
    // Leave the buttons and the live region alone until something visible changes.
    if (t.slide !== next.slide || (!snowSite(next) && (t.white > .5) !== (next.white > .5)) ||
        snowChanged(t) !== snowChanged(next) || meltwater(t) !== meltwater(next) || frozenMelt(t) !== frozenMelt(next) ||
        (frozenMelt(next) && (t.thawing !== next.thawing || metres(t.meltIce) !== metres(next.meltIce))) ||
        (meltwater(next) && (t.freezing !== next.freezing || lossRate(t.evapMmh) !== lossRate(next.evapMmh) ||
          lossRate(t.soakMmh) !== lossRate(next.soakMmh))) ||
        (meltwater(next) && (t.stream !== next.stream || metres(t.meltDepth) !== metres(next.meltDepth))) ||
        (snowChanged(next) && (snowProcess(t) !== snowProcess(next) || Math.sign(t.snowDelta) !== Math.sign(next.snowDelta) ||
          metres(Math.abs(t.snowDelta)) !== metres(Math.abs(next.snowDelta)) || metres(t.snowDepth) !== metres(next.snowDepth)))) card(true);
  }
  /// Who lives there goes on with their day: the card says what they do now, until they are out of sight.
  function follow_() {
    const t = shown.thing;
    // A channel can run dry between pulses. Keep watching until the card closes.
    if (shown.followSnow && view.snowOf) return followSnow_(t);
    if (t.kind !== 'person' || t.gone_ || !view.personOf) return; const now = view.personOf(t.id); if (!now) { t.gone_ = true; return; } const news = ['act', 'aim', 'talks', 'meets', 'load', 'full'].some(k => now[k] !== t[k]); if (!news) return; for (const k of ['act', 'aim', 'talks', 'meets', 'load', 'full']) t[k] = now[k]; card(true);
  }
  let last = 0;
  function close() { asked++; mark(null); if (!shown) return; shown = null; panel.hidden = true; if (!others().length) box.classList.remove('crafts'); }
  panel.onclick = e => {
    const b = e.target.closest('button'); if (!b || !shown) return;
    if (b.dataset.do === 'close') close();
    else if (b.dataset.do === 'avalanche' && canSlide(shown.thing)) {
      if (view.avalanche(shown.thing)) close();
      else { shown.slideFailed = true; card(true); }
    }
  };
  const esc = e => { if (e.key !== 'Escape' || !shown || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return; e.preventDefault(); e.stopImmediatePropagation(); close(); }; addEventListener('keydown', esc, true);
  T.onchange(() => setTimeout(() => { if (shown && !panel.hidden) card(true); }, 0));
  return { open, close, get shown() { return shown; }, tick() { if (held_) ring(); if (shown) { const s = view.state(); if (s.flying || s.body !== shown.body) close(); else if (performance.now() - last > 700) { last = performance.now(); follow_(); } } }, dispose() { close(); removeEventListener('keydown', esc, true); panel.remove(); frame.remove(); } };
};
})();
