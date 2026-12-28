/* parte.js (Claude, 27-dic-2026) — «Parte 3 de 7»: en qué parte de la lección va el alumno.
   Del recorrido de estudiante, con el ✓ de Rubén: una lección pasa de cien pantallas y no se sabía cuánto faltaba.
   Va dentro del botón 🧭 (que abre el mapa) y en una línea de tramos al pie de la barra: no gasta alto. */
(function () {
  'use strict';
  var D = document, q = new URLSearchParams(location.search), pag = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''), L = q.get('leccion') || '', j = q.get('json') || '';
  var rf = q.get('repaso') || q.get('palabras') || (j.match(/Leccion_(\d+_\d+_\d+)_/) || [])[1]; if (!L && rf) L = rf.replace(/_/g, '.');
  if (!/^1\.\d\.\d$/.test(L) || q.get('volver')) return;
  var P = ['Introducción', 'Letras', 'Vocales', 'Palabras', 'Juego', 'La idea de hoy', 'Practicar'], nombre =
    pag === 'leccion_intro' || pag === 'video' && q.get('modo') === 'intro' ? 'Introducción' : pag === 'leccion_letra' || pag === 'leccion_plana' ? 'Letras' : pag === 'leccion_vocal' ? 'Vocales' :
    /^leccion_palabra/.test(pag) ? 'Palabras' : pag === 'juego' ? 'Juego' : pag === 'leccion_notas' || pag === 'vuelven' ? 'La idea de hoy' : pag === 'leccion_pensarEnGUJ' ? 'Practicar' :
    pag === 'reto_flash' ? (q.get('palabras') ? '' : q.get('repaso') || /_(vo\d|contraste|repaso)$/.test(j) ? 'Vocales' : /_palabras$/.test(j) ? 'Palabras' : 'Letras') : '';
  if (L === '1.4.1') { P.splice(2, 1); if (nombre === 'Vocales') nombre = 'Letras'; }   // la 1.4.1 no trae vocales
  var i = P.indexOf(nombre), nav = D.querySelector('.nav-bar'), mapa = D.getElementById('nav-mapa'); if (i < 0 || !nav || !mapa) return;
  var s = D.createElement('style');
  s.textContent = '.nav-bar{position:sticky}.nav-bar .nav-phantom,.nav-bar span.nav-btn.disabled{display:none}.nav-bar #nav-mapa{white-space:nowrap}.pt-tramos{position:absolute;left:0;right:0;bottom:0;height:4px;display:flex;gap:3px;padding:0 3px;pointer-events:none}.pt-tramos i{flex:1;border-radius:3px 3px 0 0;background:rgba(200,185,154,.22)}.pt-tramos i.ya{background:#4F8A5B}.pt-tramos i.aqui{background:#D9A441}' +
    '@media(max-width:480px){.nav-bar{gap:6px;padding-left:12px;padding-right:12px}.nav-bar .nav-btn{padding-left:11px;padding-right:11px}}';
  D.head.appendChild(s);
  var otros = [].filter.call(nav.children, function (x) { return x.classList.contains('nav-btn') && x !== mapa && x.tagName === 'A' && !/🏠/.test(x.textContent); }).length;
  mapa.textContent = '🧭 ' + (otros > 1 ? (i + 1) + ' de ' + P.length : 'Parte ' + (i + 1) + ' de ' + P.length);
  mapa.title = 'Parte ' + (i + 1) + ' de ' + P.length + ' de la lección: ' + nombre + '. Abre el mapa.'; mapa.setAttribute('aria-label', mapa.title);
  var t = D.createElement('div'); t.className = 'pt-tramos'; t.innerHTML = P.map(function (x, k) { return '<i class="' + (k < i ? 'ya' : k === i ? 'aqui' : '') + '"></i>'; }).join(''); nav.appendChild(t);
  window.Parte = { n: i + 1, de: P.length, nombre: nombre };
})();
