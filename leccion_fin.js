const BASE        = '.';

const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const JSON_URL    = 'data/' + _leccion + '/leccion_fin_' + _leccion + '.json';
const _soloVer    = _params.get('volver') === '1';   // abrió esta pantalla desde Novedades: no da la lección por terminada ni celebra (29-dic-2026)

document.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + _leccionRaw;

/* ── Kahevat (refrán) de la lección ──
   data.kahevat = { gujarati, literal, significa, equivalente, cuando, imagen, imagen_alt,
                    audio_m, audio_h, conocidas }   ("conocidas": letras vistas hasta esta lección) */
function separarGrafemas(texto){
  if(window.Intl && Intl.Segmenter){
    return Array.from(new Intl.Segmenter('gu', { granularity: 'grapheme' }).segment(texto), function(s){ return s.segment; });
  }
  var res = [];                                     // respaldo: une matras y signos a la letra anterior
  Array.from(texto).forEach(function(ch){
    if(/[\u0A81-\u0A83\u0ABC\u0ABE-\u0ACD]/.test(ch) && res.length) res[res.length - 1] += ch;
    else res.push(ch);
  });
  return res;
}
function mostrarKahevat(k){
  var caja = document.getElementById('kahevat-box');
  if(!k || !k.gujarati){ return; }
  if(k.imagen){                                     // el dibujo del refrán (29-dic-2026). Se ve en línea y no se guarda: sin internet, la caja sale sin él
    var im = document.getElementById('kahevat-img');
    im.onerror = function(){ im.remove(); };
    im.alt = k.imagen_alt || ''; im.hidden = false; im.src = k.imagen;
  }
  var conocidas = k.conocidas || '';
  var cont = document.getElementById('kahevat-gu');
  var total = 0, sabe = 0;
  separarGrafemas(k.gujarati).forEach(function(g){
    var span = document.createElement('span');
    span.textContent = g;
    if(/[\u0A80-\u0AFF]/.test(g)){
      total++;
      var ok = Array.from(g).every(function(ch){ return conocidas.indexOf(ch) !== -1; });
      if(ok){ sabe++; }
      span.className = ok ? 'kv-conocida' : 'kv-nueva';
    }
    cont.appendChild(span);
  });
  document.getElementById('kahevat-gu-simple').textContent = k.gujarati;   // misma frase en letra de imprenta, por si la serif confunde
  var filas = [['Literalmente', k.literal], ['Significa', k.significa], ['En español decimos', k.equivalente], ['Cuándo usarlo', k.cuando]];
  var dl = document.getElementById('kahevat-sig');
  filas.forEach(function(f){
    if(!f[1]) return;
    var dt = document.createElement('dt'); dt.textContent = f[0];
    var dd = document.createElement('dd'); dd.textContent = f[1];
    dl.appendChild(dt); dl.appendChild(dd);
  });
  document.getElementById('kahevat-pista').textContent = sabe
    ? 'Las letras en color ya las sabes leer: ' + sabe + ' de ' + total + '.'
    : 'Todavía no conoces estas letras: escúchalo y repítelo. ¡En pocas lecciones lo leerás tú solo!';
  var player = document.getElementById('player');
  [['kahevat-m', k.audio_m], ['kahevat-h', k.audio_h]].forEach(function(b){
    var btn = document.getElementById(b[0]);
    if(!b[1]){ btn.style.display = 'none'; return; }
    btn.onclick = function(){
      player.src = b[1]; player.playbackRate = 1.0;
      player.play().catch(function(){});
    };
  });
  caja.hidden = false;
}

/* ── «🔓 Con esta lección ya puedes abrir…» (Claude, 21-dic-2026; DISENO_CONCEPTOS.md 5.3): lo que queda listo justo con
   esta lección (ya se lee y ya se explicó), de data/conceptos.json (campo «abre»). Hasta 3 y «y N cosas más». Si no carga, no sale. */
function mostrarAbre(){
  fetch('data/conceptos.json', { cache: 'no-store' })
    .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(c){
      var a = c.abre && c.abre[_leccionRaw];
      if(!a || !a.it || !a.it.length) return;
      var ico = { tema: '📚', clase: '🎛️', bloque: '🧱', par: '⚖️' }, lista = document.getElementById('abre-lista');
      a.it.slice(0, 3).forEach(function(x){
        var el = document.createElement('a'); el.className = 'abre-item'; el.href = x.href;
        var i = document.createElement('span'); i.className = 'abre-ico'; i.textContent = ico[x.tipo] || '🔓';
        var tx = document.createElement('div'); tx.className = 'tx';
        var t = document.createElement('div'); t.className = 'abre-tit' + (x.tipo === 'bloque' ? ' gu' : ''); t.textContent = x.tit;
        var p = document.createElement('div'); p.className = 'abre-por'; p.textContent = x.por === 'visto' ? 'acabas de verlo' : 'ya lo puedes leer';
        var n = document.createElement('span'); n.className = 'abre-n'; n.textContent = '→';
        tx.appendChild(t); tx.appendChild(p); el.appendChild(i); el.appendChild(tx); el.appendChild(n); lista.appendChild(el);
      });
      var mas = a.n - Math.min(3, a.it.length);
      if(mas > 0){ var m = document.getElementById('abre-mas'); m.textContent = 'y ' + mas + (mas === 1 ? ' cosa más' : ' cosas más') + ' → Recursos'; m.hidden = false; }
      document.getElementById('abre-box').hidden = false;
    })
    .catch(function(){});
}

/* ── El hilo «Ya puedo…» (Claude, 27-dic-2026, aprobado por Rubén): el título dice qué ya puede decir, y la caja de la próxima lección, qué aprenderá.
   Datos: data/hilo.json (hilo.js). Sin ellos, la pantalla queda como antes. */
function mostrarHilo(x, data){
  if(_leccionRaw === '1.4.R' && window.Hilo) document.getElementById('btn-listo').hidden = document.getElementById('btn-ya-puedo').hidden = false;   // entrega 5: al cerrar el nivel 1, una visita dicha sin mirar (firme.js)
  if(!x) return;
  document.body.classList.add('hl-claro');
  document.getElementById('btn-ya-puedo').hidden = false;
  document.getElementById('titulo').textContent = 'Ya puedes ' + x.pd;
  var d = document.getElementById('dices');
  if(x.dice){
    var c = Hilo.h('div', 'dices-frase');
    c.append(Hilo.h('div', 'dices-k', 'Y ya dices:'), Hilo.gu(x.dice, 'frase-gu'), Hilo.h('div', 'dices-es', x.es)); d.append(c);
  }
  if(!/Ya puedo/.test(data.resumen.texto_html || '')) d.append(Hilo.tira(x, true));   // el cierre de módulo ya trae su lista «Ya puedo…»
  d.hidden = !d.children.length;
  if(x.luego){
    var i = document.getElementById('proxima-idea');
    i.append(Hilo.h('b', '', Hilo.mayus(x.luego.p)), Hilo.gu(x.luego.f)); i.hidden = false;
  }
}

Promise.all([
  fetch(JSON_URL + '?t=' + Date.now(), { cache: 'no-store' }).then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); }),
  window.Hilo ? Hilo.cargar(_leccionRaw) : null
])
  .then(function(todo){
    var data = todo[0], hilo = todo[1];

    mostrarAbre();

    // Marcar lección como completada
    if(!_soloVer) try { localStorage.setItem('leccion_' + _leccion, 'completada'); } catch(e) {}

    // Sonido de triunfo
    if(!_soloVer) setTimeout(function(){
      var t = document.getElementById('triunfo');
      if(t){ t.volume = 0.7; t.play().catch(function(){}); }
    }, 350);

    document.getElementById('nav-anterior').onclick = function(){ history.back(); return false; };
    document.getElementById('nav-home').href    = 'contenido.html';
    document.getElementById('btn-repetir').href = 'leccion_intro.html?leccion=' + _leccionRaw;
    document.getElementById('nav-mapa').href    = 'guia_navegacion.html?leccion=' + _leccionRaw;

    // Efecto victoria (definido en efecto_victoria.js)
    // Sin sonido: #triunfo ya suena arriba; con data.sonido_victoria se solapaban dos audios de victoria
    if(!_soloVer) revisarVictoria(100, null, data.programa_efecto_victoria, _leccion);

    // Subtitle: usa clase .gu-inline en lugar de style= inline
    var r = data.resumen;
    if(r.texto_html) document.getElementById('subtitle').innerHTML = r.texto_html; else   // X.X.R (20-nov-2026)
    document.getElementById('subtitle').innerHTML =
      (hilo ? '¡Muy bien! ' : '') + 'Aprendiste <strong>' + r.consonantes + ' consonantes</strong>, ' +
      '<strong>' + r.vocales + (r.vocales === 1 ? ' vocal' : ' vocales') + '</strong> y ' +
      '<strong>' + r.palabras + ' palabras</strong> de verdad.' +
      (hilo ? '' : ' ¡Ya puedes preguntar <span class="gu-inline">' + r.frase_ejemplo + '</span>!');
    mostrarHilo(hilo, data);

    // Letras aprendidas
    var letrasCont = document.getElementById('letras-aprendidas');
    data.letras_aprendidas.forEach(function(l){
      var span       = document.createElement('span');
      span.className = 'gu';
      span.textContent = l;
      letrasCont.appendChild(span);
    });

    // Tabla de vocabulario
    var tabla = document.getElementById('tabla-aprendido');
    data.palabras_aprendidas.forEach(function(p){
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td class="gu-cell">'   + p.gujarati  + '</td>' +
        '<td class="mean-cell">' + p.significa + '</td>';
      tabla.appendChild(tr);
    });

    // Kahevat de la lección (antes de 'Próxima lección', que puede salir antes con return)
    mostrarKahevat(data.kahevat);
    if(_soloVer && location.hash === '#kahevat-box') setTimeout(function(){ document.getElementById('kahevat-box').scrollIntoView(); }, 80);

    // Próxima lección
    var prox = data.proxima_leccion;
    // «href» manda (Claude, 15-dic-2026): al final de una etapa la próxima lección todavía no existe (1.4.R → menú)
    document.getElementById('btn-siguiente-leccion').href = prox.href || ('leccion_intro.html?leccion=' + prox.codigo);
    if (prox.texto) document.getElementById('btn-siguiente-leccion').textContent = prox.texto;   // p. ej. «Ir al menú →»
    // Próxima lección aún sin letras (p.ej. 1.1.4 en preparación): no mostrar "Aprenderás 0 letras nuevas"
    if((!prox.letras || !prox.letras.length) && hilo && hilo.prox){ prox.letras = hilo.prox.l; prox.cantidad_letras = hilo.prox.n; }
    if(!prox.letras || !prox.letras.length){
      if(hilo && hilo.luego){ document.getElementById('proxima-letras').hidden = true; return; }   // un repaso: sin letras nuevas, pero con su idea
      document.getElementById('proxima-texto').closest('.proxima-box').style.display = 'none';   // por su contenido: desde la v118 la primera .proxima-box es «🔓 ya puedes abrir» y se escondía esa (26-dic-2026)
      return;
    }
    document.getElementById('proxima-texto').textContent = (hilo && hilo.luego ? 'Y ' : 'Aprenderás ') + prox.cantidad_letras + ' letras nuevas:';
    var proxLetrasCont = document.getElementById('proxima-letras');
    prox.letras.forEach(function(l){
      var span       = document.createElement('span');
      span.className = 'gu';
      span.textContent = l;
      proxLetrasCont.appendChild(span);
    });
  })
  .catch(function(){
    document.body.innerHTML =
      '<p class="error-carga">No se pudo cargar el contenido. Revisa tu conexión.</p>';
  });

/* ── Verificador de versión ── */
(function(){
  var VERSION_URL = 'version.txt';
  fetch(VERSION_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function(r){ if(!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(function(serverV){
      serverV = serverV.trim();
      if(!serverV || serverV.length > 20) return;   // respuesta rara (p.ej. una página 404): no recargar
      var localV = null;
      try { localV = localStorage.getItem('appVersion'); } catch(e) {}
      if(localV === null){
        try { localStorage.setItem('appVersion', serverV); } catch(e) {}
      } else if(localV !== serverV){
        if(navigator.userActivation && navigator.userActivation.hasBeenActive) return;   // ya empezó: no recargarle a mitad (se hace en la próxima pantalla)
        try { localStorage.setItem('appVersion', serverV); } catch(e) {}
        location.reload(true);
      }
    })
    .catch(function(){});
})();
