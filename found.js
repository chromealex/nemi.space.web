// When a real world was discovered and by whom: the first words of the line under its name.
// Planets of other stars: the year and the observatory of NASA's archive (catalog/planets.json). It has no day of a discovery, only the month in which the paper
// on it came out, and that is what the line calls it. Bodies of the Solar System: solar/found.json, with the day where the sources name one.
//
//   const f=GenesisFound({T});  f.learn(json)     solar/found.json
//   A world that stands on a real planet is named there by its own id, with the planet's name last: "life-…":[2015,8,"Kepler","Kepler-452 b"].
//   f.real(w)                   the planet a world of «Неземная жизнь» stands on, by its name in the archive
//   f.taken(name)               true for such a planet, and for a star that has one
//   f.line(w)                   the words in the language of now, '' where there is nothing to tell
//   GenesisFound.date(T,1781,3,13)   a date as people write it; months go on over the end of a year: (2015,13) is January 2016
((root)=>{
'use strict';
const MANY=/^Multiple /,forms={};
// "Transiting Exoplanet Survey Satellite (TESS)" is known as TESS.
const short=s=>!s||MANY.test(s)?'':/Gaia/.test(s)?'Gaia':(/\(([A-Z\d-]{2,8})\)$/.exec(s)||[])[1]||s;
function date(T,y,m,d){
  if(!m)return String(y);const L=T.locale||'ru-RU',k=L+!!d,f=forms[k]=forms[k]||new Intl.DateTimeFormat(L,{year:'numeric',month:'long',...(d&&{day:'numeric'}),timeZone:'UTC'});
  return f.format(new Date(Date.UTC(y,m-1,d||1))).replace(/\sг\.$/,' года');}
const make=({T})=>{
  let book={who:{},bodies:{},far:{}};
  function far(y,paper,by,doubt,name){
    const who=short(by);
    return [name?T(who?'Реальная планета {name}, открыта в {y} году ({who}).':'Реальная планета {name}, открыта в {y} году.',{y:String(y),who,name:name.replace(/ (?=\S+$)/,'\u00a0')}):T(doubt?who?'Планета под вопросом, о ней сообщили в {y} году ({who}).':'Планета под вопросом, о ней сообщили в {y} году.':who?'Реальная планета, открыта в {y} году ({who}).':'Реальная планета, открыта в {y} году.',{y:String(y),who}),
      paper?T('Статья об открытии: {d}.',{d:date(T,y,paper)}):''].filter(Boolean).join(' ');}
  function near(id){
    const q=book.bodies[id]||(id=>id&&[id[1]])(/^s-(\d{4})-/.exec(id));if(!q)return '';if(q[0]==='antiquity')return T('Известна с древности.');
    const [y,m,d]=q[0].split('-').map(Number),n=book.who[q[1]],who=n&&(T.code==='ru'||!T.code?n.ru:n.en).replace(/\. (?=\S)/g,'.\u00a0'),v={d:date(T,y,m,d),who};
    return T(m?who?'Дата открытия: {d}, {who}.':'Дата открытия: {d}.':who?'Год открытия: {d}, {who}.':'Год открытия: {d}.',v);}
  function line(w){
    if(w.kind==='craft'||w.kind==='belt'||w.group)return '';
    if(w.cat)return far(w.cat.year,w.cat.paper,w.by,w.cat.doubt);if(w.rogue)return far(w.rogue.year);
    const q=book.far[w.like||w.id];return q?far(q[0],q[1],q[2],0,q[3]):w.set==='solar'?near(w.id):'';}
  return {line,real:w=>(book.far[w.id]||[])[3]||'',taken:name=>Object.values(book.far).some(q=>q[3]&&(q[3]===name||q[3].replace(/ [a-z]$/,'')===name)),learn(b){if(b)book={who:b.who||{},bodies:b.bodies||{},far:b.far||{}};}};
};
root.GenesisFound=Object.assign(make,{date,short});
})(typeof window==='undefined'?globalThis:window);
