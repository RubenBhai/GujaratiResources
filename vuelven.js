/* vuelven.js (Claude, 27-dic-2026; entrega 3 del hilo «Ya puedo…», aprobado por Rubén) — antes de la idea de hoy vuelven hasta tres ideas anteriores.
   De cada una: 👂 una línea de un diálogo que ya oyó (elige qué dijo) y 🧩 una oración que ya armó; desde el módulo 1.2, si la idea ya le salió bien una vez, 🗣️ la dice sin mirar (entrega 4; habla.js).
     vuelven.html?leccion=1.3.2      entre el juego y las notas; al terminar, a leccion_notas
     vuelven.html?idea=presente      «Repasar 1 minuto», desde ya_puedo.html; al terminar, vuelve ahí
   Qué vuelve y con qué frases: Hilo.vuelve() en hilo.js. Datos: data/hilo_banco.json. Si algo no carga, pasa directo a las notas: nunca traba la lección. */
(function () {
  'use strict';
  var D = document, q = new URLSearchParams(location.search), ID = q.get('idea') || '', L = q.get('leccion') || '1.1.2', h = Hilo.h, gu = Hilo.gu, PRE = 'audios/clase_1_1/';
  var Z = D.getElementById('zona'), PL = D.getElementById('player'), SFX = D.getElementById('sfx'), COLA = [], paso = 0, res = [], apaga = null;
  var DE_GUIA = false; try { var _en = JSON.parse(localStorage.getItem('guia_en') || 'null'); DE_GUIA = !!(ID && _en && !_en.fuera && _en.url === 'vuelven.html?idea=' + ID); } catch (e) {}   // 28-dic-2026: lo abrió «Mi guía» («Repasa un minuto»): al terminar, vuelve a ella
  var SALIDA = ID ? (DE_GUIA ? 'guia.html' : 'ya_puedo.html#' + ID) : 'leccion_notas.html?leccion=' + L, CLAVE = 'vuelven:' + L;
  D.getElementById('nav-saltar').href = SALIDA; if (ID) D.getElementById('nav-saltar').hidden = true;
  D.getElementById('nav-salir').onclick = function () { if (ID) location.href = SALIDA; else history.back(); return false; };
  D.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + (ID ? '1.1.1' : L); if (ID) D.getElementById('nav-mapa').hidden = true;
  function ruta(a) { return a.indexOf('/') < 0 ? PRE + a : a; }
  function suena(a, boton, lento) {
    PL.pause(); D.querySelectorAll('.sonando').forEach(function (x) { x.classList.remove('sonando'); }); if (!a) return;
    PL.src = ruta(a); PL.playbackRate = lento ? .75 : 1; if (boton) boton.classList.add('sonando');
    PL.onended = PL.onerror = function () { if (boton) boton.classList.remove('sonando'); }; PL.play().then(function () { if (lento) PL.playbackRate = .75; }).catch(function () { if (boton) boton.classList.remove('sonando'); });
  }
  function toque(bien) { SFX.src = PRE + (bien ? 'Clase_1_1_Correcto.mp3' : 'Clase_1_1_Incorrecto.mp3'); SFX.play().catch(function () {}); }
  function baraja(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function limpia() { suena(); if (apaga) { apaga(); apaga = null; } Z.innerHTML = ''; window.scrollTo(0, 0); }
  function barra(l) { var b = h('div', 'fi-barra'); Z.append(b); Fichas.barra(b, l); return b; }
  function cabecera(x, k) { var c = h('div', 'vu-cab'); c.append(h('span', 'vu-chip', '↩ ' + (ID ? 'Repaso' : 'De antes') + ' · ' + x.idea.p), h('span', 'vu-por', (paso + 1) + ' de ' + COLA.length * 2 + (ID ? '' : ' · ' + x.por))); return c; }

  function portada() {
    limpia(); var n = COLA.length, l = h('div', 'vu-lista');
    Z.append(h('span', 'badge', '🔁 Vuelven'), h('h1', 'vu-h1', 'Antes de lo nuevo, lo que ya sabes'));
    COLA.forEach(function (x) { var f = h('div', 'vu-fila'), t = h('div', 'tx'), s = h('div', 'hl-f'); s.append(gu(x.idea.f, 'hl-gu')); t.append(h('b', '', x.idea.p), s); f.append(h('span', 'vu-de', x.idea.l), t); l.append(f); });
    Z.append(l, h('p', 'vu-nota', 'De cada una, una frase para oír y otra ' + (!COLA.some(sinMirar) ? 'para armar' : COLA.every(sinMirar) ? 'para decir sin mirar' : 'para armar o decir sin mirar') + '. Son frases que ya hiciste.'));
    barra([['Empezar →', function () { ir(0); }, true]]);
  }
  function ir(i) { paso = i; if (i >= COLA.length * 2) return fin(); if (!ID) Seguir.guardar(CLAVE, { i: i, ids: COLA.map(function (x) { return [x.id, x.o, x.d]; }), res: res }); (i % 2 ? sinMirar(COLA[i >> 1]) ? dice : arma : oye)(COLA[i >> 1], i >> 1); }
  function sinMirar(x) { return !!(x.di.q && x.di.a && window.Habla && (ID || Hilo.orden(L) >= 121) && ((Hilo.memoria().i[x.id] || {}).b || 0) >= 1); }

  /* 👂 ¿Qué dijo? El texto en gujarati no sale hasta contestar */
  function oye(x, k) {
    limpia(); var o = x.oye, fallos = 0, listo = false, caja = h('div', 'vu-oye'), quien = h('div', 'vu-quien'), av = h('img'), b = h('button', 'vu-play', '▶'), dijo = h('div', 'vu-dijo'), aviso = h('div', 'fi-aviso'), ops = h('div', 'vu-ops'), pie = h('div', 'fi-barra');
    b.type = 'button'; b.setAttribute('aria-label', 'Oír otra vez'); b.onclick = function () { suena(o.a, b); }; av.src = o.img; av.alt = ''; quien.append(av, h('span', '', o.q + ' · diálogo de la ' + o.l));
    dijo.hidden = true; var g = h('div', 'tx'); g.append(gu(o.gu), h('div', 'vu-es', o.es)); dijo.append(g); aviso.setAttribute('role', 'status');
    baraja(o.ops).forEach(function (t) {
      var p = h('button', 'vu-op', t); p.type = 'button'; p.onclick = function () {
        if (listo) return;
        if (t === o.es) {
          listo = true; res[k] = res[k] || {}; res[k].o = !fallos; p.classList.add('bien'); [].forEach.call(ops.children, function (y) { if (y !== p) y.hidden = true; }); toque(true);
          aviso.className = 'fi-aviso ok'; aviso.textContent = '✓ Eso es.'; ops.hidden = true; dijo.hidden = false; Fichas.barra(pie, [['🔊 Oír otra vez', function () { suena(o.a, b); }], ['Siguiente →', function () { ir(paso + 1); }, true]]);
        } else { fallos++; p.classList.add('mal'); p.disabled = true; aviso.className = 'fi-aviso err'; aviso.textContent = 'No fue eso. Óyela otra vez: ahora va más lento.'; suena(o.a, b, true); }
      }; ops.append(p);
    });
    caja.append(quien, b, dijo); Z.append(cabecera(x), h('h2', 'vu-preg', '👂 ¿Qué dijo?'), caja, aviso, ops, pie); setTimeout(function () { if (!listo && Z.contains(b)) suena(o.a, b); }, 450);
  }

  /* 🧩 Ármala: la misma zona de fichas de «Crea oraciones» */
  function arma(x, k) {
    limpia(); var d = x.di, t = h('div', 'target-card'), zona = h('div', 'build-zone empty'), banco = h('div', 'word-bank'), aviso = h('div', 'fi-aviso'), acc = h('div', 'fi-barra'); banco.id = 'word-bank'; aviso.setAttribute('role', 'status');
    t.append(h('div', 'target-label', '🧩 Forma esta oración en gujarati'), h('div', 'target-es', d.es)); Z.append(cabecera(x), t, zona, aviso, banco, acc);
    Fichas.armar({ zona: zona, banco: banco, aviso: aviso, acciones: acc, correctas: d.w, fichas: baraja(d.w.concat(d.m)), ficha: 'word-chip gu', puesta: 'chip-built gu',
      tocar: function (w) { if (d.p[w]) suena(d.p[w]); }, bien: function () { toque(true); }, mal: function () { toque(false); }, oir: d.a ? function () { suena(d.a); } : null,
      resuelta: function (primera) { res[k] = res[k] || {}; res[k].d = !!primera; }, seguir: function () { cierra(x, k); }, saltar: function () { res[k] = res[k] || {}; res[k].d = false; cierra(x, k); } });
  }

  /* 🗣️ Dilo sin mirar: la frase tapada. «Me salió» cuenta como bien, salvo que haya visto la frase antes de decirla */
  function dice(x, k) {
    limpia(); var d = x.di; Z.append(cabecera(x));
    Habla.dilo(Z, { pide: d.q, ritmo: 10, lineas: [{ gu: d.w.join(' ') + (/\?$/.test(d.es) ? '?' : '.'), es: d.es, audio: ruta(d.a) }], alCerrar: function (f) { apaga = f; } })
      .then(function (r) { apaga = null; res[k] = res[k] || {}; res[k].d = r.salio && r.pistas < 3; if (r.salio) toque(true); cierra(x, k); });
  }
  function cierra(x, k) { var ok = !!(res[k].o && res[k].d); res[k].ok = ok; Hilo.anota(x.id, ok, x.o, x.d); ir(paso + 1); }

  function fin() {
    limpia(); if (!ID) { Hilo.termino(L); Seguir.borrar(CLAVE); } var bien = COLA.filter(function (x, k) { return res[k] && res[k].ok; }), mal = COLA.filter(function (x) { return bien.indexOf(x) < 0; });
    Z.append(h('div', 'vu-emoji', mal.length ? '💪' : '👏'), h('h1', 'vu-h1', ID ? (bien.length ? 'La tienes' : 'Todavía no está firme') : COLA.length === 1 ? 'Volvió una idea' : 'Volvieron ' + COLA.length + ' ideas'));
    var l = h('div', 'vu-lista');
    COLA.forEach(function (x) { var si = bien.indexOf(x) >= 0, f = h('div', 'vu-fila ' + (si ? 'si' : 'no')), t = h('div', 'tx'); t.append(h('b', '', x.idea.p), h('div', 'vu-est', si ? 'Te salió' : 'Vuelve pronto')); f.append(h('span', 'vu-de', si ? '✔' : '↺'), t); l.append(f); });
    Z.append(l); if (mal.length) Z.append(h('p', 'vu-nota', 'No pasa nada: para eso vuelven.'));
    barra(ID ? [['Otra vez', function () { res = []; Hilo.banco().then(prepara); }], ['Listo →', function () { location.href = SALIDA; }, true]] : [['★ La idea de hoy →', function () { location.href = SALIDA; }, true]]);
  }

  function prepara(X) {
    if (ID) { var m = '1.4.R', p = Hilo.par(ID, m, X); COLA = p ? [p] : []; if (!COLA.length) return location.replace(DE_GUIA ? 'guia.html' : 'ya_puedo.html'); return ir(0); }
    COLA = Hilo.vuelve(L, X); if (!COLA.length) return location.replace(SALIDA);
    var s = Seguir.leer(CLAVE);
    if (s && s.i > 0 && s.ids && s.i < s.ids.length * 2 && s.ids.every(function (y) { return X.banco[y[0]] && X.banco[y[0]].oye[y[1]] && X.banco[y[0]].di[y[2]]; }))
      return portada(), Seguir.preguntar('Ibas por la ' + (s.i + 1) + ' de ' + s.ids.length * 2 + '. ¿Sigues por ahí?', function () {
        var por = {}; COLA.forEach(function (c) { por[c.id] = c.por; }); COLA = s.ids.map(function (y) { return { id: y[0], o: y[1], d: y[2], oye: X.banco[y[0]].oye[y[1]], di: X.banco[y[0]].di[y[2]], idea: Hilo.de(y[0], X), por: por[y[0]] || 'Para que no se te olvide.' }; }); res = s.res || []; ir(s.i);
      }, function () { Seguir.borrar(CLAVE); });
    portada();
  }
  Hilo.banco().then(prepara).catch(function () { location.replace(SALIDA); });
})();
