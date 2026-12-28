// What one of a people has under its skin: muscles, skeleton, organs. A window over the scene with the body turning in it (world/PeopleInside.h makes it, view.insideOf gives it).
//
//   GenesisInside({name, body: () => view.insideOf(file)});      // opens; closes by its button or Esc
//   GenesisInside.draw(canvas, {told, corners, faces})            // the picture alone: {show(which, one), turn, tilt, near, frame(), stop()}
(() => {
'use strict';
const T = window.T, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VIEWS = [['muscles', 'Мышцы'], ['bones', 'Скелет'], ['organs', 'Органы']];
const ORGANS = { brain: 'Мозг', lungs: 'Лёгкие', heart: 'Сердце', liver: 'Печень', stomach: 'Желудок', kidneys: 'Почки', guts: 'Кишечник' };
const TELLS = { muscles: 'Эти мышцы и складывают рельеф под кожей. На них приходится около двух пятых веса, как у большинства зверей суши.', bones: 'Кости идут по тем суставам, в которых тело сгибается при ходьбе.', organs: 'Вес органов посчитан по весу тела, как у земных зверей. Нажмите на орган, чтобы увидеть его отдельно.' };
const weight = kg => kg < 1 ? T('{x} г', { x: T.num(Math.max(10, Math.round(kg * 100) * 10), 0) }) : T('{x} кг', { x: T.num(kg, kg < 10 ? 1 : 0) });

const VERTEX = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec3 normal; layout(location=2) in float kind; layout(location=3) in vec4 colour; layout(location=4) in vec2 lie;
uniform mat4 lens; uniform mat3 turn; uniform vec3 middle; uniform float far;
out vec3 p, n, body; out vec4 c; out vec2 fibre; flat out float k;
void main(){ body=at; vec3 q=turn*(at-middle); p=q; n=turn*normal; c=vec4(colour.rgb*colour.rgb,colour.a); fibre=lie; k=kind; gl_Position=lens*vec4(q-vec3(0,0,far),1); }`;
// mode: 0 solid, 1 seen through like glass, 2 solid but put aside
const PIXEL = `#version 300 es
precision highp float;
in vec3 p, n, body; in vec4 c; in vec2 fibre; flat in float k; uniform float far, tall, mode; out vec4 o;
float hash(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
float noise(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y)*2.-1.; }
float even(float w){ return 1.-smoothstep(.35,1.1,w); }
float strands(vec2 q){ float v=0., a=.62; vec2 s=vec2(9.,150.); for(int i=0;i<4;i++){ vec2 z=q*s; v+=a*noise(z+float(i)*7.3)*even(fwidth(z.y)); a*=.62; s*=vec2(1.7,2.1); } return v; }
float grain(vec3 q, float s){ return (noise(q.xy*s+q.z*s*.7)+noise(q.yz*s*1.9+q.x*s*.6)*.5)*even(s*length(fwidth(q))*1.2); }
float D(float h, float a){ float d=h*h*(a*a-1.)+1.; return a*a/(3.1416*d*d); }
void main(){
  vec3 e=normalize(vec3(0,0,far)-p), N=normalize(n); if(dot(N,e)<0.) N=-N;
  if(mode==1.){ float r=pow(1.-max(dot(N,e),0.),2.6); o=vec4(mix(vec3(.38,.52,.78),vec3(.8,.9,1.),r)*(.025+.50*r),0.); return; }
  float size=1.7/tall, rough=.5, high=0., wet=.04; vec3 q=c.rgb;
  if(k<.5){ float f=strands(fibre); q*=1.+.62*f; float w=clamp(c.a*(1.+.2*f),0.,1.); q=mix(q,vec3(.62,.53,.43)*(1.+.22*f),w); high=f*.0016; rough=.36; wet=.05; }
  else if(k<1.5){ float g=grain(body*size,70.), b=grain(body*size,9.); q*=1.+.10*g+.12*b; high=g*.0004; rough=.52; }
  else if(k<2.5){ float g=grain(body*size,46.), v=1.-smoothstep(.01,.07,abs(noise(body.xz*size*21.+body.y*9.))); q*=(1.+.18*g)*(1.-.28*v); high=g*.0005; rough=.27; wet=.05; }
  else if(k<3.5){ float g=grain(body*size,60.); q*=1.+.2*g; rough=.34; }
  else rough=.08;
  vec3 dx=dFdx(p), dy=dFdy(p); vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); N=normalize(abs(det)*N-sign(det)*(dFdx(high)*r1+dFdy(high)*r2)*tall/1.7);
  vec3 L=normalize(vec3(-.55,.75,.62)), F=normalize(vec3(.9,.15,.35)), H=normalize(L+e); float nl=max(dot(N,L),0.), ne=max(dot(N,e),.02), a=rough*rough;
  float spec=D(max(dot(N,H),0.),a)*mix(wet,1.,pow(1.-max(dot(H,e),0.),5.))*.25/max(mix(1.,ne,.6)*mix(1.,nl,.4),.1)*nl;
  float sunk=smoothstep(-.22*tall,.16*tall,p.z); vec3 sky=mix(vec3(.10,.08,.08),vec3(.27,.30,.37),N.y*.5+.5)*mix(.42,1.,sunk);
  vec3 lit=q*(vec3(1.,.95,.88)*1.75*nl*mix(.55,1.,sunk)+sky+vec3(.35,.45,.7)*max(dot(N,F),0.)*.5)+vec3(1.,.96,.9)*spec*2.6+vec3(.5,.62,.85)*pow(1.-ne,4.)*.16;
  if(mode==2.) lit=mix(vec3(dot(lit,vec3(.3,.6,.1))),lit,.25)*.30;
  lit*=.72; lit=(lit*(2.51*lit+.03))/(lit*(2.43*lit+.59)+.14); o=vec4(pow(clamp(lit,0.,1.),vec3(1./2.2)),1.);
}`;

function draw(canvas, { told, corners, faces }) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) throw new Error('WebGL 2');
  const program = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
  gl.linkProgram(program); gl.useProgram(program); const at = Object.fromEntries(['lens', 'turn', 'middle', 'far', 'tall', 'mode'].map(n => [n, gl.getUniformLocation(program, n)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  [[3, gl.FLOAT, false, 0], [3, gl.BYTE, true, 12], [1, gl.BYTE, false, 15], [4, gl.UNSIGNED_BYTE, true, 16], [2, gl.FLOAT, false, 20]].forEach(([n, type, norm, from], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, 28, from); });
  const f = new Float32Array(corners.buffer, corners.byteOffset, corners.byteLength >> 2), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < f.length; i += 7) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], f[i + k]); hi[k] = Math.max(hi[k], f[i + k]); }
  const middle = lo.map((x, i) => (x + hi[i]) / 2), wide = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), high = hi[2] - lo[2], layer = n => told.layers.find(l => l.name === n);
  const o = { turn: .6, tilt: .08, near: 1, which: 'muscles', one: null, stopped: false, show(which, one = null) { o.which = which; o.one = one; o.frame(); },
    frame() {
      if (o.stopped || gl.isContextLost()) return; const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(canvas.clientWidth * d)), h = Math.max(1, Math.round(canvas.clientHeight * d)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const t = Math.tan(.24), across = w / h, far = Math.max(high * .5 / t, wide * .5 / (t * across)) * 1.08 / o.near + wide * .22, a = far * .05, z = far + wide + high; gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      gl.uniformMatrix4fv(at.lens, false, [1 / (t * across), 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, -(z + a) / (z - a), -1, 0, 0, -2 * z * a / (z - a), 0]);
      // x ahead, y left, z up in the body; x right, y up, z to the eye on the screen
      const c = Math.cos(o.turn), s = Math.sin(o.turn), C = Math.cos(o.tilt), S = Math.sin(o.tilt); gl.uniformMatrix3fv(at.turn, false, [s, -S * c, C * c, c, S * s, -C * s, 0, C, S]);
      gl.uniform3fv(at.middle, middle); gl.uniform1f(at.far, far); gl.uniform1f(at.tall, told.tall); gl.disable(gl.BLEND); gl.depthMask(true);
      const lay = (n, mode) => { const l = layer(n); if (!l) return; gl.uniform1f(at.mode, mode); gl.drawElements(gl.TRIANGLES, l.count, gl.UNSIGNED_INT, l.first * 4); }, glass = n => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.enable(gl.CULL_FACE); lay(n, 1); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); };
      if (o.which === 'muscles') lay('muscles', 0);
      else if (o.which === 'bones') { lay('bones', 0); glass('skin'); }
      else { for (const l of told.layers) if (ORGANS[l.name] || l.name === 'windpipe') if (!o.one || o.one === l.name) lay(l.name, 0); glass('bones'); glass('skin'); }
    },
    stop() { o.stopped = true; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  return o;
}

let box = null;
const dress = () => { if (document.querySelector('link[href*="inside.css"]')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'inside.css' + (window.GENESIS_V || ''); document.head.append(l); };
window.GenesisInside = async ({ name, body }) => {
  dress(); if (box) box.close(); const el = box = document.createElement('dialog'); el.className = 'inside'; el.setAttribute('aria-label', T('Строение тела')); let which = 'muscles', one = null, got = null, pic = null, raf = 0, held = null, spin = !matchMedia('(prefers-reduced-motion: reduce)').matches, last = 0; const touch = matchMedia('(pointer:coarse)').matches;
  el.innerHTML = `<div class="view"><canvas></canvas><div class="wait" role="status"></div></div><div class="told"></div><button type="button" class="shut">×</button>`; const canvas = el.querySelector('canvas'), wait = el.querySelector('.wait'), said = el.querySelector('.told'), shut = el.querySelector('.shut');
  const words = () => {
    shut.setAttribute('aria-label', T('Закрыть')); if (!got) wait.textContent = T('Собираем тело, это займёт несколько секунд.'); const l = n => got && got.told.layers.find(q => q.name === n), kg = l(which) && l(which).kg;
    const list = which === 'organs' && got ? `<ul>${Object.entries(ORGANS).filter(([n]) => l(n)).map(([n, w]) => `<li><button type="button" data-organ="${n}" aria-pressed="${one === n}"><i style="background:rgb(${l(n).colour.map(x => Math.round(255 * Math.pow(x, 1 / 2.2)))})"></i><span>${esc(T(w))}</span><b>${esc(weight(l(n).kg))}</b></button></li>`).join('')}</ul>` : '';
    said.innerHTML = `<h2>${esc(T(name))}<small>${esc(T('Строение тела'))}</small></h2><div class="sight">${VIEWS.map(([k, w]) => `<button type="button" data-view="${k}" aria-pressed="${k === which}">${esc(T(w))}</button>`).join('')}</div>`
      + `<p>${esc(T(TELLS[which]))}${which === 'bones' && got && got.told.soft ? ' ' + esc(T('В щупальцах костей нет: они целиком из мышц, как руки осьминога.')) : ''}</p>${kg ? `<p>${esc(T(which === 'bones' ? 'Скелет весит {x} из {y}.' : 'Мышцы весят {x} из {y}.', { x: weight(kg), y: weight(got.told.kg) }))}</p>` : ''}${list}<p class="aside">${esc(T(touch ? 'Проведите пальцем, чтобы повернуть, сведите или разведите пальцы, чтобы изменить размер.' : 'Потяните мышью, чтобы повернуть, колесо приближает.'))}</p>`;
  };
  const step = t => { raf = 0; if (!pic || !el.open) return; if (spin && !held) { pic.turn += Math.min(.05, (t - last) / 1000) * .35; } last = t; pic.frame(); if (spin && !document.hidden) raf = requestAnimationFrame(step); }, wake = () => { if (!raf && pic) raf = requestAnimationFrame(step); };
  el.onclick = e => { const b = e.target.closest('button'); if (e.target === el || b === shut) { el.close(); return; } if (!b) return; if (b.dataset.view) { which = b.dataset.view; one = null; } else if (b.dataset.organ) one = one === b.dataset.organ ? null : b.dataset.organ; const back = b.dataset.view ? `[data-view=${b.dataset.view}]` : `[data-organ=${b.dataset.organ}]`; words(); const n = said.querySelector(back); if (n) n.focus(); if (pic) pic.show(which, one); wake(); };
  const fingers = new Map(), nearer = k => { pic.near = Math.min(6, Math.max(.7, pic.near * k)); };
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); held = true; };
  canvas.onpointermove = e => { const was = fingers.get(e.pointerId); if (!was || !pic) return; const other = [...fingers].find(([i]) => i !== e.pointerId); if (other) { const d = p => Math.hypot(p[0] - other[1][0], p[1] - other[1][1]); nearer((d([e.clientX, e.clientY]) + 1) / (d(was) + 1)); } else { pic.turn -= (e.clientX - was[0]) * .009; pic.tilt = Math.min(1.3, Math.max(-.6, pic.tilt + (e.clientY - was[1]) * .007)); spin = false; } fingers.set(e.pointerId, [e.clientX, e.clientY]); wake(); };
  canvas.onpointerup = canvas.onpointercancel = e => { fingers.delete(e.pointerId); if (!fingers.size) held = null; }; canvas.addEventListener('wheel', e => { e.preventDefault(); if (pic) { nearer(Math.exp(-e.deltaY * .0015)); wake(); } }, { passive: false });
  // The scene behind has keys of its own.
  el.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (pic) { spin = false; pic.turn += e.key === 'ArrowLeft' ? -.15 : .15; wake(); } } if (e.key !== 'Tab') e.stopPropagation(); });
  const sized = new ResizeObserver(wake), seen = () => { if (!document.hidden) wake(); }; sized.observe(canvas); document.addEventListener('visibilitychange', seen); const off = T.onchange && T.onchange(() => { if (box === el) words(); });
  el.addEventListener('close', () => { if (pic) pic.stop(); pic = got = null; cancelAnimationFrame(raf); sized.disconnect(); document.removeEventListener('visibilitychange', seen); if (typeof off === 'function') off(); el.remove(); if (box === el) box = null; });
  document.body.append(el); words(); el.showModal();
  try { got = await body(); if (box !== el) return; pic = draw(canvas, got); wait.hidden = true; canvas.classList.add('on'); words(); pic.show(which, one); wake(); }
  catch (e) { console.warn('inside.js: ' + e.message); if (box === el) wait.textContent = T('Не получилось собрать тело на этом устройстве.'); }
};
window.GenesisInside.draw = draw;
})();
