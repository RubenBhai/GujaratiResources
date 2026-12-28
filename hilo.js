/* hilo.js (Claude, 27-dic-2026) — el hilo «Ya puedo…»: la tira que une la lección de antes, la de hoy y la que sigue.
   La usan leccion_notas («★ La idea de hoy») y leccion_fin («Ya puedes…»). Datos: data/hilo.json (recursos/hilo/armar_app.py).
   Y la memoria de cada idea, que usan vuelven.js y ya_puedo.js (datos: data/hilo_banco.json). localStorage 'hilo':
     { v:1, i:{ presente:{ b, m, f, t, c, vo:[], vd:[] } }, hechas:{ "1.3.2":1 } }
     b = veces bien seguidas · m = fallos · f = 1 si la última vez falló · t = cuándo (segundos) · c = lecciones terminadas entonces · vo, vd = frases que ya le tocaron
     Se pinta: firme (b ≥ 2) · en práctica · vuelve pronto (falló la última vez, o pasaron 2 lecciones o 10 días sin tocarla).
   Si el archivo no carga, las dos pantallas quedan como antes. Diseño aprobado por Rubén el 27-dic-2026: _claude/ruta_curso/hilo/HILO.md. */
(function () {
  'use strict';
  var D = document;
  function h(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function gu(txt, cls) { var e = h('span', 'gu' + (cls ? ' ' + cls : ''), txt); e.lang = 'gu'; return e; }
  function fila(cls, rotulo, x) {
    var f = h('div', 'hl-fila ' + cls), t = h('div', 'hl-t'), s = h('div', 'hl-f'), k = h('span', 'hl-k', rotulo); f.append(k, t);
    if (x.l) k.append(h('small', '', 'en la ' + x.l)); t.append(h('div', 'hl-p', x.p), s); s.append(gu(x.f, 'hl-gu')); return f;
  }
  var CLAVE = 'hilo', IDEAS = ['che', 'chhu', 'pronombres', 'presente', 'nathi', 'preguntas', 'terminaciones', 'game', 'futuro', 'hatu', 'hashe', 'pasado-sin', 'pasado-con', 'ke'];
  function memoria() { var m = null; try { m = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) {} m = m && m.v === 1 ? m : { v: 1 }; m.i = m.i || {}; m.hechas = m.hechas || {}; return m; }
  function recordar(m) { try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch (e) {} }
  function terminadas() { var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^leccion_\d+_\d+_[0-9R]$/.test(k) && localStorage.getItem(k) === 'completada') n++; } } catch (e) {} return n; }
  function orden(l) { var p = l.split('.'); return +p[0] * 100 + +p[1] * 10 + (p[2] === 'R' ? 9 : +p[2]); }   // 1.2.R va después de la 1.2.3
  window.Hilo = {
    h: h, gu: gu, orden: orden, memoria: memoria,
    vuelvenEn: function (l) { return /^1\.\d\.[123]$/.test(l) && l !== '1.1.1'; },   // lecciones con «Vuelven»
    hizo: function (l) { return !!memoria().hechas[l]; },
    termino: function (l) { var m = memoria(); m.hechas[l] = 1; recordar(m); },
    banco: function () { return fetch('data/hilo_banco.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); },
    firmeEn: function (l) { return /^1\.[234]\.R$/.test(l); },   // repasos con «¿Firme?» (firme.js)
    /* repaso: lo dijo sin mirar en «¿Firme?», al cerrar el módulo: si le salió, ya queda firme */
    anota: function (id, bien, vo, vd, repaso) {
      var m = memoria(), x = m.i[id] = m.i[id] || { b: 0, m: 0 }; if (bien) x.b = repaso ? Math.max(2, x.b + 1) : x.b + 1; else { x.b = 0; x.m++; } x.f = bien ? 0 : 1; x.t = Math.round(Date.now() / 1000); x.c = terminadas();
      x.vo = (x.vo || []).concat(vo == null ? [] : vo).slice(-12); x.vd = (x.vd || []).concat(vd == null ? [] : vd).slice(-12); recordar(m);
    },
    /* 'firme' · 'practica' · 'vuelve' */
    como: function (id) { var x = memoria().i[id]; if (!x) return 'practica'; return x.f || Date.now() / 1000 - x.t > 864000 || terminadas() - x.c >= 2 ? 'vuelve' : x.b >= 2 ? 'firme' : 'practica'; },
    /* una frase de la lista (oye o di) de esa idea: la del plan si no le ha tocado; si no, la primera que no ha visto; si ya vio todas, la que hace más tiempo */
    escoge: function (lista, hasta, vistas, plan) {
      vistas = vistas || []; var s = lista.map(function (x, i) { return i; }).filter(function (i) { return orden(lista[i].l) < orden(hasta); }); if (!s.length) return -1;
      if (plan != null && s.indexOf(plan) >= 0 && vistas.indexOf(plan) < 0) return plan;
      var nuevas = s.filter(function (i) { return vistas.indexOf(i) < 0; }); if (nuevas.length) return nuevas[0];
      return s.sort(function (a, b) { return vistas.lastIndexOf(a) - vistas.lastIndexOf(b); })[0];
    },
    /* qué vuelve en la lección: lo que hoy se usa, lo que él tiene flojo y lo que hace más que no practica. Hasta tres ideas, cada una con una frase para oír y una para armar */
    vuelve: function (l, D) {
      var plan = D.plan[l] || [], M = memoria().i, ids = [], P = {}; plan.forEach(function (e) { P[e.id] = e; });
      function mas(x) { if (ids.length < 3 && ids.indexOf(x) < 0 && D.banco[x]) ids.push(x); }
      plan.forEach(function (e) { if (e.por) mas(e.id); });
      IDEAS.filter(function (x) { return M[x] && Hilo.como(x) === 'vuelve' && Hilo.de(x, D) && orden(Hilo.de(x, D).l) < orden(l); }).sort(function (a, b) { return (M[b].f || 0) - (M[a].f || 0) || M[a].t - M[b].t; }).forEach(mas);
      plan.forEach(function (e) { mas(e.id); });
      return ids.map(function (x) { return Hilo.par(x, l, D, P[x]); }).filter(Boolean);
    },
    par: function (id, hasta, D, e) {
      var m = memoria().i[id] || {}, B = D.banco[id]; if (!B) return null; var o = Hilo.escoge(B.oye, hasta, m.vo, e && e.o), d = Hilo.escoge(B.di, hasta, m.vd, e && e.d); if (o < 0 || d < 0) return null;
      var por = e && e.por || (m.f ? 'La última vez te costó.' : e && e.hace > 1 ? 'Hace ' + e.hace + ' lecciones que no la practicas.' : 'Para que no se te olvide.');
      return { id: id, o: o, d: d, oye: B.oye[o], di: B.di[d], idea: Hilo.de(id, D), por: por };
    },
    de: function (id, D) { return D.ideas.filter(function (x) { return x.id === id; })[0]; },

    cargar: function (leccion) {   // la lección, o null: nunca falla
      return fetch('data/hilo.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return d && d.lecciones && d.lecciones[leccion] || null; }).catch(function () { return null; });
    },
    mayus: function (t) { return t.charAt(0).toUpperCase() + t.slice(1); },
    /* hecho: en la pantalla final, la de hoy ya lleva su ✔ y la que sigue es la que toca */
    tira: function (x, hecho) {
      var d = h('div', 'hl-tira');
      if (x.antes) d.append(fila('hl-ya', '✔ Ya puedo', x.antes));
      d.append(fila(hecho ? 'hl-ya hl-nuevo' : 'hl-hoy', hecho ? '✔ Ya puedo' : '★ Hoy', { p: x.p, f: x.f }));
      if (x.luego && !hecho) d.append(fila('hl-luego', 'Después', x.luego));
      return d;
    }
  };
  var s = D.createElement('style');
  s.textContent = '.hl-tira{width:100%;display:flex;flex-direction:column;gap:6px;--hl-1:#B8863D;--hl-ok:#8FCB9B;--hl-s:#C8B99A;--hl-c:rgba(232,217,192,.05);--hl-b:rgba(184,134,61,.28)}' +
    '.hl-fila{display:flex;gap:10px;align-items:center;text-align:left;padding:7px 12px;border-radius:14px;border:1px solid var(--hl-b);background:var(--hl-c)}' +
    '.hl-k{flex:0 0 76px;font-size:.8rem;font-weight:700;color:var(--hl-s);line-height:1.2}.hl-k small{display:block;font-weight:400;font-size:.8rem;color:var(--hl-s);margin-top:2px}.hl-t{flex:1;min-width:0}.hl-p{font-weight:600;line-height:1.25}' +
    '.hl-f{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px;color:var(--hl-s);font-size:.86rem;line-height:1.45}.hl-f .suena{font-size:.86rem!important}.hl-gu{font-size:1.02rem;color:var(--hl-1)}' +
    '.hl-ya .hl-k{color:var(--hl-ok)}.hl-hoy{border:2px solid var(--hl-1);background:rgba(184,134,61,.14)}.hl-hoy .hl-k{color:var(--hl-1);font-size:.95rem}.hl-hoy .hl-p{font-size:1.1rem}.hl-luego{border-style:dashed;opacity:.72}' +
    '.hl-claro .hl-tira{--hl-1:#B4602F;--hl-ok:#4E7355;--hl-s:#7B6B5B;--hl-c:#fff;--hl-b:#E0D3C0}.hl-claro .hl-nuevo{border:2px solid #6B8F71;background:rgba(107,143,113,.1)}';
  D.head.appendChild(s);
})();
