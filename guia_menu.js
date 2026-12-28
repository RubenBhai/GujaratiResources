/* guia_menu.js (Claude, 28-dic-2026) — «Mi guía» en el menú principal: la tarjeta de arriba con la sesión de hoy y «▶ Empezar».
   No carga el catálogo: lee el resumen que dejó guia_estado.js (localStorage guia.res). Quien no tiene guía ve la invitación una vez (con ✕: guia_invita) y nada más cambia. */
(function () {
  'use strict';
  var D = document, caja = D.getElementById('mi-guia'); if (!caja) return;
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function dia(d) { return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function lunes() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dia(d); }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function e(cls, t) { var x = D.createElement('span'); x.className = cls; x.textContent = t; return x; }
  function pintar() {
    try { var en = JSON.parse(leer('guia_en') || 'null'); if (en && !en.fuera) { en.fuera = 1; localStorage.setItem('guia_en', JSON.stringify(en)); } } catch (x) {}   // volvió al menú: la franja «← Mi guía» ya no lo sigue
    var g = null; try { g = JSON.parse(leer('guia') || 'null'); } catch (x) {}
    caja.textContent = ''; caja.hidden = false;
    if (g && g.v === 2 && g.res) {
      var r = g.res, h = g.lunes === lunes() ? r.h : 0, ya = g.cerrada === dia(new Date()) && !r.de, a = D.createElement('a'), tx = e('mg-tx', ''), b = D.createElement('b'), t = r.sig && !/[\u0a80-\u0aff]/.test(r.sig.t) ? r.sig.t : '';   // esta pantalla no carga «suena como»: un título en gujarati se lee al entrar
      a.className = 'mg'; a.href = 'guia.html#hoy'; b.textContent = 'Mi guía'; tx.appendChild(b);
      tx.appendChild(e('', h >= r.v ? '🎉 Semana completa: ' + h + ' de ' + r.v : h + ' de ' + r.v + ' esta semana')); if (!ya && r.de) tx.appendChild(e('mg-sig', (r.sig ? r.sig.ico + ' ' : '') + (t || 'Tu sesión de hoy') + (r.van ? '' : ' · ' + r.min + ' min')));
      var hero = D.querySelector('.content-hero'); if (hero && caja.nextElementSibling !== hero) { hero.parentNode.insertBefore(caja, hero); caja.className = 'mg-arriba'; }   // con guía, su sesión es lo primero que ve
      a.appendChild(e('mg-i', '🧭')); a.appendChild(tx); a.appendChild(e(ya ? 'mg-ya' : 'mg-b', ya ? '✔ Hoy' : r.van ? '▶ Seguir' : '▶ Empezar')); caja.appendChild(a); return;
    }
    if (leer('guia_invita')) { caja.hidden = true; return; }
    var c = D.createElement('div'), ir = D.createElement('a'), x = D.createElement('button'), n = !leer('ultima_posicion'); c.className = 'mg mg-inv'; tx = e('mg-tx', ''); b = D.createElement('b');
    b.textContent = n ? '¿Primera vez aquí?' : 'Mi guía'; tx.appendChild(b); tx.appendChild(e('', 'Dime qué quieres lograr y cuánto tiempo tienes: te armo tu plan.'));
    ir.className = 'mg-b'; ir.href = 'guia.html'; ir.textContent = 'Armar mi guía'; x.type = 'button'; x.className = 'mg-x'; x.setAttribute('aria-label', 'Cerrar'); x.textContent = '✕';
    x.onclick = function () { try { localStorage.setItem('guia_invita', '1'); } catch (y) {} caja.hidden = true; };
    c.appendChild(e('mg-i', '🧭')); c.appendChild(tx); c.appendChild(x); c.appendChild(ir); caja.appendChild(c);
  }
  pintar(); addEventListener('pageshow', function (ev) { if (ev.persisted) pintar(); }); addEventListener('storage', function (ev) { if (ev.key === 'guia') pintar(); });
})();
