/* dialogos.js (Claude, 9-dic-2026): «Diálogos maestros» — conversaciones para hablar con respeto con personas hindúes y musulmanas.
   dialogos.html          → la lista de lecciones, por sección (con hindúes · con musulmanes · avanzados)
   dialogos.html#<id>     → una lección: escenario, enlace al artículo, diálogo (cada línea con su audio, «Escuchar todo», ocultar la traducción),
                            palabras y frases con audio.
   Datos: data/dialogos/dialogos.json (armado en _claude/dialogos_maestros/scripts/armar_app.py). Audios: audios/dialogos/. Sin romanización.
   Cada sección usa el vocabulario de su revista; los ejemplos y diálogos son escritos nuevos y del material JW solo va el enlace. */
(function () {
  'use strict';
  var $app = document.getElementById('app'), D = null, LEC = {}, ORDEN = [], player = new Audio(), sonando = null, cola = [];
  var AUD = 'audios/dialogos/';
  function leer(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var el = document.getElementById('toast'); el.textContent = t; el.classList.add('ver'); clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('ver'); }, 2200); }
  function parar() { cola = []; player.pause(); if (sonando) sonando.classList.remove('sonando'); sonando = null; var t = document.getElementById('dm-todo'); if (t) { t.classList.remove('on'); t.textContent = '▶ Escuchar todo'; } }
  function oir(a, btn) {
    if (sonando) sonando.classList.remove('sonando');
    player.pause(); player.src = AUD + a; sonando = btn || null;
    if (btn) { btn.classList.add('sonando'); var todo = document.getElementById('dm-todo'), it = btn.closest('.item'); if (it && todo && todo.classList.contains('on')) it.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    player.play().catch(function () { if (btn) btn.classList.remove('sonando'); toast('No se pudo reproducir el audio'); parar(); });
  }
  player.onended = function () {
    if (sonando) sonando.classList.remove('sonando'); sonando = null;
    var s = cola.shift();
    if (s) setTimeout(function () { oir(s.dataset.a, s); }, 450);
    else { var t = document.getElementById('dm-todo'); if (t) { t.classList.remove('on'); t.textContent = '▶ Escuchar todo'; } }
  };
  function offline(ver) { var o = document.getElementById('offline'); if (o) o.style.display = ver ? '' : 'none'; }

  /* ── lista ── */
  function lista() {
    offline(true); parar();
    document.getElementById('nav-atras').href = 'contenido.html';
    var sec = leer('dm_sec', D.secciones[0].id);
    if (!D.secciones.some(function (s) { return s.id === sec; })) sec = D.secciones[0].id;
    var S = D.secciones.filter(function (s) { return s.id === sec; })[0];
    var h = '<span class="badge">Para conversar con respeto</span><h1>🗣️ Diálogos maestros</h1>' +
      '<p class="sub">Conversaciones para compartir las buenas noticias con personas hindúes y musulmanas, en su propio vocabulario. ' +
      'Cada lección trae un diálogo, sus palabras y sus frases, con audio. Del artículo de la revista solo va el enlace.</p>' +
      '<div class="filtro">' + D.secciones.map(function (s) {
        return '<button class="chip' + (s.id === sec ? ' on' : '') + '" data-s="' + s.id + '">' + E(s.titulo) + '</button>'; }).join('') + '</div>' +
      '<p class="dm-sec-nota">' + E(S.revista) + '. ' + E(S.nota) + '</p>';
    S.lecciones.forEach(function (l) {
      h += '<a class="opcion" href="#' + l.id + '"><span class="dm-num">' + l.n + '</span><div><div class="t">' + E(l.titulo) + '</div>' +
        '<div class="dm-gu" lang="gu">' + E(l.titulo_gu) + '</div><div class="d">' + E(l.escenario) + '</div></div><span class="n">→</span></a>';
    });
    $app.innerHTML = h;
    if (window.Progreso) Progreso.pintar($app);   // ✓ en los que ya estudió (26-dic-2026)
    $app.querySelectorAll('.chip[data-s]').forEach(function (c) { c.onclick = function () { guardar('dm_sec', c.dataset.s); lista(); }; });
  }

  /* ── una lección ── */
  function fila(it, conQuien) {
    var col = (D.colores || {})[it.q] || 'var(--saffron)';
    return '<div class="item"><div class="tx">' + (conQuien ? '<div class="dm-quien" lang="gu" style="color:' + col + '">' + E(it.q) + '</div>' : '') +
      '<div class="gu" lang="gu">' + E(it.gu) + '</div><div class="es2">' + E(it.es) + '</div></div>' +
      '<button class="play" data-a="' + E(it.a) + '" aria-label="Escuchar">▶</button></div>';
  }
  function leccion(l) {
    offline(false); parar();
    document.getElementById('nav-atras').href = '#';
    guardar('dm_sec', l.sec);
    var S = D.secciones.filter(function (s) { return s.id === l.sec; })[0], i = ORDEN.indexOf(l);
    var sinEs = leer('dm_sin_es', '0') === '1';
    var h = '<span class="badge">' + E(S.titulo) + ' · ' + (l.sec === 'avanzado' ? 'Avanzado ' : 'Lección ') + l.n + '</span>' +
      '<h1>' + E(l.titulo) + '</h1><p class="dm-tit-gu" lang="gu">' + E(l.titulo_gu) + '</p>' +
      (window.EnFrases ? EnFrases.dialogo(l.dialogo.map(function (x) { return x.gu; }), 'Aquí aparecen', 3) : '') +   // 21-dic-2026, entrega 5
      '<p class="dm-esc">' + E(l.escenario) + '</p>' +
      (l.url ? '<a class="dm-art" href="' + E(l.url) + '" target="_blank" rel="noopener">📖 Leer el artículo (jw.org) ↗</a>' : '') +
      '<h2>💬 Diálogo</h2><div class="dlg' + (sinEs ? ' sin-es' : '') + '" id="dm-dlg">' +
      '<div class="dm-acc"><button class="btn sec todo" id="dm-todo">▶ Escuchar todo</button><button class="btn sec" id="dm-es">' + (sinEs ? 'Ver la traducción' : 'Ocultar la traducción') + '</button></div>' +
      l.dialogo.map(function (it) { return fila(it, true); }).join('') + '</div>' +
      '<h2>🔤 Palabras</h2><div class="dm-lista">' + l.palabras.map(function (it) { return fila(it, false); }).join('') + '</div>' +
      '<h2>🗨️ Frases</h2><div class="dm-lista">' + l.frases.map(function (it) { return fila(it, false); }).join('') + '</div>';
    var ant = ORDEN[i - 1], sig = ORDEN[i + 1];
    h += '<div class="botones bq-nav">' + (ant && ant.sec === l.sec ? '<a class="btn sec" href="#' + ant.id + '">← ' + E(ant.titulo) + '</a>' : '<a class="btn sec" href="#">Todas las lecciones</a>') +
      (sig && sig.sec === l.sec ? '<a class="btn sec" href="#' + sig.id + '">' + E(sig.titulo) + ' →</a>' : '<a class="btn sec" href="#">Todas las lecciones</a>') + '</div>';
    $app.innerHTML = h;
    $app.querySelectorAll('.play[data-a]').forEach(function (p) { p.onclick = function () { parar(); oir(p.dataset.a, p); }; });
    document.getElementById('dm-todo').onclick = function () {
      var b = this;
      if (b.classList.contains('on')) { parar(); return; }
      parar();
      var bs = [].slice.call(document.querySelectorAll('#dm-dlg .play[data-a]'));
      if (!bs.length) return;
      b.classList.add('on'); b.textContent = '■ Detener';
      cola = bs.slice(1); oir(bs[0].dataset.a, bs[0]);
    };
    document.getElementById('dm-es').onclick = function () {
      var d = document.getElementById('dm-dlg'), on = !d.classList.contains('sin-es');
      d.classList.toggle('sin-es', on); this.textContent = on ? 'Ver la traducción' : 'Ocultar la traducción'; guardar('dm_sin_es', on ? '1' : '0');
    };
  }

  function ruta() {
    window.scrollTo(0, 0);
    var id = location.hash.replace('#', '');
    if (LEC[id]) leccion(LEC[id]); else lista();
  }
  Promise.all([fetch('data/dialogos/dialogos.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('404'); return r.json(); }),
    window.EnFrases ? EnFrases.cargar() : null])   // «Aquí aparecen: …» (si no carga, el diálogo sale igual)
    .then(function (x) {
      var d = x[0]; D = d;
      D.secciones.forEach(function (s) { s.lecciones.forEach(function (l) { LEC[l.id] = l; ORDEN.push(l); }); });
      window.addEventListener('hashchange', ruta); ruta();
    })
    .catch(function () { $app.innerHTML = '<p class="cargando">No pude cargar los diálogos. Revisa la conexión e inténtalo otra vez.</p>'; });
})();
