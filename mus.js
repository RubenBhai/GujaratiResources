/* mus.js (Claude, Opus 5.6, 31-dic-2026) — la señal «mus» al lado de las palabras que usan los musulmanes.
   Rubén, 31-dic, 01:27: «algunas palabras las sacaste de las revistas que se diseñó para mostrar respeto a los musulmanes. Me gustaría que al ver esa palabra tenga alguna señal… quizás algo como "mus"».
   No toca los motores ni el texto: mira la pantalla y le pone una clase a la palabra (la señal la escribe el estilo), y una sola vez por pantalla dice qué es.
   Van las de la revista (La Atalaya 2020 n.º 3) y sus Diálogos maestros que en las demás publicaciones casi no salen porque allí se usa otra: «ખુદા», 154 veces en esa revista y 2 en todo lo demás.
   No van las que dice todo el mundo, aunque estén en esos diálogos (la lluvia, la escuela, la paciencia). Se midió con recursos/busca/medir_mus.py.
   También se marca una expresión corta que lleve una de ellas («ખુદા હાફિઝ»); una oración completa, no. Para sumar o quitar una palabra: PALABRAS. */
(function () {
  'use strict';
  var D = document, PAG = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var PALABRAS = 'ખુદા નબી પયગંબર ફરિશ્તો બરકત નેમત કિતાબ પયગામ ઇન્સાન દુઆ બંદગી ઈબાદત રબ પરવરદિગાર રહેમ રહેમદિલ મઝહબ કોમ અમન સલામ શુક્રિયા મુબારક પ્યાર મહોબ્બત યકીન વાયદો અસૂલ ઇજ્જત તમન્ના આરઝૂ ફિકર ઔરત શૌહર અમ્મી અબ્બા અબ્બુ ખાલા'.split(' ');
  var FIN = '(?:ઓ)?(?:ના|ની|નો|નું|નાં|ને|માં|માંથી|થી|એ|ે|નાથી)?', RE = new RegExp('^(?:' + PALABRAS.map(function (w) { return w === 'અમન' ? 'અમન(?!ે)' : /ો$/.test(w) ? w.slice(0, -1) + '(?:ો|ા|ે)' : w; }).join('|') + ')' + FIN + '$');
  function es(t) { var w = t.replace(/[\u200c\u200d]/g, '').replace(/[^\u0a80-\u0aff]+/g, ' ').trim().split(' '); return w.length < 5 && w.some(function (x) { return RE.test(x); }); }
  window.Mus = { es: es, palabras: PALABRAS };
  /* pantalla: [dónde está la palabra, el renglón o la tarjeta que la lleva (detrás va la explicación)] */
  var REGLAS = { flash: ['.fl-gu, .fl-tx > .fl-gc', '.fl-item, .fl-fila-pz, .fl-frase, li'], busca: ['.fl-tx > .fl-gc', '.bu-r'], mira: ['.fl-gu, .fl-tx > .fl-gc', '.fl-frase'], dialogos: ['.dm-lista .tx > .gu', '.item'] }[PAG];
  if (!REGLAS) return;
  var S = D.createElement('style');
  S.textContent = '.mus::after{content:"mus";display:inline-block;margin-left:.5em;padding:0 .5em;border:1px solid #6FB9AE;border-radius:99px;color:#9ADACF;font:600 .8rem/1.45 "Source Sans 3",sans-serif;vertical-align:middle;white-space:nowrap}.mus-que{margin:2px 0 10px;color:#9ADACF;font:400 .95rem/1.4 "Source Sans 3",sans-serif;text-align:left}';
  D.head.appendChild(S);
  function pasa() {
    var ya = null; D.querySelectorAll(REGLAS[0]).forEach(function (x) { var m = es(x.textContent); if (x.classList.contains('mus') !== m) x.classList.toggle('mus', m); if (m && !ya && x.offsetParent) ya = x; });
    var q = D.querySelector('.mus-que'), c = ya && ya.closest(REGLAS[1]); if (c && c.tagName === 'LI') c = c.parentNode;
    if (!c) { if (q) q.remove(); return; }
    if (q && q.previousElementSibling === c) return;
    if (!q) { q = D.createElement('p'); q.className = 'mus-que'; q.textContent = 'mus: así lo dicen los musulmanes.'; }
    c.after(q);
  }
  var t = 0; function luego() { if (!t) t = requestAnimationFrame(function () { t = 0; pasa(); }); }
  new MutationObserver(luego).observe(D.documentElement, { childList: true, subtree: true, characterData: true }); luego();
})();
