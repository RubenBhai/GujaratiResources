/* estudio.js (Claude, 5-dic-2026): «Para estudiar en serio», curso de gramática para los que ya leen bien.
   Pedido de Rubén (5-dic): un acceso propio en el menú, temas en orden progresivo, con el vocabulario de la
   predicación y las reuniones, sin audio (es un estudio de análisis).
   Datos: data/estudio/indice.json (unidades y temas) y data/estudio/<tema>.json (explicación y práctica).
   Vistas por #hash: «» = índice, «#t/<id>» = tema. El avance se guarda en este dispositivo (estudio_hecho).
   Marcas en los textos: <g>…</g> = gujarati; {{…}} = lo que se resalta. Los ejemplos son propios (R8).
   21-dic-2026 (entrega 1 de los dos filtros): debajo del título de cada tema, 📖 desde qué lección se lee bien y 🎓 de qué
   lección es su concepto, con el enlace para volver a ella (hasta_leccion.js, data/conceptos.json).
   21-dic-2026 (entrega 2): en el índice, el selector «Llegué hasta la lección…», lo que falta en cada tema (📖 mejor desde… ·
   🎓 se explica en… · ⭐ de tus lecciones) y el botón «⭐ Solo lo de mis lecciones». El curso no se reordena ni se atenúa. */
(function () {
  'use strict';
  var app = document.getElementById('app'), IDX = null, CACHE = {}, HL = window.HastaLeccion || null;
  var HECHO = {};
  try { HECHO = JSON.parse(localStorage.getItem('estudio_hecho') || '{}') || {}; } catch (e) {}
  function guardar() { try { localStorage.setItem('estudio_hecho', JSON.stringify(HECHO)); } catch (e) {} }

  function E(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Texto propio del curso (no viene de usuarios): se permite HTML sencillo y las dos marcas.
  function H(t) { return String(t == null ? '' : t).replace(/<g>/g, '<span class="gu">').replace(/<\/g>/g, '</span>').replace(/\{\{([^}]+)\}\}/g, '<mark>$1</mark>'); }
  function G(t) { return '<span class="gu">' + H(t) + '</span>'; }
  function fetchJSON(u) { return fetch(u + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function temas() { var out = []; IDX.unidades.forEach(function (u, ui) { u.temas.forEach(function (t) { out.push({ t: t, u: u, ui: ui }); }); }); return out; }

  /* ---------- índice ---------- */
  function indice() {
    var todos = temas(), listos = todos.filter(function (x) { return x.t.listo; }), hechos = listos.filter(function (x) { return HECHO[x.t.id]; });
    var h = '<span class="badge">Para estudiar en serio</span><h1>📚 ' + E(IDX.titulo) + '</h1><p class="es-intro">' + H(IDX.intro) + '</p>';
    h += '<div class="es-caja">' + IDX.como.map(function (p) { return '<p>' + H(p) + '</p>'; }).join('') + '</div>';
    var pct = listos.length ? Math.round(hechos.length * 100 / listos.length) : 0;
    var st = {}, F = HL && HL.conceptos() ? HL.conceptos().recursos.estudio : {};
    listos.forEach(function (x) { st[x.t.id] = HL ? HL.estado('estudio', x.t.id, (F[x.t.id] || {}).lee, 'mejor desde') : { html: '', star: true }; });
    var solo = HL && HL.solo('estudio'), mios = listos.filter(function (x) { return st[x.t.id].star; }).length;
    if (HL) h += '<div id="hl"></div>' + HL.cuenta('estudio', mios, listos.length, solo ? listos.length - mios : 0);
    h += '<div class="es-progreso"><span>' + hechos.length + ' de ' + listos.length + ' lecciones</span><div class="es-barra"><i style="width:' + pct + '%"></i></div></div>';
    // Unidades cerradas para no abrumar (Rubén, 5-dic: «nunca como una inundación de información»). Se abre la que toca.
    var abierta = -1;
    IDX.unidades.forEach(function (u, ui) { if (abierta < 0 && u.temas.some(function (t) { return t.listo && !HECHO[t.id]; })) abierta = ui; });
    IDX.unidades.forEach(function (u, ui) {
      var lis = u.temas.filter(function (t) { return t.listo; }), hec = lis.filter(function (t) { return HECHO[t.id]; });
      if (solo && !lis.some(function (t) { return st[t.id].star; })) return;   // con el filtro, la unidad sin nada de tus lecciones no sale
      var est = !lis.length ? 'En preparación' : hec.length === lis.length ? '✓ ' + hec.length + '/' + lis.length : hec.length + '/' + lis.length;
      h += '<details class="es-unidad"' + (ui === abierta ? ' open' : '') + '><summary><span class="un">Unidad ' + (ui + 1) + '</span><span class="ut">' + E(u.titulo) + '</span>' +
        '<span class="ue' + (lis.length && hec.length === lis.length ? ' ok' : '') + '">' + est + '</span></summary><p>' + H(u.desc) + '</p>';
      u.temas.forEach(function (t, ti) {
        if (solo && !(t.listo && st[t.id].star)) return;
        var e = !t.listo ? '<span class="e">En preparación</span>' : HECHO[t.id] ? '<span class="e ok">✓' + (HECHO[t.id].de ? ' ' + HECHO[t.id].ok + '/' + HECHO[t.id].de : '') + '</span>'   /* 28-dic-2026: marcado a mano en «Lo que ya estudié» (o en «Mi guía») no trae puntaje: salía «undefined/undefined» */
           : '<span class="e">Empezar →</span>';
        var cuerpo = '<span class="n">' + (ui + 1) + '.' + (ti + 1) + '</span><div><div class="t">' + E(t.titulo) + '</div><div class="d">' + H(t.desc) + '</div>' +
          (t.listo && st[t.id] ? st[t.id].html : '') + '</div>' + e;
        h += t.listo ? '<a class="es-tema" href="#t/' + t.id + '">' + cuerpo + '</a>' : '<div class="es-tema pronto">' + cuerpo + '</div>';
      });
      h += '</details>';
    });
    app.innerHTML = h;
    if (HL) HL.barra('hl');
  }

  /* ---------- bloques de explicación ---------- */
  function bloque(b) {
    switch (b.tipo) {
      case 'sec': return '<h2 class="es-sec">' + H(b.t) + '</h2>';
      case 'p': return '<p class="es-p">' + H(b.t) + '</p>';
      case 'clave': return '<div class="es-clave"><b>En pocas palabras.</b> ' + H(b.t) + '</div>';
      case 'ojo': return '<div class="es-ojo"><b>Ojo.</b> ' + H(b.t) + '</div>';
      case 'tabla':
        return '<div class="es-tabla-w"><table class="es-tabla"><thead><tr>' + b.cab.map(function (c) { return '<th>' + H(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>' + b.filas.map(function (f) { return '<tr>' + f.map(function (c) { return '<td>' + H(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      case 'ej':
        return '<ul class="es-ej">' + b.items.map(function (x) {
          return '<li>' + G(x.gu) + (x.lit ? '<span class="lit">' + H(x.lit) + '</span>' : '') + '<span class="nat">' + H(x.es) + '</span>' + (x.nota ? '<span class="nota">' + H(x.nota) + '</span>' : '') + '</li>';
        }).join('') + '</ul>';
    }
    return '';
  }

  /* ---------- práctica ---------- */
  var ESTADO = null;
  function barajar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function ejercicio(x, i) {
    var h = '<div class="es-x" data-i="' + i + '"><div class="q"><span class="es-num">' + (i + 1) + '.</span>';
    if (x.tipo === 'elige') {
      h += H(x.q) + '</div><div class="es-ops">' + x.ops.map(function (o, k) { return '<button class="es-op" data-k="' + k + '">' + (/[઀-૿]/.test(o) ? G(o) : H(o)) + '</button>'; }).join('') + '</div><div class="es-exp" hidden></div>';
    } else if (x.tipo === 'ordena') {
      h += 'Arma en gujarati: <b>' + H(x.es) + '</b></div><div class="es-linea"></div><div class="es-ops">' +
        barajar(x.piezas.map(function (p, k) { return { p: p, k: k }; })).map(function (o) { return '<button class="es-pz" data-k="' + o.k + '">' + E(o.p) + '</button>'; }).join('') +
        '</div><div class="es-btns"><button class="es-btn" data-acc="comprobar">Comprobar</button><button class="es-btn sec" data-acc="borrar">Borrar</button></div><div class="es-exp" hidden></div>';
    } else if (x.tipo === 'traduce') {
      h += 'Piensa cómo se dice en gujarati y después mira la respuesta: <b>' + H(x.es) + '</b></div>' +
        '<div class="es-btns"><button class="es-btn" data-acc="ver">Ver la respuesta</button></div><div class="es-resp" hidden>' + G(x.gu) + (x.nota ? '<div class="es-exp">' + H(x.nota) + '</div>' : '') +
        '<div class="es-btns"><button class="es-btn sec" data-acc="si">✓ Me salió</button><button class="es-btn sec" data-acc="no">✗ No me salió</button></div></div>';
    }
    return h + '</div>';
  }
  function marcar(i, ok) {
    if (ESTADO.res[i] != null) return;
    ESTADO.res[i] = ok;
    var hechos = ESTADO.res.filter(function (r) { return r != null; }).length;
    if (hechos === ESTADO.res.length) {
      var buenos = ESTADO.res.filter(Boolean).length;
      HECHO[ESTADO.id] = { ok: buenos, de: ESTADO.res.length, f: new Date().toISOString().slice(0, 10) }; guardar();
      var r = document.getElementById('es-res');
      r.hidden = false;
      r.innerHTML = '<b>' + buenos + ' de ' + ESTADO.res.length + '</b><br>' + (buenos === ESTADO.res.length ? '¡Todo bien! Ya puedes seguir con el próximo tema.' :
        buenos >= ESTADO.res.length * 0.7 ? 'Bien. Repasa lo que se te escapó y sigue adelante.' : 'Conviene repasar la explicación y volver a intentarlo.') +
        '<div class="es-btns" style="justify-content:center"><button class="es-btn sec" data-acc="repetir">Volver a practicar</button></div>';
    }
  }
  function activarPractica(lista) {
    [].forEach.call(app.querySelectorAll('.es-x'), function (div) {
      var i = +div.dataset.i, x = lista[i], exp = div.querySelector('.es-exp');
      if (x.tipo === 'elige') {
        [].forEach.call(div.querySelectorAll('.es-op'), function (b) {
          b.addEventListener('click', function () {
            var k = +b.dataset.k, ok = k === x.ok;
            [].forEach.call(div.querySelectorAll('.es-op'), function (o) { o.disabled = true; if (+o.dataset.k === x.ok) o.classList.add('bien'); });
            if (!ok) b.classList.add('mal');
            exp.hidden = false; exp.innerHTML = (ok ? '<b class="si">Correcto.</b> ' : '<b class="no">No es esa.</b> ') + H(x.exp || '');
            marcar(i, ok);
          });
        });
      } else if (x.tipo === 'ordena') {
        var linea = div.querySelector('.es-linea'), elegidas = [];
        function pintar() { linea.innerHTML = elegidas.map(function (k, j) { return '<button class="es-pz" data-j="' + j + '">' + E(x.piezas[k]) + '</button>'; }).join(''); }
        div.querySelector('.es-ops').addEventListener('click', function (ev) {
          var b = ev.target.closest('.es-pz'); if (!b || b.classList.contains('usada') || ESTADO.res[i] != null) return;
          b.classList.add('usada'); elegidas.push(+b.dataset.k); pintar();
        });
        linea.addEventListener('click', function (ev) {
          var b = ev.target.closest('.es-pz'); if (!b || ESTADO.res[i] != null) return;
          var k = elegidas.splice(+b.dataset.j, 1)[0]; div.querySelector('.es-ops .es-pz[data-k="' + k + '"]').classList.remove('usada'); pintar();
        });
        div.querySelector('[data-acc="borrar"]').addEventListener('click', function () {
          if (ESTADO.res[i] != null) return; elegidas = []; pintar();
          [].forEach.call(div.querySelectorAll('.es-ops .es-pz'), function (o) { o.classList.remove('usada'); });
        });
        div.querySelector('[data-acc="comprobar"]').addEventListener('click', function () {
          if (ESTADO.res[i] != null || elegidas.length < x.piezas.length) return;
          var dicho = elegidas.map(function (k) { return x.piezas[k]; }).join(' '), ok = dicho === x.piezas.join(' ') || (x.otras || []).indexOf(dicho) >= 0;
          linea.classList.add(ok ? 'bien' : 'mal');
          exp.hidden = false; exp.innerHTML = (ok ? '<b class="si">Correcto.</b> ' : '<b class="no">Así se dice:</b> ' + G(x.piezas.join(' ')) + '. ') + H(x.exp || '');
          marcar(i, ok);
        });
      } else if (x.tipo === 'traduce') {
        var resp = div.querySelector('.es-resp');
        div.querySelector('[data-acc="ver"]').addEventListener('click', function () { resp.hidden = false; this.hidden = true; });
        ['si', 'no'].forEach(function (a) {
          resp.querySelector('[data-acc="' + a + '"]').addEventListener('click', function () {
            if (ESTADO.res[i] != null) return;
            this.classList.add('es-btn'); this.style.borderColor = a === 'si' ? 'var(--verde)' : 'var(--rojo)';
            marcar(i, a === 'si');
          });
        });
      }
    });
  }

  /* ---------- tema ---------- */
  function tema(id, irPractica) {
    var lista = temas(), pos = -1;
    lista.forEach(function (x, k) { if (x.t.id === id) pos = k; });
    if (pos < 0 || !lista[pos].t.listo) { location.hash = ''; return; }
    var cur = lista[pos];
    app.innerHTML = '<p class="cargando">Cargando…</p>';
    (CACHE[id] ? Promise.resolve(CACHE[id]) : fetchJSON('data/estudio/' + id + '.json')).then(function (d) {
      CACHE[id] = d;
      var ti = IDX.unidades[cur.ui].temas.indexOf(cur.t);
      var h = '<span class="badge">Lección ' + (cur.ui + 1) + '.' + (ti + 1) + ' · ' + E(IDX.unidades[cur.ui].titulo) + '</span><h1>' + E(d.titulo) + '</h1>' +
        (HL ? HL.cabecera('estudio', id) : '');
      if (d.objetivos) h += '<ul class="es-obj">' + d.objetivos.map(function (o) { return '<li>' + H(o) + '</li>'; }).join('') + '</ul>';
      h += d.bloques.map(bloque).join('');
      if (d.practica && d.practica.length) {
        h += '<section class="es-prac"><h2 class="es-sec">Practica</h2>' + d.practica.map(ejercicio).join('') + '<div class="es-res" id="es-res" hidden></div></section>';
      }
      if (HL) h += HL.enlacesCualva('estudio', id);   // 21-dic-2026: «⚖️ ¿Cuál va?» del mismo concepto
      var ant = null, sig = null;
      for (var k = pos - 1; k >= 0; k--) if (lista[k].t.listo) { ant = lista[k]; break; }
      for (k = pos + 1; k < lista.length; k++) if (lista[k].t.listo) { sig = lista[k]; break; }
      h += '<div class="es-nav">' + (ant ? '<a href="#t/' + ant.t.id + '"><small>← Anterior</small>' + E(ant.t.titulo) + '</a>' : '<a href="#"><small>←</small>Índice del curso</a>') +
        (sig ? '<a class="sig" href="#t/' + sig.t.id + '"><small>Siguiente →</small>' + E(sig.t.titulo) + '</a>' : '<a class="sig" href="#"><small>→</small>Índice del curso</a>') + '</div>';
      app.innerHTML = h;
      ESTADO = { id: id, res: (d.practica || []).map(function () { return null; }) };
      activarPractica(d.practica || []);
      if (irPractica) { var s = document.querySelector('.es-prac'); if (s) window.scrollTo(0, s.offsetTop - 60); }
    }).catch(function () { app.innerHTML = '<p class="cargando">No se pudo cargar este tema. Revisa tu conexión y vuelve a intentarlo.</p>'; });
  }

  app.addEventListener('click', function (ev) { if (ESTADO && ev.target.closest('[data-acc="repetir"]')) tema(ESTADO.id, true); });
  function mostrar() {
    var m = location.hash.match(/^#t\/([\w-]+)/);
    if (m) tema(m[1]); else indice();
    window.scrollTo(0, 0);
  }
  function enIndice() { if (!/^#t\//.test(location.hash)) indice(); }
  if (HL) { HL.alCambiar(enIndice); HL.alFiltrar('estudio', enIndice); }
  Promise.all([fetchJSON('data/estudio/indice.json'), HL ? HL.cargar() : null]).then(function (x) { IDX = x[0]; mostrar(); window.addEventListener('hashchange', mostrar); })
    .catch(function () { app.innerHTML = '<p class="cargando">No se pudo cargar. Revisa tu conexión y vuelve a intentarlo.</p>'; });
})();
