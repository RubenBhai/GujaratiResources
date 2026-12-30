const player  = document.getElementById('player');
const sfx     = document.getElementById('sfx');
const SND_OK  = 'audios/clase_1_1/Clase_1_1_Correcto.mp3';
const SND_ERR = 'audios/clase_1_1/Clase_1_1_Incorrecto.mp3';

const _params        = new URLSearchParams(location.search);
const _jsonKey       = _params.get('json') || '';
const _matchLeccion  = _jsonKey.match(/Leccion_(\d+_\d+_\d+)/);
const _folderLeccion = _matchLeccion ? _matchLeccion[1] : '';
const _leccionRaw    = _folderLeccion.replace(/_/g, '.');
const navMapa        = document.getElementById('nav-mapa');
navMapa.href         = 'guia_navegacion.html?leccion=' + _leccionRaw;

const _repasoParam   = _params.get('repaso')   || '';
const _palabrasParam = _params.get('palabras') || '';
const _nextUrl       = _params.get('next')     || '';
const MODO_REPASO    = !!_repasoParam || !!_palabrasParam;
const _lecRepaso     = (_repasoParam || _palabrasParam).replace(/\./g, '_');

const JSON_URL = _palabrasParam
  ? 'data/' + _lecRepaso + '/reto_flash_Leccion_' + _lecRepaso + '_palabras.json'
  : (_repasoParam
      ? 'data/' + _lecRepaso + '/reto_flash_Leccion_' + _lecRepaso + '_repaso.json'
      : (_jsonKey && _folderLeccion
          ? 'data/' + _folderLeccion + '/reto_flash_' + _jsonKey + '.json'
          : (_jsonKey ? 'data/reto_flash_' + _jsonKey + '.json' : '')));

if(MODO_REPASO) navMapa.href = 'guia_navegacion.html?leccion=' + (_repasoParam || _palabrasParam);

let letters       = [];
let extras        = [];
let LetrasYFrases = [];
let hayFaseC      = false;
let B_TOTAL       = 10;
let C_ROUNDS      = 10;

var REPASO_CFG = {};

function shuffle(a){ return a.slice().sort(function(){ return Math.random()-0.5; }); }

/* Gujarati + significado. Solo font-size permanece inline (es dinámico). */
function htmlConSignificado(item, sigRem){
  var sig = item.significado
    ? '<div class="guj-sig" style="font-size:' + sigRem + 'rem;">' + item.significado + '</div>'
    : '';
  return '<div class="guj-card-content"><div>' + item.letter + '</div>' + sig + '</div>';
}

/* Baraja el conjunto completo y lo recorre; cuando se agota, vuelve a barajar.
   Garantiza que todos los símbolos aparezcan antes de repetir ninguno, y evita
   que el primero de una baraja nueva sea igual al último de la anterior. */
function indicesAleatorios(cantidad){
  var total = LetrasYFrases.length, out = [], bolsa = [];
  if(total === 0) return out;

  function rellenarBolsa(evitarPrimero){
    bolsa = shuffle(base());
    if(bolsa.length > 1 && evitarPrimero !== null && bolsa[0] === evitarPrimero){
      bolsa.push(bolsa.shift());   /* si el primero repite el anterior, va al final */
    }
  }
  function base(){
    var a = [];
    for(var i = 0; i < total; i++) a.push(i);
    return a;
  }

  for(var i = 0; i < cantidad; i++){
    if(bolsa.length === 0) rellenarBolsa(out.length ? out[out.length-1] : null);
    out.push(bolsa.shift());
  }
  return out;
}

function goTo(id){
  /* Al salir de la fase C (← Volver) cancelar la ronda pendiente para que no suene en otra pantalla */
  if(id !== 'screen-c' && typeof cTimer !== 'undefined' && cTimer){ clearTimeout(cTimer); cTimer=null; }
  document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

/* ── INTRO ── */
function montarIntro(){
  if(MODO_REPASO){
    var unidad = REPASO_CFG.unidad || 'letras';
    document.querySelector('#s-intro h1').textContent =
      REPASO_CFG.titulo || 'Repaso final de lectura';
    document.getElementById('intro-desc').textContent =
      'Verás las ' + contarReales() + ' ' + unidad + (GRUPOS.length > 1 ? ', en ' + GRUPOS.length + ' grupos cortos,' : '') + ' ' + R_VUELTAS + ' veces cada una.' +
      (gIdx ? ' Vas por el grupo ' + (gIdx + 1) + '.' : '');
    document.querySelector('#screen-repaso .badge').textContent =
      REPASO_CFG.badge || 'Repaso final';
    document.querySelector('#screen-repaso .lead').textContent =
      'Pronuncia lo que se ilumina. Luego escucharás la respuesta.';
    document.getElementById('btn-empezar').onclick = iniciarRepaso;
    return;
  }
  var n = LetrasYFrases.length;
  var cuenta = n + (n===1 ? ' símbolo para practicar.' : ' símbolos para practicar.');
  /* Opcional en el JSON: "titulo", "badge" e "intro" (p. ej. el reto de contraste).
     Si no vienen, la pantalla queda como siempre. */
  if(REPASO_CFG.titulo) document.querySelector('#s-intro h1').textContent = REPASO_CFG.titulo;
  if(REPASO_CFG.badge)  document.querySelector('#s-intro .badge').textContent = REPASO_CFG.badge;
  document.getElementById('intro-desc').textContent = REPASO_CFG.intro ? (REPASO_CFG.intro + ' ' + cuenta) : cuenta;
}

function iniciarFaseB(){ goTo('screen-b'); initB(); }

/* ── FASE B ── */
var bIdx=0, bQueue=[], bTimer=null, bCardBaseFont=null, audiosB=[];

function initB(){
  bIdx = 0;
  var idx = indicesAleatorios(B_TOTAL);
  bQueue  = idx.map(function(i){ return LetrasYFrases[i]; });
  audiosB = bQueue.map(function(o){ return o.audio; });
  document.getElementById('btn-saltar-b').textContent = hayFaseC ? '¡Vamos a emparejar! →' : 'Terminar →';
  bShowCard();
}

function bShowCard(){
  if(bTimer) clearTimeout(bTimer);
  var item = bQueue[bIdx];
  document.getElementById('b-progress').textContent = (bIdx+1)+' de '+B_TOTAL;
  var card = document.getElementById('b-card');
  var ans  = document.getElementById('b-answer');
  var bar  = document.getElementById('b-timer');

  card.innerHTML = htmlConSignificado(item, 1.8);
  if(bCardBaseFont===null) bCardBaseFont = parseFloat(getComputedStyle(card).fontSize);
  caber(card, bCardBaseFont);
  card.classList.remove('reveal');
  ans.textContent=''; ans.classList.remove('visible');

  var prev = document.getElementById('btn-b-prev');
  if(bIdx===0) prev.classList.add('btn-disabled');
  else         prev.classList.remove('btn-disabled');

  bar.style.transition='none'; bar.style.transform='scaleX(1)';
  requestAnimationFrame(function(){ requestAnimationFrame(function(){
    bar.style.transition='transform 2s linear'; bar.style.transform='scaleX(0)';
  }); });
  bTimer = setTimeout(function(){ bReveal(item); }, 2000);
}

/* La letra se achica solo si no cabe a lo ancho (27-dic-2026). Antes bastaba con 4 signos: justo las sílabas nuevas con letra unida salían al 60 % */
function caber(caja, tam){
  var g = caja.querySelector('.guj-card-content > div'), w; if(!g) return;
  caja.style.fontSize = tam + 'px'; g.style.cssText = 'white-space:nowrap;display:inline-block';
  w = caja.clientWidth - 24; if(g.offsetWidth > w && w > 0) caja.style.fontSize = Math.floor(tam * w / g.offsetWidth) + 'px';
}

/* Tocar la tarjeta repite el audio; solo «Siguiente» pasa a la otra */
function bOir(){ if(bTimer){ clearTimeout(bTimer); bTimer = null; } bReveal(bQueue[bIdx]); }

function bReveal(item){
  document.getElementById('b-card').classList.add('reveal');
  var ans = document.getElementById('b-answer');
  ans.textContent=item.answer || ''; if(item.answer) ans.classList.add('visible');   /* lectura solo en letras y sílabas (sin romanización en palabras, 8-dic-2026) */
  player.src=audiosB[bIdx]; player.playbackRate=1.0; player.play().catch(function(){});
}

function bPrev(){
  player.pause(); player.currentTime=0;
  if(bIdx>0){ bIdx--; bShowCard(); }
}

function bNext(){
  player.pause(); player.currentTime=0;
  bIdx++;
  if(bIdx<B_TOTAL) bShowCard();
  else             terminarFaseB();
}

function terminarFaseB(){
  if(bTimer) clearTimeout(bTimer);
  player.pause();
  if(hayFaseC){ goTo('screen-c'); initC(); }
  else         { mostrarResultadoFinal(); }
}

/* ── FASE C ── */
var cIdx=0, cScore=0, cCurrentItem=null, cLayout=[], cLocked=false, audiosC=[];
var cTimer=null, cFallo=false;   /* cFallo: hubo error en la ronda actual → no suma */

function initC(){
  var idx    = indicesAleatorios(C_ROUNDS);
  var cQueue = idx.map(function(i){ return LetrasYFrases[i]; });
  audiosC    = cQueue.map(function(o){ return o.audio; });
  window._cQueue = cQueue;
  cIdx=0; cScore=0; cLocked=false;
  document.getElementById('c-score').textContent = '0';
  document.getElementById('c-total').textContent = C_ROUNDS;
  cShowRound();
}

function cShowRound(){
  if(cIdx>=C_ROUNDS){ mostrarResultadoFinal(); return; }
  cLocked=false;
  cFallo=false;
  cCurrentItem = window._cQueue[cIdx];

  var numBotones   = Math.min(4, LetrasYFrases.length);
  var distractores = shuffle(LetrasYFrases.filter(function(l){ return l.letter!==cCurrentItem.letter; })).slice(0, numBotones-1);
  var pool         = shuffle(distractores.concat([cCurrentItem]));
  cLayout          = pool.map(function(l){ return LetrasYFrases.indexOf(l); });

  var cont = document.getElementById('match-letters-container');
  cont.innerHTML='';
  for(var i=0; i<pool.length; i++){
    var btn       = document.createElement('button');
    btn.className = 'match-btn';
    btn.id        = 'mb-'+i;
    btn.innerHTML = htmlConSignificado(pool[i], 1.2);
    btn.onclick   = (function(idx){ return function(){ matchTap(idx); }; })(i);
    cont.appendChild(btn);
    caber(btn, parseFloat(getComputedStyle(btn).fontSize));
  }
  document.getElementById('c-prompt').innerHTML='&nbsp;';
  var rondaIdx = cIdx;   /* si la ronda ya cambió (acierto rápido) o se salió de C (← Volver), no reproducir */
  setTimeout(function(){ if(rondaIdx!==cIdx || cLocked || !document.getElementById('screen-c').classList.contains('active')) return; player.src=audiosC[cIdx]; player.play().catch(function(){}); }, 300);
}

function matchReplay(){ player.src=audiosC[cIdx]; player.play().catch(function(){}); }

function matchTap(btnIdx){
  if(cLocked) return;
  var tapped  = LetrasYFrases[cLayout[btnIdx]]; if(!tapped) return;
  var correct = tapped.letter===cCurrentItem.letter;
  var btn     = document.getElementById('mb-'+btnIdx);
  if(correct){
    cLocked=true;
    btn.classList.add('correct');
    if(!cFallo) cScore++;   /* solo cuenta si acertó a la primera */
    document.getElementById('c-score').textContent = cScore;
    document.getElementById('c-prompt').innerHTML  = '✔ ¡Correcto!' + (cCurrentItem.answer ? ' — <strong>'+cCurrentItem.answer+'</strong>' : '');
    sfx.src=SND_OK; sfx.play().catch(function(){});
    cIdx++;
    cTimer = setTimeout(function(){ cTimer=null; cShowRound(); }, 1200);
  } else {
    btn.classList.add('wrong');
    cFallo=true;
    document.getElementById('c-prompt').innerHTML='✖ ¡Inténtalo de nuevo!';
    sfx.src=SND_ERR; sfx.play().catch(function(){});
    var rondaIdx = cIdx;
    setTimeout(function(){
      btn.classList.remove('wrong');
      if(rondaIdx!==cIdx || !document.getElementById('screen-c').classList.contains('active')) return;   /* ya pasó de ronda o salió de C */
      player.src=audiosC[cIdx]; player.play().catch(function(){});
    }, 1000);
  }
}

/* ── FASE REPASO (cuadrícula de lectura) ── */
var rQueue = [], rIdx = 0, rDetenido = false;
var rTimer1 = null, rTimer2 = null, rTimer3 = null, rTimer4 = null;
var R_VUELTAS = 2, R_ESPERA_MS = 1500, R_PAUSA_MS = 500, R_ANSWER_MS = 1000;
var R_COLUMNAS = 4, R_ESTILO = '';
var rToken = 0;

function esVacia(o){ return !o || o.vacia === true || !o.letter; }

function contarReales(){
  var n = 0;
  for(var i = 0; i < LetrasYFrases.length; i++) if(!esVacia(LetrasYFrases[i])) n++;
  return n;
}

/* ── GRUPOS (27-dic-2026). Rubén, 12:48: en la 1.4.3 «se colocaron casi todo el abecedario… en una sola pantalla. Fue muy difícil estar desplazando la pantalla
   arriba y abajo. Allí podemos crear subgrupos de esa misma prueba en varias páginas». Cada grupo cabe entero en el teléfono: 12 letras (3 filas) u 8 palabras (4 filas) como mucho,
   repartidas parejo y en el orden del JSON (primero lo nuevo de la lección). Al terminar un grupo se descansa: repetirlo o seguir. Se recuerda por cuál iba. */
var GRUPOS = [], gIdx = 0, gHechos = {};
var G_CLAVE = 'repaso_grupo:' + (_repasoParam || _palabrasParam) + (_palabrasParam ? ':palabras' : '');

function formarGrupos(){
  var reales = [], max = R_COLUMNAS * (R_COLUMNAS <= 2 ? 4 : 3), n, g, i, k = 0;
  for(i = 0; i < LetrasYFrases.length; i++) if(!esVacia(LetrasYFrases[i])) reales.push(i);
  n = Math.ceil(reales.length / max) || 1; GRUPOS = [];
  for(g = 0; g < n; g++){ var t = Math.ceil((reales.length - k) / (n - g)); GRUPOS.push(reales.slice(k, k + t)); k += t; }
  gIdx = 0; try { gIdx = +(localStorage.getItem(G_CLAVE) || 0); } catch(e) {}
  if(!(gIdx > 0 && gIdx < n)) gIdx = 0;
  for(i = 0; i < gIdx; i++) gHechos[i] = 1;
}

function recordarGrupo(g){ try { if(g > 0 && g < GRUPOS.length) localStorage.setItem(G_CLAVE, g); else localStorage.removeItem(G_CLAVE); } catch(e) {} }

function pintarGrupos(){
  var c = document.getElementById('rg-grupos'), b = document.querySelector('#screen-repaso .badge'), varios = GRUPOS.length > 1;
  c.hidden = !varios; b.hidden = varios; if(!varios) return;
  c.innerHTML = '<span>Grupo</span>';
  GRUPOS.forEach(function(x, g){
    var o = document.createElement('button'); o.type = 'button';
    o.className = (g === gIdx ? 'va' : '') + (gHechos[g] ? ' ya' : '');
    o.textContent = gHechos[g] && g !== gIdx ? '✓' : g + 1;
    o.setAttribute('aria-label', 'Grupo ' + (g + 1) + ' de ' + GRUPOS.length + (gHechos[g] ? ', hecho' : '')); if(g === gIdx) o.setAttribute('aria-current', 'step');
    o.onclick = function(){ irAGrupo(g); };
    c.appendChild(o);
  });
}

function irAGrupo(g){ gIdx = g; reiniciarRepaso(); }

/* Si el teléfono es bajito, las casillas se achican un poco: el grupo y sus botones se ven sin mover la pantalla */
function ajustarAlto(){
  var cont = document.getElementById('repaso-grid'); cont.style.removeProperty('--celda-alto'); cont.classList.remove('bajito');
  var celda = cont.querySelector('.repaso-celda'); if(!celda) return;
  var filas = Math.ceil(GRUPOS[gIdx].length / R_COLUMNAS), sobra = document.documentElement.scrollHeight - window.innerHeight;
  if(sobra <= 0) return;
  cont.style.setProperty('--celda-alto', Math.max(R_COLUMNAS <= 2 ? 52 : 58, Math.floor(celda.offsetHeight - sobra / filas)) + 'px'); cont.classList.add('bajito');
}

/* El orden del JSON es el orden de la cuadrícula. */
function montarGridRepaso(){
  var cont = document.getElementById('repaso-grid');
  cont.innerHTML = '';

  cont.style.gridTemplateColumns = 'repeat(' + R_COLUMNAS + ',1fr)';
  cont.className = 'repaso-grid' + (R_ESTILO ? ' grid-' + R_ESTILO : '');

  pintarGrupos();
  for(var k = 0; k < GRUPOS[gIdx].length; k++){
    var i = GRUPOS[gIdx][k], c = document.createElement('div');
    c.id = 'rc-' + i;
    c.className = 'repaso-celda';
    c.innerHTML = '<span class="rc-letra">' + LetrasYFrases[i].letter + '</span>' +
                  '<span class="rc-timer" id="rt-' + i + '"><i></i></span>' +
                  '<span class="rc-answer" id="ra-' + i + '"></span>';
    cont.appendChild(c);
  }
}

/* Las vueltas del grupo, barajadas; evita repetir el mismo cuadrante en la unión entre vueltas. */
function construirColaRepaso(){
  var base = GRUPOS[gIdx].slice();
  var cola = [], prev = -1;
  for(var v = 0; v < R_VUELTAS; v++){
    var idx = shuffle(base);
    if(idx.length > 1 && idx[0] === prev){ var t = idx[0]; idx[0] = idx[1]; idx[1] = t; }
    prev = idx[idx.length - 1];
    cola = cola.concat(idx);
  }
  return cola;
}

function iniciarRepaso(){
  goTo('screen-repaso');
  reiniciarRepaso();
}

function rSiguiente(){
  if(rDetenido) return;
  if(rIdx >= rQueue.length){ finalizarRepaso(); return; }
  
  var miToken = rToken;
  var i     = rQueue[rIdx];
  var celda = document.getElementById('rc-' + i);
  var ansEl = document.getElementById('ra-' + i);

  var timEl = document.getElementById('rt-' + i);
  var timBar = timEl.querySelector('i');

  celda.classList.add('activa');

  timBar.style.transition = 'none';
  timBar.style.transform  = 'scaleX(1)';
  timEl.classList.add('visible');
  requestAnimationFrame(function(){ requestAnimationFrame(function(){
    timBar.style.transition = 'transform ' + (R_ESPERA_MS / 1000) + 's linear';
    timBar.style.transform  = 'scaleX(0)';
  }); });

  if(celda.scrollIntoView) celda.scrollIntoView({ block:'nearest', behavior:'smooth' });
  avanceRepaso((rIdx + 1) / rQueue.length);

  rTimer1 = setTimeout(function(){
    if(rDetenido || miToken !== rToken) return;
    celda.classList.add('sonando');

    /* Lectura de la letra o sílaba (las palabras no la llevan): aparece con el audio y dura exactamente R_ANSWER_MS */
    var tInicioAudio = Date.now();
    ansEl.textContent = LetrasYFrases[i].answer || '';
    ansEl.classList.add('visible');
    rTimer3 = setTimeout(function(){
      ansEl.classList.remove('visible');
      timEl.classList.remove('visible');
      ansEl.textContent = '';
    }, R_ANSWER_MS);

    var avanzo = false;
    function avanzar(){
      if(avanzo || rDetenido || miToken !== rToken) return;
      avanzo = true;
      player.onended = null; player.onerror = null;
      rIdx++;
      /* La celda sigue encendida hasta que el romanizado desaparezca */
      var restante = Math.max(0, R_ANSWER_MS - (Date.now() - tInicioAudio));
      rTimer4 = setTimeout(function(){
        celda.classList.remove('activa', 'sonando');
        rTimer2 = setTimeout(rSiguiente, R_PAUSA_MS);
      }, restante);
    }

    player.onended = avanzar;
    player.onerror = avanzar;
    player.src = fuenteAudio(LetrasYFrases[i], esVozHombre());
    player.playbackRate = 1.0;
    player.play().catch(function(){ avanzar(); });
  }, R_ESPERA_MS);
}

/* La barra de arriba cuenta todos los grupos */
function avanceRepaso(p){ document.getElementById('top-fill').style.width = Math.round((gIdx + p) / GRUPOS.length * 100) + '%'; }

function salirRepaso(){
  if(_nextUrl) window.location.href = _nextUrl;
  else         history.back();
}

function detenerRepaso(){
  rToken++;
  rDetenido = true;
  clearTimeout(rTimer1); clearTimeout(rTimer2);
  clearTimeout(rTimer3); clearTimeout(rTimer4);
  player.onended = null; player.onerror = null;
  player.pause();
  if(/[?&]flash=/.test(_nextUrl)){ window.location.href = _nextUrl.replace(/\?flash=[\d.]+/, ''); return; }   // «⚡ Lectura flash» (como_suena.html): si lo detiene a la mitad, no cuenta como hecho
  salirRepaso();
}

function finalizarRepaso(){
  avanceRepaso(1); gHechos[gIdx] = 1;
  var btn = document.getElementById('btn-detener-repaso'), otra = document.querySelector('#screen-repaso .btn-reiniciar');
  var falta = -1; for(var g = 0; g < GRUPOS.length; g++) if(!gHechos[g]){ falta = g; break; }
  if(GRUPOS.length > 1) otra.textContent = '🔄 Repetir grupo';
  document.querySelector('#screen-repaso h2').textContent = falta < 0 ? '¡Terminaste el repaso!' : '¡Grupo ' + (gIdx + 1) + ' listo!';
  document.querySelector('#screen-repaso .lead').textContent = falta < 0 ? 'Leíste las ' + contarReales() + ' ' + (REPASO_CFG.unidad || 'letras') + '.' : 'Descansa un momento. Sigue cuando quieras.';
  recordarGrupo(falta); pintarGrupos();
  btn.classList.add('btn-sigue');
  if(falta < 0){ btn.textContent = '✓ Continuar'; btn.onclick = salirRepaso; }
  else         { btn.textContent = 'Grupo ' + (falta + 1) + ' →'; btn.onclick = function(){ irAGrupo(falta); }; }
}

/* ── RESULTADO ── */
function evalMsgJuego(pct){
  if(pct>=91) return {emoji:'🏆',msg:'¡Felicidades!'};
  if(pct>=81) return {emoji:'⭐',msg:'Muy bien'};
  if(pct>=71) return {emoji:'👍',msg:'Ya casi lo logras'};
  if(pct>=61) return {emoji:'💪',msg:'Vas bien...'};
  return            {emoji:'🔄',msg:'Sigue practicando'};
}

function mostrarResultadoFinal(){
  if(window.Progreso) Progreso.hecho();
  document.getElementById('top-fill').style.width='100%';
  if(hayFaseC){
    var pct=Math.round((cScore/C_ROUNDS)*100), ev=evalMsgJuego(pct);
    document.getElementById('res-emoji').textContent=ev.emoji;
    document.getElementById('res-msg').textContent  =ev.msg;
    document.getElementById('res-pct').textContent  ='Acertaste '+cScore+' de '+C_ROUNDS+' a la primera';
  } else {
    document.getElementById('res-emoji').textContent='🎉';
    document.getElementById('res-msg').textContent  ='¡Bien hecho!';
    document.getElementById('res-pct').textContent  ='';
  }
  goTo('s-resultado');
}

function reiniciarTodo(){
  document.getElementById('top-fill').style.width='0%';
  goTo('s-intro');
}

/* ── ARRANQUE ── */
if(!JSON_URL){
  document.querySelector('.wrap').innerHTML =
    '<p class="error-carga">Falta el parámetro <strong>?json=</strong> en la URL.</p>';
} else {
  fetch(JSON_URL+'?t='+Date.now(), { cache:'no-store' })
    .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); })
    .then(function(data){
      letters       = data.letters || [];
      extras        = data.extras  || [];
      LetrasYFrases = letters.concat(extras);
      LetrasYFrases.forEach(function (x) { if (x.answer && window.Romanizar) x.answer = Romanizar.letra(x.letter); });   /* 30-dic-2026: cómo se lee lo escribe romanizar.js, igual que en todo el curso; en los datos, answer solo dice si la lleva */
      hayFaseC      = LetrasYFrases.length >= 2;
      B_TOTAL       = data.rondas_b || LetrasYFrases.length;
      C_ROUNDS      = data.rondas_c || LetrasYFrases.length;

      if(data.columnas)  R_COLUMNAS  = data.columnas;
      if(data.espera_ms) R_ESPERA_MS = data.espera_ms;
      if(data.vueltas)   R_VUELTAS   = data.vueltas;
      R_ESTILO = data.estilo || '';
      REPASO_CFG = { titulo: data.titulo, badge: data.badge, unidad: data.unidad, intro: data.intro };

      if(MODO_REPASO) formarGrupos();
      montarIntro();
    })
    .catch(function(e){
      console.error('FALLO REPASO:', e);
      document.querySelector('.wrap').innerHTML =
        '<p class="error-carga">No se pudo cargar el contenido. Revisa tu conexión.</p>';
    });
}

/* Deriva la URL masculina (_h_) a partir de la femenina (_m_).
   Sustituye solo en el nombre del archivo, nunca en la ruta. */
function fuenteAudio(item, esHombre){
  if(!esHombre) return item.audio;
  if(item.audio_h) return item.audio_h;      /* palabras: campo explícito */
  var c = item.audio.lastIndexOf('/');       /* letras: deriva _m_ → _h_ */
  return item.audio.slice(0, c + 1) + item.audio.slice(c + 1).replace('_m_', '_h_');
}

/* Voz de cada ronda: al azar (opción C, la que ya estaba vigente).
   Alternativas que existían como declaraciones duplicadas (ganaba siempre la última):
     A) alternar por ronda:  return rIdx % 2 === 1;
     B) alternar por vuelta: return Math.floor(rIdx / contarReales()) % 2 === 1; */
function esVozHombre(){ return Math.random() < 0.5; }

function reiniciarRepaso(){
  rToken++;                                   /* invalida la ronda en curso */
  clearTimeout(rTimer1); clearTimeout(rTimer2);
  clearTimeout(rTimer3); clearTimeout(rTimer4);
  player.onended = null; player.onerror = null;
  player.pause(); player.currentTime = 0;
  montarGridRepaso(); avanceRepaso(0);
  document.querySelector('#screen-repaso h2').textContent = 'Lee en voz alta';
  document.querySelector('#screen-repaso .lead').textContent = 'Pronuncia lo que se ilumina. Luego escucharás la respuesta.';
  document.querySelector('#screen-repaso .btn-reiniciar').textContent = '🔄 Reiniciar';
  var btn = document.getElementById('btn-detener-repaso');
  btn.classList.remove('btn-sigue');
  btn.textContent = '■ Terminar';
  btn.onclick = detenerRepaso;
  ajustarAlto();
  rQueue = construirColaRepaso();
  rIdx = 0; rDetenido = false;
  rSiguiente();
}

/* ── Verificador de versión ── */
(function(){
  var VERSION_URL='version.txt';
  fetch(VERSION_URL+'?t='+Date.now(), { cache:'no-store' })
    .then(function(r){ if(!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(function(serverV){
      serverV=serverV.trim();
      if(!serverV || serverV.length > 20) return;   // respuesta rara (p.ej. una página 404): no recargar
      var localV=null;
      try { localV=localStorage.getItem('appVersion'); } catch(e){}
      if(localV===null){ try { localStorage.setItem('appVersion',serverV); } catch(e){} }
      else if(localV!==serverV){ if(navigator.userActivation && navigator.userActivation.hasBeenActive) return; try { localStorage.setItem('appVersion',serverV); } catch(e){} location.reload(true); }
    })
    .catch(function(){});
})();