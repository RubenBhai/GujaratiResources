/* ============================================================
   PIENSA — Motor de comprensión y transformación
   Estímulo (audio | texto | video)  ×  Pregunta (ordenar | imagen | opcion)
   Práctica en bucle. Una pregunta a la vez. Respuesta correcta por bandera.
   Datos: data/{leccion}/piensa_clase_{leccion}.json
============================================================ */

/* ── Parámetros de URL ── */
const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const JSON_URL    = 'data/' + _leccion + '/piensa_clase_' + _leccion + '.json';
const CLAVE       = 'piensa:' + _leccionRaw + (_params.get('solo') ? ':' + _params.get('solo') : '');

var _navMapa = document.getElementById('nav-mapa');
if (_navMapa) _navMapa.href = 'guia_navegacion.html?leccion=' + _leccionRaw;

/* ── Sonidos de acierto / error (compartidos con el resto del curso) ── */
const SND_OK  = 'audios/clase_1_1/Clase_1_1_Correcto.mp3';
const SND_ERR = 'audios/clase_1_1/Clase_1_1_Incorrecto.mp3';

/* ── Elementos ── */
const player = document.getElementById('player');
const sfx    = document.getElementById('sfx');
const zEstimulo = document.getElementById('estimulo-zona');
const zWidget   = document.getElementById('preg-widget');
const elEnunciado = document.getElementById('preg-enunciado');
const elFeedback  = document.getElementById('feedback');
const elAcciones  = document.getElementById('acciones');

/* ── Estado ── */
let DATA         = null;
let ACTIVIDADES  = [];
let actIdx       = 0;
let actActual    = null;

let aciertos      = 0;
let totalPregs    = 0;
let falloEnEsta   = false;
let resuelta      = false;   /* evita que un doble toque avance dos veces */

let avanceActual  = function(){};   /* qué hacer cuando se resuelve la pregunta actual */

/* Estado del estímulo VIDEO */
let videoEl        = null;
let vidPreguntas   = [];   /* preguntas con ancla, ordenadas asc. */
let vidFinales     = [];   /* preguntas sin ancla → van al final del video */
let vpIdx          = 0;
let finIdx         = 0;
let enPregunta     = false;
let enFinales      = false;

/* ── Utilidades ── */
function shuffle(a){ return a.slice().sort(function(){ return Math.random() - 0.5; }); }

function mostrar(id){
  document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

function reproducirAudio(url, btn){
  if(!url) return;
  player.src = url;
  if(btn){ btn.classList.add('sonando'); player.onended = function(){ player.onended = null; btn.classList.remove('sonando'); }; }
  player.play().catch(function(){});
}

function detenerMedios(){
  try { player.pause(); } catch(e){}
  player.onended = null;
  if(videoEl){ try { videoEl.pause(); } catch(e){} }
}

/* ── Flujo principal ── */
function retomar(){   /* «Sigues por la 6 de 14» (27-dic-2026) */
  var p = Seguir.leer(CLAVE); if(!p) return empezar();
  aciertos = p.aciertos || 0; totalPregs = p.pregs || 0; cargarActividad(p.i);
}

function empezar(){
  actIdx     = 0;
  aciertos   = 0;
  totalPregs = 0;
  cargarActividad(0);
}

function cargarActividad(idx){
  detenerMedios();
  videoEl = null;
  actIdx  = idx;

  if(idx >= ACTIVIDADES.length){ irAFin(); return; }
  if(idx > 0) Seguir.guardar(CLAVE, { i: idx, total: ACTIVIDADES.length, aciertos: aciertos, pregs: totalPregs }); else Seguir.borrar(CLAVE);
  actActual = ACTIVIDADES[idx];

  document.getElementById('top-fill').style.width = Math.round((idx / ACTIVIDADES.length) * 100) + '%';

  limpiarZonaPregunta();
  elEnunciado.textContent = '';

  var est = actActual.estimulo || {};
  mostrar('s-actividad');

  if(est.tipo === 'video')      montarEstimuloVideo(est);
  else if(est.tipo === 'texto') { montarEstimuloTexto(est); iniciarPreguntasSecuenciales(); }
  else if(est.tipo === 'imagen') { montarEstimuloImagen(est); iniciarPreguntasSecuenciales(); }
  else                          { montarEstimuloAudio(est); iniciarPreguntasSecuenciales(); }
}

/* ── ESTÍMULO: AUDIO ── */
function montarEstimuloAudio(est){
  zEstimulo.innerHTML =
    '<span class="estimulo-label">Escucha</span>' +
    '<div class="estimulo-audio">' +
      '<button class="btn-audio" id="est-audio-btn" aria-label="Escuchar">🔊</button>' +
    '</div>';
  var btn = document.getElementById('est-audio-btn');
  btn.onclick = function(){ reproducirAudio(est.audio, btn); };
  setTimeout(function(){ reproducirAudio(est.audio, btn); }, 350);   /* se escucha una vez al entrar */
}

/* ── ESTÍMULO: TEXTO ── */
function montarEstimuloTexto(est){
  zEstimulo.innerHTML =
    '<div class="target-card">' +
      '<div class="target-label">Lee esta oración</div>' +
      '<div class="target-gu gu" id="est-texto"></div>' +
    '</div>';
  document.getElementById('est-texto').textContent = est.texto || '';
}

/* ── ESTÍMULO: IMAGEN (Claude, 16-nov-2026) ── */
function montarEstimuloImagen(est){
  zEstimulo.innerHTML =
    '<div class="target-card">' +
      '<div class="target-label">' + (est.etiqueta || 'Mira la imagen') + '</div>' +
      '<img id="est-imagen" alt="" style="display:block;max-width:100%;max-height:36vh;margin:8px auto 0;border-radius:12px">' +
    '</div>';
  document.getElementById('est-imagen').src = est.imagen;
}

/* ── ESTÍMULO: VIDEO (MP4 + anclas por segundo) ── */
function montarEstimuloVideo(est){
  zEstimulo.innerHTML =
    '<div class="video-wrap"><video id="est-video" playsinline preload="metadata"></video></div>' +
    '<button class="btn-play" id="est-video-play">▶ Reproducir</button>';

  videoEl = document.getElementById('est-video');
  videoEl.src = est.video || '';

  var preguntas = actActual.preguntas || [];
  vidPreguntas = preguntas.filter(function(p){ return typeof p.ancla === 'number'; })
                          .sort(function(a, b){ return a.ancla - b.ancla; });
  vidFinales   = preguntas.filter(function(p){ return typeof p.ancla !== 'number'; });
  vpIdx = 0; finIdx = 0; enPregunta = false; enFinales = false;

  var inicio = (typeof est.inicio === 'number') ? est.inicio : 0;
  var fin    = (typeof est.fin === 'number') ? est.fin : Infinity;

  videoEl.addEventListener('loadedmetadata', function(){
    if(inicio > 0){ try { videoEl.currentTime = inicio; } catch(e){} }
  });

  videoEl.addEventListener('timeupdate', function(){
    if(enPregunta || enFinales) return;
    /* ¿toca una pregunta anclada? */
    if(vpIdx < vidPreguntas.length && videoEl.currentTime >= vidPreguntas[vpIdx].ancla){
      enPregunta = true;
      videoEl.pause();
      mostrarPregunta(vidPreguntas[vpIdx], trasPreguntaAnclada);
      return;
    }
    /* ¿llegó al corte 'fin'? */
    if(videoEl.currentTime >= fin){
      videoEl.pause();
      iniciarFinalesVideo();
    }
  });

  videoEl.addEventListener('ended', function(){ iniciarFinalesVideo(); });

  var btnPlay = document.getElementById('est-video-play');
  btnPlay.onclick = function(){ videoEl.play().catch(function(){}); };
}

function trasPreguntaAnclada(){
  vpIdx++;
  enPregunta = false;
  limpiarZonaPregunta();
  var fin = (actActual.estimulo && typeof actActual.estimulo.fin === 'number') ? actActual.estimulo.fin : Infinity;
  if(videoEl.ended || videoEl.currentTime >= fin){ iniciarFinalesVideo(); }
  else { videoEl.play().catch(function(){}); }   /* reanuda hasta la próxima ancla o el final */
}

function iniciarFinalesVideo(){
  if(enFinales) return;              /* evita doble arranque (ended + corte 'fin') */
  enFinales = true;
  try { videoEl.pause(); } catch(e){}
  if(vidFinales.length === 0){ cargarActividad(actIdx + 1); return; }
  finIdx = 0;
  mostrarPregunta(vidFinales[finIdx], trasPreguntaFinalVideo);
}

function trasPreguntaFinalVideo(){
  finIdx++;
  limpiarZonaPregunta();
  if(finIdx < vidFinales.length){ mostrarPregunta(vidFinales[finIdx], trasPreguntaFinalVideo); }
  else { cargarActividad(actIdx + 1); }
}

/* ── Preguntas secuenciales (audio / texto: todas tras el estímulo, una a la vez) ── */
var seqIdx = 0;
function iniciarPreguntasSecuenciales(){
  seqIdx = 0;
  var preguntas = actActual.preguntas || [];
  if(preguntas.length === 0){ cargarActividad(actIdx + 1); return; }
  mostrarPregunta(preguntas[seqIdx], trasPreguntaSecuencial);
}
function trasPreguntaSecuencial(){
  seqIdx++;
  limpiarZonaPregunta();
  var preguntas = actActual.preguntas || [];
  if(seqIdx < preguntas.length){ mostrarPregunta(preguntas[seqIdx], trasPreguntaSecuencial); }
  else { cargarActividad(actIdx + 1); }
}

/* ── Mostrar una pregunta (enruta según modo) ── */
function limpiarZonaPregunta(){
  zWidget.innerHTML = '';
  elFeedback.textContent = '';
  elFeedback.className   = 'fi-aviso';
  elAcciones.hidden = true; elAcciones.innerHTML = '';
}

function mostrarPregunta(preg, avanceFn){
  avanceActual = avanceFn || function(){};
  falloEnEsta  = false;
  resuelta     = false;
  totalPregs++;
  limpiarZonaPregunta(); elEnunciado.after(elFeedback);
  elEnunciado.textContent = preg.enunciado || '';

  if(preg.modo === 'ordenar')     widgetOrdenar(preg);
  else if(preg.modo === 'imagen') widgetImagen(preg);
  else                            widgetOpcion(preg);   /* 'opcion' por defecto */
}

/* ── Resolución compartida ── */
function acierto(){
  if(resuelta) return;
  resuelta = true;
  if(!falloEnEsta) aciertos++;
  elFeedback.className   = 'fi-aviso ok';
  elFeedback.textContent = '✓ ¡Correcto!';
  sfx.src = SND_OK; sfx.play().catch(function(){});
  elAcciones.hidden = false; Fichas.barra(elAcciones, [['Siguiente →', function(){ avanceActual(); }, true]]);   /* antes cambiaba sola en 1 s */
}

function marcarFallo(){
  falloEnEsta = true;
  elFeedback.textContent = '✗ Esa no es. Prueba con otra.';
  elFeedback.className    = 'fi-aviso err';
  sfx.src = SND_ERR; sfx.play().catch(function(){});
}

/* ── MODO ORDENAR (fichas): el motor es fichas.js ── */
function widgetOrdenar(preg){
  var est = actActual.estimulo || {}, url = est.audio && (!est.tipo || est.tipo === 'audio') ? est.audio : '';
  zWidget.innerHTML =
    '<div class="build-zone empty" id="build-zone"></div>' +
    '<div class="word-bank" id="word-bank"></div>';
  var zona = document.getElementById('build-zone');
  zona.after(elFeedback); elAcciones.hidden = false;
  function sigue(){ elEnunciado.after(elFeedback); avanceActual(); }
  Fichas.armar({ zona: zona, banco: document.getElementById('word-bank'), aviso: elFeedback, acciones: elAcciones,
    correctas: (preg.respuesta || []).slice(), fichas: shuffle((preg.respuesta || []).concat(preg.distractores || [])),
    ficha: 'word-chip gu', puesta: 'chip-built gu', traduccion: preg.traduccion || '',
    oir: url ? function(){ reproducirAudio(url, document.getElementById('est-audio-btn')); } : null,
    bien: function(primera){ if(primera) aciertos++; sfx.src = SND_OK; sfx.play().catch(function(){}); },
    mal: function(){ sfx.src = SND_ERR; sfx.play().catch(function(){}); },
    resuelta: function(){ resuelta = true; }, seguir: sigue, saltar: sigue });
}

/* ── MODO IMAGEN (hasta 4 imágenes; bandera 'correcta') ── */
function widgetImagen(preg){
  var opciones = shuffle((preg.opciones || []).slice());
  var cont = document.createElement('div');
  cont.className = 'options';
  opciones.forEach(function(op, i){
    var btn = document.createElement('button');
    btn.className = 'opt-btn';
    btn.setAttribute('aria-label', 'Opción ' + (i + 1));   /* alt vacío a propósito: no revelar la respuesta */
    btn.innerHTML = '<img class="opt-img" src="' + (op.imagen || '') + '" alt="">';
    btn.onclick   = function(){ opcionElegir(btn, !!op.correcta); };
    cont.appendChild(btn);
  });
  zWidget.appendChild(cont);
}

/* ── MODO OPCIÓN (varias oraciones; bandera 'correcta') ──
   preg.opciones_idioma: 'gu' (por defecto, fuente gujarati) | 'es' (texto normal) */
function widgetOpcion(preg){
  var esGuj = (preg.opciones_idioma || 'gu') !== 'es';
  var opciones = shuffle((preg.opciones || []).slice());
  var cont = document.createElement('div');
  cont.className = 'options';
  opciones.forEach(function(op){
    var btn = document.createElement('button');
    if(esGuj){ btn.className = 'opt-btn'; btn.innerHTML = '<span class="gu">' + (op.texto || '') + '</span>'; }
    else     { btn.className = 'opt-btn opt-text'; btn.textContent = op.texto || ''; }
    btn.onclick = function(){ opcionElegir(btn, !!op.correcta); };
    cont.appendChild(btn);
  });
  zWidget.appendChild(cont);
}

/* Resolución compartida para imagen y opción */
function opcionElegir(btn, esCorrecta){
  if(btn.disabled) return;
  if(esCorrecta){
    document.querySelectorAll('#preg-widget .opt-btn').forEach(function(b){ b.disabled = true; });
    btn.classList.add('correct');
    acierto();
  } else {
    btn.classList.add('wrong');
    btn.disabled = true;   /* se descarta esta; puede elegir otra */
    marcarFallo();
  }
}

/* ── FIN ── */
function irAFin(){
  Seguir.borrar(CLAVE);
  if(window.Progreso && _params.get('solo') !== 'nuevas') Progreso.hecho();
  detenerMedios();
  document.getElementById('top-fill').style.width = '100%';
  document.getElementById('fin-total').textContent    = totalPregs;
  document.getElementById('fin-aciertos').textContent = aciertos;
  mostrar('s-fin');
}

/* ── Init ── */
fetch(JSON_URL)
  .then(function(r){ if(!r.ok) throw new Error('No se encontró ' + JSON_URL); return r.json(); })
  .then(function(data){
    DATA        = data;
    ACTIVIDADES = data.actividades || [];
    if(_params.get('solo') === 'nuevas'){   // desde Novedades: solo «¿Qué contestas?» y las palabras que vuelven (26-dic-2026)
      var nuevas = ACTIVIDADES.filter(function(a){ return /^r[pc]/.test(a.id); }); if(nuevas.length) ACTIVIDADES = nuevas;
    }
    var st = document.getElementById('stat-total');
    if(st) st.textContent = ACTIVIDADES.length;
    if(data.titulo)  document.getElementById('inicio-titulo').textContent = data.titulo;
    if(data.intro)   document.getElementById('inicio-intro').textContent  = data.intro;
    var p = Seguir.leer(CLAVE), be = document.getElementById('btn-empezar');
    if(p && p.total === ACTIVIDADES.length && p.i > 0 && p.i < p.total){   // salió a la mitad: seguir por ahí o empezar de nuevo
      be.textContent = 'Seguir por la ' + (p.i + 1) + ' de ' + p.total + ' →'; be.onclick = retomar;
      var bn = document.createElement('button'); bn.className = 'btn-sec'; bn.textContent = 'Empezar de nuevo'; bn.onclick = empezar; be.after(bn);
    }
    if(ACTIVIDADES.length === 0){
      document.getElementById('btn-empezar').disabled = true;
      document.getElementById('inicio-intro').textContent = 'Esta lección todavía no tiene actividades de "Piensa".';
    }
  })
  .catch(function(){
    document.querySelector('.wrap').innerHTML =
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
