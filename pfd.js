/* pfd.js (Claude, 20-nov-2026): «Palabra → Frase → Diálogo» del menú principal.
   Contenido propio, organizado por tramos de lectura (Todos · 1.1.1 → 1.2.3 · 1.3.1 → 1.3.3 · …), SIN candados.
   Cada palabra se lee con las letras de su tramo; las frases simulan la predicación, las revisitas, el estudio,
   la llegada a la reunión y la vida en casa. Audio solo en los diálogos (y en los ejemplos que salen de un diálogo).
   Sin romanización. Datos: data/pfd/tramos.json (recursos/pfd/construir_tramos.py).
   pfd.html            → menú
   pfd.html#palabras   → tarjetas que se voltean, repaso espaciado (localStorage «pfdm_srs»)
   pfd.html#frases     → las frases de ejemplo, por situación
   pfd.html#dialogos   → los diálogos con audio por línea y «escuchar todo»
   pfd.html#numeros    → los números que ya se leen (ordenados) y los ordinales («primero, segundo…»)
   El repaso de final de lección (con candados) es pfd_repaso.html.
   16-dic-2026: una palabra con varios sentidos («testigo; Testigo de Jehová») trae «sentidos», cada uno con su ejemplo
   (recursos/pfd/sentidos_pfd.py); la tarjeta y la lista de frases muestran cada sentido con el suyo.
   7-dic-2026: cada palabra y cada diálogo traen «lee»; el selector común «Llegué hasta la lección…» (hasta_leccion.js)
   elige el tramo por defecto y atenúa lo que todavía no se lee. Las clases maestras viven en clases.html.
   8-dic-2026: números del 1 al 100, 200, 300, mil, diez mil, cien mil y un millón, y los ordinales del 1 al 20 (recursos/pfd/numeros.py). */
(function () {
  'use strict';
  var $app = document.getElementById('app');
  var D = null, player = new Audio(), sonando = null, cola = [];
  var DIAS = [0, 1, 3, 7, 14, 30];
  var HL = window.HastaLeccion;

  function leer(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var el = document.getElementById('toast'); el.textContent = t; el.classList.add('ver'); clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('ver'); }, 2200); }

  /* ── filtros: tramo y situación ── */
  function listos() { return D.tramos.filter(function (t) { return t.listo; }); }
  function tramoDeNivel() {   // sin tramo guardado: el del nivel elegido, si ya está listo
    var v = HL.nivelLetras ? HL.nivelLetras(HL.lectura ? HL.lectura() : HL.valor()) : HL.valor(), t = v && listos().filter(function (t) { return HL.indice(t.desde) <= HL.indice(v) && HL.indice(v) <= HL.indice(t.hasta); })[0];
    return t ? t.id : 'todos';
  }
  function tramoSel() { var f = leer('pfdm_tramo', null) || tramoDeNivel(); return (f === 'todos' || listos().some(function (t) { return t.id === f; })) ? f : 'todos'; }
  function sitSel() { var s = leer('pfdm_sit', 'todas'); return (s === 'todas' || D.situaciones[s]) ? s : 'todas'; }
  function tramosVisibles() { var f = tramoSel(); return listos().filter(function (t) { return f === 'todos' || t.id === f; }); }
  function junta(campo, conSit) {
    var s = sitSel(), out = [];
    tramosVisibles().forEach(function (t) { (t[campo] || []).forEach(function (x) { if (!conSit || s === 'todas' || x.sit === s) out.push(Object.assign({ tramo: t }, x)); }); });
    return out;
  }
  function filtrosHtml(conSit) {
    var f = tramoSel(), h = '<div class="filtro" data-fila="tramo"><button class="chip' + (f === 'todos' ? ' on' : '') + '" data-t="todos">Todos</button>';
    D.tramos.forEach(function (t) {
      h += '<button class="chip' + (f === t.id ? ' on' : '') + (t.listo ? '' : ' pronto') + '" data-t="' + t.id + '">' + E(t.nombre) + (t.listo ? '' : ' · pronto') + '</button>';
    });
    h += '</div>';
    if (conSit) {
      var s = sitSel();
      h += '<div class="filtro" data-fila="sit"><button class="chip sit' + (s === 'todas' ? ' on' : '') + '" data-s="todas">Todas las situaciones</button>';
      Object.keys(D.situaciones).forEach(function (k) {
        h += '<button class="chip sit' + (s === k ? ' on' : '') + '" data-s="' + k + '">' + E(D.situaciones[k]) + '</button>';
      });
      h += '</div>';
    }
    return h;
  }
  function enlazarFiltros(redibujar) {
    $app.querySelectorAll('.filtro').forEach(function (fila) { var on = fila.querySelector('.chip.on'); if (on) fila.scrollLeft = on.offsetLeft - (fila.clientWidth - on.offsetWidth) / 2; });
    $app.querySelectorAll('.chip[data-t]').forEach(function (c) {
      c.onclick = function () {
        if (c.classList.contains('pronto')) { toast('Muy pronto: se llena cuando lleguen esas lecciones'); return; }
        guardar('pfdm_tramo', c.dataset.t); redibujar();
      };
    });
    $app.querySelectorAll('.chip[data-s]').forEach(function (c) { c.onclick = function () { guardar('pfdm_sit', c.dataset.s); redibujar(); }; });
  }
  function vacio() { return '<div class="bloqueado">No hay nada en esta combinación todavía.<br>Prueba con «Todas las situaciones» o con otro tramo.</div>'; }

  /* ── audio ── */
  function parar() { cola = []; player.pause(); if (sonando) sonando.classList.remove('sonando'); sonando = null; $app.querySelectorAll('.item.activa').forEach(function (x) { x.classList.remove('activa'); }); }
  function oir(src, btn, alTerminar) {
    if (!src) return;
    if (sonando) sonando.classList.remove('sonando');
    player.pause(); player.src = src; sonando = btn || null;
    if (btn) btn.classList.add('sonando');
    player.onended = function () { if (btn) btn.classList.remove('sonando'); if (alTerminar) alTerminar(); };
    player.play().catch(function () { if (btn) btn.classList.remove('sonando'); cola = []; });
  }
  function enlazarPlays(raiz) {
    raiz.querySelectorAll('.play[data-a]').forEach(function (b) {
      b.onclick = function (ev) { ev.stopPropagation(); cola = []; oir(b.dataset.a, b); };
    });
  }
  function avatar(quien) {
    var p = D.personajes[quien] || {}, ini = E(quien.charAt(0));
    return p.img ? '<img class="av" src="' + E(p.img) + '" alt="" onerror="this.outerHTML=\'<span class=&quot;av ini&quot; style=&quot;background:' + E(p.color) + '&quot;>' + ini + '</span>\'">'
      : '<span class="av ini" style="background:' + E(p.color || '#4A3D37') + '">' + ini + '</span>';
  }

  /* ── menú ── */
  function menu() {
    parar();
    document.getElementById('nav-atras').href = 'contenido.html';
    var np = junta('palabras').length, nf = np, nd = junta('dialogos').length, nn = junta('numeros').length + junta('ordinales').length;
    $app.innerHTML = '<span class="badge">Practica con lo que ya lees</span><h1>Palabra → Frase → Diálogo</h1>' +
      '<p class="sub">Palabras útiles para predicar, para las revisitas, el estudio, la reunión y la casa, ordenadas por las letras de cada tramo.</p>' +
      '<div id="hl"></div>' + filtrosHtml(false) +
      '<a class="opcion" href="#palabras"><span class="ico">🔤</span><div><div class="t">Palabras</div><div class="d">Tarjetas que se voltean, con un ejemplo</div></div><span class="n">' + np + '</span></a>' +
      '<a class="opcion" href="#frases"><span class="ico">💬</span><div><div class="t">Frases</div><div class="d">Cada palabra dentro de una frase, por situación</div></div><span class="n">' + nf + '</span></a>' +
      '<a class="opcion" href="#dialogos"><span class="ico">🎭</span><div><div class="t">Diálogos</div><div class="d">Escucha cómo se usan en una conversación</div></div><span class="n">' + nd + '</span></a>' +
      (nn ? '<a class="opcion" href="#numeros"><span class="ico">🔢</span><div><div class="t">Números</div><div class="d">Los que ya sabes leer: para citas y capítulos</div></div><span class="n">' + nn + '</span></a>' : '') +
      '<p class="sub" style="margin-top:22px">¿Ya terminaste una lección? Repasa sus palabras y su diálogo en el <a href="pfd_repaso.html" style="color:var(--saffron)">repaso de lecciones →</a></p>';
    HL.barra('hl');
    enlazarFiltros(menu);
  }

  /* ── palabras ── */
  function srs() { try { return JSON.parse(leer('pfdm_srs', '{}')) || {}; } catch (e) { return {}; } }
  function hoy() { return Math.floor(Date.now() / 86400000); }
  /* los ejemplos de una palabra: uno por sentido si los tiene, con el sentido a la vista */
  function ejemplosDe(p) { return p.sentidos && p.sentidos.length ? p.sentidos : (p.ejemplo ? [p.ejemplo] : []); }
  function marcarGu(frase, palabra) {
    var t = palabra.replace(/[.?!…]/g, '').trim(), h = E(frase);
    return t ? h.split(E(t)).join('<mark>' + E(t) + '</mark>') : h;
  }
  var mazo = [], pos = 0, todasModo = false;
  function armarMazo() {
    var s = srs(), d = hoy(), lista = junta('palabras', true);
    mazo = todasModo ? lista.slice() : lista.filter(function (p) { var r = s[p.gu]; return !r || r.prox <= d; });
    // primero las que ya se leen; dentro de eso, las de caja más baja
    mazo.sort(function (a, b) { var ra = s[a.gu], rb = s[b.gu]; return (HL.puede(b.lee) - HL.puede(a.lee)) || (ra ? ra.caja : -1) - (rb ? rb.caja : -1) || Math.random() - 0.5; });
    pos = 0;
  }
  function palabras(rehacer) {
    parar();
    document.getElementById('nav-atras').href = '#';
    if (rehacer !== false) armarMazo();
    var h = '<span class="badge">Palabras</span><h1>Tarjetas</h1>' + filtrosHtml(true);
    var total = junta('palabras', true).length;
    if (!total) { $app.innerHTML = h + vacio(); enlazarFiltros(palabras); return; }
    if (pos >= mazo.length) {
      h += '<div class="bloqueado">¡Al día! 🎉<br>Ya repasaste las ' + total + ' palabras que tocaban.<br><br>' +
        '<button class="btn sec" id="otra-vuelta" style="max-width:280px">Repasar todas otra vez</button></div>';
      $app.innerHTML = h; enlazarFiltros(palabras);
      document.getElementById('otra-vuelta').onclick = function () { todasModo = true; palabras(); todasModo = false; };
      return;
    }
    var p = mazo[pos], ej = p.ejemplo;
    h += '<div class="mazo-info"><span>' + (pos + 1) + ' de ' + mazo.length + '</span><span>' + E(D.situaciones[p.sit] || '') + '</span></div>' +
      '<div class="tarjeta" id="tarj"><div class="in">' +
      '<div class="cara"><div class="grande gu">' + E(p.gu) + '</div>' +
      '<div class="pista">¿Qué significa? Toca la tarjeta para voltearla</div>' + (HL.puede(p.lee) ? '' : HL.marca(p.lee)) + '</div>' +
      '<div class="cara atras"><div class="grande gu" style="font-size:2.2rem">' + E(p.gu) + '</div><div class="es">' + E(p.es) + '</div>' +
      ejemplosDe(p).map(function (ej, i) {
        return '<div class="ejemplo">' + (ej.s ? '<div class="quien">' + (i + 1) + ' · ' + E(ej.s) + '</div>' : '') +
          '<div style="display:flex;gap:10px;align-items:center"><div style="flex:1"><div class="gu">' + marcarGu(ej.gu, p.gu) + '</div><div class="es2">' + E(ej.es) + '</div></div>' +
          (ej.audio ? '<button class="play" data-a="' + E(ej.audio) + '" aria-label="Escuchar la frase">▶</button>' : '') + '</div></div>';
      }).join('') +
      '</div></div></div>' +
      '<div class="botones"><button class="btn otra" id="b-otra">Otra vez</button><button class="btn sabe" id="b-sabe">¡La sé!</button></div>';
    $app.innerHTML = h; enlazarFiltros(palabras); enlazarPlays($app);
    var tj = document.getElementById('tarj');
    tj.onclick = function () { tj.classList.toggle('vuelta'); };
    function responder(bien) {
      var s = srs(), r = s[p.gu] || { caja: 0 };
      r.caja = bien ? Math.min(r.caja + 1, DIAS.length - 1) : 0;
      r.prox = hoy() + (bien ? DIAS[r.caja] : 0);
      s[p.gu] = r; guardar('pfdm_srs', JSON.stringify(s));
      if (!bien) mazo.push(p);
      pos++; palabras(false);
    }
    document.getElementById('b-otra').onclick = function () { responder(false); };
    document.getElementById('b-sabe').onclick = function () { responder(true); };
  }

  /* ── frases ── */
  function frases() {
    parar();
    document.getElementById('nav-atras').href = '#';
    var h = '<span class="badge">Frases</span><h1>La palabra en una frase</h1>' + filtrosHtml(true);
    var ps = junta('palabras', true);
    if (!ps.length) { $app.innerHTML = h + vacio(); enlazarFiltros(frases); return; }
    Object.keys(D.situaciones).forEach(function (k) {
      var g = ps.filter(function (p) { return p.sit === k; });
      if (!g.length) return;
      h += '<div class="lec-titulo">' + E(D.situaciones[k]) + '</div>';
      g.forEach(function (p) {
        var lejos = !HL.puede(p.lee);
        ejemplosDe(p).forEach(function (ej) {      // una fila por sentido: «palabra · sentido» y su ejemplo
          h += '<div class="item' + (lejos ? ' hl-lejos' : '') + '"><div class="tx"><div class="pal"><span class="gu">' + E(p.gu) + '</span> · ' + E(ej.s || p.es) + '</div>' +
            '<div class="gu">' + marcarGu(ej.gu, p.gu) + '</div><div class="es2">' + E(ej.es) + '</div>' + (lejos ? HL.marca(p.lee) : '') + '</div>' +
            (ej.audio ? '<button class="play" data-a="' + E(ej.audio) + '" aria-label="Escuchar">▶</button>' : '') + '</div>';
        });
      });
    });
    h += '<p class="sub nota">▶ = la frase sale en un diálogo; ahí la escuchas completa.</p>';
    $app.innerHTML = h; enlazarFiltros(frases); enlazarPlays($app);
  }

  /* ── diálogos ── */
  function quienesDe(d) { var q = []; d.lineas.forEach(function (l) { if (q.indexOf(l.quien) < 0) q.push(l.quien); }); return q; }
  function cabDialogo(d) {   // situación, título, la marca de letras si todavía no se lee y «Aquí practicas»
    var lejos = !HL.puede(d.lee);
    return '<div class="cab"><div><div class="quien" style="color:var(--saffron);font-size:.75rem;letter-spacing:.1em;text-transform:uppercase">' + E(D.situaciones[d.sit] || '') + '</div>' +
      '<div class="tit">' + E(d.titulo) + '</div>' + (lejos ? HL.marca(d.lee) : '') +
      (window.EnFrases ? EnFrases.dialogo(d.lineas.map(function (l) { return l.gu; }), 'Aquí practicas', 3) : '') + '</div></div>';   // 21-dic-2026, entrega 5
  }
  function avsDe(d) { var q = quienesDe(d); return '<div class="avs">' + q.map(avatar).join('') + '<span class="nombres">' + q.map(E).join(' · ') + '</span></div>'; }
  /* 21-dic-2026 (Rubén, 21:20: «Siiiii»): la lista queda corta y cada diálogo se abre en su propia pantalla (#dialogos/<id>), como en los
     Diálogos maestros: «← Diálogos», el anterior y el siguiente (de la lista con los filtros de ahora). Antes se abría ahí mismo (<details>). */
  function dialogos() {
    parar();
    document.getElementById('nav-atras').href = '#';
    var h = '<span class="badge">Diálogos</span><h1>Escucha la conversación</h1>' + filtrosHtml(true);
    var ds = junta('dialogos', true);
    if (!ds.length) { $app.innerHTML = h + vacio(); enlazarFiltros(dialogos); return; }
    ds.forEach(function (d) {
      h += '<div class="dlg' + (HL.puede(d.lee) ? '' : ' hl-lejos') + '">' + cabDialogo(d) + avsDe(d) +   // «Aquí practicas» trae enlaces: la tarjeta no es un enlace
        '<a class="btn sec dlg-ver" href="#dialogos/' + encodeURIComponent(d.id) + '">Ver el diálogo (' + d.lineas.length + ' líneas) →</a></div>';
    });
    $app.innerHTML = h; enlazarFiltros(dialogos);
  }
  function dialogo(id) {
    parar();
    var ds = junta('dialogos', true), n = -1, d = null;
    ds.forEach(function (x, k) { if (x.id === id) { n = k; d = x; } });
    if (!d) listos().forEach(function (t) { (t.dialogos || []).forEach(function (x) { if (x.id === id) d = Object.assign({ tramo: t }, x); }); });   // fuera de los filtros de ahora
    if (!d) { location.replace('#dialogos'); return; }
    document.getElementById('nav-atras').href = '#dialogos';
    var ant = n > 0 ? ds[n - 1] : null, sig = n >= 0 && n + 1 < ds.length ? ds[n + 1] : null;
    var h = '<span class="badge">Diálogo' + (n >= 0 ? ' ' + (n + 1) + ' de ' + ds.length : '') + '</span>' +
      '<div class="dlg dlg-sola' + (HL.puede(d.lee) ? '' : ' hl-lejos') + '">' + cabDialogo(d) + avsDe(d) +
      '<div class="acc"><button class="btn sec todo">▶ Escuchar todo</button><button class="btn sec ocultar">🙈 Ocultar español</button></div>' +
      d.lineas.map(function (x, i) {
        var c = (D.personajes[x.quien] || {}).color || 'var(--saffron)';
        return '<div class="item" data-i="' + i + '"><div class="tx"><div class="quien" style="color:' + E(c) + '">' + E(x.quien) + '</div><div class="gu">' + E(x.gu) +
          '</div><div class="es2">' + E(x.es) + '</div></div>' + (x.audio ? '<button class="play" data-a="' + E(x.audio) + '" aria-label="Escuchar">▶</button>' : '') + '</div>';
      }).join('') + '</div>' +
      '<div class="botones bq-nav">' + (ant ? '<a class="btn sec" href="#dialogos/' + encodeURIComponent(ant.id) + '">← ' + E(ant.titulo) + '</a>' : '') +
      '<a class="btn sec" href="#dialogos">Todos los diálogos</a>' +
      (sig ? '<a class="btn sec" href="#dialogos/' + encodeURIComponent(sig.id) + '">' + E(sig.titulo) + ' →</a>' : '') + '</div>';
    $app.innerHTML = h; enlazarPlays($app);
    var caja = $app.querySelector('.dlg'), b = $app.querySelector('.btn.todo');
    b.onclick = function () {
      if (b.classList.contains('on')) { parar(); b.classList.remove('on'); b.textContent = '▶ Escuchar todo'; return; }
      parar(); b.classList.add('on'); b.textContent = '■ Parar';
      cola = Array.prototype.slice.call(caja.querySelectorAll('.item[data-i]'));
      (function sigue() {
        $app.querySelectorAll('.item.activa').forEach(function (x) { x.classList.remove('activa'); });
        var it = cola.shift();
        if (!it) { b.classList.remove('on'); b.textContent = '▶ Escuchar todo'; return; }
        var pl = it.querySelector('.play');
        if (!pl) { sigue(); return; }
        it.classList.add('activa'); it.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        oir(pl.dataset.a, pl, function () { if (b.classList.contains('on')) setTimeout(sigue, 450); });
      })();
    };
    $app.querySelector('.btn.ocultar').onclick = function () {
      var on = caja.classList.toggle('sin-es');
      this.textContent = on ? '👁 Mostrar español' : '🙈 Ocultar español';
    };
  }

  /* ── números ── */
  function valor(c) { var n = 0; String(c).replace(/[^૦-૯0-9]/g, '').split('').forEach(function (d) { var k = '૦૧૨૩૪૫૬૭૮૯'.indexOf(d); n = n * 10 + (k < 0 ? +d : k); }); return n; }
  function unicos(lista) { var vistos = {}; return lista.filter(function (x) { if (vistos[x.cifra]) return false; vistos[x.cifra] = 1; return true; }).sort(function (a, b) { return valor(a.cifra) - valor(b.cifra); }); }
  function numHtml(x) {
    return '<button class="num" type="button"><span class="cifra gu' + (String(x.cifra).length > 5 ? ' larga' : '') + '">' + E(x.cifra) + '</span><span class="pal gu">' + E(x.gu) + '</span>' +
      (x.es ? '<span class="es">' + E(x.es) + '</span>' : '') + '</button>';
  }
  function numeros() {
    parar();
    document.getElementById('nav-atras').href = '#';
    var h = '<span class="badge">Números</span><h1>Los números que ya lees</h1>' + filtrosHtml(false) +
      '<p class="sub">Con estos ya puedes leer una cita: <span class="gu">યશાયા ૯:૭</span>, <span class="gu">રોમનો ૧૦:૧૩</span>. Los demás números se suman cuando aprendas sus letras.</p>';
    var ns = unicos(junta('numeros')), os = unicos(junta('ordinales'));
    if (!ns.length && !os.length) { $app.innerHTML = h + vacio(); enlazarFiltros(numeros); return; }
    h += '<div class="nums">' + ns.map(numHtml).join('') + '</div>';
    if (ns.some(function (x) { return valor(x.cifra) >= 1000; }))
      h += '<p class="sub nota">Los grandes se agrupan de a dos después del mil: <span class="gu">૧,૦૦,૦૦૦</span> es <span class="gu">એક લાખ</span> (cien mil).</p>';
    if (os.length) h += '<h2>Primero, segundo, tercero…</h2><p class="sub">Cambian con lo que acompañan, como <span class="gu">મારો · મારી · મારું</span>: ' +
      '<span class="gu">૧૩મો અધ્યાય</span> (capítulo 13), <span class="gu">૧૮મી કલમ</span> (versículo 18).</p><div class="nums">' + os.map(numHtml).join('') + '</div>';
    h += '<p class="sub nota">Toca un número para ocultar o mostrar su palabra.</p>';
    $app.innerHTML = h; enlazarFiltros(numeros);
    $app.querySelectorAll('.num').forEach(function (b) { b.onclick = function () { b.classList.toggle('oculta'); }; });
  }

  function ruta() {
    var r = location.hash.replace('#', '');
    window.scrollTo(0, 0);
    var off = document.getElementById('offline'); if (off) off.style.display = r ? 'none' : '';
    if (r === 'palabras' || r.indexOf('palabras/') === 0) {   // #palabras/2 = las del tramo 2 (así las abre «Mi guía», 28-dic-2026): queda elegido en el filtro, como si lo tocara
      var tr = decodeURIComponent(r.slice(9)); if (tr && listos().some(function (x) { return x.id === tr; })) guardar('pfdm_tramo', tr);
      palabras();
    } else if (r === 'frases') frases(); else if (r === 'dialogos') dialogos(); else if (r.indexOf('dialogos/') === 0) dialogo(decodeURIComponent(r.slice(9))); else if (r === 'numeros') numeros(); else if (r === 'clases') { location.replace('clases.html'); return; } else menu();
  }
  Promise.all([fetch('data/pfd/tramos.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('404'); return r.json(); }), HL.cargar(),
    window.EnFrases ? EnFrases.cargar() : null])   // «Aquí practicas: …» en cada diálogo (si no carga, sale igual)
    .then(function (x) {
      D = x[0];
      // al cambiar el nivel se repintan el menú y las frases; el mazo y los diálogos siguen como están (no se corta lo que suena)
      HL.alCambiar(function () { var r = location.hash.replace('#', ''); if (!r) menu(); else if (r === 'frases') frases(); });
      window.addEventListener('hashchange', ruta); ruta();
    })
    .catch(function () { $app.innerHTML = '<p class="cargando">No pude cargar el contenido. Revisa la conexión e inténtalo otra vez.</p>'; });
})();
