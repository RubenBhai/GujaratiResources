/* recorrido.js (Claude, 26-dic-2026; Rubén: «diapositivas con audio para que pese menos que un video, del tamaño del celular, para explicar todas las novedades»).
   Datos: data/recorrido.json, que escribe recursos/video_tutor/novedades/armar_recorrido.py: cada diapositiva trae su audio (una pista corta), y cada línea
   dice cuándo empieza, qué pantalla se ve y qué parte se señala. Solo baja la diapositiva que toca y la siguiente. recorrido.html#cualva abre en ese tema.
   Si el audio no puede sonar (sin conexión, bloqueado), las líneas pasan solas con el mismo ritmo: nunca se queda parado. */
(function () {
  'use strict';
  var APP = document.getElementById('recorrido'); if (!APP) return;
  var D = null, i = 0, linea = -1, sonando = false, mudo = false, t0 = 0, base = 0, raf = 0, espera = 0, audio = new Audio(), pre = {}; audio.preload = 'auto';
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function url(p) { return (window.RECORRIDO_URL && window.RECORRIDO_URL(p)) || p; }
  function img(n) { return url('imagenes/recorrido/' + n + '.webp'); }
  function $(s) { return APP.querySelector(s); }
  var IC = { play: '<path d="M8 5.5v13l11-6.500z" fill="currentColor"/>', pausa: '<path d="M8.500 5.500v13M15.500 5.500v13"/>', ant: '<path d="M15 5l-7 7 7 7"/>', sig: '<path d="M9 5l7 7-7 7"/>', temas: '<path d="M5 7h14M5 12h14M5 17h14"/>', cerrar: '<path d="M6 6l12 12M18 6L6 18"/>' };
  function ico(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }

  function armar() {
    APP.innerHTML = '<div class="rc-barras">' + D.slides.map(function () { return '<i><b></b></i>'; }).join('') + '</div>' +
      '<div class="rc-top"><div class="rc-tit"><span class="rc-para"></span><h1 aria-live="polite"></h1></div><button type="button" class="rc-ico" data-c="temas" aria-label="Ver los temas">' + ico('temas') + '</button><a class="rc-ico" data-c="salir" href="contenido.html" aria-label="Cerrar">' + ico('cerrar') + '</a></div>' +
      '<div class="rc-pant"><div class="rc-marco"><img alt=""><img alt=""><div class="rc-foco"></div><div class="rc-sitio" hidden>www.piensaengujarati.com</div></div></div>' +
      '<div class="rc-dice"><span class="rc-quien" aria-hidden="true"></span><p class="rc-txt"></p></div>' +
      '<div class="rc-ctl"><button type="button" class="rc-ico" data-c="ant" aria-label="Anterior">' + ico('ant') + '</button><button type="button" class="rc-ico rc-play" data-c="play" aria-label="Pausa">' + ico('pausa') + '</button><button type="button" class="rc-ico" data-c="sig" aria-label="Siguiente">' + ico('sig') + '</button><a class="rc-abrir" hidden></a></div>' +
      '<div class="rc-empezar"><h2>✨ ' + E(D.titulo) + '</h2><p>' + D.slides.length + ' temas en ' + Math.round(D.slides.reduce(function (a, s) { return a + s.dur; }, 0) / 60) + ' minutos, con voz. Va mucho más allá de aprender a leer.</p><button type="button" data-c="empezar">▶ Empezar</button></div>' +
      '<div class="rc-temas" hidden><header><h2>Temas</h2><button type="button" class="rc-ico" data-c="temas" aria-label="Cerrar la lista">' + ico('cerrar') + '</button></header><ol>' + D.slides.map(function (s, k) { var g = s.para && (!k || D.slides[k - 1].para !== s.para) ? '<li class="rc-gr">' + E(s.para) + '</li>' : ''; return g + '<li data-k="' + k + '"><button type="button" data-ir="' + k + '"><span>' + (k + 1) + '</span>' + E(s.t) + '</button></li>'; }).join('') + '</ol></div>';
  }
  function precargar(k) { var s = D.slides[k]; if (!s || pre[k]) return; pre[k] = 1; s.lineas.forEach(function (l) { (new Image()).src = img(l.img); }); try { fetch(url(s.audio)).catch(function () {}); } catch (e) {} }
  function pantalla(n) {
    var a = $('.rc-marco img.on'), u = img(n); if (a && a.getAttribute('src') === u) return;
    var b = APP.querySelectorAll('.rc-marco img')[a === APP.querySelectorAll('.rc-marco img')[0] ? 1 : 0];
    function listo() { b.classList.add('on'); if (a) a.classList.remove('on'); }
    b.onload = listo; b.src = u; if (b.complete && b.naturalWidth) listo();
  }
  function decir(k) {
    var s = D.slides[i], l = s.lineas[k]; if (!l || k === linea) return; linea = k;
    var q = $('.rc-quien'), t = $('.rc-txt'), f = $('.rc-foco'); q.className = 'rc-quien ' + l.q; q.textContent = l.q === 'G' ? '♪' : l.q === 'L' ? 'L' : 'T'; q.title = l.q === 'L' ? 'Lucía' : l.q === 'T' ? 'Tomás' : '';
    t.className = 'rc-txt' + (l.q === 'G' ? ' gu' : ''); t.textContent = l.t; if (l.q === 'G') t.lang = 'gu'; else t.removeAttribute('lang');
    if (l.q === 'G' && window.Romanizar) { var r = document.createElement('span'); r.className = 'rc-suena'; r.lang = 'gu-Latn'; r.textContent = '(suena como: ' + Romanizar(l.t) + ')'; t.appendChild(r); }   // 27-dic: todo el gujarati dice cómo suena
    if (s.credito && l.q === 'G') { var c = document.createElement('span'); c.className = 'rc-cred'; c.lang = 'es'; c.textContent = s.credito; t.appendChild(c); }
    f.classList.remove('on'); pantalla(l.img);
    if (l.foco) setTimeout(function () { if (linea !== k || D.slides[i] !== s) return; var x = Math.max(1, l.foco[0]), y = Math.max(1, l.foco[1]); f.style.left = x + '%'; f.style.top = y + '%'; f.style.width = Math.min(l.foco[2], 99 - x) + '%'; f.style.height = Math.min(l.foco[3], 99 - y) + '%'; f.classList.add('on'); }, 260);
    $('.rc-sitio').hidden = !/piensaengujarati\.com/.test(l.t) && !(s.id === 'cierre' && l.q === 'G');
  }
  function ahora() { return mudo ? base + (sonando ? (performance.now() - t0) / 1000 : 0) : audio.currentTime; }
  function vuelta() {
    cancelAnimationFrame(raf); if (!D) return; var s = D.slides[i], t = ahora(), k = 0;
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
    if (k < 0 || k >= D.slides.length) return; clearTimeout(espera); audio.pause(); i = k; linea = -1; mudo = false; base = 0; var s = D.slides[i];
    $('.rc-top h1').textContent = s.t; $('.rc-para').textContent = s.para || ''; $('.rc-para').hidden = !s.para; APP.querySelectorAll('.rc-barras b').forEach(function (b, j) { b.style.width = j < i ? '100%' : '0'; });
    var a = $('.rc-abrir'); a.hidden = !s.abrir; if (s.abrir) { a.textContent = s.abrir.t; a.href = s.abrir.h; a.target = /^https?:/.test(s.abrir.h) ? '_blank' : ''; a.rel = 'noopener'; }
    APP.querySelectorAll('.rc-temas li').forEach(function (l) { l.classList.toggle('va', l.dataset.k === String(i)); });
    $('[data-c=ant]').style.opacity = i ? 1 : .35; $('[data-c=sig]').style.opacity = i < D.slides.length - 1 ? 1 : .35;
    audio.src = url(s.audio); decir(0); precargar(i); if (sonar) tocar(); else { sonando = false; boton(); } setTimeout(function () { precargar(i + 1); }, 900);
    if (i === D.slides.length - 1 || s.id === D.visto) try { if (s.id !== D.visto) localStorage.setItem('recorrido_visto', String(D.v)); if (+(localStorage.getItem('novedades_vista') || 0) < D.v) localStorage.setItem('novedades_vista', String(D.v)); } catch (e) {}
    if (APP.dispatchEvent) APP.dispatchEvent(new CustomEvent('diapositiva', { detail: { i: i, id: s.id } }));
  }
  function fin() { sonando = false; if (i < D.slides.length - 1) { boton(); espera = setTimeout(function () { ir(i + 1, true); }, 350); } else { base = 0; boton(); } }
  audio.addEventListener('ended', fin); audio.addEventListener('error', function () { if (audio.getAttribute('src')) sinAudio(); });
  function empezar(k) { $('.rc-empezar').hidden = true; ir(k, true); }

  APP.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-c],[data-ir]'); if (!b) { if (ev.target.closest('.rc-marco')) { if (sonando) parar(); else tocar(); } return; }
    if (b.dataset.ir) { $('.rc-temas').hidden = true; return empezar(+b.dataset.ir); }
    var c = b.dataset.c; if (c === 'empezar') empezar(i); else if (c === 'play') { if (sonando) parar(); else if (!mudo && audio.ended) ir(i, true); else tocar(); }
    else if (c === 'ant') { if (ahora() > 3 || !i) ir(i, true); else ir(i - 1, true); } else if (c === 'sig') ir(i + 1, true);
    else if (c === 'temas') { var t = $('.rc-temas'); if (t.hidden) { parar(); t.hidden = false; var v = t.querySelector('.va'); if (v) v.scrollIntoView({ block: 'center' }); } else t.hidden = true; }
  });
  var x0 = null, y0 = 0; APP.addEventListener('touchstart', function (e) { x0 = e.target.closest('.rc-temas,.rc-empezar') ? null : e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  APP.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(i + (dx < 0 ? 1 : -1), true); }, { passive: true });
  document.addEventListener('keydown', function (e) { if (!D || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !$('.rc-empezar').hidden) return; if (e.key === 'ArrowRight') ir(i + 1, true); else if (e.key === 'ArrowLeft') ir(i - 1, true); else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); if (sonando) parar(); else tocar(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden && sonando) parar(); });
  window.Recorrido = { ir: function (k) { empezar(k); }, parar: parar };

  function listo(d) {
    D = d; armar(); var h = location.hash.slice(1), k = D.slides.findIndex(function (s) { return s.id === h; }); if (h === 'traductor') k = D.slides.findIndex(function (s) { return s.id === 'trad1'; });
    ir(k > 0 && !window.RECORRIDO ? k : 0, false);
    if (i) { $('.rc-empezar h2').textContent = '✨ ' + D.slides[i].t; $('.rc-empezar p').textContent = 'Con voz. Empieza aquí, y después sigue lo demás.'; }   // entró directo a un tema (el aviso del menú)
  }
  if (window.RECORRIDO) listo(window.RECORRIDO);
  else fetch('data/recorrido.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(listo).catch(function () { APP.innerHTML = '<p class="rc-carga">No se pudo cargar. Revisa tu conexión y vuelve a intentarlo.</p>'; });
})();
