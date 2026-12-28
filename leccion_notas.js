const BASE        = '.';
const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const JSON_URL    = 'data/' + _leccion + '/leccion_notas_' + _leccion + '.json';
// 16-dic-2026 (Claude): «🧱 Bloques de esta lección» — las piezas del diálogo que tienen su «Bloque de construcción».
// Datos: data/bloques/en_lecciones.json (recursos/bloques/bloques_en_lecciones.py). Si no se puede cargar, no hay pantalla.
// v106: si el bloque tiene varios usos, cada línea dice cuál tiene («Aquí: …»).
const BLOQUES_URL = 'data/bloques/en_lecciones.json';
// 21-dic-2026 (Claude, entrega 1 de los dos filtros): «🔎 Para ampliar», después de la explicación y antes de los bloques.
// Lo que sigue de los conceptos de esta lección (temas, clases, bloques, «un paso más»), de data/conceptos.json
// (recursos/conceptos/construir_conceptos.py). Hasta 4 que ya puede leer y, aparte, hasta 2 que todavía no.
// El nivel es el de la lección o el del selector «Llegué hasta la lección…», el que sea más alto.
// Si no hay nada que ya pueda leer, la pantalla no sale. Diseño: DISENO_CONCEPTOS.md, parte 5.
const HL = window.HastaLeccion || null;
// 27-dic-2026 (Claude, el hilo «Ya puedo…», aprobado por Rubén): la primera pantalla dice la idea de hoy y la une con lo anterior;
// cada tarjeta lleva su nombre (la idea, un detalle, predicación, frases hechas, así lo vas a oír). Datos: data/hilo.json; sin él, todo queda como antes.
const CLASE_NOTA = { idea: '★ La idea de hoy', otra: '＋ Un detalle', pred: '🚪 Para la predicación', hechas: '🧩 Frases hechas', oir: '👂 Así lo vas a oír' };
let HILO = null;
// Entrega 4 (27-dic-2026): «🗣️ Decir una sin mirar» en la tarjeta «Para la predicación» (HILO.dilo, habla.js), y ?volver=1#n3: una sola tarjeta, para repasarla desde «Crea oraciones» y volver.
const VOLVER = _params.get('volver') === '1';

document.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + _leccionRaw;

let TOTAL = 0;
let S_BLOQUES = -1;   // número de la pantalla de bloques (-1: esta lección no tiene)
let N_NOTAS = 0;      // cuántas notas trae la lección
let S_AMPLIAR = -1;   // número de la pantalla «Para ampliar» (-1: no sale)

function ir(n){
  document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
  document.getElementById('s' + n).classList.add('active');
  document.getElementById('top-fill').style.width = Math.round((n / (TOTAL - 1)) * 100) + '%';
  // En la pantalla de bloques la dirección lleva #bloques: al volver de un bloque («← Atrás») se abre aquí mismo.
  var hash = (n === S_BLOQUES) ? '#bloques' : (n === S_AMPLIAR) ? '#ampliar' : (n >= 1 && n <= N_NOTAS) ? '#n' + n : '';   // #n3: al volver de «¡Vamos a practicar!» se abre la misma nota
  if(VOLVER) {} else if(n > 1 && n <= N_NOTAS) Seguir.guardar('notas:' + _leccionRaw, { i: n }); else if(n > N_NOTAS || n === 1) Seguir.borrar('notas:' + _leccionRaw);
  if(location.hash !== hash){
    try { history.replaceState(null, '', location.pathname + location.search + hash); } catch(e) {}
  }
  window.scrollTo(0, 0);
}

function E(t){
  return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; });
}

/* La línea del diálogo con el bloque resaltado (marcas: [inicio, fin] dentro de la línea) */
function lineaMarcada(l){
  var gu = l.gu || '', h = '', k = 0;
  (l.marcas || []).forEach(function(m){
    if(m[0] < k) return;
    h += E(gu.slice(k, m[0])) + '<span class="bqn-m">' + E(gu.slice(m[0], m[1])) + '</span>';
    k = m[1];
  });
  return h + E(gu.slice(k));
}

function pantallaBloques(n, lista){
  var s = document.createElement('div');
  s.className = 'screen';
  s.id        = 's' + n;
  var h = '<span class="badge">🧱 Bloques de construcción</span>' +
          '<h1>Bloques de esta lección</h1>' +
          '<p class="lead">En el diálogo usaste estas piezas. Cada una tiene su explicación y más ejemplos.</p>';
  lista.forEach(function(b){
    h += '<div class="bqn-card"><div class="gu bqn-gu">' + E(b.bloque) + '</div><div class="bqn-que">' + E(b.que) + '</div>';
    (b.lineas || []).forEach(function(l){
      h += '<div class="bqn-linea"><div class="tx"><div class="gu">' + lineaMarcada(l) + '</div><div class="bqn-es">' + E(l.es) + '</div>' +
           (l.uso_t ? '<div class="bqn-uso">Aquí: ' + E(l.uso_t) + '</div>' : '') + '</div>' +
           (l.audio ? '<button type="button" class="bqn-play" data-a="' + E(l.audio) + '" aria-label="Escuchar">▶</button>' : '') + '</div>';
    });
    h += '<a class="bqn-ir" href="bloques.html#' + encodeURIComponent(b.id) + '">🧱 Explicación y más ejemplos →</a></div>';
  });
  s.innerHTML = h;
  s.querySelectorAll('.bqn-play').forEach(function(btn){
    btn.onclick = function(){
      if(!window._ejAudio) window._ejAudio = new Audio();
      var a = window._ejAudio;
      document.querySelectorAll('.bqn-play.sonando').forEach(function(x){ x.classList.remove('sonando'); });
      a.pause(); a.src = btn.dataset.a; btn.classList.add('sonando');
      a.onended = function(){ btn.classList.remove('sonando'); };
      a.play().catch(function(){ btn.classList.remove('sonando'); });
    };
  });
  var btnRow          = document.createElement('div');
  btnRow.className    = 'btn-row';
  var btnAtras        = document.createElement('button');
  btnAtras.className  = 'btn-sec';
  btnAtras.textContent = '← Atrás';
  btnAtras.onclick    = function(){ ir(n - 1); };
  var btnSig          = document.createElement('button');
  btnSig.className    = 'btn-main';
  btnSig.textContent  = 'Siguiente →';
  btnSig.onclick      = function(){ ir(n + 1); };
  btnRow.appendChild(btnAtras);
  btnRow.appendChild(btnSig);
  s.appendChild(btnRow);
  return s;
}

/* «Para ampliar»: { ya: [...], despues: [...] } con el nivel del estudiante, o null si no hay nada que ya pueda leer */
function paraAmpliar(){
  var C = HL && HL.conceptos(), lista = C && C.ampliar && C.ampliar[_leccionRaw];
  if(!lista || !lista.length) return null;
  var ix = HL.indice, nivel = _leccionRaw, v = HL.valor();
  if(v && v !== '0' && ix(v) > ix(nivel)) nivel = v;
  var ya = lista.filter(function(x){ return ix(x.lee) <= ix(nivel); }).slice(0, 4);
  var despues = lista.filter(function(x){ return ix(x.lee) > ix(nivel); })
                     .sort(function(a, b){ return ix(a.lee) - ix(b.lee); }).slice(0, 2);
  return ya.length ? { ya: ya, despues: despues } : null;
}

var ICONO_AMPLIAR = { tema: '📚', clase: '🎛️', bloque: '🧱', par: '⚖️' };
function tarjetaAmpliar(x, lejos){
  return '<a class="amp-card' + (lejos ? ' amp-lejos' : '') + '" href="' + E(x.href) + '">' +
    '<span class="amp-ico">' + (ICONO_AMPLIAR[x.tipo] || '🔎') + '</span>' +
    '<div class="tx"><div class="amp-tit' + (x.tipo === 'bloque' ? ' gu' : '') + '">' + E(x.tit) + '</div>' +
    '<div class="amp-lin">' + (lejos ? 'Vuelve cuando llegues a la ' + E(HL.etiqueta(x.lee)) : E(x.lin)) + '</div></div>' +
    '<span class="amp-n">→</span></a>';
}

function pantallaAmpliar(n, amp){
  var s = document.createElement('div');
  s.className = 'screen';
  s.id        = 's' + n;
  var h = '<span class="badge">🔎 Para ampliar</span>' +
          '<h1>¿Quieres saber más?</h1>' +
          '<p class="lead">Lo de esta lección sigue aquí. Ábrelo ahora o sigue adelante.</p>' +
          '<div class="amp-lista">' + amp.ya.map(function(x){ return tarjetaAmpliar(x, false); }).join('') + '</div>';
  if(amp.despues.length){
    h += '<div class="amp-lista"><div class="amp-mas">Más adelante</div>' +
         amp.despues.map(function(x){ return tarjetaAmpliar(x, true); }).join('') + '</div>';
  }
  s.innerHTML = h;
  var btnRow          = document.createElement('div');
  btnRow.className    = 'btn-row';
  var btnAtras        = document.createElement('button');
  btnAtras.className  = 'btn-sec';
  btnAtras.textContent = '← Atrás';
  btnAtras.onclick    = function(){ ir(n - 1); };
  var btnSig          = document.createElement('button');
  btnSig.className    = 'btn-main';
  btnSig.textContent  = 'Siguiente →';
  btnSig.onclick      = function(){ ir(n + 1); };
  btnRow.appendChild(btnAtras);
  btnRow.appendChild(btnSig);
  s.appendChild(btnRow);
  return s;
}

/* Pinta una fila de elementos coloreados. color: 1, 2 o 3.
   El numerito volado repite la correspondencia sin depender del color. */
function filaCorresp(items, marcar){
  return (items || []).map(function(it){
    var c     = it.color || 1;
    var marca = marcar ? '<sup class="corresp-num">' + c + '</sup>' : '';
    return '<span class="corresp-el c' + c + '">' + it.texto + marca + '</span>';
  }).join('');
}

/* ▶ de una línea: el mismo audio para todas (al tocar otra, se calla la anterior) */
function sonarLinea(btn, audio){
  if(!window._ejAudio) window._ejAudio = new Audio();
  var a = window._ejAudio, fin = function(){ btn.classList.remove('sonando'); };
  document.querySelectorAll('.sonando').forEach(function(x){ x.classList.remove('sonando'); });
  a.pause(); a.src = audio; btn.classList.add('sonando'); a.onended = fin; a.play().catch(fin);
}

/* «La idea de hoy»: el nombre, la tira antes · hoy · después y hasta 3 líneas de diálogos anteriores donde ya salió */
function pantallaIdea(s, x, intro){
  var h = Hilo.h;
  s.classList.add('scr-idea');
  s.append(h('span', 'badge', '★ La idea de hoy'), h('h1', '', Hilo.mayus(x.pd)));
  if(/R$/.test(_leccionRaw)){ var p = h('p', 'lead'); p.innerHTML = intro.texto; s.append(p); }   // los repasos dicen dónde va la nota
  s.append(Hilo.tira(x));
  if(!x.ya) return;
  s.append(h('div', 'ya-tit', x.ya.length > 1 ? 'Ya lo dijiste en los diálogos' : 'Ya lo dijiste en un diálogo'));
  x.ya.forEach(function(y){
    var c = h('div', 'ya-linea'), av = h('img', 'ya-av'), t = h('div', 'tx'), g = Hilo.gu(''), b = h('button', 'bqn-play', '▶'), k = 0;
    av.src = y.img; av.alt = y.q; b.type = 'button'; b.setAttribute('aria-label', 'Escuchar'); b.onclick = function(){ sonarLinea(b, y.a); };
    y.m.map(function(m){ return [y.gu.indexOf(m), m.length]; }).filter(function(m){ return m[0] >= 0; }).sort(function(a, z){ return a[0] - z[0]; }).forEach(function(m){
      if(m[0] < k) return;
      g.append(y.gu.slice(k, m[0]), h('span', 'bqn-m', y.gu.substr(m[0], m[1]))); k = m[0] + m[1];
    });
    g.append(y.gu.slice(k));
    var de = h('div', 'ya-de'); de.append(av, h('span', '', y.l)); de.title = y.q + ', en la ' + y.l;
    t.append(g, h('div', 'bqn-es', y.es)); c.append(de, t, b); s.append(c);
  });
}

/* la ficha k de la tabla y su ejemplo (los demás se esconden) */
function muestra(tb, k){
  tb.querySelectorAll('.nt-f').forEach(function(f, i){ f.classList.toggle('puesta', i === k); });
  var c = tb.nextElementSibling; if(c) [].forEach.call(c.children, function(e, i){ e.hidden = i !== k; });
}

function crearBloqueNota(b){
  var nodos = [];
  if(b.tipo === 'texto'){
    if(b.gu){
      var guDiv = document.createElement('div');
      guDiv.className  = 'gu nota-gu';
      guDiv.textContent = b.gu;
      nodos.push(guDiv);
    }
    var texDiv = document.createElement('div');
    texDiv.className = 'nota-texto';
    texDiv.innerHTML = b.html;
    nodos.push(texDiv);
  } else if(b.tipo === 'correspondencia'){
    var divC = document.createElement('div');
    divC.className = 'corresp';
    var marcar = (b.marcas !== false);          // activadas salvo que digas lo contrario
    var h = '';
    if(b.titulo) h += '<div class="corresp-titulo">' + b.titulo + '</div>';
    h += '<div class="corresp-linea gu">' + filaCorresp(b.gujarati, marcar) + '</div>';
    h += '<div class="corresp-sep"></div>';
    h += '<div class="corresp-linea es">' + filaCorresp(b.espanol, marcar) + '</div>';
    divC.innerHTML = h;
    nodos.push(divC);
  } else if(b.tipo === 'ejemplo'){
    var div = document.createElement('div');
    div.className = 'ejemplo';
    // X.X.R (Claude, 20-nov-2026): «audio» y «detalle» opcionales
    div.innerHTML =
      '<div class="gu ejemplo-gu">' + b.gu +
        (b.audio ? ' <button type="button" class="bqn-play ej-play" aria-label="Escuchar">▶</button>' : '') + '</div>' +
      (b.literal ? '<div class="ejemplo-lit">literalmente: "' + b.literal + '"</div>' : '') +
      (b.detalle ? '<div class="ejemplo-lit">' + b.detalle + '</div>' : '') +
      '<div class="ejemplo-sig">se entiende: "' + b.significado + '"</div>';
    var donde = HILO && HILO.x && HILO.x[b.gu];   // frase hecha: en qué lección se explica por dentro
    if(donde) div.append(Hilo.h('div', 'ej-donde' + (donde === 'hoy' ? ' hoy' : ''), donde === 'hoy' ? '★ Es de hoy' : '🌱 Se explica en la ' + donde));
    // 27-dic-2026 (entrega 2 del hilo): suenan todos los ejemplos; se puede tocar el ▶ o la frase
    if(b.audio) div.querySelector('.ejemplo-gu').onclick = function(){ sonarLinea(this.querySelector('.ej-play'), b.audio); };
    nodos.push(div);
  } else if(b.tipo === 'tabla'){   // 27-dic-2026 (entrega 5 del hilo): fichas { k: quién o qué, gu, audio }, dos por fila; con «muestra», los ejemplos que siguen salen de a uno: el de la ficha tocada
    var tb = document.createElement('div'); tb.className = 'nt-tabla';
    if(b.titulo){ var ti = document.createElement('div'); ti.className = 'nt-tit'; ti.textContent = b.titulo; tb.appendChild(ti); }
    b.filas.forEach(function(f, k){
      var r = document.createElement(f.audio ? 'button' : 'div'); r.className = 'nt-f';
      r.innerHTML = '<div class="nt-k">' + f.k + '</div><div class="gu nt-gu">' + f.gu + '</div>';
      if(f.audio){ r.type = 'button'; r.dataset.a = f.audio; r.classList.add('bqn-suena'); r.onclick = function(){ sonarLinea(r, f.audio); if(b.muestra) muestra(tb, k); }; }
      tb.appendChild(r);
    });
    if(b.muestra) tb.classList.add('nt-elige');
    nodos.push(tb);
  }
  return nodos;
}

Promise.all([
  fetch(JSON_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); }),
  fetch(BLOQUES_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function(r){ return r.ok ? r.json() : null; })
    .catch(function(){ return null; }),
  HL ? HL.cargar().catch(function(){ return null; }) : null,
  window.Hilo ? Hilo.cargar(_leccionRaw) : null
])
  .then(function(todo){
    var data = todo[0]; HILO = todo[3] || null;
    var deLeccion = ((todo[1] && todo[1].lecciones) || []).filter(function(x){ return x.leccion === _leccionRaw; })[0];
    var bloquesLeccion = (deLeccion && deLeccion.bloques) || [];
    document.getElementById('nav-salir').href    = data.salir;
    document.getElementById('nav-home').href     = 'contenido.html';
    document.getElementById('nav-terminar').href = data.terminar || ('leccion_pensarEnGUJ.html?leccion=' + _leccionRaw);
    if(data.terminar_texto) document.getElementById('nav-terminar').textContent = data.terminar_texto;

    var notas      = data.notas;
    var totalNotas = notas.length; N_NOTAS = totalNotas;
    var amp = paraAmpliar();
    S_AMPLIAR = amp ? totalNotas + 1 : -1;
    S_BLOQUES = bloquesLeccion.length ? totalNotas + 1 + (amp ? 1 : 0) : -1;
    TOTAL = totalNotas + 2 + (amp ? 1 : 0) + (bloquesLeccion.length ? 1 : 0); // intro + notas + (ampliar) + (bloques) + fin

    var contenedor = document.getElementById('contenedor-pantallas');

    /* ── s0: intro ── */
    var s0 = document.createElement('div');
    s0.className = 'screen active';
    s0.id        = 's0';
    if(HILO) pantallaIdea(s0, HILO, data.intro); else s0.innerHTML =
      '<span class="badge">Notas del Gujarati</span>' +
      '<h1>' + data.intro.titulo + '</h1>' +
      '<p class="lead">' + data.intro.texto + '</p>';
    var btnEmpezar       = document.createElement('button');
    btnEmpezar.className = 'btn-main';
    btnEmpezar.textContent = 'Empecemos →';
    btnEmpezar.onclick   = function(){ ir(1); };
    s0.appendChild(btnEmpezar);
    contenedor.appendChild(s0);

    /* ── s1..sN: notas ── */
    notas.forEach(function(nota, i){
      var n = i + 1;
      var s = document.createElement('div');
      s.className = 'screen';
      s.id        = 's' + n;

      var badge       = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = (nota.rotulo ? nota.rotulo + ' · ' : HILO && CLASE_NOTA[HILO.t[i]] ? CLASE_NOTA[HILO.t[i]] + ' · ' : '') + n + ' de ' + totalNotas;
      s.appendChild(badge);

      var card = document.createElement('div');
      card.className = 'nota-card' + (nota.destacado ? ' destacado' : '');

      var lugar = card, faltan = 0;   // con una tabla de «muestra», sus ejemplos van juntos en una caja, uno a la vista
      nota.bloques.forEach(function(b, bi){
        var bloqueNodos = crearBloqueNota(b);
        if(faltan && b.tipo === 'ejemplo') faltan--; else lugar = card;
        bloqueNodos.forEach(function(nodo){
          // Separación entre bloques de tipo texto cuando no es el primero
          if(b.tipo === 'texto' && bi > 0) nodo.classList.add('nota-bloque-extra');
          lugar.appendChild(nodo);
        });
        if(b.tipo === 'tabla' && b.muestra){ lugar = document.createElement('div'); lugar.className = 'nt-muestra'; card.appendChild(lugar); faltan = b.filas.length; }
      });
      card.querySelectorAll('.nt-elige').forEach(function(tb){ muestra(tb, 0); });
      s.appendChild(card);

      var btnRow          = document.createElement('div');
      btnRow.className    = 'btn-row';
      var btnAtras        = document.createElement('button');
      btnAtras.className  = 'btn-sec';
      btnAtras.textContent = '← Atrás';
      btnAtras.onclick    = function(){ ir(n - 1); };
      var btnSig          = document.createElement('button');
      btnSig.className    = 'btn-main';
      btnSig.textContent  = (n === totalNotas) ? 'Entendido →' : 'Siguiente →';
      btnSig.onclick      = function(){ ir(n + 1); };
      btnRow.appendChild(btnAtras);
      btnRow.appendChild(btnSig);

      if(VOLVER){   // vino a repasar esta tarjeta desde «Crea oraciones»
        btnSig.textContent = '← Volver a la oración'; btnSig.onclick = function(){ history.length > 1 ? history.back() : location.replace('compone.html?leccion=' + _leccionRaw); };
        btnRow.removeChild(btnAtras); badge.textContent = '📖 Repaso · lección ' + _leccionRaw; s.appendChild(btnRow); contenedor.appendChild(s); return;
      }
      if(HILO && HILO.dilo && HILO.dilo.n === n && window.Habla){
        var btnDilo = document.createElement('button'), q = HILO.dilo;
        btnDilo.type = 'button'; btnDilo.className = 'btn-sec btn-dilo'; btnDilo.textContent = '🗣️ Decir una sin mirar';
        btnDilo.onclick = function(){ if(window._ejAudio) window._ejAudio.pause(); Habla.capa({ rotulo: '🚪 Para la predicación', pide: q.q, ritmo: 10, lineas: [{ gu: q.gu, es: q.es, audio: q.a }] }); };
        s.appendChild(btnDilo);
      }
      if(nota.practica_flash && nota.practica_flash.length){
        var btnFlash       = document.createElement('a');
        btnFlash.className = 'btn-sec';
        btnFlash.innerHTML = '🎉 ¡Vamos a practicar!';
        btnFlash.href      = 'compone.html?leccion=' + _leccionRaw
                           + '&practica_flash=' + nota.practica_flash.join(',');
        s.appendChild(btnFlash);
      }

      s.appendChild(btnRow);

      contenedor.appendChild(s);
    });

    /* ── s(N+1): para ampliar (si hay algo que ya pueda leer) ── */
    if(S_AMPLIAR > 0) contenedor.appendChild(pantallaAmpliar(S_AMPLIAR, amp));

    /* ── luego: bloques de esta lección (si los hay) ── */
    if(S_BLOQUES > 0) contenedor.appendChild(pantallaBloques(S_BLOQUES, bloquesLeccion));

    /* ── último: fin ── */
    var sFin       = document.createElement('div');
    sFin.className = 'screen';
    sFin.id        = 's' + (TOTAL - 1);
    sFin.innerHTML =
      '<span class="badge">¡Listo!</span>' +
      '<h1>' + data.fin_pantalla.titulo + '</h1>' +
      '<p class="lead">' + data.fin_pantalla.texto + '</p>';

    var extra = data.fin_pantalla.boton_extra;
    if(extra && extra.habilitado){
      var btnExtra        = document.createElement('a');
      btnExtra.className  = 'btn-sec';
      btnExtra.href       = extra.pagina + '?leccion=' + _leccionRaw;
      btnExtra.textContent = extra.caption;
      sFin.appendChild(btnExtra);
    }

    if(window.Hilo && Hilo.firmeEn && Hilo.firmeEn(_leccionRaw)){   // los repasos: antes del diálogo, las ideas del módulo sin mirar (firme.js)
      var btnFirme = document.createElement('a');
      btnFirme.className = 'btn-main'; btnFirme.id = 'btn-firme'; btnFirme.href = 'firme.html?leccion=' + _leccionRaw; btnFirme.textContent = '💬 ¿Firme? Lo del módulo, sin mirar →';
      sFin.appendChild(btnFirme);
    }
    var btnFin        = document.createElement('a');
    btnFin.className  = btnFirme ? 'btn-sec' : 'btn-main';
    btnFin.href       = data.fin;
    btnFin.textContent = data.fin_texto || 'Practicar →';
    sFin.appendChild(btnFin);
    contenedor.appendChild(sFin);

    if(location.hash === '#bloques' && S_BLOQUES > 0) ir(S_BLOQUES);   // vuelve de un bloque
    if(location.hash === '#oido') document.querySelectorAll('.screen').forEach(function(s){ if(s.textContent.indexOf('Así lo vas a oír') >= 0 && /^s\d+$/.test(s.id)) ir(+s.id.slice(1)); });   // desde Novedades (26-dic-2026)
    var p = Seguir.leer('notas:' + _leccionRaw), aNota = location.hash.match(/^#n(\d+)$/);
    if(p && !(p.i > 1 && p.i <= totalNotas)) p = null;
    if(VOLVER){ document.body.classList.add('solo-repaso'); document.getElementById('nav-terminar').style.display = document.querySelector('.top-progress').style.display = 'none'; document.getElementById('nav-salir').onclick = function(){ history.back(); return false; }; ir(aNota ? Math.min(Math.max(+aNota[1], 1), totalNotas) : 1); return; }
    if(aNota) ir(Math.min(Math.max(p ? p.i : +aNota[1], 1), totalNotas));   // la última que miró
    else if(!location.hash && p) Seguir.preguntar('Ibas por la nota ' + p.i + ' de ' + totalNotas + '. ¿Sigues por ahí?', function(){ ir(p.i); }, function(){ Seguir.borrar('notas:' + _leccionRaw); });
    if(location.hash === '#ampliar' && S_AMPLIAR > 0) ir(S_AMPLIAR);   // vuelve de un tema, una clase o un bloque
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
