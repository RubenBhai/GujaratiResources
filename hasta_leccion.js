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
   · barra(contenedor) · alCambiar(fn) · orden() · indice(cod) */
(function () {
  'use strict';
  var CLAVE = 'hasta_leccion', AUTO = 'hasta_leccion_auto';
  // Orden de respaldo (los códigos no cambian); las letras de cada lección llegan con etapas.json.
  var orden = ['1.1.1', '1.1.2', '1.1.3', '1.2.1', '1.2.2', '1.2.3', '1.3.1', '1.3.2', '1.3.3', '1.4.1', '1.4.2', '1.4.3'];
  var letras = {}, oyentes = [], barras = [], cargando = null, memoria = {};

  // Si el navegador no deja guardar (modo privado, almacenamiento bloqueado), el valor vive en memoria mientras dure la página.
  function leer(k) { try { var v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {} return k in memoria ? memoria[k] : null; }
  function poner(k, v) {
    if (v === null) delete memoria[k]; else memoria[k] = v;
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {}
  }
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function indice(cod) { return (cod === '0' || !cod) ? -1 : orden.indexOf(cod); }
  function valido(cod) { return cod === '0' || orden.indexOf(cod) >= 0; }
  function mayor(a, b) { return indice(a) > indice(b); }

  /* La lección completada más alta (leccion_1_2_3 = 'completada'; la de repaso X.X.R cuenta como X.X.3). */
  function maxCompletada() {
    var max = null;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), m = /^leccion_(\d+)_(\d+)_([0-9R])$/.exec(k || '');
        if (!m || localStorage.getItem(k) !== 'completada') continue;
        var cod = m[1] + '.' + m[2] + '.' + (m[3] === 'R' ? '3' : m[3]);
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
  function puede(lee) {
    var v = valor();
    if (!lee || v === null) return true;
    var i = indice(lee);
    return (i >= 0 || lee === '0') && i <= indice(v);   // una lección desconocida no se da por leída
  }
  function etiqueta(cod) {
    if (cod === '0') return 'Todavía no empiezo';
    return cod + (letras[cod] ? ' · ' + letras[cod] : '');
  }
  function marca(lee) {
    if (!lee) return '';
    var v = valor();
    if (v !== null && indice(lee) <= indice(v)) return '<span class="hl-desde hl-ya">📖 ya lo puedes leer</span>';
    return '<span class="hl-desde">📖 se lee desde la ' + E(etiqueta(lee)) + '</span>';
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
      '.hl-desde.hl-ya{color:#A3C945}';
    document.head.appendChild(s);
  }
  function pintarBarra(el) {
    var v = valor(), n = barras.indexOf(el), id = 'hl-sel-' + n;
    var ops = (v === null ? '<option value="" selected>— elige —</option>' : '') +
      ['0'].concat(orden).map(function (c) { return '<option value="' + c + '"' + (c === v ? ' selected' : '') + '>' + E(etiqueta(c)) + '</option>'; }).join('');
    el.innerHTML = '<div class="hl-barra"><label class="hl-lbl" for="' + id + '">Llegué hasta la lección</label>' +
      '<select class="hl-sel" id="' + id + '">' + ops + '</select>' +
      (v === null ? '<div class="hl-pista">Elige hasta qué lección llegaste para ver qué ya puedes leer.</div>' : '') + '</div>';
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

  function cargar() {
    if (cargando) return cargando;
    cargando = fetch('data/lectura/etapas.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var o = (d.lecciones || []).map(function (l) { return l.codigo; });
        if (o.length) orden = o;
        (d.lecciones || []).forEach(function (l) { letras[l.codigo] = l.letras || ''; });
        barras.forEach(pintarBarra);
      })
      .catch(function () {});   // sin etapas.json se usa el orden de respaldo, sin letras
    return cargando;
  }

  iniciar();
  estilos();
  window.addEventListener('storage', function (e) { if (e.key === CLAVE) avisar(); });   // otra pestaña lo cambió
  window.HastaLeccion = { cargar: cargar, valor: valor, fijar: fijar, puede: puede, etiqueta: etiqueta, marca: marca,
    barra: barra, alCambiar: alCambiar, orden: function () { return orden.slice(); }, indice: indice };
  cargar();
})();
