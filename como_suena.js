/* como_suena.js (Claude, 27-dic-2026) — «👄 Cómo suena»: la clase súper rápida de pronunciación (Rubén, 27-dic).
   Explica en un par de minutos cómo leer el «(suena como: …)» que lleva todo el curso. Lo escrito sale de romanizar.js, así siempre coincide con las demás pantallas. */
(function () {
  'use strict';
  var A = 'audios/clase_1_1/audio_m_', S = [
    ['Como en español', 'Léelas tal como se ven.', [
      ['ll', 'જ', 'Como en «lluvia».', 'જીવન', 'vida', A + 'jiivan.mp3'],
      ['j', 'હ', 'Como en «jamón», pero suave.', 'હાથ', 'mano', A + 'haath.mp3'],
      ['ch', 'ચ', 'Como en «chocolate».', 'ચા', 'té', A + 'chaa.mp3'],
      ['sh', 'શ', 'Como cuando pides silencio: «shhh».', 'શહેર', 'ciudad', A + 'shaher.mp3'],
      ['gu', 'ગ', 'Con e, i: como en «guitarra».', 'ગીત', 'canción', A + 'giit.mp3']],
      '👀 <b>Ojo con <span lang="gu">હ</span> y <span lang="gu">જ</span>:</b> en las lecciones de letras están escritas «ha» y «ja», como en inglés. Aquí van como en español: <span lang="gu">હ</span> es <b>j</b> y <span lang="gu">જ</span> es <b>ll</b>. El sonido es el mismo.'],
    ['La વ cambia', 'Depende de la letra de antes. En algunas palabras oirás las dos maneras, y las dos están bien.', [
      ['v', 'વ', 'Entre vocales, y detrás de r, l y t.', 'દરવાજો', 'puerta', A + 'darvaajo.mp3'],
      ['u', 'વ', 'Detrás de p o sh, como en «agua».', 'વિશ્વ', 'universo', A + 'vishva.mp3'],
      ['v · u', 'વ', 'Detrás de m, n, k, g o s se oyen las dos.', 'જમવા', 'para comer', A + 'jamvaa.mp3']]],
    ['Con un punto debajo', 'La punta de la lengua se dobla hacia atrás y toca el paladar.', [
      ['ṭ', 'ટ', 'Una t con la lengua en el paladar.', 'મોટું', 'grande', A + 'motu(m).mp3'],
      ['ḍ', 'ડ', 'Una d con la lengua en el paladar.', 'આજે ઠંડી છે.', 'Hoy hace frío.', 'audios/cualva/cv_che_hoy_e1.mp3'],
      ['ṛ', 'ડ', 'Entre vocales, la ડ suena casi como la r de «pero».', 'થોડું', 'un poco', A + 'thodu(m).mp3'],
      ['ṇ', 'ણ', 'Una n con la lengua en el paladar.', 'પાણી', 'agua', A + 'paanii.mp3']]],
    ['Con un punto encima', 'Salen con un soplo de aire. Pon la mano frente a la boca: tienes que sentirlo.', [
      ['k\u0307', 'ખ', 'Una k con un soplo de aire.', 'ખુશ', 'contento', A + 'khush.mp3'],
      ['ċh', 'છ', 'Una ch con un soplo de aire.', 'છોકરો', 'niño', A + 'chokro.mp3'],
      ['ḃ', 'ભ', 'Una b con un soplo de aire.', 'ભેટ', 'regalo', A + 'bhet.mp3']],
      'Lo mismo con las demás: <b>ġ</b> <span lang="gu">ઘ</span> · <b>ṫ</b> <span lang="gu">થ</span> · <b>ḋ</b> <span lang="gu">ધ</span>. Y con los dos puntos: <b>ṭ\u0307</b> <span lang="gu">ઠ</span> · <b>ḍ\u0307</b> <span lang="gu">ઢ</span>.'],
    ['Tres especiales', 'Escúchalas varias veces: se aprenden de oído.', [
      ['lʳ', 'ળ', 'Está entre la l y la r, y no es ninguna de las dos. Es de los sonidos más difíciles.', 'ફળ', 'fruta', A + 'fall.mp3'],
      ['rⁿ', 'ણ', 'Una r suave que sale por la nariz.', 'આપણે', 'nosotros', A + 'aapne.mp3'],
      ['ā', 'આ  ા', 'Una a con la boca bien abierta.', 'આરામ', 'descanso', A + 'aaram.mp3']]]
  ];
  /* ⚡ Lectura flash (idea de Rubén, 27-dic): los repasos de letras de la 1.1.1 a la 1.4.3, en orden, para quien no quiere hacer las 15 lecciones. Cada uno trae también las letras anteriores. */
  var FLASH = [['1.1.1', 'ક મ છ · અ આ એ ઓ'], ['1.1.2', 'સ ર હ · ઉ'], ['1.1.3', 'ન ત શ · ઇ ઈ'], ['1.2.1', 'ણ પ વ · ઊ'], ['1.2.2', 'જ થ ય · ઐ'], ['1.2.3', 'દ બ લ · ઔ'],
    ['1.3.1', 'ખ ગ ચ · ઋ'], ['1.3.2', 'ટ ડ ધ · ઍ ઑ'], ['1.3.3', 'ફ ભ ળ'], ['1.4.1', 'ઘ ઝ ઠ ઢ'], ['1.4.2', 'ષ ત્ર ર્થ'], ['1.4.3', 'ક્ષ જ્ઞ ઞ']];
  /* ⏩ En el habla rápida: la હ y la વ de adentro se comen, y la «a» de antes de ય también (Rubén, 27-dic) */
  function rapida() {
    var L = [['બહેન', 'hermana'], ['નહિ', 'no'], ['બહુ', 'mucho'], ['થયું', 'pasó'], ['ગયા', 'fueron'], ['કરવાનું', 'hacer'], ['રાખવું', 'guardar, mantener'], ['કરી હતી', 'había hecho'], ['કરતા હતા', 'hacían']];
    return !(window.Romanizar && Romanizar.rapida) ? '' : '<h2 class="cs-sec" id="rapido">En el habla rápida</h2><p class="cs-sub">Al hablar rápido, la gente se come algunas letras, no siempre las mismas. Al lado de la frase verás cómo queda: «rápido: ben». La <span lang="gu">વ</span> pegada a otra consonante a veces se calla y le deja su vocal: <b>rāk̇vu</b> se oye <b>rāk̇u</b>. Al principio de la palabra, la <span lang="gu">હ</span> y la <span lang="gu">વ</span> siempre suenan, menos cuando dos palabras terminan igual y se juntan: <b>kari’ti</b>, <b>kartā’tā</b>.</p><div class="cs-rap">' +
      L.map(function (x) { return '<div><span class="cs-w" lang="gu">' + x[0] + '</span><span class="cs-r"><b>' + E(suena(x[0]).split(' o ')[0]) + '</b> → <b>' + E(Romanizar.rapidas(x[0])[0][1]) + '</b><small>' + x[1] + '</small></span></div>'; }).join('') + '</div>';
  }
  function hechos(x) { try { if (x) localStorage.setItem('flash_hechos', JSON.stringify(x)); return JSON.parse(localStorage.getItem('flash_hechos') || '[]'); } catch (e) { return x || []; } }
  var q = new URLSearchParams(location.search).get('flash'), H = hechos();
  if (q && FLASH.some(function (f) { return f[0] === q; })) { if (H.indexOf(q) < 0) hechos(H = H.concat(q)); try { history.replaceState(null, '', 'como_suena.html#flash'); } catch (e) {} }
  function flash() {
    var toca = FLASH.findIndex(function (f) { return H.indexOf(f[0]) < 0; });
    return '<h2 class="cs-sec" id="flash">⚡ Lectura flash</h2><p class="cs-sub">¿Quieres reconocer las letras sin hacer todas las lecciones? Haz estos 12 repasos en orden. Cada uno suma letras nuevas y repite las de antes.</p>' +
      '<div class="cs-f">' + FLASH.map(function (f, i) {
        var ya = H.indexOf(f[0]) >= 0;
        return '<a class="' + (ya ? 'ya' : i === toca ? 'toca' : '') + '" href="reto_flash.html?repaso=' + f[0] + '&next=' + encodeURIComponent('como_suena.html?flash=' + f[0] + '#flash') + '"><span class="n">' + (ya ? '✓' : i + 1) + '</span><span class="l" lang="gu">' + f[1] +
          '<small lang="es">Repaso de la ' + f[0] + (ya ? ' · hecho' : i === toca ? (i ? ' · sigue por aquí' : ' · empieza por aquí') : '') + '</small></span><span aria-hidden="true">→</span></a>'; }).join('') + '</div>';
  }
  function E(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function suena(g) { var r = window.Romanizar ? Romanizar(g) : ''; var o = window.Romanizar && Romanizar.otra && g.indexOf(' ') < 0 ? Romanizar.otra(g) : ''; return (/[.?!]/.test(g) ? r : r.toLowerCase()) + (o ? ' o ' + o : ''); }
  var n = 0, app = document.getElementById('app'), au = new Audio(), cola = [];
  app.innerHTML = '<span class="badge">Pronunciación</span><h1>👄 Cómo suena</h1>' +
    '<p class="cs-lead">¿Todavía no has hecho las lecciones de lectura, o solo quieres una idea de cómo se pronuncia? Con esta clase rápida ya puedes leer el «(suena como: …)» que va al lado del gujarati en todo el curso.</p>' +
    '<div class="cs-dos"><button type="button" class="cs-todo" id="todo">▶ Oír todos</button><a class="cs-todo" href="#flash">⚡ Lectura flash</a></div>' +
    S.map(function (g) {
      return '<h2 class="cs-sec">' + E(g[0]) + '</h2><p class="cs-sub">' + E(g[1]) + '</p>' + (g[3] ? '<p class="cs-ojo">' + g[3] + '</p>' : '') + '<div class="cs-l">' + g[2].map(function (x) {
        return '<div class="cs-c" data-a="' + E(x[5]) + '" id="s' + (n++) + '"><div class="cs-s">' + E(x[0]) + '<small lang="gu">' + E(x[1]) + '</small></div><div><p class="cs-d">' + E(x[2]) + '</p><div class="cs-w" lang="gu">' + E(x[3]) + '</div>' +
          '<p class="cs-r">(<small>suena como:</small> <b lang="gu-Latn">' + E(suena(x[3])) + '</b>)</p><p class="cs-e">' + E(x[4]) + '</p>' +
          '<div class="cs-b"><button type="button" data-v="1">▶ Oír</button><button type="button" data-v=".7">🐢 Lento</button></div></div></div>'; }).join('') + '</div>';
    }).join('') +
    rapida() + flash() + '<h2 class="cs-sec">Dos ayudas en todo el curso</h2><p class="cs-lead">Arriba de cada pantalla están <b>👄 Cómo suena</b>, para mostrarlo o esconderlo, y <b>🐢 Audio lento</b>, para oír todo más despacio. Se quedan como los dejes.</p>';
  if (/^#(flash|rapido)$/.test(location.hash)) document.getElementById(location.hash.slice(1)).scrollIntoView();
  function tocar(c, v, fin) {
    [].forEach.call(document.querySelectorAll('.sonando'), function (x) { x.classList.remove('sonando'); });
    c.classList.add('sonando'); au.onended = au.onerror = function () { c.classList.remove('sonando'); if (fin) setTimeout(fin, 500); };
    au.src = c.dataset.a; au.defaultPlaybackRate = v; au.playbackRate = v; var p = au.play(); if (p && p.catch) p.catch(function () {});
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'todo') { cola = [].slice.call(document.querySelectorAll('.cs-c')); (function sig() { var c = cola.shift(); if (c) { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); tocar(c, 1, sig); } })(); return; }
    cola = []; tocar(b.closest('.cs-c'), +b.dataset.v);
  });
})();
