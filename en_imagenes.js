/* en_imagenes.js (Claude, 30-dic-2026) — 🖼️ la frase en imágenes, en todas las herramientas.
   Idea de Rubén (29-dic): «Leemos grupos de palabras. Pero esos grupos de palabras transmiten una idea conceptual o abstracta que crea una imagen en la mente…
   Nos falta conectar ideas abstractas con imágenes». Diseño: _claude/ideas/DISENO.md.
   Debajo de cada palabra o frase van hasta tres imágenes, en el orden del gujarati. Al tocar una se ve grande, con su palabra, cómo suena y qué dice.
   No toca los motores: mira la pantalla, busca el texto en data/ideas/mapa.json y pone la tira. Solo donde ya se ve la traducción: en un ejercicio daría la respuesta.
   El mapa lo arma recursos/ideas/construir_mapa.py; las imágenes son de la red (sw.js no las guarda). Se prende y se apaga con 🖼️ (localStorage: en_imagenes).
   Una pantalla nueva: se agrega a REGLAS. */
(function () {
  'use strict';
  var D = document, PAG = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, ''), RAIZ = D.documentElement, M = null;
  /* pantalla: [[dónde está el texto, detrás de quién va la tira ('' = de la línea en español que le sigue), modo]]     modo: grande (una palabra sola) · muda (no se dice cuál es) */
  var REGLAS = {
    transforma: [['#frase-gu', '#frase-es']],
    tarjetas: [['#frases .frase-gu', 'button.frase']],
    dialogos: [['.item .tx > .gu', '.es2']],
    bloques: [['.bq-ej .tx > .gu', '.bq-nat']],
    cualva: [['.cv-ej .gu', '.es2']],
    frases_presenta: [['.frase > .frase-gu', '.frase-es']],
    pfd: [['.item .tx > .gu', '.es2'], ['.cara.atras > .grande', '.es', 'grande']],
    flash: [['.fl-frase.una:not(:has(img)) .fl-gu', '.fl-es', 'grande'], ['.fl-frase:not(.una) .fl-gu', '.fl-es'], ['.fl-pista[data-idea]', '', 'muda']]
  }[PAG];
  if (!REGLAS) return;
  function leer(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function E(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function limpio(t) { return t.replace(/[^\u0a80-\u0aff\u200c\u200d]+/g, ' ').trim(); }
  function texto(el) {   // lo que dice en gujarati, sin «suena como», botones ni letreros
    if (el.dataset.idea) return limpio(el.dataset.idea);
    var t = ''; (function v(n) { for (n = n.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3) t += n.data; else if (n.nodeType === 1 && !/^(BUTTON|SMALL|SUP)$/.test(n.tagName) && !/\b(suena|lee)\b/.test(n.className)) v(n); } })(el); return limpio(t);
  }
  function busca(t) {   // «12.0 5.3»: la imagen 12 por la primera palabra y la 5 por la cuarta. «12.f»: la imagen es de la frase entera. «12.0.7»: además, lo que dice esa palabra con su terminación (M.d[7]: સભામાં, «en la reunión»)
    var x = M.t[t]; if (x === undefined) return []; var w = t.split(' ');
    return String(x).split(' ').map(function (p) { var a = p.split('.'), i = M.i[+a[0]]; return { id: i[0], es: a[2] ? M.d[+a[2]] : i[1], g: a[1] === 'f' ? t : w[+a[1] || 0] }; });
  }
  function tira(L, modo) {
    var d = D.createElement('div'); d.className = 'im-tira' + (modo ? ' ' + modo : ''); d.setAttribute('role', 'group'); d.setAttribute('aria-label', modo === 'muda' ? 'Pista en imágenes' : 'En imágenes');
    d.innerHTML = L.map(function (x) { var i = '<img src="imagenes/ideas/' + (modo === 'grande' ? '' : 'm/') + x.id + '.webp" alt="' + (modo === 'muda' ? '' : E(x.es)) + '" loading="lazy" decoding="async">'; return modo === 'muda' ? '<span class="im-b">' + i + '</span>' : '<button type="button" class="im-b" aria-label="Ver la imagen: ' + E(x.es) + '">' + i + '</button>'; }).join('');
    [].forEach.call(d.children, function (b, k) {
      b.firstChild.onerror = function () { b.remove(); if (!d.children.length) d.hidden = true; };   // sin conexión: no se ve nada raro
      if (modo !== 'muda') b.onclick = function (e) { e.stopPropagation(); ver(L[k]); };
    });
    return d;
  }
  var capa = null, antes = null;
  function ver(x) {
    if (!capa) {
      capa = D.createElement('div'); capa.className = 'im-capa'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.hidden = true; D.body.appendChild(capa);
      capa.onclick = cerrar; D.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
    }
    antes = D.activeElement; var r = window.Romanizar ? Romanizar(x.g).replace(/[.]$/, '') : '';
    capa.setAttribute('aria-label', x.es); capa.innerHTML = '<div class="im-ver" data-sin-suena><img src="imagenes/ideas/' + E(x.id) + '.webp" alt="' + E(x.es) + '"><p class="im-g" lang="gu">' + E(x.g) + '</p>' + (r ? '<p class="im-s suena" lang="gu-Latn">(<small>suena como:</small> <b>' + E(r) + '</b>)</p>' : '') + '<p class="im-e">' + E(x.es) + '</p><button type="button" class="im-x" aria-label="Cerrar">✕</button></div>';
    capa.hidden = false; capa.querySelector('.im-x').focus();
  }
  function cerrar() { if (capa && !capa.hidden) { capa.hidden = true; if (antes && antes.focus) antes.focus({ preventScroll: true }); } }
  function repasar() {
    var n = 0;
    REGLAS.forEach(function (g) {
      D.querySelectorAll(g[0]).forEach(function (el) {
        if (el.closest('.im-capa')) return; var t = texto(el), ya = el.__im;
        if (ya && ya.isConnected && ya.__de === t) { if (ya.children.length) n++; return; }
        if (ya) ya.remove(); el.__im = null; var L = busca(t); if (!L.length) return;
        var tras = el; if (g[1]) { tras = el.closest(g[1]); if (!tras) { tras = el.nextElementSibling; while (tras && !tras.matches(g[1])) tras = tras.nextElementSibling; } } if (!tras) return;
        var d = tira(L, g[2]); d.__de = t; tras.after(d); el.__im = d; n++;
      });
    });
    if (n) boton();
  }
  /* el botón, junto a 🐢 y 👄 (la barra la arma suena.js) */
  var bot = null;
  function pinta() { var si = leer('en_imagenes', '1') === '1'; RAIZ.classList.toggle('sin-imagenes', !si); if (bot) { bot.setAttribute('aria-pressed', si); bot.title = si ? 'Ocultar las imágenes' : 'Ver en imágenes'; } }
  function boton() {
    var b = D.querySelector('.ay-barra'); if (!b || bot && bot.isConnected) return;
    bot = D.createElement('button'); bot.type = 'button'; bot.className = 'ay-b ay-q'; bot.textContent = '🖼️'; bot.setAttribute('aria-label', 'Imágenes');
    bot.onclick = function () { try { localStorage.setItem('en_imagenes', leer('en_imagenes', '1') === '1' ? '0' : '1'); } catch (e) {} pinta(); };
    b.insertBefore(bot, b.querySelector('a.ay-q')); pinta();
  }
  var s = D.createElement('style'); s.textContent = '.im-tira{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}.im-tira[hidden],.sin-imagenes .im-tira{display:none!important}' +
    '.im-b{display:block;flex:none;width:76px;height:76px;padding:0;border:1px solid rgba(190,138,58,.45);border-radius:14px;overflow:hidden;background:#F3E8D4;cursor:zoom-in;-webkit-tap-highlight-color:transparent}.im-b img{display:block;width:100%;height:100%;object-fit:cover}span.im-b{cursor:default}' +
    '.im-b:focus-visible{outline:3px solid #e2b45c;outline-offset:2px}.im-tira.grande{justify-content:center;margin:12px 0 6px}.grande .im-b{width:min(230px,62vw);height:min(230px,62vw);border-radius:20px}.im-tira.muda{justify-content:center}.muda .im-b{width:96px;height:96px}' +
    '.frase-card .im-tira{margin-top:12px}.escena .im-tira{justify-content:center;margin:12px 0}#frases li>.im-tira{margin:-4px 0 10px 48px}' +
    '.im-capa{position:fixed;inset:0;z-index:9998;background:rgba(20,16,13,.88);display:grid;place-items:center;padding:16px;cursor:zoom-out}.im-capa[hidden]{display:none}.im-ver{position:relative;width:min(440px,100%);max-height:100%;overflow:auto;background:#F6EEDD;color:#33271F;border-radius:22px;text-align:center;padding:0 0 18px;font-family:"Source Sans 3",system-ui,sans-serif}' +
    '.im-ver img{display:block;width:100%;height:auto;max-height:68vh;object-fit:contain;border-radius:22px 22px 0 0}.im-ver p{margin:2px 16px}.im-g{font:600 1.7rem/1.4 "Noto Serif Gujarati",serif;color:#33271F}.im-ver .im-s{color:#6b5a48;font-size:1.05rem}.im-e{font-size:1.15rem}' +
    '.im-x{position:absolute;top:10px;right:10px;width:46px;height:46px;border:none;border-radius:50%;background:rgba(44,36,32,.78);color:#F3E8D4;font-size:1.2rem;cursor:pointer}@media print{.im-tira{display:none!important}}';
  D.head.appendChild(s); pinta();
  function empezar() {
    fetch('data/ideas/mapa.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (x) {
      M = x; repasar(); var espera = false;
      new MutationObserver(function (ms) {
        if (espera || ms.every(function (m) { return m.target.closest && m.target.closest('.im-tira,.im-capa,.suena,.ay-barra'); })) return;
        espera = true; requestAnimationFrame(function () { espera = false; repasar(); });
      }).observe(D.body, { childList: true, subtree: true, characterData: true });
    }).catch(function () {});   // sin el mapa, la pantalla queda como siempre
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', empezar); else empezar();
})();
