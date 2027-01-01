const BASE   = '.';
const player = document.getElementById('player');

const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const _item       = parseInt(_params.get('item') || '1', 10);
const JSON_URL    = 'data/' + _leccion + '/leccion_vocal_' + _leccion + '.json';

document.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + _leccionRaw;

function playSimple(url, btn, labelHtml){
  function restaurar(){ btn.classList.remove('playing'); btn.innerHTML = labelHtml; }
  btn.classList.add('playing');
  btn.textContent = '▶ Reproduciendo...';
  player.src = url; player.playbackRate = 1.0;
  player.onended = restaurar;
  player.onerror = restaurar;              // si el audio no carga, el botón no se queda "Reproduciendo..."
  player.play().catch(function(e){
    // AbortError = otra pulsación cambió el audio: el nuevo ya está sonando, no restaurar
    if(e && e.name === 'AbortError') return;
    restaurar();
  });
}

function mensajeParaPorcentaje(p){
  if(p === 100) return '¡Magnífico!';
  if(p >= 85)   return '¡Bravo!';
  if(p >= 71)   return '¡Excelente!';
  if(p >= 61)   return 'Buen intento';
  return '¡Bien! Sigue practicando';
}

/* ── Canvas de práctica ── */
function configurarCanvasPlana(img, segmentosJSON, sonidoVictoria, programaEfectoVictoria, audioLetra){
  var canvas = document.getElementById('canvas-plana');
  var ctx    = canvas.getContext('2d');
  var dibujando   = false;
  var yaEvaluado  = false;
  var ultimoX = 0, ultimoY = 0;
  var trazoActual = [];
  var trazos      = [];
  var colorTrazo  = '#0066FF';
  var GROSOR_TRAZO = 7;

  function ajustarCanvas(){
    var dpr = window.devicePixelRatio || 1;
    var w   = img.clientWidth, h = img.clientHeight;
    if(!w || !h) return;
    canvas.style.left   = img.offsetLeft + 'px';
    canvas.style.top    = img.offsetTop  + 'px';
    canvas.style.width  = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width  = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = GROSOR_TRAZO; ctx.lineCap = 'round';
    ctx.lineJoin  = 'round';     ctx.strokeStyle = colorTrazo;
  }

  function posicionDesdeEvento(e){
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, t: Date.now() };
  }

  canvas.addEventListener('pointerdown', function(e){
    if(yaEvaluado){
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      trazos = [];
      yaEvaluado = false;
    }
    etiquetaResultado.style.display = 'none';
    dibujando = true;
    var p = posicionDesdeEvento(e);
    ultimoX = p.x; ultimoY = p.y;
    trazoActual = [p];
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', function(e){
    if(!dibujando) return;
    var p = posicionDesdeEvento(e);
    ctx.beginPath(); ctx.moveTo(ultimoX, ultimoY); ctx.lineTo(p.x, p.y); ctx.stroke();
    ultimoX = p.x; ultimoY = p.y;
    trazoActual.push(p);
  });

  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function(ev){
    canvas.addEventListener(ev, function(){
      if(dibujando && trazoActual.length > 1) trazos.push(trazoActual);
      dibujando = false; trazoActual = [];
    });
  });

  var btnEvaluar        = document.getElementById('btn-evaluar');
  var btnVer            = document.getElementById('btn-ver');
  var etiquetaResultado = document.getElementById('resultado-evaluacion');

  var tokenAnimacionVer = 0;
  document.getElementById('btn-reintentar').onclick = function(){
    tokenAnimacionVer++;                   // cancela una animación "Ver" en curso
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    trazos = []; yaEvaluado = false;
    etiquetaResultado.style.display = 'none';
  };

  // El mensaje va grande sobre la plana; debajo, en pequeño, qué corregir (si hace falta)
  function mostrarResultado(mensaje, pista, logrado){
    etiquetaResultado.textContent = '';
    etiquetaResultado.appendChild(document.createElement('strong')).textContent = mensaje;
    etiquetaResultado.appendChild(document.createElement('span')).textContent   = pista;
    etiquetaResultado.classList.toggle('logrado', logrado);
    etiquetaResultado.style.display = '';
  }

  function evaluarSegmentos(){
    var naturalW = img.naturalWidth, naturalH = img.naturalHeight;
    var cw = canvas.clientWidth, ch = canvas.clientHeight;
    var scale   = Math.min(cw / naturalW, ch / naturalH);
    var offsetX = (cw - naturalW * scale) / 2;
    var offsetY = (ch - naturalH * scale) / 2;
    function transformar(p){ return { x: offsetX + p.x * scale, y: offsetY + p.y * scale }; }
    var segmentosEscalados = {};
    Object.keys(segmentosJSON).forEach(function(nombre){
      segmentosEscalados[nombre] = segmentosJSON[nombre].map(function(v){
        return { origen: transformar(v.origen), destino: transformar(v.destino) };
      });
    });
    return segmentosEscalados;
  }

  if(segmentosJSON){
    btnEvaluar.style.display = '';
    btnEvaluar.onclick = function(){
      if(planaSinDibujar(trazos, canvas.clientWidth)){
        mostrarResultado('Primero dibuja la letra', '', false);
        return;
      }
      var seg  = evaluarSegmentos();
      var res  = validarPlanaCompleta(seg, trazos);
      mostrarResultado(mensajeParaPorcentaje(res.porcentaje),
                       pistaParaPlana(seg, trazos, res, canvas.clientWidth),
                       res.porcentaje >= UMBRAL_VICTORIA);
      yaEvaluado = true;
      revisarVictoria(res.porcentaje, sonidoVictoria, programaEfectoVictoria, _leccion, function(){ document.getElementById('btn-escuchar-plana').click(); });
    };

    btnVer.style.display = '';
    btnVer.onclick = function(){
      document.getElementById('btn-reintentar').click();
      var seg     = evaluarSegmentos();
      var miToken = ++tokenAnimacionVer;

      var nombresOrdenados = Object.keys(seg)
        .sort(function(a, b){ return parseInt(a.split('_')[1]) - parseInt(b.split('_')[1]); });
      var subVectores = [];
      nombresOrdenados.forEach(function(nombre){ subVectores = subVectores.concat(seg[nombre]); });

      var acumulado  = 0;
      var acumuladas = subVectores.map(function(v){
        acumulado += Math.hypot(v.destino.x - v.origen.x, v.destino.y - v.origen.y);
        return acumulado;
      });
      var longitudTotal = acumulado;
      var DURACION_MS   = 2000;
      var inicio        = performance.now();

      function dibujarHasta(dist){
        var cp = ctx.strokeStyle, gp = ctx.lineWidth;
        ctx.strokeStyle = '#FF0000'; ctx.lineWidth = GROSOR_TRAZO;
        var dh = 0;
        for(var i = 0; i < subVectores.length; i++){
          var ft = acumuladas[i];
          if(dist <= dh) break;
          var v = subVectores[i];
          ctx.beginPath(); ctx.moveTo(v.origen.x, v.origen.y);
          if(dist >= ft){
            ctx.lineTo(v.destino.x, v.destino.y);
          } else {
            var t = (dist - dh) / (ft - dh);
            ctx.lineTo(v.origen.x + t * (v.destino.x - v.origen.x),
                       v.origen.y + t * (v.destino.y - v.origen.y));
          }
          ctx.stroke(); dh = ft;
        }
        ctx.strokeStyle = cp; ctx.lineWidth = gp;
      }

      function frame(ahora){
        if(miToken !== tokenAnimacionVer) return;
        var p = Math.min(1, (ahora - inicio) / DURACION_MS);
        dibujarHasta(p * longitudTotal);
        if(p < 1){
          requestAnimationFrame(frame);
        } else {
          player.src = audioLetra;
          player.playbackRate = 1.0;
          player.play().catch(function(){});
        }
      }
      requestAnimationFrame(frame);
    };
  } else {
    btnEvaluar.style.display = 'none';
    btnVer.style.display     = 'none';
  }

  if(img.complete && img.naturalWidth) ajustarCanvas();
  else img.addEventListener('load', ajustarCanvas);

  // Al girar el teléfono o redimensionar, la imagen cambia de tamaño: el canvas debe seguirla
  window.addEventListener('resize', function(){
    if(img.clientWidth && Math.round(parseFloat(canvas.style.width)) !== img.clientWidth){
      ajustarCanvas();                     // reasignar width/height ya resetea la escala y borra el canvas
      trazos = []; yaEvaluado = false;
      etiquetaResultado.style.display = 'none';
    }
  });
}

/* ── Carga del JSON ── */
fetch(JSON_URL + '?t=' + Date.now(), { cache: 'no-store' })
  .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); })
  .then(function(data){
    var pasos  = data.pasos;
    var total  = pasos.length;
    var idx    = Math.min(Math.max(_item, 1), total);
    var actual = pasos[idx - 1];
    if(actual.tipo !== 'matra' && window.AudioLento) AudioLento.mostrar();   /* en las láminas no suena nada: sin botón «Audio lento» */

    document.getElementById('nav-home').href    = 'contenido.html';
    document.getElementById('nav-palabras').href = data.ir_a_palabras;
    document.getElementById('nav-anterior').href = (idx > 1)
      ? ('leccion_vocal.html?leccion=' + _leccionRaw + '&item=' + (idx - 1))
      : data.anterior_primera;

    var siguienteUrl = (idx < total)
      ? ('leccion_vocal.html?leccion=' + _leccionRaw + '&item=' + (idx + 1))
      : (data.repaso_final
          ? ('reto_flash.html?repaso=' + _leccionRaw + '&next=' + encodeURIComponent(data.siguiente_final))
          : data.siguiente_final);

    /* ── vocal ── */
    if(actual.tipo === 'vocal'){
      document.getElementById('page-title').textContent = 'Vocal ' + actual.gujarati + ' · Piensa en Gujarati';
      document.getElementById('badge').textContent = actual.badge;

      document.getElementById('q1-vocal').textContent       = actual.gujarati;
      document.getElementById('q2-vocal').innerHTML = '<p>' + (actual.detalle || '') + '</p>';
      document.getElementById('frame-vocal').style.display  = '';
      document.getElementById('frame-vocal').onclick = function(){ document.getElementById('btn-escuchar-vocal').click(); };   // tocarla la repite; solo «Siguiente» avanza

      var btnEsc = document.getElementById('btn-escuchar-vocal');
      btnEsc.onclick = function(){ playSimple(actual.audio, btnEsc, '&#128266; Escuchar'); };
      document.getElementById('btn-siguiente-vocal').href  = siguienteUrl;
      document.getElementById('bottom-vocal').style.display = '';

      setTimeout(function(){ player.src = actual.audio; player.play().catch(function(){}); }, 400);

    /* ── matra ── */
    } else if(actual.tipo === 'matra'){
      document.getElementById('page-title').textContent = 'Matra ' + actual.matra + ' · Piensa en Gujarati';
      document.getElementById('badge').textContent = actual.badge;

      var img = document.getElementById('img-380');
      img.src = actual.imagen; img.alt = 'Matra ' + actual.matra;
      img.onerror = function(){ img.style.opacity = '0.3'; img.title = 'Imagen no encontrada'; };
      document.getElementById('frame-380').style.display = '';
      Ampliar.poner(document.getElementById('frame-380'), img);   // ⛶, y tocar la lámina la agranda

      document.getElementById('btn-siguiente-matra').href  = siguienteUrl;

      var btnNota = document.getElementById('btn-nota-especial');
      if(actual.nota_especial){
        btnNota.href = actual.nota_especial;
        if(actual.nota_especial_texto) btnNota.textContent = actual.nota_especial_texto;   /* rótulo opcional */
        btnNota.style.display = '';
      } else {
        btnNota.style.display = 'none';
      }
      document.getElementById('bottom-matra').style.display = '';

    /* ── con_matra ── */
    } else if(actual.tipo === 'con_matra'){
      document.getElementById('page-title').textContent = 'Consonantes con matra ' + actual.matra + ' · Piensa en Gujarati';
      document.getElementById('badge').textContent = actual.badge || 'Las 3 consonantes con esta matra';

      var eqs = actual.ecuaciones || [];
      eqs.forEach(function(eq, i){
        var cel = document.getElementById('eq-' + i);
        if(!cel) return;
        cel.innerHTML =
          '<div class="eq-partes gu">' + eq.partes + '</div>' +
          '<div class="eq-resultado gu">' + eq.resultado + '</div>';
      });
      var frameEq = document.getElementById('frame-conmatra');
      frameEq.style.display = '';
      frameEq.onclick = function(){ btnSec.click(); };   // tocarlas repite la secuencia; solo «Siguiente» avanza
      // Palabras largas (p.ej. નમસ્તે): si alguna no cabe en su celda, pasar a la versión compacta.
      // Se mide otra vez al cargar la fuente gujarati, que cambia los anchos.
      function ajustarEcuaciones(){
        if(frameEq.classList.contains('eq-compacta')) return;
        var desborda = frameEq.scrollWidth > frameEq.clientWidth + 1;
        frameEq.querySelectorAll('.eq-celda').forEach(function(el){
          if(el.scrollWidth > el.clientWidth + 1) desborda = true;
        });
        if(desborda) frameEq.classList.add('eq-compacta');
      }
      ajustarEcuaciones();
      if(document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarEcuaciones);


      var textoBase = '&#128266; ' + actual.texto_boton;
      var btnSec    = document.getElementById('btn-secuencia');
      btnSec.innerHTML = textoBase;
      var seqIdx = 0;
      /* La casilla que suena se enciende (27-dic-2026). Si hay menos audios que casillas (1.4.3, જ્ઞ), no se puede saber cuál es: no se enciende ninguna */
      var parejas = eqs.length === actual.audios_secuencia.length;
      function encender(i){ frameEq.querySelectorAll('.eq-celda').forEach(function(c, k){ c.classList.toggle('suena-ya', parejas && k === i); }); }
      function reproducirSiguiente(){
        encender(seqIdx);
        if(seqIdx >= actual.audios_secuencia.length){
          btnSec.classList.remove('playing');
          btnSec.innerHTML = textoBase;
          return;
        }
        var miSeq = seqToken;
        player.src = actual.audios_secuencia[seqIdx];
        player.playbackRate = 1.0;
        player.onended = function(){
          seqIdx++;
          setTimeout(function(){ if(miSeq === seqToken) reproducirSiguiente(); }, 850);   /* antes 350 ms: iban pegadas */
        };
        // Si un audio no carga, se corta la secuencia y se restaura el botón
        // (solo si sigue siendo la secuencia vigente: un AbortError de una pulsación anterior no cuenta)
        var fallo = function(){
          if(miSeq !== seqToken) return;
          seqIdx = actual.audios_secuencia.length; reproducirSiguiente();
        };
        player.onerror = fallo;
        player.play().catch(function(e){ if(!(e && e.name === 'AbortError')) fallo(); });
      }
      var seqToken = 0;                    // evita saltos si se pulsa otra vez a mitad de secuencia
      btnSec.onclick = function(){
        btnSec.classList.add('playing');
        btnSec.textContent = '▶ Reproduciendo...';
        seqToken++;
        seqIdx = 0; reproducirSiguiente();
      };

      document.getElementById('btn-practicar-cm').href   = 'reto_flash.html?json=' + actual.reto_flash_json;
      document.getElementById('btn-siguiente-cm').href   = siguienteUrl;
      document.getElementById('bottom-conmatra').style.display = '';

    /* ── plana ── */
    } else if(actual.tipo === 'plana'){
      var lectura = actual.letra && window.Romanizar ? Romanizar.letra(actual.letra) : actual.roman;   // cómo se lee: el mismo motor de todo el curso (30-dic-2026)
      document.getElementById('page-title').textContent = 'Plana ' + lectura + ' · Piensa en Gujarati';
      document.getElementById('badge').style.display    = 'none';
      document.getElementById('roman-label').textContent = '"' + lectura + '"';

      var img = document.getElementById('img-plana');
      img.src = actual.imagen; img.alt = 'Plana ' + lectura;
      img.onerror = function(){ img.style.opacity = '0.3'; };

      var trazosUrl = 'data/' + _leccion + '/trazos_' + actual.roman + '.json';
      fetch(trazosUrl + '?t=' + Date.now(), { cache: 'no-store' })
        .then(function(r){ if(!r.ok) throw new Error('sin trazos'); return r.json(); })
        
        .then(function(seg){ configurarCanvasPlana(img, seg, data.sonido_victoria, data.programa_efecto_victoria, actual.audio); })
        .catch(function(){   configurarCanvasPlana(img, null, data.sonido_victoria, data.programa_efecto_victoria, actual.audio); });

      document.getElementById('bloque-plana').style.display = '';

      var btnEsc     = document.getElementById('btn-escuchar-plana');
      var labelHtml  = '<svg width="20" height="20" style="vertical-align:-4px" viewBox="0 0 48 48" aria-hidden="true"><path fill="#e08a12" d="M17.4 12.6 43 6v25.6h-4.6V16L22 20.3v18h-4.6z"/><path fill="#ffc83d" d="M17.4 10.4 43 3.8v25.6h-3.6V13.2L21 18v18.3h-3.6z"/><g fill="#e08a12"><ellipse cx="14" cy="39" rx="8.4" ry="6.4" transform="rotate(-20 14 39)"/><ellipse cx="35.4" cy="33" rx="8.4" ry="6.4" transform="rotate(-20 35.4 33)"/></g><g fill="#ffc83d"><ellipse cx="13.8" cy="37.4" rx="7.8" ry="5.8" transform="rotate(-20 13.8 37.4)"/><ellipse cx="35.2" cy="31.4" rx="7.8" ry="5.8" transform="rotate(-20 35.2 31.4)"/></g><g fill="#fff0b8"><ellipse cx="11.6" cy="35.8" rx="2.9" ry="1.7" transform="rotate(-25 11.6 35.8)"/><ellipse cx="33" cy="29.8" rx="2.9" ry="1.7" transform="rotate(-25 33 29.8)"/><path d="M19.6 12.3 40.6 6.9v1.8L19.6 14.1z"/></g></svg> Escucha';
      btnEsc.innerHTML = labelHtml;
      btnEsc.onclick = function(){ playSimple(actual.audio, btnEsc, labelHtml); };

      document.getElementById('btn-continuar-plana').href = siguienteUrl;
      document.getElementById('bottom-plana').style.display = '';
    }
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
