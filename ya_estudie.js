/* ya_estudie.js (Claude, 26-dic-2026; pedido de Rubén): «Lo que ya estudié», en «Mi guía» (guia.html#ya-estudie).
   El alumno marca qué lecciones terminó, hasta dónde llegó en la que tiene a medias y qué recursos ya estudió, y su
   marcador queda al día sin repetir nada. Sirve también para quien cambió de teléfono o reinstaló la app.
   No guarda nada propio: escribe lo mismo que escribe la app cuando él hace las cosas (ultima_posicion.js, leccion_fin.js,
   estudio.js, cualva.js), así todas las pantallas lo ven. Nada se desmarca solo: solo lo que él toque.
   27-dic-2026 (Rubén: «me equivoqué en una lección más avanzada y quiero corregir una anterior, no me deja»): la última que elige
   manda en las dos direcciones; si es anterior, las de después pierden la marca (con «Deshacer»), no lo que hizo dentro de ellas.
   Uso: <section id="ya-estudie"></section> · YaEstudie.montar(LECCIONES, alCambiar) con LECCIONES = [['1.1.1', 'Título'], …] */
(function () {
  'use strict';
  var P = window.Progreso, caja = document.getElementById('ya-estudie'), LEC = [], avisar = function () {}, deshacer = null, REC = null, abierto = {};
  if (!P || !caja) return;
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function poner(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function json(k) { try { return JSON.parse(leer(k) || '{}') || {}; } catch (e) { return {}; } }

  var st = document.createElement('style');
  st.textContent =
    '#ya-estudie{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:18px 16px;margin:16px 0;scroll-margin-top:80px}' +
    '#ya-estudie .ye-t{font-family:Fraunces,serif;font-size:1.3rem;font-weight:700;margin-bottom:4px}' +
    '#ya-estudie p{color:var(--ink-soft);line-height:1.5}' +
    '.ye-barra{height:12px;border-radius:50px;background:#241D1A;overflow:hidden;margin:14px 0 6px}.ye-barra i{display:block;height:100%;background:var(--verde);border-radius:50px;transition:width .35s}' +
    '.ye-cuenta{font-weight:700;margin-bottom:16px}' +
    '.ye-preg{display:block;font-weight:700;font-size:1.08rem;margin:16px 0 8px}' +
    '.ye-sel{width:100%;min-height:50px;font:600 1.05rem "Source Sans 3",sans-serif;color:var(--paper);background:#241D1A;border:1px solid var(--saffron);border-radius:12px;padding:10px 12px}' +
    '.ye-aviso{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:12px;padding:10px 14px;border-radius:12px;background:rgba(163,201,69,.14);border:1px solid rgba(163,201,69,.5);font-weight:600;line-height:1.4}' +
    '.ye-aviso[hidden]{display:none}.ye-aviso button{background:none;border:0;color:var(--paper);font:700 1rem "Source Sans 3",sans-serif;text-decoration:underline;cursor:pointer;min-height:40px;padding:4px}' +
    '#ya-estudie details{border-top:1px solid var(--border);margin-top:14px}#ya-estudie details details{margin-top:0}' +
    '#ya-estudie summary{cursor:pointer;padding:14px 2px;font-weight:700;font-size:1.05rem;display:flex;justify-content:space-between;gap:10px;align-items:center;list-style:none}' +
    '#ya-estudie summary::-webkit-details-marker{display:none}#ya-estudie summary::after{content:"▾";color:var(--saffron);transition:transform .2s}#ya-estudie details[open]>summary::after{transform:rotate(180deg)}' +
    '#ya-estudie summary span.n{margin-left:auto;color:var(--ink-soft);font-weight:600;font-size:.95rem;white-space:nowrap}' +
    '.ye-fila{display:flex;align-items:center;gap:12px;width:100%;min-height:50px;padding:8px 10px;margin-bottom:6px;background:#241D1A;border:1px solid transparent;border-radius:12px;color:var(--paper);font:500 1.02rem "Source Sans 3",sans-serif;text-align:left;cursor:pointer;line-height:1.35}' +
    '.ye-fila .m{flex:0 0 28px;height:28px;border-radius:8px;border:2px solid var(--ink-soft);display:flex;align-items:center;justify-content:center;font-weight:700;color:transparent}' +
    '.ye-fila[aria-pressed=true]{border-color:rgba(163,201,69,.55)}.ye-fila[aria-pressed=true] .m{background:var(--verde);border-color:var(--verde);color:#1F2A10}' +
    '.ye-fila b{color:var(--saffron);margin-right:4px}.ye-fila .gu{font-size:1.1rem}' +
    '.ye-sub{color:var(--saffron);font-weight:700;margin:12px 2px 8px}' +
    '.ye-todo{background:none;border:1px solid var(--saffron);color:var(--paper);border-radius:50px;min-height:42px;padding:8px 16px;font:700 .98rem "Source Sans 3",sans-serif;cursor:pointer;margin:2px 0 10px}' +
    '#ya-estudie :focus-visible{outline:3px solid var(--verde);outline-offset:2px}' +
    '@media (prefers-reduced-motion:reduce){.ye-barra i,#ya-estudie summary::after{transition:none}}';
  document.head.appendChild(st);

  function hechas() { return LEC.filter(function (l) { return P.completa(l[0]); }); }
  function siguiente() { return LEC.filter(function (l) { return !P.completa(l[0]); })[0] || null; }
  function fila(clave, si, html) { return '<button type="button" class="ye-fila" data-k="' + E(clave) + '" aria-pressed="' + (si ? 'true' : 'false') + '"><span class="m">✓</span><span>' + html + '</span></button>'; }

  /* ── Recursos: de cada uno, sus partes; cómo se lee y cómo se guarda cada marca ── */
  var MARCA = {
    rec: { si: function (k) { return P.hizo('rec', k); }, pon: function (k, v) { P.marcarRecurso(k, v); } },
    estudio: { si: function (k) { return !!json('estudio_hecho')[k]; }, pon: function (k, v) { var h = json('estudio_hecho'); if (v) h[k] = h[k] || Date.now(); else delete h[k]; poner('estudio_hecho', JSON.stringify(h)); } },
    cualva: { si: function (k) { return leer('cv_dom_' + k) === '1'; }, pon: function (k, v) { poner('cv_dom_' + k, v ? '1' : null); if (v) poner('cv_visto_' + k, '1'); } },
    real: { si: function (k) { return leer('real_hecha_' + k) === '1'; }, pon: function (k, v) { poner('real_hecha_' + k, v ? '1' : null); } }
  };
  function traer(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function cargarRecursos() {
    if (REC) return Promise.resolve(REC);
    return Promise.all(['data/transforma/clases.json', 'data/estudio/indice.json', 'data/cualva/cualva.json', 'data/real/clips.json', 'data/pfd/tramos.json',
      'data/dialogos/dialogos.json', 'data/bloques/bloques.json', 'data/tarjetas/tarjetas_rapidas.json', 'data/frases/categorias.json'].map(traer)).then(function (d) {
      var r = [];
      function mas(ico, n, tipo, grupos) { grupos = grupos.filter(function (g) { return g.it.length; }); if (grupos.length) r.push({ ico: ico, n: n, tipo: tipo, g: grupos }); }
      if (d[0]) mas('🎛️', 'Clases maestras', 'rec', [{ it: d[0].clases.filter(function (c) { return c.listo; }).map(function (c) { return ['transforma:' + c.n, '<b>' + c.n + '.</b> ' + E(c.t)]; }) }]);
      if (d[1]) mas('📚', 'Para estudiar en serio', 'estudio', (d[1].unidades || []).map(function (u) { return { t: u.titulo, it: (u.temas || u.lecciones || []).filter(function (t) { return t.listo; }).map(function (t) { return [t.id, E(String(t.titulo).replace(/<\/?g>/g, ''))]; }) }; }));
      if (d[6]) mas('🧱', 'Bloques de construcción', 'rec', [{ it: d[6].categorias.map(function (c) { return ['bloques:' + c.id, E(c.titulo)]; }) }]);
      if (d[2]) mas('⚖️', '¿Cuál va?', 'cualva', [{ it: d[2].pares.map(function (c) { return [c.id, '<span class="gu">' + E(c.tit) + '</span>']; }) }]);
      if (d[3]) mas('🎧', 'Gujarati real', 'real', [{ it: Object.keys(d[3].lecciones).filter(function (L) { return !(d[3].recicla && d[3].recicla[L]); }).map(function (L) { return [L.replace(/\./g, '_'), 'Las voces de la lección ' + L]; }) }]);
      if (d[4]) mas('🧩', 'Palabra → Frase → Diálogo', 'rec', [{ it: d[4].tramos.filter(function (t) { return t.listo; }).map(function (t) { return ['pfd:' + t.id, 'Lecciones ' + E(t.nombre)]; }) }]);
      if (d[5]) mas('🗣️', 'Diálogos maestros', 'rec', d[5].secciones.map(function (s) { return { t: s.titulo, it: s.lecciones.map(function (l) { return ['dialogos:' + l.id, '<b>' + l.n + '.</b> ' + E(l.titulo)]; }) }; }));
      if (d[8]) mas('💬', 'Curso de frases', 'rec', [{ it: d[8].categorias.map(function (c) { return ['frases:' + c.set, E(c.nombre)]; }) }]);
      if (d[7]) mas('🗂️', 'Tarjetas rápidas', 'rec', [{ it: d[7].categorias.map(function (c) { return ['tarjetas:' + c.id, E(c.titulo)]; }) }]);
      REC = r; return r;
    });
  }
  function items(R) { return R.g.reduce(function (a, g) { return a.concat(g.it); }, []); }

  /* ── «En la 1.2.2 voy por…»: solo las partes que esa lección tiene ── */
  var BOTONES = {};
  function botones(L) {
    if (BOTONES[L]) return Promise.resolve(BOTONES[L]);
    var c = L.replace(/\./g, '_');
    return traer('data/' + c + '/guia_navegacion_' + c + '.json').then(function (d) {
      var b = BOTONES[L] = (d && d.botones) || {};
      if (d && d.enlaces && !d.enlaces.some(function (e) { return /^video\.html\?leccion=/.test(e.href || ''); })) b.sinVideo = 1;   // 28-dic-2026: la 1.2.R y la 1.3.R no tienen diálogo con escenas («Voy por: Diálogo con escenas» llevaba a una pantalla rota)
      return b;
    });
  }
  function selLugar(L) {
    var b = BOTONES[L] || {}, lug = P.lugar(L), actual = lug && P.empezada(L) ? P.partes(lug.url).clave : '';
    if (/^juego:/.test(actual)) actual = 'juego:a';
    var ps = P.pasos(L).filter(function (s) { return (!s.boton || b[s.boton] !== false) && !(s.id === 'video' && b.sinVideo); });
    if (actual && !ps.some(function (s) { return s.id === actual; })) actual = lug.pagina === 'leccion_pensarEnGUJ' ? 'aprende' : '';
    return '<label class="ye-preg" for="ye-lugar">Y en la ' + L + ', ¿hasta dónde llegaste?</label><select class="ye-sel" id="ye-lugar" data-l="' + L + '">' +
      '<option value="">Todavía no la empiezo</option>' + ps.map(function (s) { return '<option value="' + s.id + '"' + (s.id === actual ? ' selected' : '') + '>Voy por: ' + E(s.n) + '</option>'; }).join('') +
      '<option value="fin">✔ Ya la terminé</option></select>';
  }

  function pintar(aviso) {
    var n = hechas().length, sig = siguiente(), tot = LEC.length;
    // la última terminada SIN huecos: «terminé hasta la…»
    var hasta = -1; for (var i = 0; i < tot && P.completa(LEC[i][0]); i++) hasta = i;
    var h = '<div class="ye-t">✔ Lo que ya estudié</div><p>Marca aquí lo que ya hiciste y tu marcador queda al día. No tienes que repetir nada.</p>' +
      '<div class="ye-barra"><i style="width:' + Math.round(100 * n / tot) + '%"></i></div><div class="ye-cuenta">' + (n ? n + ' de ' + tot + ' lecciones terminadas' : 'Todavía no hay lecciones marcadas') + '</div>' +
      '<label class="ye-preg" for="ye-hasta">¿Cuál es la última lección que terminaste?</label><select class="ye-sel" id="ye-hasta"><option value="-1">' + (hasta < 0 ? 'Elige una lección' : 'Ninguna todavía') + '</option>' +
      LEC.map(function (l, i) { return '<option value="' + i + '"' + (i === hasta ? ' selected' : '') + '>' + l[0] + ' · ' + E(l[1]) + '</option>'; }).join('') + '</select>' +
      (sig ? '<div id="ye-lugar-caja">' + (BOTONES[sig[0]] ? selLugar(sig[0]) : '') + '</div>' : '<p style="margin-top:14px">🎉 ¡Ya terminaste todas las que están publicadas!</p>') +
      '<div class="ye-aviso" role="status"' + (aviso ? '' : ' hidden') + '><span>' + (aviso || '') + '</span>' + (deshacer ? '<button type="button" id="ye-deshacer">Deshacer</button>' : '') + '</div>' +
      '<details data-d="lec"' + (abierto.lec ? ' open' : '') + '><summary>Marcar lección por lección</summary>' +
      LEC.map(function (l) { return fila('L' + l[0], P.completa(l[0]), '<b>' + l[0] + '</b>' + E(l[1])); }).join('') + '</details>' +
      '<details data-d="rec"' + (abierto.rec ? ' open' : '') + '><summary>Recursos que ya estudié</summary><div id="ye-rec"></div></details>';
    caja.innerHTML = h;
    if (abierto.rec) pintarRecursos();
    if (sig && !BOTONES[sig[0]]) botones(sig[0]).then(function () { var c = document.getElementById('ye-lugar-caja'), s = siguiente(); if (c && s && s[0] === sig[0]) c.innerHTML = selLugar(sig[0]); });
  }
  function pintarRecursos() {
    var c = document.getElementById('ye-rec'); if (!c) return;
    if (!REC) { c.innerHTML = '<p>Un momento…</p>'; cargarRecursos().then(function (r) { if (r.length) pintarRecursos(); else { REC = null; var x = document.getElementById('ye-rec'); if (x) x.innerHTML = '<p>No pude cargar la lista. Revisa la conexión y vuelve a abrirla.</p>'; } }); return; }
    c.innerHTML = REC.map(function (R, i) {
      var it = items(R), M = MARCA[R.tipo], si = it.filter(function (x) { return M.si(x[0]); }).length;
      return '<details data-d="r' + i + '"' + (abierto['r' + i] ? ' open' : '') + '><summary>' + R.ico + ' ' + E(R.n) + '<span class="n">' + (si ? '✓ ' + si + ' de ' + it.length : it.length) + '</span></summary>' +
        '<button type="button" class="ye-todo" data-todo="' + i + '">' + (si === it.length ? 'Quitar todas las marcas' : 'Ya lo estudié todo') + '</button>' +
        R.g.map(function (g) { return (g.t && R.g.length > 1 ? '<div class="ye-sub">' + E(g.t) + '</div>' : '') + g.it.map(function (x) { return fila('R' + i + '|' + x[0], M.si(x[0]), x[1]); }).join(''); }).join('') + '</details>';
    }).join('');
  }

  /* Quita la marca de «terminada» a esas lecciones y todo lo que salía de ella: el «Llegué hasta la lección…» de los recursos, si había
     subido solo (hasta_leccion.js; el que eligió a mano se respeta), y un «Continuar» que quedaría más adelante de la que ahora sigue. */
  function quitar(ls) {
    ls.forEach(function (L) { P.terminar(L, false); });
    var v = leer('hasta_leccion'), a = leer('hasta_leccion_auto');
    if (a && ls.indexOf(a) >= 0) { if (v === a) poner('hasta_leccion', null); poner('hasta_leccion_auto', null); }
    var u = json('ultima_posicion'), sig = siguiente(), cod = LEC.map(function (l) { return l[0]; });
    if (u.leccion && sig && (cod.indexOf(u.leccion) > cod.indexOf(sig[0]) && !P.completa(u.leccion) || ls.indexOf(u.leccion) >= 0 && u.pagina === 'leccion_fin')) poner('ultima_posicion', null);
  }

  /* Copia de lo que se va a tocar, para «Deshacer» */
  function foto() { var o = {}; LEC.forEach(function (l) { var k = 'leccion_' + l[0].replace(/\./g, '_'); o[k] = leer(k); }); ['progreso_lecciones', 'ultima_posicion', 'hasta_leccion', 'hasta_leccion_auto'].forEach(function (k) { o[k] = leer(k); }); return o; }
  function listo(txt) { pintar(txt); avisar(); }
  function total() { var n = hechas().length; return !n ? 'tu marcador quedó sin lecciones terminadas.' : n === 1 ? 'tu marcador dice 1 lección terminada.' : 'tu marcador dice ' + n + ' lecciones terminadas.'; }

  caja.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.id === 'ye-hasta') {
      var i = +el.value; deshacer = foto();
      for (var k = 0; k <= i; k++) P.terminar(LEC[k][0], true);
      var fuera = LEC.slice(i + 1).map(function (l) { return l[0]; }).filter(P.completa);
      if (fuera.length) quitar(fuera);
      listo('✓ Guardado: ' + total() + (!fuera.length ? '' : ' Quité la marca de ' + (fuera.length === 1 ? 'la ' + fuera[0] : fuera.length + ' lecciones, de la ' + fuera[0] + ' a la ' + fuera[fuera.length - 1]) + '. Lo que hiciste en ' + (fuera.length === 1 ? 'ella' : 'ellas') + ' no se borró.'));
    } else if (el.id === 'ye-lugar') {
      var L = el.dataset.l; deshacer = foto();
      if (el.value === 'fin') { P.terminar(L, true); listo('✓ Lección ' + L + ' terminada: ' + total()); return; }
      P.ponerLugar(L, el.value || null);
      listo(el.value ? '✓ Guardado. Al entrar a la ' + L + ' seguirás en «' + E(P.pasos(L).filter(function (s) { return s.id === el.value; })[0].n) + '».' : '✓ Guardado.');
    }
    var f = document.getElementById(el.id); if (f) f.focus({ preventScroll: true });
  });
  caja.addEventListener('click', function (ev) {
    if (ev.target.id === 'ye-deshacer' && deshacer) { Object.keys(deshacer).forEach(function (k) { poner(k, deshacer[k]); }); deshacer = null; listo('Listo: quedó como estaba.'); return; }
    var t = ev.target.closest('[data-todo]');
    if (t) {
      var R = REC[+t.dataset.todo], M = MARCA[R.tipo], it = items(R), faltan = it.some(function (x) { return !M.si(x[0]); });
      it.forEach(function (x) { M.pon(x[0], faltan); }); pintarRecursos(); return;
    }
    var b = ev.target.closest('.ye-fila'); if (!b) return;
    var k = b.dataset.k, si = b.getAttribute('aria-pressed') !== 'true';
    if (k.charAt(0) === 'L') { deshacer = foto(); if (si) P.terminar(k.slice(1), true); else quitar([k.slice(1)]); listo('✓ Guardado: ' + total()); var g = caja.querySelector('.ye-fila[data-k="' + k + '"]'); if (g) g.focus({ preventScroll: true }); return; }
    var p = k.slice(1).split('|'), RR = REC[+p[0]]; MARCA[RR.tipo].pon(p[1], si); b.setAttribute('aria-pressed', si ? 'true' : 'false');
    var it2 = items(RR), n2 = it2.filter(function (x) { return MARCA[RR.tipo].si(x[0]); }).length, d = b.closest('details');
    d.querySelector('.n').textContent = n2 ? '✓ ' + n2 + ' de ' + it2.length : it2.length;
    d.querySelector('.ye-todo').textContent = n2 === it2.length ? 'Quitar todas las marcas' : 'Ya lo estudié todo';
  });
  caja.addEventListener('toggle', function (ev) { var d = ev.target.dataset && ev.target.dataset.d; if (!d) return; abierto[d] = ev.target.open; if (d === 'rec' && ev.target.open && !document.getElementById('ye-rec').innerHTML) pintarRecursos(); }, true);

  window.addEventListener('pageshow', function (e) { if (e.persisted && LEC.length) { deshacer = null; pintar(); avisar(); } });   // pantalla guardada: al día otra vez
  window.YaEstudie = { montar: function (lecciones, alCambiar) { LEC = lecciones; avisar = alCambiar || avisar; pintar(); if (location.hash === '#ya-estudie') caja.scrollIntoView(); } };
})();
