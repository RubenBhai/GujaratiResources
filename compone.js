// Leemos el parámetro 'leccion' de la URL (por ejemplo: ?leccion=1.1.1)
const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const JSON_URL    = 'data/' + _leccion + '/compone_clase_' + _leccion + '.json';

/* Lista de ids que manda la nota gramatical: ?practica_flash=1,2,3,4,11 */
const _flash = (_params.get('practica_flash') || '')
                 .split(',').map(function(s){ return s.trim(); }).filter(Boolean);

const navMapa = document.getElementById('nav-mapa');
navMapa.href  = 'guia_navegacion.html?leccion=' + _leccionRaw;

const player = document.getElementById('player');
const sfx    = document.getElementById('sfx');

let DATA          = null;
let BANCO         = [];
let ORACIONES     = [];
let SND_OK        = '';
let SND_ERR       = '';
let actual        = null;
let colaOraciones = [];
let score         = 0;
let TOTAL         = 0;       /* cuántas oraciones trae la ronda completa */
const CLAVE       = 'compone:' + _leccionRaw;
/* 27-dic-2026 (Claude, entrega 4 del hilo «Ya puedo…», aprobado por Rubén): cada oración dice qué idea practica; si no sale, enlaza a la nota que la explica
   (leccion_notas.html?…&volver=1: una sola tarjeta y «Volver a la oración»); y las de «para la predicación» se pueden decir después sin mirar (habla.js).
   Datos: data/hilo.json, campo c de la lección. Sin él, todo queda como antes. */
let HILO          = null;
const VUELTA      = 'compone_vuelta';

function shuffle(a){ return a.slice().sort(function(){ return Math.random() - 0.5; }); }

function audioDe(gu){
  var item = BANCO.find(function(b){ return b.gujarati === gu; });
  return item ? item.audio : null;
}

function reproducir(gu){
  var url = audioDe(gu);
  if(url){ player.src = url; player.play().catch(function(){}); }
}

/* Elegir oración sin repetir hasta agotar todas */
function elegirOracion(){
  if(colaOraciones.length === 0) return null;
  return colaOraciones.shift();
}

function iniciarCola(){
  score = 0; document.getElementById('score').textContent = 0;
  var mezclada = shuffle(ORACIONES.slice());
  if(actual && mezclada.length > 1 && mezclada[0].id === actual.id){
    mezclada.push(mezclada.shift());
  }
  colaOraciones = mezclada;
}

/* Construir la sopa: palabras correctas + 2-4 distractores */
function construirSopa(oracion){
  var correctas      = oracion.palabras.slice();
  var numDistractores = 2 + Math.floor(Math.random() * 3);
  var pool = BANCO.map(function(b){ return b.gujarati; })
    .filter(function(g){ return correctas.indexOf(g) === -1; });
  var distractores = shuffle(pool).slice(0, numDistractores);
  return shuffle(correctas.concat(distractores));
}

function guardarPunto(){   /* si sale a la mitad, al volver puede seguir por ahí (no en la práctica de una nota) */
  if(_flash.length) return;
  var faltan = (actual ? [actual] : []).concat(colaOraciones).map(function(o){ return o.id; });
  if(faltan.length && faltan.length < TOTAL) Seguir.guardar(CLAVE, { faltan: faltan, score: score, total: TOTAL }); else Seguir.borrar(CLAVE);
}

function rotulo(o){
  var c = HILO && HILO.c && o && HILO.c[o.id], r = document.getElementById('rotulo'), e = document.getElementById('repaso');
  e.hidden = true; r.hidden = !c; if(!c) return null;
  r.className = 'co-rot co-' + c.k;
  r.textContent = c.k === 'hoy' ? '★ La idea de hoy' : c.k === 'antes' ? '↩ De antes · ' + c.p : c.k === 'pred' ? '🚪 Para la predicación' : '🧩 Frase hecha';
  if(c.n && !_flash.length){
    e.href = 'leccion_notas.html?leccion=' + (c.l || _leccionRaw) + '&volver=1#n' + c.n;
    e.textContent = c.k === 'hoy' ? '📖 ¿Repasamos la idea? · 1 minuto' : '📖 ¿La repasamos? · 1 minuto';   // cuál es ya lo dice el rótulo
    e.onclick = function(){ try { sessionStorage.setItem(VUELTA, JSON.stringify({ l: _leccionRaw, faltan: [o].concat(colaOraciones).map(function(x){ return x.id; }), score: score })); } catch(x) {} };
  }
  return c;
}
function signos(o){ var e = o.espanol.trim(); return o.palabras.join(' ') + (/\?$/.test(e) ? '?' : '.'); }
function enEspanol(o){ var e = o.espanol.trim(), i = /^[¿¡]/.test(e) ? 1 : 0; return e.slice(0, i) + e.charAt(i).toUpperCase() + e.slice(i + 1) + (/[?!.]$/.test(e) ? '' : '.'); }

function nuevaRonda(){
  actual = elegirOracion();
  guardarPunto();
  var c = rotulo(actual);
  var zona = document.getElementById('build-zone'), banco = document.getElementById('word-bank'), aviso = document.getElementById('feedback'), acc = document.getElementById('acciones');
  if(!actual){
    if(!_flash.length && window.Progreso) Progreso.hecho();   // terminó todas (no solo las de una nota)
    aviso.textContent = '¡Completaste todos los ejercicios!'; aviso.className = 'fi-aviso ok';
    banco.innerHTML = ''; banco.hidden = true; zona.style.display = 'none'; document.getElementById('cuenta').textContent = '';
    document.querySelector('.target-label').textContent = 'Terminaste'; document.getElementById('target-es').textContent = '🏆';
    Fichas.barra(acc, [['Practicar de nuevo', function(){ zona.style.display = ''; document.querySelector('.target-label').textContent = 'Forma esta oración en gujarati'; iniciarCola(); nuevaRonda(); }], ['Regresar', function(){ history.back(); }, true]]);
    return;
  }
  document.getElementById('cuenta').textContent = (TOTAL - colaOraciones.length) + ' de ' + TOTAL + ' · ';
  document.getElementById('target-es').textContent = actual.espanol;
  window.scrollTo(0, 0);
  Fichas.armar({ zona: zona, banco: banco, aviso: aviso, acciones: acc, correctas: actual.palabras, fichas: construirSopa(actual),
    ficha: 'word-chip gu', puesta: 'chip-built gu', tocar: reproducir,
    oir: actual.audio ? (function(a){ return function(){ player.src = a; player.play().catch(function(){}); }; })(actual.audio) : null,   // 27-dic-2026: al armarla, se oye entera
    bien: function(primera){ if(primera){ score++; document.getElementById('score').textContent = score; } sfx.src = SND_OK; sfx.play().catch(function(){}); },
    mal: function(){ sfx.src = SND_ERR; sfx.play().catch(function(){}); var e = document.getElementById('repaso'); e.hidden = !(c && c.n) || !!_flash.length; },
    resuelta: function(){ document.getElementById('repaso').hidden = true; },
    luego: c && c.q && actual.audio && window.Habla ? (function(o){ return ['🗣️ Ahora dila sin mirar', function(){ player.pause(); Habla.capa({ rotulo: '🚪 Para la predicación', pide: c.q, ritmo: 10, lineas: [{ gu: signos(o), es: enEspanol(o), audio: o.audio }] }); }]; })(actual) : null,
    seguir: nuevaRonda, saltar: nuevaRonda });
}

/* Init */
Promise.all([fetch(JSON_URL).then(function(r){ if(!r.ok) throw new Error('No se encontró ' + JSON_URL); return r.json(); }), window.Hilo ? Hilo.cargar(_leccionRaw) : null])
  .then(function(todo){
    var data  = todo[0]; HILO = todo[1];
    DATA      = data;
    BANCO     = data.banco_palabras || [];

    ORACIONES = data.oraciones      || [];
    if(_flash.length){
      var filtradas = ORACIONES.filter(function(o){ return _flash.indexOf(String(o.id)) !== -1; });
      if(filtradas.length) ORACIONES = filtradas;
      else console.warn('practica_flash sin coincidencias:', _flash);
    }

    SND_OK    = data.sonido_correcto;
    SND_ERR   = data.sonido_incorrecto;
    TOTAL = ORACIONES.length;
    var p = _flash.length ? null : Seguir.leer(CLAVE), porId = {};
    ORACIONES.forEach(function(o){ porId[o.id] = o; });
    var cola = p ? p.faltan.map(function(id){ return porId[id]; }).filter(Boolean) : [];
    function deNuevo(){ iniciarCola(); nuevaRonda(); }
    var v = null; try { v = JSON.parse(sessionStorage.getItem(VUELTA) || 'null'); sessionStorage.removeItem(VUELTA); } catch(e) {}
    if(v && v.l === _leccionRaw && !_flash.length){   // vuelve de repasar una nota: a la misma oración, sin preguntar
      var q = v.faltan.map(function(id){ return porId[id]; }).filter(Boolean);
      if(q.length){ colaOraciones = q; score = v.score || 0; document.getElementById('score').textContent = score; return nuevaRonda(); }
    }
    if(p && p.total === TOTAL && cola.length === p.faltan.length && cola.length) Seguir.preguntar('Ibas por la ' + (TOTAL - cola.length + 1) + ' de ' + TOTAL + '. ¿Sigues por ahí?', function(){ colaOraciones = cola; score = p.score || 0; document.getElementById('score').textContent = score; nuevaRonda(); }, deNuevo);
    else deNuevo();
  })
  .catch(function(){
    document.querySelector('.wrap').innerHTML =
      '<p class="subtitle">No se pudo cargar el contenido. Revisa tu conexión.</p>';
  });

window.addEventListener('pageshow', function(e){ if(e.persisted) try { sessionStorage.removeItem(VUELTA); } catch(x) {} });   // el teléfono guardó la pantalla tal como estaba

/* Verificador de versión */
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
