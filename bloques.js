/* bloques.js (Claude, 21-nov-2026): «Bloques de construcción» — las piezas que usa el gujarati de verdad para armar frases naturales.
   bloques.html          → la lista, por «para qué sirve»
   bloques.html#<id>     → un bloque: qué hace, ojo, ejemplos (gujarati · literal · natural, audio donde importa) y «Arma la frase»
   Datos: data/bloques/bloques.json (recursos/bloques/construir_bloques.py). Sin romanización. Estilos: tema-pfd.css.
   7-dic-2026: el selector común «Llegué hasta la lección…» (hasta_leccion.js) ordena y atenúa lo que todavía no se lee;
   la lista de clases maestras sale de data/transforma/clases.json.
   16-dic-2026: el bloque que explica conectores de «Para curiosos» (campo "conectores") enlaza la lista de los 100,
   y la categoría «Para unir ideas» también.
   16-dic-2026: «🎬 Aparece en las lecciones»: las líneas de los diálogos donde se usa el bloque, con enlace al diálogo
   (data/bloques/en_lecciones.json, de recursos/bloques/bloques_en_lecciones.py; si no carga, la sección no sale).
   16-dic-2026 (v106): un bloque con varios usos (campo "usos"; cada ejemplo y cada línea de lección dice el suyo) los muestra
   uno a uno: el uso, su explicación, sus ejemplos y las líneas de los diálogos con ese uso (Rubén: «señalar uno de sus usos
   o significados y a continuación mostrar ejemplos con ese uso»).
   21-dic-2026 (entrega 2 de los dos filtros): en la lista, cada bloque dice solo lo que falta (⭐ de tus lecciones · 🎓 se explica
   en… · 🎓 viene en… · 💬 ya lo dijiste en…), el orden pone primero lo de tus lecciones, y el botón «⭐ Solo lo de mis lecciones»
   deja solo eso (hasta_leccion.js: estado, ordenar, cuenta). */
(function () {
  'use strict';
  var $app = document.getElementById('app'), D = null, CL = {}, EN = {}, player = new Audio(), sonando = null;
  var HL = window.HastaLeccion;

  function leer(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function marcar(gu, re) { var h = E(gu); try { return h.replace(new RegExp(re, 'g'), function (m) { return '<mark>' + m + '</mark>'; }); } catch (e) { return h; } }
  function toast(t) { var el = document.getElementById('toast'); el.textContent = t; el.classList.add('ver'); clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('ver'); }, 2200); }
  function oir(src, btn) {
    if (!src) return;
    if (sonando) sonando.classList.remove('sonando');
    player.pause(); player.src = src; sonando = btn || null;
    if (btn) btn.classList.add('sonando');
    player.onended = function () { if (btn) btn.classList.remove('sonando'); };
    player.play().catch(function () { if (btn) btn.classList.remove('sonando'); });
  }
  function offline(ver) { var o = document.getElementById('offline'); if (o) o.style.display = ver ? '' : 'none'; }

  /* ── lista ── */
  function lista() {
    offline(true); player.pause();
    document.getElementById('nav-atras').href = 'contenido.html';
    var cat = leer('bloques_cat', 'todos'), cats = D.categorias.filter(function (c) { return D.bloques.some(function (b) { return b.cat === c.id; }); });
    if (cat !== 'todos' && !cats.some(function (c) { return c.id === cat; })) cat = 'todos';
    var st = {}; D.bloques.forEach(function (b) { st[b.id] = HL.estado('bloques', b.id, b.lee); });
    var vis = HL.ordenar(D.bloques.filter(function (b) { return cat === 'todos' || b.cat === cat; }), function (b) { return st[b.id]; });
    var solo = HL.solo('bloques'), ocultos = solo ? vis.filter(function (b) { return !st[b.id].star; }).length : 0;
    if (solo) vis = vis.filter(function (b) { return st[b.id].star; });
    var mios = D.bloques.filter(function (b) { return st[b.id].star; }).length;
    var h = '<span class="badge">Para traducir con naturalidad</span><h1>🧱 Bloques de construcción</h1>' +
      '<p class="sub">El gujarati no se traduce palabra por palabra: se arma con piezas que ya existen. Aquí están esas piezas, con su traducción literal y la natural, para que veas cómo se construye una frase.</p>' +
      '<div id="hl"></div>' + HL.cuenta('bloques', mios, D.bloques.length, ocultos) +
      '<div class="filtro">' + [{ id: 'todos', titulo: 'Todos' }].concat(cats).map(function (c) {
        return '<button class="chip' + (c.id === cat ? ' on' : '') + '" data-c="' + c.id + '">' + E(c.titulo) + '</button>'; }).join('') + '</div>';
    if (cat === 'unir') h += opcionConectores('Los 100 conectores que más se usan', '', 'Para curiosos · con un ejemplo cada uno');
    vis.forEach(function (b) {
      h += '<a class="opcion bq' + (st[b.id].lejos ? ' hl-lejos' : '') + '" href="#' + b.id + '"><span class="bq-gu gu">' + E(b.bloque) + '</span><div><div class="t">' + E(b.que) + '</div>' +
        '<div class="d">' + E((D.categorias.filter(function (c) { return c.id === b.cat; })[0] || {}).titulo || '') + ' · ' + (b.usos ? b.usos.length + ' usos · ' : '') + b.ejemplos.length + ' ejemplos</div>' +
        st[b.id].html + '</div><span class="n">→</span></a>';
    });
    h += '<p class="sub nota">Se irán sumando bloques a medida que los encontremos en las publicaciones y las reuniones.</p>';
    $app.innerHTML = h;
    HL.barra('hl');
    $app.querySelectorAll('.chip[data-c]').forEach(function (c) { c.onclick = function () { guardar('bloques_cat', c.dataset.c); lista(); }; });
  }

  function opcionConectores(t, gu, d) {
    return '<a class="opcion" href="curiosos.html#conectores"><span class="ico">🪢</span><div><div class="t">' + E(t) + '</div>' +
      '<div class="d">' + (gu ? '<span class="gu">' + E(gu) + '</span> · ' : '') + E(d) + '</div></div><span class="n">→</span></a>';
  }

  /* ── un bloque ── */
  function bloque(b) {
    offline(false); player.pause();
    document.getElementById('nav-atras').href = '#';
    var i = D.bloques.indexOf(b), cat = (D.categorias.filter(function (c) { return c.id === b.cat; })[0] || {}).titulo || '';
    // 21-dic-2026: 📖 y 🎓 (de qué lección es, con el regreso a ella); si sus usos son de lecciones distintas, cada uso lleva la suya
    var h = '<span class="badge">' + E(cat) + '</span><h1 class="gu bq-tit">' + E(b.bloque) + '</h1><p class="sub bq-que">' + E(b.que) + '</p>' +
      HL.cabecera('bloques', b.id, b.lee) +
      '<div class="bq-caja">' + b.explica + '</div>' + (b.ojo ? '<div class="bq-caja ojo">👀 ' + b.ojo + '</div>' : '') +
      HL.enlacesCualva('bloques', b.id);   // 21-dic-2026: «⚖️ ¿Cuál va?» debajo del «Ojo», si hay un par para este bloque
    function ejemplo(e) {
      var lejos = e.lee && !HL.puede(e.lee);   // un ejemplo «de más adelante» trae su propio «lee»
      return '<div class="item bq-ej' + (lejos ? ' hl-lejos' : '') + '"><div class="tx"><div class="gu">' + marcar(e.gu, b.marca) + '</div>' +
        '<div class="bq-lit"><span>Literal:</span> ' + E(e.literal) + '</div>' +
        '<div class="bq-nat"><span>Natural:</span> ' + E(e.natural) + '</div>' + (lejos ? HL.marca(e.lee) : '') + '</div>' +
        (e.audio ? '<button class="play" data-a="' + E(e.audio) + '" aria-label="Escuchar">▶</button>' : '') + '</div>';
    }
    function dialogos(uso) {      // una fila por lección: la primera línea con este bloque (y con este uso, si se pide)
      var s = '';
      (EN[b.id] || []).forEach(function (x) {
        var l = x.lineas.filter(function (y) { return !uso || y.uso === uso; })[0];
        if (!l) return;
        s += '<a class="item bq-dlg' + (HL.puede(x.leccion) ? '' : ' hl-lejos') + '" href="video.html?leccion=' + encodeURIComponent(x.leccion) + '"><div class="tx">' +
          '<div class="quien">Lección ' + E(x.leccion) + ' · Diálogo</div><div class="gu">' + marcar(l.gu, b.marca) + '</div><div class="es2">' + E(l.es) + '</div></div>' +
          '<span class="n">→</span></a>';
      });
      return s;
    }
    if (b.usos && b.usos.length) {
      b.usos.forEach(function (u, k) {
        var cu = HL.cartel('bloques', b.id, u.id);
        h += '<h2 class="bq-uso" id="uso-' + E(u.id) + '"><span class="bq-uso-n">' + (k + 1) + '</span><span>' + E(u.t) + '</span></h2>' +
          (cu ? '<div class="hl-cab">' + cu + '</div>' : '') +
          (u.d ? '<div class="bq-caja bq-uso-d">' + u.d + '</div>' : '');
        b.ejemplos.filter(function (e) { return e.uso === u.id; }).forEach(function (e) { h += ejemplo(e); });
        var dl = dialogos(u.id);
        if (dl) h += '<div class="bq-dlg-tit">🎬 Con este uso en los diálogos</div>' + dl;
      });
    } else {
      h += '<h2>Ejemplos</h2>';
      b.ejemplos.forEach(function (e) { h += ejemplo(e); });
      if (EN[b.id]) h += '<h2>🎬 Aparece en las lecciones</h2>' + dialogos(null);
    }
    if (b.arma && b.arma.length) h += '<h2>🧩 Arma la frase</h2><div id="arma"></div>';
    if (b.cm) {
      var ok = !!(CL[b.cm] && CL[b.cm].listo);
      h += '<a class="opcion" ' + (ok ? 'href="transforma.html?clase=' + b.cm + '"' : 'data-pronto="1" style="opacity:.55"') + '><span class="ico">🎛️</span><div><div class="t">Practícalo tocando fichas</div>' +
        '<div class="d">Clase maestra ' + b.cm + (ok ? '' : ' · muy pronto') + '</div></div><span class="n">' + (ok ? '→' : '') + '</span></a>';
    }
    if (b.conectores && b.conectores.length)
      h += opcionConectores('Está entre los 100 conectores que más se usan', b.conectores.join(' · '), 'Para curiosos');
    h += '<div class="botones bq-nav">' + (i > 0 ? '<a class="btn sec" href="#' + D.bloques[i - 1].id + '">← ' + E(D.bloques[i - 1].bloque) + '</a>' : '<span></span>') +
      (i < D.bloques.length - 1 ? '<a class="btn sec" href="#' + D.bloques[i + 1].id + '">' + E(D.bloques[i + 1].bloque) + ' →</a>' : '<a class="btn sec" href="#">Todos los bloques</a>') + '</div>';
    $app.innerHTML = h;
    $app.querySelectorAll('.play[data-a]').forEach(function (p) { p.onclick = function () { oir(p.dataset.a, p); }; });
    $app.querySelectorAll('[data-pronto]').forEach(function (a) { a.onclick = function () { toast('Muy pronto'); }; });
    if (b.arma && b.arma.length) arma(b, 0);
  }

  /* ── «Arma la frase»: tocar las piezas en orden ── */
  function arma(b, k) {
    var ej = b.arma[k], cont = document.getElementById('arma');
    var piezas = ej.piezas.map(function (p, i) { return { t: p, i: i }; });
    do { piezas.sort(function () { return Math.random() - 0.5; }); } while (piezas.length > 1 && piezas.every(function (p, j) { return p.i === j; }));
    var puesto = [];
    function pintar(estado) {
      cont.innerHTML = '<div class="bq-arma"><div class="bq-es">«' + E(ej.es) + '»</div>' +
        '<div class="bq-linea gu' + (estado ? ' ' + estado : '') + '">' + (puesto.length ? puesto.map(function (p, j) { return '<button class="pz puesta" data-j="' + j + '">' + E(p.t) + '</button>'; }).join('') : '<span class="bq-vacio">Toca las piezas en orden…</span>') + '</div>' +
        '<div class="bq-piezas gu">' + piezas.map(function (p, j) { var usada = puesto.indexOf(p) >= 0; return '<button class="pz' + (usada ? ' usada' : '') + '" data-p="' + j + '"' + (usada ? ' disabled' : '') + '>' + E(p.t) + '</button>'; }).join('') + '</div>' +
        '<div class="botones"><button class="btn sec" id="bq-ver">Ver la respuesta</button><button class="btn sabe" id="bq-comp">Comprobar</button></div></div>';
      cont.querySelectorAll('.pz[data-p]').forEach(function (x) { x.onclick = function () { puesto.push(piezas[+x.dataset.p]); pintar(); }; });
      cont.querySelectorAll('.pz.puesta').forEach(function (x) { x.onclick = function () { puesto.splice(+x.dataset.j, 1); pintar(); }; });
      document.getElementById('bq-ver').onclick = function () { puesto = ej.piezas.map(function (t, i) { return piezas.filter(function (p) { return p.i === i; })[0]; }); pintar('bien'); };
      document.getElementById('bq-comp').onclick = function () {
        if (puesto.length < piezas.length) { toast('Faltan piezas'); return; }
        var bien = puesto.every(function (p, j) { return p.t === ej.piezas[j]; });
        pintar(bien ? 'bien' : 'mal'); toast(bien ? '¡Muy bien! 🎉' : 'Casi: toca una pieza para quitarla y prueba otra vez');
      };
    }
    pintar();
  }

  function ruta() {
    window.scrollTo(0, 0);
    var id = location.hash.replace('#', ''), b = D.bloques.filter(function (x) { return x.id === id; })[0];
    if (b) bloque(b); else lista();
  }
  Promise.all([
    fetch('data/bloques/bloques.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('404'); return r.json(); }),
    fetch('data/transforma/clases.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { clases: [] }; }).catch(function () { return { clases: [] }; }),
    HL.cargar(),
    fetch('data/bloques/en_lecciones.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { lecciones: [] }; }).catch(function () { return { lecciones: [] }; })])
    .then(function (x) {
      D = x[0]; x[1].clases.forEach(function (c) { CL[c.n] = c; });
      (x[3].lecciones || []).forEach(function (l) { l.bloques.forEach(function (b) { (EN[b.id] = EN[b.id] || []).push({ leccion: l.leccion, lineas: b.lineas }); }); });
      HL.alCambiar(function () { if (!location.hash.replace('#', '')) lista(); });
      HL.alFiltrar('bloques', function () { if (!location.hash.replace('#', '')) lista(); });
      window.addEventListener('hashchange', ruta); ruta();
    })
    .catch(function () { $app.innerHTML = '<p class="cargando">No pude cargar los bloques. Revisa la conexión e inténtalo otra vez.</p>'; });
})();
