/* curiosos.js (Claude, 4-dic-2026): sección «Para curiosos». Cuatro listas de lo que más se repite en los libros
   que usamos para enseñar y en los videos: palabras, verbos compuestos, frases cortas y conectores.
   Datos: data/curiosos.json (lo arma _claude\frecuencias\curiosos\datos_app.py). Rubén aprobó los significados el 4-dic.
   Por R8 no lleva oraciones de los libros ni de los videos. Vistas por #hash para que «← Atrás» vuelva al menú.
   Versión 66 (4-dic-2026): junta los cambios que Rubén hace en el traductor (/api/curiosos).
   16-dic-2026: cada conector que tiene su bloque en «Bloques de construcción» (campo "conectores" de
   data/bloques/bloques.json, recursos\bloques\conectores_bloques.py) enlaza a su explicación completa.
   16-dic-2026: lo que tiene varios sentidos («que; o») trae «sentidos», cada uno con su ejemplo
   (_claude\frecuencias\curiosos\sentidos_app.py); se muestra cada sentido con el suyo.
   21-dic-2026 (entrega 2 de los dos filtros): en cada lista, el selector «Llegué hasta la lección…», 📖 desde qué lección se lee
   cada una (con su ejemplo; data/conceptos.json → lee_curiosos), y en verbos y conectores lo que falta del concepto
   (⭐ · 🎓 · ➕). Lo que no se lee se atenúa; el orden por frecuencia no cambia. Botón «⭐ Solo lo de mis lecciones». */
(function () {
  'use strict';
  var app = document.getElementById('app'), D = null, q = '', BQ = {}, HL = window.HastaLeccion || null, CUENTA = '';
  var modo = 'c';
  try { modo = localStorage.getItem('curiosos_modo') === 't' ? 't' : 'c'; } catch (e) {}

  var LISTAS = {
    palabras: { ico: '🔤', t: 'Palabras más usadas', d: 'Las 100 palabras que más se repiten.',
      caja: '<p>Cada verbo cuenta con todas sus formas: કર્યું, કરે, કરશે… cuentan para <b>કરવું</b>.</p>' +
        '<p><b>Con más contenido</b> deja fuera las palabras gramaticales, como <b>હોવું</b> (છે, હતું…), <b>અને</b>, <b>કે</b> o <b>ને</b>. Si quieres verlas, toca <b>Todas</b>.</p>' },
    verbos: { ico: '🔗', t: 'Verbos compuestos', d: 'Dos o tres verbos que funcionan como uno: કરી દેવું, કરવું પડવું…',
      caja: '<p>El primer verbo cambia de forma y el segundo le da el matiz:</p>' +
        '<p><b>કરી દેવું</b>, <b>સમજી જવું</b>: la acción se completa.<br>' +
        '<b>કરી રહેવું</b>: está pasando ahora (estar haciendo).<br>' +
        '<b>કરતા રહેવું</b>: seguir haciendo.<br>' +
        '<b>કરવા લાગવું</b>: empezar a hacer.<br>' +
        '<b>કરવું પડવું</b>: tener que hacer.<br>' +
        '<b>કરી શકવું</b>: poder hacer.</p>' +
        '<p>Cuentan todas sus formas: કરી દીધું, કરી દેશે…</p>' },
    frases: { ico: '💬', t: 'Frases cortas', d: 'De 2 a 7 palabras, tal como se repiten.',
      caja: '<p>Frases que se repiten tal cual. Muchas son instrucciones del libro (<b>વીડિયો જુઓ</b> = vean el video) y otras, cosas que se dicen al conversar (<b>કેમ છો?</b>).</p>' },
    conectores: { ico: '🪢', t: 'Conectores', d: 'Las que unen una idea con otra: કેમ કે, X ને લીધે…',
      caja: '<p>Unen una idea con otra. «X» es cualquier palabra: <b>X ને લીધે</b> cuenta પાપને લીધે, તેને લીધે…</p>' +
        '<p>«-યા પછી» cuenta કર્યા પછી, ગયા પછી…</p>' +
        '<p>Los que llevan 🧱 tienen su explicación completa, con más ejemplos, en <b>Bloques de construcción</b>.</p>' }
  };

  function E(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function resaltar(g, k) {
    var i = k ? g.indexOf(k) : -1;
    return i < 0 ? E(g) : E(g.slice(0, i)) + '<mark>' + E(k) + '</mark>' + E(g.slice(i + k.length));
  }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  function menu() {
    var t = D.tot, libros = t.LFF + t.LFB;
    var h = '<span class="badge">Para curiosos</span><h1>🧐 Para curiosos</h1>' +
      '<p class="sub">Lo que más se repite en el gujarati de los libros que usamos para enseñar y en los videos. No hace falta aprenderlo de memoria ni leerlo todo: es para mirar con calma y ver qué conviene aprender primero. Cada una trae una oración sencilla de ejemplo.</p>';
    ['palabras', 'verbos', 'frases', 'conectores'].forEach(function (k) {
      var L = LISTAS[k], n = k === 'palabras' ? 100 : D[k].length;
      h += '<a class="opcion" href="#' + k + '"><span class="ico">' + L.ico + '</span><div><div class="t">' + L.t + '</div><div class="d">' + L.d + '</div></div><span class="n">' + n + '</span></a>';
    });
    h += '<p class="sub" style="font-size:.9rem;margin-top:18px">Conté ' + fmt(t.LFF + t.LFB + t.VID) + ' palabras: ' + fmt(libros) + ' de los dos libros y ' + fmt(t.VID) + ' de los videos.</p>';
    app.innerHTML = h;
  }

  function filas(k) {
    var xs = D[k], t = q.toLowerCase();
    if (k === 'palabras') xs = xs.filter(function (w) { return modo === 't' ? w.rt && w.rt <= 100 : w.rc && w.rc <= 100; })
      .sort(function (a, b) { return modo === 't' ? a.rt - b.rt : a.rc - b.rc; });
    var max = 0.5;
    xs.forEach(function (w) { max = Math.max(max, w.l, w.h); });
    var C = HL && HL.conceptos(), LEE = (C && C.lee_curiosos && C.lee_curiosos[k]) || {}, st = {};
    xs.forEach(function (w) { st[w.gu] = HL ? HL.estado(k, w.gu, LEE[w.gu]) : { html: '', lejos: false, star: true }; });
    var solo = HL && HL.solo('curiosos'), mios = xs.filter(function (w) { return st[w.gu].star; }).length;
    CUENTA = HL ? HL.cuenta('curiosos', mios, xs.length, solo ? xs.length - mios : 0) : '';
    var cu = document.getElementById('hl-cuenta'); if (cu) cu.innerHTML = CUENTA;
    if (solo) xs = xs.filter(function (w) { return st[w.gu].star; });
    if (q) xs = xs.filter(function (w) { return w.gu.indexOf(q) >= 0 || w.es.toLowerCase().indexOf(t) >= 0 || (w.f || []).some(function (f) { return f.indexOf(q) >= 0; }); });
    if (!xs.length) return '<p class="cu-vacio">No encontré nada con «' + E(q) + '».</p>';
    function ancho(x) { return (Math.sqrt(x / max) * 100).toFixed(1) + '%'; }
    return xs.map(function (w) {
      var n = k === 'palabras' ? (modo === 't' ? w.rt : w.rc) : w.r;
      return '<div class="cu-fila' + (st[w.gu].lejos ? ' hl-lejos' : '') + '"><span class="cu-n">' + n + '</span><div>' +
        '<div class="cu-gu">' + E(w.gu) + (w.nv === 3 ? '<small>3 verbos</small>' : '') + '</div>' +
        '<div class="cu-es">' + E(w.es) + '</div>' +
        (w.f && w.f.length ? '<div class="cu-f">También: <span>' + w.f.map(E).join(', ') + '</span></div>' : '') +
        (w.sentidos && w.sentidos.length ? w.sentidos.map(function (s, i) {
          return '<div class="cu-ej"><span class="cu-s">' + (i + 1) + ' · ' + E(s.s) + '</span><span class="gu">' + resaltar(s.ej, s.ek) + '</span><span class="cu-et">' + E(s.et) + '</span></div>';
        }).join('') : (w.ej ? '<div class="cu-ej"><span class="gu">' + resaltar(w.ej, w.ek) + '</span><span class="cu-et">' + E(w.et) + '</span></div>' : '')) +
        (k === 'conectores' && BQ[w.gu] ? '<a class="cu-bq" href="bloques.html#' + E(BQ[w.gu]) + '">🧱 Explicación y más ejemplos →</a>' : '') +
        st[w.gu].html +
        '</div><div class="cu-barras" title="En los libros ' + w.l + ' · al hablar ' + w.h + ' (por cada 10 000 palabras)">' +
        '<div class="bl"><i style="width:' + ancho(w.l) + '"></i></div><div class="bh"><i style="width:' + ancho(w.h) + '"></i></div></div></div>';
    }).join('');
  }

  function lista(k) {
    var L = LISTAS[k];
    var h = '<span class="badge">Para curiosos</span><h1>' + L.ico + ' ' + L.t + '</h1><div class="cu-caja">' + L.caja + '</div>';
    if (k === 'palabras') h += '<div class="filtro"><button class="chip' + (modo === 'c' ? ' on' : '') + '" data-modo="c">Con más contenido</button><button class="chip' + (modo === 't' ? ' on' : '') + '" data-modo="t">Todas</button></div>';
    var fs = filas(k);
    h += (HL ? '<div id="hl"></div><div id="hl-cuenta">' + CUENTA + '</div>' : '') +
      '<input class="cu-buscar" id="buscar" type="search" placeholder="Buscar en gujarati o en español" aria-label="Buscar" value="' + E(q) + '">' +
      '<div class="cu-ley"><span><i class="l"></i>En los libros</span><span><i class="h"></i>Al hablar, en los videos</span><span>(por cada 10 000 palabras)</span></div>' +
      '<div id="filas">' + fs + '</div>';
    app.innerHTML = h;
    if (HL) HL.barra('hl');
    var b = document.getElementById('buscar'), tm = null;
    b.addEventListener('input', function () {
      clearTimeout(tm);
      tm = setTimeout(function () { q = b.value.trim(); document.getElementById('filas').innerHTML = filas(k); }, 200);
    });
    [].forEach.call(app.querySelectorAll('[data-modo]'), function (c) {
      c.addEventListener('click', function () {
        modo = c.dataset.modo;
        try { localStorage.setItem('curiosos_modo', modo); } catch (e) {}
        [].forEach.call(app.querySelectorAll('[data-modo]'), function (x) { x.classList.toggle('on', x === c); });
        document.getElementById('filas').innerHTML = filas(k);
      });
    });
  }

  function mostrar() {
    var k = location.hash.slice(1);
    q = '';
    if (LISTAS[k]) lista(k); else menu();
    window.scrollTo(0, 0);
  }

  // Cambios de Rubén (4-dic-2026): los corrige él mismo en la pestaña «Para curiosos» del traductor (con su clave).
  // Se guardan en el servidor; aquí se juntan con data/curiosos.json. Sin internet se usan los últimos que se bajaron.
  var CAMBIOS_URL = 'https://gujaratitraining-production.up.railway.app/api/curiosos';
  function aplicar(c) {
    Object.keys(c || {}).forEach(function (k) {
      var i = k.indexOf('|'), lista = k.slice(0, i), gu = k.slice(i + 1), x = c[k];
      (D[lista] || []).forEach(function (w) {
        if (w.gu !== gu) return;
        if (x.es) w.es = x.es;
        var s = (w.sentidos || []).filter(function (y) { return y.ej === w.ej; })[0];   // el sentido que usa el ejemplo de siempre
        if (x.ej) { w.ek = x.ek || (w.ek && x.ej.indexOf(w.ek) >= 0 ? w.ek : ''); w.ej = x.ej; }
        if (x.et) w.et = x.et;
        if (s) { s.ej = w.ej; s.et = w.et; s.ek = w.ek; }
      });
    });
  }
  var guardados = null;
  try { guardados = localStorage.getItem('curiosos_cambios'); } catch (e) {}
  function traerCambios() {
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    fetch(CAMBIOS_URL, ctl ? { signal: ctl.signal } : {})
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        clearTimeout(t);
        var txt = JSON.stringify(j.cambios || {});
        if (txt === guardados) return;
        try { localStorage.setItem('curiosos_cambios', txt); } catch (e) {}
        aplicar(j.cambios); if (!q) mostrar();
      })
      .catch(function () { clearTimeout(t); });
  }
  // Conector → bloque que lo explica. Si no carga (sin internet y sin guardar), la lista sale igual, sin los 🧱.
  function traerBloques() {
    fetch('data/bloques/bloques.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (b) {
        (b.bloques || []).forEach(function (x) { (x.conectores || []).forEach(function (g) { BQ[g] = x.id; }); });
        if (location.hash === '#conectores') document.getElementById('filas').innerHTML = filas('conectores');
      })
      .catch(function () {});
  }
  function enLista() { var k = location.hash.slice(1); if (LISTAS[k]) document.getElementById('filas').innerHTML = filas(k); }
  if (HL) { HL.alCambiar(enLista); HL.alFiltrar('curiosos', enLista); }
  Promise.all([fetch('data/curiosos.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }), HL ? HL.cargar() : null])
    .then(function (x) {
      var d = x[0];
      D = d;
      try { if (guardados) aplicar(JSON.parse(guardados)); } catch (e) {}
      mostrar(); window.addEventListener('hashchange', mostrar); traerCambios(); traerBloques();
    })
    .catch(function () { app.innerHTML = '<p class="cargando">No se pudo cargar. Revisa tu conexión y vuelve a intentarlo.</p>'; });
})();
