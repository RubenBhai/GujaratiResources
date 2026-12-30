/* tip.js — Tips para las reuniones (Claude, 16-nov-2026; formato único desde el 19-nov-2026)
   tip.html → el tip de esta semana. Hay un solo tip: cada lunes su contenido se reemplaza por el nuevo
   (decisión de Rubén: una semana pasada ya nadie la mira). Datos: data/tips/tip.json.
   Audio de la conversación: audios/tarjetas/<audio>_<m|h>.mp3 (tarjeta 12 de las Tarjetas rápidas).
   7-dic-2026: el nivel sale del selector común «Llegué hasta la lección…» (hasta_leccion.js); data-n de cada palabra
   = posición de su lección en data/lectura/etapas.json (recursos/tips/nivelar_tip.py). Ya no usa 'tip_nivel'.
   30-dic-2026 (Rubén: «una ayuda para aprendernos las palabras y frases claves del tip de la semana»): «⚡ Apréndetelas» lleva a la Lección flash con las clases de esta semana (data/flash/listas.json); si las clases son de otra semana, no sale.
   21-dic-2026 (entrega 5 de los dos filtros): cada frase clave (#b-fra) que sea un bloque de la colección enlaza a su bloque (en_frases.js). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function leer(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var audio = new Audio(), voz = leer('tarjetas_voz', 'm'), HL = window.HastaLeccion;

  function nivel(n) {
    document.querySelectorAll('#contenido .w[data-n], #t-titulo-gu .w[data-n]').forEach(function (w) { w.classList.toggle('si', +w.dataset.n <= n); });
  }
  function marcarVoz() {
    document.querySelectorAll('.seg-btn[data-voz]').forEach(function (b) { b.classList.toggle('activo', b.dataset.voz === voz); });
  }
  function preparar(tip) {
    $('t-semana').textContent = '💡 Tip de La Atalaya · ' + tip.semana;
    $('t-titulo-gu').innerHTML = tip.titulo_gu;
    $('t-titulo-es').textContent = tip.titulo_es;
    document.title = 'Tip · ' + tip.semana + ' · Piensa en Gujarati';
    $('contenido').innerHTML = tip.html;
    // sin nivel elegido se pinta como la lección del tip (tip.nivel); «todavía no empiezo» = -1, nada en verde
    function elegido() { var v = HL.valor(); return HL.indice(v === null ? tip.nivel : v); }
    HL.barra('hl');
    HL.alCambiar(function () { nivel(elegido()); });
    nivel(elegido());
    document.querySelectorAll('.seg-btn[data-voz]').forEach(function (b) {
      b.onclick = function () { voz = b.dataset.voz; guardar('tarjetas_voz', voz); marcarVoz(); };
    });
    marcarVoz();
    fetch('data/flash/listas.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (l) {
      var pal = $('b-pal'); if (!l.tip || l.tip.id !== tip.id || !pal) return; var n = l.tip.c.length;
      pal.insertAdjacentHTML('beforebegin', '<a class="aprende" href="flash.html?lista=tip"><span class="ap-i" aria-hidden="true">⚡</span><span><b>Apréndetelas</b><small>Las palabras y frases clave de esta semana, en ' + (n === 1 ? 'una clase corta' : n + ' clases cortas') + '</small></span><span class="ap-i" aria-hidden="true">›</span></a>');
    }).catch(function () {});
    if (window.EnFrases) EnFrases.cargar().then(function (x) {
      if (!x) return;
      document.querySelectorAll('#b-fra li').forEach(function (li) {
        var g = li.querySelector('.gu'), b = g && EnFrases.bloque(g.textContent);
        if (b && !li.querySelector('.ef')) li.insertAdjacentHTML('beforeend', '<div class="ef">🧱 ' + EnFrases.enlace(b.id, 'Su bloque: ' + b.nombre + ' →') + '</div>');
      });
    });
    document.querySelectorAll('.play[data-audio]').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('.play.sonando').forEach(function (x) { x.classList.remove('sonando'); });
        audio.pause(); audio.src = 'audios/tarjetas/' + b.dataset.audio + '_' + voz + '.mp3';
        b.classList.add('sonando'); audio.onended = function () { b.classList.remove('sonando'); };
        audio.play().catch(function () { b.classList.remove('sonando'); });
      };
    });
  }
  Promise.all([fetch('data/tips/tip.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('404'); return r.json(); }), HL.cargar()]).then(function (x) {
    var tip = x[0];
    $('cargando').hidden = true; $('vista-tip').hidden = false; preparar(tip);
  }).catch(function () {
    $('cargando').textContent = 'No pude cargar el tip. Revisa la conexión e inténtalo otra vez.';
  });
})();
