/* clases.js (Claude, 21-nov-2026): apartado propio «Clases maestras» (antes vivía dentro de Palabra → Frase → Diálogo).
   Cada clase abre transforma.html?clase=N. Las que no están listas salen como «Muy pronto». Sin candados aquí:
   las fichas que necesitan letras nuevas se abren solas dentro de cada clase (campo «desde»).
   7-dic-2026: la lista sale de data/transforma/clases.json y el selector común «Llegué hasta la lección…»
   (hasta_leccion.js) atenúa las clases que todavía no se leen, sin cerrarlas.
   21-dic-2026 (entrega 2 de los dos filtros): cada clase dice solo lo que falta (⭐ · 🎓), primero las de tus lecciones,
   y el botón «⭐ Solo lo de mis lecciones». Lo que abre o cierra una ficha («desde») no cambia. */
(function () {
  'use strict';
  var HL = window.HastaLeccion, CLASES = [];
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var el = document.getElementById('toast'); el.textContent = t; el.classList.add('ver'); clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('ver'); }, 2200); }
  function pintar() {
    var h = '<span class="badge">Transforma la frase</span><h1>🎛️ Clases maestras</h1>' +
      '<p class="sub">Una frase base y unas fichas: toca una ficha y mira qué cambia. Lo que cambia se pinta de verde, y cada frase tiene su audio.</p>' +
      '<div id="hl"></div>';
    var st = {}, listas = CLASES.filter(function (c) { return c.listo; });
    listas.forEach(function (c) { st[c.n] = HL.estado('clases', c.n, c.desde); });
    var vis = HL.ordenar(listas, function (c) { return st[c.n]; }).concat(CLASES.filter(function (c) { return !c.listo; }));
    var solo = HL.solo('clases'), mias = listas.filter(function (c) { return st[c.n].star; }).length;
    var ocultos = solo ? vis.filter(function (c) { return !c.listo || !st[c.n].star; }).length : 0;
    if (solo) vis = vis.filter(function (c) { return c.listo && st[c.n].star; });
    h += HL.cuenta('clases', mias, listas.length, ocultos);
    vis.forEach(function (c) {
      var lejos = c.listo && st[c.n].lejos;
      h += '<a class="opcion' + (lejos ? ' hl-lejos' : '') + '"' + (c.listo ? ' href="transforma.html?clase=' + c.n + '"' : ' data-pronto="1" style="opacity:.5"') + '>' +
        '<span class="ico">🎛️</span><div><div class="t">' + c.n + '. ' + E(c.t) + '</div><div class="d">' + E(c.d || '') + '</div>' +
        (c.listo ? st[c.n].html : (c.desde ? '<span class="hl-desde">📖 se leerá desde la ' + E(HL.etiqueta(c.desde)) + '</span>' : '')) + '</div>' +
        '<span class="n">' + (c.listo ? '→' : 'pronto') + '</span></a>';
    });
    document.getElementById('app').innerHTML = h;
    HL.barra('hl');
    if (window.Progreso) Progreso.pintar(document.getElementById('app'));   // ✓ en las que ya estudió (26-dic-2026)
    document.querySelectorAll('[data-pronto]').forEach(function (a) { a.onclick = function () { toast('Muy pronto: llega con su lección'); }; });
  }
  Promise.all([fetch('data/transforma/clases.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('404'); return r.json(); }), HL.cargar()])
    .then(function (x) { CLASES = x[0].clases; HL.alCambiar(pintar); HL.alFiltrar('clases', pintar); pintar(); })
    .catch(function () { document.getElementById('app').innerHTML = '<p class="cargando">No pude cargar las clases. Revisa la conexión e inténtalo otra vez.</p>'; });
})();
