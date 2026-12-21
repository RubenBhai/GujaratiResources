/* en_frases.js (Claude, Opus 5.5, 21-dic-2026; entrega 5 de los dos filtros): «En esta frase: …» y «Aquí practicas: …».
   Diseño: _claude/recursos_progresivos/conceptos/DISENO_CONCEPTOS.md, parte 3.3: una frase no «trata» de un concepto, lo contiene;
   se ofrece como enlace. El enlace lleva a su bloque (bloques.html#<id>), donde está explicado, con ejemplos y con el regreso a su lección.
   Datos: data/en_frases.json (recursos/conceptos/en_frases.py, desde la lista revisada en_frases_lista.json).
   EnFrases.cargar()              → promesa; si no carga, todo devuelve '' y la pantalla queda como antes
   EnFrases.linea(gu)             → «En esta frase: …» (como mucho 2 conceptos, los de nivel más alto) o ''
   EnFrases.dialogo(gus, txt, n)  → los conceptos de todas las líneas de un diálogo (como mucho n, los de nivel más alto) o ''
   EnFrases.bloque(texto)         → para las frases clave del tip: el bloque de la colección que es esa frase, o null
   Lo usan tarjetas.js, frases_presenta.js, pfd.js, dialogos.js y tip.js. */
(function () {
  'use strict';
  var D = null, P = null;
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function estilo() {
    if (document.getElementById('ef-css')) return;
    var s = document.createElement('style'); s.id = 'ef-css';
    s.textContent = '.ef{margin:6px 0 0;font-size:.86rem;line-height:1.5;color:var(--ink-soft,#b8a98d)}' +
      '.ef-a{color:var(--saffron,#B8863D);font-weight:600;text-decoration:none;white-space:normal}.ef-a:hover,.ef-a:focus-visible{text-decoration:underline}' +
      '.ef-sep{opacity:.6}.sin-es .ef{visibility:hidden}';
    document.head.appendChild(s);
  }
  function cargar() {
    if (!P) P = fetch('data/en_frases.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { D = d && d.frases ? d : null; if (D) estilo(); return D; }).catch(function () { return null; });
    return P;
  }
  function enlace(x) {
    var c = D.conceptos[x[0]];
    return c ? '<a class="ef-a" href="bloques.html#' + encodeURIComponent(x[1]) + '">' + E(c.n) + ' →</a>' : '';
  }
  function poner(xs, txt, n) {
    xs = xs.filter(function (x) { return D.conceptos[x[0]]; }).slice(0, n);
    return xs.length ? '<div class="ef">' + E(txt) + ': ' + xs.map(enlace).join('<span class="ef-sep"> · </span>') + '</div>' : '';
  }
  function linea(gu, txt) {
    if (!D || !gu) return '';
    return poner(D.frases[String(gu).trim()] || [], txt || 'En esta frase', 2);
  }
  function dialogo(gus, txt, n) {
    if (!D) return '';
    var vistos = {}, xs = [];
    (gus || []).forEach(function (g) {
      (D.frases[String(g || '').trim()] || []).forEach(function (x) { if (!vistos[x[0]]) { vistos[x[0]] = 1; xs.push(x); } });
    });
    // તો está en casi todos los diálogos (casi siempre para destacar algo): no dice qué se practica en uno, así que no cuenta aquí
    xs = xs.filter(function (x) { return x[0] !== 'to'; });
    xs.sort(function (a, b) { return ((D.conceptos[b[0]] || {}).k || 0) - ((D.conceptos[a[0]] || {}).k || 0); });
    return poner(xs, txt || 'Aquí practicas', n || 3);
  }
  // Una frase clave del tip «es» un bloque si la marca del bloque cubre al menos 6 de cada 10 letras de la frase.
  // Solo bloques de palabras (los de gramática, que empiezan con «…», como …ીને, no cuentan: la frase clave no es eso).
  function bloque(texto) {
    if (!D || !D.bloques) return null;
    var t = String(texto || '').replace(/[….]/g, '').trim(), mejor = null;
    if (!t) return null;
    Object.keys(D.bloques).forEach(function (id) {
      var b = D.bloques[id], re;
      if (/^…/.test(b[1])) return;
      try { re = new RegExp(b[0], 'g'); } catch (e) { return; }
      var m;
      while ((m = re.exec(t)) !== null) {
        if (!m[0].length) { re.lastIndex++; continue; }
        var f = m[0].length / t.length;
        if (f >= 0.6 && (!mejor || f > mejor.f)) mejor = { id: id, nombre: b[1], f: f };
      }
    });
    return mejor;
  }
  window.EnFrases = { cargar: cargar, linea: linea, dialogo: dialogo, bloque: bloque, enlace: function (id, txt) {
    return '<a class="ef-a" href="bloques.html#' + encodeURIComponent(id) + '">' + E(txt) + '</a>'; } };
})();
