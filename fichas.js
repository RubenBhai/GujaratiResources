/* fichas.js (Claude, 27-dic-2026; Rubén, 12:48: «las palabras para escoger están muy distantes unas de otras porque salen en una sola línea… podemos achicar la letra
   y hacer hasta 2 líneas para no tener que desplazar»). Acomoda las fichas de «arma la oración» en Compón, Piensa, Dictado y Reto: nunca de lado, y en 2 líneas si caben.
   Baja la letra poco a poco hasta MINIMO; si ni así caben en 2 líneas, usa la letra más grande que quepa en 3. Las fichas ya puestas llevan el mismo tamaño. */
(function () {
  'use strict';
  var BANCOS = '#word-bank, .bank-dictado, #bank', MINIMO = 19, raiz = document.documentElement, base = 0, pendiente = 0;
  var css = document.createElement('style');
  css.textContent = '#word-bank,.bank-dictado,#bank{display:flex;flex-wrap:wrap;overflow:visible;justify-content:center;gap:8px;padding:2px 0;background:none}' +
    '#word-bank>button,.bank-dictado>button,#bank>button,.chip-built,.ficha-puesta{white-space:nowrap}' +
    '.con-fichas #word-bank>button,.con-fichas .bank-dictado>button,.con-fichas #bank>button,.con-fichas .chip-built,.con-fichas .ficha-puesta{font-size:var(--ficha);transition-property:transform,background,border-color,opacity;line-height:1.3;min-height:46px;min-width:46px;padding:calc(var(--ficha)*.3) calc(var(--ficha)*.55)}' +
    '.con-fichas .build-zone,.con-fichas .build-dictado{gap:8px;padding:12px}';
  document.head.appendChild(css);
  function lineas(b) { var y = [], i, t; for (i = 0; i < b.children.length; i++) { t = b.children[i].offsetTop; if (y.indexOf(t) < 0) y.push(t); } return y.length; }
  function acomodar() {
    pendiente = 0; var b = [].slice.call(document.querySelectorAll(BANCOS)).filter(function (x) { return x.children.length && x.offsetWidth; })[0]; if (!b) return;
    if (!base) base = Math.min(29, parseFloat(getComputedStyle(b.children[0]).fontSize) || 26);
    if (!raiz.classList.contains('con-fichas')) raiz.classList.add('con-fichas'); var t, de3 = 0, n;
    for (t = base; t >= MINIMO; t -= 1) { raiz.style.setProperty('--ficha', t + 'px'); n = lineas(b); if (n <= 2) return; if (n === 3 && !de3) de3 = t; }
    if (de3) raiz.style.setProperty('--ficha', de3 + 'px');
  }
  function luego() { if (!pendiente) pendiente = requestAnimationFrame(acomodar); }
  /* se acomoda cuando entran fichas nuevas o cuando se abre la pantalla que las tiene (no al tocarlas: no deben moverse bajo el dedo) */
  new MutationObserver(function (L) { for (var i = 0; i < L.length; i++) { var x = L[i].target; if (x !== raiz && x.matches && (L[i].type === 'childList' ? x.matches(BANCOS) || x.querySelector(BANCOS) && !x.closest('.build-zone,.build-dictado') : x.matches('.screen') && x.querySelector(BANCOS))) return acomodar(); } })
    .observe(document.body || raiz, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', luego); if (document.fonts && document.fonts.ready) document.fonts.ready.then(luego);
  window.Fichas = { acomodar: acomodar };
})();
