/* ampliar.js (Claude, 27-dic-2026) — el botón ⛶ en las láminas de letras y vocales (del recorrido de estudiante, con el ✓ de Rubén:
   traen letreros que en el teléfono quedan de 11 a 13 px, y no se podían agrandar).
   Ampliar.poner(marco, imagen): pone el ⛶ y también abre al tocar la lámina. Se ve a casi el doble; se arrastra con el dedo y se puede acercar con dos.
   Tocarla cambia entre «grande» y «entera». */
(function () {
  'use strict';
  var D = document, capa = null, im, grande = true;
  function css() {
    if (D.getElementById('am-css')) return; var s = D.createElement('style'); s.id = 'am-css';
    s.textContent = '.am-b{position:absolute;top:10px;right:10px;z-index:3;width:46px;height:46px;border:none;border-radius:12px;background:rgba(44,36,32,.78);color:#F3E8D4;font-size:1.25rem;line-height:1;display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3)}' +
      '.am{position:fixed;inset:0;z-index:9999;background:#14100D;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y pinch-zoom;display:grid;overscroll-behavior:contain}.am[hidden]{display:none}.am img{display:block;margin:auto;max-width:none;max-height:none;cursor:zoom-out}.am.entera img{max-width:100vw;max-height:100vh;cursor:zoom-in}' +
      '.am-x{position:fixed;top:14px;right:14px;z-index:10000;width:50px;height:50px;border:none;border-radius:50%;background:rgba(20,16,13,.8);color:#fff;font-size:1.35rem;line-height:1;cursor:pointer;box-shadow:0 0 0 1px rgba(255,255,255,.35)}.am[hidden]+.am-x{display:none}';
    D.head.appendChild(s);
  }
  function medir() {
    var nw = im.naturalWidth, nh = im.naturalHeight; if (!nw) return; capa.classList.toggle('entera', !grande); im.style.width = im.style.height = ''; if (!grande) return;
    var W = innerWidth, H = innerHeight, entera = Math.min(W / nw, H / nh), e = Math.max(W / nw, H / nh, entera * 1.8); e = Math.min(e, entera * 2.6, 1.5);
    im.style.width = Math.round(nw * e) + 'px'; im.style.height = Math.round(nh * e) + 'px'; capa.scrollLeft = 0; capa.scrollTop = 0;   // desde el comienzo del renglón
  }
  function abrir(src, alt) {
    css(); if (!capa) {
      capa = D.createElement('div'); capa.className = 'am'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-label', 'Lámina ampliada'); im = D.createElement('img'); capa.appendChild(im);
      var x = D.createElement('button'); x.className = 'am-x'; x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Cerrar'); x.onclick = cerrar; D.body.append(capa, x);
      im.onload = medir; im.onclick = function () { grande = !grande; medir(); }; addEventListener('resize', function () { if (!capa.hidden && !(window.visualViewport && visualViewport.scale > 1.01)) medir(); }); D.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
    }
    grande = true; capa.hidden = false; D.body.style.overflow = 'hidden'; im.alt = alt || ''; im.src = src; if (im.complete) medir();
  }
  function cerrar() { if (capa && !capa.hidden) { capa.hidden = true; D.body.style.overflow = ''; } }
  function poner(marco, img) {
    css(); if (marco.querySelector('.am-b')) return; if (getComputedStyle(marco).position === 'static') marco.style.position = 'relative';
    var b = D.createElement('button'); b.type = 'button'; b.className = 'am-b'; b.textContent = '⛶'; b.title = 'Ver más grande'; b.setAttribute('aria-label', 'Ver más grande');
    function ver() { abrir(img.currentSrc || img.src, img.alt); } b.onclick = ver; img.onclick = ver; img.style.cursor = 'zoom-in'; marco.appendChild(b);
  }
  window.Ampliar = { poner: poner, abrir: abrir, cerrar: cerrar };
})();
