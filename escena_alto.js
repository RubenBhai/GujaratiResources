/* escena_alto.js (Claude, 27-dic-2026) — el diálogo y la lectura caben en la pantalla y nada brinca (del recorrido de estudiante, con el ✓ de Rubén).
   Dos trabajos:
   1. EscenaAlto.reservar({ textos: [{gu, es, quien}], turno: fn }) mide de antemano el subtítulo y el «suena como» más largos y les guarda ese alto;
      la escena toma lo que queda (celular de pie). Así cada frase cambia sin mover nada.
   2. BajarEscena(lista, dims, avisa) baja los dibujos EN EL ORDEN en que salen (primero el fondo) y avisa cuánto va; se cumple cuando ya se puede
      empezar sin que falte un dibujo a su hora. lista = [{ url, t }] · t = segundo en que se necesita. */
(function () {
  'use strict';
  var D = document, R = D.documentElement, ult = null, pide = 0, DE_PIE = '(max-width:1023px) and (orientation:portrait)';
  function alto(e) { return e && e.offsetParent !== null ? e.getBoundingClientRect().height : 0; }
  function medir(o) {
    var sub = D.getElementById('subtitulos'), hueco = D.getElementById('sub-suena'), esc = D.querySelector('.escena-wrap') || D.getElementById('escena'), w = sub && sub.parentElement; if (!w) return;
    ['--alto-sub', '--alto-suena', '--escena-ancho'].forEach(function (v) { R.style.removeProperty(v); }); if (!matchMedia(DE_PIE).matches) return;
    var ancho = w.clientWidth - parseFloat(getComputedStyle(w).paddingLeft) - parseFloat(getComputedStyle(w).paddingRight), caja = D.createElement('div'), hs = 0, hn = 0;
    caja.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:' + ancho + 'px;pointer-events:none'; D.body.appendChild(caja);
    var s = D.createElement('div'); s.className = 'subtitulos'; s.style.cssText = 'min-height:0;display:flex'; s.innerHTML = '<span class="sub-linea"><span class="sub-avatar"></span><span class="sub-textos"><span class="es-texto"></span></span></span>'; caja.appendChild(s);
    var n = D.createElement('div'); n.className = 'sub-suena'; n.style.cssText = 'min-height:0;display:block'; caja.appendChild(n);
    o.textos.forEach(function (x) {
      s.querySelector('.sub-avatar').textContent = x.quien ? x.quien + ' : ' : ''; s.querySelector('.es-texto').textContent = x.es || ''; hs = Math.max(hs, s.offsetHeight);
      if (window.SuenaComo && x.gu) { n.textContent = ''; n.appendChild(window.SuenaComo(x.gu)); hn = Math.max(hn, n.offsetHeight); }
    });
    caja.remove(); R.style.setProperty('--alto-sub', Math.ceil(hs) + 'px'); R.style.setProperty('--alto-suena', Math.ceil(hn) + 'px');
    if (!esc || D.getElementById('escena-lectura')) return;
    /* lo que ocupa todo menos la escena, con el estado más alto de los que tiene la pantalla */
    var cs = getComputedStyle(w), gap = parseFloat(cs.rowGap) || 0, otros = (hueco && !R.classList.contains('sin-suena') ? hn + gap : 0) + hs + gap, fijo = 0;
    [].forEach.call(D.querySelectorAll('.nav-bar, .progress, .nav-bottom-row'), function (e) { var h = alto(e); if (h) fijo += h + gap; });
    fijo += Math.max(36, alto(D.querySelector('.ay-barra'))) + gap; otros += 52 + gap;   // los botones redondos salen al empezar; en «tu turno» no están
    var t = o.turno ? o.turno(ancho) : 0; if (t) otros = Math.max(otros, t + gap);
    var libre = R.clientHeight - fijo - otros - 20 - gap, r = getComputedStyle(esc).aspectRatio.split('/').map(parseFloat); r = r[0] && r[1] ? r[0] / r[1] : 4 / 3;
    R.style.setProperty('--escena-ancho', Math.round(Math.max(164, Math.min(ancho, libre * r))) + 'px');
  }
  function otraVez() { cancelAnimationFrame(pide); pide = requestAnimationFrame(function () { if (ult) { medir(ult); if (ult.despues) ult.despues(); } }); }
  addEventListener('resize', otraVez); if (D.fonts && D.fonts.ready) D.fonts.ready.then(otraVez);
  new MutationObserver(otraVez).observe(R, { attributes: true, attributeFilter: ['class'] });
  window.EscenaAlto = { reservar: function (o) { ult = o; medir(o); if (o.despues) o.despues(); }, otraVez: otraVez };

  window.BajarEscena = function (lista, dims, avisa) {
    var vistas = {}, L = lista.filter(function (x) { if (!x.url || vistas[x.url]) return false; return (vistas[x.url] = 1); }), n = L.length, hechas = 0, sig = 0, t0 = performance.now(), listo = false;
    return new Promise(function (ok) {
      if (!n) return ok();
      function fin() { if (!listo) { listo = true; ok(); } }
      function alcanza() {   // ¿llega cada dibujo antes de su segundo, al paso que va la conexión?
        if (hechas >= n) return true; if (hechas < Math.min(6, n) || !L[0].hecha) return false;
        var paso = (performance.now() - t0) / 1000 / hechas * 1.25, k = 0; for (var i = 0; i < n; i++) { if (L[i].hecha) continue; k++; if (k * paso > (L[i].t || 0)) return false; } return true;
      }
      function una() {
        if (sig >= n) return; var x = L[sig++], im = new Image();
        im.onload = im.onerror = function (e) { if (e && e.type === 'load') dims[x.url] = { w: im.naturalWidth, h: im.naturalHeight }; x.hecha = true; x.im = im; hechas++; if (avisa && !listo) avisa(Math.round(hechas / n * 100)); if (alcanza()) fin(); una(); };
        im.src = x.url;
      }
      for (var i = 0; i < 6; i++) una();
      setTimeout(function () { if (L[0].hecha || !navigator.onLine) fin(); else setTimeout(fin, 15000); }, 30000);   // con una conexión casi muerta, que al menos se pueda oír
    });
  };
})();
