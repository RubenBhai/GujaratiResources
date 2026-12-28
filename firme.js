/* firme.js (Claude, 27-dic-2026; entrega 5 del hilo «Ya puedo…», aprobado por Rubén) — en los repasos, lo del módulo dicho sin mirar (la tarjeta «Dilo tú», habla.js).
     firme.html?leccion=1.2.R          «¿Firme?»: una frase por cada idea del módulo, entre la nota y el diálogo. Lo que sale queda firme; lo que no, vuelve pronto (hilo.js)
     firme.html?listo=1                «Listo para hablar»: una visita de principio a fin, seis frases de «para la predicación» del nivel 1. Se entra desde el final de la 1.4.R y desde «Ya puedo…»
   Nada se cierra: es para saber qué repasar. Datos: data/hilo_banco.json (firme, listo), escrito por recursos/hilo/armar_app.py. */
(function () {
  'use strict';
  var D = document, q = new URLSearchParams(location.search), LISTO = q.get('listo') === '1', L = LISTO ? '1.4.R' : q.get('leccion') || '1.2.R', m = L.replace(/\./g, '_'), h = Hilo.h, gu = Hilo.gu, PRE = 'audios/clase_1_1/';
  var Z = D.getElementById('zona'), SFX = D.getElementById('sfx'), COLA = [], res = [], apaga = null, YA = q.get('de') === 'ya', CLAVE = (LISTO ? 'listo' : 'firme:' + L);
  var SALIDA = LISTO ? (YA ? 'ya_puedo.html' : 'leccion_fin.html?leccion=1.4.R') : 'leccion_fin.html?leccion=' + L;
  var saltar = D.getElementById('nav-saltar');
  D.getElementById('nav-salir').onclick = function () { history.back(); return false; }; D.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + L;
  function salida(u) { SALIDA = u; saltar.href = u; } salida(SALIDA); if (LISTO) saltar.style.display = 'none';
  function ruta(a) { return a.indexOf('/') < 0 ? PRE + a : a; }
  function limpia() { if (apaga) { apaga(); apaga = null; } Z.innerHTML = ''; window.scrollTo(0, 0); }
  function barra(l) { var b = h('div', 'fi-barra'); Z.append(b); Fichas.barra(b, l); }
  function signos(x) { return /[.?!…]$/.test(x.gu) ? x.gu : x.gu + (/\?$/.test(x.es) ? '?' : '.'); }
  function fila(marca, x, si, conFrase) {
    var f = h('div', 'vu-fila' + (si == null ? '' : si ? ' si' : ' no')), t = h('div', 'tx'); t.append(h('b', '', x.p || x.es));
    if (x.f || conFrase) { var s = h('div', 'hl-f'); s.append(gu(conFrase ? signos(x) : x.f, 'hl-gu')); t.append(s); } if (si != null) t.append(h('div', 'vu-est', si ? (LISTO ? 'Te salió' : 'Firme') : LISTO ? 'Repásala' : 'Vuelve pronto')); f.append(h('span', 'vu-de', marca), t); return f;
  }

  function portada() {
    limpia(); var l = h('div', 'vu-lista');
    if (LISTO) Z.append(h('div', 'vu-emoji', '🎤'), h('h1', 'vu-h1', 'Listo para hablar'), h('p', 'vu-nota', 'Una visita de principio a fin, con ' + COLA.length + ' frases que ya sabes. Te digo qué quieres lograr y tú la dices sin mirar.'), h('p', 'vu-nota', 'No es un examen: tú decides si te salió.'));
    else { Z.append(h('span', 'badge', '💬 ¿Firme?'), h('h1', 'vu-h1', 'Lo del módulo ' + L.slice(0, 3) + ', sin mirar')); COLA.forEach(function (x) { l.append(fila(x.l, x)); }); Z.append(l, h('p', 'vu-nota', 'Una frase por cada idea. La que no te salga vuelve pronto; nada se cierra.')); }
    barra([['Empezar →', function () { res = []; ir(0); }, true]]);
  }
  function ir(i) {
    if (i >= COLA.length) return fin(); if (i) Seguir.guardar(CLAVE, { i: i, res: res, d: COLA.map(function (x) { return x.d == null ? -1 : x.d; }) });
    limpia(); var x = COLA[i], c = h('div', 'vu-cab'); c.append(h('span', 'vu-chip', LISTO ? '🎤 Una visita' : '💬 ' + Hilo.mayus(x.p)), h('span', 'vu-por', (i + 1) + ' de ' + COLA.length)); Z.append(c);
    Habla.dilo(Z, { pide: x.q, ritmo: 10, lineas: [{ gu: signos(x), es: x.es, audio: ruta(x.a) }], alCerrar: function (f) { apaga = f; } }).then(function (r) {
      apaga = null; var ok = r.salio && r.pistas < 3; res[i] = ok; if (r.salio) { SFX.src = PRE + 'Clase_1_1_Correcto.mp3'; SFX.play().catch(function () {}); }
      if (x.id) Hilo.anota(x.id, ok, null, x.d, true); ir(i + 1);
    });
  }
  function fin() {
    limpia(); Seguir.borrar(CLAVE); if (window.Progreso) Progreso.hecho(LISTO ? 'listo' : 'firme'); var mal = COLA.filter(function (x, k) { return !res[k]; }), n = COLA.length - mal.length, l = h('div', 'vu-lista');
    Z.append(h('div', 'vu-emoji', mal.length ? '💪' : LISTO ? '🎤' : '👏'), h('h1', 'vu-h1', LISTO ? (mal.length ? 'Casi listo para hablar' : '¡Listo para hablar!') : mal.length ? 'Te salieron ' + n + ' de ' + COLA.length : 'Lo del módulo ' + L.slice(0, 3) + ' está firme'));
    if (LISTO) Z.append(h('p', 'vu-nota', mal.length ? 'Te salieron ' + n + ' de ' + COLA.length + ' frases sin mirar. ' + (mal.length === 1 ? 'Repasa esta:' : 'Repasa estas:') : 'Dijiste las ' + COLA.length + ' sin mirar. Con ellas ya puedes hacer una visita.'));
    (LISTO ? mal : COLA).forEach(function (x) { var si = mal.indexOf(x) < 0; l.append(fila(si ? '✔' : '↺', x, si, LISTO)); }); Z.append(l);
    if (!LISTO && mal.length) Z.append(h('p', 'vu-nota', 'Lo que no salió, vuelve pronto.'));
    var sigue = [LISTO ? 'Terminar →' : '🎭 Al diálogo →', function () { location.href = SALIDA; }, true];
    barra(mal.length ? [['Otra vez, solo ' + (mal.length === 1 ? 'esa' : 'esas'), function () { COLA = mal; res = []; ir(0); }], sigue] : [sigue]);
  }

  Promise.all([Hilo.banco(), LISTO ? null : fetch('data/' + m + '/leccion_notas_' + m + '.json').then(function (r) { return r.json(); }).then(function (n) { salida(n.fin); })]).then(function (t) {
    var X = t[0], M = Hilo.memoria().i;
    COLA = LISTO ? X.listo : X.firme[L].map(function (y) {   // de cada idea, la frase del plan o, si ya le tocó, otra de esa idea
      var i = Hilo.de(y.id, X), b = !y.q && X.banco[y.id], n = b ? Hilo.escoge(b.di, L, (M[y.id] || {}).vd, y.d) : null, d = b ? b.di[n] : y; return { id: y.id, d: n, p: i.p, f: i.f, l: i.l, q: d.q, gu: d.gu || d.w.join(' '), es: d.es, a: d.a };
    });
    var s = Seguir.leer(CLAVE); portada();
    if (s && s.i > 0 && s.i < COLA.length && s.d.length === COLA.length) Seguir.preguntar('Ibas por la ' + (s.i + 1) + ' de ' + COLA.length + '. ¿Sigues por ahí?', function () { res = s.res || []; ir(s.i); }, function () { Seguir.borrar(CLAVE); });
  }).catch(function () { location.replace(SALIDA); });
})();
