/* real.js · «🎧 Voces reales» (Claude, Opus 5.5, 21-dic-2026; entrega 6 de los dos filtros, «Gujarati real»).
   Pedido de Rubén (18-dic): audios de gente real con «un rol muy relevante en las lecciones, ejercicios de comprensión de audio real».
   Diseño: _claude/recursos_progresivos/conceptos/DISENO_CONCEPTOS.md, parte 7. Datos: data/real/clips.json (recursos/real/construir_clips.py).
   Audios: audios/real/ (IndicVoices, AI4Bharat · CC BY 4.0; «nuestra voz»: Sarvam, solo en clips escogidos —Rubén, 21-dic 17:47—).
   ?leccion=1.3.1  los clips de esa lección, del más lento al más rápido (desde «Pasos finales para pensar en Gujarati»);
                   si la lección no tiene propios, los de las dos anteriores (data «recicla»; 22-dic, versión 123)
   #c/<id>         un clip solo (desde la lista) · #creditos  la página de créditos
   (nada)          la lista: todos los clips con «👂 conoces N de cada 10 palabras», ⭐ y «Solo lo de mis lecciones»
   Cada clip: 1. Escucha sin texto (también más lento; hasta 3 veces) · 2. ¿Qué oíste? (3 opciones) · 3. Míralo (texto, traducción y,
   marcado, lo de la lección; si tiene, compara con nuestra voz) · 4. Otra vez, sin mirar. No cambia lo que cuenta para completar la lección. */
(function () {
  'use strict';
  var app = document.getElementById('app'), HL = window.HastaLeccion || null, D = null;
  var LEC = new URLSearchParams(location.search).get('leccion'), VECES = 3, LENTO = 0.75;
  var CREDITO_URL = 'https://huggingface.co/datasets/ai4bharat/IndicVoices', CC_URL = 'https://creativecommons.org/licenses/by/4.0/deed.es';
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function poner(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  var sonido = null, boton = null;
  function callar() { try { if (sonido) sonido.pause(); } catch (e) {} if (boton) boton.classList.remove('sonando'); sonido = null; boton = null; }
  function oir(src, btn, lento, fin) {
    callar();
    sonido = new Audio(src); boton = btn || null;
    try { sonido.preservesPitch = true; } catch (e) {}
    sonido.playbackRate = lento ? LENTO : 1;
    if (btn) btn.classList.add('sonando');
    var s = sonido;
    s.onended = s.onerror = function () { if (btn) btn.classList.remove('sonando'); if (fin && s === sonido) fin(); };
    var p = s.play(); if (p && p.catch) p.catch(function () { if (btn) btn.classList.remove('sonando'); });
  }
  function barajar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function conNivel() { if (!HL) return false; var v = HL.valor(); return v !== null && (v === '0' || HL.indice(v) >= 0); }
  function idx(cod) { return HL ? HL.indice(cod) : 0; }
  // «👂 conoces N de cada 10 palabras»: con el vocabulario de tu lección (la publicada más alta hasta ella); sin lección, el de la suya
  function conoce(c) {
    var ls = Object.keys(c.k), v = conNivel() ? HL.valor() : c.l, mejor = null;
    if (v === '0') return 0;
    ls.forEach(function (l) { if (idx(l) >= 0 && idx(l) <= idx(v)) mejor = l; });
    return mejor ? c.k[mejor] : c.k[c.l] || 0;
  }
  function deTusLecciones(c) { return conNivel() && HL.valor() !== '0' && idx(c.l) <= idx(HL.valor()); }
  function nombreConcepto(id) { var C = HL && HL.conceptos(); return C && C.conceptos[id] ? C.conceptos[id].n : ''; }
  function texto(c) {   // las letras que todavía no lees, atenuadas (como en el tip); lo de la lección, marcado
    var ws = c.gu.split(' '), rs = {};
    c.rs.forEach(function (i) { rs[i] = 1; });
    return ws.map(function (w, i) {
      var lejos = HL && !HL.puede(c.wl[i]);
      return '<span class="w' + (lejos ? ' lejos' : '') + (rs[i] ? ' rl-marca' : '') + '">' + E(w) + '</span>';
    }).join(' ');
  }
  function credito() { return '<p class="rl-cred">' + E(D.credito) + ' · <a href="real.html#creditos">Créditos</a></p>'; }
  function datos(c) { return '<span>' + E(c.dur) + ' s</span><span>velocidad ' + E(c.vel) + '</span><span>' + E(c.voz) + '</span>'; }

  /* ---------- el ejercicio ---------- */
  var S = null;
  function ejercicio(ids, volver) {
    S = { ids: ids, i: 0, fase: 1, veces: 0, ok: 0, elegida: null, volver: volver, ops: null };
    pintar();
  }
  function pintar() {
    callar();
    var c = D.clips[S.ids[S.i]], n = S.ids.length, h = '';
    document.title = '🎧 Voces reales · Piensa en Gujarati';
    h += '<span class="badge">' + (LEC ? 'Lección ' + E(LEC) + ' · ' : '') + 'Gujarati real</span><h1>🎧 Voces reales</h1>';
    var rec = LEC && D.recicla && D.recicla[LEC];   // la lección no tiene voces propias: repasa las de las anteriores (diseño, parte 7)
    if (rec && S.fase === 1 && S.i === 0) h += '<p class="rl-rec">🔁 Repaso: voces de la lección ' + rec.map(E).join(' y ') + '</p>';
    if (n > 1) h += '<div class="cv-prog"><span style="width:' + Math.round(S.i / n * 100) + '%"></span></div><p class="cv-n">Audio ' + (S.i + 1) + ' de ' + n + '</p>';
    h += '<ol class="rl-pasos">' + ['Escucha', '¿Qué oíste?', 'Míralo', 'Otra vez'].map(function (t, k) {
      return '<li class="' + (k + 1 === S.fase ? 'on' : k + 1 < S.fase ? 'ya' : '') + '">' + E(t) + '</li>'; }).join('') + '</ol>';
    h += '<div class="cv-carta rl-carta">';
    if (S.fase === 1) {
      var quedan = VECES - S.veces;
      h += '<p class="rl-ins">Escucha a una persona de Gujarat. Todavía sin texto: trata de entender la idea.</p>' +
        '<div class="rl-oir"><button type="button" class="rl-b" id="oir"' + (quedan ? '' : ' disabled') + '>▶ Escuchar</button>' +
        '<button type="button" class="rl-b sec" id="lento"' + (quedan ? '' : ' disabled') + '>🐢 Más lento</button></div>' +
        '<p class="rl-veces">' + (S.veces ? 'Lo escuchaste ' + S.veces + (S.veces === 1 ? ' vez' : ' veces') + ' de ' + VECES : 'Puedes escucharlo hasta ' + VECES + ' veces') + '</p>' +
        '<div class="rl-datos">' + datos(c) + '</div>';
    } else if (S.fase === 2) {
      if (!S.ops) S.ops = barajar(c.ops.map(function (o, k) { return { t: o, ok: k === 0 }; }));
      h += '<p class="cv-es">' + E(c.preg) + '</p><div class="rl-ops">' + S.ops.map(function (o, k) {
        var cls = S.elegida === null ? '' : o.ok ? ' ok' : k === S.elegida ? ' mal' : '';
        return '<button type="button" class="rl-o' + cls + '" data-k="' + k + '"' + (S.elegida === null ? '' : ' disabled') + '>' + E(o.t) + '</button>'; }).join('') + '</div>';
      if (S.elegida !== null) h += '<p class="rl-res ' + (S.ops[S.elegida].ok ? 'bien">✓ ¡Bien! Lo entendiste.' : 'mal">No era esa. Mira el texto y vuelve a escucharlo.') + '</p>';
      else h += '<div class="rl-oir"><button type="button" class="rl-b sec" id="oir">▶ Escuchar otra vez</button></div>';
    } else if (S.fase === 3) {
      var cs = c.cs.filter(function (k) { var C = HL && HL.conceptos(); return C && C.conceptos[k] && C.conceptos[k].nv === c.l; });
      h += '<p class="gu rl-gu">' + texto(c) + '</p><p class="rl-es">' + E(c.es) + '</p>' +
        (cs.length ? '<p class="rl-con">Marcado, lo de la lección: ' + cs.map(function (k) { return '<span class="hl-con hl-ya">🎓 ' + E(nombreConcepto(k)) + '</span>'; }).join(' ') + '</p>' : '') +
        '<div class="rl-oir"><button type="button" class="rl-b" id="oir">▶ Voz real</button><button type="button" class="rl-b sec" id="lento">🐢 Más lento</button></div>';
      if (c.s) h += '<div class="rl-compara"><p>Compara con nuestra voz: así suena la misma frase en la app.</p>' +
        '<div class="rl-oir"><button type="button" class="rl-b" id="real2">▶ Voz real</button><button type="button" class="rl-b nuestra" id="nuestra">▶ Nuestra voz</button></div></div>';
    } else {
      h += '<p class="rl-ins">Ahora escúchalo otra vez, sin mirar. ¿Lo entiendes mejor?</p>' +
        '<div class="rl-oir"><button type="button" class="rl-b" id="oir">▶ Escuchar</button><button type="button" class="rl-b sec" id="lento">🐢 Más lento</button></div>' +
        '<details class="rl-ver"><summary>Ver el texto otra vez</summary><p class="gu rl-gu">' + texto(c) + '</p><p class="rl-es">' + E(c.es) + '</p></details>';
    }
    h += '</div>';
    var sig = S.fase === 1 ? (S.veces ? 'Ya lo escuché →' : '') : S.fase === 2 ? (S.elegida !== null ? 'Míralo →' : '') : S.fase === 3 ? 'Otra vez, sin mirar →'
      : (S.i + 1 < n ? 'Siguiente audio →' : 'Terminar →');
    h += '<div class="botones cv-bot">' + (sig ? '<button class="btn sabe" type="button" id="sig">' + sig + '</button>' : '') + '</div>' + credito();
    app.innerHTML = h;
    var b = document.getElementById('oir'), l = document.getElementById('lento');
    function escuchar(lento, btn) {
      if (S.fase === 1) { if (S.veces >= VECES) return; S.veces++; }
      oir(c.a, btn, lento, function () { if (S.fase === 1) pintar(); });
      if (S.fase === 1) { var r = app.querySelector('.rl-veces'); if (r) r.textContent = 'Lo escuchaste ' + S.veces + (S.veces === 1 ? ' vez' : ' veces') + ' de ' + VECES; }
    }
    if (b) b.onclick = function () { escuchar(false, b); };
    if (l) l.onclick = function () { escuchar(true, l); };
    var r2 = document.getElementById('real2'), nu = document.getElementById('nuestra');
    if (r2) r2.onclick = function () { oir(c.a, r2); };
    if (nu) nu.onclick = function () { oir(c.s, nu); };
    app.querySelectorAll('.rl-o').forEach(function (o) {
      o.onclick = function () { S.elegida = +o.getAttribute('data-k'); if (S.ops[S.elegida].ok) S.ok++; pintar(); };
    });
    var s = document.getElementById('sig');
    if (s) s.onclick = function () {
      if (S.fase < 4) { S.fase++; pintar(); if (S.fase === 3) { var x = document.getElementById('oir'); if (x) oir(c.a, x); } }
      else if (S.i + 1 < n) { S.i++; S.fase = 1; S.veces = 0; S.elegida = null; S.ops = null; pintar(); }
      else fin();
      window.scrollTo(0, 0);
    };
  }
  function fin() {
    callar();
    var n = S.ids.length;
    if (LEC) { poner('real_hecha_' + LEC.replace(/\./g, '_'), '1'); if (window.Progreso) Progreso.hecho(); }
    app.innerHTML = '<span class="badge">Gujarati real</span><h1>🎧 Voces reales</h1>' +
      '<div class="cv-final"><div class="cv-puntos">' + S.ok + ' de ' + n + '</div><p>' + (n > 1 ? 'Entendiste la idea de ' + S.ok + ' de ' + n + ' personas de Gujarat.' :
        S.ok ? 'Entendiste la idea.' : 'Esta vez no. Vuelve a escucharlo cuando quieras.') + '</p>' +
      '<p class="rl-ins">Así habla la gente: más rápido y a su manera. Cada vez lo vas a entender mejor.</p></div>' +
      '<div class="botones cv-bot">' + (LEC ? '<a class="btn sabe" href="leccion_pensarEnGUJ.html?leccion=' + encodeURIComponent(LEC) + '">← Volver a la lección</a>' : '') +
      '<a class="btn otra" href="real.html">🎧 Todas las voces reales</a></div>' + credito();
  }

  /* ---------- la lista ---------- */
  function lista() {
    callar();
    document.title = '🎧 Gujarati real · Piensa en Gujarati';
    var ids = [];
    Object.keys(D.lecciones).filter(function (L) { return !(D.recicla && D.recicla[L]); })   // las prestadas ya salen en su lección
      .sort(function (a, b) { return idx(a) - idx(b); }).forEach(function (L) { ids = ids.concat(D.lecciones[L]); });
    var solo = HL && HL.solo('real'), mios = ids.filter(function (i) { return deTusLecciones(D.clips[i]); });
    var vis = solo ? mios : ids;
    var h = '<span class="badge">Gente real</span><h1>🎧 Gujarati real</h1>' +
      '<p class="sub">Personas de Gujarat hablando a su manera: más rápido y con su acento. Escucha primero sin texto; después lo ves.</p>' +
      '<div id="hl"></div>' + (HL ? HL.cuenta('real', mios.length, ids.length, ids.length - mios.length) : '');
    var antes = null;
    vis.forEach(function (i) {
      var c = D.clips[i];
      if (c.l !== antes) { h += '<h2 class="rl-lec">Lección ' + E(c.l) + '</h2>'; antes = c.l; }
      var et = !conNivel() ? '' : deTusLecciones(c) ? '<span class="hl-con hl-ya">⭐ de tus lecciones</span>'
        : '<span class="hl-con hl-luego">🎓 mejor después de la ' + E(c.l) + '</span>';
      h += '<a class="item rl-item" href="#c/' + encodeURIComponent(i) + '"><div class="tx"><div class="rl-pr">' + E(c.preg) + '</div>' +
        '<div class="rl-datos"><span>👂 conoces ' + conoce(c) + ' de cada 10 palabras</span>' + datos(c) + (c.s ? '<span>🔁 con nuestra voz</span>' : '') + '</div>' +
        (et ? '<div class="hl-et">' + et + '</div>' : '') + '</div><span class="rl-ir">▶</span></a>';
    });
    h += '<p class="rl-cred"><a href="#creditos">Créditos de los audios</a></p>';
    app.innerHTML = h;
    if (HL) HL.barra('hl');
  }
  function creditos() {
    callar();
    document.title = 'Créditos · Gujarati real';
    app.innerHTML = '<span class="badge">Gujarati real</span><h1>Créditos</h1><div class="cv-carta rl-carta" style="text-align:left">' +
      '<p>Las voces de «🎧 Gujarati real» son de <b>IndicVoices</b>, de AI4Bharat (IIT Madras): personas de Gujarat que hablaron libremente o en conversaciones por teléfono. ' +
      'Se usan con la licencia <a href="' + CC_URL + '" rel="noopener">Creative Commons Atribución 4.0 (CC BY 4.0)</a>.</p>' +
      '<p>El texto de cada audio es el de IndicVoices, tal como lo escribieron ellos (a veces con la ortografía del habla). ' +
      'Las traducciones, las preguntas y lo que se marca son de Piensa en Gujarati.</p>' +
      '<p>«Nuestra voz», para comparar, es la voz de Sarvam que usa toda la app.</p>' +
      '<p><a href="' + CREDITO_URL + '" rel="noopener">IndicVoices en Hugging Face</a></p></div>' +
      '<div class="botones cv-bot"><a class="btn otra" href="real.html">← Gujarati real</a></div>';
  }

  function ruta() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (h === 'creditos') return creditos();
    if (h.indexOf('c/') === 0 && D.clips[h.slice(2)]) return ejercicio([h.slice(2)], 'lista');
    if (LEC) {
      var ids = D.lecciones[LEC];
      if (ids && ids.length) return ejercicio(ids.slice(), 'leccion');
      app.innerHTML = '<span class="badge">Gujarati real</span><h1>🎧 Voces reales</h1><p class="sub">Esta lección todavía no tiene voces reales.</p>' +
        '<div class="botones"><a class="btn otra" href="real.html">🎧 Todas las voces reales</a></div>';
      return;
    }
    lista();
  }
  if (HL) { HL.alCambiar(function () { if (!LEC && !location.hash) lista(); }); HL.alFiltrar('real', function () { lista(); }); }
  window.addEventListener('hashchange', ruta);
  var nav = document.getElementById('nav-atras');
  if (nav && LEC) nav.href = 'leccion_pensarEnGUJ.html?leccion=' + encodeURIComponent(LEC);
  Promise.all([fetch('data/real/clips.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('404'); return r.json(); }),
    HL ? HL.cargar() : null]).then(function (x) { D = x[0]; ruta(); })
    .catch(function () { app.innerHTML = '<p class="cargando">No se pudo cargar. Revisa tu conexión.</p>'; });
})();
