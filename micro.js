/* micro.js (Claude, 27-dic-2026) — el micrófono, en un solo lugar (diálogo «Tu turno», Práctica y Reto).
   Del recorrido de estudiante, con el ✓ de Rubén: sin permiso salían 8 carteles del navegador, uno por turno, y al final «0 %».
   Ahora se pregunta UNA vez, lo dice la propia pantalla en palabras sencillas y se puede seguir «solo escuchando y repitiendo».
     Micro.abrir(seguir)  → promesa con el micrófono; si no se puede, muestra el aviso y rechaza. seguir() = lo que hace «Seguir sin grabar».
     Micro.sin            → true si eligió seguir sin grabar (vale para toda la visita). Micro.con() lo vuelve a intentar desde cero.
     Micro.decir(texto)   → un aviso corto abajo, en vez de alert(). */
(function () {
  'use strict';
  var D = document, K = 'sin_micro', caja = null, reloj = 0;
  function css() {
    if (D.getElementById('mi-css')) return; var s = D.createElement('style'); s.id = 'mi-css';
    s.textContent = '.mi{position:fixed;inset:0;z-index:400;display:grid;place-items:center;padding:20px;background:rgba(20,14,11,.82);font-family:"Source Sans 3",system-ui,sans-serif}.mi>div{width:100%;max-width:420px;max-height:calc(100vh - 40px);overflow:auto;background:#362C28;color:#F3E8D4;border:2px solid #B8863D;border-radius:22px;padding:24px 20px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.45)}' +
      '.mi h3{margin:0 0 10px;font:700 1.35rem/1.25 Fraunces,Georgia,serif}.mi p{margin:0 0 18px;font-size:1.05rem;line-height:1.5;color:#D9CBAF}.mi button{display:block;width:100%;min-height:54px;border-radius:50px;border:1px solid rgba(184,134,61,.45);background:transparent;color:#C8B99A;font:600 1.05rem/1.2 "Source Sans 3",system-ui,sans-serif;cursor:pointer}.mi button:first-of-type{background:#4A6B53;border-color:transparent;color:#fff;font-weight:700}.mi button+button{margin-top:10px}' +
      '.mi-di{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:410;width:max-content;max-width:calc(100vw - 32px);background:#F3E8D4;color:#2C2420;border-radius:16px;padding:14px 20px;font:600 1.02rem/1.4 "Source Sans 3",system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4)}';
    D.head.appendChild(s);
  }
  function guardar(v) { M.sin = v; try { if (v) sessionStorage.setItem(K, '1'); else sessionStorage.removeItem(K); } catch (e) {} }
  function cerrar() { if (caja) { caja.remove(); caja = null; } }
  function panel(motivo, seguir) {
    css(); cerrar(); caja = D.createElement('div'); caja.className = 'mi'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true');
    var t = motivo === 'soporte' ? ['Aquí no se puede grabar', 'Este navegador no deja grabar la voz. Prueba con Chrome o Safari al día.'] :
      motivo === 'falta' ? ['No encuentro el micrófono', 'Conecta uno, o revisa que otra app no lo esté usando.'] :
      ['No puedo oírte', 'El teléfono no dio permiso para usar el micrófono. Se activa en los ajustes del navegador, en «Micrófono», para esta página.'];
    var d = D.createElement('div'), h = D.createElement('h3'), p = D.createElement('p'); h.textContent = t[0]; p.textContent = t[1]; d.append(h, p); caja.append(d);
    function b(x, f) { var e = D.createElement('button'); e.type = 'button'; e.textContent = x; e.onclick = f; d.append(e); return e; }
    var uno = b(seguir ? 'Seguir sin grabar: escucho y repito' : 'Entendido', function () { if (seguir) guardar(true); cerrar(); if (seguir) seguir(); });
    if (motivo !== 'soporte') b('Probar el micrófono otra vez', function () { cerrar(); if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) { s.getTracks().forEach(function (x) { x.stop(); }); guardar(false); decir('Listo, ya te oigo. Toca «Grabar» otra vez.'); }).catch(function (e) { panel(tipo(e), seguir); }); });
    D.body.appendChild(caja); uno.focus({ preventScroll: true });
  }
  function tipo(e) { return e && /NotFound|NotReadable|Overconstrained/.test(e.name || '') ? 'falta' : 'permiso'; }
  function decir(t) { css(); var x = D.querySelector('.mi-di') || D.createElement('div'); x.className = 'mi-di'; x.setAttribute('role', 'status'); x.textContent = t; D.body.appendChild(x); clearTimeout(reloj); reloj = setTimeout(function () { x.remove(); }, 4500); }
  var M = window.Micro = { sin: false, decir: decir, panel: panel, cerrar: cerrar,
    con: function () { guardar(false); },
    abrir: function (seguir) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { panel('soporte', seguir); return Promise.reject(new Error('soporte')); }
      return navigator.mediaDevices.getUserMedia({ audio: true }).catch(function (e) { panel(tipo(e), seguir); throw e; });
    } };
  try { M.sin = sessionStorage.getItem(K) === '1'; } catch (e) {}
})();
