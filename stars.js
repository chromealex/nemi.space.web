// «Другие звёзды»: every known planet of the archive (catalog/planets.json) on the wheel of the main screen, with a search and a few filters.
//   moons: {planet of the atlas: its invented moons}, those of hypothetical planets (world/systems.json, invented.js)
//   dead: {stars: [...], dress, words} of neutrons.js: neutron stars, those without planets too
//   odd: {stars: [...], words, first?: {id, ready}} of suns.js: a complete system can open before search is ready
//   deep: [{key, chip, stars, words, cells, more}, ...] of clusters.js and others: things that are neither stars nor planets, each with a chip of its own;
//     more(text, only) => a promise of worlds that are not in `stars`: what the search finds in a catalogue too long to be read whole, '' and only: its best known
//   alive: () => a promise of worlds of other tabs for «Обитаемые»: the Earth, and those of «Неземная жизнь» that stand on a real planet. With them go the planets of the archive
//     where life could be and plants stand on a tenth of the land at least (`peopled`, catalog/greenery.csv): on a planet under snow or all sea nobody would see them. Life was found on none, and their line says it is modelled. That filter goes alone. Where microbes
//     are the most there could be, nothing is drawn: such planets are in «Возможна жизнь» only. Invented planets are in no list here (docs/catalog.md).
//   const stars=await GenesisStars({sky,anchor,onFrame,atlas,open});   atlas: worlds of the atlas at other stars, they stand first
//   stars.list                 worlds that pass the filters now: stars, or the planets themselves where a filter asks for a planet;  stars.find(id) one by its address, whatever the filters
//   stars.seek(form,changed)   draws the search and the filters, calls changed(list,typing)
//   stars.view                 the picture of a planet without a ground of its own: the same calls as the other viewers
//   stars.paper(el,w)          its page for the «Атлас» tab: what is measured and what is not, its family, links
//   stars.speak()              the same in another language
// Nobody has seen these planets: catalog/view.js draws them from their numbers, and the page says so.
// With `nested` the wheel holds the stars themselves, drawn by star.js from their temperature and radius; w.kids are the planets of a star, w.parent of a
// planet is its star, w.system() says the same to the scene in the words of world/systems.json. What nobody has measured is estimated, and w.notes say so.
window.GenesisStars=async function({sky,anchor,onFrame,atlas,open,nested,dead,odd,deep=[],alive,moons={}}){
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,LY=3.26156,AU=149597870.7;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),two=x=>T.num(x,Math.max(0,2-Math.floor(Math.log10(Math.abs(x)||1))-1));
const slug=n=>n.toLowerCase().replace(/'/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// catalog/measured.json: what was seen of some planets and the archive's table has no column for, and the second suns of planets that go round two.
// catalog/best.json: the air we assume on the planets where life is possible, so that animals can live there, and what comes of it (tools/world/best.py).
const [r,seen,best]=await Promise.all([fetch('catalog/planets.json'+(window.GENESIS_V||'')),fetch('catalog/measured.json'+(window.GENESIS_V||'')).then(r=>r.ok?r.json():null).catch(()=>null).then(q=>q||{planets:{},suns:{}}),fetch('catalog/best.json'+(window.GENESIS_V||'')).then(r=>r.ok?r.json():null).catch(()=>null).then(q=>q||{})]);if(!r.ok)throw new Error('catalog: '+r.status);
// Keep each slice short even when a busy browser ran the previous continuation late.
// A scheduler task lets input and painting run without the delay of nested timers.
const nextTurn=()=>window.scheduler?.yield?window.scheduler.yield():new Promise(ok=>setTimeout(ok));
let began=performance.now(),wait;
const rest=()=>performance.now()-began<8?null:nextTurn().then(()=>{began=performance.now();});
const doc=await r.json(),C=doc.columns,keys=Object.keys(C),ENUM=['surface','climate','stage','zone'],all=[];
// A complete system from suns.json can fly as soon as the archive is readable.
// A host with guests still needs its planets from the archive. Keep the very same
// objects when installing the full list, including any selection made in flight.
function portraits(s){
  for(const w of s.all)if(w.kind==='star'){
    let small='',of='';
    Object.defineProperty(w,'thumb',{enumerable:true,get:()=>{
      const f=w.fate,k=f?/hole|gone/.test(f.kind)?f.kind:String(+w.starK.toPrecision(2)):'';
      if(!small||k!==of){of=k;small=k==='gone'?window.GenesisStarLives.GONE:k==='hole'?window.GenesisStarLives.DARK:portrait(w);}
      return small;
    }});
  }
}
const spanOf=w=>Math.max(0,...w.kids.map(k=>(k.au||0)*(1+(k.ecc||0))));
const first=nested&&odd?.first&&odd.stars.find(s=>s.id===odd.first.id&&!s.guests?.length);
if(first){
  portraits(first);first.span=spanOf(first);odd.first.ready(first);
  await nextTurn();began=performance.now();
}
for(let i=0;i<doc.count;i++){if(wait=rest())await wait;const p={};for(const k of keys)p[k]=C[k][i];p.id=slug(p.name);p.stageNo=C.zone[i]||p.stage<2?Math.max(0,p.stage):0;p.seen=seen.planets[p.id];const b=seen.suns[p.host];if(b){p.sun2=b;const k=1+b.radiusSun**2*(b.kelvin/5772)**4/(p.lum||p.rstar**2*(p.teff/5772)**4);if(p.flux)p.flux=+(p.flux*k).toPrecision(3);if(p.model)p.model=Math.round(p.model*k**.25);}
  for(const k of ENUM)p[k]=p[k]<0?null:doc.lists[k][p[k]];const q=best[p.id];if(q)Object.assign(p,{best:q.how,stageNo:4,stage:'animals',climate:'temperate',ground:q.ground,warm:q.warm,night:q.night,pa:q.pa,ocean:q.ocean});all.push(p);}
const KIND={giant:'Газовый гигант',neptune:'Планета типа Нептуна',mini:'Мини-нептун',ocean:'Планета-океан',rock:'Каменная планета',none:'Размер неизвестен'};
// The archive writes "bet Pic" and "KOI-351"; people look for "beta Pic" and "Kepler-90".
const GREEK={alf:'alpha',bet:'beta',gam:'gamma',gam1:'gamma',del:'delta',eps:'epsilon',zet:'zeta',tet:'theta',iot:'iota',kap:'kappa',lam:'lambda',ksi:'xi',omi:'omicron',sig:'sigma',ups:'upsilon',ome:'omega'};
const ALSO={'KOI-351':'Kepler-90','Proxima Cen':'Proxima Centauri','HD 160691':'mu Arae','51 Peg':'51 Pegasi','55 Cnc':'55 Cancri','55 Cnc B':'55 Cancri B','HD 39091':'pi Mensae','bet Pic':'beta Pictoris','eps Eri':'epsilon Eridani','tau Cet':'tau Ceti','GJ 273':"Luyten's Star",'GJ 887':'Lacaille 9352'};
// What people call a planet, for the search alone; what is told of it in the list in place of the common line; where its story (stories/<language>.json) comes from.
const NICK={'55-cnc-e':'Янссен, алмазная планета','toi-1452-b':'Планета-океан','hd-189733-b':'синяя планета, стеклянный дождь','wasp-121-b':'Тилос, планета-мяч, железные облака','hd-80606-b':'планета-комета, вспышка жара','kepler-16-b':'Татуин, два солнца','k2-18-b':'мир океана, гицеан','kelt-9-b':'самая горячая планета','tres-2-b':'самая тёмная планета, чёрная как уголь','kepler-51-b':'сахарная вата, пушистая планета','ltt-9779-b':'планета-зеркало'},TOLD={
  'hd-189733-b':'Она и правда синяя: цвет измерил телескоп «Хаббл». Это не океан, а горячий газ с кварцевой пылью, которую несёт ураган.',
  'wasp-121-b':'Звезда вытянула её, как мяч для регби. Днём здесь испаряется железо, ночью оно сгущается в облака.',
  'hd-80606-b':'Летит почти как комета. У самой звезды воздух за считаные часы раскаляется с 230 до 1130 °C, потом остывает.',
  'kepler-16-b':'У неё два солнца, оранжевое и красное, как на Татуине. Стоять там не на чем: это газовый гигант.',
  'k2-18-b':'В воздухе нашли метан и углекислый газ. Есть ли под ним океан, спорят, а признаки жизни не подтвердились.',
  'kelt-9-b':'Самая горячая из известных планет-гигантов: днём 4300 °C, жарче многих звёзд. Железо там стало паром.',
  'tres-2-b':'Самая тёмная из известных планет: возвращает около 1 % света, меньше угля. Сама чуть светится тёмно-красным.',
  'kepler-51-b':'Одна из самых рыхлых планет: шириной почти с Сатурн, а весит всего как несколько Земель. Её сравнивают с сахарной ватой.',
  'ltt-9779-b':'Планета-зеркало: отражает около трёх четвертей света. Наверное, это облака из каменной и металлической пыли.',
  'trappist-1-b':'Скорее всего, голый камень: телескоп «Джеймс Уэбб» не нашёл здесь плотной атмосферы.','trappist-1-c':'Плотной атмосферы, как на Венере, здесь нет: это проверил телескоп «Джеймс Уэбб».',
  'trappist-1-d':'Атмосферы, как у Земли, здесь не нашли. Она может быть очень тонкой, скрытой облаками, или её нет совсем.','toi-1452-b':'Измерены размер и масса, а сама вода пока гипотеза. Планета горячее зоны обитаемости, и показан редкий случай, в котором океан остаётся жидким: по расчёту до льда на его дне около 120 км.','55-cnc-e':'На дневной стороне море лавы. Говорят, что планета из алмаза, но это расчёт 2012 года, и новые замеры его не поддержали.'};
const READ={...Object.fromEntries(Object.entries(seen.planets).map(([k,v])=>[k,v.sources])),'toi-1452-b':[['Cadieux et al. 2022, arXiv','https://arxiv.org/abs/2208.06333'],['Léger et al. 2004','https://arxiv.org/abs/astro-ph/0308324']],'55-cnc-e':[['Yale, 2012','https://news.yale.edu/2012/10/11/nearby-super-earth-likely-diamond-planet'],['Teske et al. 2013','https://arxiv.org/abs/1309.6032'],['Hu et al. 2024','https://arxiv.org/abs/2405.04744']]};
for(const p of all){
  if(wait=rest())await wait;
  p.told=TOLD[p.id];p.type=!p.radius?'none':p.surface==='rocky'?'rock':p.surface==='water-world'?'ocean':p.surface==null&&p.radius<1.64?'rock':p.radius>=8?'giant':p.radius>=4?'neptune':'mini';
  p.solid=p.type==='rock'||p.type==='ocean';p.t=p.solid?p.ground||p.teq||p.model:p.teq||p.model;
  const g=GREEK[p.host.split(' ')[0]],more=ALSO[p.host];p.ly=p.pc?p.pc*LY:null;
  p.find=[p.name,p.host,g&&p.name.replace(/^\S+/,g),more&&p.name.replace(p.host,more),NICK[p.id],NICK[p.id]&&T(NICK[p.id])].filter(Boolean).join(' ').toLowerCase();
}
const METHOD={'Transit':'Транзит','Radial Velocity':'Качание звезды','Microlensing':'Микролинзирование','Imaging':'Прямой снимок','Astrometry':'Астрометрия','Transit Timing Variations':'Сбои транзитов','Eclipse Timing Variations':'Сбои затмений',
  'Orbital Brightness Modulation':'Яркость по орбите','Pulsar Timing':'Сигналы пульсара','Pulsation Timing Variations':'Пульсации звезды','Disk Kinematics':'Движение диска'};
const method=p=>p.method<0?'':T(METHOD[doc.lists.method[p.method]]||doc.lists.method[p.method]);
const deg=k=>T.num(Math.round((k-273.15)/(Math.abs(k-273.15)>200?10:1))*(Math.abs(k-273.15)>200?10:1))+' °C';
const ground=k=>(k>2490?'> ':'')+deg(k);                 // the model's climate ends at 2500 K
const light=y=>T('{n} св. лет',{n:y<100?T.num(y,1):T.num(+y.toPrecision(3))});
const limit=(p,m)=>p.lim.includes(m+'<')?'< ':p.lim.includes(m+'>')?'> ':'',how=(p,m)=>p.lim.includes(m)?'измерен только предел':p.est.includes(m)?'оценка':'измерено';
const looks=new Map(),look=p=>{let l=looks.get(p);if(!l)looks.set(p,l=GenesisView.look(p));return l;};
const paint=(p,size,fill,opt)=>{const c=document.createElement('canvas');c.width=c.height=size;GenesisView.paint(c,look(p),{fill,...opt});return c;};
function say(p){
  if(p.told)return T(p.told);
  if(p.type==='none')return T('Ни размер, ни масса этой планеты ещё не измерены, поэтому её вид неизвестен.');
  if(!p.solid)return T(!p.t?'Твёрдой поверхности, скорее всего, нет. Температура неизвестна, поэтому цвет условный.':p.t>1400?'Твёрдой поверхности нет. Так горячо, что облака состоят из каменной пыли, а сама планета светится.':p.radius<5&&p.t>220&&p.t<1100?'Твёрдой поверхности нет. Высокая дымка прячет облака и делает цвет бледным.':p.t>800?'Твёрдой поверхности нет. Горячий тёмный газ почти не отражает свет.':p.t>300?'Твёрдой поверхности нет. Для водяных облаков здесь слишком тепло, и чистый газ выглядит синим.':p.t>150?'Твёрдой поверхности нет. Небо закрывают белые облака из воды.':'Твёрдой поверхности нет. Холодный мир под облаками из аммиака и метана.');
  if(p.melt||p.ground>1350)return T('Так жарко, что камень на поверхности плавится.');
  return T({temperate:'По расчёту на поверхности может быть жидкая вода.',frozen:'По расчёту вода здесь замёрзла.',dry:'По расчёту это сухой мир: воды почти не осталось.',airless:'По расчёту звезда сдула с планеты атмосферу, остался голый камень.',runaway:'По расчёту океаны выкипели, а плотная атмосфера держит жар, как на Венере.'}[p.climate]||'Данных мало, чтобы рассчитать климат.');
}

// Planets of pulsars: the archive knows no light of their stars, so a heat counted from it means nothing; size and kind are those of the scene.
for(const s of dead?dead.stars:[])for(const q of s.neutron.planets||[]){const p=all.find(p=>p.id===q.id);if(!p||p.mass<50)continue;
  Object.assign(p,{radius:q.radiusEarth,t:q.glow?q.gas.teqK:null,teq:q.glow?q.gas.teqK:null,ground:null,model:null,lum:null,rstar:s.neutron.radiusKm/695700,locked:q.days<5});p.est=p.est.replace?p.est.replace('t',''):p.est.filter(k=>k!=='t');
  if(q.glow)p.told='Твёрдой поверхности нет. Планету раскаляют гамма-лучи пульсара, поэтому она светится сама.';
  else if(!q.gas)Object.assign(p,{solid:true,type:'rock',surface:'rock',climate:null,told:'Твёрдое тело во много раз тяжелее Земли. Его температура неизвестна, поэтому вид нарисован.'});}

// ---- worlds for the wheel and the instruments: numbers nobody knows stay empty --------------------
const C0=273.15,worlds=[],byId=new Map(),own=new Map();       // own: a planet of the atlas and its line in the archive
for(const [id,link] of Object.entries(doc.atlas)){const w=atlas.find(w=>link==='atlas/#'+w.id||slug(w.id)===slug(link.replace('/','')));if(w)own.set(id,w);}
const linesOf=new Map([...own].map(([id,w])=>[w,all.find(p=>p.id===id)]));
// Why life could be there, for the line under the name: nobody found any, and what is seen is a model.
// Between the careful edge of the habitable zone and the wide one (Kopparapu et al. 2014) water stays only under a certain air: the line says which one the model has there.
const edge=p=>p.zone==='optimistic'&&p.flux>.8&&p.pa;
const why=p=>p.stageNo<2?'':p.best?T('С воздухом, который мы предположили, здесь есть жидкая вода и могли бы жить животные. Жизнь здесь не нашли, показана наша модель.'):edge(p)?T('Горячий край зоны обитаемости: вода удержится при давлении воздуха ×{n} земного и густых облаках на дневной стороне.',{n:T.num(p.pa/101325,1)})+' '+T(byId.get(p.id).peopled?'Жизнь возможна, но не найдена, это модель.':'Жизнь возможна, но её не нашли.'):T(p.stageNo<3?'По расчёту здесь может быть жидкая вода, поэтому возможны микробы, но их не нашли.':byId.get(p.id).peopled?'По расчёту здесь есть жидкая вода и свет для растений, поэтому жизнь возможна. Её не нашли, показана наша модель.':'По расчёту здесь есть жидкая вода и свет для растений, поэтому жизнь возможна, но её не нашли.');
function mark(){
  for(const p of all)if(p.stageNo>1){
    const w=byId.get(p.id);
    if(w.cat)w.line=(p.told?T(p.told)+' ':'')+why(p);
    else {
      w.why=why(p);
      if(p.best)w.line=w.why;  // the atlas article opens with line, the scene with why
    }
    if(w.peopled)w.sub=T('Жизнь смоделирована');
  }
}
function words(w){const p=w.cat;w.title=p.name;w.sub=T(KIND[p.type]);w.line=say(p);w.caption=p.type==='none'?T('Вид неизвестен'):T('Вид рассчитан, снимков планеты нет');
  w.notes={heat:p.solid&&p.ground?T('расчёт GENESIS'):p.teq&&!p.est.includes('t')?T('по публикации'):T('оценка'),size:T(how(p,'r')),mass:T(how(p,'m'))};
  w.massText=p.mass&&limit(p,'m')+T('×{x} Земли',{x:two(p.mass)});w.massName=T(p.kind==='msini'?'Масса, не меньше':'Масса');w.found=method(p);}
for(const p of all){
  if(wait=rest())await wait;
  if(own.has(p.id)){byId.set(p.id,own.get(p.id));continue;}
  const w={id:p.id,cat:p,set:'far',kind:'planet',parent:null,order:99,gassy:!p.solid,gravity:p.solid&&p.g||undefined,radiusKm:p.radius?p.radius*6371:undefined,meanC:p.t?p.t-C0:undefined,
    minC:p.solid&&p.ground&&p.night?p.night-C0:undefined,maxC:p.solid&&p.ground&&p.warm?p.warm-C0:undefined,au:p.au||undefined,periodDays:p.period||undefined,ecc:p.ecc??undefined,guess:p.ecc==null,locked:!!p.locked,
    starK:p.teff||5772,starL:p.teff&&p.lum||null,starM:p.mstar||undefined,ly:p.ly||undefined,star:p.ly?[p.ra,p.dec,p.ly]:null,year:p.year,by:doc.lists.facility[p.facility]};
  let small='';Object.defineProperty(w,'thumb',{enumerable:true,get:()=>small||(small=(cloudy(w)||paint(p,176,.92)).toDataURL('image/png'))});
  words(w);worlds.push(w);byId.set(w.id,w);
}

const skies=window.GenesisSkies&&window.GenesisSkies({T});       // skies.js
// ---- the stars: one for each host, with its planets inside --------------------------------------------
const FIRST=['alpha-centauri-a','trappist-1','55-cnc','toi-1452','koi-351','toi-700','51-peg','crab','betelgeuse','sirius','pleiades','omega-centauri'],suns=[],lunar=[],hosts=new Map(),hostOf=new Map(),SUN=695700,DEAD=/^(PSR|MXB|M62H)/;
const NAMES={'Proxima Cen':'Проксима Центавра','51 Peg':'51 Пегаса','55 Cnc':'55 Рака','55 Cnc B':'55 Рака B'},titleOf=h=>whole_(NAMES[h]?T(NAMES[h]):ALSO[h]||h.replace(/^\S+(?= )/,g=>GREEK[g]?GREEK[g][0].toUpperCase()+GREEK[g].slice(1):g)),whole_=s=>s.replace(/-(?=\w)/g,'-\u2060');      // a name never breaks after its hyphen
function told(w){if(w.deep){w.deep.words(w);return;}if(w.sun){odd.words(w);(function walk(p){for(const k of p.kids||[])if(k.sun){odd.words(k);walk(k);}})(w);return;}if(w.neutron||w.beside){dead.words(w);if(!w.cats)return;for(const p of w.cats)byId.get(p.id).title=p.name.replace(/ (?=\S+$)/,'\u00a0');return;}const c=w.cls=GenesisStar.klass(w.starK,w.starR,w.spectrum,w.dead),n=w.kids.filter(k=>!k.moonlet&&!k.mate).length;w.type=T(c.name);w.badge=c.letter;w.title=w.host?titleOf(w.host):T('Звезда класса {k}',{k:c.letter});w.sub=w.host?T.n(n,'планета'):T('гипотетическая');w.line=(w.dead?'':T('Класс {k}, {name}.',{k:c.text,name:w.type})+' ')+T(c.line)+(w.cats&&w.cats[0]&&skies?skies.line(w.cats[0].ra,w.cats[0].dec):'');
  for(const p of w.cats||[]){const k=byId.get(p.id);k.title=p.name.startsWith(w.host)?w.title+p.name.slice(w.host.length).replace(/^ /,'\u00a0'):whole_(p.name).replace(/ (?=\S+$)/,'\u00a0');}
  w.caption=w.host?w.ly?T('Звезда и расстояния измерены, поворот орбит условный'):T('Расстояние до звезды не измерено, её место условное'):T('Звезда смоделирована');
  if(w.inside){w.short=w.host==='Proxima Cen'?T('Проксима'):'';w.line+=' '+T('Вместе со своими планетами она обходит систему {a} за {t}.',{a:w.inside.whole||w.inside.title,t:T.n(+(w.periodDays/365.25).toPrecision(2),'год')});}
  for(const k of w.kids)if(k.mate){k.cls=GenesisStar.klass(k.starK,k.starR);k.badge=k.cls.letter;k.title=w.title+' B';k.type=T(k.cls.name);k.sub=T('Второе солнце');k.line=T('Обходит первую звезду за {t}. Их планеты кружат сразу вокруг обеих.',{t:T.n(+k.periodDays.toPrecision(3),'день',2)});k.caption=T('Звезда и расстояния измерены, поворот орбит условный');const g=x=>T((k.second.est||'').includes(x)?'оценка':'измерено');k.notes={heat:g('t'),size:g('r'),mass:g('m'),light:g('t')};}
  const tag=k=>w.host?w.guessed.includes(k)?T('оценка'):T('измерено'):'';w.notes={heat:tag('t'),size:tag('r'),mass:tag('m'),light:tag('l')};}
if(nested){
  const by=new Map(),planets=new Set(),ties=[];      // ties: worlds of the page under their stars, told to the page when all stars are here
  for(const p of all){
    if(wait=rest())await wait;
    if(!by.has(p.host))by.set(p.host,[]);
    by.get(p.host).push(p);planets.add(p.id);
  }
  const add=w=>{w.kids.sort((a,b)=>(a.au||1e9)-(b.au||1e9));for(const k of w.kids)if(!k.moonlet){if(k.cat)k.parent=w.id;else if(!k.mate)ties.push([k,w.id]);}w.radiusKm=w.starR*SUN;w.meanC=w.starK-C0;w.moons=w.kids.filter(k=>!k.moonlet&&!k.mate).length;
    let small='';Object.defineProperty(w,'thumb',{enumerable:true,get:()=>small||(small=portrait(w))});told(w);suns.push(w);hosts.set(w.id,w);return w;};
  for(const [host,ps] of by){
    if(wait=rest())await wait;
    const get=k=>{const p=ps.find(p=>p[k]!=null);return p?p[k]:null;},dead=DEAD.test(host),m=get('mstar'),guessed=[];let k=get('teff'),r=get('rstar'),l=get('lum');
    if(!r){guessed.push('r');r=dead?1.7e-5:m?m<1?m**.8:m**.57:k?(k/5772)**1.6:1;}if(!k){guessed.push('t');k=dead?3e4:m?clamp(5772*m**.55,2e3,2e4):3e3;}if(!l){guessed.push('l');l=r*r*(k/5772)**4;}
    const id=slug(host),b=ps[0].sun2,kl=b&&b.radiusSun**2*(b.kelvin/5772)**4,mate=b&&{id:(planets.has(id)?id+'-star':id)+'-second',mate:true,second:b,star:ps[0].ly?[ps[0].ra,ps[0].dec,ps[0].ly]:null,set:'far',kind:'star',kids:[],starK:b.kelvin,starR:b.radiusSun,starL:kl,starM:b.massSun,massSun:b.massSun,radiusKm:b.radiusSun*SUN,meanC:b.kelvin-C0,moons:0,au:b.au,ecc:b.e,periodDays:365.25*Math.sqrt(b.au**3/((m||1)+b.massSun)),phase0:0,span:b.au,guessed:[],ly:ps[0].ly||undefined},w=add({id:planets.has(id)?id+'-star':id,host,cats:ps,kids:[...(mate?[mate]:[]),...ps.map(p=>byId.get(p.id))],set:'far',kind:'star',parent:null,dead,starK:k,starR:r,starL:l,starM:m||undefined,massSun:m||(guessed.push('m'),r),guessed,ly:ps[0].ly||undefined,star:ps[0].ly?[ps[0].ra,ps[0].dec,ps[0].ly]:null,spectrum:get('spectrum')});
    if(mate){mate.parent=w.id;mate.system=()=>system(w);let small='';Object.defineProperty(mate,'thumb',{enumerable:true,get:()=>small||(small=portrait(mate))});hosts.set(mate.id,mate);}
    for(const p of ps)hostOf.set(p,w);if(ALSO[host])hosts.set(slug(ALSO[host]),w);
  }
  for(const [k,id] of ties.splice(0))k.parent=id;
  // Neutron stars: one that has planets is here already and gets the numbers of its own list, the others join.
  for(const s of dead?dead.stars:[]){if(wait=rest())await wait;const have=hosts.get(s.id);if(have){dead.dress(have,s.neutron);for(const k of have.kids){k.flies=true;k.ly=have.ly;k.pulsar=s.neutron;}      // one distance for the star and what is with it
      for(const w of s.kids){let small='';Object.defineProperty(w,'thumb',{enumerable:true,get:()=>small||(small=portrait(w))});w.parent=have.id;have.kids.push(w);hosts.set(w.id,w);}have.moons=have.kids.length;have.guessed=[];told(have);continue;}
    for(const w of [...s.kids,s]){let small='';Object.defineProperty(w,'thumb',{enumerable:true,get:()=>small||(small=portrait(w))});hosts.set(w.id,w);if(w===s)suns.push(w);}s.moons=s.kids.length;}
  for(const s of odd?odd.stars:[]){if(wait=rest())await wait;if(s!==first)portraits(s);
    for(const w of s.all)hosts.set(w.id,w);suns.push(s);}
  // A star of the archive that goes round one of these stands inside its system, with its planets: the nested dolls of nest.js.
  for(const s of odd?odd.stars:[])for(const g of s.guests||[]){const w=hosts.get(g.id);if(!w)continue;Object.assign(w,{parent:s.id,inside:s,au:g.au,ecc:g.e,periodDays:g.days,phase0:g.phase});s.kids.push(w);s.moons=s.kids.length;told(w);}
  for(const d of deep)for(const w of d.stars){suns.push(w);hosts.set(w.id,w);}
  // Hypothetical planets have a hypothetical star each, as in world/systems.json.
  const hung=p=>(moons[p.id]||[]).map(m=>{const w=GenesisInvented.world(m,p,'far');byId.set(w.id,w);lunar.push(w);return w;});
  for(const p of atlas)if(!p.parent&&p.starK)add({id:'star-of-'+p.id,kids:[p,...hung(p)],set:'far',kind:'star',parent:null,starK:p.starK,starL:p.starL||1,starR:Math.sqrt(p.starL||1)*(5772/p.starK)**2,massSun:p.starM||1,starM:p.starM,guessed:[],star:null});
  for(const [k,id] of ties)k.parent=id;
  await nextTurn();      // the first list is made in a turn of its own
}
// Its face on the wheel: its own colour; a star ten times larger is drawn larger by a third, else the small ones would be points.
function portrait(w){const n=176,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),r=w.dead?7:n/2*clamp(.6+.22*Math.log10(w.starR),.2,.84);GenesisStar.paint(g,n/2,n/2,r,w.starK,1);
  g.globalCompositeOperation='destination-in';const q=g.createRadialGradient(n/2,n/2,r,n/2,n/2,n/2);q.addColorStop(0,'#000');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(0,0,n,n);return c.toDataURL('image/png');}
// A gas planet the scene can fly to is painted from the same map as there (world/gas.js): the picture in the list and the planet are one.
function cloudy(w){if(!window.GenesisGas||!w.gassy||!w.flies)return null;const h=hostOf.get(w.cat),q=h&&h.system&&h.system(),me=q&&q.planets.find(k=>k.id===w.id);return me&&me.gas?GenesisGas.face(me,q.star,176):null;}
// The system for the scene. A radius from the mass: rock, then gas (Chen and Kipping 2017), the same lines as tools/world/systems.py.
// The gas of a planet: numbers its clouds are worked out from; null: it has a ground, or too little is known. What the model does not reach (far orbits, the
// heaviest) is worked out from the mass, the size and the light all the same. A planet on a long ellipse cannot keep one side to its star: it turns as fast as
// the star's pull makes it at the near end (Hut 1981), unless its turning was measured. An upper limit is no mass: the model has one from the size, and it is in the gravity.
const HUT=e=>(1+7.5*e**2+5.625*e**4+.3125*e**6)/((1+3*e**2+.375*e**4)*(1-e*e)**1.5);
function airOf(p){
  const m=p.lim.includes('m<')&&p.g&&p.radius?+(p.g*p.radius**2).toPrecision(3):p.mass,g=p.g||m&&p.radius&&+(m/p.radius**2).toPrecision(3);if(p.surface!=='envelope'&&!(p.surface==null&&m>50&&p.radius>=8)||!m||!g)return null;
  const star=hostOf.get(p),au=p.au||p.period&&star&&(star.massSun*(p.period/365.25)**2)**(1/3),flux=p.flux||au&&star&&+Math.max(star.starL/au**2,1e-7).toPrecision(3);if(!flux)return null;
  const warm=278.6*flux**.25,e=p.ecc||0,swings=p.locked&&e>.1,s=p.seen||{};
  return {massEarth:m,gravityG:g,fluxEarth:flux,teqK:warm,locked:!!p.locked&&!swings,hours:s.hours||(p.locked&&p.period?+(p.period*24/(swings?HUT(e):1)).toFixed(3):null),estimated:[...(p.est.includes('r')?['radius']:[]),...(p.est.includes('m')?['mass']:[])],
    ...(p.teq>1.5*warm&&!p.est.includes('t')?{ownK:p.teq}:{}),...(s.albedo!=null&&{albedo:s.albedo}),...(s.day&&{dayK:s.day}),...(s.quartz&&{quartz:1})};
}
const dayOf=p=>{const gas=airOf(p);return gas&&window.GenesisGas?GenesisGas.spin({id:p.id,gas}):undefined;};      // a day as the scene turns it; gas.js may come after this file
// The other sun, in the words of world.js. Its planets go round the point between the two.
const second=w=>{const b=w.cats&&w.cats[0].sun2;return b?{id:w.id+'-second',name:w.title+' B',radiusSun:b.radiusSun,massSun:b.massSun,kelvin:b.kelvin,au:b.au,e:b.e}:null;};
function system(w){
  if(!w.host)return null;const planets=[],mate=second(w);
  for(const p of w.cats){const m=p.mass,r=p.radius||m&&(m<2.04?m**.279:Math.min(.808*m**.589,12)),au=p.au||p.period&&(w.massSun*(p.period/365.25)**2)**(1/3),days=p.period||au&&365.25*Math.sqrt(au**3/w.massSun);if(!r||!au)continue;
    const it=byId.get(p.id),o={id:it.id,name:p.name,radiusEarth:r,au,days,e:Math.min(.97,p.ecc||0),...(p.seen&&p.seen.transit&&{transit:p.seen.transit})};if(it.atlas)o.globe=it.id;
    else{const gas=airOf(p);if(gas)o.gas=gas;}
    if(p.stageNo>1){o.guessed=slug(p.name);if(p.stageNo>3)o.animals=true;}      // the model lets microbes, plants or animals be there: the scene makes them from the numbers, the page says that nobody found any
    planets.push(o);}
  return {star:{id:w.id,name:w.host,kelvin:w.starK,radiusSun:w.starR,massSun:w.massSun,...(mate&&{companions:[mate]})},ra:w.cats[0].ra,dec:w.cats[0].dec,pc:w.cats[0].pc||1e3,drawn:w.ly?['orbit']:['place','orbit'],planets};
}
for(const w of suns){if(wait=rest())await wait;if(!w.neutron&&!w.sun)w.system=()=>system(w);if(w!==first)w.span=spanOf(w);}
if(nested)for(const p of all){if(wait=rest())await wait;const w=byId.get(p.id);if(!w.cat||w.flies)continue;const orbit=!!(p.au||p.period&&p.mstar);w.sown=nested&&p.solid&&orbit;w.flies=w.sown||orbit&&!!airOf(p);if(!p.solid&&p.locked&&p.ecc>.1){p.locked=0;w.locked=false;}
  if(!p.solid&&!p.locked)Object.defineProperty(w,'dayHours',{enumerable:true,get:()=>dayOf(p)});}       // a planet without a ground: the scene works out its clouds from its numbers

// ---- search and filters ---------------------------------------------------------------------------
const want={q:'',on:new Set()},TYPE={rock:['rock','ocean'],neptune:['mini','neptune'],giant:['giant']},NEAR=50;
const CHIPS=[['rock','Каменные'],['neptune','Нептуны'],['giant','Газовые гиганты'],['water','Возможна жидкая вода'],['could','Возможна жизнь'],...(alive?[['alive','Обитаемые']]:[]),['near','до {n} св. лет'],...(odd&&odd.stars.length?[['odd','Необычные звёзды']]:[]),...(dead?[['dead','Нейтронные звёзды']]:[]),...deep.map(d=>[d.key,d.chip])],classes=new Set();
const usual=new Intl.Collator('en',{numeric:true}).compare;
function fits(p){const kinds=['rock','neptune','giant'].filter(k=>want.on.has(k));
  return !deep.some(d=>want.on.has(d.key))&&(!want.on.has('odd')||want.on.has('dead'))&&(!want.on.has('dead')||!!(hostOf.get(p)||{}).dead)&&(!want.q||want.q.split(/\s+/).every(q=>p.find.includes(q)))&&(!kinds.length||kinds.some(k=>TYPE[k].includes(p.type)))&&(!want.on.has('water')||p.climate==='temperate'&&p.zone!=='outside')&&(!want.on.has('could')||p.stageNo>1)&&(!want.on.has('near')||p.ly!=null&&p.ly<=NEAR);}
// A whole word first: "kepler-90" is the star Kepler-90, then Kepler-900 and the rest.
const whole=p=>{for(let i=p.find.indexOf(want.q);i>=0;i=p.find.indexOf(want.q,i+1))if(!/[\p{L}\d]/u.test(p.find[i-1]||' ')&&!/[\p{L}\d]/u.test(p.find[i+want.q.length]||' '))return 0;return 1;};
const free=()=>!want.q&&!want.on.size&&!classes.size,mine=w=>{const p=linesOf.get(w);return p?fits(p)||want.q&&!want.on.size&&w.title.toLowerCase().includes(want.q):free()||!want.on.size&&w.title.toLowerCase().includes(want.q);};
// Where life could be, is modelled and can be seen.
const lightYears=w=>w.ly??linesOf.get(w)?.ly??1e9;
const GREEN=10,peopled=all.filter(p=>p.best||p.stageNo>2&&p.green>=GREEN).map(p=>byId.get(p.id)).filter(w=>w&&(w.atlas||w.flies)).sort((a,b)=>lightYears(a)-lightYears(b));for(const w of peopled)w.peopled=true;mark();
const lively=w=>w.id==='earth'||(p=>!!p&&p.stageNo>2)(all.find(p=>p.name===w.real)),inhabited=async()=>{const made=(await alive(lend)).filter(lively);return living=[...new Set([...made,...peopled].map(w=>lent.get(w)||w))];},dream=w=>!w.host&&(w.kids||[]).some(k=>/hypothetical/.test(k.id));
let list=[],living=[],guest=null;       // guest: a world that stands in the list though the filters leave it out, until they change
let choose=()=>{const got=worlds.filter(w=>fits(w.cat)),k=new Map(got.map(w=>[w,want.q?whole(w.cat):0]));
  list=[...atlas.filter(mine),...got.sort((a,b)=>k.get(a)-k.get(b)||(a.ly??1e9)-(b.ly??1e9)||usual(a.id,b.id))];return list;};
// The stars whose planets pass: those with a name asked for first, else the chosen few, then from the nearest on.
let found=0;
// A filter that asks for a planet lists the planets themselves, not their stars: beside the one that fits, a star shows neighbours that do not. Those whose life can be seen stand first.
const ASKS=['rock','neptune','giant','water','could'],direct=()=>nested&&ASKS.some(k=>want.on.has(k));let homes=0;
function planets(){const got=all.filter(p=>fits(p)&&(!classes.size||classes.has((hostOf.get(p)||{}).badge))),near=new Map(got.map(p=>[byId.get(p.id),p]));found=got.length;homes=new Set(got.map(p=>p.host)).size;
  return list=[...near.keys()].sort((a,b)=>(want.q?whole(near.get(a))-whole(near.get(b)):0)||!!b.peopled-!!a.peopled||lightYears(a)-lightYears(b)||usual(a.title,b.title));}
function chosen(){
  const near=(a,b)=>(a.ly??1e9)-(b.ly??1e9)||usual(a.title,b.title),at=w=>{const i=FIRST.indexOf(w.id);return i<0?FIRST.length:i;},rank=new Map();found=0;
  if(want.on.has('alive'))return list=living.filter(w=>!want.q||(w.title+' '+(w.cat||linesOf.get(w)||{find:''}).find).toLowerCase().includes(want.q));
  if(direct())return planets();
  for(const p of all)if(fits(p)){const w=hostOf.get(p);if(classes.size&&!classes.has(w.badge))continue;found++;if(w.inside&&free())continue;const k=want.q?whole(p):0;rank.set(w,Math.min(k,rank.get(w)??9));}
  if(!want.on.size)for(const w of suns)if(!w.deep&&(!classes.size||classes.has(w.badge)))if(!w.host&&!w.sun&&!w.neutron&&(!want.q||(w.title+' '+(w.kids[0]||w).title).toLowerCase().includes(want.q)))rank.set(w,free()?3:1);else if(want.q&&!rank.has(w)&&(w.title+' '+w.kids.map(k=>k.title).join(' ')).toLowerCase().includes(want.q))rank.set(w,0);
  const only=[...want.on].every(k=>k==='dead'||k==='odd');if(only&&(!want.on.size||want.on.has('odd')))for(const w of suns)if(w.sun&&(!classes.size||classes.has(w.badge)||w.kids.some(k=>classes.has(k.badge)))&&(!want.q||w.sun.bodies.map(b=>[b.id,b.id.replace(/-/g,' '),b.name.en,b.name.ru]).concat(w.all.map(k=>k.title)).join(' ').toLowerCase().includes(want.q)))rank.set(w,Math.min(0,rank.get(w)??9));
  if(only&&(!want.on.size||want.on.has('dead')))for(const w of suns)if(w.neutron&&(!classes.size||classes.has(w.badge))&&(!want.q||[w.title,w.id,w.neutron.name.en,w.neutron.name.ru].join(' ').toLowerCase().includes(want.q)))rank.set(w,Math.min(0,rank.get(w)??9));
  for(const w of suns)if(w.deep&&!classes.size&&(!want.on.size||want.on.size===1&&want.on.has(w.deep.key))&&(!want.q||want.q.split(/\s+/).every(q=>w.find.includes(q))))rank.set(w,want.q?0:3);
  for(const w of rank.keys())if(dream(w))rank.delete(w);
  for(const w of rank.keys())if(w.inside&&rank.has(w.inside))rank.delete(w);
  return list=[...rank.keys()].sort((a,b)=>rank.get(a)-rank.get(b)||(free()?at(a)-at(b):0)||near(a,b));
}
if(nested)choose=chosen;
// One planet has one page: where «Неземная жизнь» holds it, its star and its planets there stand in the list instead of those of the archive (`lent`: ours -> theirs). A neighbour that has a page in the atlas keeps it.
const lent=new Map(),lend=made=>{for(const s of made)if(s.kids&&s.name)for(const k of s.kids){const p=all.find(p=>p.name===(k.real||k.name)),w=p&&byId.get(p.id);if(p){if(!w.atlas||k.real)lent.set(w,k);lent.set(hostOf.get(p),s);}}choose();};
const pass=choose;choose=()=>{pass();if(guest&&!list.includes(guest))list=[guest,...list];if(lent.size)list=[...new Set(list.map(w=>lent.get(w)||w))];return list;};
// A catalogue that is asked by name: its answers join the list when they come, if the question is still the same.
const take=w=>{if(!hosts.has(w.id)){suns.push(w);hosts.set(w.id,w);}return hosts.get(w.id);};
function dig(typing){for(const d of deep)if(d.more&&!classes.size&&(want.on.size?want.on.size===1&&want.on.has(d.key):want.q.length>2)){const q=want.q;d.more(q,want.on.has(d.key)).then(all=>{const fresh=all.filter(w=>!hosts.has(w.id));fresh.forEach(take);if(fresh.length&&want.q===q&&tell){choose();count();tell(list,typing);}}).catch(e=>console.warn(e));}}
choose();
let form=null,tell=null,typing=0;
const press=()=>{for(const b of form.querySelectorAll('[aria-pressed]'))b.setAttribute('aria-pressed',b.dataset.k?classes.has(b.dataset.k):want.on.has(b.dataset.f));};
function draw(){
  if(!form)return;const at=document.activeElement===form.q;
  if(!form.q){form.innerHTML='<input class="glass" type="search" name="q" autocomplete="off" spellcheck="false" enterkeyhint="search"><div class="chips scrolls"></div><p><output></output><button type="button" data-reset></button></p>';
    form.addEventListener('submit',e=>{e.preventDefault();guest=null;clearTimeout(typing);want.q=form.q.value.trim().toLowerCase();choose();count();tell(list,false);dig(false);form.q.blur();});
    form.q.addEventListener('input',()=>{clearTimeout(typing);typing=setTimeout(()=>{guest=null;want.q=form.q.value.trim().toLowerCase();choose();count();tell(list,true);dig(true);},160);});
    form.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;guest=null;if('reset' in b.dataset){reset();draw();}else if(b.dataset.k){const k=b.dataset.k;want.on.delete('alive');classes.has(k)?classes.delete(k):classes.add(k);press();choose();count();}else{const k=b.dataset.f,on=!want.on.has(k);if(on&&k==='alive'){want.on.clear();classes.clear();}else if(on)want.on.delete('alive');on?want.on.add(k):want.on.delete(k);press();
        if(on&&k==='alive'&&!living.length){inhabited().then(()=>{if(!want.on.has(k))return;choose();count();tell(list,false);}).catch(e=>console.warn(e));return;}choose();count();}tell(list,false);dig(false);});}
  form.q.placeholder=T('Имя планеты, звезды или галактики');form.q.setAttribute('aria-label',form.q.placeholder);if(!at)form.q.value=want.q;
  form.querySelector('.chips').innerHTML=CHIPS.map(([k,t])=>`<button type="button" data-f="${k}" aria-pressed="${want.on.has(k)}">${esc(T(t,{n:NEAR}))}</button>`).join('')+(nested?`<span class="classes" role="group" aria-label="${esc(T('Класс звезды'))}">${GenesisStar.LETTERS.filter(k=>suns.some(w=>w.badge===k)).map(k=>`<button type="button" data-k="${k}" title="${esc(T('Класс звезды'))} ${k}" style="--k:${GenesisStar.tint(k)}" aria-pressed="${classes.has(k)}">${k}</button>`).join('')}</span>`:'');
  form.querySelector('[data-reset]').textContent=T('Сбросить отбор');count();
}
function count(){if(!form)return;form.querySelector('output').textContent=list.length?want.on.has('alive')||deep.some(d=>want.on.has(d.key))||want.q&&list.some(w=>w.deep)?T('Найдено: {n}',{n:T.num(list.length)}):nested?T('Звёзд: {s}, планет: {p}',{s:T.num(direct()?homes:list.length),p:T.num(found)}):T('Найдено: {n}',{n:T.num(list.length)}):T('Таких планет в каталоге нет. Попробуйте убрать часть условий.');form.querySelector('[data-reset]').hidden=free();}
function reset(){guest=null;want.q='';want.on.clear();classes.clear();if(form&&form.q)form.q.value='';choose();if(form&&form.q){press();count();}}

// What is asked for now, as plain data, and the same again after the page was loaded anew.
const asked=()=>({q:want.q,on:[...want.on],classes:[...classes]});
async function restore(v){
  if(!v)return;reset();want.q=String(v.q||'');for(const k of v.on||[])if(CHIPS.some(c=>c[0]===k))want.on.add(k);for(const k of v.classes||[])if(GenesisStar.LETTERS.includes(k))classes.add(k);
  if(want.on.has('alive')&&!living.length)await inhabited();choose();draw();dig(false);}

// ---- the picture: a ball that turns, comes nearer and goes away -------------------------------------
const canvas=document.createElement('canvas');canvas.className='far-planet';canvas.hidden=true;sky.append(canvas);
const LOW=.45,HIGH=2.6,FILL=.8,view={canvas,caption:'',far:0,on:false};let w=null,scale=1,turn=0,raf=0,last=0,slow=0,fine=1,held=null,box=anchor();
const R=()=>(w&&w.radiusKm||6371)*1000;
// ball(): where the scene has the ball of this planet, {x, y, radius in points}: the picture lies right over it.
function place(){const h=sky.clientHeight,W=sky.clientWidth,b=view.ball&&view.ball(),size=b?2.06*b.radius/FILL:2*box.radius*h*scale/FILL,at=b||box;Object.assign(canvas.style,{width:size+'px',height:size+'px',left:at.x*W-size/2+'px',top:at.y*h-size/2+'px'});
  const n=Math.round(clamp(size*Math.min(2,devicePixelRatio||1)*fine,120,1100));if(Math.abs(canvas.width-n)>n*.12){canvas.width=canvas.height=n;}}
function shot(){if(w)GenesisView.paint(canvas,look(w.cat),{turn,fill:FILL});}
function frame(t){raf=0;if(canvas.hidden)return;raf=requestAnimationFrame(frame);if(document.hidden||t-last<32)return;const d=last?Math.min(t-last,200):33;last=t;if(!held)turn+=d*4e-5;if(view.ball)place();const a=performance.now();shot();if(d>70&&performance.now()-a>25&&++slow===12&&fine>.4){fine*=.65;slow=0;place();}}
const wake=()=>{if(calm)shot();else if(!raf)raf=requestAnimationFrame(frame);};
function set(s){scale=clamp(s,LOW,HIGH);place();if(calm)shot();if(view.follow)view.follow(scale);onFrame(view);}
let going=0;const gone=()=>{clearTimeout(going);going=0;canvas.hidden=true;cancelAnimationFrame(raf);raf=0;last=0;w=null;};
Object.assign(view,{
  // It comes up over the ball of the scene and melts away again before the flight goes on. follow(scale): the ball behind keeps its size.
  show(x){clearTimeout(going);going=0;const was=view.shown;view.shown=x;w=x;scale=1;if(was!==x)turn=0;view.caption=w.caption;const fresh=canvas.hidden;canvas.hidden=false;place();shot();if(fresh&&!calm){canvas.style.opacity=0;void canvas.offsetWidth;}canvas.style.opacity=1;canvas.style.pointerEvents='';wake();return view;},
  shown:null,follow:null,ball:null,leave(){if(!view.shown)return;view.shown=null;canvas.style.opacity=0;canvas.style.pointerEvents='none';clearTimeout(going);going=setTimeout(gone,calm?0:350);},hide(){view.shown=null;gone();},
  layout(a){box=a;if(!canvas.hidden){place();if(calm)shot();}},zoom:f=>set(scale/f),home:()=>set(1),wake,dispose(){view.hide();},go(){},
  state:()=>({orbit:true,altitude:R()*2.2/scale,distance:R()*2.2/scale,lat:NaN,lon:NaN,level:Math.log(scale/LOW)/Math.log(HIGH/LOW)}),sink:k=>set(LOW*Math.pow(HIGH/LOW,k)),capture(){shot();return canvas;}});
canvas.addEventListener('pointerdown',e=>{held={x:e.clientX,turn};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!held)return;turn=held.turn+(held.x-e.clientX)/canvas.clientWidth*2.6;if(calm)shot();});
for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,()=>{held=null;});
sky.addEventListener('wheel',e=>{if(!view.shown)return;e.preventDefault();view.zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?30:1),-120,120)*.0016));},{passive:false});

// ---- its page ------------------------------------------------------------------------------------------
const EARTH={id:'earth-like',surface:'rocky',climate:'temperate',radius:1,ground:288,warm:300,night:270,pa:101325,ocean:700,stageNo:4,stage:4,teff:5772};
const STAGE=['','Жизнь возможна под поверхностью','Условия допускают микробов','Условия допускают растения','Условия допускают животных'];
const SHOWN=['','Снаружи её не было бы видно.','Суша там не оттаивает или скрыта океаном, поэтому следов не видно.','Те, что видны в сцене, вывела модель из чисел планеты.','Тех, кого видно в сцене, вывела модель из чисел планеты.'];
// What is assumed so that animals can live there; by itself the model gives none of these planets oxygen.
const BEST={oxygen:'Это лучший вариант: мы предположили в воздухе кислород, остальное посчитала модель.',carbon:'Это лучший вариант: мы предположили в воздухе кислород и немного углекислого газа, остальное посчитала модель.',
  air:'Это лучший вариант: состав и давление воздуха и размер океана мы предположили, климат посчитала модель.',tolerant:'Это лучший вариант: состав и давление воздуха и размер океана мы предположили. Тепло здесь держит углекислый газ, его больше, чем выносят земные животные; мы считаем, что местные к нему привыкли.'};
function rows(p){
  const s=p.seen||{},out=[],MOD='расчёт GENESIS',row=(name,value,tag)=>out.push(`<div><dt>${T(name)}</dt>${value==null||value===''||value===false?`<dd class="blank">${T('неизвестно')}</dd>`:`<dd>${value}${tag?`<small${/^(измерено|измерен только предел|по публикации)$/.test(tag)?' class="got"':''}>${T(tag)}</small>`:''}</dd>`}</div>`);
  row('Радиус',p.radius&&limit(p,'r')+T('×{x} Земли',{x:two(p.radius)}),how(p,'r'));
  row(p.kind==='msini'?'Масса, не меньше':'Масса',p.mass&&limit(p,'m')+T('×{x} Земли',{x:two(p.mass)}),!/[rm]/.test(p.est+p.lim)&&p.mass>2*(p.radius/.77)**3.7?'опубликовано, но тяжелее железного шара того же размера':how(p,'m'));
  if(p.ground&&p.solid)row('На поверхности',ground(p.ground),MOD);
  row(p.solid?'Без учёта атмосферы':'Температура',(p.teq||p.model)&&deg(p.teq||p.model),p.teq&&!p.est.includes('t')?'по публикации':'оценка');
  if(p.g&&p.solid)row('Тяжесть',two(p.g)+' g',MOD);
  row('Год',p.period&&limit(p,'p')+(p.period>800?T.n(+(p.period/365.25).toPrecision(3),'год'):T.n(+p.period.toPrecision(3),'день',2)),how(p,'p'));
  const turn=!p.solid&&(p.locked?0:dayOf(p));if(turn)row('Сутки',turn>240?T.n(Math.round(turn/24),'день'):T.num(turn,1)+' '+T('ч'),s.hours?'измерено':p.period&&airOf(p).hours?MOD:'оценка');
  row('До своей звезды',p.au&&limit(p,'a')+T('{n} а. е.',{n:T.num(p.au,p.au<.1?4:p.au<10?2:0)}),how(p,'a'));
  if(s.albedo!=null)row('Отражает света',T.num(100*(s.seen||s.albedo),1)+' %','измерено');
  if(s.day)row('Днём',deg(s.day),'измерено');if(s.night)row('Ночью',deg(s.night),'измерено');
  const air=!p.solid&&airOf(p),long=air&&window.GenesisGas&&GenesisGas.shape({radiusEarth:p.radius,au:p.au,gas:air},{massSun:p.mstar});if(long&&long[0]/long[2]>1.03)row('Вытянута к звезде',T('на {n} %',{n:T.num(100*(long[0]/long[2]-1),0)}),MOD);
  if(p.sun2)row('Второе солнце',deg(p.sun2.kelvin)+', '+T('×{x} Солнца',{x:two(p.sun2.massSun)}),p.sun2.est?'оценка':'измерено');
  if(p.flux)row('Свет звезды',T('×{x} земного',{x:two(p.flux)}),MOD);
  row('Расстояние от нас',p.ly&&light(p.ly),'измерено');
  row('Звезда',esc([p.host,p.spectrum].filter(Boolean).join(', '))+(p.teff?`<small>${deg(p.teff)}</small>`:''));
  row('Открыта',p.year+`<small>${esc(method(p))}<br>${esc(doc.lists.facility[p.facility]||'')}${p.paper?'<br>'+esc(T('Статья об открытии: {d}.',{d:GenesisFound.date(T,p.year,p.paper)}).replace(/[.。]$/,'')):''}</small>`);
  return out.join('');
}
// Heat along a long orbit: the light falls with the square of the way, and what the air would warm up to with it. Air needs hours to follow, so this is a bound.
function swing(p){
  const e=p.ecc,at=(p.teq&&!p.est.includes('t')?p.teq:p.model);if(!(e>.25)||!at||!p.period||p.lim.includes('e'))return '';
  const hot=at*(1-e)**-.5,cold=at*(1+e)**-.5,W=320,a=W/2-14,b=a*Math.sqrt(1-e*e),H=2*b+28,X=W/2,sx=14+a*(1+e),dots=[],N=96,tint=k=>{const x=clamp(Math.log(k/cold)/Math.log(hot/cold),0,1);return `hsl(${Math.round(215-200*x)} 80% ${Math.round(52+12*x)}%)`;};
  // Dots at equal times: they crowd where the planet is slow.
  for(let i=0;i<N;i++){const M=2*Math.PI*(i+.5)/N;let E=M<Math.PI?M+e*.8:M-e*.8;for(let j=0;j<30;j++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));const d=1-e*Math.cos(E);dots.push(`<circle cx="${(X+a*Math.cos(E)).toFixed(1)}" cy="${(H/2-b*Math.sin(E)).toFixed(1)}" r="2.6" fill="${tint(at*d**-.5)}"/>`);}
  return `<h3>${T('Жар по орбите')}</h3><svg class="swing" viewBox="0 0 ${W} ${H.toFixed(0)}" role="img" aria-label="${esc(T('Жар по орбите'))}" style="width:100%;max-width:420px">${dots.join('')}<circle cx="${sx.toFixed(1)}" cy="${(H/2).toFixed(1)}" r="4" fill="#ffd98a"/></svg><p class="fine">${T('У звезды до {h}, вдали {c}. Точки стоят через равное время. Это расчёт без учёта воздуха, он прогревается с опозданием.',{h:deg(hot),c:deg(cold)})}</p>`;
}
function family(p,whole_){
  const kin=all.filter(q=>q.host===p.host&&q.radius).sort((a,b)=>(a.au||0)-(b.au||0));if(!kin.length)return '';
  const top=Math.max(1,...kin.map(q=>q.radius)),k=clamp(300/kin.length,60,130)/top,disc=(q,r)=>{const n=Math.max(5,Math.round(r*k));return `<canvas data-kin="${q.id}" style="width:${n}px;height:${n}px" width="${n*2}" height="${n*2}"></canvas>`;};
  return `<h3>${kin.length>1?T('Планеты этой звезды и Земля, в одном масштабе'):T('Рядом с Землёй, в одном масштабе')}</h3><div class="kin">${kin.map(q=>`<button type="button" data-open="${q.id}" ${q===p&&!whole_?'aria-current="true"':''}>${disc(q,q.radius)}<span>${esc(q.name.replace(q.host,'').trim()||q.name)}</span></button>`).join('')}<div>${disc(EARTH,1)}<span>${T('Земля')}</span></div></div>`;
}
function sheet(el,w){                    // of a star
  if(w.mate){const up=hosts.get(w.parent);el.innerHTML=`<section class="far-paper"><p class="kind">${esc(w.type)}</p><h2>${esc(w.title)}</h2><p>${esc(w.line)}</p><dl><div><dt>${T('На поверхности')}</dt><dd>${deg(w.starK)}<small>${esc(w.notes.heat)}</small></dd></div><div><dt>${T('Радиус')}</dt><dd>${T('×{x} Солнца',{x:two(w.starR)})}<small>${esc(w.notes.size)}</small></dd></div><div><dt>${T('Масса')}</dt><dd>${T('×{x} Солнца',{x:two(w.starM)})}<small>${esc(w.notes.mass)}</small></dd></div></dl>${family(up.cats.find(q=>q.radius)||up.cats[0],true)}<p class="ways"><a href="${esc(w.second.source[1])}">${esc(w.second.source[0])}</a></p></section>`;dress(el);return;}
  if(w.deep||w.candidate){const got=[];(w.deep||odd).cells(w,(id,name,value,note)=>got.push(`<div><dt>${esc(name)}</dt><dd>${esc(value)}${note?`<small>${esc(note)}</small>`:''}</dd></div>`));
    el.innerHTML=`<section class="far-paper"><p class="kind">${esc(w.type)}</p><h2>${esc(w.title)}</h2><p>${esc([w.line,w.about].filter(Boolean).join(' '))}</p><dl>${got.join('')}</dl><p class="ways">${(w.links||[]).map(u=>`<a href="${esc(u)}">${esc(new URL(u).host)}</a>`).join('')}</p></section>`;return;}
  const p=w.cats&&w.cats[0],out=[],row=(name,value,tag)=>out.push(`<div><dt>${T(name)}</dt>${value?`<dd>${value}${tag?`<small${tag===T('измерено')?' class="got"':''}>${tag}</small>`:''}</dd>`:`<dd class="blank">${T('неизвестно')}</dd>`}</div>`),day=new Date(doc.retrieved+'T12:00:00Z').toLocaleDateString(T.locale,{day:'numeric',month:'long',year:'numeric'});
  row('Класс звезды',esc(w.cls.text)+', '+esc(w.type),w.dead?'':T(w.cls.guess?'оценка':'измерено'));row('На поверхности',deg(w.starK),w.notes.heat);row('Радиус',T('×{x} Солнца',{x:two(w.starR)}),w.notes.size);row('Масса',w.starM&&T('×{x} Солнца',{x:two(w.starM)}),w.notes.mass);row('Светит',T('×{x} Солнца',{x:two(w.starL)}),w.notes.light);
  if(p){row('Расстояние от нас',w.ly&&light(w.ly),T('измерено'));row('В каталоге',esc(w.host));}
  el.innerHTML=`<section class="far-paper"><p class="kind">${esc(w.type)}</p><h2>${esc(w.title)}</h2><p>${esc(w.line)}</p><dl>${out.join('')}</dl>${p?family(w.cats.find(q=>q.radius)||p,true):''}
${p&&!w.neutron?`<p class="fine">${T('Данные: архив экзопланет NASA, выгрузка {d}. «Измерено» значит взято из научной статьи; «оценка» получена из других величин, а не наблюдением.',{d:day})}</p><p class="ways"><a href="https://exoplanetarchive.ipac.caltech.edu/overview/${encodeURIComponent(w.host)}">${T('Страница NASA')}</a><a href="catalog/archive.csv" download>${T('Скачать таблицу CSV')}</a></p>
<p class="fine" lang="en">This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program.</p>`:`<div class="kin">${w.kids.map(k=>`<button type="button" data-open="${k.id}"><img src="${k.thumb}" alt="" width="110" height="110"><span>${esc(k.title)}</span></button>`).join('')}</div>${w.neutron||w.sun?`<p class="ways">${(w.neutron||w.sun).sources.map(s=>`<a href="${esc(s.url)}">${esc(s.title)}</a>`).join('')}</p>`:''}`}</section>`;
  dress(el);
}
function dress(el){
  for(const c of el.querySelectorAll('[data-kin]'))GenesisView.paint(c,c.dataset.kin==='earth-like'?GenesisView.look(EARTH):look(all.find(q=>q.id===c.dataset.kin)),{fill:.96});
  el.querySelector('.far-paper').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)open(b.dataset.open);});el.scrollTop=0;
}
function paper(el,w){
  if(w.kids||w.sun)return sheet(el,w);const p=w.cat,page=((window.SITE||{}).pages||{})[p.id],link=p.link&&(Array.isArray(p.link)?doc.links[p.link[0]]+'/'+p.link[1]:''),zone={conservative:'Планета в зоне обитаемости: с подходящей атмосферой вода на ней могла бы быть жидкой.',optimistic:'Планета у края зоны обитаемости.'}[p.type==='giant'||p.type==='neptune'?0:p.zone];      // nothing to pour water on there
  el.innerHTML=`<section class="far-paper"><p class="kind">${T(KIND[p.type])}</p><h2>${esc(w.title)}</h2><p>${esc(say(p))}${zone?' '+T(zone):''}</p>${p.doubt?`<p class="fine">${T('Планета под вопросом: часть астрономов сомневается, что она существует.')}</p>`:''}${p.stageNo?`<p class="fine">${T(STAGE[p.stageNo])}. ${T(SHOWN[p.stageNo])} ${p.best?T(BEST[p.best])+' ':''}${T('Это предположение нашей модели: жизни там никто не находил.')}</p>`:''}
<div class="tale"></div><dl>${rows(p)}</dl>${swing(p)}${family(p)}<p class="fine">${T('Данные: архив экзопланет NASA, выгрузка {d}. «Измерено» значит взято из научной статьи; «оценка» получена из других величин, а не наблюдением.',{d:new Date(doc.retrieved+'T12:00:00Z').toLocaleDateString(T.locale,{day:'numeric',month:'long',year:'numeric'})})}</p>
<p class="ways">${page?`<a href="${page}">${T('Подробная страница')}</a>`:''}${link?`<a href="${esc(link)}">${T('Статья')}: ${esc(p.ref)}</a>`:''}${(READ[p.id]||[]).filter(([t])=>!link||t!==p.ref).map(([t,u])=>`<a href="${esc(u)}">${esc(t)}</a>`).join('')}<a href="https://exoplanetarchive.ipac.caltech.edu/overview/${encodeURIComponent(p.name)}">${T('Страница NASA')}</a><a href="catalog/archive.csv" download>${T('Скачать таблицу CSV')}</a></p>
<p class="fine" lang="en">This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program.</p></section>`;
  dress(el);const slot=el.querySelector('.tale');
  if(READ[p.id])fetch(`stories/${T.code}.json${window.GENESIS_V||''}`).then(r=>r.ok?r.json():{}).then(all=>{slot.innerHTML=(all[p.id]||[]).map(([h,...t])=>`<h3>${esc(h)}</h3>${t.map(x=>`<p>${esc(x)}</p>`).join('')}`).join('');}).catch(e=>console.warn(e));
}
return {view,paper,reset,restore,get want(){return asked();},keep(w){guest=w;choose();count();return w;},get list(){return list;},get lead(){return suns.length?FIRST[0]:null;},has:w=>list.includes(w),find:id=>{const w=hosts.get(id)||byId.get(id)||null;return lent.get(w)||w;},lend,twin:w=>lent.get(w)||null,take,seek(e,f){form=e;tell=f;draw();},speak(){for(const w of worlds)words(w);for(const w of lunar)GenesisInvented.words(w);for(const w of suns)told(w);mark();if(w)view.caption=w.caption;draw();}};
};
