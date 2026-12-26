/* ============================================================
   frases_menu.js — Menú de categorías (puerta del curso de frases).
   Lee data/frases/categorias.json y arma una tarjeta por categoría,
   cada una hacia el hub de modos: frases_hub.html?set=<set>.
   7-dic-2026: «Llegué hasta la lección…» (hasta_leccion.js) arriba, y en
   cada tarjeta cuántas frases ya se leen (el «lee» de cada frase).
   ============================================================ */
(function(){
  var URL = 'data/frases/categorias.json';
  var HL = window.HastaLeccion || null;
  var cats = [], sets = {};

  /* «Lees X de Y frases» en cada tarjeta; si no se lee ninguna, la tarjeta se atenúa (sigue abriendo). */
  function contar(){
    cats.forEach(function(c){
      var d  = sets[c.set];
      var el = document.querySelector('.cat-cuenta[data-set="' + c.set + '"]');
      if(!d || !el) return;
      var tot = (d.frases || []).length;
      var ya  = (d.frases || []).filter(function(f){ return !HL || HL.puede(f.lee); }).length;
      var sin = !HL || HL.valor() === null;
      el.textContent = sin ? tot + ' frases' : 'Lees ' + ya + ' de ' + tot + ' frases';
      el.parentNode.parentNode.classList.toggle('hl-lejos', !sin && ya === 0);
    });
  }

  fetch(URL + '?t=' + Date.now(), { cache:'no-store' })
    .then(function(r){ if(!r.ok) throw new Error('404'); return r.json(); })
    .then(function(data){
      if(data.titulo) document.getElementById('menu-titulo').textContent = data.titulo;
      document.getElementById('menu-desc').textContent = data.descripcion || '';

      var lista = document.getElementById('cat-lista');
      cats      = data.categorias || [];
      if(cats.length === 0){
        lista.innerHTML = '<p class="hint">Aún no hay categorías disponibles.</p>';
        return;
      }
      var html = '';
      cats.forEach(function(c){
        html += '<a class="cat-card" href="frases_hub.html?set=' + encodeURIComponent(c.set) + '">';
        html +=   '<span class="cat-icono">' + (c.icono || '💬') + '</span>';
        html +=   '<span class="cat-info">';
        html +=     '<span class="cat-nombre">' + (c.nombre || c.set) + '</span>';
        if(c.descripcion) html += '<span class="cat-desc">' + c.descripcion + '</span>';
        html +=     '<span class="cat-cuenta" data-set="' + c.set + '"></span>';
        html +=   '</span>';
        html +=   '<span class="cat-flecha">→</span>';
        html += '</a>';
      });
      lista.innerHTML = html;
      if(window.Progreso) Progreso.pintar(lista);   // ✓ en lo que ya estudió (26-dic-2026)
      // Cada conjunto trae el «lee» de sus frases: con eso se cuenta lo que ya se lee.
      return Promise.all(cats.map(function(c){
        return fetch('data/frases/frases_' + encodeURIComponent(c.set) + '.json?t=' + Date.now(), { cache:'no-store' })
          .then(function(r){ return r.ok ? r.json() : null; })
          .then(function(d){ sets[c.set] = d; })
          .catch(function(){});
      })).then(function(){ return HL ? HL.cargar() : null; }).then(contar);
    })
    .catch(function(){
      document.getElementById('cat-lista').innerHTML =
        '<p class="error-carga">No se pudo cargar el curso de frases. Revisa tu conexión.</p>';
    });

  if(HL){ HL.barra('hl'); HL.alCambiar(contar); }
  Frases.checarVersion();
})();
