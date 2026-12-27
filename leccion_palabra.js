const BASE   = '.';
const player = document.getElementById('player');
let currentSpeed = 1.0;
let toggle       = 'm';

const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const _item       = parseInt(_params.get('item') || '1', 10);
const JSON_URL    = 'data/' + _leccion + '/leccion_palabra_' + _leccion + '.json';

document.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + _leccionRaw;

/* «Lento» se queda como lo dejaste: comparte la memoria del botón «Audio lento» de las demás pantallas (27-dic-2026) */
function setSpeed(s, callado){
  currentSpeed = s;
  if(!callado) try { localStorage.setItem('audio_lento', s < 1 ? '1' : '0'); } catch(e) {}
  document.getElementById('btn-normal').classList.toggle('active', s === 1.0);
  document.getElementById('btn-slow').classList.toggle('active',   s === 0.75);
}

try { if(localStorage.getItem('audio_lento') === '1') setSpeed(0.75, true); } catch(e) {}

// Le pide al service worker que baje estos medios en segundo plano (ver
// "PRECARGA" en sw.js). Sin service worker (o sin red) no hace nada.
function precargar(urls){
  try {
    var sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if(!sw) return;
    sw.postMessage({ tipo: 'precargar', urls: urls.filter(Boolean).map(function(u){ return new URL(u, location.href).href; }) });
  } catch(e) {}
}

function playVocab(btn, urlH, urlM){
  var useH = toggle === 'h';
  toggle   = useH ? 'm' : 'h';
  function restaurar(){ btn.classList.remove('playing'); btn.textContent = '▶'; }
  btn.classList.add('playing');
  btn.textContent    = useH ? '♬♂' : '♬♀';
  player.src         = useH ? urlH : urlM;
  player.playbackRate = currentSpeed;
  player.onended = restaurar;
  player.onerror = restaurar;              // si el audio no carga, el botón no se queda en ♬
  player.play().catch(function(e){
    // AbortError = otra pulsación cambió el audio: el nuevo ya está sonando, no restaurar
    if(e && e.name === 'AbortError') return;
    restaurar();
  });
}

fetch(JSON_URL + '?t=' + Date.now(), { cache: 'no-store' })
  .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); })
  .then(function(data){
    var palabras = data.palabras;
    var total    = palabras.length;
    var idx      = Math.min(Math.max(_item, 1), total);
    var actual   = palabras[idx - 1];

    document.getElementById('page-title').textContent =
      actual.gujarati + ' — ' + actual.significado + ' · Piensa en Gujarati';
    document.getElementById('badge').textContent = 'Vocabulario ' + idx + ' de ' + total;

    document.getElementById('nav-home').href     = 'contenido.html';

    var urlPractica = data.practicar + '&palabra=' + encodeURIComponent(actual.gujarati);
    document.getElementById('nav-practicar').href = urlPractica;

    // Botón 🎤 dictado backwards: solo si esta palabra lo tiene marcado
    var btnBw = document.getElementById('nav-backwards');
    if (actual.backwards) {
      btnBw.href = 'backwards.html?leccion=' + _leccionRaw + '&oracion=' + encodeURIComponent(actual.backwards);
      btnBw.style.display = '';
    } else {
      btnBw.style.display = 'none';
    }

    document.getElementById('nav-anterior').href  = (idx > 1)
      ? ('leccion_palabra.html?leccion=' + _leccionRaw + '&item=' + (idx - 1))
      : data.anterior_primera;

    var siguienteUrl = (idx < total)
      ? ('leccion_palabra.html?leccion=' + _leccionRaw + '&item=' + (idx + 1))
      : ('leccion_palabra_fin.html?leccion=' + _leccionRaw);

    var btnPracticarPron = document.getElementById('btn-practicar-pronunciacion');
    if(idx === total){
      btnPracticarPron.href         = data.practicar;
      btnPracticarPron.style.display = '';    // muestra (quita el inline display:none del HTML)
    } else {
      btnPracticarPron.style.display = 'none';
    }

    var img    = document.getElementById('img-palabra');
    img.src    = actual.imagen;
    img.alt    = actual.gujarati;
    img.onclick = function(){ document.getElementById('btn-play').click(); };   // tocar el dibujo repite la palabra; solo «Siguiente» avanza

    // Precarga: cuando esta imagen ya está (o a los 5 s), el SW baja en segundo
    // plano la imagen y los audios de las 2 palabras siguientes. Al avanzar ya
    // están en el teléfono, aunque la conexión se congele un rato.
    var lanzado = false;
    function lanzarPrecarga(){
      if(lanzado) return; lanzado = true;
      var urls = [];
      palabras.slice(idx, idx + 2).forEach(function(p){ urls.push(p.imagen, p.audioM, p.audioH); });
      precargar(urls);
    }
    img.addEventListener('load', function(){ setTimeout(lanzarPrecarga, 800); });
    // si la nota 💡 ocupa un renglón de más, el dibujo se achica lo justo para que «Siguiente» se vea sin deslizar
    function caber(){
      img.style.maxHeight = ''; if(innerWidth > 700) return;
      var de_mas = document.documentElement.scrollHeight - innerHeight;
      if(de_mas > 0 && de_mas <= 60) img.style.maxHeight = Math.max(130, img.clientHeight - de_mas) + 'px';
    }
    img.addEventListener('load', caber); window.addEventListener('resize', caber);
    new MutationObserver(caber).observe(document.querySelector('.frame-vocab-audio'), {childList:true, subtree:true});
    setTimeout(lanzarPrecarga, 5000);

    /* El icono ⛶ abre la imagen actual en modo 16:9, sin avanzar */
    document.getElementById('btn-ampliar').onclick = function(e){
      e.stopPropagation();
      abrirWide(actual.imagen, actual.gujarati);
    };

    document.getElementById('pronunciacion').innerHTML = '💡 ' + actual.pronunciacion;

    var btnPlay   = document.getElementById('btn-play');
    btnPlay.onclick = function(){ playVocab(btnPlay, actual.audioH, actual.audioM); };

    var btnDictado = document.getElementById('btn-dictado');
    if (actual.dictado && (!actual.oraciones || actual.oraciones.length)) {   // sin oraciones de esta palabra, el ✍️ no se ofrece
      btnDictado.href = 'dictado.html?leccion=' + _leccionRaw + '&dictado=' + encodeURIComponent(actual.dictado);
      btnDictado.style.display = '';
    } else {
      btnDictado.style.display = 'none';
    }

    document.getElementById('btn-siguiente').href   = siguienteUrl;

    setTimeout(function(){
      player.src = actual.audioM; player.playbackRate = currentSpeed;
      player.play().catch(function(){});
    }, 400);
  })
  .catch(function(){
    document.body.innerHTML =
      '<p class="error-carga">No se pudo cargar el contenido. Revisa tu conexión.</p>';
  });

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

/* ── MODO PANTALLA COMPLETA 16:9 ── */
function abrirWide(src, alt){
  var ov  = document.getElementById('wide-overlay');
  var wimg = document.getElementById('wide-img');
  wimg.src = src || '';
  wimg.alt = alt || '';
  ov.classList.add('activo');
  ov.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function cerrarWide(){
  var ov = document.getElementById('wide-overlay');
  ov.classList.remove('activo');
  ov.setAttribute('aria-hidden', 'true');
  document.getElementById('wide-img').src = '';
  document.body.style.overflow = '';
}

function _initWide(){
  var cerrar = document.getElementById('wide-cerrar');
  var ov     = document.getElementById('wide-overlay');
  if(cerrar) cerrar.onclick = cerrarWide;
  /* Tocar el fondo (fuera de la imagen) también cierra */
  if(ov) ov.onclick = function(e){ if(e.target === this) cerrarWide(); };
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape') cerrarWide();
  });
}
if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', _initWide);
} else {
  _initWide();
}
