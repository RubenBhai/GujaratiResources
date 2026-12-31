/* flash.js · «⚡ Lección flash» (Claude, Opus 5.6, 28-dic-2026). Idea de Rubén (28-dic): «que permita escoger una o varias palabras, frases y oraciones
   de nuestra colección y le arma una mini clase para practicar y aprendérselo». Diseño y muestra aprobados (9 de 9 ✓): _claude/leccion_flash/DISENO.md.
   Datos: data/flash/piezas.json (recursos/flash/construir_flash.py). Todo lo que se escoge ya está en la app y ya tiene voz.
   ?lista=tip y ?lista=semana (30-dic; Rubén: «una ayuda para aprendernos las palabras y frases claves del tip de la semana… y lo mismo para las tarjetas de la semana»):
            las clases ya armadas de data/flash/listas.json, en vez de la pantalla de escoger. &clase=M3: solo las de esa tarjeta. Entran por el botón «⚡ Apréndetelas» de tip.html y tarjetas.html.
   (nada)   escoger: buscar en español o por cómo suena, pestañas por tamaño, de dónde sale, 🔊 antes de escoger; hasta MAX piezas
   #plan    la clase armada: de lo pequeño a lo grande, con los minutos
   #clase   cada pieza con sus pasos; entre una y otra, repaso relámpago; al final, la ronda con todas
   #fin     el resultado
   Pasos de una pieza: sin bloques, Conócela → Dila tú · 2 bloques, sin «Ármala» · 3 o más, los cinco.
   En «Conócela», las que traen p.r muestran el desglose: quién, a quién, qué, cuándo, dónde, cómo y verbo, con lo que dice cada trozo; 🔍 lo oculta.
   Guarda: flash_desglose (0: oculto), frasesSRS_flash (el repaso espaciado de frases_srs.js, por identificador de pieza) y punto:flash (la clase a medias, de seguir.js).
   El «suena como» y 🐢 los pone suena.js: .fl-gu lleva la línea completa y .fl-gc la corta. Aquí va a la vista (el fin es decirla, no leerla) y
   desaparece junto con el gujarati cuando toca recordar. */
(function () {
  'use strict';
  var D = document, app = D.getElementById('app'), au = D.getElementById('player'), HL = window.HastaLeccion || null, SRS = window.FrasesSRS, R = window.Romanizar;
  var MAX = 7, TANDA = 30, SET = 'flash', PUNTO = 'flash';
  var NOM = { conoce: 'Conócela', final: 'Desde el final', arma: 'Ármala', borra: 'Se va borrando', dila: 'Dila tú' }, TIPO = { p: 'Palabra', f: 'Frase', o: 'Oración' };
  var PZ = [], POR = {}, FU = [], sel = [], tab = 'p', q = '', de = '', muestro = TANDA, C = null, visto = false, puestos = 0, banco = [];
  var QS = new URLSearchParams(location.search), CUAL = QS.get('lista'), UNA = QS.get('clase'), LISTAS = {}, LISTA = null;   // LISTA: las clases ya armadas que se están viendo

  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(s) { return app.querySelector(s); }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function nb(p) { return p.b ? p.b.length : 0; }
  function pasosNom(p) { var n = nb(p); return n >= 3 ? ['conoce', 'final', 'arma', 'borra', 'dila'] : n === 2 ? ['conoce', 'final', 'borra', 'dila'] : ['conoce', 'dila']; }
  function mezcla(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- la voz: una cola de archivos en un solo reproductor ---------- */
  var cola = [], alFin = null;
  function sigVoz() {
    if (!cola.length) { var f = alFin; alFin = null; if (f) f(); return; }
    au.src = cola.shift(); var p = au.play(); if (p && p.catch) p.catch(function () {});
  }
  function suena(l, fin) { calla(); cola = l.slice(); alFin = fin || null; sigVoz(); }
  function calla() { cola = []; alFin = null; try { au.pause(); } catch (e) {} avisoVoz(''); [].forEach.call(app.querySelectorAll('.sonando'), function (b) { b.classList.remove('sonando'); }); }
  function avisoVoz(t) { var a = D.getElementById('fl-voz'); if (!a) { if (!t) return; a = D.createElement('p'); a.id = 'fl-voz'; a.setAttribute('role', 'status'); D.body.appendChild(a); } a.textContent = t; a.hidden = !t; }
  au.addEventListener('ended', sigVoz);
  au.addEventListener('error', function () { cola = []; var f = alFin; alFin = null; if (f) f(); avisoVoz('No se pudo cargar la voz. Revisa tu conexión y toca 🔊.'); });
  function desde(p, k) { return k === 0 ? [p.a] : p.b.slice(k).map(function (x) { return x[2]; }); }
  function precarga(P) {   // la voz y las fotos de la clase, por adelantado (sw.js, «precargar»)
    var u = []; P.forEach(function (p) { u.push(p.a); if (p.m) u.push(p.m); (p.b || []).forEach(function (x) { u.push(x[2]); }); });
    try { var s = navigator.serviceWorker && navigator.serviceWorker.controller; if (s) s.postMessage({ tipo: 'precargar', urls: u.map(function (x) { return new URL(x, location.href).href; }) }); } catch (e) {}
  }

  /* ---------- la clase: qué pantallas y en qué orden ---------- */
  function pasosDe(p, sola) {
    var n = nb(p), s = [{ k: 'conoce', p: p }];
    if (n >= 2) { for (var j = n - 1; j >= 0; j--) s.push({ k: 'final', p: p, sub: j }); if (n >= 3) s.push({ k: 'arma', p: p }); s.push({ k: 'borra', p: p, sub: 0 }, { k: 'borra', p: p, sub: 1 }); }
    s.push({ k: 'dila', p: p, modo: n >= 2 ? 'tres' : sola ? 'dos' : 'uno' }); return s;
  }
  function ordena(P) {   // de lo pequeño a lo grande: palabras, frases, oraciones; dentro de cada una, primero las de menos partes
    return P.map(function (p, i) { return { p: p, k: 'pfo'.indexOf(p.t) * 100 + nb(p), i: i }; }).sort(function (a, b) { return a.k - b.k || a.i - b.i; }).map(function (x) { return x.p; });
  }
  function ronda(P) { var r = mezcla(P); if (r.length > 1 && r[0] === P[P.length - 1]) r.push(r.shift()); return r.map(function (p, i) { return { k: 'dila', p: p, modo: 'ronda', n: i + 1 }; }); }
  function armar(P) {
    if (P.length === 1) return pasosDe(P[0], true);
    var S = []; P.forEach(function (p, i) { S = S.concat(pasosDe(p)); if (i) S.push({ k: 'dila', p: P[i - 1], modo: 'relampago' }); }); return S.concat(ronda(P));
  }
  function minutos(P) {
    var t = 0; P.forEach(function (p) { var n = nb(p); t += n >= 2 ? 70 + 12 * n + (n >= 3 ? 20 : 0) : 37; }); if (P.length > 1) t += 10 * (P.length - 1) + 12 * P.length;
    return Math.max(1, Math.round(t / 60));
  }
  function oculto(i, sub, n) { return n === 2 ? (sub === 0 ? i === 1 : i === 0) : (sub === 0 ? i % 2 === 1 : i > 0); }
  function baraja(n) { var a, l = []; for (var i = 0; i < n; i++) l.push(i); do { a = mezcla(l); } while (n > 1 && a.every(function (v, i) { return v === i; })); return a; }
  function nueva(P, S, repaso) { C = { P: P, S: S, i: 0, res: {}, rep: {}, repaso: !!repaso }; precarga(P); if (location.hash === '#clase') entra(); else location.hash = 'clase'; }

  /* a medias: se guarda en cada pantalla y se ofrece seguir al volver */
  function guarda() { if (window.Seguir) Seguir.guardar(PUNTO, { P: C.P.map(function (p) { return p.i; }), S: C.S.map(function (s) { return [s.k, s.p.i, s.sub, s.modo, s.n, s.otra]; }), i: C.i, res: C.res, rep: C.rep, repaso: C.repaso }); }
  function olvida() { if (window.Seguir) Seguir.borrar(PUNTO); }
  function recupera() {
    var x = window.Seguir && Seguir.leer(PUNTO); if (!x || !x.P || !x.S || !x.S[x.i] || !x.P.concat(x.S.map(function (s) { return s[1]; })).every(function (i) { return POR[i]; })) return null;
    return { P: x.P.map(function (i) { return POR[i]; }), S: x.S.map(function (s) { return { k: s[0], p: POR[s[1]], sub: s[2], modo: s[3], n: s[4], otra: s[5] }; }), i: x.i, res: x.res || {}, rep: x.rep || {}, repaso: !!x.repaso };
  }

  /* el repaso espaciado: cuenta la primera respuesta de cada pieza en la clase */
  function apunta(p, bien) { if (!SRS || C.res[p.i]) return; C.res[p.i] = bien ? 'si' : 'no'; var est = SRS.cargar(SET), st = SRS.estadoDe(est, p.i); if (bien) SRS.acierto(st); else SRS.fallo(st); SRS.guardar(SET, est); }
  function enLista(i) { return !LISTA || LISTA.c.some(function (c) { return c.p.indexOf(i) >= 0; }); }
  function pendientes() {   // las que ya practicó y les toca hoy, primero la que lleva más tiempo esperando
    var e = SRS ? SRS.cargar(SET) : {}; return PZ.filter(function (p) { return e[p.i] && e[p.i].nivel >= 0 && e[p.i].prox <= Date.now() && enLista(p.i); }).sort(function (a, b) { return e[a.i].prox - e[b.i].prox; });
  }

  function entra() {
    calla(); visto = false; var s = C.S[C.i]; if (s.k === 'arma') { puestos = 0; banco = baraja(nb(s.p)); }
    guarda(); app.innerHTML = pClase(); arriba(); if (s.k === 'conoce') suena([s.p.a]); if (s.k === 'final') suena(desde(s.p, s.sub));
  }
  function avanza() { C.i++; if (C.i < C.S.length) return entra(); C.fin = true; olvida(); location.replace('#fin'); }
  function vuelve(k) { var p = C.S[C.i].p; for (var j = C.i; j >= 0; j--) if (C.S[j].p === p && C.S[j].k === k && (!j || C.S[j - 1].k !== k || C.S[j - 1].p !== p)) { C.i = j; break; } entra(); }
  function arriba() { window.scrollTo(0, 0); var h = $('h1, h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }

  /* ---------- pantallas de la clase ---------- */
  function frase(p) { return '<div class="fl-frase' + (nb(p) >= 2 ? '' : ' una') + '">' + (p.m && nb(p) < 2 ? '<img src="' + E(p.m) + '" alt="">' : '') + '<p class="gu fl-gu" lang="gu">' + E(p.g) + '</p><p class="fl-es">' + E(p.e) + '</p></div>'; }
  /* el desglose (Rubén, 29-dic): cada trozo con su papel y lo que dice. Solo en «Conócela». p.r = [[cuántas palabras, papel, glosa(, etiqueta)], …] sobre las palabras de p.g.
     Los <small> no los lee suena.js: el «suena como» es el mismo con y sin desglose. */
  var PAPEL = { q: 'quién', a: 'a quién', o: 'qué', t: 'cuándo', l: 'dónde', m: 'cómo', v: 'verbo' }, TONO = { q: 'q', a: 'a', p: 'a', o: 'o', t: 'c', l: 'c', m: 'c', v: 'v', x: 'x' };
  var seVe = leer('flash_desglose') !== '0';
  function desglosada(p) {
    var w = p.g.split(' '), k = 0; return '<div class="fl-frase' + (seVe ? ' des' : '') + '"><p class="gu fl-gu" lang="gu">' + p.r.map(function (t) {
      var g = w.slice(k, k += t[0]).join(' '), n = t[3] || PAPEL[t[1]]; return '<span class="fl-dt ' + TONO[t[1]] + '"><span class="fl-dw">' + E(g) + '</span>' + (n ? '<small class="fl-dr" lang="es">' + E(n) + '</small>' : '') + '<small class="fl-dg" lang="es">' + E(t[2]) + '</small></span>';
    }).join(' ') + '</p><p class="fl-es">' + E(p.e) + '</p></div><button type="button" class="fl-lupa" id="lupa">' + lupa() + '</button>';
  }
  function lupa() { return '🔍 ' + (seVe ? 'Ocultar el desglose' : 'Ver el desglose'); }
  function trozo(x, c) { return '<span class="fl-tz ' + (c || '') + '"><span class="gu fl-gc" lang="gu">' + E(x[0]) + '</span></span>'; }
  function tx(g, e, mas) { return '<span class="fl-tx"><span class="gu fl-gc" lang="gu">' + E(g) + '</span><span class="fl-es">' + E(e) + '</span>' + (mas || '') + '</span>'; }
  function bt(id, t, c) { return '<button type="button" class="fl-b ' + (c || '') + '" id="' + id + '">' + t + '</button>'; }
  var OTRA = bt('otra', '🔊 Otra vez', 'sec');
  function cabeza(s) {
    var p = s.p, h = '<div class="fl-avance" role="progressbar" aria-label="Avance de la clase" aria-valuemin="0" aria-valuemax="' + C.S.length + '" aria-valuenow="' + C.i + '"><i style="width:' + Math.round(100 * C.i / C.S.length) + '%"></i></div>';
    if (s.modo === 'relampago') return h + '<p class="fl-rot">⚡ Repaso relámpago</p><h2>¿Te acuerdas?</h2>';
    if (s.modo === 'ronda') return h + '<p class="fl-rot">' + (C.repaso ? '🔁 Repaso' : '🏁 Ronda final') + (s.otra ? ' · otra vez' : ' · ' + s.n + ' de ' + C.P.length) + '</p><h2>Dila tú</h2>';
    var ks = pasosNom(p), j = ks.indexOf(s.k);
    return h + '<p class="fl-rot">' + (C.P.length > 1 ? 'Pieza ' + (C.P.indexOf(p) + 1) + ' de ' + C.P.length + ' · ' : '') + TIPO[p.t] + '</p><ol class="fl-pasos" aria-label="Pasos de esta pieza">' +
      ks.map(function (k, i) { return '<li class="' + (i < j ? 'ya' : i === j ? 'on' : '') + '"' + (i === j ? ' aria-current="step"' : '') + ' aria-label="' + NOM[k] + '">' + (i + 1) + '</li>'; }).join('') + '</ol><h2>' + (j + 1) + ' · ' + NOM[s.k] + '</h2>';
  }
  function califica(m) {
    return '<p class="fl-ins fl-como">¿Cómo te salió?</p><div class="fl-fila tres"><button type="button" class="fl-b" data-r="si">Me salió</button>' + (m === 'tres' ? '<button type="button" class="fl-b sec" data-r="casi">Casi</button>' : '') + '<button type="button" class="fl-b sec" data-r="no">Todavía no</button></div>';
  }
  function fila() { return '<div class="fl-fila">' + [].slice.call(arguments).join('') + '</div>'; }
  function pClase() {
    var s = C.S[C.i], p = s.p, n = nb(p), h = cabeza(s), SIG = bt('sig', 'Siguiente ➜');
    if (s.k === 'conoce' && n < 2) return h + '<p class="fl-ins">Óyela y repítela en voz alta tres veces.</p>' + frase(p) + fila(OTRA, SIG);
    if (s.k === 'conoce') return h + '<p class="fl-ins">Óyela completa. Después toca cada parte para oírla sola.</p>' + (p.r ? desglosada(p) : frase(p)) + fila(bt('otra', '🔊 Oírla completa', 'sec')) + '<div class="fl-partes">' +
      p.b.map(function (x, i) { return '<button type="button" class="fl-parte" data-i="' + i + '"><b class="fl-n">' + (i + 1) + '</b>' + tx(x[0], x[1], x[3] ? '<span class="fl-lit">(lit. ' + E(x[3]) + ')</span>' : '') + '<span aria-hidden="true">🔊</span></button>'; }).join('') + '</div>' + fila(SIG);
    if (s.k === 'final') return h + '<p class="fl-ins">Oye y repite en voz alta. En cada vuelta se suma una parte.</p><div class="fl-cadena">' + p.b.map(function (x, i) { return trozo(x, i < s.sub ? 'ap' : i === s.sub ? 'nueva' : ''); }).join('') + '</div>' +
      '<p class="fl-pista">' + E(s.sub ? p.b.slice(s.sub).map(function (x) { return x[1]; }).join(' ') : p.e) + '</p><p class="fl-cuenta">Vuelta ' + (n - s.sub) + ' de ' + n + '</p>' + fila(OTRA, bt('sig', 'Ya la dije ➜'));
    if (s.k === 'arma') return h + '<p class="fl-ins">Toca las partes en orden.</p><p class="fl-pista">' + E(p.e) + '</p><div class="fl-linea">' + (p.b.slice(0, puestos).map(function (x) { return trozo(x, 'ok'); }).join('') || '<span class="fl-vacio">Aquí se va armando</span>') + '</div><div class="fl-cadena">' +
      banco.filter(function (i) { return i >= puestos; }).map(function (i) { return '<button type="button" class="fl-ficha" data-i="' + i + '"><span class="gu fl-gc" lang="gu">' + E(p.b[i][0]) + '</span></button>'; }).join('') + '</div><p class="fl-cuenta" id="aviso" role="status">' + (puestos === n ? '¡Así es!' : '') + '</p>' + (puestos === n ? fila(OTRA, SIG) : '');
    if (s.k === 'borra') return h + '<p class="fl-ins">Dila completa en voz alta, también lo que no se ve.</p><div class="fl-cadena">' + p.b.map(function (x, i) { var o = oculto(i, s.sub, n); return o && !visto ? '<span class="fl-tz hueco"><span class="fl-es">' + E(x[1]) + '</span></span>' : trozo(x, o ? 'ok' : ''); }).join('') + '</div><p class="fl-cuenta">Ronda ' + (s.sub + 1) + ' de 2</p>' +
      (visto ? fila(OTRA, SIG) : fila(bt('comp', 'Ya la dije: comprobar')));
    h += '<p class="fl-ins">Sin mirar: dila en voz alta.</p><p class="fl-pista"' + (visto ? '' : ' data-idea="' + E(p.g) + '"') + '>' + E(p.e) + '</p>';   // la pista en imágenes (en_imagenes.js), solo mientras no se ve la respuesta
    if (!visto) return h + fila(bt('comp', 'Ya la dije: comprobar'));
    return h + frase(p) + (s.modo === 'uno' || s.modo === 'relampago' ? fila(OTRA, SIG) : fila(OTRA) + califica(s.modo));
  }
  function pFin() {
    var P = C.P, bien = P.filter(function (p) { return C.res[p.i] === 'si'; }).length, una = P.length === 1, sig = siguiente(P);
    return '<span class="badge">⚡ Lección flash</span><h1>' + (C.repaso ? '¡Repaso terminado!' : una ? '¡Ya es tuya!' : '¡Mini clase terminada!') + '</h1>' + (una && !C.repaso ? '' : '<p class="sub">Te salieron ' + bien + ' de ' + P.length + ' a la primera.</p>') + (una ? frase(P[0]) : '<div class="fl-lista">' + P.map(function (p) {
      return '<div class="fl-fila-pz"><div class="fl-elige quieta"><b class="fl-s ' + (C.res[p.i] === 'si' ? 'bien' : '') + '" aria-label="' + (C.res[p.i] === 'si' ? 'Te salió' : 'Por repasar') + '">' + (C.res[p.i] === 'si' ? '✓' : '↻') + '</b>' + tx(p.g, p.e) + '</div><button type="button" class="fl-oye" data-i="' + p.i + '" aria-label="Oír: ' + E(p.e) + '">🔊</button></div>'; }).join('') + '</div>') +
      '<p class="fl-ins">Para que no se te ' + (una ? 'vaya, dila' : 'vayan, dilas') + ' otra vez esta noche y mañana al despertar. Aquí te esperan en «Repasar».</p>' + (sig >= 0 ? fila('<button type="button" class="fl-b" data-c="' + sig + '">Sigue: ' + E(nombre(LISTA.c[sig])) + ' ➜</button>') : '') + fila(bt('otra-clase', LISTA ? 'Ver las clases' : una ? 'Escoger otras' : 'Otra mini clase', sig >= 0 ? 'sec' : ''), bt('repetir', una ? 'Repetirla' : 'Repetir la ronda', 'sec'));
  }

  /* ---------- las clases ya armadas: el tip y las tarjetas de la semana ---------- */
  function abreLista() {
    var L = LISTAS[CUAL] || previos().filter(function (x) { return 'tip-' + x.id === CUAL; })[0]; if (!L || !L.c) return null; var c = UNA ? L.c.filter(function (x) { return x.i === UNA; }) : [];
    return c.length ? { t: c[0].n, s: 'Tarjetas de la semana, en clases cortas.', c: c, sola: true } : L;
  }
  function previos() { return LISTAS.antes || []; }   // los tips de otras semanas (Rubén, 31-dic, 14:40: «¿se suman a la colección y no se pierden con el nuevo tip de la siguiente semana?»): ?lista=tip-2026-12-28
  function piezas(c) { return c.p.map(function (i) { return POR[i]; }).filter(Boolean); }
  function nombre(c, toda) { return c.s ? (LISTA.sola && !toda ? '' : c.n + ' · ') + c.s : c.n; }
  function dichas(c) { return piezas(c).filter(function (p) { return p.ya; }).length; }
  function claseDe(P) { var L = LISTA ? LISTA.c : []; for (var i = 0; i < L.length; i++) if (P.every(function (p) { return L[i].p.indexOf(p.i) >= 0; })) return i; return -1; }
  function siguiente(P) {   // la que sigue sin terminar, desde la que acaba de hacer
    var L = LISTA ? LISTA.c : [], k = claseDe(P); marcaYa(); for (var j = 1; j < L.length; j++) { var i = (k + j) % L.length; if (dichas(L[i]) < piezas(L[i]).length) return i; } return -1;
  }
  function botonClase(c, i) {
    var P = piezas(c), n = dichas(c), pal = P.filter(function (p) { return p.t === 'p'; }).length, fr = P.length - pal, L = [];
    if (pal) L.push(pal + (pal === 1 ? ' palabra' : ' palabras')); if (fr) L.push(fr + (fr === 1 ? ' frase' : ' frases'));
    return '<button type="button" class="fl-elige fl-clase" data-c="' + i + '"><b class="fl-s ' + (n === P.length ? 'bien' : '') + '" aria-hidden="true">' + (n === P.length ? '✓' : c.s ? '▶' : i + 1) + '</b><span class="fl-tx"><b>' + E(c.s || c.n) + '</b><small>' + L.join(' y ') + ' · unos ' + minutos(P) + ' min' + (n ? ' · ' + (n === P.length ? 'ya las practicaste' : 'llevas ' + n + ' de ' + P.length) : '') + '</small></span><span aria-hidden="true">›</span></button>';
  }
  function pLista() {
    var pend = pendientes(), medio = C && !C.fin ? C : recupera(), antes = '', h = '<span class="badge">⚡ Lección flash</span><h1>' + E(LISTA.t) + '</h1><p class="sub">' + E(LISTA.s) + '</p>';
    if (medio && medio.i > 0 && medio.P.every(function (p) { return enLista(p.i); })) { var k = claseDe(medio.P); h += '<button type="button" class="fl-aviso" id="seguir"><b>▶ Seguir tu clase</b><span>' + (medio.repaso || k < 0 ? 'Repaso' : E(nombre(LISTA.c[k]))) + ' · vas por el ' + Math.round(100 * medio.i / medio.S.length) + ' %</span></button>'; }
    if (pend.length) h += '<button type="button" class="fl-aviso" id="repasar"><b>🔁 Repasar lo que ya practicaste</b><span>' + (pend.length === 1 ? 'Te espera 1 pieza' : 'Te esperan ' + pend.length + ' piezas' + (pend.length > MAX ? '; van de ' + MAX + ' en ' + MAX : '')) + '</span></button>';
    h += '<div class="fl-clases">' + LISTA.c.map(function (c, i) { var t = c.s && !LISTA.sola && c.i !== antes ? '<h2>' + E(c.n) + '</h2>' : ''; antes = c.i; return t + botonClase(c, i); }).join('') + '</div>';
    if (/^tip/.test(CUAL)) { var otros = previos().filter(function (x) { return 'tip-' + x.id !== CUAL; }).map(function (x) { return ['tip-' + x.id, x.d]; }); if (CUAL !== 'tip' && LISTAS.tip) otros.unshift(['tip', 'El de esta semana']);
      if (otros.length) h += '<h2>' + (CUAL === 'tip' ? 'Semanas anteriores' : 'Otras semanas') + '</h2>' + otros.map(function (x) { return '<a class="fl-b sec fl-otra" href="flash.html?lista=' + E(x[0]) + '">' + E(x[1]) + '</a>'; }).join(''); }
    return h + fila(LISTA.sola ? '<a class="fl-b sec" href="flash.html?lista=' + E(CUAL) + '">Ver todas las tarjetas</a>' : '<a class="fl-b sec" href="flash.html">Escoger otras palabras y frases</a>');
  }
  function hechas() {   // en la pantalla de escoger, la entrada a las clases ya armadas
    var L = [['tip', '📖 El tip de la semana'], ['semana', '🗓️ Las tarjetas de la semana']].filter(function (x) { return LISTAS[x[0]]; });
    return L.length ? '<p class="fl-ins fl-hechas">Clases ya armadas:</p><div class="fl-fila tres">' + L.map(function (x) { return '<a class="fl-b sec" href="flash.html?lista=' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div>' : '';
  }

  /* ---------- escoger ---------- */
  var CON_M = /[\u0300-\u036f]/g;
  function norm(s) { return String(s).toLowerCase().normalize('NFKD').replace(CON_M, '').replace(/[\u200c\u200d]/g, '').replace(/[^a-z0-9\u0a80-\u0aff ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  /* por cómo suena: vale escribirlo a la española (llivan, bajen) o a la inglesa (jivan, bahen), con o sin las haches (dhanyavad, daniavad) */
  function liso(s) { return s.replace(/([bcdgkpst])h+/g, '$1').replace(/w/g, 'v').replace(/aa+/g, 'a').replace(/ee+/g, 'i').replace(/oo+/g, 'u').replace(/y/g, 'i'); }
  function espanola(s) { return liso(s).replace(/ll/g, '1').replace(/j/g, 'h'); }
  function inglesa(s) { return liso(s).replace(/j/g, '1'); }
  function pajar(p) { if (!p.x) p.x = [' ' + norm(p.e) + ' | ' + norm(p.g) + ' ', ' ' + espanola(norm(R ? R(p.g) : '')) + ' ']; return p.x; }
  function parecido(x, w) { return x.indexOf(' ' + w + ' ') >= 0 ? 3 : x.indexOf(' ' + w) >= 0 ? 2 : w.length > 2 && x.indexOf(w) >= 0 ? 1 : 0; }   // palabra completa · comienzo · en medio
  function puntos(p, W) {   // 0: no está
    var x = pajar(p), t = 0;
    for (var i = 0; i < W.length; i++) { var w = W[i], k = Math.max(parecido(x[0], w), parecido(x[1], espanola(w)), parecido(x[1], inglesa(w))); if (!k) return 0; t += k; }
    return t;
  }
  function esMia(p) { return !!(HL && p.l && HL.valor() && HL.valor() !== '0' && HL.indice(p.l) >= 0 && HL.indice(p.l) <= HL.indice(HL.valor())); }
  function deAhi(p) { return !de || (de === 'mias' ? esMia(p) : de === 'ya' ? p.ya : FU[p.d].indexOf(de) === 0); }
  function filtra(t) {
    var W = norm(q).split(' ').filter(Boolean), L = PZ.filter(function (p) { return p.t === t && deAhi(p); }); if (!W.length) return L;
    return L.map(function (p, i) { return { p: p, k: puntos(p, W), i: i }; }).filter(function (o) { return o.k; }).sort(function (a, b) { return b.k - a.k || a.p.g.length - b.p.g.length || a.i - b.i; }).map(function (o) { return o.p; });
  }
  function origenes() {
    var L = []; FU.forEach(function (f) { var a = f.split(' · '), v = a[0] === 'Lecciones' ? 'Lecciones' : f, t = a[0] === 'Lecciones' ? 'Palabras y frases de las lecciones' : a[1] || a[0], M = { 'Diálogos maestros': 1, 'Palabras comunes': 1 }[a[0]]; if (!L.some(function (x) { return x[0] === v; })) L.push([v, M ? a[0] + ': ' + (/^(Dios|Jesús)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1)) : t]); });
    if (HL && HL.valor() && HL.valor() !== '0') L.unshift(['mias', '⭐ De mis lecciones, hasta la ' + HL.valor()]);
    if (PZ.some(function (p) { return p.ya; })) L.unshift(['ya', '🔁 Las que ya practiqué']);
    return L;
  }
  function pEscoge() {
    var pend = pendientes(), medio = C && !C.fin ? C : recupera(), h = '<span class="badge">⚡ Lección flash</span><h1>Tú escoges. Yo armo la clase.</h1><p class="sub">Marca hasta ' + MAX + ' palabras, frases u oraciones que quieras decir de memoria.</p>';
    if (medio && medio.i > 0) h += '<button type="button" class="fl-aviso" id="seguir"><b>▶ Seguir tu clase</b><span>' + (medio.P.length === 1 ? E(medio.P[0].e) : medio.P.length + ' piezas') + ' · vas por el ' + Math.round(100 * medio.i / medio.S.length) + ' %</span></button>';
    if (pend.length) h += '<button type="button" class="fl-aviso" id="repasar"><b>🔁 Repasar lo que ya practicaste</b><span>' + (pend.length === 1 ? 'Te espera 1 pieza' : 'Te esperan ' + pend.length + ' piezas' + (pend.length > MAX ? '; van de ' + MAX + ' en ' + MAX : '')) + '</span></button>';
    return h + hechas() + '<input type="search" id="busca" autocomplete="off" aria-label="Buscar en español o por cómo suena" placeholder="Buscar: gracias, biblia, prem…"><select id="de" aria-label="De dónde"><option value="">De toda la app</option>' +
      origenes().map(function (o) { return '<option value="' + E(o[0]) + '">' + E(o[1]) + '</option>'; }).join('') + '</select><div class="fl-tabs" id="tabs"></div><div class="fl-lista" id="lista"></div><div class="fl-bandeja" id="bandeja"></div>';
  }
  function item(p) {
    var on = sel.indexOf(p.i) >= 0, lleno = sel.length >= MAX;
    return '<div class="fl-item" data-item="' + p.i + '"><div class="fl-fila-pz' + (on ? ' on' : '') + '"><button type="button" class="fl-elige" data-i="' + p.i + '" aria-pressed="' + on + '"' + (lleno && !on ? ' disabled' : '') + '><b class="fl-s" aria-hidden="true">' + (on ? '✓' : '+') + '</b>' +
      tx(p.g, p.e, '<small>' + E(FU[p.d]) + (p.ya ? ' · ya la practicaste' : '') + '</small>') + '</button><button type="button" class="fl-oye" data-i="' + p.i + '" aria-label="Oír: ' + E(p.e) + '">🔊</button></div><div class="fl-sus">' + sus(p) + '</div></div>';
  }
  function sus(p) {
    if (sel.indexOf(p.i) < 0 || !p.w) return ''; var L = p.w.filter(function (i) { return POR[i] && sel.indexOf(i) < 0; }); if (!L.length) return '';
    return 'Sus palabras: ' + L.map(function (i) { return '<button type="button" class="fl-mas" data-i="' + i + '"' + (sel.length >= MAX ? ' disabled' : '') + '>+ <span class="gu fl-gc" lang="gu">' + E(POR[i].g) + '</span> · ' + E(POR[i].e) + '</button>'; }).join('');
  }
  function lista() {
    var L = filtra(tab); $('#lista').innerHTML = L.length ? L.slice(0, muestro).map(item).join('') + (L.length > muestro ? bt('mas', 'Ver más (' + (L.length - muestro) + ')', 'sec') : '') :
      '<p class="fl-nada">' + (['p', 'f', 'o'].some(function (t) { return t !== tab && filtra(t).length; }) ? 'Aquí no hay nada con esas letras. Mira en las otras pestañas.' : 'No encontré nada. Prueba con otra palabra, en español o como suena.') + '</p>';
    $('#tabs').innerHTML = [['p', 'Palabras'], ['f', 'Frases'], ['o', 'Oraciones']].map(function (t) { return '<button type="button" data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '" aria-pressed="' + (tab === t[0]) + '"><b>' + t[1] + '</b><small>' + filtra(t[0]).length + '</small></button>'; }).join('');
    bandeja();
  }
  function bandeja() {
    var n = sel.length; $('#bandeja').innerHTML = '<span role="status">' + (n ? n + (n === 1 ? ' pieza' : ' piezas') + ' · unos ' + minutos(sel.map(function (i) { return POR[i]; })) + ' min' + (n >= MAX ? ' · es el máximo' : '') : 'Todavía no escoges nada') + '</span><button type="button" class="fl-b" id="armar"' + (n ? '' : ' disabled') + '>Armar mi clase ➜</button>';
  }
  function retoca() {   // al marcar, se cambia cada fila en su lugar: la lista no salta
    var lleno = sel.length >= MAX;
    [].forEach.call(app.querySelectorAll('.fl-item'), function (d) {
      var i = d.dataset.item, on = sel.indexOf(i) >= 0, b = d.querySelector('.fl-elige'), s = d.querySelector('.fl-sus'), h = sus(POR[i]);
      d.firstChild.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = lleno && !on; b.querySelector('.fl-s').textContent = on ? '✓' : '+'; if (h || s.firstChild) s.innerHTML = h;
    }); bandeja();
  }
  function pPlan() {
    var P = ordena(sel.map(function (i) { return POR[i]; })), v = P.length > 1;
    var k = claseDe(P); return '<span class="badge">⚡ Lección flash</span><h1>' + (k < 0 ? 'Tu mini clase' : E(nombre(LISTA.c[k], true))) + '</h1><p class="sub">' + (v ? P.length + ' piezas · unos ' + minutos(P) + ' minutos. Va de lo pequeño a lo grande, con repasos relámpago en el camino y una ronda final con todas.' : '1 pieza · ' + (minutos(P) === 1 ? '1 minuto.' : 'unos ' + minutos(P) + ' minutos.')) + '</p><ol class="fl-plan">' +
      P.map(function (p) { return '<li>' + tx(p.g, p.e, '<small>' + TIPO[p.t] + ' · ' + pasosNom(p).length + ' pasos</small>') + '<button type="button" class="fl-quita" data-i="' + p.i + '" aria-label="Quitar: ' + E(p.e) + '">✕</button></li>'; }).join('') + '</ol><p class="fl-ins">Hazla en voz alta.</p>' + fila(bt('empezar', '▶ Empezar'));
  }

  /* ---------- por dónde va (cada pantalla es una vuelta del botón «Atrás») ---------- */
  function ruta() {
    var h = location.hash.slice(1); calla(); D.title = '⚡ Lección flash · Piensa en Gujarati';
    if (h === 'clase' && (!C || C.fin)) C = recupera();
    if (h === 'plan' && !sel.length || h === 'clase' && !C || h === 'fin' && !(C && C.fin)) { history.replaceState(null, '', location.pathname + location.search); h = ''; }
    app.dataset.v = h || 'escoge';
    if (h === 'clase') return entra();
    if (h === 'plan') app.innerHTML = pPlan(); else if (h === 'fin') app.innerHTML = pFin(); else if (LISTA) { marcaYa(); app.innerHTML = pLista(); } else { marcaYa(); app.innerHTML = pEscoge(); $('#busca').value = q; $('#de').value = de; if ($('#de').value !== de) de = $('#de').value = ''; muestro = TANDA; lista(); }
    arriba();
  }
  function marcaYa() { var e = SRS ? SRS.cargar(SET) : {}; PZ.forEach(function (p) { p.ya = !!(e[p.i] && e[p.i].nivel >= 0); }); }

  var pausa = 0;
  app.addEventListener('input', function (ev) { if (ev.target.id !== 'busca') return; q = ev.target.value; clearTimeout(pausa); pausa = setTimeout(function () { if (!$('#lista')) return; muestro = TANDA; if (q.trim() && !filtra(tab).length) { var o = ['p', 'f', 'o'].filter(function (t) { return filtra(t).length; }); if (o.length) tab = o[0]; } lista(); }, 160); });
  app.addEventListener('change', function (ev) { if (ev.target.id !== 'de') return; de = ev.target.value; muestro = TANDA; if (!filtra(tab).length) { var o = ['p', 'f', 'o'].filter(function (t) { return filtra(t).length; }); if (o.length) tab = o[0]; } lista(); });
  app.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; var id = b.id, i = b.dataset.i, k;
    if (b.dataset.c) { sel = piezas(LISTA.c[+b.dataset.c]).map(function (p) { return p.i; }); location.hash = 'plan'; return; }
    if (b.classList.contains('fl-oye')) { suena([POR[i].a], function () { b.classList.remove('sonando'); }); b.classList.add('sonando'); return; }
    if (b.classList.contains('fl-elige') || b.classList.contains('fl-mas')) { k = sel.indexOf(i); if (k >= 0) sel.splice(k, 1); else if (sel.length < MAX) sel.push(i); retoca(); return; }
    if (b.classList.contains('fl-quita')) { sel.splice(sel.indexOf(i), 1); if (sel.length) app.innerHTML = pPlan(); else history.back(); return; }
    if (b.dataset.tab) { tab = b.dataset.tab; muestro = TANDA; lista(); return; }
    if (id === 'mas') { muestro += TANDA; lista(); return; }
    if (id === 'armar') { location.hash = 'plan'; return; }
    if (id === 'empezar') { var P = ordena(sel.map(function (x) { return POR[x]; })); nueva(P, armar(P)); return; }
    if (id === 'seguir') { if (!C || C.fin) C = recupera(); if (C) location.hash = 'clase'; return; }
    if (id === 'repasar') { var Q = pendientes().slice(0, MAX); if (Q.length) nueva(Q, ronda(Q), true); return; }
    if (id === 'otra-clase') { sel = []; location.hash = ''; return; }
    if (id === 'repetir') { nueva(C.P, C.P.length === 1 && !C.repaso ? armar(C.P) : ronda(C.P), C.repaso); return; }
    if (app.dataset.v !== 'clase' || !C) return; var s = C.S[C.i], p = s.p, n = nb(p);
    if (id === 'otra') { suena(s.k === 'final' ? desde(p, s.sub) : [p.a]); return; }
    if (b.classList.contains('fl-parte')) { suena([p.b[+i][2]], function () { b.classList.remove('sonando'); }); b.classList.add('sonando'); return; }
    if (b.classList.contains('fl-ficha')) {
      if (+i !== puestos) { b.classList.remove('mal'); void b.offsetWidth; b.classList.add('mal'); $('#aviso').textContent = 'Esa va después.'; return; }
      puestos++; app.innerHTML = pClase(); suena(puestos === n ? [p.b[+i][2], p.a] : [p.b[+i][2]]); return;
    }
    if (id === 'lupa') {   // solo cambia la tarjeta: la voz no se corta
      seVe = !seVe; try { localStorage.setItem('flash_desglose', seVe ? '1' : '0'); } catch (e) {} $('.fl-frase').classList.toggle('des', seVe); b.textContent = lupa(); return;
    }
    if (id === 'comp') { visto = true; app.innerHTML = pClase(); suena([p.a]); return; }
    if (id === 'sig') { avanza(); return; }
    var r = b.dataset.r; if (!r) return; apunta(p, r === 'si');
    if (s.modo === 'ronda') { if (r !== 'si' && !C.rep[p.i]) { C.rep[p.i] = 1; C.S.push({ k: 'dila', p: p, modo: 'ronda', otra: 1 }); } avanza(); }
    else if (r === 'si') avanza(); else vuelve(n < 2 ? 'conoce' : r === 'casi' ? 'borra' : 'final');
  });
  window.addEventListener('hashchange', ruta);

  var listas = fetch('data/flash/listas.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return {}; });   // sin ellas, la pantalla de escoger, como siempre
  Promise.all([fetch('data/flash/piezas.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }), listas]).then(function (x) {
    var d = x[0]; LISTAS = x[1];
    var hombre = leer('tarjetas_voz') === 'h';   // el que oye las tarjetas con voz de hombre, también aquí
    FU = d.fuentes; PZ = d.piezas; PZ.forEach(function (p) { if (hombre && p.h) { p.a = p.h.a; p.g = p.h.g || p.g; p.e = p.h.e || p.e; p.b = p.h.b || p.b; p.r = p.h.r || p.r; } POR[p.i] = p; }); LISTA = abreLista(); ruta();
  }).catch(function () { app.innerHTML = '<p class="cargando">No se pudo abrir la lección flash. Revisa tu conexión y vuelve a entrar.</p>'; });
})();
