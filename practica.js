const BACKEND_URL = 'https://gujaratitraining-production.up.railway.app';
const LOGIN_URL   = 'https://rubenbhai.github.io/GujaratiTraining/index.html';

const params       = new URLSearchParams(window.location.search);
const modulo       = params.get('modulo');
const leccion      = params.get('leccion');
const palabraFiltro = params.get('palabra'); 
const claveLeccion = `${modulo}-${leccion}`;

const masterPlayer = document.getElementById('master-player');
const selfPlayer   = document.getElementById('self-player');

let mediaRecorder;
let audioChunks     = {};
let recordingLineId = null;
let currentSpeed    = 1.0;

/* Enlace a la guía de navegación */
const navGuia = document.getElementById('nav-guia');
if(navGuia && modulo && leccion){
  navGuia.href = 'guia_navegacion.html?leccion=' + modulo + '.' + leccion;
}

function setSpeed(speed, callado){
  currentSpeed = speed;
  if(callado !== true) try { localStorage.setItem('audio_lento', speed < 1 ? '1' : '0'); } catch(e) {}   // la misma memoria que «Audio lento»
  masterPlayer.playbackRate = speed;
  document.querySelectorAll('.btn-speed').forEach(btn => btn.classList.remove('active'));
  const labels = { 0.75: '🐢 0.75x', 1.0: '▶ 1x', 1.25: '⚡ 1.25x' };
  document.querySelectorAll('.btn-speed').forEach(btn => {
    if(btn.innerText === labels[speed]) btn.classList.add('active');
  });
}

try { if(localStorage.getItem('audio_lento') === '1') setSpeed(0.75, true); } catch(e) {}

if(!modulo || !leccion){
  document.getElementById('theater').innerHTML =
    `<div class="error-state">Parámetros inválidos en la URL. Verifica los valores de 'modulo' y 'leccion'.</div>`;
} else {
  const folderLeccion = `${modulo.replace('.','_')}_${leccion}`;
  const jsonFile      = `data/${folderLeccion}/practica_clase_${folderLeccion}.json`;

  fetch(jsonFile)
    .then(res => {
      if(!res.ok) throw new Error(`No se encontró ${jsonFile}`);
      return res.json();
    })
    .then(data => {
      const leccionData = data[claveLeccion];
      if(!leccionData){
        document.getElementById('theater').innerHTML =
          `<div class="error-state">No se encontró la lección ${claveLeccion}. Verifica el enlace.</div>`;
        return;
      }
      construirInterfaz(leccionData);
    })
    .catch(err => {
      console.error(err);
      document.getElementById('theater').innerHTML =
        `<div class="error-state">No se pudo cargar el contenido de práctica. Intenta de nuevo más tarde. (${err.message})</div>`;
    });
}

/* Medidor dinámico de font-size para la letra gujarati */
var _medidorSpan = null;
function fontSizeParaAncho(el, texto, tamanoMaximoPx){
  if(!_medidorSpan){
    _medidorSpan = document.createElement('span');
    _medidorSpan.style.position   = 'absolute';
    _medidorSpan.style.visibility = 'hidden';
    _medidorSpan.style.whiteSpace = 'nowrap';
    _medidorSpan.style.lineHeight = '1';
    _medidorSpan.style.fontFamily = "'Noto Serif Gujarati', serif";
    _medidorSpan.style.fontWeight = '700';
    document.body.appendChild(_medidorSpan);
  }
  var TAMANO_PRUEBA   = 100;
  _medidorSpan.style.fontSize = TAMANO_PRUEBA + 'px';
  _medidorSpan.textContent    = texto;
  var anchoMedido     = _medidorSpan.scrollWidth;
  var altoMedido      = _medidorSpan.scrollHeight;
  _medidorSpan.textContent = '';   /* vaciar: con frases largas el span (nowrap, 100px) ensanchaba la página en móvil */
  var anchoDisponible = el.clientWidth  - 5;
  var altoDisponible  = el.clientHeight - 5;
  var tamanoPorAncho  = anchoMedido > 0 ? (anchoDisponible / anchoMedido) * TAMANO_PRUEBA : TAMANO_PRUEBA;
  var tamanoPorAlto   = altoMedido  > 0 ? (altoDisponible  / altoMedido)  * TAMANO_PRUEBA : TAMANO_PRUEBA;
  var resultado       = Math.min(tamanoPorAncho, tamanoPorAlto);
  if(tamanoMaximoPx) resultado = Math.min(resultado, tamanoMaximoPx);
  return resultado;
}

function construirInterfaz(leccionData){

  if (palabraFiltro) {
    leccionData = Object.assign({}, leccionData, {
      frases: leccionData.frases.filter(function(f){ return f.gujarati === palabraFiltro; })
    });
  }

  if (palabraFiltro) {
    // Modo "una palabra" (llamado desde leccion_palabra)
    document.getElementById('page-title').innerText    = 'Palabras de la Lección ' + modulo + '.' + leccion;
    document.getElementById('page-subtitle').innerText = '';
  } else {
    // Modo normal (todo el mazo): título y fuente del JSON, como siempre
    document.getElementById('page-title').innerText    = leccionData.titulo;
    document.getElementById('page-subtitle').innerText = 'Fuente: ' + leccionData.fuente;
  }

  const theater = document.getElementById('theater');
  const total   = leccionData.frases.length;

  leccionData.frases.forEach(function(frase, i){
    var lineId    = 'line-' + i;
    var div       = document.createElement('div');
    div.className = 'dialogue-line' + (i === 0 ? ' active' : '');
    div.id        = lineId;

    var gu        = frase.gujarati.replace(/'/g, "\\'");
    // Una tarjeta puede traer solo voz de mujer (audioClip) o solo de hombre (audioClip2),
    // p. ej. "હું સારી છું" (lo dice una mujer) / "હું સારો છું" (lo dice un hombre).
    var btnMujer  = frase.audioClip
      ? `<button class="btn btn-listen" onclick="playMaster('${frase.audioClip}','${lineId}',null,null)">&#9792; Mujer</button>`
      : '';
    var btnHombre = frase.audioClip2
      ? `<button class="btn btn-listen" onclick="playMaster('${frase.audioClip2}','${lineId}',null,null)">&#9794; Hombre</button>`
      : '';
    var btnBack   = `<button class="btn btn-nav-arrow" onclick="history.back(); return false;">&#8592; Volver</button>`;
    var btnPrev   = (i > 0)
      ? `<button class="btn btn-nav-arrow" onclick="irAProxima(${i - 1})">&#8592; Anterior</button>`
      : `<button class="btn btn-nav-arrow" disabled>&#8592; Anterior</button>`;
    var btnNext   = (i < total - 1)
      ? `<button class="btn btn-next-practice" onclick="irAProxima(${i + 1})">Siguiente &#8594;</button>`
      : `<button class="btn btn-next-practice" onclick="irAlFinal()">&#127937; Terminar</button>`;

    div.innerHTML =
      `<div class="gujarati-frame"><div class="gujarati-text">${frase.gujarati}</div></div>`
      + `<div class="spanish-text">${frase.espanol}</div>`
      + `<div class="action-bar">`
      + btnMujer
      + btnHombre
      + `<button class="btn btn-record" id="rec-${lineId}" onclick="toggleRecord('${lineId}','${gu}')">&#127899; Practicar</button>`
      + `<button class="btn btn-play-self" id="play-${lineId}" onclick="playRecorded('${lineId}')" disabled>&#127911; Escucharme</button>`
      + `<span id="load-${lineId}" class="loading-ia">&#10024; Evaluando&#8230;</span>`
      + `</div>`
      + `<div class="eval-panel" id="eval-panel-${lineId}">`
      + `<p class="eval-nota" id="nota-${lineId}">&#11088; Nota: 0/10</p>`
      + `<p class="eval-transcripcion" id="trans-${lineId}"></p>`
      + `<p class="eval-consejo" id="consejo-${lineId}"></p>`
      + `</div>`
      + `<div class="nav-row">${total > 1 ? btnPrev : btnBack}${btnNext}</div>`   // «← Atrás» ya está arriba;

    theater.appendChild(div);
  });

  ajustarTamanoGujarati(document.getElementById('line-0'));
  actualizarProgreso(0);
}

function ajustarTamanoGujarati(lineEl){
  if(!lineEl) return;
  var frame = lineEl.querySelector('.gujarati-frame');
  var texto = lineEl.querySelector('.gujarati-text');
  if(!frame || !texto) return;
  texto.style.fontSize = fontSizeParaAncho(frame, texto.textContent, 56) + 'px';
}

function irAProxima(indice){
  var destino = document.getElementById('line-' + indice);
  if(destino){
    document.querySelectorAll('.dialogue-line').forEach(l => l.classList.remove('active'));
    destino.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    ajustarTamanoGujarati(destino);
    actualizarProgreso(indice);
  }
}

function actualizarProgreso(indice){
  var total = document.querySelectorAll('.dialogue-line').length;
  var el    = document.getElementById('progreso-indicador');
  if(el) el.textContent = (indice + 1) + ' de ' + total;
}

function irAlFinal(){ history.back(); }

function playMaster(archivoUrl, lineId, inicio, fin){
  masterPlayer.src = archivoUrl;
  masterPlayer.playbackRate = currentSpeed;
  /* iOS Safari: play() debe llamarse dentro del toque; desde onloadedmetadata
     (asíncrono) se rechaza y no suena nada */
  masterPlayer.play().catch(e => console.log('Interacción requerida'));
  masterPlayer.onloadedmetadata = function(){
    if(inicio !== null) masterPlayer.currentTime = inicio;
    masterPlayer.playbackRate = currentSpeed;
  };
  masterPlayer.ontimeupdate = (fin !== null)
    ? function(){ if(masterPlayer.currentTime >= fin) masterPlayer.pause(); }
    : null;
}

function toggleRecord(lineId, fraseObjetivo){
  const btn = document.getElementById(`rec-${lineId}`);
  if(mediaRecorder && mediaRecorder.state === 'recording'){
    mediaRecorder.stop();
    if(recordingLineId){
      const prevBtn = document.getElementById(`rec-${recordingLineId}`);
      if(prevBtn){ prevBtn.innerHTML = '🎙️ Practicar'; prevBtn.classList.remove('recording'); }
    }
    if(recordingLineId === lineId){ recordingLineId = null; return; }
  }
  recordingLineId = lineId;
  Micro.abrir(sinMicro).then(stream => {
    mediaRecorder = new MediaRecorder(stream);
    audioChunks[lineId] = [];
    mediaRecorder.ondataavailable = e => {
      if(e.data && e.data.size > 0) audioChunks[lineId].push(e.data);
    };
    mediaRecorder.onstop = () => {
      const tipoReal = mediaRecorder.mimeType || 'audio/webm';
      const blob     = new Blob(audioChunks[lineId], { type: tipoReal });
      const url      = URL.createObjectURL(blob);
      const playBtn  = document.getElementById(`play-${lineId}`);
      if(playBtn){ playBtn.removeAttribute('disabled'); playBtn.dataset.url = url; }
      convertirAudioABase64(blob, lineId, fraseObjetivo);
    };
    mediaRecorder.start();
    btn.innerHTML = '🛑 Detener';
    btn.classList.add('recording');
  }).catch(() => { recordingLineId = null; });   // el aviso lo da micro.js
}

/* Sin micrófono: escuchar y repetir, sin botones que no sirven */
function sinMicro(){ document.body.classList.toggle('sin-micro', Micro.sin); }
function conMicro(){ Micro.con(); sinMicro(); }
sinMicro();

function playRecorded(lineId){
  const playBtn = document.getElementById(`play-${lineId}`);
  if(playBtn && playBtn.dataset.url){
    selfPlayer.src = playBtn.dataset.url;
    selfPlayer.load();
    selfPlayer.play().catch(() => {
      Micro.decir('Si no te oyes, quita el modo silencio del teléfono.');
    });
  }
}

function convertirAudioABase64(blob, lineId, fraseObjetivo){
  const reader = new FileReader();
  reader.readAsDataURL(blob);
  reader.onloadend = () => {
    const base64Limpio = reader.result.split(',')[1];
    const mimeTypeReal = blob.type || 'audio/webm';
    enviarAlTeatroIA(base64Limpio, mimeTypeReal, fraseObjetivo, lineId);
  };
}

function enviarAlTeatroIA(audioBase64, mimeType, fraseObjetivo, lineId){
  const spinner = document.getElementById(`load-${lineId}`);
  const panel   = document.getElementById(`eval-panel-${lineId}`);
  if(spinner) spinner.style.display = 'inline-block';
  if(panel)   panel.style.display   = 'none';

  fetch(`${BACKEND_URL}/api/evaluar-audio`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-access-token': sessionStorage.getItem('accessToken') || ''
    },
    body: JSON.stringify({ audioBase64, mimeType, fraseObjetivo })
  })
  .then(res => {
    if(!res.ok) throw new Error('Error en la respuesta del servidor');
    return res.json();
  })
  .then(data => {
    document.getElementById(`nota-${lineId}`).innerText  = `⭐ Nota: ${data.nota}/10`;
    document.getElementById(`trans-${lineId}`).innerText = `Gemini entendió: "${data.transcripcion}"`;
    document.getElementById(`consejo-${lineId}`).innerText = `💡 Consejo: ${data.consejo}`;
    document.getElementById(`nota-${lineId}`).style.color  = data.nota >= 7 ? '#D4A24C' : '#C24A3A';
    if(panel) panel.style.display = 'block';
  })
  .catch(err => {
    console.error('Error conectando al backend:', err);
    Micro.decir('No hubo conexión para darte la nota. Prueba otra vez.');
  })
  .finally(() => {
    if(spinner) spinner.style.display = 'none';
  });
}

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
