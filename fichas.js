/* fichas.js (Claude, 27-dic-2026) — armar una oración con fichas: un solo motor para Compón, Piensa, Dictado y Reto (nivel 4).
   Rubén, 12:48: «las palabras para escoger están muy distantes unas de otras… podemos achicar la letra y hacer hasta 2 líneas».
   Y del recorrido de estudiante que pidió ese día (recursos/comodidad/HALLAZGOS.md), con su ✓:
     · un error no borra nada: lo que no va se pinta de rojo; si solo falta una palabra, se abre el hueco donde falta;
     · «Ver la respuesta» y «Saltar», para no quedarse trabado;
     · el aviso sale junto a la oración, y los botones quedan pegados abajo, siempre a la vista;
     · al acertar no cambia sola: se queda la oración con su traducción y sigue cuando él toque «Siguiente».
   Fichas.armar({ zona, banco, aviso, acciones, correctas, fichas, ficha, puesta, usada, vacia, tocar, traduccion, oir, bien, mal, resuelta, seguir, saltar, luego })
     bien(primera) · mal() suenan; resuelta(primera, vista, intento) al resolver; seguir() y saltar() pasan a la que sigue; luego: [texto, función], un botón más al resolver. */
(function () {
  'use strict';
  var BANCOS = '#word-bank, .bank-dictado, #bank', MINIMO = 19, D = document, raiz = D.documentElement, base = 0, pendiente = 0;
  var css = D.createElement('style');
  css.textContent = '#word-bank,.bank-dictado,#bank{display:flex;flex-wrap:wrap;overflow:visible;justify-content:center;gap:8px;padding:2px 0;background:none}' +
    '#word-bank[hidden],.bank-dictado[hidden],#bank[hidden]{display:none}' +
    '#word-bank>button,.bank-dictado>button,#bank>button,.chip-built,.ficha-puesta{white-space:nowrap}' +
    '.con-fichas #word-bank>button,.con-fichas .bank-dictado>button,.con-fichas #bank>button,.con-fichas .chip-built,.con-fichas .ficha-puesta,.ficha-hueco{font-size:var(--ficha);transition-property:transform,background,border-color,opacity;line-height:1.3;min-height:46px;min-width:46px;padding:calc(var(--ficha)*.3) calc(var(--ficha)*.55)}' +
    '.con-fichas .build-zone,.con-fichas .build-dictado{gap:8px;padding:12px;min-height:72px}' +
    '.ficha-hueco{width:62px;border:2px dashed #E9B45C;border-radius:16px;background:rgba(233,180,92,.14);cursor:pointer}' +
    '.chip-built.ficha-mal,.ficha-puesta.ficha-mal{background:#7A2A22;border-color:#FF9999;color:#FFE3DC;box-shadow:none;text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:rgba(255,227,220,.55)}' +
    '.fi-aviso{width:100%;min-height:28px;text-align:center;font-weight:700;font-size:1.08rem;line-height:1.35}.fi-aviso.ok{color:#8FCB9B}.fi-aviso.err{color:#FFB0A6}.fi-aviso .fi-es{display:block;margin-top:4px;color:#E9B45C;font-weight:600;font-size:1.12rem}' +
    '.fi-lista{display:block;width:100%;text-align:center;font-family:"Noto Serif Gujarati",serif;font-size:1.55rem;line-height:1.5;color:#CFE8C9}' +
    '.fi-barra{position:sticky;bottom:0;z-index:20;width:100%;display:flex;flex-wrap:wrap;gap:8px;padding:12px 0 calc(10px + env(safe-area-inset-bottom,0px));background:linear-gradient(to top,var(--bg,#2C2420) 80%,transparent)}' +
    '.fi-barra button{flex:1 1 42%;min-height:52px;border-radius:50px;padding:10px 14px;font:600 1rem/1.2 "Source Sans 3",sans-serif;cursor:pointer;border:1px solid rgba(184,134,61,.35);background:var(--surface,#362C28);color:var(--ink-soft,#C8B99A)}' +
    '.fi-barra button.fi-main{flex:2 1 52%;font-weight:700;font-size:1.05rem;border-color:transparent;background:var(--verde,#4A6B53);color:#fff;box-shadow:0 4px 14px rgba(74,107,83,.3)}.fi-barra button:active{transform:scale(.98)}' +
    '.fi-aviso:empty{display:none}.fi-aviso{scroll-margin:80px 0 150px}' +
    /* en el teléfono, todo el ejercicio en una pantalla: lo que solo decora se encoge o se quita */
    '@media (max-width:700px){.con-fichas .wrap,.con-fichas .screen,.con-fichas .zona,.con-fichas .pregunta-widget{gap:14px !important}.con-fichas .wrap{padding-top:14px}.con-fichas .chip-built,.con-fichas .ficha-puesta,.ficha-hueco{font-size:calc(var(--ficha)*.88);min-height:42px;padding:calc(var(--ficha)*.22) calc(var(--ficha)*.42)}' +
      '.con-fichas .target-card{padding:14px 16px}.con-fichas .target-es{font-size:1.4rem;line-height:1.3}.con-fichas .subtitle,.con-fichas #s-n4 h2{display:none}' +
      '.con-fichas .dictado-card{padding:12px 16px;gap:8px}.con-fichas .dictado-card .btn-escuchar-reto{margin-top:0;padding:12px 28px}.con-fichas .estimulo-audio{padding:12px}.con-fichas .btn-escuchar{width:64px;height:64px}}' +
    '@media (max-width:700px) and (max-height:720px){.con-fichas .wrap,.con-fichas .screen,.con-fichas .zona,.con-fichas .pregunta-widget{gap:10px !important}.con-fichas .wrap{padding-top:10px}.con-fichas .wrap>.badge:not(#badge),.con-fichas .screen>.badge,.con-fichas .estimulo-label{display:none}.con-fichas .fi-barra{padding-top:8px}.con-fichas .fi-barra button{min-height:46px}}';
  D.head.appendChild(css);

  /* ── el tamaño: 2 líneas si caben ── */
  function lineas(b) { var y = [], i, t; for (i = 0; i < b.children.length; i++) { t = b.children[i].offsetTop; if (y.indexOf(t) < 0) y.push(t); } return y.length; }
  function acomodar() {
    pendiente = 0; var b = [].slice.call(D.querySelectorAll(BANCOS)).filter(function (x) { return x.children.length && x.offsetWidth; })[0]; if (!b) return;
    if (!base) base = Math.min(29, parseFloat(getComputedStyle(b.children[0]).fontSize) || 26);
    if (!raiz.classList.contains('con-fichas')) raiz.classList.add('con-fichas'); var t, de3 = 0, n;
    for (t = base; t >= MINIMO; t -= 1) { raiz.style.setProperty('--ficha', t + 'px'); n = lineas(b); if (n <= 2) return; if (n === 3 && !de3) de3 = t; }
    if (de3) raiz.style.setProperty('--ficha', de3 + 'px');
  }
  function luego() { if (!pendiente) pendiente = requestAnimationFrame(acomodar); }
  /* se acomoda cuando entran fichas nuevas o cuando se abre la pantalla que las tiene (no al tocarlas: no deben moverse bajo el dedo) */
  new MutationObserver(function (L) { for (var i = 0; i < L.length; i++) { var x = L[i].target; if (x !== raiz && x.matches && (L[i].type === 'childList' ? x.matches(BANCOS) || x.querySelector(BANCOS) && !x.closest('.build-zone,.build-dictado') : x.matches('.screen') && x.querySelector(BANCOS))) return acomodar(); } })
    .observe(D.body || raiz, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', luego); if (D.fonts && D.fonts.ready) D.fonts.ready.then(luego);

  /* ── qué palabras están bien puestas: la serie más larga que ya va en orden (así una sola cambiada no pinta de rojo a las demás) ── */
  function enOrden(a, k) {
    var n = a.length, m = k.length, T = [], i, j; for (i = n; i >= 0; i--) { T[i] = []; for (j = m; j >= 0; j--) T[i][j] = i === n || j === m ? 0 : a[i] === k[j] ? 1 + T[i + 1][j + 1] : Math.max(T[i + 1][j], T[i][j + 1]); }
    var P = []; i = j = 0; while (i < n && j < m) { if (a[i] === k[j]) { P.push([i, j]); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; } return P;
  }

  function armar(o) {
    var puestas = [], fallos = 0, cerrada = false, K = o.correctas, usada = o.usada || 'used', vacia = o.vacia || 'empty';
    function fichaDe(k) { return o.banco.querySelector('[data-idx="' + k + '"]'); }
    function recorta() { while (puestas.length && !puestas[puestas.length - 1]) puestas.pop(); }
    function decir(t, c) { o.aviso.className = 'fi-aviso' + (c ? ' ' + c : ''); o.aviso.textContent = t || ''; }
    function pintar() {
      if (cerrada) return; o.zona.innerHTML = ''; o.zona.classList.toggle(vacia, !puestas.length);
      puestas.forEach(function (x, i) {
        var c = D.createElement('button'); c.type = 'button';
        if (x) { c.className = o.puesta + (x.mal ? ' ficha-mal' : ''); c.textContent = x.g; c.setAttribute('aria-label', x.g + (x.mal ? ', no va ahí. Toca para quitarla' : ', toca para quitarla')); c.onclick = function () { quitar(i); }; }
        else { c.className = 'ficha-hueco'; c.setAttribute('aria-label', 'Hueco: aquí falta una palabra'); c.onclick = function () { puestas.splice(i, 1); recorta(); pintar(); }; }
        o.zona.appendChild(c);
      });
      botones();
    }
    function poner(chip, g) {
      if (cerrada || chip.classList.contains(usada)) return; chip.classList.add(usada); var x = { g: g, k: chip.dataset.idx }, h = puestas.indexOf(null);
      if (h >= 0) puestas[h] = x; else puestas.push(x); if (o.tocar) o.tocar(g);
      if (!puestas.some(function (y) { return !y || y.mal; })) decir(''); pintar();
    }
    function quitar(i) {
      if (cerrada) return; var x = puestas[i], c = fichaDe(x.k); if (c) c.classList.remove(usada);
      if (fallos) { puestas[i] = null; recorta(); } else puestas.splice(i, 1);   // después de un error queda el hueco: la palabra que ponga cae ahí mismo
      pintar();
    }
    function limpiar() { if (cerrada) return; puestas = []; [].forEach.call(o.banco.children, function (c) { c.classList.remove(usada); }); decir(''); pintar(); }
    function comprobar() {
      var a = puestas.filter(Boolean); if (cerrada || !a.length) return; var P = enOrden(a.map(function (x) { return x.g; }), K);
      if (P.length === K.length && a.length === K.length) return resolver(false);
      fallos++; if (o.mal) o.mal(); a.forEach(function (x) { x.mal = true; }); P.forEach(function (p) { a[p[0]].mal = false; }); puestas = a;
      var malas = a.length - P.length, faltan = K.length - P.length;
      if (malas) decir(malas === 1 ? 'Casi. La roja no va ahí: tócala para cambiarla.' : 'Casi. Las rojas no van ahí: tócalas para cambiarlas.', 'err');
      else { var r = [], j = 0; P.forEach(function (p) { while (j < p[1]) { r.push(null); j++; } r.push(a[p[0]]); j++; }); while (j < K.length) { r.push(null); j++; } puestas = r; decir(faltan === 1 ? 'Vas bien: falta una palabra.' : 'Vas bien: faltan ' + faltan + ' palabras.', 'err'); }
      pintar(); setTimeout(function () { o.aviso.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30);
    }
    function resolver(vista) {
      cerrada = true; var primera = !fallos && !vista, intento = puestas.filter(Boolean).map(function (x) { return x.g; }).join(' ');
      o.zona.classList.remove(vacia); o.zona.innerHTML = '<span class="traduccion gu fi-lista"></span>'; o.zona.firstChild.textContent = K.join(' '); o.banco.hidden = true;
      decir(vista ? 'Así se dice. Repítela en voz alta.' : '✓ ¡Correcto!', 'ok');
      if (o.traduccion) { var e = D.createElement('span'); e.className = 'fi-es'; e.textContent = o.traduccion; o.aviso.appendChild(e); }
      if (!vista && o.bien) o.bien(primera); if (o.resuelta) o.resuelta(primera, vista, intento);
      if (o.oir) setTimeout(function () { if (vivo() && !o.zona.__sigue) o.oir(); }, vista ? 150 : 650);
      botones();
    }
    function vivo() { return cerrada && o.acciones.__de === yo; }
    function b(t, f, c) { var x = D.createElement('button'); x.type = 'button'; x.textContent = t; if (c) x.className = c; x.onclick = f; o.acciones.appendChild(x); return x; }
    function botones() {
      o.acciones.innerHTML = ''; o.acciones.className = 'fi-barra';
      if (cerrada) { if (o.oir) b('🔊 Oír otra vez', o.oir); if (o.luego) b(o.luego[0], o.luego[1], 'fi-luego'); b('Siguiente →', function () { yo.fin = true; o.acciones.__de = null; o.seguir(); }, 'fi-main fi-siguiente'); return; }
      if (fallos) { b('💡 Ver la respuesta', function () { resolver(true); }, 'fi-ver'); if (o.saltar) b('Saltar →', saltar, 'fi-saltar'); b('Comprobar', comprobar, 'fi-main fi-comprobar').id = 'btn-comprobar'; return; }
      if (puestas.length) b('🔄 Limpiar', limpiar, 'fi-limpiar'); else if (o.saltar) b('Saltar →', saltar, 'fi-saltar');
      b('Comprobar', comprobar, 'fi-main fi-comprobar').id = 'btn-comprobar';
    }
    function saltar() { if (cerrada) return; cerrada = true; o.acciones.__de = null; o.saltar(); }
    var yo = { comprobar: comprobar, limpiar: limpiar, verRespuesta: function () { if (!cerrada) resolver(true); }, estado: function () { return { fallos: fallos, cerrada: cerrada }; } };
    o.acciones.__de = yo; o.banco.hidden = false; o.banco.innerHTML = ''; decir('');
    o.zona.classList.remove('con-espanol');
    o.fichas.forEach(function (g, i) { var c = D.createElement('button'); c.type = 'button'; c.className = o.ficha; c.textContent = g; c.dataset.idx = i; c.dataset.gu = g; c.onclick = function () { poner(c, g); }; o.banco.appendChild(c); });
    pintar(); return yo;
  }
  /* la misma barra de abajo para otras actividades: Fichas.barra(el, [[texto, función, principal?], …]) */
  function barra(el, L) { el.innerHTML = ''; el.className = 'fi-barra'; L.forEach(function (x) { var b = D.createElement('button'); b.type = 'button'; b.textContent = x[0]; if (x[2]) b.className = 'fi-main fi-siguiente'; b.onclick = x[1]; el.appendChild(b); }); }
  window.Fichas = { acomodar: acomodar, armar: armar, barra: barra, enOrden: enOrden };
})();
