/* ═══════════════════════════════════════════════════════════════
   efecto_victoria.js — Cargador de celebración (por lección)
   ═══════════════════════════════════════════════════════════════
   Este archivo va en la raíz del sitio (junto a los .html), es fijo
   y no cambia entre lecciones. NO contiene el efecto visual en sí —
   ese vive por lección, en data/{programa_efecto_victoria}.js

   Uso desde cualquier motor:

     <script src="efecto_victoria.js"></script>
     ...
     revisarVictoria(resultado.porcentaje, data.sonido_victoria, data.programa_efecto_victoria, _leccion, function(){ …lo que suena después… });

   Convención que debe cumplir el archivo del efecto (ej. data/pinata.js):
   debe definir una función global llamada exactamente ejecutarEfectoVictoria(),
   sin parámetros, que arme y dispare su propia animación (crea sus propios
   elementos, se limpia sola al terminar). Cada lección puede tener un
   archivo de efecto distinto, con nombre distinto, mientras cumpla esa
   única regla.
   ═══════════════════════════════════════════════════════════════ */

var UMBRAL_VICTORIA = 80;

/* despues (opcional, 27-dic-2026): lo que suena luego (el nombre de la letra). Antes sonaban a la vez y la música lo tapaba. */
function revisarVictoria(porcentaje, sonidoUrl, nombrePrograma, leccionFolder, despues) {
  var dicho = false, voz = despues && document.getElementById('player'), luego = function(){ if (!dicho && despues) { dicho = true; if (voz) voz.muted = false; despues(); } };
  if (typeof porcentaje !== 'number' || porcentaje < UMBRAL_VICTORIA) return luego();
  if (!nombrePrograma || !leccionFolder) return luego(); // sin programa o sin lección, no hay qué cargar

  if (sonidoUrl) {
    /* iPhone: un audio solo puede sonar más tarde si su primer play() fue dentro del toque. Se le da permiso ahora, en silencio */
    if (voz) try { voz.muted = true; if (!voz.getAttribute('src')) voz.src = sonidoUrl; var q = voz.play(); if (q && q.then) q.then(function(){ if (!dicho) { voz.pause(); voz.muted = false; } }, function(){ voz.muted = false; }); } catch (e) { voz.muted = false; }
    try {
      var audio = new Audio(sonidoUrl);
      audio.onended = luego; audio.onerror = luego; setTimeout(luego, 4000);   // si la música no termina o no carga, la letra suena igual
      audio.play().catch(luego);
    } catch (e) { luego(); }
  } else luego();

  var url = 'data/' + nombrePrograma + '.js';
  // Si este mismo efecto ya se cargó en la página, reutilizarlo en vez de
  // insertar (y descargar) otro <script> en cada victoria.
  if (revisarVictoria._cargado === nombrePrograma && typeof ejecutarEfectoVictoria === 'function') {
    ejecutarEfectoVictoria();
    return;
  }
  var script = document.createElement('script');
  script.src = url + '?t=' + Date.now(); // evita caché vieja, mismo patrón que el resto del sitio
  script.onload = function() {
    if (typeof ejecutarEfectoVictoria === 'function') {
      revisarVictoria._cargado = nombrePrograma;
      ejecutarEfectoVictoria();
    } else {
      console.warn('efecto_victoria: ' + url + ' cargó pero no definió ejecutarEfectoVictoria()');
    }
  };
  script.onerror = function() {
    console.warn('efecto_victoria: no se pudo cargar ' + url);
  };
  document.head.appendChild(script);
}
