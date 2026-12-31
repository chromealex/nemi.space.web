/* The polar lights of a planet (examples/world/Auroras.h, docs/aurora.md): a button in the row under the picture. A press leads under them, where it is night, the next one up to see the whole ring.
 * Which planets have them, where they stand and how high is asked of the scene (view.aurora): nothing here is a list of planets but the words on what was measured at three of them. */
(()=>{
"use strict";
if(!window.T)return;
const SAY={
  earth:'Солнечный ветер заставляет воздух светиться на высоте от 100 километров: кислород зелёным и красным, азот фиолетовым. Место кольца измерено, бури на нём придуманы. Глаз видит сияние бледнее.',
  jupiter:'Кольцо стоит там, где его видят «Хаббл» и «Юнона», а пятна снаружи зажигают Ио, Европа и Ганимед. Почти весь этот свет ультрафиолетовый. Голубой цвет условный, как на снимках «Хаббла», яркость тоже.',
  saturn:'Почти весь свет этого сияния ультрафиолетовый. Видимый снял «Кассини»: внизу розовый, вверху лиловый. Здесь он много ярче, чем на самом деле.',
  radio:'Радиовсплески этой планеты поймал телескоп MeerKAT, по ним поле у полюсов не слабее 1250 гаусс. Размер кольца рассчитан от этого поля. Само сияние никто не видел: цвет взят как у Сатурна, наклон поля как у Юпитера, а яркость сильно завышена, иначе его затмил бы жар планеты.',
  made:'Сияние рассчитано: сила поля взята из размера, возраста и вращения планеты, цвет из её воздуха, яркость из ветра звезды. Самого поля никто не измерял.'
};
let at=null,run=0,told='',stop='';
const world=()=>at&&at.view&&at.view.view||null,here=()=>{const v=world();if(!v||!v.aurora||!at.world||v.state().body!==at.world.id)return null;return v.aurora(at.world.id);};
function row(){                             // kept up to date: the page writes its own row over this one
  let e=at.spots.querySelector('.scrolls'),b=e&&e.querySelector('[data-aurora]');const q=here();if(!q){if(b)b.remove();return;}
  if(!b){if(!e){e=document.createElement('div');at.spots.prepend(e);}b=document.createElement('button');b.type='button';b.dataset.aurora='';b.textContent=T('Полярное сияние');b.addEventListener('click',enter);e.append(b);at.spots.hidden=false;}
  const on=String(!!stop);if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on);
}
function say(text){const p=at.spots.querySelector('p');if(p){p.textContent=told=text;p.classList.remove('past');}}
function enter(){
  const v=world();if(!v)return;v.sunOver(null);const q=here();if(!q)return;      // the night as it is now, no hour somebody chose
  const s=v.state(),down=stop!=='down',sign=Math.sign(q.lat)||1,giant=!s.radius?false:q.giant||q.high>2e5&&!q.made,back=(q.heading+180)*Math.PI/180;
  for(const b of at.spots.querySelectorAll('[aria-pressed]'))b.setAttribute('aria-pressed','false');stop=down?'down':'ring';
  // From below one stands some way from under them, on the side of the equator, and looks to the pole. Over a giant there is no ground: the camera stays above the clouds.
  const away=down?(giant?Math.min(8,1.6*q.colat):Math.min(6,q.high/s.radius*57.3*3.2)):0,lat=q.lat+away*Math.cos(back),lon=q.lon+away*Math.sin(back)/Math.max(.1,Math.cos(q.lat*Math.PI/180));
  const near=q.giant?Math.min(1,q.colat/12):1;      // the small ring of a strong field is looked at from nearer
  if(!down)v.go({lat:q.lat+sign*8*near,lon:q.lon,distance:s.radius*2.4*near,tilt:0,heading:0,fly:true});
  else{v.go({lat,lon,distance:giant?q.high*8:150,tilt:giant?66:104,heading:q.heading,fly:true});if(!giant)fair(lat);}
  say(`${T(SAY[!q.made?at.world.id:q.giant?'radio':'made']||SAY.made)} ${T(down?'Нажмите ещё раз, чтобы увидеть всё кольцо из космоса.':'Нажмите ещё раз, чтобы спуститься к нему.')}`);row();
}
// Clouds would hide it: a clear sky is asked for once the eye is there, the button of the weather shows it and gives the true one back.
function fair(lat){const mine=at,t=performance.now();(function look(){if(at!==mine||stop!=='down'||performance.now()-t>40000)return;const s=world().state();if(s.altitude<30000&&Math.abs(s.lat-lat)<.5){if(at.view.sky)at.view.sky('clear');}else setTimeout(look,400);})();}
function look(){run=0;if(!at)return;const p=at.spots.querySelector('p');if(stop&&p&&told&&p.textContent!==told)stop='';row();run=setTimeout(look,600);}      // another place was chosen since
addEventListener('genesis:leave',()=>{if(at&&told){const p=at.spots.querySelector('p');if(p&&p.textContent===told)p.textContent='';}at=null;told=stop='';clearTimeout(run);run=0;});
addEventListener('genesis:land',e=>{at=e.detail;if(!run)look();});
})();
