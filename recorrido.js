/* recorrido.js (Claude, 26-dic-2026; Rubén: «diapositivas con audio para que pese menos que un video, del tamaño del celular, para explicar todas las novedades»).
   28-dic-2026 (Rubén: «las novedades es más largo que una lección, a la mitad se cansarán. Te propongo un índice bien atractivo y la persona selecciona los temas de su interés»):
   abre en un índice de portadas (caps). Cada portada pasa solo sus diapositivas, alrededor de un minuto, y vuelve al índice con su ✔. Abajo sigue «Verlo todo seguido».
   Datos: data/recorrido.json, que escribe recursos/video_tutor/novedades/taller/armar_recorrido.py: cada diapositiva trae su audio (una pista corta), y cada línea
   dice cuándo empieza, qué pantalla se ve y qué parte se señala. Solo baja la diapositiva que toca y la siguiente. recorrido.html#cualva abre en ese tema; #traduce, en esa portada.
   localStorage recorrido_caps: {"traduce":1} = portadas que ya vio completas.
   Si el audio no puede sonar (sin conexión, bloqueado), las líneas pasan solas con el mismo ritmo: nunca se queda parado. */
(function () {
  'use strict';
  var APP = document.getElementById('recorrido'); if (!APP) return;
  var D = null, V = [], C = null, i = 0, linea = -1, sonando = false, mudo = false, t0 = 0, base = 0, raf = 0, espera = 0, audio = new Audio(), pre = {}; audio.preload = 'auto';
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function url(p) { return (window.RECORRIDO_URL && window.RECORRIDO_URL(p)) || p; }
  function img(n) { return url('imagenes/recorrido/' + n + '.webp'); }
  function $(s) { return APP.querySelector(s); }
  var IC = { play: '<path d="M8 5.5v13l11-6.500z" fill="currentColor"/>', pausa: '<path d="M8.500 5.500v13M15.500 5.500v13"/>', ant: '<path d="M15 5l-7 7 7 7"/>', sig: '<path d="M9 5l7 7-7 7"/>', temas: '<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>', cerrar: '<path d="M6 6l12 12M18 6L6 18"/>' };
  function ico(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }

  function vistas() { try { return JSON.parse(localStorage.getItem('recorrido_caps') || '{}') || {}; } catch (e) { return {}; } }
  function anotaVista(id) { var m = vistas(); m[id] = D.v; try { localStorage.setItem('recorrido_caps', JSON.stringify(m)); } catch (e) {} }
  /* 28-dic-2026 (Rubén: «abrí las novedades, no lo vi todo y al regresar ya no me apareció»): una portada FALTA si nunca la vio o si cambió
     después de verla (c.nuevo). Antes se guardaba un 1: vale como vista en la 155. Desde la 159, c.nuevo es la versión en que salió o cambió. El aviso del menú (novedades.js, la misma regla) sigue mientras falte alguna. */
  function falta(c, m) { var s = m[c.id]; if (!s) return true; if (s === 1) s = 155; return !!c.nuevo && s < c.nuevo; }
  function enterado() { var m = vistas(); if (D.caps.some(function (c) { return falta(c, m); })) return; try { if (+(localStorage.getItem('novedades_vista') || 0) < D.v) localStorage.setItem('novedades_vista', String(D.v)); } catch (e) {} }   // el aviso del menú cumplió: ya lo vio todo
  function dura(s) { return s < 52 ? Math.round(s / 10) * 10 + ' s' : s < 75 ? '1 min' : Math.round(s / 60) + ' min'; }
  function suena(g) { return window.Romanizar ? Romanizar(g) : ''; }
  function portada(c) {   // lo que se ve en la portada: una escena, o letras de verdad (con cómo suenan)
    var gu = function (x) { return '<span class="ri-gu" lang="gu">' + E(x) + '</span>'; }, su = function (x) { return '<span class="ri-su" lang="gu-Latn">' + E(suena(x)) + '</span>'; };
    if (c.img) return '<img src="' + E(img(c.img)) + '" alt="">';
    if (c.dice) return '<span class="ri-dib"><span class="ri-gran" lang="gu-Latn">' + E(suena(c.dice)) + '</span>' + gu(c.dice) + '</span>';
    if (c.fichas) return '<span class="ri-dib"><span class="ri-fichas">' + c.fichas.map(function (f) { return '<b lang="gu">' + E(f) + '</b>'; }).join('') + '</span>' + su(c.fichas.join(' ')) + '</span>';
    if (c.camino) return '<span class="ri-dib"><span class="ri-camino"><b>✔</b><i></i><b>✔</b><i></i><b class="va">★</b><i class="f"></i><b class="f"></b></span></span>';
    return '<span class="ri-dib"><span class="ri-es">' + E(c.es) + '</span>' + gu(c.gu) + su(c.gu) + '</span>';
  }
  function armar() {
    var tot = Math.round(D.slides.reduce(function (a, s) { return a + s.dur; }, 0) / 60);
    APP.innerHTML = '<div class="rc-barras"></div>' +
      '<div class="rc-top"><div class="rc-tit"><span class="rc-para"></span><h1 aria-live="polite"></h1></div><button type="button" class="rc-ico" data-c="indice" aria-label="Volver al índice">' + ico('temas') + '</button><a class="rc-ico" data-c="salir" href="contenido.html" aria-label="Cerrar">' + ico('cerrar') + '</a></div>' +
      '<div class="rc-pant"><div class="rc-marco"><img alt=""><img alt=""><div class="rc-foco"></div><div class="rc-sitio" hidden>www.piensaengujarati.com</div></div></div>' +
      '<div class="rc-dice"><span class="rc-quien" aria-hidden="true"></span><p class="rc-txt"></p></div>' +
      '<div class="rc-ctl"><button type="button" class="rc-ico" data-c="ant" aria-label="Anterior">' + ico('ant') + '</button><button type="button" class="rc-ico rc-play" data-c="play" aria-label="Pausa">' + ico('pausa') + '</button><button type="button" class="rc-ico" data-c="sig" aria-label="Siguiente">' + ico('sig') + '</button><a class="rc-abrir" hidden></a></div>' +
      '<div class="rc-empezar" hidden><h2></h2><p>Con voz. Dura muy poquito.</p><button type="button" data-c="empezar">▶ Empezar</button></div>' +
      '<div class="rc-indice"><header><div><b>✨ ' + E(D.titulo) + '</b><h2>¿Qué quieres ver?</h2><p>Toca lo que te interese. Cada tema dura más o menos un minuto.</p></div><a class="rc-ico" data-c="salir" href="contenido.html" aria-label="Cerrar">' + ico('cerrar') + '</a></header><div class="ri-fin" role="status" hidden></div>' +
      '<div class="ri-rejilla">' + D.caps.map(function (c) { return '<button type="button" class="ri-cap' + (c.ancho ? ' ancho' : '') + (c.color ? ' ' + c.color : '') + '" data-cap="' + c.id + '">' + portada(c) + '<span class="ri-pie"><strong>' + E(c.t) + '</strong><span>' + E(c.s) + '</span></span>' + (c.nuevo ? '<em class="ri-nuevo">Nuevo</em>' : '') + '<em class="ri-dur"></em></button>'; }).join('') + '</div>' +
      '<div class="ri-mas"><button type="button" data-c="todo">▶ Verlo todo seguido · ' + tot + ' min</button><a href="novedades.html">Leer la lista de novedades</a></div></div>';
  }
  function pintaIndice() {
    var m = vistas(); D.caps.forEach(function (c) { var b = $('[data-cap="' + c.id + '"]'); b.classList.toggle('visto', !falta(c, m)); b.querySelector('.ri-dur').textContent = !falta(c, m) ? '✔ Visto' : dura(c.dur); });
  }
  function indice(acabo) {   // vuelve al índice; si acaba de ver una portada completa, le ofrece probar eso mismo
    parar(); $('.rc-empezar').hidden = true; pintaIndice(); var f = $('.ri-fin'), h = acabo && acabo.l.map(function (x) { return D.slides.filter(function (s) { return s.id === x; })[0].abrir; }).filter(Boolean)[0];
    f.hidden = !h; if (h) f.innerHTML = '<span>✔ Ya viste «' + E(acabo.t) + '».</span><a href="' + E(h.h) + '"' + (/^https?:/.test(h.h) ? ' target="_blank" rel="noopener"' : '') + '>' + E(h.t) + ' →</a>';
    APP.classList.remove('viendo'); $('.rc-indice').hidden = false; if (h) $('.rc-indice').scrollTop = 0; C = null;
  }
  /* c = portada (o null: todo seguido); desde = id de la diapositiva; toca = si ya puede sonar (vino de un toque) */
  function abrir(c, desde, toca) {
    C = c; V = c ? c.l.map(function (x) { return D.slides.filter(function (s) { return s.id === x; })[0]; }) : D.slides; pre = {}; i = 0;
    $('.rc-barras').innerHTML = V.map(function () { return '<i><b></b></i>'; }).join(''); $('.rc-indice').hidden = true; APP.classList.add('viendo'); enterado();
    var k = Math.max(0, V.findIndex(function (s) { return s.id === desde; })); $('.rc-empezar').hidden = !!toca; $('.rc-empezar h2').textContent = V[k].t;
    try { if (!(history.state && history.state.rc)) history.pushState({ rc: 1 }, ''); } catch (e) {}   // «Atrás» en el teléfono vuelve al índice, no se sale
    ir(k, !!toca);
  }
  function volver(acabo) { try { if (history.state && history.state.rc) { volver.a = acabo || null; return history.back(); } } catch (e) {} indice(acabo); }
  window.addEventListener('popstate', function () { if (!D || !APP.classList.contains('viendo')) return; var a = volver.a; volver.a = null; indice(a); });
  function precargar(k) { var s = V[k]; if (!s || pre[k]) return; pre[k] = 1; s.lineas.forEach(function (l) { (new Image()).src = img(l.img); }); try { fetch(url(s.audio)).catch(function () {}); } catch (e) {} }
  function pantalla(n) {
    var a = $('.rc-marco img.on'), u = img(n); if (a && a.getAttribute('src') === u) return;
    var b = APP.querySelectorAll('.rc-marco img')[a === APP.querySelectorAll('.rc-marco img')[0] ? 1 : 0];
    function listo() { b.classList.add('on'); if (a) a.classList.remove('on'); }
    b.onload = listo; b.src = u; if (b.complete && b.naturalWidth) listo();
  }
  function decir(k) {
    var s = V[i], l = s.lineas[k]; if (!l || k === linea) return; linea = k;
    var q = $('.rc-quien'), t = $('.rc-txt'), f = $('.rc-foco'); q.className = 'rc-quien ' + l.q; q.textContent = l.q === 'G' ? '♪' : l.q === 'L' ? 'L' : 'T'; q.title = l.q === 'L' ? 'Lucía' : l.q === 'T' ? 'Tomás' : '';
    t.className = 'rc-txt' + (l.q === 'G' ? ' gu' : ''); t.textContent = l.t; if (l.q === 'G') t.lang = 'gu'; else t.removeAttribute('lang');
    if (l.q === 'G' && window.Romanizar) { var r = document.createElement('span'); r.className = 'rc-suena'; r.lang = 'gu-Latn'; r.textContent = '(suena como: ' + Romanizar(l.t) + ')'; t.appendChild(r); }   // 27-dic: todo el gujarati dice cómo suena
    if (s.credito && l.q === 'G') { var c = document.createElement('span'); c.className = 'rc-cred'; c.lang = 'es'; c.textContent = s.credito; t.appendChild(c); }
    f.classList.remove('on'); pantalla(l.img);
    if (l.foco) setTimeout(function () { if (linea !== k || V[i] !== s) return; var x = Math.max(1, l.foco[0]), y = Math.max(1, l.foco[1]); f.style.left = x + '%'; f.style.top = y + '%'; f.style.width = Math.min(l.foco[2], 99 - x) + '%'; f.style.height = Math.min(l.foco[3], 99 - y) + '%'; f.classList.add('on'); }, 260);
    $('.rc-sitio').hidden = !/piensaengujarati\.com/.test(l.t) && !(s.id === 'cierre' && l.q === 'G');
  }
  function ahora() { return mudo ? base + (sonando ? (performance.now() - t0) / 1000 : 0) : audio.currentTime; }
  function vuelta() {
    cancelAnimationFrame(raf); if (!V.length) return; var s = V[i], t = ahora(), k = 0;
    for (var j = 0; j < s.lineas.length; j++) if (t >= s.lineas[j].ini - .12) k = j;
    decir(k); var b = APP.querySelectorAll('.rc-barras b')[i]; if (b) b.style.width = Math.min(100, t / s.dur * 100) + '%';
    if (mudo && sonando && t >= s.dur) return fin();
    if (sonando) raf = requestAnimationFrame(vuelta);
  }
  function boton() { var b = $('.rc-play'); b.innerHTML = ico(sonando ? 'pausa' : 'play'); b.setAttribute('aria-label', sonando ? 'Pausa' : 'Seguir'); }
  function tocar() {
    sonando = true; boton(); if (mudo) { t0 = performance.now(); return vuelta(); }
    var p = audio.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') { sonando = false; return boton(); } sinAudio(); }); vuelta();
  }
  function parar() { clearTimeout(espera); base = ahora(); sonando = false; audio.pause(); boton(); }
  function sinAudio() { if (mudo) return; mudo = true; base = 0; t0 = performance.now(); if (sonando) vuelta(); }
  function ir(k, sonar) {
    if (k < 0) return; if (k >= V.length) return sonar ? termina() : 0; clearTimeout(espera); audio.pause(); i = k; linea = -1; mudo = false; base = 0; var s = V[i];
    $('.rc-top h1').textContent = s.t; $('.rc-para').textContent = C ? C.t : s.para || ''; $('.rc-para').hidden = !$('.rc-para').textContent; APP.querySelectorAll('.rc-barras b').forEach(function (b, j) { b.style.width = j < i ? '100%' : '0'; });
    var a = $('.rc-abrir'); a.hidden = !s.abrir; if (s.abrir) { a.textContent = s.abrir.t; a.href = s.abrir.h; a.target = /^https?:/.test(s.abrir.h) ? '_blank' : ''; a.rel = 'noopener'; }
    $('[data-c=ant]').style.opacity = i ? 1 : .35;
    audio.src = url(s.audio); decir(0); precargar(i); if (sonar) tocar(); else { sonando = false; boton(); } setTimeout(function () { precargar(i + 1); }, 900);
    if (APP.dispatchEvent) APP.dispatchEvent(new CustomEvent('diapositiva', { detail: { i: i, id: s.id } }));
  }
  function fin() { sonando = false; boton(); espera = setTimeout(function () { if (i < V.length - 1) ir(i + 1, true); else termina(); }, i < V.length - 1 ? 350 : 700); }
  function termina() { var c = C; if (c) { anotaVista(c.id); enterado(); } volver(c); }
  audio.addEventListener('ended', fin); audio.addEventListener('error', function () { if (audio.getAttribute('src')) sinAudio(); });
  function empezar() { $('.rc-empezar').hidden = true; ir(i, true); }

  APP.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-c],[data-cap]'); if (!b) { if (ev.target.closest('.rc-marco')) { if (sonando) parar(); else tocar(); } return; }
    if (b.dataset.cap) return abrir(D.caps.filter(function (x) { return x.id === b.dataset.cap; })[0], null, true);
    var c = b.dataset.c; if (c === 'todo') abrir(null, null, true); else if (c === 'empezar') empezar(); else if (c === 'play') { if (sonando) parar(); else if (!mudo && audio.ended) ir(i, true); else tocar(); }
    else if (c === 'ant') { if (ahora() > 3 || !i) ir(i, true); else ir(i - 1, true); } else if (c === 'sig') ir(i + 1, true);
    else if (c === 'indice') volver();
  });
  var x0 = null, y0 = 0; APP.addEventListener('touchstart', function (e) { x0 = e.target.closest('.rc-indice,.rc-empezar') ? null : e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  APP.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(i + (dx < 0 ? 1 : -1), true); }, { passive: true });
  document.addEventListener('keydown', function (e) { if (!D || !APP.classList.contains('viendo') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !$('.rc-empezar').hidden) return; if (e.key === 'Escape') volver(); else if (e.key === 'ArrowRight') ir(i + 1, true); else if (e.key === 'ArrowLeft') ir(i - 1, true); else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); if (sonando) parar(); else tocar(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden && sonando) parar(); });
  window.Recorrido = { cap: function (id, desde) { abrir(D.caps.filter(function (x) { return x.id === id; })[0] || null, desde, true); }, indice: function () { indice(); }, parar: parar };

  function listo(d) {
    D = d; armar(); pintaIndice(); var h = location.hash.slice(1); if (h === 'traductor') h = 'trad1'; if (!h || window.RECORRIDO) return;
    var c = D.caps.filter(function (x) { return x.id === h; })[0], de = c || D.caps.filter(function (x) { return x.l.indexOf(h) >= 0; })[0]; if (de) abrir(de, c ? null : h, false);   // entró directo a un tema
  }
  if (window.RECORRIDO) listo(window.RECORRIDO);
  else fetch('data/recorrido.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(listo).catch(function () { APP.innerHTML = '<p class="rc-carga">No se pudo cargar. Revisa tu conexión y vuelve a intentarlo.</p>'; });
})();
