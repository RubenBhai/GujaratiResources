/* busca.js · «🔎 Busca y oye» (Claude, Opus 5.6, 30-dic-2026). Rubén, 30-dic, 18:46: «Si quiero buscar cómo suena una palabra, y ya tenemos el audio, ¿tenemos una opción de búsqueda?».
   Todo lo que ya tiene voz en la app: data/flash/piezas.json (lo de la Lección flash) y data/busca/mas.json (las oraciones largas, las notas, los diálogos, las letras… recursos/busca/construir_busca.py).
   Se busca en español, por cómo suena (a la española o a la inglesa, con o sin haches) o en gujarati. Primero la palabra sola; después las frases donde se oye, con la palabra marcada.
   La búsqueda queda en la dirección (?q=…): al volver con «Atrás», sigue ahí. Guarda: busca_ultimas (las últimas seis). La voz: tarjetas_voz, la misma de las tarjetas; si la palabra está con las dos voces, 👨 o 👩 al lado.
   Una cita de la Biblia («Gál 1:8», «1 corintios 13 4 al 8») la resuelve cita_voz.js, lo mismo que «Arma tu cita»: sale como una palabra más, con su audio, y con ordinales o cardinales (Rubén, 30-dic, 23:40 y 23:41).
   El «suena como» y 🐢 los pone suena.js (.fl-gc). */
(function () {
  'use strict';
  var D = document, R = window.Romanizar, au = D.getElementById('player'), caja = D.getElementById('q'), sal = D.getElementById('r'), T = [], MAS = 12, muestro = MAS, listo = false, hombre = leer('tarjetas_voz') === 'h', CORTAS = {};
  var EJ = ['gracias', 'buenos días', 'lunes', 'reunión', 'Juan 3:16', 'prem', 'dhanyavad', 'ka'], Q = '', X = window.Citas, CI = [];
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function E(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var CON_M = /[\u0300-\u036f]/g;
  function norm(s) { return String(s).toLowerCase().replace(/(\d)\s*\.?\s*[ºª°]/g, '$1o').replace(/[\u0ae6-\u0aef]/g, function (c) { return c.charCodeAt(0) - 0xAE6; }).normalize('NFKD').replace(CON_M, '').replace(/[\u200c\u200d]/g, '').replace(/[^a-z0-9\u0a80-\u0aff ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  /* por cómo suena, como en flash.js: vale escribirlo a la española (llivan, bajen) o a la inglesa (jivan, bahen), con o sin las haches (dhanyavad, daniavad) */
  function liso(s) { return s.replace(/([bcdgkpst])h+/g, '$1').replace(/w/g, 'v').replace(/aa+/g, 'a').replace(/ee+/g, 'i').replace(/oo+/g, 'u').replace(/y/g, 'i'); }
  function espanola(s) { return liso(s).replace(/ll/g, '1').replace(/j/g, 'h'); }
  function inglesa(s) { return liso(s).replace(/j/g, '1'); }
  function son(g) { return espanola(norm(R ? (g.length < 4 && R.letra ? R.letra(g) : R(g)) : '')); }
  /* de cada pieza: lo que dice en español y en gujarati, cómo suena y sus significados uno por uno («amor, cariño» son dos) */
  function prepara(p) { if (p.x) return p; var e = norm(p.e.replace(/\(literal:.*$/, '')); p.x = [' ' + e + (p.s ? ' ; ' + norm(p.s) : '') + ' | ' + norm(p.g) + ' ', ' ' + son(p.g) + ' ', []]; var sin = p.e.replace(/\([^)]*\)/g, ''), S = (p.t !== 'p' && /[.!?¡¿]/.test(sin) ? [sin] : sin.split(/[,;:/·]/)).map(norm).filter(Boolean); /* «Hola, Ritu.» no es hola */ p.m = S.length; p.x[2] = S.concat((p.s || '').split(',').map(norm).filter(Boolean)).map(sinArt); p.n = norm(p.g).split(' ').length; return p; }
  function sinArt(s) { return s.replace(/^(el|la|los|las|un|una|unos|unas|lo) (?=.)/, ''); }
  function mismo(a, b) { return a === b || a === b + 's' || a === b + 'es' || b === a + 's' || b === a + 'es'; }   /* verdura = verduras, flor = flores */
  function dice(p, q) { return p.t !== 'b' && (/[pl]/.test(p.t) || p.n < 4 || p.s || p.w) ? Math.max.apply(null, p.x[2].map(function (s) { return s === q ? 2 : mismo(s, q) ? 1 : 0; }).concat(0)) : 0; }
  function parecido(x, w) { return x.indexOf(' ' + w + ' ') >= 0 || w.length > 2 && (x.indexOf(' ' + w + 's ') >= 0 || x.indexOf(' ' + w + 'es ') >= 0) ? 3 : x.indexOf(' ' + w) >= 0 ? 2 : w.length > 3 && x.indexOf(w) >= 0 ? 1 : 0; }
  function puntos(p, W, q) {
    prepara(p); p.q = dice(p, q); if (p.q) return 24 + p.q + 3 * W.length; var t = 0;   // es justo eso en español
    for (var i = 0; i < W.length; i++) { var w = W[i], e = parecido(p.x[0], w), k = Math.max(e === 2 ? 1.5 : e, parecido(p.x[1], espanola(w)), parecido(p.x[1], inglesa(w)));   /* 1.5: «comer» no es «comerciante» */ if (!k) return 0; t += k; }
    if (p.x[0].slice(0, q.length + 3) === ' ' + q + ' |' || p.x[0].indexOf('| ' + q + ' ') >= 0 && p.x[0].slice(-q.length - 3) === '| ' + q + ' ' || p.x[1] === ' ' + espanola(q) + ' ' || p.x[1] === ' ' + inglesa(q) + ' ') t += 20;   // es justo eso
    return t;
  }
  /* «sonpani» es સોંપણી, que se lee «sopaṇi»: la nasal (el punto de encima) unos la escriben y otros no. Solo si suena justo así */
  function sinNasal(s) { return s.replace(/n(?=[^aeiou ]|$)|m(?=[pb])/g, ''); }
  function porNasal(q) {
    var a = sinNasal(espanola(q)), b = sinNasal(inglesa(q)); if (a.length < 2 || q.length < 3) return [];
    return T.map(function (p, i) { var s = sinNasal(prepara(p).x[1].trim()); p.q = 0; return { p: p, k: s === a || s === b ? 20 : 0, i: i, q: 0 }; }).filter(function (o) { return o.k; });
  }
  /* una letra de más, de menos o cambiada (dos, si es larga): «asignasion», «sompni» */
  function dista(a, b, m) {
    if (Math.abs(a.length - b.length) > m) return 9; var v = [], i, j; for (j = 0; j <= b.length; j++) v[j] = j;
    for (i = 1; i <= a.length; i++) { var x = v[0], mn = v[0] = i; for (j = 1; j <= b.length; j++) { var y = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, x + (a[i - 1] === b[j - 1] ? 0 : 1)); x = y; mn = Math.min(mn, v[j]); } if (mn > m) return 9; }
    return v[b.length];
  }
  function casi(q) {
    if (q.length < 4) return []; var m = q.length > 6 ? 2 : 1, a = sinNasal(espanola(q)), b = sinNasal(inglesa(q));
    return T.map(function (p, i) { if (p.t !== 'p' && !(p.t === 'f' && prepara(p).n < 4)) return { k: 0 }; prepara(p); var s = sinNasal(p.x[1].trim()), d = Math.min(dista(a, s, m), dista(b, s, m)); p.x[2].forEach(function (e) { d = Math.min(d, dista(q, e, m)); }); return { p: p, k: d <= m ? 10 - d : 0, i: i, q: 0, c: 1 }; })
      .filter(function (o) { return o.k; }).sort(function (x, y) { return y.k - x.k || x.i - y.i; }).slice(0, 6);
  }
  /* si no hay nada, lo más parecido: sin la terminación en español (reuniones → reunion, hablamos → habl) */
  function raiz(w) { return w.length > 5 ? w.replace(/(aciones|iciones|amente|mente|iendo|ando|amos|emos|imos|aron|ieron|ados|adas|idos|idas|ado|ada|ido|ida|es|as|os|ar|er|ir|an|en|a|o|s)$/, '') : w; }
  function solo1(p) { return /musulman/.test(p.d) || /así lo dicen los (musulm|hind)/.test(p.e) ? 1 : 0; }   // lo que solo dice un grupo, después
  function busca(q) {
    var W = q.split(' ').filter(Boolean); if (!W.length) return [];
    return T.map(function (p, i) { var k = puntos(p, W, q); return { p: p, k: k, i: i, q: p.q }; }).filter(function (o) { return o.k; }).sort(function (a, b) { return b.k - a.k || solo1(a.p) - solo1(b.p) || (a.p.t === 'b') - (b.p.t === 'b') || a.p.g.length - b.p.g.length || a.i - b.i; });
  }
  /* la palabra, marcada dentro de la frase: la que suena así, la que se escribió en gujarati o la que quiere decir eso */
  function tronco(g) { return g.replace(/[\u0abe-\u0acd\u0a81-\u0a83]+$/, ''); }
  function marcaGu(g, W, L) {
    return g.split(' ').map(function (t) {
      var n = norm(t), s = n && !/[a-z]/.test(n) ? (CORTAS[n] = CORTAS[n] || son(n)) : '', si = n && (W.some(function (w) { return /[\u0a80-\u0aff]/.test(w) ? n.indexOf(w) === 0 : w.length > 1 && s && (s.indexOf(espanola(w)) === 0 || s.indexOf(inglesa(w)) === 0); }) || L.some(function (r) { return r.length > 1 && n.indexOf(r) === 0; }));
      return si ? '<mark>' + E(t) + '</mark>' : E(t);
    }).join(' ');
  }
  function marcaEs(e, W) { return e.split(/(\s+)/).map(function (t) { var n = norm(t); return n && W.some(function (w) { return w.length > 2 && n.indexOf(w) === 0; }) ? '<mark>' + E(t) + '</mark>' : E(t); }).join(''); }
  function voces(p) { return p.h ? (hombre ? [p.h, p.a] : [p.a, p.h]) : [p.a]; }
  function otra1(p) { if (!p.s || !p.q || p.x[2].slice(0, p.m).some(function (s) { return mismo(s, Q); })) return ''; var s = p.s.split(', ').filter(function (s) { return mismo(sinArt(norm(s)), Q); })[0]; return s ? ' <i>· también: ' + E(s) + '</i>' : ''; }   /* se encontró por alias.txt: que se vea por qué */
  function copia(g) { return '<button type="button" class="bu-cp" data-g="' + E(g) + '" aria-label="Copiar en gujarati">📋</button>'; }   // Rubén, 31-dic, 12:31: «que pueda copiar la palabra»: solo el gujarati, sin «suena como»
  function fila(p, W, L, sola) {
    var v = voces(p), una = (p.t === 'l' || p.g.length === 1) && !/[\u0abe-\u0acc]/.test(p.g);
    return '<div class="bu-r' + (sola ? ' bu-sola' : '') + '"><button type="button" class="bu-oye" data-a="' + E(v[0]) + '"><span class="bu-ico" aria-hidden="true">🔊</span><span class="fl-tx"><span class="gu fl-gc" lang="gu">' + (sola ? E(p.g) : marcaGu(p.g, W, L)) + '</span>' + (una && R && R.letra ? '<span class="bu-letra" lang="gu-Latn">(' + E(R.letra(p.g)) + ')</span>' : '') +
      (p.e ? '<span class="fl-es">' + (sola ? E(p.e) + otra1(p) : marcaEs(p.e, W)) + '</span>' : '') + '<small>' + E(p.d) + '</small></span></button>' + (v[1] ? '<button type="button" class="bu-h" data-a="' + E(v[1]) + '" aria-label="Oírla con voz de ' + (hombre ? 'mujer' : 'hombre') + '">' + (hombre ? '👩' : '👨') + '</button>' : '') + copia(p.g) + '</div>';
  }
  /* los temas (recursos/flash/comunes.txt): completos, en su orden y, si quiere, todos seguidos. Rubén, 30-dic, 21:03: los números del 1 al 100, los ordinales y los libros de la Biblia */
  var CURSO = ['Para dirigir el curso', 'Para unir ideas', 'Dios y la adoración', 'Jesús, el rescate y las profecías', 'El Reino, la muerte y la esperanza', 'El bien y el mal', 'La familia, los amigos y el trabajo', 'Cómo somos y qué sentimos', 'Otras palabras que se usan mucho'];   // del libro con que se dan los cursos (Rubén, 31-dic): van juntos
  function delCurso(x) { return CURSO.indexOf(x[0]) >= 0; }
  var TEMAS = [], PRIMERO = ['Los números del 1 al 100', 'Los ordinales', 'Los libros de la Biblia'], NOTA = { 'Los ordinales': 'La terminación cambia con la palabra, como «quinto» y «quinta». Mira los tres últimos.', 'Los libros de la Biblia': 'A los que llevan número se les dice «primero», «segundo» o «tercero». <a href="citas.html">📖 Practica las citas</a>' };
  function sl(t) { return norm(t).replace(/ /g, '-'); }
  function chipsT(L) { return '<div class="bu-ej">' + L.map(function (x) { return '<button type="button" data-t="' + sl(x[0]) + '">' + E(x[0]) + '</button>'; }).join('') + '</div>'; }
  function tema(x) {
    var P = {}; T.forEach(function (p) { if (!P[p.a]) P[p.a] = p; });
    var L = x[1].map(function (a) { var b = a.split('|'), p = P[b[0]]; return p && b[1] ? { g: p.g, e: b[1], a: p.a, t: p.t, d: p.d, h: p.h, x: [] } : p; }).filter(Boolean);
    caja.value = ''; sal.innerHTML = '<div class="bu-tema"><button type="button" class="fl-b sec" data-t="">← Los temas</button><h2>' + E(x[0]) + '</h2>' + (NOTA[x[0]] ? '<p class="bu-nada">' + NOTA[x[0]] + '</p>' : '') + '</div><button type="button" class="fl-b" id="seguido">▶ Oír todo seguido</button>' + L.map(function (p) { p.q = 0; return fila(p, [], [], true); }).join('');
  }
  function abreTema() { var s = new URLSearchParams(location.search).get('tema'), x = s && TEMAS.filter(function (t) { return sl(t[0]) === s; })[0]; if (x) tema(x); return !!x; }
  var SEG = null, espera = 0;
  function paraSeg() { if (!SEG) return; SEG = null; clearTimeout(espera); var b = D.getElementById('seguido'); if (b) b.textContent = '▶ Oír todo seguido'; }
  function sigueSeg() { if (!SEG) return; var b = SEG.L[SEG.i++]; if (!b) { paraSeg(); return; } b.scrollIntoView({ block: 'center', behavior: 'smooth' }); oye(b); }
  function chips(L, q) { return '<div class="bu-ej">' + L.map(function (x) { return '<button type="button" data-q="' + E(x) + '">' + E(x) + '</button>'; }).join('') + '</div>'; }
  function inicio() {
    var u = []; try { u = JSON.parse(leer('busca_ultimas') || '[]'); } catch (e) {}
    sal.innerHTML = (u.length ? '<h2>Lo último que buscaste</h2>' + chips(u) : '') + '<h2>Por ejemplo</h2>' + chips(EJ) + '<h2>Por tema</h2>' + chipsT(TEMAS.filter(function (x) { return !delCurso(x); })) + (TEMAS.some(delCurso) ? '<h2>Para dar un curso bíblico</h2>' + chipsT(TEMAS.filter(delCurso)) : '') + '<p class="bu-nada">Busca entre ' + T.length.toLocaleString('es-PA') + ' palabras, frases, oraciones y letras que ya tienen voz en la app.</p>';
  }
  /* una cita: la cita entera, como una palabra; debajo, sus partes */
  function filaCita(L, i, gu, es, d, sola) { return '<div class="bu-r' + (sola ? ' bu-sola' : '') + '"><button type="button" class="bu-oye" data-c="' + (CI.push(L) - 1) + '"><span class="bu-ico" aria-hidden="true">🔊</span><span class="fl-tx"><span class="gu fl-gc" lang="gu">' + E(gu) + '</span>' + (es ? '<span class="fl-es">' + E(es) + '</span>' : '') + (d ? '<small>' + E(d) + '</small>' : '') + '</span></button>' + copia(gu) + '</div>'; }
  function pintaCita(c) {
    var card = X.card(), q = c.L[0], h = '<h2>' + (c.L.length > 1 ? '¿Cuál de estas?' : 'La cita') + '</h2>'; CI = [];
    c.L.forEach(function (x, i) { var L = X.trozos(x, 3, card); h += filaCita(L, i, X.gu(x, 3, card), X.corta(x), 'Citas de la Biblia', true); X.une(L).catch(function () {}); });
    if (q.tope) h += '<p class="bu-nada">Del 90 en adelante, la voz los dice de uno en uno.</p>'; h += X.botones();
    if (c.L.length === 1) h += '<h2>Por partes</h2>' + X.trozos(q, 3, card).map(function (x, i) { return filaCita([x], i, x.g, '', x.n); }).join('') + '<p class="ci-lee"><a href="' + E(X.enlace(q)) + '" target="_blank" rel="noopener">📖 Leerla en gujarati, en jw.org</a></p>';
    sal.innerHTML = h + (q.b === 3 && !q.v ? chipsT(TEMAS.filter(function (x) { return x[0] === PRIMERO[0]; })) : '') + '<p class="ci-lee"><a href="citas.html">👂 Practica las citas de oído</a></p>';
  }
  function pinta() {
    if (!listo) return; paraSeg(); var q = norm(caja.value); if (!q) return abreTema() || inicio();
    var c = X && X.entiende(caja.value); if (c && !c.nada) { if (c.L.length) return pintaCita(c); sal.innerHTML = '<p class="bu-nada">' + E(c.mal) + '</p>'; return; }
    q = sinArt(q); if (/^como se dice ./.test(q) && !busca(q).length) q = sinArt(q.slice(13));   /* «la casa», «¿cómo se dice casa?» */
    Q = q; var W = q.split(' '), O = busca(q), cerca = false;
    if (/^[a-z ]+$/.test(q) && !O.some(function (o) { return o.k >= 20; })) { var ON = porNasal(q), yaN = ON.map(function (o) { return o.p; }); O = ON.concat(O.filter(function (o) { return yaN.indexOf(o.p) < 0; })); }
    if (O.length < 5) {   // pocas o ninguna: también las de la misma raíz
      var W2 = W.map(raiz), q2 = W2.join(' '), ya = O.map(function (o) { return o.p; }), O2 = q2 === q ? [] : busca(q2).filter(function (o) { return ya.indexOf(o.p) < 0; });
      if (O2.length) { cerca = !O.length; O = O.concat(O2); W = W.concat(W2); }
    }
    if (!O.length) { O = casi(q); cerca = !!O.length; }
    if (!O.length) {
      if (/[\u0a80-\u0aff]/.test(q) && R) { sal.innerHTML = '<p class="bu-nada">Todavía no tiene voz en la app, pero así se lee:</p><div class="bu-r bu-sola"><div class="bu-oye quieta"><span class="fl-tx"><span class="gu fl-gc" lang="gu">' + E(caja.value.trim()) + '</span></span></div></div>'; return; }
      sal.innerHTML = '<p class="bu-nada">«' + E(caja.value.trim()) + '» todavía no tiene voz en la app. Prueba con otra parecida, o búscala en el traductor: te dice cómo se escribe y cómo suena.</p><a class="fl-b sec" href="https://gujaratitraining-production.up.railway.app/traductor">🌐 Abrir el traductor</a>'; return;
    }
    O.forEach(function (o) { o.p.q = o.q; }); var esP = function (o) { return o.p.t === 'p' || o.c || o.q && o.p.t !== 'l' && (o.p.n < 4 || o.p.s || o.p.w); };   /* «derecha» es જમણી બાજુ: dos palabras que juntas dicen justo eso */
    var pal = O.filter(esP), let_ = O.filter(function (o) { return o.p.t === 'l'; }), fr = O.filter(function (o) { return o.p.t !== 'l' && !esP(o); }), justo = pal.filter(function (o) { return o.k >= 20; }), buenas = pal.filter(function (o) { return o.k >= (q.length < 3 ? 3 : 2) * W.length; });
    if (buenas.length) pal = buenas; else if (q.length < 3) pal = [];
    var L = justo.slice(0, 6).map(function (o) { return tronco(norm(o.p.g)); }), h = '', clv = L.length ? '' : comun(fr), nP = Math.max(5, justo.length);   // las palabras que quieren decir eso: se marcan en las frases
    if (clv) L = [clv];
    var tq = q.length > 3 ? TEMAS.filter(function (x) { return (' ' + norm(x[0])).indexOf(' ' + q) >= 0; }) : []; if (tq.length) h += chipsT(tq);   // «números», «libros de la biblia»
    if (cerca) h += '<p class="bu-nada">Eso exacto no está. Lo más parecido:</p>';
    var hL = let_.length && (q.length < 4 || !pal.length) ? '<h2>' + (let_.length === 1 ? 'La letra' : 'Letras y sílabas') + '</h2>' + let_.slice(0, 6).map(function (o) { return fila(o.p, W, L, true); }).join('') : '', antes = pal.some(function (o) { return o.p.q; });   /* «té» es ચા antes que la sílaba te */
    if (!antes) h += hL;
    if (pal.length) h += '<h2>' + (pal.length > 1 ? 'Palabras' : pal[0].p.n > 1 ? 'Se dice así' : 'La palabra') + '</h2>' + pal.slice(0, muestro > MAS ? pal.length : nP).map(function (o) { return fila(o.p, W, L, true); }).join('');
    else if (fr.length && !let_.length) h += '<p class="bu-nada">Sola no la tenemos, pero la puedes oír en ' + (fr.length === 1 ? 'esta frase.' : 'estas frases.') + '</p>';
    if (antes) h += hL;
    if (fr.length) h += '<h2>En frases <small>· ' + fr.length + '</small></h2>' + fr.slice(0, muestro).map(function (o) { return fila(o.p, W, L); }).join('');
    if (fr.length > muestro || pal.length > nP && muestro === MAS) h += '<button type="button" class="fl-b sec" id="mas">Ver más</button>';
    sal.innerHTML = h;
  }
  /* cuando ninguna palabra sola dice eso («predicar»), la que más se repite en esas frases y casi no sale en las demás: પ્રચાર */
  var DF = null;
  function trozos(g) { var v = {}; norm(g).split(' ').forEach(function (t) { if (t.length > 3) v[t.slice(0, 4)] = 1; }); return Object.keys(v); }
  function comun(fr) {
    if (fr.length < 3) return ''; if (!DF) { DF = {}; T.forEach(function (p) { trozos(p.g).forEach(function (k) { DF[k] = (DF[k] || 0) + 1; }); }); }
    var n = {}, mejor = '', m = 0; fr.forEach(function (o) { trozos(o.p.g).forEach(function (k) { n[k] = (n[k] || 0) + 1; }); });
    Object.keys(n).forEach(function (k) { var a = n[k] / fr.length, b = n[k] / DF[k]; if (a >= .4 && b >= .3 && a * b > m) { m = a * b; mejor = k; } }); return mejor;
  }
  /* oír */
  var actual = null;
  function para() { if (actual) actual.classList.remove('sonando'); actual = null; }
  function mudo() { return /^data:/.test(au.src); }
  au.addEventListener('ended', function () { if (mudo()) return; para(); if (SEG) espera = setTimeout(sigueSeg, 550); }); au.addEventListener('error', function () { if (!actual || mudo()) return; para(); aviso('No se pudo cargar la voz. Revisa tu conexión.'); });
  function aviso(t) { var a = D.getElementById('fl-voz'); if (!a) { a = D.createElement('p'); a.id = 'fl-voz'; a.setAttribute('role', 'status'); D.body.appendChild(a); } a.textContent = t; a.hidden = !t; clearTimeout(aviso.t); if (t) aviso.t = setTimeout(function () { a.hidden = true; }, 4000); }
  function oye(b) { para(); actual = b; b.classList.add('sonando'); au.src = b.dataset.a; var x = au.play(); if (x && x.catch) x.catch(function () {}); recuerda(); }
  function oyeCita(b) { var L = CI[+b.dataset.c]; if (!L) return; para(); actual = b; b.classList.add('sonando'); X.despierta(au); recuerda(); X.une(L).then(function (u) { if (actual !== b) return; au.src = u; var x = au.play(); if (x && x.catch) x.catch(function () {}); }).catch(function () { if (actual === b) { para(); aviso('No se pudo cargar la voz. Revisa tu conexión.'); } }); }
  function recuerda() { var q = caja.value.trim(), u; if (!q) return; try { u = JSON.parse(leer('busca_ultimas') || '[]').filter(function (x) { return x !== q; }); u.unshift(q); localStorage.setItem('busca_ultimas', JSON.stringify(u.slice(0, 6))); } catch (e) {} }
  function copiar(b) {
    function fin(ok) { b.textContent = ok ? '✓' : '✗'; b.classList.toggle('ya', ok); b.setAttribute('aria-label', ok ? 'Copiada' : 'No se pudo copiar'); clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = '📋'; b.classList.remove('ya'); b.setAttribute('aria-label', 'Copiar en gujarati'); }, 1600); }
    function vieja() { var t = D.createElement('textarea'), ok = false; t.value = b.dataset.g; t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; t.readOnly = true; D.body.appendChild(t); t.select(); try { ok = D.execCommand('copy'); } catch (e) {} t.remove(); b.focus({ preventScroll: true }); fin(ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.dataset.g).then(function () { fin(true); }, vieja); else vieja();
  }
  sal.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return; if (b.dataset.g) return copiar(b);
    if (b.id === 'seguido') { if (SEG) { au.pause(); para(); return paraSeg(); } SEG = { L: [].slice.call(sal.querySelectorAll('.bu-oye[data-a]')), i: 0 }; b.textContent = '⏸ Parar'; return sigueSeg(); }
    if (b.dataset.t != null) { paraSeg(); au.pause(); para(); if (!b.dataset.t) { if (abreTema.v) { abreTema.v = 0; return history.back(); } history.replaceState(null, '', location.pathname); return inicio(); } caja.value = ''; abreTema.v = 1; history.pushState(null, '', location.pathname + '?tema=' + b.dataset.t); abreTema(); return window.scrollTo(0, 0); }
    if (b.dataset.c) return oyeCita(b); if (b.dataset.num) { X.pon(b.dataset.num); pinta(); b = sal.querySelectorAll('.bu-sola .bu-oye'); if (b.length === 1) oyeCita(b[0]); b = sal.querySelector('[data-num][aria-pressed=true]'); return b && b.focus({ preventScroll: true }); }
    if (b.dataset.a) { paraSeg(); return oye(b); } if (b.id === 'mas') { muestro += 30; return pinta(); }
    if (b.dataset.q) { caja.value = b.dataset.q; cambia(); window.scrollTo(0, 0); }
  });
  function cambia() { muestro = MAS; try { history.replaceState(null, '', location.pathname + (caja.value.trim() ? '?q=' + encodeURIComponent(caja.value.trim()) : '')); } catch (e) {} pinta(); }
  var pausa = 0; caja.addEventListener('input', function () { clearTimeout(pausa); pausa = setTimeout(cambia, 180); });
  D.getElementById('f').addEventListener('submit', function (ev) { ev.preventDefault(); clearTimeout(pausa); cambia(); recuerda(); caja.blur(); });
  window.addEventListener('popstate', function () { paraSeg(); au.pause(); para(); caja.value = new URLSearchParams(location.search).get('q') || ''; pinta(); });
  caja.value = new URLSearchParams(location.search).get('q') || '';
  function trae(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  Promise.all([trae('data/flash/piezas.json'), trae('data/busca/mas.json'), X ? X.trae().catch(function () {}) : 0]).then(function (x) {
    var H = {}; x[1].h.forEach(function (a) { H[a] = 1; }); function otra(a) { return H[a] ? a.replace(/\/(audio_(?:alfa_)?)m_/, '/$1h_') : ''; }
    T = x[0].piezas.map(function (p) { return { g: p.g, e: p.e, a: p.a, t: p.t, d: x[0].fuentes[p.d], h: otra(p.a) || (p.h && !p.h.g ? p.h.a : '') }; }).concat(x[1].r.map(function (r) { return { g: r[0], e: r[1], a: r[2], t: r[4], d: x[1].f[r[3]], h: otra(r[2]) }; }));
    T.forEach(function (p) { if (x[1].s && x[1].s[p.a]) p.s = x[1].s[p.a]; if (/^Palabras comunes/.test(p.d)) p.w = 1; });   // w: es el nombre de algo, tenga las palabras que tenga («reunión de entre semana»)
      // otras maneras de pedirla en español (recursos/busca/alias.txt)
    TEMAS = (x[1].t || []).slice().sort(function (a, b) { function o(t) { var i = PRIMERO.indexOf(t[0]); return i < 0 ? 9 : i; } return o(a) - o(b); });
    listo = true; pinta(); if (!caja.value && !D.getElementById('seguido')) caja.focus();
    var i = 0; (function tanda() { var f = i + 150; for (; i < f && i < T.length; i++) prepara(T[i]); if (i < T.length) setTimeout(tanda, 16); })();   // por tandas, para que la primera búsqueda no espere
  }).catch(function () { sal.innerHTML = '<p class="bu-nada">No se pudo abrir el buscador. Revisa tu conexión y vuelve a entrar.</p>'; });
})();
