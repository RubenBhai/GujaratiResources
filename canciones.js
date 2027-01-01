/* canciones.js (Claude, 1-ene-2027; Rubén, 09:15: «en novedades separaste las canciones de los juegos, pero en herramientas solo aparece 1 ícono que mezcla ambas cosas»).
   El menú de las canciones. Una canción nueva: una línea en CANCIONES, de primera, y su página cancion_NN.html. La de un cuento se abre también desde el cuento. */
(function () {
  'use strict';
  var CANCIONES = [
    { h: 'cancion_01.html', img: 'imagenes/recorrido/cap_canta.webp', w: 720, al: 435, gu: 'સાત પૂંછડી', es: 'Las siete colas', d: 'El ratoncito cuenta sus colas, del uno al siete, y atiende a siete invitados.', p: 'los números y «hay…»', c: 'cuento_01.html', ct: 'El ratón de siete colas' }
  ];
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  var L = document.getElementById('canciones');
  CANCIONES.forEach(function (q) {
    var a = el('a', 'cu'), i = el('img'), b = el('span', 'cu-tx'); a.href = q.h; i.src = q.img; i.alt = ''; i.width = q.w; i.height = q.al;
    var g = el('span', 'cu-gu', q.gu); g.lang = 'gu'; b.append(g, el('span', 'cu-su', '(suena como: ' + Romanizar(q.gu) + ')'), el('b', 'cu-es', q.es), el('span', 'cu-d', q.d), el('span', 'cu-p', 'Practicas: ' + q.p), el('span', 'cu-ir', '🎵 Cantar'));
    a.append(i, b); L.appendChild(a);
    if (q.c) { var m = el('a', 'cu-como', '🎭 Ver su cuento: ' + q.ct); m.href = q.c; L.appendChild(m); }
  });
  var h = el('a', 'cu-como', '✨ ¿Cómo se canta? Míralo aquí'); h.href = 'recorrido.html#canta1'; L.appendChild(h);
  var t = el('div', 'cu-telon'); t.append(el('span', '', 'Se está preparando otra canción')); L.appendChild(t);
})();
