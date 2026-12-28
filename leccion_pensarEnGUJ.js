const _params     = new URLSearchParams(location.search);
const _leccionRaw = _params.get('leccion') || '1.1.1';
const _leccion    = _leccionRaw.replace(/\./g, '_');
const JSON_URL    = 'data/' + _leccion + '/leccion_pensarEnGUJ_' + _leccion + '.json';

document.getElementById('nav-mapa').href = 'guia_navegacion.html?leccion=' + _leccionRaw;

/* ✓ en las actividades que el alumno ya hizo (26-dic-2026; los datos los guarda ultima_posicion.js) */
function marcas(){ if(window.Progreso) Progreso.pintar(document.querySelector('.wrap'), _leccionRaw); }

fetch(JSON_URL + '?t=' + Date.now(), { cache: 'no-store' })
  .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); })
  .then(function(data){
    document.getElementById('nav-anterior').onclick = function(){ history.back(); return false; };
    document.getElementById('nav-home').href = 'contenido.html';

    function configurarBoton(id, mostrarCampo, href){
      var el = document.getElementById(id);
      if(mostrarCampo === false){ el.style.display = 'none'; }
      else { el.href = href; }
    }

    configurarBoton('btn-aprende', data.mostrar_aprende, 'aprende.html?leccion=' + _leccionRaw);
    configurarBoton('btn-compone', data.mostrar_compone, 'compone.html?leccion=' + _leccionRaw);
    configurarBoton('btn-reto',    data.mostrar_reto,    'reto.html?leccion='    + _leccionRaw);
    configurarBoton('btn-pensar',  data.mostrar_pensar,  'piensa.html?leccion='  + _leccionRaw);
    configurarBoton('btn-lectura',  data.mostrar_lectura,  'lectura.html?leccion='  + _leccionRaw);
    configurarBoton('btn-generar', data.mostrar_generar, 'generador.html?leccion=' + _leccionRaw);
    configurarBoton('btn-dialogo', data.mostrar_dialogo,
      'video.html?leccion=' + _leccionRaw + '&next=video_interactivo.html&modo=desafio');

    document.getElementById('btn-fin-leccion').href = 'leccion_fin.html?leccion=' + _leccionRaw;
    if(data.mostrar_compone === false) document.getElementById('pr-hoy').style.display = 'none';
    if(window.Hilo) Hilo.cargar(_leccionRaw).then(function(x){ if(x) document.getElementById('pr-idea').textContent = x.pd; });   // el hilo: el nombre de la idea de hoy
    marcas(); window.addEventListener('pageshow', marcas);
  })
  .then(function(){   // 21-dic-2026 (Claude, entrega 6): «🎧 Voces reales», si la lección tiene; no cambia lo que cuenta para completarla
    return fetch('data/real/clips.json', { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
      var ids = d && d.lecciones && d.lecciones[_leccionRaw], b = document.getElementById('btn-real');
      if(b && ids && ids.length){ b.href = 'real.html?leccion=' + _leccionRaw; b.style.display = ''; marcas(); }
    }).catch(function(){});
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
