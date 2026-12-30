/* suena.js (Claude, 27-dic-2026) — dos ayudas para TODAS las pantallas (Rubén, 27-dic):
     👄 «(suena como: …)» junto a cada palabra, frase u oración en gujarati, tenga audio o no (lo escribe romanizar.js);
     🐢 el modo lento en todos los audios de voz.
   Las dos se prenden y se apagan con los botones de arriba, y la elección se recuerda en todas las pantallas (localStorage: suena_como, audio_lento).
   No toca los motores: mira la pantalla y agrega la línea al lado del texto; si el texto cambia, la línea cambia.
   En los ejercicios (opciones, fichas, pruebas) no aparece hasta que el alumno responde: daría la respuesta.
   Una pantalla nueva: se agrega su selector a REGLAS. Una pantalla con su propio control de velocidad: a PROPIA. */
(function () {
  'use strict';
  var R = window.Romanizar, D = document, PAG = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, ''), RAIZ = D.documentElement;
  if (D.currentScript && D.currentScript.getAttribute('data-para') === 'traductor') PAG = 'traductor';   // el traductor (otro sitio) usa este mismo archivo
  function leer(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ── dónde va «suena como» ──  [selector, modo]
     b  una línea completa debajo          (suena como: ju tamne madad karua avish)
     c  línea corta debajo, sin el rótulo  (madad)          piezas, tablas
     i  al lado, dentro de una explicación (apua)
     x  aquí nunca (gana sobre las demás) */
  var REGLAS = [
    ['.g-tapa, .hb-tapada .gu, .opt-btn .gu, .es-op .gu, .es-x .gu, .cv-o, .pz, .es-pz, .rl-op .gu, .bq-piezas, .badge .gu, .hl-cab, .hl-et, .nav-bar .gu, nav .gu, .frase > span > .frase-gu, .niveles-caja, .ficha .gu, .cuadrante-detalle .gu, .lang-btn, .letra, .gu-cell.letra', 'x'],
    // enunciados y ejemplos
    ['.tx > .gu, .cara .gu, h1.gu, .dm-tit-gu, .dm-gu, .frase-gu:not(span), .rev-gu, #cierre-gu, #n6-cierre-gu, #frag-texto, #learn-gu, #accion-gu, #oracion-gu, .rl-gu, .cv-t .gu, .cv-tx > .gu, .cv-regla .gu, .cv-regla + * .gu, .cv-ej .gu, .cv-oir > .gu', 'b'],
    ['.hb-modelo > .gu, .dices-frase .gu, .rp-pal, .rp-frase .gu, .bqn-gu, .nota-gu, .corresp-linea.gu, .ejemplo-gu, .kahevat-gu-simple, .traduccion.gu, #guia-gu, .chip-gu, .cu-gu, .cu-ej > .gu, .es-ej li > .gu, .es-resp > .gu, .tit.gu, h1#t-titulo-gu, .ft > .gu, p.cita > .gu, p.q > .gu, .nivela p > .gu, .conv p > .gu', 'b'],
    ['.info-box p > span:not([class])', 'b'],
    ['.nt-gu, td.gu-cell:not(.celda-gu), .bloque-gu, .fb-gu, .flex-op-gu, .celda-gu:not(td), .bq-gu, .num .pal.gu, .df-gu', 'c'],
    ['.g-enun > .gu, .g-fr .gu', 'b'], ['.g-op > .gu', 'c'],   // «Mi guía» (guia.js)
    ['.fl-gu', 'b'], ['.fl-gc', 'c'],   // «Lección flash» (flash.js)
    // el gujarati metido en una explicación en español
    ['.g-i > .gu, .hl-f .gu, .yp-re .gu, .proxima-idea .gu, .bq-caja b, .cu-caja b, .es-tema .d > .gu, .cv-nota .gu, #nota .gu, .cv-de .gu, p > .gu, li > .gu, .nota .gu, .nota-texto .gu, .nat .gu, .es-ojo .gu, .es-p .gu, .es-exp .gu, td .gu, td.gu, .gu-inline, .frase-gu-inline, span.frase-gu, .pal > .gu, .lec-titulo .gu, .pregunta b.gu, .sub .gu, .col-preg-gu, summary .gu', 'i']
  ];
  if (PAG === 'traductor') REGLAS = [
    ['.antes, textarea, input, .cur [lang=gu]', 'x'],
    ['#salida, .vu > .gu, .caja > .gu', 'b'],
    ['td.g', 'c'],
    ['.obs b[lang=gu], .es > [lang=gu], .chip [lang=gu], p b[lang=gu]', 'i']
  ];
  /* textos que viven en varias piezas: [contenedor, qué leer, dónde poner la línea] */
  var JUNTAS = [['#kfrase', '.kgu', '#kfrase'], ['#parrafo-contenedor', '.segmento.activo', '#sub-suena-ancla']];
  /* explicaciones donde el gujarati está escrito sin marca, en medio del español: se agrega detrás de cada trozo */
  var CORRIDO = '.cv-txt, .cv-nota, .dm-sec-nota, .cu-caja p, .ft > span:not(.gu):not(.peq), .bq-caja, .es-p, .es-ojo, .info-box p, .nota-texto, .abre-sub, .kahevat-sig dd';
  /* 27-dic-2026 (recorrido de estudiante, con el ✓ de Rubén): en la introducción y en las notas la ayuda no va dentro de la frase, sino chica y en su propio renglón debajo.
     En las tablas, solo si la fila no trae ya su columna de sonido. */
  var PARRAFO = PAG === 'leccion_notas' ? '.nota-texto' : PAG === 'leccion_intro' ? '.info-box, .table-wrap' : '';
  function piezas(b) {
    var L = [], w = D.createTreeWalker(b, 4), n, m, re = /[\u0a80-\u0aff\u200c\u200d][\u0a80-\u0aff\u200c\u200d ,]*[\u0a80-\u0aff\u200c\u200d]/g;
    while ((n = w.nextNode())) {
      if (n.parentElement.closest('.suena') || b.matches('.info-box p') && n.parentElement.matches('.info-box p > span:not([class])')) continue; re.lastIndex = 0;
      while ((m = re.exec(n.data))) { var t = m[0].trim(), tras = n.data.slice(m.index + m[0].length) + (n.nextSibling ? n.nextSibling.textContent : n.parentElement !== b && n.parentElement.nextSibling ? n.parentElement.nextSibling.textContent : ''); if (t.split(/[ ,]+/).some(esPalabra) && L.indexOf(t) < 0 && !/^\s*[+=]/.test(tras) && !yaEscrita(t, tras)) L.push(t); }
    }
    return L;
  }
  function yaEscrita(t, tras) {   // «નિ (ni)», «ક્ષા (kshaa)»: la fila ya dice cómo suena; «શુદ્ધ (puro)» no: eso es lo que significa
    var m = tras.match(/^\s*\(\s*['"]?([a-z]+)\d?['"]?\s*[,)]/); if (!m) return false;
    function hueso(x) { return x.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase().replace(/ch/g, 'c').replace(/kh/g, 'k').replace(/th/g, 't').replace(/dh/g, 'd').replace(/bh/g, 'b').replace(/gh/g, 'g').replace(/jh?/g, 'll').replace(/[aeiouhy]/g, '').replace(/v/g, ''); }
    return /(aa|ii|uu)/.test(m[1]) || hueso(m[1]) === hueso(R(t));
  }
  function parrafos() {
    if (!PARRAFO) return 0; var n = 0;
    D.querySelectorAll(PARRAFO).forEach(function (c) {
      var tabla = c.matches('.table-wrap'), B = tabla ? c.querySelectorAll('td') : c.querySelectorAll('p, li'), suena = tabla && /suena|sonido|pronun/i.test([].map.call(c.querySelectorAll('th'), function (h) { return h.textContent; }).join(' '));
      [].forEach.call(B.length ? B : [c], function (b) {
        var L = piezas(b); if (tabla && b.classList.contains('gu') && (suena || /\+/.test(b.textContent))) L = [];
        if (!tabla) { var card = c.closest('.nota-card'), ya = card ? [].map.call(card.querySelectorAll('.nota-gu, .ejemplo-gu'), function (g) { return texto(g); }) : []; L = L.filter(function (t) { return ya.indexOf(t) < 0; }); }
        var k = L.join('|'); if (b.__suena && b.__suena.isConnected && b.__suena.getAttribute('data-de') === k) { n++; return; }
        if (b.__suena) { b.__suena.remove(); b.__suena = null; } if (!L.length) return;
        var s = D.createElement('span'); s.className = 'suena suena-p'; s.lang = 'gu-Latn'; s.setAttribute('data-de', k);
        L.forEach(function (t, i) { if (i) s.append(' · '); var r = min(R(t).replace(/[.]$/, ''), t); if (L.length > 1) { var g = D.createElement('span'); g.className = 'suena-g'; g.lang = 'gu'; g.textContent = t; s.append(g, ' '); } var x = D.createElement('b'); x.textContent = r; s.append(x); });
        b.appendChild(s); b.__suena = s; n++;
      });
    });
    return n;
  }
  var SUELTA = { leccion_palabra: ['#img-palabra[alt]', '.frame-vocab-audio-top'], video: ['.burbuja.visible:not(.saliente) .gu-texto', '#sub-suena-ancla'], video_interactivo: ['.burbuja.visible:not(.saliente) .gu-texto', '#sub-suena-ancla'], practica: ['.dialogue-line.active .gujarati-text', '.gujarati-frame'] };   // [texto, después de quién]; en «Aprende palabras» la palabra es el texto alternativo de su imagen: la nota 💡 trae más gujarati

  /* Las lecciones de letras se quedan como están (Rubén, 27-dic): allí la જ se escribe «ja» y la હ «ha». Para no confundirlas, estas tres llevan una aclaración. */
  var ACLARA = { 'હ': ['j', 'jamón', 'હું'], 'જ': ['ll', 'lluvia', 'જીવન'], 'ઝ': ['ll', 'lluvia', 'ઝાડ'] };
  function aclarar() {
    var l = D.getElementById('q1-letra'), d = D.getElementById('q2-detalle'), x = l && ACLARA[l.textContent.trim()], ya = D.getElementById('ay-aclara');
    if (ya && (!x || ya.getAttribute('data-de') !== l.textContent.trim())) { ya.remove(); ya = null; }
    if (!x || !d || ya) return !!x;
    var p = D.createElement('div'); p.id = 'ay-aclara'; p.className = 'suena ay-aclara'; p.setAttribute('data-de', l.textContent.trim());
    p.innerHTML = '👄 En «suena como» la escribimos <b>' + x[0] + '</b>, como en «' + x[1] + '»: <span class="ay-gu" lang="gu">' + x[2] + '</span> <b lang="gu-Latn">' + min(R(x[2]), x[2]) + '</b>';
    (d.closest('.frame-cuadrantes') || d).after(p); return true;
  }

  function gujarati(t) { return /[\u0a85-\u0ab9]/.test(t); }
  function texto(el) {   // lo que se lee, sin botones, marcas ni nuestra propia línea
    var t = '';
    (function v(n) { for (n = n.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3) t += n.data; else if (n.nodeType === 1 && !/^(BUTTON|SMALL|SVG|SUP)$/i.test(n.tagName) && !/\b(suena|lee|oculto|cv-hueco-vacio)\b/.test(n.className)) { v(n); if (/\bcorresp-el\b/.test(n.className)) t += ' '; } } })(el);   // en «fíjate en el orden», cada palabra va en su pieza y con un numerito
    return /^pre/.test(getComputedStyle(el).whiteSpace) ? t.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').trim() : t.replace(/\s+/g, ' ').trim();   // la respuesta del traductor conserva sus renglones
  }
  function esPalabra(t) {   // una letra sola (ક), un signo o un número no llevan línea
    if (!gujarati(t)) return false;
    var s = t.replace(/[^\u0a80-\u0aff]/g, ''); return s.length > 1 && !/^[\u0a95-\u0ab9\u0a85-\u0a94]્?$/.test(s) && !/^[૦-૯]+$/.test(s);
  }
  function crear(modo, t) {
    var s = D.createElement('span'), r = R(t).replace(/\s*…\s*$/, '…'); s.className = 'suena suena-' + modo; s.lang = 'gu-Latn'; s.setAttribute('data-de', t);
    if (modo === 'i' || modo === 'c') { r = r.replace(/[.]$/, ''); if (!/[.?!]/.test(t)) r = min(r, t); s.textContent = '(' + r + (modo === 'c' ? dos(t) + (rapido(t) && /^[^ ]+$/.test(t) ? ' · rápido: ' + rapido(t) : '') : '') + ')'; }
    else { s.innerHTML = '(<small>suena como:</small> <b></b>)'; s.lastElementChild.textContent = (!/[.?!,]/.test(t) && t.split(' ').length < 3 ? min(r, t) : r) + dos(t); var q = rapido(t); if (q) { var e = D.createElement('span'); e.className = 'suena-r'; e.innerHTML = ' · <small>rápido:</small> <i></i>'; e.lastElementChild.textContent = q; s.lastElementChild.after(e); } }
    return s;
  }
  /* otra manera y habla rápida (Rubén, 27-dic): જમવા llamvā o llamuā · બહેન bajen, rápido: ben.  En una oración, solo las palabras que cambian */
  function dos(t) { var o = /^[\u0a80-\u0aff]+$/.test(t) && R.otra ? R.otra(t) : ''; return o ? ' o ' + o : ''; }
  function rapido(t) {
    if (!R.rapidas) return ''; var una = /^[\u0a80-\u0aff]+[.?!,]?$/.test(t), o = una && R.otra ? R.otra(t.replace(/[.?!,]/g, '')) : '';
    return R.rapidas(t).map(function (x) { return x[1]; }).filter(function (r) { return r !== o; }).join(', ');
  }
  function min(r, t) { if (!/^[^A-Za-z\u0a80-\u0aff]*[\u0a80-\u0aff]/.test(t)) return r; var w = R.palabra((t.match(/[\u0a80-\u0aff]+/) || [''])[0]); return w.charAt(0) !== w.charAt(0).toLowerCase() ? r : r.replace(/[A-ZĀṬḌṆḶṚĠĊḊḂṪ]/, function (c) { return c.toLowerCase(); }); }
  function poner(el, modo, tras) {
    var t = texto(el), ref = tras || el, ya = el.__suena;
    if (ya && ya.isConnected && ya.getAttribute('data-de') === t && (ya.parentNode === ref || ya.previousSibling === ref)) return;
    if (ya) ya.remove(); el.__suena = null;
    if (!esPalabra(t) || modo === 'i' && yaDice(ref)) return;
    var s = crear(modo, t), caja = getComputedStyle(ref.parentNode);
    if (/^(TD|TH)$/.test(ref.tagName) || modo !== 'i' && /flex/.test(caja.display) && !/column/.test(caja.flexDirection)) ref.appendChild(s); else {
      ref.after(s);
      if (modo !== 'i') { var al = getComputedStyle(ref).textAlign, sg = s.nextSibling; while (sg && sg.nodeType === 3 && !sg.data.trim()) sg = sg.nextSibling; if (al !== 'start') s.style.textAlign = al; if (sg && sg.nodeName === 'BR') s.classList.add('suena-br'); }
    }   // en una fila (▶ texto) va dentro del texto
    el.__suena = s;
  }
  function yaDice(el) {   // las notas de lectura ya traen a veces su pronunciación detrás: હું (huⁿ, yo); no se repite con otra escritura
    var t = '', x = el.nextSibling; while (x && t.length < 20) { t += x.textContent; x = x.nextSibling; }
    return /^[\s"'’»]*\(\s*['"]?([a-zṭḍṇḷ-]*(aa|ii|uu|ⁿ|jh|kh|gh|th|dh|bh)[a-zṭḍṇḷⁿ-]*|h[aeiou]n?)['"]?\s*[,)]/.test(t);
  }
  function repasar() {
    var hechos = new Set(), n = parrafos();
    REGLAS.forEach(function (g) {
      D.querySelectorAll(g[0]).forEach(function (el) {
        if (hechos.has(el)) return; hechos.add(el); if (g[1] === 'x') { el.querySelectorAll('.gu').forEach(function (h) { hechos.add(h); }); return; }
        if (PARRAFO && el.closest(PARRAFO) && !(PAG === 'leccion_intro' && g[0] === '.info-box p > span:not([class])')) return;
        if (el.closest('.suena, [data-sin-suena]') || g[1] === 'i' && el.parentElement && el.parentElement.closest('.gu')) return;
        var real = el.querySelector(':scope > .real'); if (real) { el = real; hechos.add(el); }
        poner(el, g[1]); if (el.__suena) n++;
      });
    });
    D.querySelectorAll(CORRIDO).forEach(function (el) {
      if (PARRAFO && el.closest(PARRAFO)) return;
      [].slice.call(el.childNodes).forEach(function (t) {
        if (t.nodeType !== 3 || !/[\u0a80-\u0aff]/.test(t.data) || t.__visto === t.data) return;
        var re = /[\u0a80-\u0aff\u200c\u200d][\u0a80-\u0aff\u200c\u200d ,]*[\u0a80-\u0aff\u200c\u200d]|[\u0a80-\u0aff]/g, m, fin = t;
        while ((m = re.exec(fin.data))) {
          if (!esPalabra(m[0])) continue;
          var sig = fin.splitText(m.index + m[0].length); fin.__visto = fin.data; sig.before(crear('i', m[0])); fin = sig; re.lastIndex = 0; n++;
        }
        fin.__visto = fin.data;
      });
    });
    JUNTAS.forEach(function (j) {
      var c = D.querySelector(j[0]), d = D.querySelector(j[2]); if (!c || !d) return;
      var t = [].map.call(c.querySelectorAll(j[1]), function (x) { return texto(x); }).join(' '), ya = d.__junta;
      if (ya && ya.getAttribute('data-de') === t) { n++; return; }
      if (ya) ya.remove(); d.__junta = null; if (esPalabra(t)) { d.after(d.__junta = crear('b', t)); d.__junta.style.textAlign = 'center'; n++; } else if (j[1].indexOf('activo') > 0) n++;
    });
    var u = SUELTA[PAG], x = u && D.querySelector(u[0]);
    if (x) {
      var d = x.closest(u[1]) || D.querySelector(u[1]), t2 = (x.tagName === 'IMG' ? x.alt : texto(x)).replace(/[^\u0a80-\u0aff\s?!.,]/g, '').trim(); D.querySelectorAll('.suena-suelta').forEach(function (o) { if (o.previousSibling !== d || o.getAttribute('data-de') !== t2) o.remove(); });
      if (d && !(d.nextSibling && d.nextSibling.classList && d.nextSibling.classList.contains('suena-suelta')) && (esPalabra(t2) || x.tagName === 'IMG' && gujarati(t2))) { var s2 = crear('b', t2); s2.classList.add('suena-suelta'); d.after(s2); }
      n++;
    }
    if (PAG === 'leccion_letra' && aclarar()) n++;
    if (n || D.querySelector('.frase-rom')) mostrar('suena');
  }

  /* ── el modo lento ── */
  var LENTO = 0.75, PROPIA = /^(practica|leccion_palabra|lectura|real|frases_karaoke|frases_pronuncia|recorrido)$/;   // estas ya traen su propio control
  var NO_VOZ = /correcto|musica|m[uú]sica|efecto|acierto|victoria|aplauso|fondo|\/recorrido\/|^blob:/i, sonando = [], lento = leer('audio_lento', '0') === '1';
  function ajustar(el) {
    var voz = el.tagName === 'AUDIO' && !NO_VOZ.test(el.currentSrc && el.getAttribute('src') === null ? el.currentSrc : el.src || ''), v = lento && voz ? LENTO : 1;
    if (v !== 1 ? el.playbackRate >= 1 : el.__lento) { el.defaultPlaybackRate = v; el.playbackRate = v; el.__lento = v !== 1; }
    if (voz && sonando.indexOf(el) < 0) { sonando.push(el); if (sonando.length > 40) sonando.shift(); }
  }
  if (!PROPIA.test(PAG) && window.HTMLMediaElement) {
    var tocar = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { try { ajustar(this); if (this.tagName === 'AUDIO' && !NO_VOZ.test(this.src)) mostrar('lento'); } catch (e) {} return tocar.apply(this, arguments); };
  }
  var CON_AUDIO = /^(flash|mira|tarjetas|tip|bloques|cualva|dialogos|transforma|pfd|pfd_repaso|aprende|compone|generador|piensa|repaso|leccion_notas|vuelven|firme|ya_puedo|video|video_interactivo|dictado|backwards|reto|juego|leccion_letra|leccion_plana|reto_flash|frases_(presenta|dictado|flex|compone|backwards|reto)|especial_.*)$/;

  window.SuenaComo = function (t) { return crear('b', t); };   // para medir cuánto ocupa (escena_alto.js)
  /* ── los botones ── */
  window.AudioLento = { mostrar: function () { if (barra || D.readyState !== 'loading') mostrar('lento'); else D.addEventListener('DOMContentLoaded', function () { mostrar('lento'); }); } };
  var barra, B = {};
  function mostrar(cual) { if (!barra) armar(); if (B[cual]) { B[cual].hidden = false; barra.hidden = false; if (cual === 'suena') B.clase.hidden = false; } }
  function pintar() {
    var s = leer('suena_como', '1') === '1'; RAIZ.classList.toggle('sin-suena', !s);
    if (B.suena) { B.suena.setAttribute('aria-pressed', s); B.suena.title = s ? 'Ocultar cómo suena' : 'Mostrar cómo suena'; }
    if (B.lento) { B.lento.setAttribute('aria-pressed', lento); B.lento.title = lento ? 'Volver a la velocidad normal' : 'Escuchar más lento'; }
  }
  function armar() {
    barra = D.createElement('div'); barra.className = 'ay-barra no-print'; barra.hidden = true; barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Ayudas');
    barra.innerHTML = '<button type="button" class="ay-b" data-ay="lento" hidden>🐢 Audio lento</button><button type="button" class="ay-b" data-ay="suena" hidden>👄 Cómo suena</button><a class="ay-b ay-q" data-ay="clase" hidden href="' + (PAG === 'traductor' ? 'https://piensaengujarati.com/' : '') + 'como_suena.html" aria-label="Clase rápida: cómo se lee" title="Clase rápida: cómo se lee">?</a>';
    [].forEach.call(barra.children, function (b) { B[b.dataset.ay] = b; });
    B.lento.onclick = function () { lento = !lento; guardar('audio_lento', lento ? '1' : '0'); sonando.forEach(ajustar); pintar(); };
    B.suena.onclick = function () { guardar('suena_como', leer('suena_como', '1') === '1' ? '0' : '1'); pintar(); };
    var nav = D.querySelector('.nav-bar, nav.barra'), w = D.querySelector('.wrap'), aqui = D.querySelector('[data-ay-aqui]');
    if (aqui) aqui.appendChild(barra); else if (nav) { while (nav.nextElementSibling && /^(top-progress|progreso-top)$/.test(nav.nextElementSibling.className)) nav = nav.nextElementSibling; nav.after(barra); }
    else if (w) w.insertBefore(barra, w.firstChild); else D.body.insertBefore(barra, D.body.firstChild);
    pintar();
  }

  /* «Suena»: k, l, ṭ, ḍ y el punto de encima de Source Sans 3 (SIL OFL). La letra que manda Google Fonts no trae ese punto y el navegador lo sacaba de otra. */
  var CSS = '@font-face{font-family:"Suena";font-style:normal;font-weight:200 900;font-display:swap;src:url(data:font/woff2;base64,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) format("woff2");unicode-range:U+004B,U+006B,U+004C,U+006C,U+1E0C-1E0D,U+1E6C-1E6D,U+02B3,U+0307,U+0323,U+207F}' +
    '.suena,.frase-rom{font-family:"Suena","Source Sans 3",system-ui,sans-serif}' +
    '.suena{font-weight:400;font-style:normal;letter-spacing:0;text-transform:none;color:inherit;-webkit-text-fill-color:currentColor;opacity:.82;line-height:1.4;white-space:pre-line}' +
    '.suena b{font-weight:600;color:inherit}.suena small{font-size:.86em;opacity:.8}.suena-b,.suena-c{display:block}.suena-b{font-size:1rem;margin:4px 0 6px}.barra-inner>.suena,.dialogue-line .suena{text-align:center}.suena-br{display:inline!important}.suena-br:before{content:"\\A";white-space:pre}.sin-suena .suena-br{display:none!important}.suena-c{font-size:.82rem;margin:1px 0 2px}.suena-i{font-size:.9em;font-style:italic;margin-left:.25em}' +
    '.suena-p{display:block;font-size:15px!important;font-weight:400;line-height:1.5;margin-top:6px;opacity:.92}td>.suena{display:block;font-size:15px!important;line-height:1.35}.suena-g{font-family:"Noto Serif Gujarati",serif;opacity:.85}html{touch-action:manipulation}' +
    '.ay-aclara{display:block;text-align:center;font-size:1.05rem;line-height:1.5;margin:14px auto 16px;max-width:34em;opacity:1}.ay-aclara .ay-gu{font-family:"Noto Serif Gujarati",serif;font-size:1.15em}' +
    '.sin-suena .suena,.sin-suena .frase-rom{display:none!important}' +
    '.ay-barra{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:10px 16px 0;margin:0 auto;width:100%;box-sizing:border-box}.ay-barra[hidden],.ay-b[hidden]{display:none!important}' +
    '.ay-b{font:600 .86rem/1 "Source Sans 3",system-ui,sans-serif;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid rgba(190,138,58,.65);background:transparent;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '.ay-q{display:inline-grid;place-items:center;min-width:36px;padding:0;text-decoration:none}.ay-b[aria-pressed=true]{background:#b98a3a;border-color:#b98a3a;color:#1f1712}.ay-b:focus-visible{outline:3px solid #e2b45c;outline-offset:2px}' +
    '@media (orientation:landscape) and (max-height:600px){.con-escena .ay-barra,.con-escena .suena-suelta{display:none!important}}' +
    '@media print{.ay-barra{display:none!important}}';
  var est = D.createElement('style'); est.textContent = CSS; D.head.appendChild(est);
  if (/^video/.test(PAG)) RAIZ.classList.add('con-escena');
  pintar();
  function empezar() {
    if (CON_AUDIO.test(PAG)) mostrar('lento');
    if (!R) return;
    repasar(); var pendiente = false;
    new MutationObserver(function (ms) {
      if (pendiente || ms.every(function (m) { return m.type === 'attributes' ? !/segmento|dialogue-line/.test(m.target.className) : m.target.closest && m.target.closest('.suena,.ay-barra') || [].every.call(m.addedNodes, function (x) { return x.classList && x.classList.contains('suena'); }) && [].every.call(m.removedNodes, function (x) { return x.classList && x.classList.contains('suena'); }); })) return;
      pendiente = true; requestAnimationFrame(function () { pendiente = false; repasar(); });
    }).observe(D.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', empezar); else empezar();
  if (PAG !== 'traductor' && PAG !== 'guia' && leer('guia_en', null)) { var gc = D.createElement('script'); gc.src = 'guia_chip.js'; D.head.appendChild(gc); }   // abrió esta actividad desde «Mi guía»: el botón para volver
})();
