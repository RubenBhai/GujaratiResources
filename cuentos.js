/* cuentos.js (Claude, 31-dic-2026; Rubén, 13:19: «Sería un ÍCONO más en las herramientas para practicar y allí colocas un menú con el primer cuento-juego»).
   El menú de los cuentos animados. Un cuento nuevo: una línea en CUENTOS, de primera, y su página cuento_NN.html. */
(function () {
  'use strict';
  var CUENTOS = [
    { n: '01', h: 'cuento_01.html', gu: 'સાત પૂંછડીવાળો ઉંદર', es: 'El ratón de siete colas', d: 'Los niños se ríen de él… hasta que llega una visita, ¡y a mamá le faltan manos!', p: 'los números y «hay…»', c: 'cancion_01.html', ct: 'Canta con el ratoncito' }
  ];
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  var L = document.getElementById('cuentos');
  CUENTOS.forEach(function (q) {
    var a = el('a', 'cu'), i = el('img'), b = el('span', 'cu-tx'); a.href = q.h; i.src = 'imagenes/cuentos/' + q.n + '/portada.webp'; i.alt = ''; i.width = 900; i.height = 640;
    var g = el('span', 'cu-gu', q.gu); g.lang = 'gu'; b.append(g, el('span', 'cu-su', '(suena como: ' + Romanizar(q.gu) + ')'), el('b', 'cu-es', q.es), el('span', 'cu-d', q.d), el('span', 'cu-p', 'Practicas: ' + q.p), el('span', 'cu-ir', '▶ Abrir el cuento'));
    a.append(i, b); L.appendChild(a);
    if (q.c) { var m = el('a', 'cu-canta', '🎵 ' + q.ct); m.href = q.c; L.appendChild(m); }   // su canción (31-dic)
  });
  var h = el('a', 'cu-como', '✨ ¿Cómo se juega? Míralo aquí'); h.href = 'recorrido.html#cuento3'; L.appendChild(h);
  var t = el('div', 'cu-telon'); t.append(el('span', '', 'Se está preparando otro cuento')); L.appendChild(t);
})();
