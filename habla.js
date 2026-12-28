/* habla.js (Claude, 27-dic-2026) — la tarjeta «Dilo tú»: la misma en toda la app (entrega 4 del hilo «Ya puedo…»; diseño aprobado por Rubén el 27-dic en los motores por etapa).
   Decir no es leer en voz alta: la tarjeta muestra lo que quieres lograr, en español, y tu frase está tapada. La dices, la oyes y tú decides si te salió.
   No oye al alumno ni le pone nota. La ayuda se pide («💡 Pista») o llega sola a los segundos de «ritmo»: el tiempo trae ayuda, no castigo.
     Habla.dilo(contenedor, { pide, lineas: [{ gu, es, audio }], ritmo, suelta }) → Promise({ salio, pistas })     pistas: 0 a 3 (3 = vio la frase antes de decirla)
     Habla.capa({ rotulo, …lo mismo })                                            → Promise(igual, o null si la cerró)   encima de la pantalla en la que está
       suelta: practica por su cuenta (nota, «Crea oraciones»): el botón es «↺ Otra vez» y tapa la frase de nuevo. Sin suelta: «↺ Que vuelva».
   La usan leccion_notas.js, compone.js y vuelven.js. Necesita fichas.js (la barra de abajo). «(suena como: …)» lo pone suena.js, y solo cuando la frase ya está a la vista. */
(function () {
  'use strict';
  var D = document;
  function h(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function gu(txt, cls) { var e = h('span', 'gu' + (cls ? ' ' + cls : ''), txt); e.lang = 'gu'; return e; }
  function baraja(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var css = h('style');
  css.textContent = '.hb{width:100%;display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center}.hb-tit{font:700 1.5rem/1.2 Fraunces,Georgia,serif}.hb-pide{font-size:1.25rem;line-height:1.4;font-weight:600;color:#E9B45C;text-wrap:pretty}' +
    '.hb-guia{width:100%;min-height:132px;border-radius:20px;padding:18px 16px;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;background:var(--surface,#362C28);border:1px solid var(--border,rgba(184,134,61,.18));color:var(--paper,#E8D9C0);font:inherit}' +
    'button.hb-tapada{cursor:pointer;border:2px dashed rgba(217,164,65,.6);background:repeating-linear-gradient(135deg,rgba(232,217,192,.05) 0 12px,rgba(232,217,192,.11) 12px 24px)}' +
    '.hb-pista{font-size:1.12rem;line-height:1.5}.hb-pista .gu{font-size:1.35rem;color:#F0C97A}.hb-peq{color:var(--ink-soft,#C8B99A);font-size:1rem;line-height:1.4}.hb-pzs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px}.hb-pz{background:var(--surface-light,#423631);border-radius:12px;padding:4px 12px}' +
    '.hb-frase{font-size:1.75rem;line-height:1.5}.hb-es{color:#E9B45C;font-weight:600;font-size:1.15rem}.hb-ritmo{width:100%;height:4px;border-radius:4px;background:rgba(200,185,154,.2);overflow:hidden}.hb-ritmo i{display:block;height:100%;width:0;background:#D9A441}' +
    '.hb-otra{min-height:44px;padding:8px 18px;border-radius:50px;border:1px solid rgba(184,134,61,.45);background:transparent;color:var(--paper,#E8D9C0);font:600 1rem/1.2 "Source Sans 3",sans-serif;cursor:pointer}.hb-otra.sonando{border-color:#D9A441;color:#E9B45C}' +
    '.hb-capa{position:fixed;inset:0;z-index:300;overflow-y:auto;overscroll-behavior:contain;background:var(--bg,#2C2420);color:var(--paper,#E8D9C0)}.hb-dentro{min-height:100%;max-width:480px;margin:0 auto;padding:14px 20px 0;display:flex;flex-direction:column;gap:18px}.hb-cab{display:flex;gap:10px;align-items:center;justify-content:space-between}' +
    '.hb-rot{border-radius:999px;padding:6px 14px;font-size:.95rem;font-weight:700;background:rgba(184,134,61,.18);color:#E9B45C}.hb-x{width:44px;height:44px;flex:0 0 44px;border-radius:50%;border:1px solid rgba(184,134,61,.35);background:var(--surface,#362C28);color:var(--paper,#E8D9C0);font-size:1.1rem;cursor:pointer}.hb-medio{flex:1;display:flex;align-items:center}' +
    '@media(max-height:720px){.hb{gap:10px}.hb-guia{min-height:112px;padding:14px 12px}.hb-pide{font-size:1.15rem}.hb-dentro{gap:12px}}';
  D.head.appendChild(css);

  function dilo(cont, o) {
    return new Promise(function (listo) {
      var L = o.lineas, frase = L.map(function (l) { return l.gu; }).join(' '), P = frase.split(/\s+/), limpias = P.map(function (p) { return p.replace(/[.?!,…]/g, ''); }).filter(Boolean), orden = baraja(limpias), ultima = limpias.length > 2 ? 3 : 2;
      var pistas = 0, ver = false, vivo = true, reloj = 0, son = new Audio(), sonando = null;
      var caja = h('div', 'hb'), tit = h('div', 'hb-tit'), ritmo = h('div', 'hb-ritmo'), pie = h('div', 'fi-barra'), guia = null; ritmo.append(h('i')); tit.setAttribute('role', 'status');
      caja.append(tit, h('div', 'hb-pide', o.pide), ritmo, pie); cont.append(caja);
      function calla() { son.pause(); son.onended = son.onerror = null; if (sonando) sonando.classList.remove('sonando'); sonando = null; }
      function suena(boton) { calla(); sonando = boton; if (boton) boton.classList.add('sonando'); var i = 0; (function una() { if (i >= L.length) return calla(); son.src = L[i++].audio; son.onended = una; son.onerror = calla; son.play().catch(calla); })(); }
      function alaVista(c) { L.forEach(function (l) { var t = h('div', 'hb-modelo'); t.append(gu(l.gu, 'hb-frase')); c.append(t, h('div', 'hb-es', l.es)); }); }
      function pinta() {
        var nueva;
        if (ver || pistas >= 3) { nueva = h('div', 'hb-guia'); alaVista(nueva); }
        else {
          nueva = h('button', 'hb-guia hb-tapada'); nueva.type = 'button'; nueva.onclick = function () { pistas = 3; para(); pinta(); };
          if (!pistas) nueva.append(h('span', 'hb-pista', 'Tu frase está tapada. Dila en voz alta.'));
          else { var a = h('span', 'hb-pista', 'Empieza con '); a.append(gu('«' + limpias[0] + '…»'), limpias.length > 1 ? ' · son ' + limpias.length + ' palabras' : ''); nueva.append(a); }
          if (pistas > 1) { var b = h('span', 'hb-pista', 'Las palabras, revueltas:'), z = h('span', 'hb-pzs'); orden.forEach(function (p) { z.append(gu(p, 'hb-pz')); }); b.append(z); nueva.append(b); }
          nueva.append(h('span', 'hb-peq', '👁 Toca aquí si quieres verla'));
        }
        if (guia) guia.replaceWith(nueva); else ritmo.before(nueva); guia = nueva;
        tit.textContent = ver ? '👂 Así se dice' : '🗣️ Dilo tú'; ritmo.hidden = ver || pistas > 0;
        if (ver) {
          var otra = h('button', 'hb-otra', '🔊 Oír otra vez'); otra.type = 'button'; otra.onclick = function () { suena(otra); }; guia.append(otra);
          Fichas.barra(pie, [o.suelta ? ['↺ Otra vez', function () { calla(); ver = false; pistas = 0; pinta(); cuenta(); }] : ['↺ Que vuelva', function () { fin(false); }], ['✓ Me salió →', function () { fin(true); }, true]]); return otra;
        }
        Fichas.barra(pie, (pistas < 3 ? [[pistas ? '💡 Otra pista' : '💡 Pista', function () { para(); pistas = pistas + 1 >= ultima ? 3 : pistas + 1; pinta(); }]] : []).concat([['🔊 Oír cómo se dice', function () { para(); ver = true; suena(pinta()); }, true]]));
      }
      function para() { clearTimeout(reloj); reloj = 0; }
      function cuenta() {   // si tarda, llega sola la primera pista
        para(); if (!o.ritmo) { ritmo.hidden = true; return; } var i = ritmo.firstChild; i.style.transition = 'none'; i.style.width = '0'; void i.offsetWidth; i.style.transition = 'width ' + o.ritmo + 's linear'; i.style.width = '100%';
        reloj = setTimeout(function () { if (vivo && !ver && !pistas && caja.isConnected) { pistas = 1; pinta(); } }, o.ritmo * 1000);
      }
      function fin(salio) { if (!vivo) return; vivo = false; para(); calla(); caja.remove(); pie.remove(); listo({ salio: salio, pistas: pistas }); }
      if (o.alCerrar) o.alCerrar(function () { vivo = false; para(); calla(); });
      pinta(); cuenta();
    });
  }

  /* Encima de la pantalla en la que está. «Atrás» del teléfono la cierra; no saca al alumno de la lección. */
  function capa(o) {
    return new Promise(function (listo) {
      var c = h('div', 'hb-capa'), d = h('div', 'hb-dentro'), cab = h('div', 'hb-cab'), x = h('button', 'hb-x', '✕'), m = h('div', 'hb-medio'), apaga = function () {}, abierta = true, antes = D.activeElement;
      c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', 'Dilo sin mirar'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.onclick = function () { cierra(null); };
      cab.append(h('span', 'hb-rot', o.rotulo || '🗣️ Dilo sin mirar'), x); d.append(cab, m); c.append(d); D.body.append(c); D.documentElement.style.overflow = 'hidden'; x.focus({ preventScroll: true });
      function atras() { if (abierta) cierra(null, true); }
      function tecla(e) { if (e.key === 'Escape') cierra(null); }
      function cierra(r, ya) { if (!abierta) return; abierta = false; apaga(); window.removeEventListener('popstate', atras); D.removeEventListener('keydown', tecla); c.remove(); D.documentElement.style.overflow = ''; if (!ya && history.state && history.state.hb) history.back(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); listo(r); }
      try { history.pushState({ hb: 1 }, ''); } catch (e) {} window.addEventListener('popstate', atras); D.addEventListener('keydown', tecla);
      var medio = h('div'); medio.style.width = '100%'; m.append(medio);
      dilo(medio, { pide: o.pide, lineas: o.lineas, ritmo: o.ritmo, suelta: true, alCerrar: function (f) { apaga = f; } }).then(function (r) { cierra(r); });
      d.append(medio.querySelector('.fi-barra'));   // los botones, pegados abajo
    });
  }
  window.Habla = { dilo: dilo, capa: capa };
})();
