const player  = document.getElementById('player');
const sfx     = document.getElementById('sfx');
const BASE    = '.';
const SND_OK  = BASE + '/audios/clase_1_1/Clase_1_1_Correcto.mp3';
const SND_ERR = BASE + '/audios/clase_1_1/Clase_1_1_Incorrecto.mp3';

const _params        = new URLSearchParams(location.search);
const _leccion       = (_params.get('leccion') || '1.1.1').replace(/\./g, '_');
const JSON_URL       = 'data/' + _leccion + '/juego_clase_' + _leccion + '.json';

const _leccionRaw    = _params.get('leccion') || '1.1.1';
const _partesLeccion = _leccionRaw.split('.');
const _moduloCorto   = _partesLeccion[0] + '.' + _partesLeccion[1];
const _leccionCorta  = _partesLeccion[2];

document.getElementById('nav-mapa').href       = 'guia_navegacion.html?leccion='  + _leccionRaw;
document.getElementById('nav-home').href       = 'contenido.html';
document.getElementById('nav-practica').href   = 'practica.html?modulo='           + _moduloCorto + '&leccion=' + _leccionCorta;
/* 27-dic-2026 (entrega 3 del hilo): antes de la idea de hoy vuelven hasta tres ideas anteriores. Si ya hizo «Vuelven» de esta lección, va directo a las notas */
document.getElementById('btn-finalizar').href  = (window.Hilo && Hilo.vuelvenEn(_leccionRaw) && !Hilo.hizo(_leccionRaw) ? 'vuelven' : 'leccion_notas') + '.html?leccion=' + _leccionRaw;

let letters       = [];
let extras        = [];
let LetrasYFrases = [];

/* ── Tandas (27-dic-2026, del recorrido de estudiante) ──
   Antes: de 56 a 78 rondas seguidas, al azar, con cartas repetidas y otras que no salían. Ahora: tandas de 12 sin repetir, primero lo nuevo,
   se leen y se parean las MISMAS, y al final de cada una se puede seguir la lección o pedir «Otra tanda». Se recuerda dónde iba. */
const TANDA = 12, CLAVE = 'juego:' + _leccionRaw;
let orden = [], tandas = [], tanda = 0;
function repartir(){   /* las letras nuevas primero, luego sílabas y palabras; el resto corto se une a la última tanda */
  var n = letters.length;
  orden  = shuffle(letters.map(function(x, i){ return i; })).concat(shuffle(extras.map(function(x, i){ return n + i; })));
}
function cortar(){
  tandas = [];
  for(var i = 0; i < orden.length; i += TANDA) tandas.push(orden.slice(i, i + TANDA));
  if(tandas.length > 1 && tandas[tandas.length - 1].length < 6){ var r = tandas.pop(); tandas[tandas.length - 1] = tandas[tandas.length - 1].concat(r); }
}
function guardarPunto(fase, i, bien){ Seguir.guardar(CLAVE, { orden: orden, tanda: tanda, fase: fase, i: i, bien: bien || 0, n: LetrasYFrases.length }); }
function cartas(){ return tandas[tanda].map(function(i){ return LetrasYFrases[i]; }); }
var rotuloTanda = function(){ return tandas.length > 1 ? ' · tanda ' + (tanda + 1) + ' de ' + tandas.length : ''; };

function shuffle(a){ return a.slice().sort(function(){ return Math.random() - 0.5; }); }

/* Gujarati grande + significado pequeño. Solo font-size queda inline (es dinámico). */
function htmlConSignificado(item, sigRem){
  var sig = item.significado
    ? '<div class="guj-sig" style="font-size:' + sigRem + 'rem;">' + item.significado + '</div>'
    : '';
  return '<div class="guj-card-content"><div>' + item.letter + '</div>' + sig + '</div>';
}

/* Calcula font-size en px para que el texto quepa en el contenedor */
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
  var TAMANO_PRUEBA       = 100;
  _medidorSpan.style.fontSize = TAMANO_PRUEBA + 'px';
  _medidorSpan.textContent    = texto;
  var anchoMedido      = _medidorSpan.scrollWidth;
  var altoMedido       = _medidorSpan.scrollHeight;
  _medidorSpan.textContent = '';   /* vaciar: con frases largas el span (nowrap, 100px) ensanchaba la página en móvil */
  var anchoDisponible  = el.clientWidth  - 5;
  var altoDisponible   = el.clientHeight - 5;
  var tamanoPorAncho   = anchoMedido > 0 ? (anchoDisponible / anchoMedido) * TAMANO_PRUEBA : TAMANO_PRUEBA;
  var tamanoPorAlto    = altoMedido  > 0 ? (altoDisponible  / altoMedido)  * TAMANO_PRUEBA : TAMANO_PRUEBA;
  var resultado        = Math.min(tamanoPorAncho, tamanoPorAlto);
  if(tamanoMaximoPx) resultado = Math.min(resultado, tamanoMaximoPx);
  return resultado;
}

function goTo(id){
  /* Cancelar timers pendientes de la fase que se abandona: si no, el audio de B
     (o de una ronda vieja de C) suena encima de la pantalla nueva */
  if(bTimer){ clearTimeout(bTimer); bTimer = null; }
  if(cTimer){ clearTimeout(cTimer); cTimer = null; }
  document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
  if(id === 'screen-b') initB();
  if(id === 'screen-c') initC();
}


/* ===== FASE B ===== */
let B_TOTAL = TANDA;   /* lo que trae la tanda */
var bIdx = 0, bQueue = [], bTimer = null;
var imagenesB = [], audiosB = [];

function initB(){
  bIdx    = Math.min(desdeB, tandas[tanda].length - 1); desdeB = 0;
  bQueue  = cartas(); B_TOTAL = bQueue.length;
  imagenesB = bQueue.map(function(o){ return o.img; });
  audiosB   = bQueue.map(function(o){ return o.audio; });
  bShowCard();
}
var desdeB = 0, desdeC = null;   /* por dónde seguir, si salió a la mitad */

function bShowCard(){
  if(bTimer) clearTimeout(bTimer);
  var item = bQueue[bIdx];
  document.getElementById('b-progress').textContent = (bIdx + 1) + ' de ' + B_TOTAL + rotuloTanda();
  guardarPunto('b', bIdx);
  var card = document.getElementById('b-card');
  var ans  = document.getElementById('b-answer');
  var bar  = document.getElementById('b-timer');

  card.innerHTML = htmlConSignificado(item, 1.8);
  card.style.fontSize = fontSizeParaAncho(card, item.letter, 144) + 'px';
  card.classList.remove('reveal');
  ans.textContent = ''; ans.classList.remove('visible');

  var prev = document.getElementById('btn-b-prev');
  if(prev){
    if(bIdx === 0) prev.classList.add('btn-disabled');
    else           prev.classList.remove('btn-disabled');
  }

  bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)';
  requestAnimationFrame(function(){ requestAnimationFrame(function(){
    bar.style.transition = 'transform 3s linear'; bar.style.transform = 'scaleX(0)';
  }); });
  bTimer = setTimeout(function(){ bReveal(item); }, 3000);
}

function bReveal(item){
  document.getElementById('b-card').classList.add('reveal');
  var ans = document.getElementById('b-answer');
  ans.textContent = item.answer || ''; if(item.answer) ans.classList.add('visible');   /* lectura solo en letras y sílabas (sin romanización en palabras, 8-dic-2026) */
  player.src = audiosB[bIdx]; player.playbackRate = 1.0; player.play().catch(function(){});   /* sin gesto previo el navegador puede bloquearlo */
}

/* Tocar la tarjeta repite el audio; solo «Siguiente» pasa a la otra */
function bOir(){ if(bTimer){ clearTimeout(bTimer); bTimer = null; } bReveal(bQueue[bIdx]); }

function bPrev(){
  player.pause(); player.currentTime = 0;
  if(bIdx > 0){ bIdx--; bShowCard(); }
}

function bNext(){
  player.pause(); player.currentTime = 0;
  bIdx++;
  if(bIdx < B_TOTAL){ bShowCard(); }
  else { if(window.Progreso){ Progreso.hecho('juego:a'); Progreso.hecho('juego:b'); } goTo('screen-c'); }
}

/* ===== FASE C ===== */
let C_ROUNDS = TANDA;
var cQueue = [], cIdx = 0, cScore = 0;
var cCurrentItem = null, cLayout = [], cLocked = false;
var cTimer = null, cFallo = false;   /* cFallo: hubo error en la ronda actual → no suma */
var imagenesC = [], audiosC = [];

function initC(){
  cQueue  = shuffle(cartas()); C_ROUNDS = cQueue.length;
  imagenesC = cQueue.map(function(o){ return o.img; });
  audiosC   = cQueue.map(function(o){ return o.audio; });
  cIdx = desdeC ? Math.min(desdeC.i, C_ROUNDS - 1) : 0; cScore = desdeC ? desdeC.bien : 0; desdeC = null; cLocked = false;
  document.getElementById('c-score').textContent = cScore;
  document.getElementById('c-total').textContent = C_ROUNDS;
  cShowRound();
}

/* Fin de la tanda: seguir la lección, u otra tanda */
function finTanda(){
  var hechas = Math.min(cIdx, C_ROUNDS); if(window.Progreso && hechas === C_ROUNDS) Progreso.hecho('juego:c');   /* «Saltar» no cuenta como hecho */
  var ultima = tanda >= tandas.length - 1, el = function(id){ return document.getElementById(id); };
  el('fin-titulo').textContent = tandas.length > 1 ? 'Tanda ' + (tanda + 1) + ' de ' + tandas.length + ' lista' : '¡Juego completado!';
  el('fin-frase').textContent  = (hechas ? 'Acertaste ' + cScore + ' de ' + hechas + ' a la primera.' : '') + (ultima ? ' Ya viste todas las de esta lección.' : ' Puedes seguir la lección o hacer otra tanda.');
  el('btn-otra').textContent   = ultima ? '🔄 Repetir el juego' : 'Otra tanda →';
  if(ultima) Seguir.borrar(CLAVE); else { tanda++; guardarPunto('b', 0); tanda--; }
  goTo('screen-fin');
}

function otraTanda(){
  if(tanda < tandas.length - 1) tanda++;
  else { repartir(); cortar(); tanda = 0; }
  goTo('screen-b');
}

function cShowRound(){
  if(cIdx >= C_ROUNDS){ finTanda(); return; }
  guardarPunto('c', cIdx, cScore);
  document.getElementById('c-ronda').textContent = (cIdx + 1) + ' de ' + C_ROUNDS + rotuloTanda();
  cLocked      = false;
  cFallo       = false;
  cCurrentItem = cQueue[cIdx];
  var pool = shuffle(LetrasYFrases.filter(function(l){ return l.letter !== cCurrentItem.letter; })).slice(0,3);
  pool.push(cCurrentItem);
  pool = shuffle(pool);
  cLayout = pool.map(function(l){ return LetrasYFrases.indexOf(l); });
  for(var i = 0; i < 4; i++){
    var btn        = document.getElementById('mb-' + i);
    btn.className  = 'match-btn';
    btn.style.fontSize = fontSizeParaAncho(btn, pool[i].letter, 72) + 'px';
    btn.innerHTML  = htmlConSignificado(pool[i], 1.2);
  }
  document.getElementById('c-prompt').innerHTML = '&nbsp;';
  var rondaIdx = cIdx;   /* si la ronda ya cambió (acierto rápido) o se salió de C (← Volver), no reproducir */
  setTimeout(function(){ if(rondaIdx !== cIdx || cLocked || !enFaseC()) return; player.src = audiosC[cIdx]; player.play().catch(function(){}); }, 300);
}

/* true mientras la pantalla del pareo sigue activa (los timers de C no deben sonar en otra pantalla) */
function enFaseC(){ return document.getElementById('screen-c').classList.contains('active'); }

function matchReplay(){ player.src = audiosC[cIdx]; player.play().catch(function(){}); }

function matchTap(btnIdx){
  if(cLocked) return;
  var tapped  = LetrasYFrases[cLayout[btnIdx]]; if(!tapped) return;
  var correct = tapped.letter === cCurrentItem.letter;
  var btn     = document.getElementById('mb-' + btnIdx);
  if(correct){
    cLocked = true;
    btn.classList.add('correct');
    if(!cFallo) cScore++;   /* solo cuenta si acertó a la primera */
    document.getElementById('c-score').textContent = cScore;
    document.getElementById('c-prompt').innerHTML  = '\u2714 \u00a1Correcto!' + (cCurrentItem.answer ? ' &mdash; <strong>' + cCurrentItem.answer + '</strong>' : '');
    sfx.src = SND_OK; sfx.play().catch(function(){});
    cIdx++;
    cTimer = setTimeout(function(){ cTimer = null; cShowRound(); }, 1200);
  } else {
    btn.classList.add('wrong');
    cFallo = true;
    document.getElementById('c-prompt').innerHTML = '\u2716 \u00a1Int\u00e9ntalo de nuevo!';
    sfx.src = SND_ERR; sfx.play().catch(function(){});
    var rondaIdx = cIdx;
    setTimeout(function(){
      btn.classList.remove('wrong');
      if(rondaIdx !== cIdx || !enFaseC()) return;   /* ya pasó de ronda o salió de C: no sonar en otra pantalla */
      player.src = audiosC[cIdx]; player.play().catch(function(){});
    }, 1000);
  }
}

/* ===== ARRANQUE ===== */
fetch(JSON_URL + '?t=' + Date.now(), { cache: 'no-store' })
  .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); })
  .then(function(data){
    letters       = data.letters;
    extras        = data.extras;
    LetrasYFrases = letters.concat(extras);
    LetrasYFrases.forEach(function (x) { if (x.answer && window.Romanizar) x.answer = Romanizar.letra(x.letter); });   /* 30-dic-2026: cómo se lee lo escribe romanizar.js; en los datos, answer solo dice si la lleva */
    var faseUrl = _params.get('fase'), p = Seguir.leer(CLAVE);
    /* lo guardado vale si la lección trae las mismas cartas */
    var vale = p && p.n === LetrasYFrases.length && p.orden && p.orden.length === p.n && !p.orden.some(function(i){ return !(i >= 0 && i < p.n); });
    function deNuevo(){ repartir(); cortar(); tanda = 0; goTo(faseUrl === 'c' ? 'screen-c' : 'screen-b'); }
    if(!vale){ deNuevo(); return; }
    orden = p.orden; cortar(); tanda = Math.min(p.tanda, tandas.length - 1);
    if(faseUrl === 'b' || faseUrl === 'c'){ goTo('screen-' + faseUrl); return; }   /* eligió la fase en el mapa */
    if(p.fase === 'b' && !p.i && !tanda){ goTo('screen-b'); return; }
    Seguir.preguntar(p.i || p.fase === 'c' ? 'Ibas por la ' + (p.i + 1) + ' de ' + tandas[tanda].length + (p.fase === 'c' ? ' del pareo' : '') + rotuloTanda().replace(' ·', ', en la') + '. ¿Sigues por ahí?' : 'Te toca la tanda ' + (tanda + 1) + ' de ' + tandas.length + '. ¿Sigues por ahí?',
      function(){ if(p.fase === 'c'){ desdeC = { i: p.i, bien: p.bien || 0 }; goTo('screen-c'); } else { desdeB = p.i; goTo('screen-b'); } }, deNuevo);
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