/* novedades.js (Claude, 26-dic-2026; idea de Rubén): qué cambió en las lecciones, para quien quiera verlo de nuevo.
   Datos: data/novedades.json (lo escribe recursos/progreso/novedades.py). Se usa en tres lugares, según lo que haya en la página:
     #novedades      (contenido.html)   el aviso «✨ Mejoramos las lecciones», hasta que lo abra o lo cierre
     #nv-app         (novedades.html)   la página completa
     Novedades.de(L) (lista del módulo y mapa)  lo nuevo de esa lección que el alumno todavía no abrió
   No cambia el progreso: una lección terminada sigue terminada. localStorage: novedades_vista (versión) · novedades_abiertas {"139|1.2.2|0":1} */
(function () {
  'use strict';
  var K = 'novedades_abiertas', datos = null, P = window.Progreso;
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function poner(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function abiertas() { try { return JSON.parse(leer(K) || '{}') || {}; } catch (e) { return {}; } }
  function marcar(id) { var a = abiertas(); a[id] = 1; poner(K, JSON.stringify(a)); }
  function cargar() {
    if (datos) return Promise.resolve(datos);
    return fetch('data/novedades.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { return (datos = d); });
  }
  function toca(L) { return !!P && (P.completa(L) || P.empezada(L)); }        // solo le interesa a quien ya la estudió
  /* Lo nuevo de una lección que el alumno todavía no abrió: [{id, i, q, h}] */
  function de(L) {
    var ab = abiertas(), out = [];
    ((datos && datos.entregas) || []).forEach(function (e) {
      e.lecciones.forEach(function (x) { if (x.l === L) x.c.forEach(function (c, n) { var id = e.v + '|' + L + '|' + n; if (!ab[id]) out.push({ id: id, i: c.i, q: c.q, h: c.h }); }); });
    });
    return out;
  }
  document.addEventListener('click', function (ev) { var a = ev.target.closest && ev.target.closest('a[data-nov]'); if (a) marcar(a.dataset.nov); }, true);
  window.Novedades = { cargar: cargar, de: de, toca: toca };

  /* ── Aviso en el menú ── */
  var av = document.getElementById('novedades');
  /* 28-dic-2026 (Rubén: «abrí las novedades, no lo vi todo y al regresar ya no me apareció… debe desaparecer si realmente ya lo vi todo»):
     el aviso del recorrido ya no se va al abrirlo. Sigue mientras falte alguna portada (nunca vista, o cambiada después: la misma regla que
     recorrido.js) y dice cuántas faltan. La ✕ lo cierra hasta la próxima versión (novedades_cerrado). */
  function avisar() {
    cargar().then(function (d) {
      var e = d.entregas[0]; av.innerHTML = ''; if (!e) return;
      if (e.aviso && /^recorrido\.html/.test(e.aviso.h)) {
        if (+(leer('novedades_cerrado') || 0) >= e.v) return;
        return fetch('data/recorrido.json').then(function (r) { return r.json(); }).then(function (R) {
          var m = {}; try { m = JSON.parse(leer('recorrido_caps') || '{}') || {}; } catch (x) {}
          var q = R.caps.filter(function (c) { var s = m[c.id]; if (!s) return true; if (s === 1) s = 155; return !!c.nuevo && s < c.nuevo; }), n = q.length;
          if (n) aviso(e, e.aviso.h, e.aviso.t, n === 1 ? '«' + q[0].t + '»: ' + q[0].s.charAt(0).toLowerCase() + q[0].s.slice(1) + '.' : n < R.caps.length ? 'Te faltan ' + n + ' de ' + R.caps.length + ' temas por ver.' : e.aviso.s, 'novedades_cerrado');   // si solo falta uno, dice cuál
        });
      }
      if (+(leer('novedades_vista') || 0) >= e.v) return;
      if (e.aviso) return aviso(e, e.aviso.h, e.aviso.t, e.aviso.s);   // se le ofrece a todos, también a quien perdió su progreso
      if (!leer('ultima_posicion') && !(P && e.lecciones.some(function (x) { return P.completa(x.l); }))) return;   // quien empieza hoy no necesita saber qué cambió
      var n = e.lecciones.filter(function (x) { return toca(x.l); }).length;
      aviso(e, 'novedades.html', 'Mejoramos las lecciones', n > 1 ? 'Hay algo nuevo en ' + n + ' lecciones que ya estudiaste.' : 'Mira qué cambió. Tu progreso sigue igual.');
    }).catch(function () {});
  }
  if (av) { avisar(); window.addEventListener('pageshow', function (x) { if (x.persisted) avisar(); }); }   // al volver con «Atrás», se pone al día
  function aviso(e, h, t, s, k) {
    av.innerHTML = '<div class="nv-aviso"><a href="' + E(h) + '"><span class="nv-i">✨</span><span class="nv-t"><b>' + E(t) + '</b><span>' + E(s) + '</span></span><span>→</span></a><button type="button" aria-label="Cerrar">✕</button></div>';
    av.querySelector('button').onclick = function () { poner(k || 'novedades_vista', String(e.v)); av.innerHTML = ''; };
  }

  /* ── Página ── */
  var app = document.getElementById('nv-app');
  if (app) cargar().then(function (d) {
    var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    if (d.entregas[0]) poner('novedades_vista', String(d.entregas[0].v));
    function pintar() {
      var ab = abiertas();
      app.innerHTML = d.entregas.map(function (e) {
        var f = e.f.split('-'), ya = e.lecciones.filter(function (x) { return toca(x.l); }), otras = e.lecciones.filter(function (x) { return !toca(x.l); });
        function caja(x, abre) {
          var hecha = P && P.completa(x.l), nuevos = x.c.filter(function (c, n) { return !ab[e.v + '|' + x.l + '|' + n]; }).length;
          return '<details class="nv-lec"' + (abre ? ' open' : '') + '><summary><b>Lección ' + E(x.l) + '</b><span class="nv-n">' + (hecha ? '✔ terminada' : '') + (nuevos ? '' : ' · visto') + '</span></summary>' +
            x.c.map(function (c, n) { var id = e.v + '|' + x.l + '|' + n; return '<a class="nv-item' + (ab[id] ? ' vista' : '') + '" data-nov="' + E(id) + '" href="' + E(c.h) + '"><span class="nv-i">' + c.i + '</span><span>' + E(c.q) + '</span><span class="nv-f">' + (ab[id] ? '✓' : '→') + '</span></a>'; }).join('') + '</details>';
        }
        return '<section><p class="nv-fecha">' + (+f[2]) + ' de ' + MES[+f[1] - 1] + '</p><h2 style="margin-top:2px">' + E(e.titulo) + '</h2>' +
          e.general.map(function (g) { return '<a class="nv-item" href="' + E(g.h) + '"><span class="nv-i">' + g.i + '</span><span>' + E(g.q) + '</span><span class="nv-f">→</span></a>'; }).join('') +
          (ya.length ? '<h2>En las lecciones que ya estudiaste</h2>' + ya.map(function (x, k) { return caja(x, k === ya.length - 1); }).join('') : '') +
          (otras.length ? '<h2>' + (ya.length ? 'En las demás' : 'En las lecciones') + '</h2>' + (ya.length ? '<p class="sub">Lo vas a encontrar cuando llegues.</p>' : '') + otras.map(function (x) { return caja(x, false); }).join('') : '') +
          (e.corregido && e.corregido.length ? '<h2 id="c112">Lo que corregimos en la 1.1.2</h2><div class="nv-corr">' + e.corregido.map(function (c) {
            return '<div><s class="gu">' + E(c.antes) + '</s> → <b class="gu">' + E(c.ahora) + '</b><p>' + E(c.por).replace(/([\u0A80-\u0AFF][\u0A80-\u0AFF ]*[\u0A80-\u0AFF])/g, '<span class="gu">$1</span>') + '</p></div>'; }).join('') + '</div>' : '') + '</section>';
      }).join('');
    }
    pintar(); window.addEventListener('pageshow', pintar);
    if (location.hash) { var x = document.getElementById(location.hash.slice(1)); if (x) x.scrollIntoView(); }
  }).catch(function () { app.innerHTML = '<p class="cargando">No pude cargar las novedades. Revisa la conexión.</p>'; });
})();
