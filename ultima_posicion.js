/* ultima_posicion.js — el progreso del alumno, en un solo lugar.
   27-nov-2026: recordaba la última pantalla de lección, para «▶ Continuar».
   26-dic-2026 (Claude, versión 139): los alumnos decían que al actualizar una lección «se pierde el progreso». No se borraba
   nada: la app no lo MOSTRABA. Desde hoy guarda por lección dónde iba y qué actividades terminó, y todas las pantallas
   lo leen de aquí (menú, lista del módulo, cargador, mapa y «Practicar»).

   localStorage:
     ultima_posicion     { leccion, url, pagina, t }                       la última pantalla de todas (igual que antes)
     progreso_lecciones  { "1.2.2": { u, p, t, h:{clave:fecha}, s:{clave:segundos} } }   dónde iba y qué hizo en CADA lección
     leccion_1_2_2       'completada'                                      lo escribe leccion_fin.js (igual que antes)
   La «lección» 'rec' de progreso_lecciones guarda los recursos ya estudiados (clases maestras, diálogos, frases…).
   En h: una fecha = lo hizo en la app; 1 = lo marcó él en «Lo que ya estudié» (guia.html · ya_estudie.js).

   Una actividad queda «hecha» de dos maneras:
     · las que tienen final (reto, piensa, aprende, juego, diálogo…): su motor llama a Progreso.hecho() al llegar al final;
     · las que no (letras, notas, genera, práctica…): después de SEG segundos de uso real (pantalla a la vista y toques). */
(function () {
  var CLAVE = 'progreso_lecciones', SEG = 60;
  var CON_FIN = ['juego', 'aprende', 'compone', 'reto', 'reto_flash', 'piensa', 'lectura', 'dictado', 'backwards', 'video_interactivo', 'real', 'video'];
  var DE_PASO = ['vuelven', 'firme', 'leccion_intro', 'guia_navegacion', 'leccion_pensarEnGUJ', 'leccion_fin', 'leccion_palabra_intro', 'leccion_palabra_fin'];
  var NOMBRE = { leccion_intro: 'Inicio', video: 'Video', leccion_letra: 'Consonantes', leccion_vocal: 'Vocales', leccion_plana: 'Escritura',
    leccion_palabra_intro: 'Palabras', leccion_palabra: 'Palabras', leccion_palabra_fin: 'Palabras', leccion_notas: 'La idea de hoy', vuelven: 'Vuelven', firme: '¿Firme?',
    leccion_pensarEnGUJ: 'Practicar', leccion_fin: 'Final de la lección', juego: 'Juego', practica: 'Práctica', aprende: 'Aprende las palabras',
    compone: 'Crea oraciones', reto: 'Reto', reto_flash: 'Reto relámpago', piensa: 'Piensa', generador: 'Genera oraciones', lectura: 'Lectura guiada',
    video_interactivo: 'Diálogo', video_jw: 'Video', repaso: 'Repaso', guia_navegacion: 'Mapa de la lección', dictado: 'Dictado',
    backwards: 'Repetir por partes', cantar_jw: 'Canción', real: 'Voces reales' };

  function leer(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function todo() { return leer(CLAVE) || {}; }
  function valida(L) { return !!L && (L === 'rec' || /^\d+\.\d+\.(\d+|R)$/.test(L)); }
  function esRec(c) { return /^(transforma|dialogos|frases|bloques|pfd|tarjetas):./.test(c); }

  /* La dirección de una pantalla → { leccion, pagina, clave }.  Dos enlaces a la misma actividad dan la misma clave. */
  function partes(url) {
    var u; try { u = new URL(url, location.href); } catch (e) { return null; }
    var q = u.searchParams, pag = (u.pathname.split('/').pop() || '').replace(/\.html$/, ''), L = q.get('leccion'), m = q.get('modulo');
    if (m && L && L.indexOf('.') < 0) L = m + '.' + L;                       // practica.html?modulo=1.2&leccion=2
    var c = pag;
    if (pag === 'video' && q.get('next') === 'video_interactivo.html') c = 'video_interactivo';   // el video es la puerta del diálogo
    if (pag === 'leccion_palabra_intro' || pag === 'leccion_palabra_fin') c = 'leccion_palabra';
    if (pag === 'leccion_plana') c = 'leccion_letra';
    if (pag === 'juego') c = 'juego:' + (q.get('fase') || 'a');
    if (pag === 'reto_flash') c = 'reto_flash:' + (q.get('json') || '');
    if (pag === 'repaso' && u.hash === '#dialogo') c = 'repaso:dialogo';
    if (pag === 'transforma') c = 'transforma:' + (q.get('clase') || '');
    if (pag === 'dialogos' && u.hash.length > 1) c = 'dialogos:' + u.hash.slice(1).split('/')[0];
    if (/^frases_/.test(pag) && q.get('set')) c = 'frases:' + q.get('set');
    return { leccion: valida(L) && L !== 'rec' ? L : null, pagina: pag, clave: c, rel: pag + '.html' + u.search + u.hash };
  }

  var P = window.Progreso = {
    nombre: function (pag) { return NOMBRE[pag] || 'Donde quedaste'; },
    partes: partes,
    completa: function (L) { try { return localStorage.getItem('leccion_' + String(L).replace(/\./g, '_')) === 'completada'; } catch (e) { return false; } },
    /* Dónde iba en ESTA lección. Sirve también para quien venía de antes de la 139 (solo tenía la última pantalla de todas). */
    lugar: function (L) {
      var x = todo()[L];
      if (x && x.u) return { url: x.u, pagina: x.p, t: x.t };
      var a = leer('ultima_posicion');
      return a && a.leccion === L && a.url ? { url: a.url, pagina: a.pagina, t: a.t } : null;
    },
    /* ¿Vale la pena ofrecer «seguir»? No si solo llegó a la puerta (video de entrada o inicio). */
    empezada: function (L) { var g = P.lugar(L); return !!g && ['leccion_intro', 'guia_navegacion'].indexOf(g.pagina) < 0 && !(g.pagina === 'video' && /modo=intro/.test(g.url)); },
    hizo: function (L, clave) {
      if (esRec(clave)) L = 'rec';
      if (clave === 'real') { try { if (localStorage.getItem('real_hecha_' + String(L).replace(/\./g, '_')) === '1') return true; } catch (e) {} }
      var x = todo()[L]; return !!(x && x.h && x.h[clave]);
    },
    /* La llama el motor al llegar al final de su actividad. */
    hecho: function (clave, L) {
      var yo = partes(location.href); if (!yo) return;
      clave = clave || yo.clave; L = esRec(clave) ? 'rec' : L || yo.leccion; if (!valida(L)) return;
      var d = todo(), x = d[L] = d[L] || {}; x.h = x.h || {};
      if (x.h[clave] > 1) return;
      x.h[clave] = Date.now(); if (x.s) delete x.s[clave];
      guardar(CLAVE, d);
    },
    /* ── Lo que marca el alumno en «Lo que ya estudié» (guia.html) ── */
    PASOS: [   // el orden real de una lección; la clave puede agrupar varias
      { id: 'leccion_letra', n: 'Consonantes', url: 'leccion_letra.html?leccion=', boton: 'link-consonantes' },
      { id: 'leccion_vocal', n: 'Vocales', url: 'leccion_vocal.html?leccion=', boton: 'link-vocales' },
      { id: 'leccion_palabra', n: 'Palabras', url: 'leccion_palabra_intro.html?leccion=', boton: 'link-palabras' },
      { id: 'juego:a', mas: ['juego:b', 'juego:c'], n: 'Juegos', url: 'juego.html?leccion=', boton: 'link-juego-a' },
      { id: 'leccion_notas', n: 'La idea de hoy', url: 'leccion_notas.html?leccion=' },
      { id: 'aprende', n: 'Aprende las palabras', url: 'aprende.html?leccion=', boton: 'link-aprende' },
      { id: 'compone', n: 'Crea oraciones', url: 'compone.html?leccion=', boton: 'link-compone' },
      { id: 'lectura', n: 'Lectura guiada', url: 'lectura.html?leccion=', boton: 'link-lectura' },
      { id: 'reto', n: 'Reto', url: 'reto.html?leccion=', boton: 'link-reto' },
      { id: 'piensa', n: 'Piensa', url: 'piensa.html?leccion=', boton: 'link-pensar' },
      { id: 'generador', n: 'Genera oraciones', url: 'generador.html?leccion=', boton: 'link-generar' },
      { id: 'video_interactivo', n: 'Diálogo', url: 'video.html?next=video_interactivo.html&modo=desafio&leccion=', boton: 'link-dialogo' }],
    PASOS_R: [   // los repasos (X.X.R)
      { id: 'video', n: 'Diálogo con escenas', url: 'video.html?leccion=' },
      { id: 'repaso', n: 'Palabra → frase', url: 'repaso.html?leccion=' },
      { id: 'repaso:dialogo', n: 'Tu turno', url: 'repaso.html?leccion=', hash: '#dialogo' }],
    pasos: function (L) { return /R$/.test(L) ? P.PASOS_R : P.PASOS; },
    /* Terminada sí/no. Solo se «desmarca» lo que pide el alumno. */
    terminar: function (L, si) {
      var k = 'leccion_' + L.replace(/\./g, '_');
      try { if (si) localStorage.setItem(k, 'completada'); else localStorage.removeItem(k); return true; } catch (e) { return false; }
    },
    /* «Voy por…»: lo anterior queda hecho y «Continuar» lo lleva ahí. idPaso null = sin empezar. */
    ponerLugar: function (L, idPaso) {
      var d = todo(), x = d[L] = d[L] || {}, lista = P.pasos(L), i = lista.map(function (s) { return s.id; }).indexOf(idPaso); x.h = x.h || {};
      Object.keys(x.h).forEach(function (c) { if (x.h[c] === 1) delete x.h[c]; });      // lo que había marcado a mano se vuelve a calcular
      if (i < 0) { delete x.u; delete x.p; var a = leer('ultima_posicion'); if (a && a.leccion === L) { try { localStorage.removeItem('ultima_posicion'); } catch (e) {} } return guardar(CLAVE, d); }
      lista.slice(0, i).forEach(function (s) { [s.id].concat(s.mas || []).forEach(function (c) { if (!x.h[c]) x.h[c] = 1; }); });
      x.u = lista[i].url + L + (lista[i].hash || ''); x.p = partes(x.u).pagina === 'video' && !/R$/.test(L) ? 'video_interactivo' : partes(x.u).pagina; x.t = Date.now();
      guardar('ultima_posicion', { leccion: L, url: x.u, pagina: x.p, t: x.t });
      return guardar(CLAVE, d);
    },
    marcarRecurso: function (clave, si) {
      var d = todo(), x = d.rec = d.rec || {}; x.h = x.h || {};
      if (si) x.h[clave] = x.h[clave] || 1; else delete x.h[clave];
      return guardar(CLAVE, d);
    },
    /* Pone ✓ en los enlaces de actividades ya hechas. */
    pintar: function (raiz, L) {
      css();
      Array.prototype.forEach.call((raiz || document).querySelectorAll('a[href]'), function (a) {
        var h = a.getAttribute('href'); if (!h || h === '#' || /^javascript/.test(h) || a.hasAttribute('data-nov')) return;   // data-nov: es una novedad, no la actividad
        var p = partes(h); if (!p) return;
        var si = P.hizo(p.leccion || L, p.clave);
        a.classList.toggle('pg-hecha', si);
        if (si) a.setAttribute('title', 'Ya lo hiciste');
      });
    },
    /* «Hiciste 5 de 8 actividades» a partir de los enlaces visibles. */
    cuenta: function (raiz, L) {
      var n = 0, si = 0, ya = {};
      Array.prototype.forEach.call(raiz.querySelectorAll('a[href]'), function (a) {
        if (a.hasAttribute('data-nov') || a.style.display === 'none' || (a.closest('section') && a.closest('section').style.display === 'none')) return;
        var p = partes(a.getAttribute('href') || ''); if (!p || DE_PASO.indexOf(p.pagina) >= 0 && p.clave === p.pagina || ya[p.clave]) return;
        if (a.getAttribute('href') === '#') return;
        ya[p.clave] = 1; n++; if (P.hizo(p.leccion || L, p.clave)) si++;
      });
      return { hechas: si, total: n };
    }
  };

  function css() {
    if (document.getElementById('pg-css')) return;
    var s = document.createElement('style'); s.id = 'pg-css';
    s.textContent = 'a.pg-hecha{position:relative}a.pg-hecha::after{content:"✓";position:absolute;top:-7px;right:-7px;width:24px;height:24px;border-radius:50%;background:#2F8F4E;color:#fff;' +
      'font:700 14px/24px "Source Sans 3",sans-serif;text-align:center;box-shadow:0 0 0 2px #fff;pointer-events:none}' +
      '.pg-linea{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px auto 0;padding:8px 16px;border-radius:50px;background:#E4F3E8;color:#1F5C33;font-weight:600;font-size:.98rem;width:fit-content;max-width:100%;box-sizing:border-box}';
    document.head.appendChild(s);
  }
  P.css = css;

  /* ── A partir de aquí: anotar esta pantalla (solo si es de una lección) ── */
  function anotar() {
    var yo = partes(location.href);
    if (!yo || !yo.leccion || /^leccion_loader/.test(yo.pagina) || /[?&]volver=1/.test(location.search)) return null;   // el cargador no es un lugar para volver; repasar una nota un momento, tampoco
    var t = Date.now();
    var antes = yo.pagina === 'guia_navegacion' && P.empezada(yo.leccion) ? P.lugar(yo.leccion) : null;   // abrir el mapa no cambia dónde iba
    guardar('ultima_posicion', { leccion: yo.leccion, url: antes ? antes.url : yo.rel, pagina: antes ? antes.pagina : yo.pagina, t: t });
    if (yo.pagina !== 'guia_navegacion' && !(yo.pagina === 'video' && /modo=intro/.test(yo.rel))) {   // mirar el mapa o volver a ver la entrada no borra dónde iba
      var d = todo(), x = d[yo.leccion] = d[yo.leccion] || {};
      if (yo.pagina !== 'leccion_intro' || !x.u) { x.u = yo.rel; x.p = yo.pagina; }
      x.t = t; guardar(CLAVE, d);
    }
    return yo;
  }
  var yo = anotar(); window.addEventListener('hashchange', anotar);
  if (!yo) { yo = partes(location.href); if (!yo || !/^(transforma|dialogos|frases_.+)$/.test(yo.pagina)) return; yo.leccion = 'rec'; }   // un recurso

  /* Que el teléfono no desaloje lo guardado (en iPhone solo se concede con la app en la pantalla de inicio). */
  try {
    if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent) && !sessionStorage.getItem('persist_pedido')) {
      sessionStorage.setItem('persist_pedido', '1'); navigator.storage.persist().catch(function () {});
    }
  } catch (e) {}

  if (CON_FIN.indexOf(yo.pagina) >= 0 || DE_PASO.indexOf(yo.pagina) >= 0 && yo.clave === yo.pagina) return;
  var toques = 0, seg = 0;
  function acumular() {
    if (!seg) return;
    var d = todo(), x = d[yo.leccion] = d[yo.leccion] || {}; x.h = x.h || {}; x.s = x.s || {};
    var c = (partes(location.href) || yo).clave; if (yo.leccion === 'rec' && !esRec(c)) { seg = 0; return; }   // la lista no cuenta
    if (!x.h[c]) { x.s[c] = (x.s[c] || 0) + seg; if (x.s[c] >= (/_jw$/.test(yo.pagina) ? 20 : SEG)) { x.h[c] = Date.now(); delete x.s[c]; } guardar(CLAVE, d); }
    seg = 0;
  }
  window.addEventListener('pointerdown', function () { toques++; }, { passive: true });
  setInterval(function () { if (!document.hidden && (toques || /_jw$/.test(yo.pagina))) { seg++; if (seg >= 10) acumular(); } }, 1000);
  window.addEventListener('hashchange', function () { seg = 0; });
  window.addEventListener('pagehide', acumular); document.addEventListener('visibilitychange', function () { if (document.hidden) acumular(); });
})();
