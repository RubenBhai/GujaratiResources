/* seguir.js (Claude, 27-dic-2026) — «¿Sigues por la 6 de 14?». Del recorrido de estudiante, con el ✓ de Rubén: si salía a la mitad de una actividad, al volver empezaba de cero.
   Seguir.guardar(clave, datos) cada vez que avanza · Seguir.leer(clave) · Seguir.borrar(clave) al terminar.
   Seguir.preguntar(texto, seguir, deNuevo) pone la pregunta encima de la actividad. Lo guardado vale 30 días. */
(function () {
  'use strict';
  var K = 'punto:', D = document;
  function leer(c) { try { var x = JSON.parse(localStorage.getItem(K + c) || 'null'); return x && Date.now() - x.t < 2592e6 ? x : null; } catch (e) { return null; } }
  function guardar(c, x) { try { x.t = Date.now(); localStorage.setItem(K + c, JSON.stringify(x)); } catch (e) {} }
  function borrar(c) { try { localStorage.removeItem(K + c); } catch (e) {} }
  function preguntar(texto, seguir, nuevo) {
    if (!D.getElementById('sg-css')) { var s = D.createElement('style'); s.id = 'sg-css';
      s.textContent = '.sg{position:fixed;inset:0;z-index:400;display:grid;place-items:center;padding:20px;background:rgba(20,14,11,.82)}.sg>div{width:100%;max-width:400px;background:#362C28;color:#F3E8D4;border:2px solid #B8863D;border-radius:22px;padding:24px 20px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.45);font-family:"Source Sans 3",system-ui,sans-serif}' +
        '.sg p{margin:0 0 18px;font:700 1.35rem/1.25 Fraunces,Georgia,serif}.sg button{display:block;width:100%;min-height:54px;border-radius:50px;border:1px solid rgba(184,134,61,.45);background:transparent;color:#C8B99A;font:600 1.05rem/1.2 "Source Sans 3",system-ui,sans-serif;cursor:pointer}.sg button:first-of-type{background:#4A6B53;border-color:transparent;color:#fff;font-weight:700;margin-bottom:10px}'; D.head.appendChild(s); }
    var c = D.createElement('div'); c.className = 'sg'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.innerHTML = '<div><p></p><button type="button">Seguir por ahí →</button><button type="button">Empezar de nuevo</button></div>';
    c.querySelector('p').textContent = texto; var b = c.querySelectorAll('button'); b[0].onclick = function () { c.remove(); seguir(); }; b[1].onclick = function () { c.remove(); nuevo(); }; D.body.appendChild(c); b[0].focus({ preventScroll: true });
  }
  window.Seguir = { leer: leer, guardar: guardar, borrar: borrar, preguntar: preguntar };
})();
