// Where in the Universe a system somebody has put together stands: near the Sun, in a cluster of stars, by a nebula, at the centre of the Galaxy, in another galaxy.
//
//   GenesisUniverse.LIST                  the ready places: {key, name, told, ra, dec, pc, look, dense, speed, myr, among}
//   GenesisUniverse.clean(place)          what a file or a link brought: {k: key of the list}, {k: 'sgra', au: from Sagittarius A*, 1000 without it}, {x, y} of the disc of the Galaxy (z over it, if not in it), or null: the usual place
//   GenesisUniverse.of(place)             {ra, dec, pc} of it, how close the stars stand there and what else is known; .crowd and .among go to the scene (view.system of docs/world-viewer.md)
//                                         .hole, near the middle of our Galaxy: {au, shadow, ring}, the way to Sagittarius A* and how wide its shadow and the ring of stars it has moved aside are in the sky, degrees
//   GenesisUniverse.tide(mass, au)        the widest orbit, au, a star of so many Suns can keep so far from Sagittarius A*; away(mass, orbit): how near the star may come to keep that orbit
//   GenesisUniverse.far(place)            light years from the Sun
//   GenesisUniverse.facing(place)         {lat, lon} over the star from where what is worth seeing stands behind it, or null
//   GenesisUniverse.story(place, sys, star)   what follows from the place: {lines: [[text, numbers]], advice, age} for the panel; age: Gyr of the stars around, when the button may offer it
//
// Kiloparsecs of the disc: x to the right of the centre and y up in the picture of galaxy.webp, which looks from the north pole of the Galaxy; the Sun is at (0, -8.15).
// Measured: directions and distances (world/clusters.json, nebulae.json, galaxies.json), ages of the clusters. Estimated: how close the stars stand. What nobody has measured is null, and the panel says so.
(root => {
'use strict';
const O = root.GenesisOrbits || require('./orbits.js');
const R = Math.PI / 180, SUN = 8.15, RIM = 17, LY = 3.261564, NEAR = .1;      // NEAR: stars in a cubic parsec around the Sun, a little over the census of ten parsecs (Reylé et al. 2021, A&A 650, A201)
const unit = (ra, dec) => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const POLE = unit(192.8595 * R, 27.1284 * R), CENTRE = unit(266.405 * R, -28.9362 * R), LEFT = cross(POLE, CENTRE);      // galactic axes, ICRF
const sphere = v => { const d = Math.hypot(...v); return { ra: ((Math.atan2(v[1], v[0]) / R) + 360) % 360, dec: Math.asin(v[2] / d) / R, pc: d }; }, spot = q => unit(q.ra * R, q.dec * R).map(v => v * q.pc);
// Sagittarius A* as the scene has it (world/holes.json). The picture has its middle at 8.15 kpc, the hole is measured 8.28 kpc away: within a kiloparsec or two of the middle places are counted from the hole (Sky.h does the same).
const HOLE = { ra: 266.416837, dec: -29.007811, pc: 8277, mass: 4.297e6 }, GM = HOLE.mass * 9.8706e-9, PC = 206264.8, NEAREST = 30, FARTHEST = 4e4;      // GM/c2 in au; how near and how far from it a system `sgra` stands, au
const plain = (x, y, z) => [0, 1, 2].map(i => 1e3 * (CENTRE[i] * (y + SUN) - LEFT[i] * x + POLE[i] * z)), OFF = (m => spot(HOLE).map((v, i) => v - m[i]))(plain(0, 0, 0)), drawn = (x, y, z) => Math.exp(-(x * x + y * y + z * z));
const disc = (x, y, z = 0) => { const k = drawn(x, y, z); return sphere(plain(x, y, z).map((v, i) => v + OFF[i] * k)); };
const flat = q => { const s = spot(q); let o; for (let i = 0, k = 0; i < 8; i++) { const v = s.map((c, j) => c - OFF[j] * k); o = { x: -dot(v, LEFT) / 1e3, y: dot(v, CENTRE) / 1e3 - SUN, z: dot(v, POLE) / 1e3 }; k = drawn(o.x, o.y, o.z); } return o; };
/// A star that goes round the hole keeps what a planet keeps of its moons: .49 of its radius of Hill (Domingos et al. 2006), orbits.js.
const tide = (mass, au) => .4895 * au * Math.cbrt(mass / (3 * HOLE.mass)), away = (mass, orbit) => orbit / tide(mass, 1);
/// How wide they are in the sky, degrees: the shadow is 3 sqrt 3 GM/c2 in radius, a star straight behind the hole would be a ring of sqrt(4 GM/c2 / au), and none is seen inside it but for faint second images.
const seen = au => ({ au, shadow: 2 * Math.asin(Math.min(1, 3 * Math.sqrt(3) * GM / au)) / R, ring: 2 * Math.sqrt(4 * GM / au) / R });
/// Stars in a cubic parsec so near the hole: 2.6e7 Suns at .01 pc, falling as the power 1.13 (Schödel et al. 2018, A&A 609, A27), half a Sun each. Nearer than that it is carried on, not measured.
const cusp = au => 5.2e7 * (.01 * PC / au) ** 1.13;
/// Stars in a cubic parsec of our Galaxy: a thin and a thick disc (Jurić et al. 2008, ApJ 673, 864) and, within two or three kiloparsecs of the centre, the bulge, a rough estimate.
const density = ({ x, y, z }) => { const r = Math.hypot(x, y), h = Math.abs(z), at = (l, t) => Math.exp((SUN - r) / l - h / t); return NEAR * (at(2.6, .3) + .12 * at(3.6, .9)) / 1.12 + 10 * Math.exp(-Math.hypot(r, z) / .7); };

// look: what the camera turns to, as a place; dense: stars in a cubic parsec; speed: km/s, how fast they pass one another; myr: age of the stars around; among: a cluster, its own layer of the scene draws the neighbours.
const LIST = [
  { key: 'pleiades', name: 'Плеяды', told: 'Молодое скопление: тысяча звёзд родилась вместе и всё ещё летит рядом', ra: 56.6, dec: 24.11, pc: 132.6, look: { ra: 56.75, dec: 24.12, pc: 136 }, dense: 3, speed: .8, myr: 120, among: true },
  { key: 'orion', name: 'Туманность Ориона', told: 'Облако газа, в котором звёзды рождаются прямо сейчас', ra: 83.8, dec: -5.4, pc: 383, look: { ra: 83.766, dec: -5.4215, pc: 390 }, dense: null, speed: 3, myr: 1 },
  { key: 'omega', name: 'Омега Центавра', told: 'Самое большое шаровое скопление Галактики: миллионы старых звёзд', ra: 201.697, dec: -47.4795, pc: 5423, look: { ra: 201.697, dec: -47.4795, pc: 5430 }, dense: 500, speed: 18, myr: 12000, among: true },
  { key: 'carina', name: 'Туманность Киля', told: 'Огромное облако газа с самыми тяжёлыми звёздами Галактики', ra: 161.0, dec: -59.6, pc: 2318, look: { ra: 161.293, dec: -59.7263, pc: 2350 }, dense: null, crowd: 2, speed: 5, myr: 3 },
  { key: 'centre', name: 'Центр Галактики', told: 'Триста световых лет до чёрной дыры в четыре миллиона Солнц', ...disc(.05, -.08, .02), look: disc(0, 0), dense: 150, speed: 150, myr: null },
  { key: 'sgra', name: 'У чёрной дыры', told: 'Рядом с самим Стрельцом A*: чем теснее ваша система, тем он ближе и крупнее в небе', ...HOLE, look: HOLE, speed: null, myr: null, crowd: 3000 },
  { key: 'bh1', name: 'Gaia BH1', told: 'Ближайшая известная чёрная дыра: в девять раз тяжелее Солнца, рядом с ней ходит звезда', off: 2000, look: { ra: 262.171236, dec: -.580978, pc: 478 }, speed: 40, myr: null },
  { key: 'edge', name: 'Край Галактики', told: 'Дальше почти нет звёзд, за спиной вся Галактика', ...disc(9, -12.5, .1), look: disc(0, 0), speed: 40, myr: null },
  { key: 'above', name: 'Над диском Галактики', told: 'Одинокая звезда, которую выбросило из диска: вся Галактика видна целиком', ...disc(6, -13, 15), look: disc(0, 0), speed: 200, myr: null },
  { key: 'lmc', name: 'Большое Магелланово Облако', told: 'Маленькая галактика рядом с нашей, а в ней туманность Тарантул', ra: 84.4, dec: -69.35, pc: 49250, look: { ra: 84.6286, dec: -69.0733, pc: 49590 }, dense: null, crowd: 1, speed: 30, myr: null },
  { key: 'andromeda', name: 'Туманность Андромеды', told: 'Соседняя большая галактика, шире нашей', gal: [10.684583, 41.269167, 765000, .25, 35, 22], rise: [1, .8], dense: null, crowd: .03, speed: 60, myr: null },
  { key: 'whirlpool', name: 'Водоворот', told: 'Спиральная галактика М51: 27 млн световых лет от нас', gal: [202.4696, 47.1952, 8.4e6, .85, 170, 16], rise: [1, 1.2], dense: null, crowd: .03, speed: 60, myr: null },
  { key: 'void', name: 'Между галактиками', told: 'Полпути до Андромеды: ни одной соседней звезды, вместо них далёкие галактики', ra: 10.684583, dec: 41.269167, pc: 382000, look: { ra: 10.684583, dec: 41.269167, pc: 765000 }, dense: 0, speed: 0, myr: null },
];
// A place in another galaxy, `rise` of its radii from the middle along the longer axis and over the disc; its plane lies as Galaxies.h draws it. gal: ra, dec, pc, ratio of the axes seen, turn, radius in kpc.
for (const q of LIST) if (q.gal) {
  const [ra, dec, pc, ratio, turn, kpc] = q.gal, d = unit(ra * R, dec * R), east = norm([-d[1], d[0], 0]), north = cross(d, east), a = turn * R, one = north.map((v, i) => v * Math.cos(a) + east[i] * Math.sin(a)), two = east.map((v, i) => v * Math.cos(a) - north[i] * Math.sin(a));
  const c = Math.sqrt(Math.max(0, (ratio * ratio - .0169) / (1 - .0169))), s = Math.sqrt(1 - c * c), axis = cross(one, two.map((v, i) => v * c + d[i] * s)), side = dot(axis, d) > 0 ? -1 : 1; Object.assign(q, sphere(d.map((v, i) => v * pc + (one[i] * q.rise[0] + axis[i] * side * q.rise[1]) * kpc * 1e3)), { look: { ra, dec, pc } });
}
// Beside a hole, `off` au from it towards the north pole of the Galaxy, where a star with its planets can stay (voyage.js). The holes: world/holes.json.
for (const q of LIST) if (q.off) { const h = spot(q.look).map((v, i) => v + POLE[i] * q.off / 206264.8); Object.assign(q, sphere(h)); }
const KEYS = new Map(LIST.map(q => [q.key, q])), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, HOME = { ra: 285, dec: 40, pc: 120, dense: NEAR, speed: 40, myr: null, crowd: 0 };
function clean(p) {
  if (!p || typeof p !== 'object') return null; if (p.k === 'sgra') return { k: 'sgra', au: +Math.max(NEAREST, Math.min(FARTHEST, p.au > 0 ? +p.au : 1000)).toPrecision(4) }; if (KEYS.has(p.k)) return { k: p.k }; let { x, y, z } = p; if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const r = Math.hypot(x, y); if (r > RIM) { x *= RIM / r; y *= RIM / r; } return { x: +x.toFixed(2), y: +y.toFixed(2), ...(Number.isFinite(z) && Math.abs(z) > .03 && { z: +Math.max(-20, Math.min(20, z)).toFixed(2) }) };
}
function of(p) {
  p = clean(p); if (!p) return HOME; const q = p.k ? { ...KEYS.get(p.k) } : { ...disc(p.x, p.y, p.z ?? .02), look: HOLE, speed: Math.hypot(p.x, p.y) < 2 ? 110 : 40, myr: null }; if (q.dense === undefined) q.dense = density(flat(q));
  if (p.k === 'sgra') {      // the way from the hole to it: in the plane of the Galaxy and a little over it, on the side of the Sun
    const to = norm(CENTRE.map((c, i) => .35 * POLE[i] - .8 * c + .5 * LEFT[i])); Object.assign(q, sphere(spot(HOLE).map((v, i) => v + to[i] * p.au / PC)), { hole: seen(p.au), dense: cusp(p.au), speed: Math.sqrt(HOLE.mass / p.au) * 29.78 });
  } else { const h = spot(HOLE), d = Math.hypot(...spot(q).map((v, i) => v - h[i])); if (d < 1500) q.hole = seen(d * PC); }
  if (q.crowd === undefined) q.crowd = q.among ? 0 : q.dense / NEAR * smooth(300, 900, q.pc); return q;      // nearer to the Sun the catalogue of the sky has the neighbours themselves
}
const far = p => of(p).pc * LY, map = p => flat(of(p));
/// The pole of the star is the way north at its place in the sky (`turn: .25` of view.system), its axes are those of Space::still() of the scene.
function facing(p) {
  const q = of(p); if (!q.look) return null; const a = q.ra * R, d = q.dec * R, up = [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)], w = sphere(up), x = [-Math.sin(w.ra * R), Math.cos(w.ra * R), 0], z = cross(up, x).map(v => -v), from = spot(q), to = q.key === 'sgra' ? spot(HOLE) : spot(q.look), e = norm(from.map((v, i) => v - to[i]));
  const lat = Math.asin(Math.max(-1, Math.min(1, dot(e, up)))) / R, beside = Math.abs(q.look.pc - HOLE.pc) < 1e-3 ? 8 : 0, high = lat + beside;      // the hole not behind the star but over it and to its left
  return { lat: Math.sign(high || 1) * Math.max(12, Math.min(70, Math.abs(high))), lon: -Math.atan2(dot(e, z), dot(e, x)) / R - beside };      // never along the plane of the orbits nor straight over them
}
/// Myr between two stars that pass within three orbits of the farthest planet: a pass so close pulls it off its way. With the bending of the way by the pull of the system.
function passes(q, orbitAU, mass) { if (!(q.dense > 0) || !(orbitAU > 0)) return Infinity; const v = q.speed * Math.SQRT2, b = 3 * orbitAU, area = Math.PI * (b / 206265) ** 2 * (1 + 2 * 887 * (mass + .5) / (b * v * v)); return 1 / (q.dense * area * v * 1.0227); }
function story(p, sys) {
  const q = of(p), s = O.star(sys.star), age = Math.min(sys.star.age || 4.57, s.lives), lines = [], out = { lines, advice: null, age: null };
  if (q.key === 'sgra') {
    const { au, shadow, ring } = q.hole; lines.push(['Тень дыры в небе ×{x} от поперечника Луны. Её тяжесть раздвигает звёзды за ней в круге ×{y}', { x: shadow / .518, y: ring / .518 }], ['Звезда несётся вокруг дыры со скоростью {x} км/с', { x: q.speed }], ['Дальше {x} а. е. от звезды дыра отрывает планеты', { x: tide(s.mass, au) }]);
    if (shadow < .1) { lines.push(['Отсюда дыра видна только точкой. Ближе к ней уцелеют лишь тесные системы маленьких звёзд']); out.closer = true; }      // the eye tells .017 degrees apart, a screen about .04
  } else if (q.hole) { lines.push(['До чёрной дыры {ly}. Она там, где звёзды гуще всего, но отсюда намного меньше точки', { ly: q.hole.au / PC * LY }]); out.approach = true; }
  if (q.dense === null) lines.push(['Сколько звёзд вокруг, здесь не измерено']); else if (q.dense < 1e-4) lines.push(['Соседних звёзд нет: до ближайшей сотни и тысячи световых лет']); else lines.push(['До соседней звезды около {ly}, у Солнца 4,2 св. года', { ly: .554 / Math.cbrt(q.dense) * LY }]);
  if (sys.planets.length) { const wide = Math.max(...sys.planets.map(p => p.a * (1 + p.e))), t = passes(q, wide, s.mass) / 1e3; if (t < age * 3) lines.push(['Чужая звезда проходит рядом с дальней планетой примерно раз в {t}: со временем такие встречи собьют её с орбиты', { t }]); else if (t < Infinity) lines.push(['Чужие звёзды проходят слишком далеко, чтобы сбить планеты с орбит']); }
  if (q.myr) {
    const near = q.myr / 1e3; if (near > s.lives) lines.push(['Звёздам вокруг больше {t}. Такая тяжёлая, как ваша, здесь давно бы погасла', { t: 10 }]);
    else if (Math.abs(Math.log(age / near)) < .35) lines.push(['Ваша звезда ровесница соседям']); else { lines.push([age > near ? 'Звёздам вокруг около {t}, а вашей {u}: она здесь гостья' : 'Звёздам вокруг около {t}, а вашей только {u}: она здесь гостья', { t: near, u: age }]); out.age = Math.max(.003, near); }
  }
  return out;
}
const out = { LIST, NEAR, NEAREST, FARTHEST, tide, away, SUN, HALF: 18, RIM, clean, of, far, map, facing, passes, story, density };
root.GenesisUniverse = out; if (typeof module !== 'undefined') module.exports = out;
})(typeof self !== 'undefined' ? self : globalThis);
