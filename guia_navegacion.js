(function(){
  var _lec    = new URLSearchParams(location.search).get('leccion') || '1.1.1';
  var _partes = _lec.split('.');
  var _folder = _lec.replace(/\./g, '_');   // "1.1.1" → "1_1_1"

  /* ── Links de navegación ── */
  document.getElementById('link-consonantes').href = 'leccion_letra.html?leccion=' + _lec;
  document.getElementById('link-vocales').href     = 'leccion_vocal.html?leccion='  + _lec;
  document.getElementById('link-palabras').href    = 'leccion_palabra_intro.html?leccion=' + _lec;

  document.getElementById('link-juego-a').href = 'juego.html?leccion=' + _lec;

  document.getElementById('link-practica').href =
    'practica.html?modulo=' + _partes[0] + '.' + _partes[1] + '&leccion=' + _partes[2];

  document.getElementById('link-aprende').href = 'aprende.html?leccion='  + _lec;
  document.getElementById('link-compone').href = 'compone.html?leccion='  + _lec;
  document.getElementById('link-reto').href    = 'reto.html?leccion='     + _lec;
  document.getElementById('link-pensar').href  = 'piensa.html?leccion='    + _lec;
  document.getElementById('link-generar').href = 'generador.html?leccion=' + _lec;
  document.getElementById('link-lectura').href = 'lectura.html?leccion=' + _lec;
  document.getElementById('link-dialogo').href = 'video.html?leccion='    + _lec
                                               + '&next=video_interactivo.html&modo=desafio';

  /* ── Visibilidad controlada por JSON ── */
  var SECCIONES = {
    'tema-alfabeto': ['link-consonantes', 'link-vocales', 'link-palabras'],
    'tema-juegos':   ['link-juego-a'],
    'tema-practica': ['link-practica'],
    'tema-pensar':   ['link-aprende', 'link-compone', 'link-lectura', 'link-reto', 'link-pensar', 'link-generar', 'link-dialogo']
  };

  var JSON_URL = 'data/' + _folder + '/guia_navegacion_' + _folder + '.json';

  fetch(JSON_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); })
    .then(function(data){
      if(data.iconos){
        var mapaIconos = {
          'icon-alfabeto': data.iconos.alfabeto,
          'icon-juegos':   data.iconos.juegos,
          'icon-practica': data.iconos.practica,
          'icon-pensar':   data.iconos.pensar
        };
        Object.keys(mapaIconos).forEach(function(id){
          var src = mapaIconos[id];
          var el  = document.getElementById(id);
          if(el && src){
            el.innerHTML = '<img src="' + src + '" alt="" class="card-icon-img">';
          }
        });
      }

      var botones = data.botones || {};
      Object.keys(SECCIONES).forEach(function(claseSeccion){
        var ids       = SECCIONES[claseSeccion];
        var seccionEl = document.querySelector('.' + claseSeccion);
        var algunoVisible = false;
        ids.forEach(function(id){
          var visible = botones[id] === true;
          var el = document.getElementById(id);
          if(el) el.style.display = visible ? '' : 'none';
          if(visible) algunoVisible = true;
        });
        if(seccionEl) seccionEl.style.display = algunoVisible ? '' : 'none';
      });

      // X.X.R (Claude, 20-nov-2026): enlaces propios de la lección
      if(data.enlaces && data.enlaces.length){
        var sec = document.createElement('section');
        sec.className = 'guia-card tema-pensar rep-enlaces';
        sec.innerHTML = '<div class="card-icon">🧩</div><h2>' + (data.enlaces_titulo || 'Repaso') + '</h2><div class="card-links">' +
          data.enlaces.map(function(e){ return '<a class="link-item" href="' + e.href + '">' + e.texto + '</a>'; }).join('') + '</div>';
        var cont = document.querySelector('.guia-container');
        if(cont) cont.insertBefore(sec, cont.firstChild);
      }
      vocesReales();
    })
    .catch(function(){
      // Sin JSON de visibilidad → todos los botones y secciones visibles por defecto
      vocesReales();
    });

  /* ── «🎧 Voces reales» (Claude, 21-dic-2026, entrega 6): solo si la lección tiene (data/real/clips.json). Se llama cuando ya está
     armado el mapa: en un repaso (X.X.R, sin «Pensar en Gujarati») va dentro de su tarjeta de enlaces (versión 123) ── */
  function marcas(){   // 26-dic-2026: ✓ en cada actividad hecha y una línea arriba con la cuenta
    var P = window.Progreso, cont = document.querySelector('.guia-container'); if(!P || !cont) return;
    P.pintar(cont, _lec);
    var c = P.cuenta(cont, _lec), el = document.getElementById('pg-linea');
    if(!P.completa(_lec) && !c.hechas){ if(el) el.remove(); return; }
    if(!el){ el = document.createElement('div'); el.id = 'pg-linea'; el.className = 'pg-linea'; cont.parentNode.insertBefore(el, cont); }
    el.textContent = (P.completa(_lec) ? '✔ Terminaste esta lección' : 'Vas avanzando') + (c.hechas ? ' · ' + c.hechas + ' de ' + c.total + ' actividades ✓' : '');
  }
  setTimeout(marcas, 0); window.addEventListener('pageshow', marcas);
  /* «Aquí vas»: la parte donde quedó */
  function aquiVas(){
    var P = window.Progreso, g = P && P.lugar(_lec), c = g && P.partes(g.url); c = c && c.clave.replace(/^juego:.*/, 'juego:a'); if(!c) return;
    document.querySelectorAll('.guia-container .link-item').forEach(function(a){ var p = P.partes(a.getAttribute('href') || ''); a.classList.toggle('gn-aqui', !!p && p.clave === c); });
  }
  setTimeout(aquiVas, 0);
  /* Saltar a la otra lección (27-dic-2026): estaba pegado a «Siguiente» en cada letra, y un toque equivocado sacaba de la lección. Aquí, y con una pregunta antes */
  fetch('data/' + _folder + '/leccion_letra_' + _folder + '.json').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    var u = d && d.siguiente_leccion, m = u && u.match(/leccion=([\d.]+R?)/), b = document.getElementById('saltar-leccion'); if(!m || !b) return;
    var n = /R$/.test(m[1]) ? 'al repaso del módulo ' + m[1].replace(/\.R$/, '') : 'a la lección ' + m[1];
    b.textContent = '⏭ Saltar ' + n; b.hidden = false;
    b.onclick = function(){
      if(window.Progreso && Progreso.completa(_lec)){ location.href = u; return; }
      var c = document.createElement('div'); c.className = 'gn-pregunta'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true');
      c.innerHTML = '<div><h3></h3><p>Todavía no terminas esta. Puedes volver cuando quieras: lo que hiciste queda guardado.</p><button type="button">Quedarme en esta</button><button type="button">Sí, saltar</button></div>';
      c.querySelector('h3').textContent = '¿Saltar ' + n + '?'; var x = c.querySelectorAll('button'); x[0].onclick = function(){ c.remove(); }; x[1].onclick = function(){ location.href = u; }; document.body.appendChild(c); x[0].focus({ preventScroll: true });
    };
  }).catch(function(){});
  function novedades(){   // «✨ Lo nuevo en esta lección», para quien ya la estudió; cada línea se va al abrirla
    var N = window.Novedades, cont = document.querySelector('.guia-container'), viejo = document.getElementById('nv-mapa'); if(!N || !cont) return;
    N.cargar().then(function(){
      var xs = N.toca(_lec) ? N.de(_lec) : []; if(viejo) viejo.remove(); if(!xs.length) return;
      var s = document.createElement('section'); s.id = 'nv-mapa'; s.className = 'guia-card'; s.style.borderTopColor = '#D9A441';
      s.innerHTML = '<h2>✨ Lo nuevo en esta lección</h2><div class="card-links">' + xs.map(function(x){ return '<a class="link-item" data-nov="' + x.id + '" href="' + x.h + '">' + x.i + ' ' + x.q + '</a>'; }).join('') + '</div>';
      cont.insertBefore(s, cont.firstChild);
    }).catch(function(){});
  }
  novedades(); window.addEventListener('pageshow', function(e){ if(e.persisted) novedades(); });
  /* El video de jw.org y la canción vivían solo dentro del Reto: aquí también (26-dic-2026) */
  fetch('data/' + _folder + '/reto_clase_' + _folder + '.json').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    var caja = document.querySelector('.tema-pensar:not(.rep-enlaces) .card-links'); if(!d || !caja) return;
    [['video_jw', '🎬 Video en gujarati'], ['cantar_jw', '<svg width="20" height="20" style="vertical-align:-4px" viewBox="0 0 48 48" aria-hidden="true"><path fill="#e08a12" d="M17.4 12.6 43 6v25.6h-4.6V16L22 20.3v18h-4.6z"/><path fill="#ffc83d" d="M17.4 10.4 43 3.8v25.6h-3.6V13.2L21 18v18.3h-3.6z"/><g fill="#e08a12"><ellipse cx="14" cy="39" rx="8.4" ry="6.4" transform="rotate(-20 14 39)"/><ellipse cx="35.4" cy="33" rx="8.4" ry="6.4" transform="rotate(-20 35.4 33)"/></g><g fill="#ffc83d"><ellipse cx="13.8" cy="37.4" rx="7.8" ry="5.8" transform="rotate(-20 13.8 37.4)"/><ellipse cx="35.2" cy="31.4" rx="7.8" ry="5.8" transform="rotate(-20 35.2 31.4)"/></g><g fill="#fff0b8"><ellipse cx="11.6" cy="35.8" rx="2.9" ry="1.7" transform="rotate(-25 11.6 35.8)"/><ellipse cx="33" cy="29.8" rx="2.9" ry="1.7" transform="rotate(-25 33 29.8)"/><path d="M19.6 12.3 40.6 6.9v1.8L19.6 14.1z"/></g></svg> Canta y lee']].forEach(function(x){
      if(!d[x[0]]) return; var a = document.createElement('a'); a.className = 'link-item'; a.href = x[0] + '.html?leccion=' + _lec; a.innerHTML = x[1]; caja.appendChild(a);
    }); marcas();
  }).catch(function(){});
  function vocesReales(){
    marcas();
    fetch('data/real/clips.json', { cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        var ids = d && d.lecciones && d.lecciones[_lec];
        if(!ids || !ids.length) return;
        var href = 'real.html?leccion=' + _lec, rep = document.querySelector('.rep-enlaces .card-links');
        if(rep){ var a = document.createElement('a'); a.className = 'link-item'; a.href = href; a.textContent = '🎧 Voces reales'; rep.appendChild(a); return; }
        var el = document.getElementById('link-real');
        if(el){ el.href = href; el.style.display = ''; marcas(); }
      })
      .catch(function(){});
  }
})();
