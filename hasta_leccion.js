/* hasta_leccion.js (Claude, 7-dic-2026): «Llegué hasta la lección…», un solo dato para todos los recursos.
   Diseño: _claude/recursos_progresivos/DISENO.md § 2. Etiquetas y orden: data/lectura/etapas.json (la misma fuente
   que usa el verificador recursos/verif_lectura.py).
   · localStorage 'hasta_leccion' = '0' (todavía no empiezo) | '1.1.1' … '1.4.3'. Sin clave = sin elegir.
   · Valor inicial: lo guardado → la lección completada más alta → 'tip_nivel' (botones viejos del tip) →
     'test_nivel' de menos de 60 días → sin elegir.
   · Sube solo cuando el alumno completa una lección más alta; si lo baja a mano, se respeta hasta que complete
     otra ('hasta_leccion_auto' = la última lección completada que ya se tomó en cuenta).
   · Nunca esconde nada: cada recurso atenúa lo que pasa de la lección elegida y dice desde cuál se lee.
   API (window.HastaLeccion): cargar() → Promise · valor() · fijar(cod) · puede(lee) · etiqueta(cod) · marca(lee)
   · barra(contenedor) · alCambiar(fn) · orden() · indice(cod)
   21-dic-2026 (entrega 1 de los dos filtros; diseño _claude/recursos_progresivos/conceptos/DISENO_CONCEPTOS.md, partes 4.1 y 4.2):
   · El orden completo sale de data/conceptos.json (recursos/conceptos/construir_conceptos.py): los repasos (1.2.R…) y, en grupos
     por etapa, las lecciones de las etapas 2 a 5 («· pronto» si no están publicadas; se pueden elegir si ya se sabe eso).
     Las letras siguen saliendo de data/lectura/etapas.json. Al completar un repaso, el selector sube al repaso.
   · API nueva: conceptos() · publicada(cod) · nivelLetras(cod) (la lección de letras equivalente) · cartel(tipo, id, uso)
     (la etiqueta 🎓 de un tema, bloque o clase, con el enlace a su lección) · cabecera(tipo, id, lee, uso) (📖 y 🎓 juntas).
   21-dic-2026 (entrega 2; DISENO_CONCEPTOS.md 4.2 a 4.4): en las listas, estado(tipo, id, lee, desde) da la etiqueta (⭐ de tus
   lecciones · 🎓 se explica en… · 🎓 viene en… · ➕ mejor después de… · 💬 ya lo dijiste en…), si se atenúa (solo por letras),
   si queda con «Solo lo de mis lecciones» y su lugar en el orden; ordenar(lista, fnEstado) · solo(recurso) · cuenta(recurso, n, total,
   ocultos) (la línea «⭐ N de tus lecciones · M en total» con el botón) · alFiltrar(recurso, fn) (qué repintar al tocarlo).
   21-dic-2026 (entrega 3): enlacesCualva(tipo, id) da los enlaces «⚖️ ¿Cuál va?» de un tema (mismo concepto) o de un bloque.
   28-dic-2026 («Mi guía»; MOTORES_ETAPAS 7.4): la LECTURA puede ir aparte de lo que el alumno sabe decir. localStorage 'lee_hasta' = '0' o una
   lección de letras; solo existe si no coincide con su nivel (el que lee todo y va por la 1.1.3; el que habla y no lee). Sin esa clave, todo es como antes.
   La pone «Mi guía»; sube sola al terminar una lección con más letras. API: lectura() · fijarLectura(cod | null) · refrescar(). */
(function () {
  'use strict';
  var CLAVE = 'hasta_leccion', AUTO = 'hasta_leccion_auto', LEE = 'lee_hasta';
  // Orden de respaldo (la etapa 1 con sus repasos); el orden completo llega con data/conceptos.json y las letras con etapas.json.
  var orden = ['1.1.1', '1.1.2', '1.1.3', '1.2.1', '1.2.2', '1.2.3', '1.2.R', '1.3.1', '1.3.2', '1.3.3', '1.3.R', '1.4.1', '1.4.2', '1.4.3', '1.4.R'];
  var letras = {}, ordenLetras = [], oyentes = [], barras = [], cargando = null, memoria = {};
  var CON = null, textos = {}, pub = {}, etapaDe = {}, etapas = [], completo = false;   // completo: ya se conoce el orden de todas las lecciones
  var PATRON = /^[1-9]\.\d+\.(\d+|R)$/;

  // Si el navegador no deja guardar (modo privado, almacenamiento bloqueado), el valor vive en memoria mientras dure la página.
  function leer(k) { try { var v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {} return k in memoria ? memoria[k] : null; }
  function poner(k, v) {
    if (v === null) delete memoria[k]; else memoria[k] = v;
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {}
  }
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function indice(cod) { return (cod === '0' || !cod) ? -1 : orden.indexOf(cod); }
  // Antes de cargar conceptos.json, un código con forma de lección (p. ej. 2.1.3) se guarda tal cual: se decide al cargar.
  function valido(cod) { return cod === '0' || orden.indexOf(cod) >= 0 || (!completo && PATRON.test(cod || '')); }
  function mayor(a, b) { return indice(a) > indice(b); }

  /* La lección completada más alta (leccion_1_2_3 = 'completada'; desde el 21-dic el repaso X.X.R cuenta como X.X.R). */
  function maxCompletada() {
    var max = null;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), m = /^leccion_(\d+)_(\d+)_([0-9R])$/.exec(k || '');
        if (!m || localStorage.getItem(k) !== 'completada') continue;
        var cod = m[1] + '.' + m[2] + '.' + m[3];
        if (orden.indexOf(cod) >= 0 && (!max || mayor(cod, max))) max = cod;
      }
    } catch (e) {}
    return max;
  }
  function desdeTip() {   // los botones viejos del tip guardaban la posición: 2 = 1.1.3 … 5 = 1.2.3
    var n = parseInt(leer('tip_nivel'), 10);
    if (isNaN(n) || n < 0) return null;
    return orden[Math.min(n, 5)];
  }
  function desdeTest() {
    try {
      var t = JSON.parse(leer('test_nivel') || 'null');
      if (!t || !t.leccion || Date.now() - (t.t || 0) > 60 * 86400000) return null;
      if (t.leccion === 'todas') return '1.2.3';
      var i = orden.indexOf(t.leccion);
      return i < 0 ? null : (i === 0 ? '0' : orden[i - 1]);
    } catch (e) { return null; }
  }
  function iniciar() {
    var v = leer(CLAVE), mc = maxCompletada(), auto = leer(AUTO);
    if (v !== null && !valido(v)) v = null;
    if (v !== null && indice(v) < 0 && v !== '0') return;   // una lección de las etapas 2 a 5: se decide al cargar conceptos.json
    var viejo = mc && /R$/.test(mc) ? mc.slice(0, -1) + '3' : null;   // antes del 21-dic el repaso se contaba como X.X.3
    if (viejo && auto === viejo) {
      if (v === viejo) { v = mc; poner(CLAVE, v); }
      poner(AUTO, mc); auto = mc;
    }
    if (v === null) {
      v = mc || desdeTip() || desdeTest();
      if (v) poner(CLAVE, v);
    } else if (mc && (!auto || mayor(mc, auto)) && mayor(mc, v)) {
      v = mc; poner(CLAVE, v);
    }
    if (mc && (!auto || mayor(mc, auto))) poner(AUTO, mc);
    if (leer(CLAVE) !== null && leer('tip_nivel') !== null) poner('tip_nivel', null);   // ya convertido: se deja de usar
  }

  function valor() { var v = leer(CLAVE); return (v !== null && valido(v)) ? v : null; }
  /* Hasta dónde lee las letras: lo que diga «Mi guía» o, si no hay nada aparte, su nivel */
  function lectura() { var v = leer(LEE); return v !== null && (v === '0' || indice(v) >= 0) ? v : valor(); }
  function fijarLectura(cod) {
    if (cod === '0' || (cod && indice(cod) >= 0)) poner(LEE, cod); else if (!cod) poner(LEE, null); else return;
    avisar();
  }
  function subirLectura() {   // terminó una lección con más letras de las que decía leer
    var v = leer(LEE), mc = maxCompletada(), n = mc && ordenLetras.length ? nivelLetras(mc) : null;
    if (v !== null && n && mayor(n, v)) poner(LEE, n);
  }
  function puede(lee) {
    var v = lectura();
    if (!lee || v === null) return true;
    if (v !== '0' && indice(v) < 0) return true;           // todavía no se sabe dónde va lo elegido: no se atenúa nada
    var i = indice(lee);
    return (i >= 0 || lee === '0') && i <= indice(v);   // una lección desconocida no se da por leída
  }
  function etiqueta(cod) {
    if (cod === '0') return 'Todavía no empiezo';
    if (letras[cod]) return cod + ' · ' + letras[cod];
    return cod + (textos[cod] ? ' · ' + textos[cod] : '') + (pub[cod] === 0 ? ' · pronto' : '');
  }
  function publicada(cod) { return !CON || pub[cod] !== 0; }
  /* La lección de letras equivalente: el repaso X.X.R lee lo de la X.X.3; desde la última de letras, ya se lee todo. */
  function nivelLetras(cod) {
    if (!cod || cod === '0' || !ordenLetras.length || ordenLetras.indexOf(cod) >= 0) return cod;
    var i = indice(cod), u = ordenLetras[ordenLetras.length - 1];
    if (i < 0) return null;
    if (i > indice(u)) return u;
    for (var k = ordenLetras.length - 1; k >= 0; k--) if (indice(ordenLetras[k]) <= i) return ordenLetras[k];
    return null;
  }
  function marca(lee, desde) {   // desde: otro texto para «se lee desde» (en «Para estudiar en serio»: «mejor desde»)
    if (!lee) return '';
    var v = lectura();
    if (v !== null && indice(lee) <= indice(v)) return '<span class="hl-desde hl-ya">📖 ya lo puedes leer</span>';
    return '<span class="hl-desde">📖 ' + (desde || 'se lee desde') + ' la ' + E(etiqueta(lee)) + '</span>';
  }

  /* ── La etiqueta 🎓 (DISENO_CONCEPTOS.md 4.2, «dentro»): de qué lección es lo que se está viendo, con el regreso a ella ── */
  function fichaDe(tipo, id, uso) {
    var r = CON && CON.recursos && CON.recursos[tipo], f = r && r[String(id)];
    if (!f) return null;
    if (f.usos) return uso ? (f.usos[uso] || null) : null;
    return (f.c || f.pide) ? f : null;
  }
  function aLeccion(cod, txt) {
    return publicada(cod) ? '<a href="leccion_notas.html?leccion=' + encodeURIComponent(cod) + '">' + txt + ' →</a>' : txt;
  }
  function cartel(tipo, id, uso) {
    var f = fichaDe(tipo, id, uso);
    if (!f) return '';
    var v = valor(), con = f.c ? CON.conceptos[f.c] : null, nv = f.nv, sin = v === null || (v !== '0' && indice(v) < 0);
    if (!con || con.tipo === 'X') {   // «un paso más»: ninguna lección lo enseña
      if (sin || indice(nv) <= indice(v)) return '<span class="hl-con hl-paso">➕ Un paso más: no tiene lección, se aprende aquí</span>';
      return '<span class="hl-con hl-luego">➕ ' + aLeccion(nv, 'Mejor después de la lección ' + E(nv)) + '</span>';
    }
    var L = con.l;
    if (sin) return '<span class="hl-con">🎓 ' + aLeccion(L, 'Lección ' + E(L)) + '</span>';
    if (indice(L) <= indice(v)) return '<span class="hl-con hl-ya">🎓 ' + (publicada(L) ? aLeccion(L, 'Lo viste en la lección ' + E(L)) : 'Es de la lección ' + E(L)) + '</span>';
    if (publicada(L)) return '<span class="hl-con hl-luego">🎓 ' + aLeccion(L, 'Se explica en la lección ' + E(L)) + '</span>';
    return '<span class="hl-con hl-pronto">🎓 Viene en la lección ' + E(L) + '</span>';
  }
  /* ── En las listas (DISENO_CONCEPTOS.md 4.2): solo lo que falta; si no falta nada, ⭐ ── */
  function fichaLista(tipo, id) {   // un bloque con usos de lecciones distintas cuenta por su primer uso
    var r = CON && CON.recursos && CON.recursos[tipo], f = r && r[String(id)], m = null;
    if (!f) return null;
    if (f.usos) { for (var u in f.usos) if (!m || indice(f.usos[u].nv) < indice(m.nv)) m = f.usos[u]; return m; }
    return (f.c || f.pide) ? f : null;
  }
  function estado(tipo, id, lee, desde) {
    var v = valor(), leo = puede(lee), f = fichaLista(tipo, id);
    if (v === null || (v !== '0' && indice(v) < 0) || !CON)   // sin elegir lección: como antes, solo las letras
      return { html: '<div class="hl-et">' + marca(lee, desde) + '</div>', lejos: !leo, star: false, g: 1, k: 0 };
    var con = f && f.c ? CON.conceptos[f.c] : null, paso = f && (!con || con.tipo === 'X');
    var nv = f ? (paso ? f.nv : con.l) : null, listo = !f || indice(nv) <= indice(v), c = '';
    if (!listo) {
      c = paso ? '<span class="hl-con hl-pronto">➕ mejor después de la ' + E(nv) + '</span>'
        : publicada(nv) ? '<span class="hl-con hl-luego">🎓 se explica en la ' + E(nv) + '</span>'
        : '<span class="hl-con hl-pronto">🎓 viene en la ' + E(nv) + '</span>';
      var d = tipo === 'bloques' && CON.dicho && CON.dicho[id];
      if (d && indice(d) <= indice(v)) c = '<span class="hl-con hl-dicho">💬 ya lo dijiste en la ' + E(d) + '</span>' + c;
    }
    if (leo && listo) return { html: '<div class="hl-et">' + (f ? '<span class="hl-con hl-ya">⭐ de tus lecciones</span>' : marca(lee, desde)) + '</div>', lejos: false, star: true, g: 1, k: 0 };
    if (leo) return { html: '<div class="hl-et">' + c + '</div>', lejos: false, star: false, g: 2, k: indice(nv) };
    return { html: '<div class="hl-et">' + marca(lee, desde) + c + '</div>', lejos: true, star: false, g: 3, k: indice(lee) };
  }
  // Orden en las listas: 1.º lo ⭐ (y lo que no tiene concepto y ya se lee) · 2.º lo que ya se lee y se explica después, por lección ·
  // 3.º lo atenuado, por la lección desde la que se lee. Dentro de cada grupo, el orden de siempre.
  function ordenar(lista, fn) {
    return lista.map(function (x, i) { return { x: x, i: i, e: fn(x) }; })
      .sort(function (a, b) { return a.e.g - b.e.g || a.e.k - b.e.k || a.i - b.i; }).map(function (o) { return o.x; });
  }
  var filtros = {};
  function solo(rec) { return valor() !== null && leer('hl_solo_' + rec) === '1'; }
  function alFiltrar(rec, fn) { filtros[rec] = fn; }
  function cuenta(rec, n, total, ocultos) {
    if (valor() === null || !CON) return '';
    var on = solo(rec);
    return '<div class="hl-cuenta"><span>⭐ ' + n + ' de tus lecciones · ' + total + ' en total</span>' +
      '<button type="button" class="hl-solo' + (on ? ' on' : '') + '" data-r="' + E(rec) + '" aria-pressed="' + on + '">⭐ Solo lo de mis lecciones</button>' +
      (on && ocultos ? '<span class="hl-ocultos">Ocultos: ' + ocultos + ' · <button type="button" class="hl-vertodo" data-r="' + E(rec) + '">Ver todo</button></span>' : '') + '</div>';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('.hl-solo, .hl-vertodo');
    if (!b) return;
    var r = b.getAttribute('data-r');
    poner('hl_solo_' + r, b.classList.contains('hl-solo') && !solo(r) ? '1' : null);
    if (filtros[r]) filtros[r]();
  });

  function enlacesCualva(tipo, id) {
    var cv = CON && CON.recursos && CON.recursos.cualva, f = CON && CON.recursos && CON.recursos[tipo] && CON.recursos[tipo][String(id)], h = '';
    if (!cv) return '';
    for (var k in cv) {
      if ((tipo === 'bloques' && (cv[k].bl || []).indexOf(String(id)) >= 0) || (tipo === 'estudio' && f && f.c && cv[k].c === f.c))
        h += '<a class="hl-cv" href="cualva.html#' + encodeURIComponent(k) + '">⚖️ ¿Cuál va? <span class="gu">' + E(cv[k].tit) + '</span> · practica la diferencia →</a>';
    }
    return h;
  }
  function cabecera(tipo, id, lee, uso) {   // sin lee: el de conceptos.json (temas: 9 de cada 10 palabras; clases: su «desde»)
    if (lee === undefined) { var r = CON && CON.recursos && CON.recursos[tipo] && CON.recursos[tipo][String(id)]; lee = r && r.lee; }
    var c = cartel(tipo, id, uso), m = marca(lee, tipo === 'estudio' ? 'mejor desde' : null);
    return (c || m) ? '<div class="hl-cab">' + m + c + '</div>' : '';
  }

  function estilos() {
    if (document.getElementById('hl-estilos')) return;
    var s = document.createElement('style'); s.id = 'hl-estilos';
    s.textContent =
      '.hl-barra{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;background:rgba(184,134,61,.10);border:1px solid rgba(184,134,61,.35);' +
      'border-radius:14px;padding:10px 14px;margin:0 0 16px;line-height:1.35}' +
      '.hl-lbl{font-weight:600;font-size:.95rem}' +
      '.hl-sel{font:inherit;font-size:1rem;background:#241D1A;color:#E8D9C0;border:1px solid #B8863D;border-radius:10px;padding:7px 10px;max-width:100%;min-height:40px}' +
      '.hl-pista{flex-basis:100%;font-size:.85rem;color:#C8B99A}' +
      '.hl-lejos{opacity:.5}' +
      '.hl-desde{display:inline-block;font-size:.8rem;color:#C8B99A;margin-top:4px}' +
      '.hl-desde.hl-ya{color:#A3C945}' +
      '.hl-cab{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;margin:2px 0 12px}' +
      '.hl-cab .hl-desde{margin-top:0}' +
      '.hl-con{display:inline-block;font-size:.85rem;color:#C8B99A;line-height:1.4}' +
      '.hl-con a{color:inherit;text-decoration:none;border-bottom:1px dotted currentColor}' +
      '.hl-con.hl-ya{color:#A3C945}.hl-con.hl-luego{color:#E0A84A}.hl-con.hl-pronto,.hl-con.hl-paso{color:#A99B82}' +
      '.hl-aviso{flex-basis:100%;font-size:.85rem;color:#E0A84A}' +
      '.hl-et{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline;margin-top:4px}.hl-et .hl-desde{margin-top:0}' +
      '.hl-con.hl-dicho{color:#C8B99A}' +
      '.hl-cv{display:block;margin:12px 0;padding:12px 14px;border-radius:12px;background:rgba(184,134,61,0.1);color:#E8D9C0;text-decoration:none;font-weight:600;line-height:1.4}' +
      '.hl-cv .gu{font-family:"Noto Serif Gujarati",serif;color:#B8863D}' +
      '.hl-cuenta{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 14px;font-size:.95rem;color:#C8B99A}' +
      '.hl-solo{font:inherit;font-size:.9rem;font-weight:600;background:transparent;color:#E8D9C0;border:1px solid #B8863D;border-radius:50px;padding:8px 14px;min-height:40px;cursor:pointer}' +
      '.hl-solo.on{background:#B8863D;color:#2C2420}' +
      '.hl-ocultos{flex-basis:100%;font-size:.85rem}' +
      '.hl-vertodo{font:inherit;background:none;border:0;color:#E0A84A;text-decoration:underline;cursor:pointer;padding:4px 2px}';
    document.head.appendChild(s);
  }
  function pintarBarra(el) {
    var v = valor(), n = barras.indexOf(el), id = 'hl-sel-' + n;
    function op(c) { return '<option value="' + c + '"' + (c === v ? ' selected' : '') + '>' + E(etiqueta(c)) + '</option>'; }
    var e1 = orden.filter(function (c) { return !etapaDe[c] || etapaDe[c] === 'e1'; });
    var ops = (v === null ? '<option value="" selected>— elige —</option>' : '') + ['0'].concat(e1).map(op).join('');
    etapas.forEach(function (e) {   // las etapas 2 a 5, en grupos: «si ya lo sabes»
      var ls = orden.filter(function (c) { return etapaDe[c] === e.id; });
      if (e.id !== 'e1' && ls.length) ops += '<optgroup label="' + E(e.t) + ' (si ya lo sabes)">' + ls.map(op).join('') + '</optgroup>';
    });
    if (v !== null && v !== '0' && orden.indexOf(v) < 0) ops += op(v);   // todavía sin cargar: que se vea lo elegido
    el.innerHTML = '<div class="hl-barra"><label class="hl-lbl" for="' + id + '">Llegué hasta la lección</label>' +
      '<select class="hl-sel" id="' + id + '">' + ops + '</select>' +
      (v === null ? '<div class="hl-pista">Elige hasta qué lección llegaste para ver qué ya puedes leer y qué ya viste.</div>' : '') +
      (v !== null && CON && pub[v] === 0 ? '<div class="hl-aviso">Todavía no está publicada. Elígela solo si ya sabes esto.</div>' : '') +
      (v !== null && leer(LEE) !== null ? '<div class="hl-pista">📖 Las letras van aparte: ' + (lectura() === '0' ? 'todavía no las lees' : 'lees hasta las de la ' + E(lectura())) + '. <a href="guia.html#plan" style="color:inherit">Cambiar</a></div>' : '') + '</div>';
    el.querySelector('select').onchange = function () { if (this.value) fijar(this.value); };
  }
  function barra(cont) {
    var el = typeof cont === 'string' ? document.getElementById(cont) : cont;
    if (!el) return;
    estilos();
    if (barras.indexOf(el) < 0) barras.push(el);
    pintarBarra(el);
  }
  function avisar() {
    barras = barras.filter(function (el) { return document.body.contains(el); });
    barras.forEach(pintarBarra);
    oyentes.forEach(function (fn) { try { fn(valor()); } catch (e) {} });
  }
  function fijar(cod) {
    if (!valido(cod) || cod === valor()) return;
    poner(CLAVE, cod);
    avisar();
  }
  function alCambiar(fn) { oyentes.push(fn); }

  function json(u) {
    return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { return null; });
  }
  function cargar() {
    if (cargando) return cargando;
    cargando = Promise.all([json('data/lectura/etapas.json'), json('data/conceptos.json')]).then(function (x) {
      var d = x[0], c = x[1], antes = valor();
      if (d) {   // sin etapas.json: sin letras en el selector
        (d.lecciones || []).forEach(function (l) { letras[l.codigo] = l.letras || ''; });
        ordenLetras = (d.lecciones || []).map(function (l) { return l.codigo; });
      }
      if (c && c.lecciones && c.lecciones.length) {   // sin conceptos.json: el orden de respaldo (etapa 1 con sus repasos)
        CON = c; completo = true; etapas = c.etapas || [];
        orden = c.lecciones.map(function (l) { return l.cod; });
        c.lecciones.forEach(function (l) { pub[l.cod] = l.pub; etapaDe[l.cod] = l.e; if (l.t) textos[l.cod] = l.t; });
        iniciar(); subirLectura();
      }
      barras.forEach(pintarBarra);
      if (valor() !== antes) oyentes.forEach(function (fn) { try { fn(valor()); } catch (e) {} });
    });
    return cargando;
  }

  iniciar();
  estilos();
  // Al volver con «← Atrás» el teléfono muestra la pantalla guardada: si mientras tanto cambió la lección, se vuelve a pintar (27-dic-2026)
  var visto = null; window.addEventListener('pagehide', function () { visto = valor(); });
  window.addEventListener('pageshow', function (e) { if (!e.persisted) return; iniciar(); subirLectura(); if (valor() !== visto) avisar(); });
  window.addEventListener('storage', function (e) { if (e.key === CLAVE || e.key === LEE) avisar(); });   // otra pestaña lo cambió
  window.HastaLeccion = { cargar: cargar, valor: valor, fijar: fijar, lectura: lectura, fijarLectura: fijarLectura, refrescar: function () { iniciar(); subirLectura(); }, puede: puede, etiqueta: etiqueta, marca: marca,
    barra: barra, alCambiar: alCambiar, orden: function () { return orden.slice(); }, indice: indice,
    conceptos: function () { return CON; }, publicada: publicada, nivelLetras: nivelLetras, cartel: cartel, cabecera: cabecera,
    estado: estado, ordenar: ordenar, solo: solo, cuenta: cuenta, alFiltrar: alFiltrar, enlacesCualva: enlacesCualva };
  cargar();
})();
