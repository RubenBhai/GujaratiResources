/* continuar.js (Claude, 27-nov-2026): el botón «▶ Continuar donde quedaste» y, si el alumno vuelve después de 14 días
   o más, la invitación a «Mi guía» (28-dic-2026; antes, al test de nivel). Pinta dentro de <div id="continuar"></div>, en el menú principal. */
(function () {
  var caja = document.getElementById('continuar'); if (!caja) return;
  if (!document.getElementById('cont-css')) { var st = document.createElement('style'); st.id = 'cont-css'; st.textContent =
    '#continuar[hidden]{display:none}' +
    '.cont-btn{display:flex;align-items:center;gap:12px;background:rgba(163,201,69,.12);border:1px solid rgba(163,201,69,.55);border-radius:14px;padding:12px 14px;margin:0 0 12px;color:inherit;text-decoration:none}' +
    '.cont-btn:hover,.cont-btn:focus-visible{border-color:#A3C945;outline:none}' +
    '.cont-ico{flex:0 0 40px;height:40px;border-radius:50%;background:#A3C945;color:#1F2A10;display:flex;align-items:center;justify-content:center;font-weight:700}' +
    '.cont-tx{flex:1;display:flex;flex-direction:column;line-height:1.35;min-width:0}.cont-tx b{font-size:1.02rem}.cont-tx span{opacity:.75;font-size:.9rem}.cont-fl{font-size:1.2rem;opacity:.7}' +
    '.cont-aviso{background:rgba(184,134,61,.12);border:1px solid rgba(184,134,61,.45);border-radius:14px;padding:12px 14px;margin:0 0 12px;line-height:1.5}' +
    '.cont-aviso a{color:#B8863D;font-weight:700;white-space:nowrap}';
    document.head.appendChild(st); }
  var NOMBRE = { leccion_intro: 'Inicio', video: 'Video', leccion_letra: 'Letras', leccion_vocal: 'Vocales', leccion_plana: 'Escritura',
    leccion_palabra_intro: 'Palabras', leccion_palabra: 'Palabras', leccion_palabra_fin: 'Palabras', leccion_notas: 'La idea de hoy', vuelven: 'Vuelven',
    leccion_pensarEnGUJ: 'Practicar', leccion_fin: 'Final de la lección', juego: 'Juego', practica: 'Práctica', aprende: 'Aprende',
    compone: 'Compone', reto: 'Reto', reto_flash: 'Reto relámpago', piensa: 'Piensa', generador: 'Generador', lectura: 'Lectura',
    video_interactivo: 'Diálogo', video_jw: 'Video', repaso: 'Repaso', guia_navegacion: 'Mapa de la lección', dictado: 'Dictado',
    backwards: 'Repetir por partes', cantar_jw: 'Canción' };
  window.pintarContinuar = pintar; pintar();
  /* Terminó una lección: «Continuar» lleva a la siguiente publicada, no a la pantalla final que ya vio (26-dic-2026) */
  function seguir(L) {
    var H = window.HastaLeccion, b = caja.querySelector('.cont-btn'); if (!H || !b) return;
    H.cargar().then(function () {
      var o = H.orden(), i = o.indexOf(L) + 1; while (i > 0 && i < o.length && window.Progreso && Progreso.completa(o[i])) i++;
      if (i < 1 || i >= o.length || !H.publicada(o[i])) return;
      b.href = 'leccion_loader.html?leccion=' + o[i];
      b.querySelector('b').textContent = 'Sigue con la lección ' + o[i];
      b.querySelector('.cont-tx > span').textContent = '✔ Ya terminaste la ' + L;
    }).catch(function () {});
  }
  function pintar() {
  var p = null; try { p = JSON.parse(localStorage.getItem('ultima_posicion') || 'null'); } catch (e) {}
  var hechas = 0; try { for (var i = 0; i < localStorage.length; i++) if (/^leccion_/.test(localStorage.key(i)) && localStorage.getItem(localStorage.key(i)) === 'completada') hechas++; } catch (e) {}
  var dias = p && p.t ? Math.floor((Date.now() - p.t) / 864e5) : null;
  function hace(d) { return d === 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días'; }
  var h = '';
  if (p && p.url) {
    var bajada = false; try { bajada = !!localStorage.getItem('manifest_' + p.leccion.replace(/\./g, '_')); } catch (e) {}
    if (bajada) p.url = 'leccion_loader.html?leccion=' + p.leccion + '&ir=1';   // 26-dic-2026: si hubo mejoras, las baja y sigue donde quedó
    h += '<a class="cont-btn" href="' + p.url.replace(/"/g, '&quot;') + '"><span class="cont-ico">▶</span><span class="cont-tx"><b>Continuar la lección ' + p.leccion + '</b>' +
         '<span>' + (window.Progreso ? Progreso.nombre(p.pagina) : NOMBRE[p.pagina] || 'Donde quedaste') + ' · ' + hace(dias) + '</span></span><span class="cont-fl">→</span></a>';
  }
  var tn = null; try { tn = JSON.parse(localStorage.getItem('test_nivel') || 'null'); } catch (e) {}
  var testReciente = tn && p && tn.t > p.t;                    // ya hizo el test después de su última lección
  var conGuia = false; try { conGuia = !!localStorage.getItem('guia'); } catch (e) {}
  if (!conGuia && !testReciente && dias !== null && dias >= 14) {   // con guía, ella misma le prepara la vuelta
    h += '<div class="cont-aviso"><b>¡Qué bueno verte de nuevo! Pasaron ' + dias + ' días.</b> ' +
         'Si te sientes perdido, tu guía te dice por dónde seguir. <a href="guia.html">Armar mi guía →</a></div>';
  }
  caja.innerHTML = h; caja.hidden = !h;
  if (p && p.pagina === 'leccion_fin') { if (document.readyState === 'complete') seguir(p.leccion); else window.addEventListener('load', function () { seguir(p.leccion); }); }
  }
})();
