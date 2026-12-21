/* cualva.js · «⚖️ ¿Cuál va?» (Claude, Opus 5.5, 21-dic-2026; entrega 3 de los dos filtros).
   Pedido de Rubén (21-dic 10:32): «Nos falta una herramienta para practicar: Cuándo usar una palabra o la otra.
   Ej. cuando usar હશે en lugar de થશે o જુદા en lugar de અલાગ». Diseño: _claude/recursos_progresivos/conceptos/DISENO_CONCEPTOS.md, parte 6.
   Datos: data/cualva/cualva.json (recursos/cualva/construir_cualva.py). Audios: audios/cualva/.
   #            la lista de pares, con el selector «Llegué hasta la lección…», sus etiquetas (hasta_leccion.js) y ⭐ si ya lo dominas
   #<par>       «La diferencia» (la primera vez) y luego «Practica»: rondas de 6, primero las oraciones que ya lees
   #<par>/dif   vuelve a «La diferencia»
   #mezcla      «🔀 Mezcla» (entrega 4): 8 oraciones de los pares de tus lecciones (sin lección elegida: de los que ya lees),
                primero las que fallaste (cv_fallos: «par:n» de cada oración fallada; sale de la lista cuando la aciertas)
   Dominado: una ronda de 6 de 6, o dos de 5 de 6 (se guarda en este navegador: cv_dom_<par>, cv_cinco_<par>). */
(function () {
  'use strict';
  var app = document.getElementById('app'), HL = window.HastaLeccion || null, D = null, PAR = {};
  var LAS_DOS = 'las dos', RONDA = 6, MEZCLA = 8;
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function poner(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  var sonido = null;
  function oir(src, btn) {
    try { if (sonido) sonido.pause(); } catch (e) {}
    sonido = new Audio(src);
    if (btn) { btn.classList.add('sonando'); sonido.onended = sonido.onerror = function () { btn.classList.remove('sonando'); }; }
    var p = sonido.play(); if (p && p.catch) p.catch(function () { if (btn) btn.classList.remove('sonando'); });
  }
  function dominado(id) { return leer('cv_dom_' + id) === '1'; }
  function fallos() { try { var f = JSON.parse(leer('cv_fallos') || '[]'); return Array.isArray(f) ? f : []; } catch (e) { return []; } }
  function anotar(it, mal) {   // la oración fallada queda para repasar; acertada, sale
    var f = fallos(), k = it._p.id + ':' + it._k, i = f.indexOf(k);
    if (mal && i < 0) f.push(k); else if (!mal && i >= 0) f.splice(i, 1); else return;
    poner('cv_fallos', JSON.stringify(f.slice(-60)));
  }
  function estados() {
    var st = {};
    D.pares.forEach(function (p) { st[p.id] = HL ? HL.estado('cualva', p.id, p.lee) : { html: '', lejos: false, star: true }; });
    return st;
  }
  function conNivel() { if (!HL || !HL.conceptos()) return false; var v = HL.valor(); return v !== null && (v === '0' || HL.indice(v) >= 0); }
  function paraMezcla(st) {   // los pares de tus lecciones; sin lección elegida, los que ya lees
    st = st || estados(); var n = conNivel();
    return D.pares.filter(function (p) { return n ? st[p.id].star : !st[p.id].lejos; });
  }
  function pendientes(pool) {
    var ids = {}; pool.forEach(function (p) { ids[p.id] = 1; });
    return fallos().filter(function (k) { var x = k.split(':'), p = PAR[x[0]]; return p && ids[p.id] && p.items[+x[1]]; }).length;
  }
  function hueco(gu, txt, cls) {   // la oración con el hueco (o con lo elegido)
    var x = gu.split('___');
    return E(x[0]) + '<span class="cv-hueco' + (cls ? ' ' + cls : '') + '">' + (txt ? E(txt) : '&nbsp;') + '</span>' + E(x[1] || '');
  }

  /* ---------- lista ---------- */
  function lista() {
    document.title = '¿Cuál va? · Piensa en Gujarati';
    var st = estados();
    var vis = HL ? HL.ordenar(D.pares, function (p) { return st[p.id]; }) : D.pares.slice();
    var solo = HL && HL.solo('cualva'), mios = D.pares.filter(function (p) { return st[p.id].star; }).length;
    var ocultos = solo ? vis.filter(function (p) { return !st[p.id].star; }).length : 0;
    if (solo) vis = vis.filter(function (p) { return st[p.id].star; });
    var hechos = D.pares.filter(function (p) { return dominado(p.id); }).length;
    var h = '<span class="badge">Para no confundirte</span><h1>⚖️ ¿Cuál va?</h1>' +
      '<p class="sub">Palabras que se parecen y no se usan igual. Mira la diferencia y practica: una oración, un hueco y tú eliges.</p>' +
      (HL ? '<div id="hl"></div>' + HL.cuenta('cualva', mios, D.pares.length, ocultos) : '') +
      (hechos ? '<p class="sub cv-hechos">⭐ Ya dominas ' + hechos + ' de ' + D.pares.length + '.</p>' : '');
    var pool = paraMezcla(st), nf = pendientes(pool);
    if (pool.length >= 2) h += '<a class="opcion cv-mezcla" href="#mezcla"><div class="cv-tx"><div class="t">🔀 Mezcla</div><div class="d">' + MEZCLA +
      ' oraciones de ' + (conNivel() ? 'los pares de tus lecciones' : 'los pares que ya lees') + ', primero las que fallaste.' +
      (nf ? ' Tienes ' + nf + ' para repasar.' : '') + '</div></div><span class="n">→</span></a>';
    vis.forEach(function (p) {
      h += '<a class="opcion cv-par' + (st[p.id].lejos ? ' hl-lejos' : '') + '" href="#' + E(p.id) + '"><div class="cv-tx">' +
        '<div class="t gu">' + E(p.tit) + '</div><div class="d">' + E(p.que) + '</div>' + st[p.id].html + '</div>' +
        (dominado(p.id) ? '<span class="cv-dom" title="Ya lo dominas">⭐</span>' : '') + '<span class="n">→</span></a>';
    });
    app.innerHTML = h;
    if (HL) HL.barra('hl');
    window.scrollTo(0, 0);
  }

  /* ---------- la diferencia ---------- */
  function diferencia(p) {
    document.title = p.tit + ' · ¿Cuál va?';
    poner('cv_visto_' + p.id, '1');
    var h = '<span class="badge">⚖️ ¿Cuál va? · La diferencia</span><h1 class="gu cv-tit">' + E(p.tit) + '</h1>' +
      '<p class="sub">' + E(p.que) + '</p>' + (HL ? HL.cabecera('cualva', p.id, p.lee) : '') + '<div class="cv-reglas">';
    p.reglas.forEach(function (r, i) {
      h += '<div class="cv-regla"><div class="cv-op gu">' + E(r.op) + '</div><p class="cv-txt">' + E(r.txt) + '</p>';
      r.ej.forEach(function (e, j) {
        h += '<div class="cv-ej"><button class="play" type="button" data-a="' + E(e.audio) + '" aria-label="Escuchar">▶</button>' +
          '<div><div class="gu">' + E(e.gu) + '</div><div class="es2">' + E(e.es) + '</div></div></div>';
      });
      h += '</div>';
    });
    h += '</div>' + (p.nota ? '<p class="cv-nota">💡 ' + E(p.nota) + '</p>' : '');
    var enl = (p.bloques || []).map(function (b) { return '<a href="bloques.html#' + E(b) + '">🧱 Su bloque</a>'; });
    h += (enl.length ? '<p class="cv-enl">' + enl.join(' · ') + '</p>' : '') +
      '<div class="botones cv-bot"><a class="btn sabe" href="#' + E(p.id) + '/practica">Practica →</a></div>';
    app.innerHTML = h;
    app.querySelectorAll('.play').forEach(function (b) { b.onclick = function () { oir(b.getAttribute('data-a'), b); }; });
    window.scrollTo(0, 0);
  }

  /* ---------- practica ---------- */
  function mezclar(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ronda(p) {   // 6 oraciones repartidas entre las respuestas, primero las que ya lee
    var leo = function (it) { return !HL || HL.puede(it.lee); };
    var grupos = {}, orden = [];
    mezclar(p.items.slice()).sort(function (a, b) { return (leo(b) ? 1 : 0) - (leo(a) ? 1 : 0); }).forEach(function (it) {
      if (!grupos[it.ok]) { grupos[it.ok] = []; orden.push(it.ok); }
      grupos[it.ok].push(it);
    });
    var r = [];
    while (r.length < Math.min(RONDA, p.items.length)) {
      orden.forEach(function (k) { if (grupos[k].length && r.length < RONDA) r.push(grupos[k].shift()); });
    }
    return mezclar(r);
  }
  function rondaMezcla(pool) {   // 8 oraciones: primero las falladas (las más recientes), luego una de cada par por vuelta
    var ids = {}, usadas = {}, r = [], viejas = {};
    var leo = function (it) { return !HL || HL.puede(it.lee); };
    pool.forEach(function (p) { ids[p.id] = 1; });
    fallos().slice().reverse().forEach(function (k) {
      var x = k.split(':'), p = PAR[x[0]], it = p && ids[p.id] && p.items[+x[1]];
      if (it && leo(it) && r.length < MEZCLA) { r.push(it); usadas[k] = 1; viejas[k] = 1; }
    });
    var colas = mezclar(pool.slice()).map(function (p) {
      return mezclar(p.items.filter(function (it) { return !usadas[p.id + ':' + it._k]; }))
        .sort(function (a, b) { return (leo(b) ? 1 : 0) - (leo(a) ? 1 : 0); });
    });
    while (r.length < MEZCLA && colas.some(function (c) { return c.length; }))
      colas.forEach(function (c) { if (c.length && r.length < MEZCLA) r.push(c.shift()); });
    return { items: mezclar(r), viejas: viejas };
  }
  var R = null;   // la ronda en curso: { p (null en la mezcla), mezcla, items, i, bien, viejas }
  function practica(p, nueva) {
    if (nueva || !R || R.p !== p) R = { p: p, items: ronda(p), i: 0, bien: 0 };
    pintar();
  }
  function mezcla(nueva) {
    if (nueva || !R || !R.mezcla) { var m = rondaMezcla(paraMezcla()); R = { p: null, mezcla: true, items: m.items, i: 0, bien: 0, viejas: m.viejas }; }
    if (!R.items.length) { location.hash = ''; return; }
    pintar();
  }
  function pintar() {
    if (R.i >= R.items.length) return final();
    var it = R.items[R.i], p = it._p;
    document.title = (R.mezcla ? 'Mezcla' : p.tit) + ' · ¿Cuál va?';
    var h = '<div class="cv-cab">' + (R.mezcla ? '<span class="badge">🔀 Mezcla</span>' : '<span class="badge">⚖️ <span class="gu">' + E(p.tit) + '</span></span>') +
      '<a class="cv-ver" href="#' + E(p.id) + '/dif">Ver la diferencia</a></div>' +
      '<div class="cv-prog"><span style="width:' + Math.round(R.i * 100 / R.items.length) + '%"></span></div>' +
      '<p class="cv-n">' + (R.i + 1) + ' de ' + R.items.length + '</p>' +
      '<div class="cv-carta">' + (R.mezcla ? '<p class="cv-de"><span class="gu">' + E(p.tit) + '</span>' +
        (R.viejas[p.id + ':' + it._k] ? ' · 🔁 la fallaste antes' : '') + '</p>' : '') + '<p class="cv-es">' + E(it.es) + '</p><p class="cv-gu gu" id="frase">' + hueco(it.gu) + '</p>' +
      (HL && !HL.puede(it.lee) ? '<p class="cv-lejos">' + HL.marca(it.lee) + '</p>' : '') + '</div>' +
      '<div class="cv-ops" id="ops">' + it.ops.map(function (o, k) {
        return '<button type="button" class="cv-o' + (o === LAS_DOS ? ' cv-dos' : ' gu') + '" data-k="' + k + '">' + E(o) + '</button>'; }).join('') + '</div>' +
      '<div id="res"></div>';
    app.innerHTML = h;
    app.querySelectorAll('.cv-o').forEach(function (b) { b.onclick = function () { responder(it, +b.getAttribute('data-k')); }; });
    window.scrollTo(0, 0);
  }
  function responder(it, k) {
    var elegida = it.ops[k], bien = elegida === it.ok;
    if (bien) R.bien++;
    anotar(it, !bien);
    app.querySelectorAll('.cv-o').forEach(function (b, j) {
      b.disabled = true;
      if (it.ops[j] === it.ok) b.classList.add('ok');
      else if (j === k) b.classList.add('mal');
    });
    document.getElementById('frase').innerHTML = hueco(it.gu, it.oye, 'lleno');
    var veredicto = bien ? '✓ ¡Bien!' : (it.ok === LAS_DOS && it.ops.indexOf(elegida) >= 0 && elegida !== LAS_DOS) ? 'Sí sirve, pero aquí sirven las dos.' : '✗ Va ' + it.ok + '.';
    document.getElementById('res').innerHTML = '<div class="cv-res ' + (bien ? 'bien' : 'mal') + '"><b class="' + (bien || it.ok === LAS_DOS ? '' : 'gu') + '">' + E(veredicto) + '</b>' +
      '<p>' + E(it.por) + '</p><div class="cv-oir"><button class="play" type="button" id="otra-vez" aria-label="Escuchar otra vez">▶</button><span class="gu">' + E(it.completa) + '</span></div></div>' +
      '<div class="botones cv-bot"><button class="btn sabe" type="button" id="sig">' + (R.i + 1 < R.items.length ? 'Siguiente →' : 'Ver cómo te fue →') + '</button></div>';
    var b = document.getElementById('otra-vez');
    b.onclick = function () { oir(it.audio, b); };
    oir(it.audio, b);
    document.getElementById('sig').onclick = function () { R.i++; pintar(); };
  }
  function final() {
    var p = R.p, n = R.items.length, b = R.bien;
    if (R.mezcla) {
      var q = pendientes(paraMezcla());
      app.innerHTML = '<span class="badge">🔀 Mezcla</span><div class="cv-final"><div class="cv-puntos">' + b + ' de ' + n + '</div><p>' +
        (b === n ? '¡Todas bien!' : b >= n - 1 ? '¡Muy bien!' : 'Las que fallaste vuelven en la próxima mezcla.') + '</p>' +
        (q ? '<p class="sub">Te quedan ' + q + ' para repasar.</p>' : '') + '</div>' +
        '<div class="botones cv-bot"><a class="btn sabe" href="#mezcla" id="otra">Otra mezcla</a><a class="btn sec" href="#">Ver los pares</a></div>';
      document.getElementById('otra').onclick = function (ev) { ev.preventDefault(); R = null; mezcla(true); };
      return window.scrollTo(0, 0);
    }
    if (b === n) poner('cv_dom_' + p.id, '1');
    else if (b === n - 1) { var c = +(leer('cv_cinco_' + p.id) || 0) + 1; poner('cv_cinco_' + p.id, String(c)); if (c >= 2) poner('cv_dom_' + p.id, '1'); }
    var msg = b === n ? '¡Todas bien!' : b >= n - 1 ? '¡Muy bien!' : b >= n / 2 ? 'Vas bien. Otra ronda y sale.' : 'Mira la diferencia otra vez y prueba de nuevo.';
    app.innerHTML = '<span class="badge">⚖️ <span class="gu">' + E(p.tit) + '</span></span>' +
      '<div class="cv-final"><div class="cv-puntos">' + b + ' de ' + n + '</div><p>' + msg + '</p>' +
      (dominado(p.id) ? '<p class="cv-dom-txt">⭐ Ya dominas este par.</p>' : '') + '</div>' +
      '<div class="botones cv-bot"><a class="btn sabe" href="#' + E(p.id) + '/practica" id="otra">Otra ronda</a><a class="btn sec" href="#">Otro par</a></div>' +
      '<p class="cv-enl"><a href="#' + E(p.id) + '/dif">Ver la diferencia</a></p>';
    document.getElementById('otra').onclick = function (ev) { ev.preventDefault(); R = null; practica(p, true); };
    window.scrollTo(0, 0);
  }

  /* ---------- rutas ---------- */
  function mostrar() {
    var h = decodeURIComponent(location.hash.replace(/^#/, '')), x = h.split('/'), p = PAR[x[0]];
    if (x[0] === 'mezcla') return mezcla(!R || !R.mezcla);
    if (!p) { R = null; return lista(); }
    if (x[1] === 'dif') return diferencia(p);
    if (x[1] === 'practica') return practica(p, !R || R.p !== p);
    if (leer('cv_visto_' + p.id) === '1') return practica(p, true);
    return diferencia(p);
  }
  if (HL) { HL.alCambiar(function () { if (!location.hash.replace('#', '')) lista(); }); HL.alFiltrar('cualva', function () { if (!location.hash.replace('#', '')) lista(); }); }
  Promise.all([fetch('data/cualva/cualva.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }),
    HL ? HL.cargar() : null])
    .then(function (x) {
      D = x[0]; D.pares.forEach(function (p) { PAR[p.id] = p; p.items.forEach(function (it, k) { it._p = p; it._k = k; }); });
      mostrar(); window.addEventListener('hashchange', mostrar);
    })
    .catch(function () { app.innerHTML = '<p class="cargando">No se pudo cargar. Revisa tu conexión e inténtalo otra vez.</p>'; });
})();
