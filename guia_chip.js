/* guia_chip.js (Claude, 28-dic-2026) — «← Mi guía»: la franja de arriba para volver a la guía desde la actividad que abrió desde ella.
   Lo trae suena.js solo si hay una actividad abierta desde la guía (localStorage guia_en, hasta 3 horas): a quien no usa la guía no se le carga nada.
   Va arriba de todo, en su propio renglón: no tapa ningún botón. Deja de salir cuando vuelve a la guía o al menú. Y cuenta los segundos de uso de esa actividad, para las que la app no sabe cuándo se terminan. */
(function () {
  'use strict';
  if (window.GuiaChip) return; window.GuiaChip = 1;
  var D = document, K = 'guia_en', en = leer(); if (!en || en.fuera || Date.now() - en.ini > 108e5) { if (en && !en.fuera) try { localStorage.removeItem(K); } catch (e) {} return; }   // fuera: ya volvió al menú (guia_menu.js); la guía todavía lo necesita para saber qué hizo
  function leer() { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } }
  function pag(u) { var a = D.createElement('a'); a.href = u; return a; }
  function esta() {   // ¿sigue en la actividad que abrió? (misma página, mismo tema)
    var a = pag(en.url); if (a.pathname !== location.pathname) return false;
    var s = /[?&]set=([^&]+)/.exec(a.search); if (s && location.search.indexOf('set=' + s[1]) < 0) return false;
    return !a.hash || a.hash === '#' || decodeURIComponent(location.hash).indexOf(decodeURIComponent(a.hash)) === 0;
  }
  function cuenta() {   // ¿este rato cuenta para lo que abrió? La misma pantalla; o, si es un paso de una lección, cualquier pantalla de esa lección (el diálogo sigue en otra página)
    var L = /^(lec|rep):/.test(en.id) && /[?&]leccion=([^&#]+)/.exec(en.url); return esta() || !!L && location.search.indexOf('leccion=' + L[1]) >= 0;
  }
  var toques = 0, seg = 0;
  function anotar() { if (!seg) return; var x = leer(); if (x && x.id === en.id) { x.seg = (x.seg || 0) + seg; try { localStorage.setItem(K, JSON.stringify(x)); } catch (e) {} } seg = 0; }
  addEventListener('pointerdown', function () { toques++; }, { passive: true });
  D.addEventListener('scroll', function () { toques++; }, { passive: true, capture: true });
  setInterval(function () { if (!D.hidden && toques && cuenta() && ++seg >= 5) anotar(); }, 1000);
  addEventListener('pagehide', anotar); D.addEventListener('visibilitychange', function () { if (D.hidden) anotar(); });
  function poner() {
    if (D.getElementById('guia-chip')) return;
    var s = D.createElement('style'); s.textContent = '#guia-chip{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;flex:0 0 auto;min-height:44px;margin:0;padding:6px 16px;background:#3E4F1F;color:#F1F7DF!important;font:600 1rem/1.2 "Source Sans 3",system-ui,sans-serif;text-align:left;text-decoration:none;-webkit-tap-highlight-color:transparent}' +
      '#guia-chip b{flex:0 0 auto;font-weight:700}#guia-chip span{flex:1;min-width:0;opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#guia-chip:focus-visible{outline:3px solid #A3C945;outline-offset:-3px}@media print{#guia-chip{display:none}}@media (max-height:720px){#guia-chip{min-height:36px;padding:3px 14px;font-size:.92rem}}@media (orientation:landscape) and (max-height:600px){.con-escena #guia-chip{display:none}}';
    D.head.appendChild(s);
    var a = D.createElement('a'); a.id = 'guia-chip'; a.href = 'guia.html'; a.innerHTML = '<b>← Mi guía</b><span></span>'; a.lastChild.textContent = esta() ? '· ' + en.t : ''; a.addEventListener('click', anotar);
    a.setAttribute('aria-label', 'Volver a mi guía'); a.setAttribute('data-sin-suena', ''); D.body.insertBefore(a, D.body.firstChild);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', poner); else poner();
})();
