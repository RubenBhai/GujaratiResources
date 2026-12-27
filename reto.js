const BACKEND_URL = 'https://gujaratitraining-production.up.railway.app';
const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const JSON_URL    = 'data/' + _leccion + '/reto_clase_' + _leccion + '.json';

document.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + _leccionRaw;
document.getElementById('nav-home').href = 'contenido.html';

var _btnFlash = document.getElementById('btn-flash-palabras');
if(_btnFlash) _btnFlash.href = 'reto_flash.html?palabras=' + _leccionRaw;

const SND_OK  = 'audios/clase_1_1/Clase_1_1_Correcto.mp3';
const SND_ERR = 'audios/clase_1_1/Clase_1_1_Incorrecto.mp3';

const playerRef  = document.getElementById('player-ref');
const playerSelf = document.getElementById('player-self');
const sfx        = document.getElementById('sfx');

let DATA         = null;
let nivelActual  = 0;
let sesionNum    = 0;
let sesionTotal  = 0;
let sesionesUsadas = [];
let conteos      = {};
let textoActual  = '';
let n3Elementos  = [];
let n2Rondas     = [];
let n2RondaIdx   = 0;
let n2Resultados = [];
let audioActual  = '';
let sesionData   = null;
let mediaRecorder = null;
let audioChunks  = {};
let recordingId  = null;

/* ── Utilidades ── */
function shuffle(a){ return a.slice().sort(function(){ return Math.random()-0.5; }); }

/* Botón "Grabar" del ítem que estaba grabando (N3: índice numérico, N5: 'n5-i') */
function botonGrabarDe(id){
  if(id === null || id === undefined) return null;
  return (typeof id === 'string' && id.indexOf('n5-') === 0)
    ? document.getElementById('btn-g5-' + id.slice(3))
    : document.getElementById('btn-g-' + id);
}
function restaurarBotonGrabar(id){
  var b = botonGrabarDe(id);
  if(b){ b.innerHTML = '🎙 Grabar'; b.classList.remove('recording'); }
}

/* Si quedó una grabación en curso (p. ej. Verificar o Menú mientras se grababa),
   se detiene SIN evaluar y se cierra el micrófono; si no, el mic seguía abierto
   y la nota de la frase vieja caía en el ítem de la sesión siguiente. */
function detenerGrabacionActiva(){
  if(mediaRecorder && mediaRecorder.state === 'recording'){
    var rec = mediaRecorder;
    rec.onstop = function(){ rec.stream.getTracks().forEach(function(t){ t.stop(); }); };
    rec.stop();
  }
  restaurarBotonGrabar(recordingId);
  recordingId = null;
}

/* Al volver al menú de niveles se corta el audio/vídeo del nivel y se invalidan
   sus temporizadores pendientes: si no, el audio seguía sonando en el menú y el
   dictado (N4) podía saltar solo a la pantalla de resultado segundos después. */
var salidaToken = 0;
function luego(fn, ms){
  var t = salidaToken;
  setTimeout(function(){ if(t === salidaToken) fn(); }, ms);
}

function goTo(id){
  if(id !== 's-n3' && id !== 's-n5') detenerGrabacionActiva();   // resultado, menú, otros niveles
  if(id === 's-inicio'){
    salidaToken++;
    playerRef.onended = null;
    playerRef.pause();
    document.querySelectorAll('.sonando').forEach(function(b){ b.classList.remove('sonando'); });
  }
  if(id !== 's-n5'){
    var vid5 = document.getElementById('n5-video');
    if(vid5 && !vid5.paused) vid5.pause();
  }
  document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

function evalMsg(pct){
  if(pct>=91) return {emoji:'🏆', msg:'¡Felicidades!', snd:SND_OK};
  if(pct>=81) return {emoji:'⭐', msg:'Muy bien',       snd:SND_OK};
  if(pct>=71) return {emoji:'👍', msg:'Ya casi lo logras', snd:SND_ERR};
  if(pct>=61) return {emoji:'💪', msg:'Vas bien',       snd:SND_ERR};
  return            {emoji:'💪', msg:'Míralo con calma y prueba otra vez', snd:SND_ERR};
}

/* ── Conteo de incidencias en texto ── */
function contarIncidencias(texto, elemento){
  var tokens = texto.split(/[\s,.?!]+/).filter(function(t){ return t.length>0; });
  var count  = 0;
  tokens.forEach(function(t){ if(t === elemento) count++; });
  if(count === 0){
    var regex   = new RegExp(elemento.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g');
    var matches = texto.match(regex);
    count = matches ? matches.length : 0;
  }
  return count;
}

/* ── Inicio de nivel ── */
function datosNivel(n){
  return n===1 ? DATA.nivel1 : n===2 ? DATA.nivel2 :
         n===3 ? DATA.nivel3 : n===4 ? DATA.nivel4 :
         n===6 ? DATA.nivel6 : DATA.nivel5;
}

function iniciarNivel(n){
  if(!DATA) return;                       /* JSON aún cargando: evitar TypeError */
  if(n===6){ iniciarN6(); return; }   /* Nivel 6: flujo propio, sin sesiones */
  nivelActual = n;
  var d = datosNivel(n);
  sesionTotal = (n===2 && d.sesiones && d.sesiones.length)
    ? Math.min(d.sesiones.length, 5)
    : Math.min(d.maxSesiones || 1, 5);
  sesionNum = 0;
  elegirSesion();
}

function elegirSesion(){
  sesionNum++;
  if(sesionNum > sesionTotal){ goTo('s-inicio'); return; }
  if(nivelActual===2 && DATA.nivel2.sesiones && DATA.nivel2.sesiones.length){
    sesionData = DATA.nivel2.sesiones[sesionNum-1] || DATA.nivel2.sesiones[0];
  }
  if(nivelActual===1)      montarN1(sesionNum, sesionTotal);
  else if(nivelActual===2) montarN2(sesionNum, sesionTotal);
  else if(nivelActual===3) montarN3(sesionNum, sesionTotal);
  else if(nivelActual===4) montarN4(sesionNum, sesionTotal);
  else                     montarN5(sesionNum, sesionTotal);
}

/* ── NIVEL 1 ── */
function montarN1(num, total){
  var d = DATA.nivel1;
  document.getElementById('n1-badge').textContent       = 'Nivel 1 · Sesión '+num+' de '+total;
  document.getElementById('n1-instruccion').textContent = d.instruccion;
  document.getElementById('n1-texto').textContent       = d.texto;

  var elegidos = shuffle(d.elementos).slice(0, 3);
  conteos = {};
  textoActual = d.texto;
  elegidos.forEach(function(e){ conteos[e] = 0; });

  renderEtiquetas('n1-etiquetas', elegidos, 'n1');
  document.getElementById('top-fill').style.width = Math.round((num/total)*100)+'%';
  goTo('s-n1');
}

function renderEtiquetas(containerId, elegidos, prefix){
  var c = document.getElementById(containerId);
  c.innerHTML = '';
  elegidos.forEach(function(el){
    var div       = document.createElement('div');
    div.className = 'etiqueta';
    div.id        = prefix+'-et-'+el;
    div.innerHTML = '<span class="et-gu">'+el+'</span><span class="et-cnt" id="'+prefix+'-cnt-'+el+'">0</span>';
    div.onclick   = function(){
      conteos[el]++;
      document.getElementById(prefix+'-cnt-'+el).textContent = conteos[el];
      div.classList.remove('pulse');
      void div.offsetWidth;
      div.classList.add('pulse');
    };
    c.appendChild(div);
  });
}

/* La respuesta sobre el texto: cada letra pedida, pintada con su color (la sílaba entera, para no partir la letra) */
function pintarEnTexto(texto, elegidos){
  var cuenta = {}, marcas = [];
  elegidos.forEach(function(el, k){
    var palabras = [], re = /[^\s,.?!]+/g, m;
    while((m = re.exec(texto))) if(m[0] === el) palabras.push([m.index, m.index + el.length]);
    if(!palabras.length){ var i = -1; while((i = texto.indexOf(el, i + 1)) >= 0) palabras.push([i, i + el.length]); }   /* igual que contarIncidencias */
    palabras.forEach(function(x){ marcas.push([x[0], x[1], k]); });
  });
  var caja = document.createDocumentFragment(), silaba = /[\u0A85-\u0A94][\u0A81-\u0A83]*|[\u0A95-\u0AB9]\u0ABC?(?:\u0ACD[\u0A95-\u0AB9])*[\u0ABE-\u0ACD]*[\u0A81-\u0A83]*|[\s\S]/g, p;
  while((p = silaba.exec(texto))){
    var a = p.index, z = a + p[0].length, x = marcas.filter(function(q){ return q[0] < z && q[1] > a; })[0], e = document.createElement(x ? 'mark' : 'span');
    if(x) e.className = 'mk' + x[2]; e.textContent = p[0]; caja.appendChild(e);
  }
  return caja;
}

function resetConteos(prefix){
  Object.keys(conteos).forEach(function(el){
    conteos[el] = 0;
    var cnt = document.getElementById(prefix+'-cnt-'+el);
    if(cnt) cnt.textContent = '0';
  });
}

/* ── NIVEL 2 ── */
function montarN2(num, total){
  var d = DATA.nivel2;
  document.getElementById('n2-badge').textContent       = 'Nivel 2 · Sesión '+num+' de '+total;
  document.getElementById('n2-instruccion').textContent = d.instruccion;
  document.getElementById('n2-texto').style.display     = 'none';

  var elementoStr  = sesionData && sesionData.elemento ? sesionData.elemento : '';
  n2Rondas         = elementoStr.split(',').map(function(e){ return e.trim(); }).filter(Boolean);
  n2RondaIdx       = 0;
  n2Resultados     = [];
  audioActual      = sesionData ? sesionData.audio : '';
  textoActual      = sesionData && sesionData.texto ? sesionData.texto : elementoStr;

  montarRondaN2();
  document.getElementById('top-fill').style.width = Math.round((num/total)*100)+'%';
  goTo('s-n2');
}

function montarRondaN2(){
  var el       = n2Rondas[n2RondaIdx];
  conteos      = {};
  conteos[el]  = 0;
  var badgeBase = 'Nivel 2 · Sesión '+sesionNum+' de '+sesionTotal;
  document.getElementById('n2-badge').textContent = n2Rondas.length > 1
    ? badgeBase+' · Ronda '+(n2RondaIdx+1)+' de '+n2Rondas.length
    : badgeBase;
  document.getElementById('n2-texto').style.display = 'none';
  renderEtiquetas('n2-etiquetas', [el], 'n2');
}

function playAudioRef(prefix, speed){
  playerRef.src = audioActual;
  playerRef.playbackRate = speed;
  playerRef.play().catch(function(){});
}

/* ── VERIFICAR N1 y N2 ── */
function verificar(nivel){
  playerRef.pause();
  if(nivel === 2){ verificarRondaN2(); return; }
  var elegidos = Object.keys(conteos);
  var detalle  = [];
  elegidos.forEach(function(el){
    var real    = contarIncidencias(textoActual, el);
    var usuario = conteos[el];
    detalle.push({ gu:el, real:real, usuario:usuario, ok: usuario===real });
  });
  var exactos = detalle.filter(function(d){ return d.ok; }).length;
  mostrarResultado(Math.round((exactos/elegidos.length)*100), detalle, 'conteo');
}

function veces(n){ return n + (n === 1 ? ' vez' : ' veces'); }

function verificarRondaN2(){
  var el      = n2Rondas[n2RondaIdx];
  var real    = (sesionData && sesionData.respuesta !== undefined)
    ? sesionData.respuesta
    : contarIncidencias(textoActual, el);
  var usuario = conteos[el] || 0;
  var ok      = usuario === real;
  n2Resultados.push({ gu:el, real:real, usuario:usuario, ok:ok });
  n2RondaIdx++;

  if(n2RondaIdx < n2Rondas.length){
    var t = document.getElementById('n2-texto');
    if(t){ t.textContent = ok ? '✓ Se dice '+veces(real) : 'Contaste '+usuario+' y se dice '+veces(real); t.style.display = ''; }
    luego(function(){
      if(t) t.style.display = 'none';
      montarRondaN2();
    }, 2200);
  } else {
    var t2 = document.getElementById('n2-texto');
    if(t2){ t2.textContent = textoActual; t2.style.display = ''; }
    var exactos = n2Resultados.filter(function(d){ return d.ok; }).length;
    mostrarResultado(Math.round((exactos/n2Resultados.length)*100), n2Resultados, 'conteo');
  }
}

/* ── NIVEL 3 ── */
function montarN3(num, total){
  var d = DATA.nivel3;
  document.getElementById('n3-badge').textContent       = 'Nivel 3 · Sesión '+num+' de '+total;
  document.getElementById('n3-instruccion').textContent = d.instruccion;

  var lista = document.getElementById('n3-lista');
  lista.innerHTML = '';
  detenerGrabacionActiva();
  audioChunks     = {};
  n3Elementos     = shuffle(d.elementos).slice(0, 3);
  document.getElementById('n3-instruccion').textContent = Micro.sin ? 'Lee cada una en voz alta. Al terminar, toca «Ya la dije».' : d.instruccion;
  document.getElementById('n3-micro').hidden = !Micro.sin;

  n3Elementos.forEach(function(el, i){
    var div       = document.createElement('div');
    div.className = 'pronuncia-item';
    div.id        = 'n3-item-'+i;
    div.innerHTML =
      '<div class="pi-top">'+
        '<div>'+
          '<div class="pi-gu">'+el.gujarati+'</div>'+
        '</div>'+
        '<div class="pi-btns">'+
          (Micro.sin ? '<button class="btn-grabar ya-dije" id="btn-g-'+i+'" onclick="yaLaDije(this)">Ya la dije</button>'
                     : '<button class="btn-grabar" id="btn-g-'+i+'" onclick="toggleGrabacion('+i+',\''+el.gujarati+'\')">🎙 Grabar</button>')+
        '</div>'+
      '</div>'+
      '<div class="spinner" id="load-'+i+'">⏳ Evaluando...</div>'+
      '<div class="eval-panel" id="eval-'+i+'">'+
        '<div class="eval-nota" id="nota-'+i+'"></div>'+
        '<div class="eval-trans" id="trans-'+i+'"></div>'+
        '<div class="eval-consejo" id="consejo-'+i+'"></div>'+
      '</div>';
    lista.appendChild(div);
  });

  document.getElementById('top-fill').style.width = Math.round((num/total)*100)+'%';
  goTo('s-n3');
}

/* sin micrófono: la dice en voz alta y sigue */
function yaLaDije(b){ b.textContent = '✓ Dicha'; b.classList.add('dicha'); }
function n3SinMicro(){ montarN3(sesionNum, sesionTotal); }
function n3ConMicro(){ Micro.con(); montarN3(sesionNum, sesionTotal); }

function toggleGrabacion(i, fraseObjetivo){
  var btn = document.getElementById('btn-g-'+i);
  if(recordingId === i){
    /* si el permiso de micrófono se negó, mediaRecorder es null o no está grabando */
    if(mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
    recordingId = null;
    btn.innerHTML = '🎙 Grabar'; btn.classList.remove('recording');
    return;
  }
  if(mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
  restaurarBotonGrabar(recordingId);   /* el ítem anterior ya no graba: que no quede en "Detener" */
  recordingId = i;
  Micro.abrir(n3SinMicro).then(function(stream){
    /* el permiso llegó tarde y el alumno ya salió o tocó otro ítem: cerrar el micrófono */
    if(recordingId !== i){ stream.getTracks().forEach(function(t){ t.stop(); }); return; }
    mediaRecorder = new MediaRecorder(stream);
    audioChunks[i] = [];
    mediaRecorder.ondataavailable = function(e){ if(e.data && e.data.size>0) audioChunks[i].push(e.data); };
    mediaRecorder.onstop = function(){
      var blob = new Blob(audioChunks[i], {type: mediaRecorder.mimeType||'audio/webm'});
      convertirYEnviar(blob, i, fraseObjetivo);
      stream.getTracks().forEach(function(t){ t.stop(); });
    };
    mediaRecorder.start();
    btn.innerHTML = '🛑 Detener'; btn.classList.add('recording');
  }).catch(function(){ if(recordingId === i) recordingId = null; });
}

function convertirYEnviar(blob, i, fraseObjetivo){
  var reader = new FileReader();
  reader.readAsDataURL(blob);
  reader.onloadend = function(){
    enviarAGemini(reader.result.split(',')[1], blob.type||'audio/webm', fraseObjetivo, i);
  };
}

function enviarAGemini(audioBase64, mimeType, fraseObjetivo, i){
  var spinner = document.getElementById('load-'+i);
  var panel   = document.getElementById('eval-'+i);
  if(spinner) spinner.style.display = 'block';
  if(panel)   panel.style.display   = 'none';
  /* Tope de 30 s: sin él, con el servidor colgado el spinner no terminaba nunca */
  var ctrl = window.AbortController ? new AbortController() : null;
  var tmr  = ctrl ? setTimeout(function(){ ctrl.abort(); }, 30000) : null;
  fetch(BACKEND_URL+'/api/evaluar-audio',{
    method:'POST', signal: ctrl ? ctrl.signal : undefined,
    headers:{'Content-Type':'application/json','x-access-token':sessionStorage.getItem('accessToken')||''},
    body: JSON.stringify({audioBase64:audioBase64, mimeType:mimeType, fraseObjetivo:fraseObjetivo})
  })
  .then(function(r){ clearTimeout(tmr); if(!r.ok) throw new Error('Error servidor'); return r.json(); })
  .then(function(data){
    document.getElementById('nota-'+i).innerHTML    = '⭐ Nota: '+data.nota+'/10';
    document.getElementById('trans-'+i).innerHTML   = 'Gemini entendió: "'+data.transcripcion+'"';
    document.getElementById('consejo-'+i).innerHTML = '💡 '+data.consejo;
    document.getElementById('nota-'+i).style.color  = data.nota>=7?'var(--saffron)':'var(--wrong-text)';
    if(panel) panel.style.display = 'block';
  })
  .catch(function(err){
    console.error(err);
    document.getElementById('nota-'+i).innerHTML = '⚠️ No se pudo conectar con Gemini';
    if(panel) panel.style.display = 'block';
  })
  .finally(function(){ if(spinner) spinner.style.display = 'none'; });
}

function verificarN3(){
  playerRef.pause();
  if(Micro.sin){
    if(document.querySelectorAll('#n3-lista .ya-dije:not(.dicha)').length){ Micro.decir('Di primero todas en voz alta.'); return; }
    mostrarResultado(100, n3Elementos.map(function(el){ return {gu:el.gujarati, ok:true}; }), 'voz'); return;
  }
  var notas=[], detalle=[], todos=true;
  n3Elementos.forEach(function(el, i){
    var notaEl = document.getElementById('nota-'+i);
    if(!notaEl || !notaEl.textContent.includes('/10')){
    /* Servidor caído en este ítem: no cuenta en la nota y deja verificar */
      if(notaEl && notaEl.textContent.indexOf('No se pudo') !== -1){ detalle.push({gu:el.gujarati,sin:true,ok:false}); return; }
      todos=false; return;
    }
    var match = notaEl.textContent.match(/(\d+(?:\.\d+)?)\/10/);
    if(match){ var n=parseFloat(match[1]); notas.push(n); detalle.push({gu:el.gujarati,nota:n,ok:n>=7}); }
  });
  if(!todos){ Micro.decir('Graba primero todas, y luego toca «Verificar».'); return; }
  if(notas.length===0){ Micro.decir('No hay conexión para darte la nota. Prueba en un rato.'); return; }
  var pct = Math.round(notas.reduce(function(a,b){return a+b;},0)/notas.length*10);
  mostrarResultado(pct, detalle, 'gemini');
}

/* ── RESULTADO ── */
function mostrarResultado(pct, detalle, modo){
  var ev = modo === 'voz' ? {emoji:'🗣️', msg:'Bien. Las dijiste en voz alta', snd:SND_OK} : evalMsg(pct);
  var id = function(x){ return document.getElementById(x); }, bien = detalle.filter(function(d){ return d.ok; }).length, n = detalle.length;
  sfx.src = ev.snd; sfx.play().catch(function(){});
  id('res-emoji').textContent = ev.emoji;
  id('res-msg').textContent   = ev.msg;
  /* en palabras, no «Resultado: 0%» (27-dic-2026) */
  id('res-pct').textContent   = modo === 'voz' ? 'Sin micrófono no hay nota, pero la práctica cuenta.' :
    modo === 'gemini' || modo === 'gemini5' ? 'Tu nota: ' + String(Math.round(pct)/10).replace('.', ',') + ' de 10' :
    'Acertaste ' + bien + ' de ' + n + (modo === 'dictado' ? ' a la primera' : '');

  var html = '';
  detalle.forEach(function(d){
    var val;
    if(modo === 'voz') val = '✓';
    else if(modo === 'gemini' || modo === 'gemini5') val = d.sin ? 'Sin conexión' : '⭐ '+d.nota+' de 10';
    else if(modo === 'opciones') val = d.ok?'✓ Correcto':'✗ Incorrecto';
    else if(modo === 'dictado') val = d.ok ? '✓ A la primera' : d.usuario === '(saltada)' ? 'Saltada' : d.usuario === '(vista)' ? 'Viste la respuesta' : 'En otro intento';
    else { var v = nivelActual === 2 ? 'se dice '+veces(d.real) : 'hay '+d.real; val = d.ok ? '✓ '+v.charAt(0).toUpperCase()+v.slice(1) : 'Contaste '+d.usuario+' y '+v; }
    html += '<div class="detalle-fila"><span class="df-gu">'+d.gu+'</span><span class="'+(d.ok?'df-ok':'df-err')+'">'+val+'</span></div>';
  });
  id('res-detalle').innerHTML = html;
  id('res-oir').hidden = !(modo === 'conteo' && nivelActual === 2);
  id('res-texto').hidden = !(modo === 'conteo' && nivelActual === 1);
  if(!id('res-texto').hidden){
    var caja = id('res-texto-gu'), quienes = detalle.map(function(d){ return d.gu; }); caja.textContent = ''; caja.appendChild(pintarEnTexto(textoActual, quienes));
    document.querySelectorAll('#res-detalle .df-gu').forEach(function(e, k){ e.classList.add('mk'+k); });
  }

  var haySiguiente = sesionNum < sesionTotal;
  var btnSig       = document.getElementById('btn-siguiente-sesion');
  /* al fallar se ofrece reintentar también en la última sesión (antes solo quedaba "Menú de niveles") */
  btnSig.style.display = (haySiguiente || pct < 81) ? 'block' : 'none';
  if(pct < 81){
    btnSig.textContent = '🔄 Intentar de nuevo';
    btnSig.onclick     = repetirSesion;
  } else {
    btnSig.textContent = 'Siguiente sesión →';
    btnSig.onclick     = siguienteSesion;
  }
  goTo('s-resultado');

  // BUG CORREGIDO: era 'data.sonido_victoria' (fuera de scope) → 'DATA.sonido_victoria'
  if(pct >= 81){
    if(window.Progreso) Progreso.hecho();
    if(modo !== 'voz') revisarVictoria(pct, DATA.sonido_victoria, DATA.programa_efecto_victoria, _leccion);
  }
}

function siguienteSesion(){ elegirSesion(); }

function repetirSesion(){
  if(nivelActual===1)      montarN1(sesionNum, sesionTotal);
  else if(nivelActual===2) montarN2(sesionNum, sesionTotal);
  else if(nivelActual===3) montarN3(sesionNum, sesionTotal);
  else if(nivelActual===4) montarN4(sesionNum, sesionTotal);
  else                     montarN5(sesionNum, sesionTotal);
}

/* ── NIVEL 4 · DICTADO DE ORACIONES ── */
var n4Sesiones=[], n4Idx=0, n4Aciertos=0, n4Detalle=[];
var n4Actual=null;

function sinPuntuacion(s){ return s.replace(/[?!.,¿¡]/g, ''); }

/* Junta las palabras de todas las oraciones del nivel para usarlas como distractores */
function n4BancoGlobal(){
  var set={};
  (DATA.nivel4.sesiones||[]).forEach(function(s){
    (s.oracion_completa||'').split(/\s+/).forEach(function(p){ if(p) set[p]=true; });
  });
  return Object.keys(set);
}

function montarN4(num, total){
  document.getElementById('n4-badge').textContent = 'Dictado · Sesión '+num+' de '+total;
  n4Sesiones = DATA.nivel4.sesiones || [];
  n4Idx=0; n4Aciertos=0; n4Detalle=[];
  var instr = DATA.nivel4.instruccion || 'Escucha el audio y toca las palabras en el orden correcto.';
  var elInstr = document.getElementById('n4-instruccion');
  if(elInstr) elInstr.textContent = instr;
  actualizarTopProgress();
  n4NuevaOracion();
  goTo('s-n4');
}

function n4NuevaOracion(){
  if(n4Idx >= n4Sesiones.length){
    var pct = n4Sesiones.length ? Math.round((n4Aciertos/n4Sesiones.length)*100) : 0;
    mostrarResultado(pct, n4Detalle, 'dictado');
    return;
  }
  n4Actual     = n4Sesiones[n4Idx];
  document.getElementById('n4-progreso').textContent = 'Oración '+(n4Idx+1)+' de '+n4Sesiones.length;

  /* Fichas: palabras de la oración + distractores del banco global, sin repetir */
  var correctas = n4Actual.oracion_completa.split(/\s+/).filter(Boolean);
  var banco = n4BancoGlobal();
  /* excluir distractores que solo difieren en puntuación ("છે" vs "છે?"): se oyen igual */
  var _base = correctas.map(sinPuntuacion);
  var extra = shuffle(banco.filter(function(p){ return _base.indexOf(sinPuntuacion(p))===-1; })).slice(0,3);
  var fichas = shuffle(correctas.concat(extra));

  function anota(primera, intento){ n4Detalle.push({gu:n4Actual.oracion_completa, ok:primera, usuario:intento, real:correctas.join(' ')}); }
  function sigue(){ n4Idx++; n4NuevaOracion(); }
  var id = function(x){ return document.getElementById(x); };
  window.scrollTo(0, 0); id('n4-instruccion').hidden = n4Idx > 0;
  Fichas.armar({ zona:id('n4-build'), banco:id('n4-bank'), aviso:id('n4-feedback'), acciones:id('n4-acciones'),
    correctas:correctas, fichas:fichas, ficha:'ficha-dictado gu', puesta:'ficha-puesta gu', usada:'usada', vacia:'vacia',
    traduccion:n4Actual.espanol||'', oir:n4Actual.audio_oracion_completa ? n4Reproducir : null,
    tocar:function(){ var b=id('n4-play'); if(b) b.classList.remove('sonando'); playerRef.onended=null; },
    bien:function(primera){ sfx.src=SND_OK; sfx.play().catch(function(){}); if(primera) n4Aciertos++; },   /* cuenta como acierto solo si no hubo fallo previo */
    mal:function(){ sfx.src=SND_ERR; sfx.play().catch(function(){}); },
    resuelta:function(primera, vista, intento){ anota(primera, vista ? '(vista)' : intento || '—'); },
    seguir:sigue, saltar:function(){ anota(false, '(saltada)'); sigue(); } });
  luego(n4Reproducir, 400);
}

function n4Reproducir(){
  if(!n4Actual || !n4Actual.audio_oracion_completa) return;
  var btn=document.getElementById('n4-play');
  if(btn) btn.classList.add('sonando');
  playerRef.src=n4Actual.audio_oracion_completa;
  playerRef.play().catch(function(){});
  playerRef.onended=function(){ playerRef.onended=null; if(btn) btn.classList.remove('sonando'); };
}

/* ── NIVEL 5 ── */
var n5Preguntas=[];

function montarN5(num, total){
  document.getElementById('n5-badge').textContent = 'Nivel 5 · Sesión '+num+' de '+total;
  var vid = document.getElementById('n5-video');
  vid.src = sesionData.video; vid.load();
  n5Preguntas  = sesionData.preguntas || [];
  detenerGrabacionActiva();
  audioChunks  = {};
  recordingId  = null;
  actualizarTopProgress();
  montarPreguntasN5();
  goTo('s-n5');
}

function montarPreguntasN5(){
  var lista = document.getElementById('n5-respuesta-wrap');
  lista.innerHTML = '';

  n5Preguntas.forEach(function(p, i){
    var div       = document.createElement('div');
    div.className = 'pronuncia-item';
    div.innerHTML =
      '<div class="pi-top">'+
        '<div class="pi-flex">'+                                     /* sustituye style="flex:1" */
          '<div class="pi-pregunta-label">Pregunta '+(i+1)+'</div>'+ /* sustituye style="font-size:0.75rem;..." */
          '<div class="pi-gu pi-gu-grande gu">'+p.pregunta+'</div>'+ /* sustituye style="font-size:1.6rem" */
        '</div>'+
        '<div class="pi-btns">'+
          '<button class="btn-grabar" id="btn-g5-'+i+'" onclick="toggleGrabacionN5('+i+')">🎙 Grabar</button>'+
        '</div>'+
      '</div>'+
      '<div class="spinner" id="load5-'+i+'">⏳ Evaluando...</div>'+
      '<div class="eval-panel" id="eval5-'+i+'">'+
        '<div class="eval-nota"    id="nota5-'+i+'"></div>'+
        '<div class="eval-trans"   id="trans5-'+i+'"></div>'+
        '<div class="eval-consejo" id="consejo5-'+i+'"></div>'+
      '</div>';
    lista.appendChild(div);
  });

  document.getElementById('n5-btn-verificar-row').style.display = 'flex';
}

function toggleGrabacionN5(i){
  var correcta = n5Preguntas[i] ? n5Preguntas[i].correcta : '';
  var pregunta  = n5Preguntas[i] ? n5Preguntas[i].pregunta  : '';
  var btn = document.getElementById('btn-g5-'+i);
  if(recordingId === 'n5-'+i){
    if(mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
    recordingId=null;
    btn.innerHTML='🎙 Grabar'; btn.classList.remove('recording');
    return;
  }
  if(mediaRecorder && mediaRecorder.state==='recording') mediaRecorder.stop();
  restaurarBotonGrabar(recordingId);   /* el ítem anterior ya no graba */
  recordingId='n5-'+i;
  Micro.abrir().then(function(stream){
    if(recordingId !== 'n5-'+i){ stream.getTracks().forEach(function(t){t.stop();}); return; }   /* permiso tardío: ya no toca grabar */
    mediaRecorder=new MediaRecorder(stream);
    audioChunks[i]=[];
    mediaRecorder.ondataavailable=function(e){ if(e.data&&e.data.size>0) audioChunks[i].push(e.data); };
    mediaRecorder.onstop=function(){
      var blob=new Blob(audioChunks[i],{type:mediaRecorder.mimeType||'audio/webm'});
      convertirYEnviarN5(blob,i,correcta,pregunta);
      stream.getTracks().forEach(function(t){t.stop();});
    };
    mediaRecorder.start();
    btn.innerHTML='🛑 Detener'; btn.classList.add('recording');
  }).catch(function(){ if(recordingId === 'n5-'+i) recordingId=null;});
}

function convertirYEnviarN5(blob,i,correcta,pregunta){
  var reader=new FileReader();
  reader.readAsDataURL(blob);
  reader.onloadend=function(){
    enviarAGeminiN5(reader.result.split(',')[1],blob.type||'audio/webm',correcta,pregunta,i);
  };
}

function enviarAGeminiN5(audioBase64,mimeType,correcta,pregunta,i){
  var spinner=document.getElementById('load5-'+i);
  var panel=document.getElementById('eval5-'+i);
  if(spinner) spinner.style.display='block';
  if(panel)   panel.style.display='none';
  var ctrl = window.AbortController ? new AbortController() : null;   /* tope de 30 s, como en N3 */
  var tmr  = ctrl ? setTimeout(function(){ ctrl.abort(); }, 30000) : null;
  fetch(BACKEND_URL+'/api/evaluar-audio',{
    method:'POST', signal: ctrl ? ctrl.signal : undefined,
    headers:{'Content-Type':'application/json','x-access-token':sessionStorage.getItem('accessToken')||''},
    body:JSON.stringify({audioBase64,mimeType,fraseObjetivo:correcta,pregunta})
  })
  .then(function(r){clearTimeout(tmr);if(!r.ok)throw new Error('Error');return r.json();})
  .then(function(data){
    document.getElementById('nota5-'+i).innerHTML   ='⭐ Nota: '+data.nota+'/10';
    document.getElementById('trans5-'+i).innerHTML  ='Gemini entendió: "'+data.transcripcion+'"';
    document.getElementById('consejo5-'+i).innerHTML='💡 '+data.consejo;
    document.getElementById('nota5-'+i).style.color =data.nota>=7?'var(--saffron)':'var(--wrong-text)';
    if(panel) panel.style.display='block';
  })
  .catch(function(){
    document.getElementById('nota5-'+i).innerHTML='⚠️ No se pudo conectar con Gemini.';
    if(panel) panel.style.display='block';
  })
  .finally(function(){if(spinner) spinner.style.display='none';});
}

function verificarN5(){
  playerRef.pause();
  var notas=[],detalle=[],todos=true;
  n5Preguntas.forEach(function(p,i){
    var notaEl=document.getElementById('nota5-'+i);
    if(!notaEl||!notaEl.textContent.includes('/10')){
      if(notaEl && notaEl.textContent.indexOf('No se pudo') !== -1){ notas.push(0); detalle.push({gu:p.pregunta,nota:0,ok:false}); return; }  /* servidor caído: cuenta 0 */
      todos=false;return;
    }
    var match=notaEl.textContent.match(/(\d+(?:\.\d+)?)\/10/);
    if(match){var n=parseFloat(match[1]);notas.push(n);detalle.push({gu:p.pregunta,nota:n,ok:n>=7});}
  });
  if(!todos||notas.length===0){Micro.decir('Graba primero todas, y luego toca «Verificar».');return;}
  mostrarResultado(Math.round(notas.reduce(function(a,b){return a+b;},0)/notas.length*10),detalle,'gemini5');
}

function repetirSesionN5(){ montarN5(sesionNum, sesionTotal); }

/* ══════ NIVEL 6 · DICTADO BACKWARDS (escucha y repite, sin evaluación) ══════ */
var n6Oraciones = [], n6Oidx = 0, n6Fidx = 0;

function iniciarN6(){
  nivelActual = 6;
  var d = DATA.nivel6 || {};
  n6Oraciones = d.oraciones || [];
  if(n6Oraciones.length === 0){ goTo('s-inicio'); return; }
  var instr = document.getElementById('n6-instruccion');
  if(instr) instr.textContent = d.instruccion || '';
  n6MostrarFragmento(0, 0);
  goTo('s-n6');
}

function n6MostrarFragmento(oidx, fidx){
  n6Oidx = oidx; n6Fidx = fidx;
  var frags = n6Oraciones[oidx].fragmentos || [];
  var frag  = frags[fidx] || {};
  document.getElementById('n6-badge').textContent    = 'Frase ' + (oidx+1) + ' de ' + n6Oraciones.length;
  document.getElementById('n6-progreso').textContent = 'Parte ' + (fidx+1) + ' de ' + frags.length;
  document.getElementById('n6-cierre').style.display        = 'none';
  document.getElementById('n6-fragmento-wrap').style.display = 'flex';
  document.getElementById('n6-texto').textContent = frag.texto || '';
  var esUltimo = (fidx === frags.length - 1);
  document.getElementById('n6-siguiente').textContent = esUltimo ? 'Ver la frase completa \u2192' : 'Siguiente \u2192';
  luego(n6Reproducir, 350);
}

function n6Reproducir(){
  var frag = (n6Oraciones[n6Oidx].fragmentos || [])[n6Fidx];
  if(!frag || !frag.audio) return;
  var btn = document.getElementById('n6-escuchar');
  if(btn) btn.classList.add('sonando');
  playerRef.src = frag.audio;
  playerRef.onended = function(){ playerRef.onended = null; if(btn) btn.classList.remove('sonando'); };
  playerRef.play().catch(function(){});
}
function n6Repetir(){ n6Reproducir(); }

function n6Siguiente(){
  var frags = n6Oraciones[n6Oidx].fragmentos || [];
  if(n6Fidx < frags.length - 1) n6MostrarFragmento(n6Oidx, n6Fidx + 1);
  else n6MostrarCierre();
}

function n6MostrarCierre(){
  var oracion = n6Oraciones[n6Oidx];
  document.getElementById('n6-fragmento-wrap').style.display = 'none';
  document.getElementById('n6-cierre').style.display = 'flex';
  document.getElementById('n6-cierre-gu').textContent = oracion.oracion_completa || '';
  document.getElementById('n6-cierre-es').textContent = oracion.espanol || '';
  document.getElementById('n6-progreso').textContent = '';
  var esUltimaOracion = (n6Oidx === n6Oraciones.length - 1);
  document.getElementById('n6-siguiente-cierre').textContent = esUltimaOracion ? '\u2713 Terminar' : 'Siguiente frase \u2192';
  luego(n6ReproducirCierre, 300);
}

function n6ReproducirCierre(){
  var frags = n6Oraciones[n6Oidx].fragmentos || [];
  var ultimo = frags[frags.length - 1];
  if(ultimo && ultimo.audio){ playerRef.src = ultimo.audio; playerRef.play().catch(function(){}); }
}

function n6SiguienteOracion(){
  if(n6Oidx < n6Oraciones.length - 1) n6MostrarFragmento(n6Oidx + 1, 0);
  else goTo('s-inicio');   /* "Terminar" vuelve al menú de niveles, como el resto de niveles */
}

/* ── Progreso ── */
function actualizarTopProgress(){
  document.getElementById('top-fill').style.width =
    sesionTotal > 0 ? Math.round((sesionNum/sesionTotal)*100)+'%' : '0%';
}

/* ── Verificar disponibilidad de niveles ── */
function verificarBotonesNivel(){
  function nivelTieneContenido(d){
    if(!d) return false;
    if(d.sesiones && d.sesiones.length) return true;
    if(d.texto && d.elementos && d.elementos.length) return true;
    if(d.elementos && d.elementos.length) return true;
    if(d.oraciones && d.oraciones.length) return true;
    return false;
  }
  [1,2,3,4,6].forEach(function(n){
    var btn = document.getElementById('btn-nivel-'+n);
    if(!btn) return;
    if(!nivelTieneContenido(datosNivel(n))){
      btn.classList.add('disabled');
      var sub = btn.querySelector('.sub');
      if(sub) sub.textContent = 'No disponible para esta lección';
    }
  });
  
  var btnVideo = document.getElementById('btn-video-jw');
  if(btnVideo){
    if(DATA.video_jw){
      btnVideo.href = 'video_jw.html?leccion=' + _leccionRaw;
    } else {
      btnVideo.classList.add('disabled');
      var subV = btnVideo.querySelector('.sub');
      if(subV) subV.textContent = 'No disponible para esta lección';
    }
  }

  var btnCantar = document.getElementById('btn-cantar-jw');
  if(btnCantar){
    if(DATA.cantar_jw){
      btnCantar.href = 'cantar_jw.html?leccion=' + _leccionRaw;
    } else {
      btnCantar.classList.add('disabled');
      var subC = btnCantar.querySelector('.sub');
      if(subC) subC.textContent = 'No disponible para esta lección';
    }
  }
}

/* ── Init ── */
fetch(JSON_URL)
  .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); })
  .then(function(data){
    DATA = data;
    verificarBotonesNivel();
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
