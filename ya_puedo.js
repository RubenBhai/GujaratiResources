/* ya_puedo.js (Claude, 27-dic-2026; entrega 3 del hilo, aprobado por Rubén) — «Lo que ya sabes decir»: una línea por lección del nivel 1,
   con su estado (hilo.js: firme · en práctica · vuelve pronto), sus frases, «Repasar 1 minuto» (vuelven.html?idea=…), su nota y sus recursos.
   Al final, lo que viene en el nivel 2 y dónde ya lo dijo. Nada tiene candado. Datos: data/hilo_banco.json. */
(function () {
  'use strict';
  var D = document, Z = D.getElementById('zona'), PL = D.getElementById('player'), h = Hilo.h, gu = Hilo.gu, HL = window.HastaLeccion;
  var EST = { firme: 'Firme', practica: 'En práctica', vuelve: 'Vuelve pronto', luego: 'Más adelante' };
  function llego(l) { return !!(window.Progreso && Progreso.completa(l)) || !!(HL && HL.valor() && HL.indice(HL.valor()) >= HL.indice(l)); }
  function suena(a, b) {
    PL.pause(); D.querySelectorAll('.sonando').forEach(function (x) { x.classList.remove('sonando'); }); PL.src = a.indexOf('/') < 0 ? 'audios/clase_1_1/' + a : a; b.classList.add('sonando');
    PL.onended = PL.onerror = function () { b.classList.remove('sonando'); }; PL.play().catch(function () { b.classList.remove('sonando'); });
  }
  function linea(y) {
    var d = h('div', 'yp-li'), t = h('div', 'tx'), b; if (y.img) { var i = h('img'); i.src = y.img; i.alt = ''; i.loading = 'lazy'; d.append(i); }
    t.append(gu(y.gu), h('small', '', y.es)); if (y.q || y.l) t.append(h('small', '', (y.q ? y.q + ', en la ' : 'En una nota de la ') + y.l)); d.append(t);
    if (y.a) { b = h('button', '', '▶'); b.type = 'button'; b.setAttribute('aria-label', 'Escuchar'); b.onclick = function () { suena(y.a, b); }; d.append(b); } return d;
  }
  function enlace(cls, txt, href) { var a = h('a', cls, txt); a.href = href; return a; }
  function fila(id, est, x) {
    var d = h('details', 'yp-i' + (est === 'luego' ? ' luego' : '')), s = h('summary'), t = h('div', 'tx'), f = h('div', 'hl-f'); d.id = id; f.append(gu(x.f, 'hl-gu')); t.append(h('b', '', x.p), f);
    s.append(h('span', 'yp-pt ' + est), t, h('span', 'yp-l', x.l)); s.firstChild.title = EST[est] || ''; d.append(s); return d;
  }
  function una(x) {
    var si = llego(x.l), est = si ? Hilo.como(x.id) : 'luego', d = fila(x.id, est, x), hecho = false;
    d.addEventListener('toggle', function () {
      if (!d.open || hecho) return; hecho = true; var c = h('div', 'yp-ab'); d.append(c);
      if (!si) { c.append(h('div', 'yp-est', 'Es de la lección ' + x.l + '. No tiene candado: si quieres, ábrela ya.')); }
      else c.append(h('div', 'yp-est', { firme: 'Firme: te salió las últimas veces.', practica: 'En práctica.', vuelve: 'Vuelve pronto: hace rato que no la usas, o la última vez te costó.' }[est]));
      x.m.forEach(function (y) { c.append(linea(y)); });
      if (x.pr && si) { c.append(h('b', '', '🚪 Para la predicación')); x.pr.forEach(function (y) { c.append(linea(y)); }); }
      if (!si) { c.append(enlace('btn-sec', 'Abrir la lección ' + x.l + ' →', 'leccion_loader.html?leccion=' + x.l)); return; }
      if (X.banco[x.id]) c.append(enlace('btn-main', '🔁 Repasar 1 minuto', 'vuelven.html?idea=' + x.id));
      c.append(enlace('btn-sec', 'Ver su nota', 'leccion_notas.html?leccion=' + x.l + '#n' + x.n));
      var C = HL && HL.conceptos && HL.conceptos(), v = HL && HL.valor(), re = ((C && C.ampliar && C.ampliar[x.l]) || []).filter(function (r) { return HL.indice(r.lee) <= Math.max(HL.indice(v), HL.indice(x.l)); }).slice(0, 3);
      if (re.length) { var r = h('div', 'yp-re'); re.forEach(function (y) { var a = enlace('', '', y.href), n = h('span', '', y.tit); if (y.tipo === 'bloque') { n = gu(y.tit); } a.append(h('span', '', { tema: '📚', clase: '🎛️', bloque: '🧱', par: '⚖️' }[y.tipo] || '🔎'), n); r.append(a); }); c.append(h('b', '', 'Para ampliar'), r); }
    }); return d;
  }
  function viene(x) {
    var d = fila('v' + x.l.replace(/\./g, ''), 'luego', x), p = d.querySelector('.yp-pt'), hecho = false; p.className = ''; p.textContent = x.ya.length ? '🌱' : '✨'; p.title = x.ya.length ? 'Ya salió' : 'Nueva';
    d.addEventListener('toggle', function () { if (!d.open || hecho) return; hecho = true; var c = h('div', 'yp-ab'); c.append(h('div', 'yp-est', x.ya.length ? 'Ya salió en el nivel 1:' : 'Es nueva: todavía no ha salido en un diálogo.')); x.ya.forEach(function (y) { c.append(linea(y)); }); d.append(c); }); return d;
  }
  var X;
  function pinta() {
    var ya = X.ideas.filter(function (x) { return llego(x.l); }).length, ley = h('div', 'yp-ley'), l = h('div', 'vu-lista'), v = h('div', 'vu-lista'), s = X.viene.filter(function (x) { return x.ya.length; }).length;
    [['firme', 'Firme'], ['practica', 'En práctica'], ['vuelve', 'Vuelve pronto']].forEach(function (e) { var i = h('span'); i.append(h('span', 'yp-pt ' + e[0]), e[1]); ley.append(i); });
    Z.append(h('span', 'badge', 'Ya puedo…'), h('h1', 'vu-h1', 'Lo que ya sabes decir'), h('p', 'vu-nota', ya ? 'Ya tienes ' + ya + ' de ' + X.ideas.length + ' ideas del nivel 1. Toca una para oírla y repasarla.' : 'Cada lección te da una idea nueva. Aquí se van juntando.'), ley);
    X.ideas.forEach(function (x) { l.append(una(x)); }); X.viene.forEach(function (x) { v.append(viene(x)); });
    Z.append(l); if (X.listo && llego('1.4.3')) Z.append(enlace('btn-main', '🎤 Listo para hablar: una visita, sin mirar', 'firme.html?listo=1&de=ya'));   // entrega 5
    Z.append(h('h2', 'yp-h2', 'Lo que viene: el nivel 2'), h('p', 'vu-nota', 'De ' + X.viene.length + ' ideas, ' + s + ' ya salieron en el nivel 1. 🌱'), v);
    var a = location.hash.slice(1), e = a && D.getElementById(a); if (e && e.tagName === 'DETAILS') { e.open = true; setTimeout(function () { e.scrollIntoView({ block: 'start' }); }, 60); }
  }
  Promise.all([Hilo.banco(), HL ? HL.cargar().catch(function () {}) : null]).then(function (r) { X = r[0]; pinta(); })
    .catch(function () { Z.append(h('p', 'subtitle', 'No se pudo cargar el contenido. Revisa tu conexión.')); });
})();
