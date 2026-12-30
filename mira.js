/* mira.js · «🖼️ Practica con imágenes» (Claude, Opus 5.6, 30-dic-2026). Idea de Rubén (30-dic, 01:24): «la imagen… también puedes usar como recurso de prueba o práctica:
   con solo ver la imagen, o presentas varias imágenes, el estudiante selecciona según un audio o una palabra, y al revés».
   Datos: data/ideas/juego.json (recursos/ideas/construir_mapa.py): palabras sueltas que ya están en la app, con su voz y su imagen.
   (nada)   escoger de cuáles y cómo      #ronda   diez preguntas; la que falla vuelve al final      #fin   el resultado y las que hay que mirar otra vez
   oye: oye la palabra y escoge la imagen · lee: la lee y escoge la imagen · mira: ve la imagen y escoge la palabra · dila: ve la imagen y la dice en voz alta.
   «De todo un poco» sube con el alumno: primero reconocerla, después decirla (nivel de frases_srs.js; localStorage frasesSRS_imagenes).
   Dos imágenes que podrían ser la respuesta no salen juntas (p.n, los grupos de PARECIDAS).
   «Suena como»: antes de responder solo sale en las palabras que el alumno todavía no puede leer (p.r); en las demás, al responder. */
(function () {
  'use strict';
  var D = document, app = D.getElementById('app'), au = D.getElementById('player'), HL = window.HastaLeccion || null, SRS = window.FrasesSRS;
  var N = 10, SET = 'imagenes', PZ = [], C = null;
  var MODOS = { todo: ['🎲', 'De todo un poco', 'Oyes, lees, miras y hablas'], oye: ['👂', 'Oye y escoge la imagen', 'Oye la palabra y toca su imagen'], lee: ['📖', 'Lee y escoge la imagen', 'Lee la palabra y toca su imagen'], mira: ['🖼️', 'Mira y escoge la palabra', '¿Cuál es la palabra?'], dila: ['🗣️', 'Mira y dila', 'Dila en voz alta en gujarati'] };

  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function mezcla(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function im(p, c) { return '<img src="imagenes/ideas/' + E(p.m) + '.webp" alt="' + (c || '') + '"' + (/^tio_/.test(p.m) ? ' class="toda"' : '') + '>'; }
  function tx(p, es) { return '<span class="fl-tx"><span class="gu fl-gc" lang="gu">' + E(p.g) + '</span>' + (es ? '<span class="fl-es">' + E(p.e) + '</span>' : '') + '</span>'; }

  /* ---------- la voz ---------- */
  function calla() { try { au.pause(); } catch (e) {} avisa(''); }
  function suena(p) { avisa(''); au.src = p.a; var x = au.play(); if (x && x.catch) x.catch(function () {}); }
  function avisa(t) { var a = D.getElementById('fl-voz'); if (!a) { if (!t) return; a = D.createElement('p'); a.id = 'fl-voz'; a.setAttribute('role', 'status'); D.body.appendChild(a); } a.textContent = t; a.hidden = !t; }
  au.addEventListener('error', function () { if (au.getAttribute('src')) avisa('No se pudo cargar la voz. Revisa tu conexión y toca 🔊.'); });
  function precarga(p, L) { L.concat(p).forEach(function (x) { new Image().src = 'imagenes/ideas/' + x.m + '.webp'; }); try { var s = navigator.serviceWorker && navigator.serviceWorker.controller; if (s) s.postMessage({ tipo: 'precargar', urls: [new URL(p.a, location.href).href] }); } catch (e) {} }

  /* ---------- de cuáles ---------- */
  function mias() { var v = HL && HL.valor(); return !v || v === '0' ? [] : PZ.filter(function (p) { return p.l && HL.indice(p.l) >= 0 && HL.indice(p.l) <= HL.indice(v); }); }
  function grupos() { var L = [['curso', 'Todas las de las lecciones', PZ.filter(function (p) { return p.l; })], ['todas', 'Todas las de la app', PZ]], m = mias(); if (m.length >= 5 && m.length < L[0][2].length) L.unshift(['mias', 'Las de mis lecciones', m]); return L; }
  function elegido() { var g = grupos(), k = leer('mira_cuales'); return g.filter(function (x) { return x[0] === k; })[0] || g[0]; }
  function estado() { return SRS ? SRS.cargar(SET) : {}; }
  function nivel(e, p) { return e[p.i] ? e[p.i].nivel : -1; }

  /* ---------- armar la ronda ---------- */
  function escoge(L) {   // primero las que le tocan hoy, después las nuevas
    var e = estado(), hoy = Date.now(), toca = [], nuevas = [], luego = [], ya = {}, R = [];
    L.forEach(function (p) { (nivel(e, p) < 0 ? nuevas : e[p.i].prox <= hoy ? toca : luego).push(p); });
    function x(a, b) { return e[a.i].prox - e[b.i].prox; } toca.sort(x); luego.sort(x);
    toca.slice(0, 6).concat(mezcla(nuevas), toca.slice(6), luego).forEach(function (p) { if (R.length < N && !ya[p.m]) { ya[p.m] = 1; R.push(p); } });
    return mezcla(R);
  }
  function modoDe(p, e, k) { var n = nivel(e, p), L = n < 1 ? ['oye', 'mira', 'lee', 'oye', 'dila'] : n < 3 ? ['mira', 'dila', 'lee'] : ['dila', 'mira', 'dila']; return L[k % L.length]; }
  function opciones(p, L) {
    var out = [p], ya = {}; ya[p.m] = 1;
    function sirve(q) { return !ya[q.m] && q.g !== p.g && q.e !== p.e && !q.n.some(function (x) { return p.n.indexOf(x) >= 0; }); }
    [L, PZ.filter(function (q) { return q.l; }), PZ].forEach(function (l) { mezcla(l).forEach(function (q) { if (out.length < 4 && sirve(q)) { ya[q.m] = 1; out.push(q); } }); });
    return mezcla(out);
  }
  function empieza(modo, P) {
    var L = elegido()[2], e = estado(); P = P || escoge(L);
    C = { modo: modo, i: 0, bien: 0, mal: [], n: P.length, S: P.map(function (p, k) { var m = modo === 'todo' ? modoDe(p, e, k) : modo; return { p: p, m: m, o: m === 'dila' ? [] : opciones(p, L) }; }) };
    if (location.hash === '#ronda') pregunta(); else location.hash = 'ronda';
  }

  /* ---------- pantallas ---------- */
  function pInicio() {
    var G = grupos(), g = elegido(), e = estado(), sabe = PZ.filter(function (p) { return nivel(e, p) >= 3; }).length;
    app.innerHTML = '<span class="badge">🖼️ Practica con imágenes</span><h1>Mira, oye y escoge</h1><p class="sub">Une cada palabra con su imagen, sin pasar por el español.</p><div id="mi-hl"></div>' +
      '<label for="cuales">¿Con cuáles palabras?</label><select id="cuales">' + G.map(function (x) { return '<option value="' + x[0] + '"' + (x === g || x[0] === g[0] ? ' selected' : '') + '>' + x[1] + ' (' + x[2].length + ')</option>'; }).join('') + '</select>' +
      '<div class="mi-modos">' + Object.keys(MODOS).map(function (k) { var m = MODOS[k]; return '<button type="button" class="mi-modo' + (k === 'todo' ? ' gran' : '') + '" data-modo="' + k + '"><i aria-hidden="true">' + m[0] + '</i><span><b>' + m[1] + '</b>' + (k === 'todo' ? '<small>' + m[2] + '</small>' : '') + '</span></button>'; }).join('') + '</div>' +
      (sabe ? '<p class="mi-van">⭐ Ya reconoces ' + sabe + ' de ' + PZ.length + '.</p>' : '');
    if (HL) HL.barra('mi-hl');
  }
  function leePuede(p) { var v = HL && HL.lectura(); return !!v && v !== '0' && HL.indice(p.r) >= 0 && HL.indice(p.r) <= HL.indice(v); }
  function tapa(p) { return leePuede(p) ? ' data-sin-suena' : ''; }
  function pregunta() {
    var s = C.S[C.i], p = s.p, m = s.m; s.r = undefined; calla(); app.dataset.v = 'ronda';
    var h = '<div class="fl-avance" role="img" aria-label="Pregunta ' + (C.i + 1) + ' de ' + C.S.length + '"><i style="width:' + Math.round(100 * C.i / C.S.length) + '%"></i></div><h2 class="mi-pide" id="dice" role="status">' + (s.otra ? '🔁 ' : MODOS[m][0] + ' ') + MODOS[m][2] + '</h2>';
    if (m === 'oye') h += '<button type="button" class="mi-oye" id="oir">🔊 Oír otra vez</button>';
    if (m === 'lee') h += '<div class="fl-frase una" id="mi-pal"' + tapa(p) + '><p class="gu fl-gu" lang="gu">' + E(p.g) + '</p></div>';
    if (m === 'mira' || m === 'dila') h += '<div class="mi-gran">' + im(p, 'La imagen de la palabra') + '</div>';
    if (m === 'oye' || m === 'lee') h += '<div class="mi-ims">' + s.o.map(function (q, i) { return '<button type="button" class="mi-im" data-o="' + i + '" aria-label="Imagen ' + (i + 1) + '">' + im(q) + '</button>'; }).join('') + '</div>';
    if (m === 'mira') h += '<div class="mi-pals">' + s.o.map(function (q, i) { return '<button type="button" class="mi-pal" data-o="' + i + '"' + tapa(q) + '>' + tx(q) + '</button>'; }).join('') + '</div>';
    if (m === 'dila') h += '<div id="mi-res"></div><div class="fl-fila" id="mi-fila"><button type="button" class="fl-b sec" id="pista">¿Qué es?</button><button type="button" class="fl-b" id="comp">Ya la dije: comprobar</button></div>';
    app.innerHTML = h; arriba();
    if (m === 'oye') suena(p); var z = C.S[C.i + 1]; if (z) precarga(z.p, z.o);
  }
  function apunta(s, bien) {
    if (!s.otra) { if (bien) C.bien++; else C.mal.push(s.p); if (SRS) { var e = SRS.cargar(SET), st = SRS.estadoDe(e, s.p.i); if (bien) SRS.acierto(st); else SRS.fallo(st); SRS.guardar(SET, e); } }
    if (!bien && !s.otra) C.S.push({ p: s.p, m: s.m, o: mezcla(s.o), otra: 1 });
  }
  function responde(k) {
    var s = C.S[C.i], p = s.p; if (s.r !== undefined) return; s.r = k; var bien = s.o[k] === p; apunta(s, bien);
    [].forEach.call(app.querySelectorAll('[data-o]'), function (b, i) {   // al responder, cada una dice qué es
      var q = s.o[i]; b.disabled = true; b.classList.add(q === p ? 'si' : i === k ? 'no' : 'fuera'); b.removeAttribute('data-sin-suena');
      if (b.classList.contains('mi-im')) { b.insertAdjacentHTML('beforeend', tx(q, true)); b.removeAttribute('aria-label'); } else b.innerHTML = tx(q, true);
    });
    var w = D.getElementById('mi-pal'); if (w) w.remove();   // ya la dice la imagen en verde
    var g = app.querySelector('.mi-gran'); if (g) g.classList.add('chica');
    dice(bien, bien ? '✓ ¡Eso es!' : s.otra ? 'Es la verde.' : 'Es la verde. Vuelve al final.'); pie(); suena(p); window.scrollTo(0, 0);
  }
  function dice(bien, t) { var d = D.getElementById('dice'); d.textContent = t; d.className = 'mi-pide ' + (bien ? 'bien' : 'mal'); }
  function pie() {
    var o = app.querySelector('.mi-oye'); if (o) o.remove();
    app.insertAdjacentHTML('beforeend', '<div class="fl-bandeja"><button type="button" class="fl-b sec mi-otra" id="oir" aria-label="Oír otra vez">🔊</button><button type="button" class="fl-b" id="sig">' + (C.i + 1 < C.S.length ? 'Siguiente →' : 'Terminar') + '</button></div>');
    D.getElementById('sig').focus({ preventScroll: true });
  }
  function comprueba() {
    var p = C.S[C.i].p; app.querySelector('.mi-gran').classList.add('chica');
    D.getElementById('mi-res').innerHTML = '<div class="fl-frase una"><p class="gu fl-gu" lang="gu">' + E(p.g) + '</p><p class="fl-es">' + E(p.e) + '</p></div><p class="fl-ins" style="text-align:center;margin:10px 0 0">¿La dijiste bien?</p>';
    D.getElementById('mi-fila').innerHTML = '<button type="button" class="fl-b sec" data-r="no">Todavía no</button><button type="button" class="fl-b" data-r="si">Sí</button>'; suena(p);
  }
  function avanza() { C.i++; if (C.i < C.S.length) return pregunta(); C.fin = true; location.replace('#fin'); }
  function pFin() {
    var t = C.bien === C.n ? '¡Todas!' : C.bien >= C.n * .7 ? '¡Muy bien!' : 'Vas avanzando';
    app.innerHTML = '<span class="badge">🖼️ Practica con imágenes</span><h1>' + t + '</h1><p class="sub">' + C.bien + ' de ' + C.n + ' a la primera.</p>' +
      (C.mal.length ? '<h2>Míralas otra vez</h2><ul class="mi-lista">' + C.mal.map(function (p, i) { return '<li>' + im(p) + tx(p, true) + '<button type="button" class="fl-oye" data-mal="' + i + '" aria-label="Oír">🔊</button></li>'; }).join('') + '</ul>' : '') +
      '<div class="fl-fila"><button type="button" class="fl-b" id="otra-ronda">Otra ronda</button>' + (C.mal.length ? '<button type="button" class="fl-b sec" id="solo-mal">Solo las que fallé</button>' : '') + '<button type="button" class="fl-b sec" id="cambiar">Cambiar</button></div>';
  }
  function arriba() { window.scrollTo(0, 0); var h = app.querySelector('h1, h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  function ruta() {   // cada pantalla es una vuelta del botón «Atrás»
    var h = location.hash.slice(1); calla();
    if (h === 'ronda' && (!C || C.fin) || h === 'fin' && !(C && C.fin) || h && h !== 'ronda' && h !== 'fin') { history.replaceState(null, '', 'mira.html'); h = ''; }
    app.dataset.v = h || 'inicio'; if (h === 'ronda') return pregunta(); if (h === 'fin') pFin(); else pInicio(); arriba();
  }

  app.addEventListener('change', function (ev) { if (ev.target.id === 'cuales') guardar('mira_cuales', ev.target.value); });
  app.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'), id = b && b.id; if (!b) return;
    if (b.dataset.modo) return empieza(b.dataset.modo);
    if (b.dataset.mal) return suena(C.mal[+b.dataset.mal]);
    if (id === 'otra-ronda') return empieza(C.modo); if (id === 'solo-mal') return empieza(C.modo, mezcla(C.mal)); if (id === 'cambiar') { location.hash = ''; return; }
    if (!C || C.fin) return; var s = C.S[C.i];
    if (b.dataset.o) return responde(+b.dataset.o);
    if (id === 'oir') return suena(s.p); if (id === 'sig') return avanza();
    if (id === 'pista') { D.getElementById('mi-res').innerHTML = '<p class="fl-pista" style="text-align:center;margin:0">' + E(s.p.e) + '</p>'; b.disabled = true; return; }
    if (id === 'comp') return comprueba();
    if (b.dataset.r) { apunta(s, b.dataset.r === 'si'); avanza(); }
  });
  window.addEventListener('hashchange', ruta);
  if (HL) HL.alCambiar(function () { if (app.dataset.v === 'inicio') pInicio(); });

  Promise.all([fetch('data/ideas/juego.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }), HL ? HL.cargar() : 0]).then(function (x) {
    var hombre = leer('tarjetas_voz') === 'h'; PZ = x[0].p; PZ.forEach(function (p) { if (hombre && p.h) { p.a = p.h[0]; p.g = p.h[1]; p.e = p.h[2]; } }); ruta();
  }).catch(function () { app.innerHTML = '<p class="cargando">No se pudo abrir la práctica. Revisa tu conexión y vuelve a entrar.</p>'; });
})();
