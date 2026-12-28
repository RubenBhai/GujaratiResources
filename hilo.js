/* hilo.js (Claude, 27-dic-2026) — el hilo «Ya puedo…»: la tira que une la lección de antes, la de hoy y la que sigue.
   La usan leccion_notas («★ La idea de hoy») y leccion_fin («Ya puedes…»). Datos: data/hilo.json (recursos/hilo/armar_app.py).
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
  window.Hilo = {
    h: h, gu: gu,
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
