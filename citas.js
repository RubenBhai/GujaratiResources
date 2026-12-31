/* citas.js · «📖 Citas de la Biblia» (Claude, Opus 5.6, 30-dic-2026). Rubén, 21:22: «podemos simular cita de la biblia: 1 Corintios Capítulo 1 versículo 2 al 5; Gálatas primer capítulo octavo versículo»;
   21:25: «Puedes hacer una herramienta que entrene reconocer citas de la Biblia cuando el discursante lo dice».
   Datos: data/citas/citas.json (recursos/citas/construir_citas.py): los 66 libros con sus versículos por capítulo, cómo se dice cada número y las citas dichas como en un discurso.
   La voz: audios/citas/ (manan, hombre adulto; las frases del nivel 4, cuatro voces). Una cita se arma con sus trozos (libro + capítulo + versículo) y se une aquí en un solo audio.
   (nada)   escoger      #oye   reconocerla: ocho citas      #dila   decirla      #arma   armar la propia      #fin   el resultado
   Niveles de «Reconócela»: 1 solo el libro · 2 libro y capítulo · 3 la cita completa · 4 como en un discurso (una frase entera, sin pausas entre las partes).
   Guarda: citas_mejor {nivel: aciertos a la primera}. El «suena como» y 🐢 los pone suena.js. */
(function () {
  'use strict';
  var D = document, app = D.getElementById('app'), au = D.getElementById('player'), R = window.Romanizar, DT = null, LB = [], N = 8, C = null, ARMA = null;
  var NIV = [['Solo el libro', '¿Qué libro dijo?'], ['Libro y capítulo', '¿Qué libro y qué capítulo?'], ['La cita completa', '¿Qué cita dijo?'], ['Como en un discurso', '¿Qué cita dijo?']];
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function azar(n) { return Math.floor(Math.random() * n); }
  function mezcla(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = azar(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- cómo se dice ---------- */
  function orden(n, t) { return DT.irr[n] ? DT.irr[n] + t : DT.n[n - 1] + 'મ' + t; }   /* del 5 en adelante, el número y la misma terminación (Rubén); cambian del 1 al 4 y el 6 */
  function solo1(b) { return LB[b][3].length === 1; }   // Abdías, Filemón, 2 y 3 Juan, Judas: sin capítulo
  function trozos(q, hasta) {   // hasta: 1 libro · 2 capítulo · 3 todo
    var L = [{ g: LB[q.b][0], a: 'l' + ('0' + (q.b + 1)).slice(-2), n: 'El libro', p: .2 }];
    if (hasta > 1 && !solo1(q.b)) L.push({ g: orden(q.c, 'ો') + ' અધ્યાય', a: 'c' + q.c, n: 'El capítulo', p: .2 });
    if (hasta > 2 && q.v) { if (!q.w) L.push({ g: orden(q.v, 'ી') + ' કલમ', a: 'v' + q.v, n: 'El versículo' }); else { var y = q.w === q.v + 1; L.push({ g: DT.n[q.v - 1] + (y ? ' અને' : 'થી'), a: (y ? 'y' : 'd') + q.v, n: y ? 'El primero, y…' : 'Desde', p: .03, u: 1 }, { g: DT.n[q.w - 1] + ' કલમ', a: 'h' + q.w, n: 'Hasta' }); } }
    return L;
  }
  function gu(q, hasta) { var L = trozos(q, hasta || 3); return L.map(function (x, i) { return x.g + (i + 1 < L.length ? x.u ? ' ' : ', ' : ''); }).join(''); }
  function corta(q, hasta) { var s = LB[q.b][1]; if (hasta === 1) return s; if (hasta === 2 || !q.v) return s + (solo1(q.b) ? '' : ' ' + q.c); return s + ' ' + (solo1(q.b) ? '' : q.c + ':') + ver(q); }
  function ver(q) { return q.v + (!q.w ? '' : (q.w === q.v + 1 ? ', ' : '-') + q.w); }
  function larga(q) { return LB[q.b][1] + (solo1(q.b) ? '' : ', capítulo ' + q.c) + (!q.v ? '' : !q.w ? ', versículo ' + q.v : ', versículos ' + q.v + (q.w === q.v + 1 ? ' y ' : ' al ') + q.w); }
  function enlace(q) { var c = q.c || 1; return 'https://wol.jw.org/gu/wol/b/r73/lp-gu/nwt/' + (q.b + 1) + '/' + c + (q.v ? '#study=discover&v=' + (q.b + 1) + ':' + c + ':' + q.v : ''); }

  /* ---------- la voz: los trozos de una cita, unidos en un solo audio (así 🐢 y «otra vez» valen para toda) ---------- */
  var CX = null, BUF = {}, HECHO = {}, turno = 0, MUDO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  function cx() { if (!CX) { var A = window.AudioContext || window.webkitAudioContext; try { CX = new A({ sampleRate: 24000 }); } catch (e) { CX = new A(); } } return CX; }
  function trae(a) { return BUF[a] || (BUF[a] = fetch('audios/citas/' + a + '.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { var p = cx().decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }); }).catch(function (e) { delete BUF[a]; throw e; })); }
  function une(L) {
    var k = L.map(function (x) { return x.a; }).join('+'); if (HECHO[k]) return Promise.resolve(HECHO[k]);
    return Promise.all(L.map(function (x) { return trae(x.a); })).then(function (B) {
      var h = cx().sampleRate, n = 0, i; B.forEach(function (b, j) { n += b.length + (j + 1 < B.length ? Math.round(h * (L[j].p || 0)) : 0); });
      var v = new DataView(new ArrayBuffer(44 + n * 2)), o = 44; function s(p, t) { for (var j = 0; j < t.length; j++) v.setUint8(p + j, t.charCodeAt(j)); }
      s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, h, true); v.setUint32(28, h * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
      B.forEach(function (b, j) { var c = b.getChannelData(0); for (i = 0; i < c.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 32767, true); if (j + 1 < B.length) o += 2 * Math.round(h * (L[j].p || 0)); });
      return (HECHO[k] = URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' })));
    });
  }
  function avisa(t) { var a = D.getElementById('fl-voz'); if (!a) { if (!t) return; a = D.createElement('p'); a.id = 'fl-voz'; a.setAttribute('role', 'status'); D.body.appendChild(a); } a.textContent = t; a.hidden = !t; }
  function toca(u) { au.src = u; var x = au.play(); if (x && x.catch) x.catch(function () {}); }
  function suena(L) { var t = ++turno; avisa(''); if (typeof L === 'string') return toca('audios/citas/' + L + '.mp3'); une(L).then(function (u) { if (t === turno) toca(u); }).catch(function () { if (t === turno) avisa('No se pudo cargar la voz. Revisa tu conexión y toca 🔊.'); }); }
  function calla() { turno++; try { au.pause(); } catch (e) {} avisa(''); }
  function despierta() { try { au.src = MUDO; var x = au.play(); if (x && x.catch) x.catch(function () {}); if (cx().state === 'suspended') cx().resume(); } catch (e) {} }   // en el iPhone, el primer sonido tiene que salir del toque
  au.addEventListener('error', function () { if (/audios\//.test(au.getAttribute('src') || '')) avisa('No se pudo cargar la voz. Revisa tu conexión y toca 🔊.'); });

  /* ---------- inventar citas ---------- */
  function deK(k) { return { b: k[0], c: k[1], v: k[2], w: k[3], f: k[4], a: k[5] }; }
  function inventa() {
    var b = azar(66), V = LB[b][3], c = 1 + azar(V.length), m = V[c - 1], v = 1 + azar(m), w = 0;
    if (v < DT.max2 && v < m && Math.random() < .4) w = Math.min(m, DT.max2, v + (Math.random() < .5 ? 1 : 2 + azar(4)));
    return { b: b, c: c, v: v, w: w };
  }
  function lista(nivel) {
    var K = mezcla(DT.k).map(deK), L = [], ya = {}, i = 0; if (nivel === 4) return K.slice(0, N);
    while (L.length < N) { var q = L.length % 2 ? inventa() : K[i++]; if (nivel === 2 && solo1(q.b) || ya[q.b]) continue; ya[q.b] = 1; L.push({ b: q.b, c: q.c, v: q.v, w: q.w }); }
    return mezcla(L);
  }
  function lejos(a, b) { var v = [], i, j; for (j = 0; j <= b.length; j++) v[j] = j; for (i = 1; i <= a.length; i++) { var x = v[0]; v[0] = i; for (j = 1; j <= b.length; j++) { var y = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, x + (a[i - 1] === b[j - 1] ? 0 : 1)); x = y; } } return v[b.length]; }
  function opLibros(b) {   // dos que suenan parecido y una al azar
    var s = LB[b][0], L = LB.map(function (x, i) { return { i: i, d: lejos(s, x[0]) / Math.max(s.length, x[0].length) + Math.random() * .25 }; }).filter(function (x) { return x.i !== b; }).sort(function (x, y) { return x.d - y.d; });
    return mezcla([b, L[0].i, L[1].i, L[2 + azar(L.length - 2)].i]);
  }
  function opNum(n, max) {   // los que se confunden: el de al lado, el de otra decena, el de cifras al revés
    var L = mezcla([n + 1, n - 1, n + 10, n - 10, n + 20, n < 10 ? n + 10 : 0, n > 9 && n < 100 ? +String(n).split('').reverse().join('') : 0]), o = [n], tope = Math.max(max, 4), i;
    L.concat(mezcla(Array.apply(null, { length: tope }).map(function (_, k) { return k + 1; }))).forEach(function (x) { if (o.length < 4 && x > 0 && x <= tope && o.indexOf(x) < 0) o.push(x); });
    return o.sort(function (a, b) { return a - b; });
  }
  function opVer(q) {
    var m = LB[q.b][3][q.c - 1]; if (!q.w) return opNum(q.v, m).map(function (x) { return { v: x, w: 0 }; });
    var d = q.w - q.v, o = [{ v: q.v, w: q.w }], s = {}; s[ver(q)] = 1;
    mezcla([[q.v, q.w + 1], [q.v, q.w - 1], [q.v + 1, q.w], [q.v - 1, q.w], [q.v + 10, q.w + 10], [q.v - 10, q.w - 10], [q.v + 1, q.w + 1], [q.v + 2, q.w + 2], [q.v + 2, q.w + 3]]).forEach(function (x) { var y = { v: x[0], w: x[1] }; if (o.length < 4 && y.v > 0 && y.w > y.v && y.w <= Math.max(m, 8) && !s[ver(y)]) { s[ver(y)] = 1; o.push(y); } });
    return o.sort(function (a, b) { return a.v - b.v || a.w - b.w; });
  }

  /* ---------- pantallas ---------- */
  function mejor() { try { return JSON.parse(leer('citas_mejor') || '{}') || {}; } catch (e) { return {}; } }
  function boton(d, i, t, s, g) { return '<button type="button" class="mi-modo' + (g ? ' gran' : '') + '" ' + d + '><i aria-hidden="true">' + i + '</i><span><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></button>'; }
  function pInicio() {
    var m = mejor(), sig = [1, 2, 3, 4].filter(function (n) { return (m[n] || 0) < 6; })[0] || 4;
    app.innerHTML = '<span class="badge">📖 Citas de la Biblia</span><h1>¿Qué cita dijo?</h1><p class="sub">Oye al discursante y encuentra el libro, el capítulo y el versículo.</p><h2 class="ci-h">Reconócela</h2><div class="mi-modos">' +
      NIV.map(function (x, i) { var n = i + 1; return boton('data-niv="' + n + '"', ['1️⃣', '2️⃣', '3️⃣', '4️⃣'][i], x[0], m[n] ? 'Tu mejor: ' + m[n] + ' de ' + N + ' a la primera' + (m[n] === N ? ' ⭐' : '') : '', n === sig); }).join('') +
      '</div><h2 class="ci-h">Ahora tú</h2><div class="mi-modos">' + boton('data-ir="dila"', '🗣️', 'Dila', 'Ves la cita y la dices en gujarati') + boton('data-ir="arma"', '🔎', 'Arma tu cita', 'Escoges cualquiera y la oyes') + '</div>';
  }
  function avance() { return '<div class="fl-avance" role="img" aria-label="Cita ' + (C.i + 1) + ' de ' + C.L.length + '"><i style="width:' + Math.round(100 * C.i / C.L.length) + '%"></i></div>'; }
  function vozDe(q) { return q.a || trozos(q, C && C.niv && C.niv < 3 ? C.niv : 3); }
  function empieza(niv, L) { despierta(); C = { niv: niv, L: L || lista(niv || 3), i: 0, bien: 0, mal: [], f: { b: 0, c: 0, v: 0 } }; var h = niv ? 'oye' : 'dila'; if (location.hash === '#' + h) ruta(); else location.hash = h; }
  function pOye() {
    var q = C.L[C.i], n = C.niv; C.p = { b: { o: opLibros(q.b), ok: q.b } }; C.fallo = 0; C.visto = 0;
    if (n > 1 && !solo1(q.b)) C.p.c = { o: opNum(q.c, LB[q.b][3].length), ok: q.c };
    if (n > 2) C.p.v = { o: opVer(q), ok: ver(q) };
    var B = [['b', 'El libro', function (x) { return LB[x][1]; }], ['c', 'El capítulo', String], ['v', q.w ? 'Los versículos' : 'El versículo', ver]];
    app.innerHTML = avance() + '<h2 class="mi-pide" id="dice" role="status">👂 ' + NIV[n - 1][1] + '</h2><button type="button" class="mi-oye" id="oir">🔊 Oír otra vez</button><div id="ci-res"></div>' +
      B.filter(function (x) { return C.p[x[0]]; }).map(function (x) { return '<div class="ci-g" data-g="' + x[0] + '"><h3>' + x[1] + '</h3><div class="ci-ops' + (x[0] === 'b' ? ' dos' : '') + '">' + C.p[x[0]].o.map(function (o, i) { return '<button type="button" class="ci-op" data-p="' + x[0] + '" data-o="' + i + '">' + E(x[2](o)) + '</button>'; }).join('') + '</div></div>'; }).join('') +
      '<button type="button" class="fl-lupa" id="verla">👀 Ver lo que dijo</button>';
    arriba(); suena(vozDe(q)); var z = C.L[C.i + 1]; if (z && !z.a) une(vozDe(z)).catch(function () {});
  }
  function vale(k, o) { return k === 'v' ? ver(o) : o; }
  function escoge(b) {
    var k = b.dataset.p, P = C.p[k], o = P.o[+b.dataset.o], ok = vale(k, o) === P.ok; if (P.ya) return;
    if (!ok) { b.classList.add('no'); b.disabled = true; if (!P.mal) { P.mal = 1; C.f[k]++; C.fallo = 1; } dice('Ese no. Óyela otra vez.', 'mal'); return suena(vozDe(C.L[C.i])); }
    P.ya = 1; [].forEach.call(b.parentNode.children, function (x) { x.disabled = true; x.classList.add(x === b ? 'si' : 'fuera'); });
    if (Object.keys(C.p).every(function (x) { return C.p[x].ya; })) resuelta(); else dice('✓ Bien. Falta lo demás.', 'bien');
  }
  function dice(t, c) { var d = D.getElementById('dice'); d.textContent = t; d.className = 'mi-pide ' + c; }
  function tarjeta(q, hasta, frase) { return '<div class="fl-frase una"><p class="gu fl-gu" lang="gu">' + E(frase || gu(q, hasta)) + '</p><p class="fl-es">' + E(corta(q, hasta)) + '</p></div>'; }
  function resuelta() {
    var q = C.L[C.i], bien = !C.fallo && !C.visto; if (bien) C.bien++; else C.mal.push(q);
    dice(bien ? '✓ ¡Eso es!' : '✓ Esa era.', 'bien'); var h = Math.min(C.niv, 3); D.getElementById('ci-res').innerHTML = tarjeta(q, h, q.f); [].forEach.call(app.querySelectorAll('.ci-g, #verla, #oir'), function (x) { x.remove(); });
    app.insertAdjacentHTML('beforeend', (h > 2 ? '<p class="ci-lee"><a href="' + E(enlace(q)) + '" target="_blank" rel="noopener">📖 Leerla en gujarati, en jw.org</a></p>' : '') + pie()); suena(vozDe(q)); arriba();
  }
  function pie() { return '<div class="fl-bandeja"><button type="button" class="fl-b sec mi-otra" id="oir" aria-label="Oír otra vez">🔊</button><button type="button" class="fl-b" id="sig">' + (C.i + 1 < C.L.length ? 'Siguiente →' : 'Terminar') + '</button></div>'; }
  function pDila() {
    var q = C.L[C.i]; app.innerHTML = avance() + '<h2 class="mi-pide" id="dice" role="status">🗣️ Dila en voz alta en gujarati</h2><div class="ci-cita"><b>' + E(corta(q)) + '</b><span>' + E(larga(q)) + '</span></div><div id="ci-res"></div><div class="fl-fila" id="mi-fila"><button type="button" class="fl-b" id="comp">Ya la dije: comprobar</button></div>'; arriba(); une(vozDe(q)).catch(function () {});
  }
  function comprueba() { var q = C.L[C.i]; D.getElementById('ci-res').innerHTML = tarjeta(q, 3) + '<p class="fl-ins" style="text-align:center;margin:10px 0 0">¿La dijiste bien?</p>'; D.getElementById('mi-fila').innerHTML = '<button type="button" class="fl-b sec mi-otra" id="oir" aria-label="Oír otra vez">🔊</button><button type="button" class="fl-b sec" data-r="no">Todavía no</button><button type="button" class="fl-b" data-r="si">Sí</button>'; suena(vozDe(q)); }
  function avanza() { C.i++; if (C.i < C.L.length) return C.niv ? pOye() : pDila(); C.fin = 1; if (C.niv && !C.repite) { var m = mejor(); if (C.bien > (m[C.niv] || 0)) { m[C.niv] = C.bien; guardar('citas_mejor', JSON.stringify(m)); } } location.replace('#fin'); }
  function pFin() {
    var n = C.L.length, t = C.bien === n ? '¡Todas!' : C.bien >= n * .7 ? '¡Muy bien!' : 'Vas avanzando', f = C.f, x = [['b', 'los libros'], ['c', 'los capítulos'], ['v', 'los versículos']].sort(function (a, b) { return f[b[0]] - f[a[0]]; })[0];
    app.innerHTML = '<span class="badge">📖 Citas de la Biblia</span><h1>' + t + '</h1><p class="sub">' + C.bien + ' de ' + n + (C.niv ? ' a la primera.' : '.') + (C.niv > 1 && f[x[0]] > 1 ? ' Lo que más te costó: ' + x[1] + '.' : '') + '</p>' +
      (C.niv > 1 && f[x[0]] > 1 ? '<p class="ci-lee"><a href="busca.html?tema=' + (x[0] === 'b' ? 'los-libros-de-la-biblia">🔎 Oír los libros de la Biblia' : x[0] === 'c' ? 'los-ordinales">🔎 Oír los ordinales' : 'los-numeros-del-1-al-100">🔎 Oír los números') + '</a></p>' : '') +
      (C.mal.length ? '<h2 class="ci-h">Óyelas otra vez</h2><ul class="mi-lista">' + C.mal.map(function (q, i) { return '<li><span class="fl-tx"><span class="gu fl-gc" lang="gu">' + E(gu(q, Math.min(C.niv || 3, 3))) + '</span><span class="fl-es">' + E(corta(q, Math.min(C.niv || 3, 3))) + '</span></span><button type="button" class="fl-oye" data-mal="' + i + '" aria-label="Oír: ' + E(corta(q)) + '">🔊</button></li>'; }).join('') + '</ul>' : '') +
      '<div class="fl-fila">' + (C.niv && C.niv < 4 && C.bien >= n * .7 ? '<button type="button" class="fl-b" data-niv="' + (C.niv + 1) + '">Subir: ' + NIV[C.niv][0].toLowerCase() + '</button>' : '') + '<button type="button" class="fl-b' + (C.niv && C.niv < 4 && C.bien >= n * .7 ? ' sec' : '') + '" id="otra">Otras ocho</button>' + (C.mal.length ? '<button type="button" class="fl-b sec" id="solo-mal">Solo las que fallé</button>' : '') + '<button type="button" class="fl-b sec" id="cambiar">Cambiar</button></div>';
  }
  /* armar la propia */
  function ops(a, b, s, ex) { var h = ex || ''; for (var i = a; i <= b; i++) h += '<option' + (i === s ? ' selected' : '') + '>' + i + '</option>'; return h; }
  function pArma() {
    if (!ARMA) { try { ARMA = JSON.parse(leer('citas_arma') || 'null'); } catch (e) {} if (!ARMA || !LB[ARMA.b] || !LB[ARMA.b][3][ARMA.c - 1]) ARMA = { b: 47, c: 1, v: 8, w: 0 }; }
    var q = ARMA, V = LB[q.b][3], m = V[q.c - 1]; if (q.v > m) q.v = m; if (q.w <= q.v || q.w > m || q.w > DT.max2) q.w = 0;
    function g(d, h, t) { return '<optgroup label="' + t + '">' + LB.slice(d, h).map(function (x, i) { return '<option value="' + (d + i) + '"' + (d + i === q.b ? ' selected' : '') + '>' + E(x[1]) + '</option>'; }).join('') + '</optgroup>'; }
    app.innerHTML = '<span class="badge">📖 Citas de la Biblia</span><h1>Arma tu cita</h1><form id="ci-f" autocomplete="off"><label for="ci-t">Escríbela</label><input type="text" id="ci-t" enterkeyhint="done" autocapitalize="none" spellcheck="false" placeholder="Gál 1:8, 1 Cor 1:2-5…"></form>' +
      '<label for="ci-b">O escógela</label><select id="ci-b">' + g(0, 39, 'Escrituras Hebreas') + g(39, 66, 'Escrituras Griegas') + '</select><div class="ci-tres">' +
      (V.length > 1 ? '<div><label for="ci-c">Capítulo</label><select id="ci-c">' + ops(1, V.length, q.c) + '</select></div>' : '') + '<div><label for="ci-v">Versículo</label><select id="ci-v">' + ops(1, m, q.v, '<option value="0"' + (q.v ? '' : ' selected') + '>—</option>') + '</select></div><div><label for="ci-w">Hasta el</label><select id="ci-w"' + (!q.v || q.v >= Math.min(m, DT.max2) ? ' disabled' : '') + '>' + ops(q.v + 1, Math.min(m, DT.max2), q.w, '<option value="0">—</option>') + '</select></div></div>' +
      '<div id="ci-res">' + tarjeta(q, 3) + '</div><button type="button" class="fl-b ci-todo" id="oir">🔊 Oírla</button><p class="ci-lee"><a href="' + E(enlace(q)) + '" target="_blank" rel="noopener">📖 Leerla en gujarati, en jw.org</a></p><h2 class="ci-h">Por partes</h2><div class="fl-partes">' +
      trozos(q, 3).map(function (x, i) { return '<button type="button" class="fl-parte" data-tz="' + i + '"><span aria-hidden="true">🔊</span><span class="fl-tx"><small>' + x.n + '</small><span class="gu fl-gc" lang="gu">' + E(x.g) + '</span></span></button>'; }).join('') + '</div>';
    guardar('citas_arma', JSON.stringify(q)); une(trozos(q, 3)).catch(function () {});
  }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.]/g, '').replace(/\s+/g, ' ').trim(); }
  function entiende(t) {   // «Gál 1:8», «1 cor 1 2-5», «mateo 24 14», «judas 3»
    var m = /^([1-3]?\s*[a-zñ][a-zñ ]*?)\s*(\d+)?(?:\s*[:, ]\s*(\d+))?(?:\s*(?:-|–|,|al|a|y)\s*(\d+))?$/.exec(norm(t)); if (!m) return null; var n = m[1].replace(/^([1-3])\s*/, '$1 ').trim(), i = -1;
    [function (x) { return norm(x[2]) === n; }, function (x) { return norm(x[1]).indexOf(n) === 0; }, function (x) { return n.length > 3 && norm(x[1]).indexOf(n) >= 0; }].some(function (f) { return LB.some(function (x, k) { if (f(x)) { i = k; return true; } return false; }); }); if (i < 0) return null;
    var c = +m[2] || 1, v = +m[3] || 0, w = +m[4] || 0; if (solo1(i) && !v) { v = +m[2] || 0; c = 1; } if (!LB[i][3][c - 1]) return { mal: LB[i][1] + ' tiene ' + LB[i][3].length + (solo1(i) ? ' capítulo.' : ' capítulos.') }; if (v > LB[i][3][c - 1] || w > LB[i][3][c - 1]) return { mal: LB[i][1] + ' ' + c + ' tiene ' + LB[i][3][c - 1] + ' versículos.' };
    return { b: i, c: c, v: v, w: w > v && v ? w : 0 };
  }

  function arriba() { window.scrollTo(0, 0); var h = app.querySelector('h1, h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  function ruta() {   // cada pantalla es una vuelta del botón «Atrás»
    var h = location.hash.slice(1); calla();
    if (h === 'oye' && !(C && C.niv && !C.fin) || h === 'dila' && !(C && !C.niv && !C.fin) || h === 'fin' && !(C && C.fin) || h && ['oye', 'dila', 'fin', 'arma'].indexOf(h) < 0) { history.replaceState(null, '', location.pathname); h = ''; }
    app.dataset.v = h || 'inicio'; if (h === 'oye') return pOye(); if (h === 'dila') return pDila(); if (h === 'fin') pFin(); else if (h === 'arma') pArma(); else pInicio(); arriba();
  }
  app.addEventListener('change', function (ev) {
    var id = ev.target.id, n = +ev.target.value; if (id === 'ci-b') ARMA = { b: n, c: 1, v: 1, w: 0 }; else if (id === 'ci-c') { ARMA.c = n; ARMA.v = 1; ARMA.w = 0; } else if (id === 'ci-v') { ARMA.v = n; ARMA.w = 0; } else if (id === 'ci-w') ARMA.w = n; else return;
    calla(); pArma(); var x = D.getElementById(id); if (x) x.focus({ preventScroll: true });
  });
  app.addEventListener('submit', function (ev) { ev.preventDefault(); var x = D.getElementById('ci-t'), t = x.value, q = entiende(t); if (!t.trim()) return; if (!q || q.mal) { x.blur(); avisa(q ? q.mal : 'No la entendí. Escríbela así: Gál 1:8'); return setTimeout(function () { avisa(''); }, 4500); } despierta(); ARMA = q; pArma(); suena(trozos(q, 3)); D.getElementById('ci-res').scrollIntoView({ block: 'center' }); });
  app.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'), id = b && b.id; if (!b) return;
    if (b.dataset.niv) return empieza(+b.dataset.niv); if (b.dataset.ir === 'dila') return empieza(0); if (b.dataset.ir) { location.hash = b.dataset.ir; return; }
    if (app.dataset.v === 'arma') { if (id === 'oir') { despierta(); return suena(trozos(ARMA, 3)); } if (b.dataset.tz) { despierta(); return suena([trozos(ARMA, 3)[+b.dataset.tz]]); } return; }
    if (!C) return; if (b.dataset.mal) return suena(vozDe(C.mal[+b.dataset.mal]));
    if (id === 'otra') return empieza(C.niv); if (id === 'solo-mal') { var L = mezcla(C.mal), n = C.niv; empieza(n, L); C.repite = 1; return; } if (id === 'cambiar') { location.hash = ''; return; }
    if (C.fin) return; if (b.dataset.p) return escoge(b); if (id === 'oir') return suena(vozDe(C.L[C.i])); if (id === 'sig') return avanza(); if (id === 'comp') return comprueba();
    if (id === 'verla') { C.visto = 1; D.getElementById('ci-res').innerHTML = '<div class="fl-frase una"><p class="gu fl-gu" lang="gu">' + E(C.L[C.i].f || gu(C.L[C.i], Math.min(C.niv, 3))) + '</p></div>'; b.remove(); return suena(vozDe(C.L[C.i])); }
    if (b.dataset.r) { if (b.dataset.r === 'si') C.bien++; else C.mal.push(C.L[C.i]); avanza(); }
  });
  window.addEventListener('hashchange', ruta);
  fetch('data/citas/citas.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (x) { DT = x; LB = x.l; ruta(); })
    .catch(function () { app.innerHTML = '<p class="cargando">No se pudieron abrir las citas. Revisa tu conexión y vuelve a entrar.</p>'; });
})();
