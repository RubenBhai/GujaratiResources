const BASE        = '.';
const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const JSON_URL    = 'data/' + _leccion + '/leccion_notas_' + _leccion + '.json';
// 16-dic-2026 (Claude): «🧱 Bloques de esta lección» — las piezas del diálogo que tienen su «Bloque de construcción».
// Datos: data/bloques/en_lecciones.json (recursos/bloques/bloques_en_lecciones.py). Si no se puede cargar, no hay pantalla.
// v106: si el bloque tiene varios usos, cada línea dice cuál tiene («Aquí: …»).
const BLOQUES_URL = 'data/bloques/en_lecciones.json';

document.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + _leccionRaw;

let TOTAL = 0;
let S_BLOQUES = -1;   // número de la pantalla de bloques (-1: esta lección no tiene)

function ir(n){
  document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
  document.getElementById('s' + n).classList.add('active');
  document.getElementById('top-fill').style.width = Math.round((n / (TOTAL - 1)) * 100) + '%';
  // En la pantalla de bloques la dirección lleva #bloques: al volver de un bloque («← Atrás») se abre aquí mismo.
  var hash = (n === S_BLOQUES) ? '#bloques' : '';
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

/* Pinta una fila de elementos coloreados. color: 1, 2 o 3.
   El numerito volado repite la correspondencia sin depender del color. */
function filaCorresp(items, marcar){
  return (items || []).map(function(it){
    var c     = it.color || 1;
    var marca = marcar ? '<sup class="corresp-num">' + c + '</sup>' : '';
    return '<span class="corresp-el c' + c + '">' + it.texto + marca + '</span>';
  }).join('');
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
        (b.audio ? ' <button type="button" class="ej-play" aria-label="Escuchar" style="margin-left:8px;width:36px;height:36px;border-radius:50%;border:2px solid currentColor;background:transparent;color:inherit;cursor:pointer;font-size:.9rem;vertical-align:middle">▶</button>' : '') + '</div>' +
      (b.literal ? '<div class="ejemplo-lit">literalmente: "' + b.literal + '"</div>' : '') +
      (b.detalle ? '<div class="ejemplo-lit">' + b.detalle + '</div>' : '') +
      '<div class="ejemplo-sig">se entiende: "' + b.significado + '"</div>';
    if(b.audio){
      div.querySelector('.ej-play').onclick = function(){
        if(!window._ejAudio) window._ejAudio = new Audio();
        window._ejAudio.pause(); window._ejAudio.src = b.audio; window._ejAudio.play().catch(function(){});
      };
    }
    nodos.push(div);
  }
  return nodos;
}

Promise.all([
  fetch(JSON_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); }),
  fetch(BLOQUES_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function(r){ return r.ok ? r.json() : null; })
    .catch(function(){ return null; })
])
  .then(function(todo){
    var data = todo[0];
    var deLeccion = ((todo[1] && todo[1].lecciones) || []).filter(function(x){ return x.leccion === _leccionRaw; })[0];
    var bloquesLeccion = (deLeccion && deLeccion.bloques) || [];
    document.getElementById('nav-salir').href    = data.salir;
    document.getElementById('nav-home').href     = data.home;
    document.getElementById('nav-terminar').href = data.terminar || ('leccion_pensarEnGUJ.html?leccion=' + _leccionRaw);
    if(data.terminar_texto) document.getElementById('nav-terminar').textContent = data.terminar_texto;

    var notas      = data.notas;
    var totalNotas = notas.length;
    S_BLOQUES = bloquesLeccion.length ? totalNotas + 1 : -1;
    TOTAL = totalNotas + 2 + (bloquesLeccion.length ? 1 : 0); // intro + notas + (bloques) + fin

    var contenedor = document.getElementById('contenedor-pantallas');

    /* ── s0: intro ── */
    var s0 = document.createElement('div');
    s0.className = 'screen active';
    s0.id        = 's0';
    s0.innerHTML =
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
      badge.textContent = n + ' de ' + totalNotas;
      s.appendChild(badge);

      var card = document.createElement('div');
      card.className = 'nota-card' + (nota.destacado ? ' destacado' : '');

      nota.bloques.forEach(function(b, bi){
        var bloqueNodos = crearBloqueNota(b);
        bloqueNodos.forEach(function(nodo){
          // Separación entre bloques de tipo texto cuando no es el primero
          if(b.tipo === 'texto' && bi > 0) nodo.classList.add('nota-bloque-extra');
          card.appendChild(nodo);
        });
      });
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

    /* ── s(N+1): bloques de esta lección (si los hay) ── */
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

    var btnFin        = document.createElement('a');
    btnFin.className  = 'btn-main';
    btnFin.href       = data.fin;
    btnFin.textContent = data.fin_texto || 'A Pensar en GUJARATI →';
    sFin.appendChild(btnFin);
    contenedor.appendChild(sFin);

    if(location.hash === '#bloques' && S_BLOQUES > 0) ir(S_BLOQUES);   // vuelve de un bloque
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
        try { localStorage.setItem('appVersion', serverV); } catch(e) {}
        location.reload(true);
      }
    })
    .catch(function(){});
})();
