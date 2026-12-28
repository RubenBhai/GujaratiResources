/* guia.js (Claude, 28-dic-2026) — las pantallas de «Mi guía» (guia.html). Aprobadas por Rubén en la maqueta (28-dic, 12 de 12).
   Qué toca lo decide guia_motor.js; el progreso lo junta guia_estado.js; aquí solo se pinta y se escucha el toque.
   Cada pantalla es un #nombre: #hoy #ruta #plan #ya-estudie #examen (y las de empezar: #metas #tu #sigo #como #cual #punto). Todo gujarati lleva su «suena como» (lo pone suena.js):
     .g-i > .gu        gujarati dentro de un texto en español
     .g-enun, .g-fr    una frase entera      .g-op > .gu   una opción
     .g-tapa           todavía no: es una pregunta sin contestar. Al contestar se quita (destapa()). El que no lee sí lo ve: si no, no podría contestar. */
(function () {
  'use strict';
  var D = document, GE = window.GuiaEstado, GUJ = /[\u0A80-\u0AFF]/, app = $('g-app'), au = $('g-au'), hoja = $('g-hoja'), X = null, PR = null, FR = null, pregunta = null, mas = false, abiertos = {}, T0 = 0;
  var METAS = [['pre', '🚪', 'Predicar', 'Lo que dices en la puerta.'], ['rev', '🔁', 'Revisitas y cursos', 'Volver y dar un curso.'], ['reu', '🏛️', 'Las reuniones', 'Comentar y saludar en el Salón.'], ['con', '💬', 'Conversar', 'Hablar con los hermanos.'], ['oir', '👂', 'Entender lo que oigo', 'A la gente, a su velocidad.'], ['lee', '📖', 'Leer las publicaciones', 'La Atalaya y más.']];
  var COMO = { completa: 'La lección completa', sin_letras: 'La lección, sin las letras', solo_letras: 'Solo las letras', repaso: 'Repaso del módulo', repaso2: 'Repaso del módulo', n2: 'La lección, en tres sentadas', corta: 'La lección, en corto', mini: 'Con lo que ya hay en la app', prueba: 'Espera su «¿Se te quedó?»', espera: 'Cuando leas un poco más', pronto: 'Pronto: todavía no hay con qué' };
  var MIN = [[10, '10 min'], [20, '20 min'], [30, '30 min']], VECES = [[3, '3 veces'], [5, '5 veces'], [7, 'Todos los días']];
  function $(i) { return D.getElementById(i); }

  /* ── piezas ── */
  function h(tag, cls, t) { var e = D.createElement(tag); if (cls) e.className = cls; if (t != null) mezcla(e, String(t)); return e; }
  function mezcla(e, t) {   // español con gujarati adentro: cada trozo con su letra
    if (!GUJ.test(t)) { e.appendChild(D.createTextNode(t)); return e; } e.classList.add('g-i');
    t.split(/([-…]?(?:[\u0A80-\u0AFF\u200C\u200D][\u0A80-\u0AFF\u200C\u200D ,]*[\u0A80-\u0AFF\u200C\u200D]|[\u0A80-\u0AFF])[?!]?)/).forEach(function (x, i) { if (!x) return; e.appendChild(i % 2 ? gu(x) : D.createTextNode(x)); if (i % 2) solo(e, x); }); return e;
  }
  /* Una terminación o una letra suelta (-ો, આ, એ, જ): suena.js solo mira palabras; aquí también se dice cómo suena */
  function solo(e, t) {
    if (!window.Romanizar || (t.match(/[\u0a80-\u0aff]/g) || []).length > 1 && /[\u0a85-\u0ab9]/.test(t)) return;
    var s = D.createElement('span'); s.className = 'suena suena-i'; s.lang = 'gu-Latn'; s.textContent = ' (' + Romanizar(t.replace(/[^\u0a80-\u0aff]/g, '')).toLowerCase() + ')'; e.appendChild(s);
  }
  function gu(t) { var e = D.createElement('span'); e.className = 'gu'; e.lang = 'gu'; e.textContent = t; return e; }
  function pon(e) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]); return e; }
  function btn(cls, t, fn) { var b = h('button', cls, t); b.type = 'button'; b.onclick = fn; return b; }
  function seg(ops, v, fn, rotulo) { var s = h('div', 'g-seg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', rotulo); ops.forEach(function (o) { var b = btn('', o[1], function () { fn(o[0]); }); b.setAttribute('aria-pressed', o[0] === v); s.appendChild(b); }); return s; }
  function may(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function corta(t) { return t.split(/[;:.]/)[0]; }
  function sinPunto(t) { return may(t).replace(/\.$/, ''); }
  function conPunto(t) { return /[.?!…»]$/.test(t) && !/[^.]»$/.test(t) ? t : t.replace(/\.$/, '') + '.'; }
  function toast(t) { var e = $('g-toast'); if (e) e.remove(); e = h('div', '', t); e.id = 'g-toast'; e.setAttribute('role', 'status'); D.body.appendChild(e); clearTimeout(T0); T0 = setTimeout(function () { e.remove(); }, 3600); }
  function plegable(id, t, chico) { var d = h('details'), s = h('summary'); s.appendChild(h('span', '', t)); if (chico) s.appendChild(h('small', '', chico)); d.appendChild(s); d.open = !!abiertos[id]; d.ontoggle = function () { abiertos[id] = d.open; }; return d; }

  /* ── oír ── */
  var sonando = null;
  function ruta(a) { return a.indexOf('/') < 0 ? 'audios/tarjetas/' + a + '_m.mp3' : a; }
  function oir(a, b) {
    if (sonando) sonando.classList.remove('sonando'); sonando = b; b.classList.add('sonando');
    function fin() { b.classList.remove('sonando'); } au.onended = fin; au.onerror = function () { fin(); toast('No se pudo oír. Revisa tu internet y toca ▶ otra vez.'); };
    au.src = ruta(a); var p = au.play(); if (p) p.catch(function (e) { fin(); });
  }
  function botonOir(a, chico) { var b = btn('g-oir' + (chico ? ' ch' : ''), '▶', function () { oir(a, b); }); b.setAttribute('aria-label', 'Oír'); return b; }

  /* ── dónde está: la pantalla va en la dirección, así «Atrás» del teléfono funciona ── */
  var EMPEZAR = { inicio: 1, metas: 1, tu: 1, sigo: 1, como: 1, cual: 1 }, ATRAS = { metas: 'inicio', tu: 'metas', sigo: 'tu', como: 'tu', cual: 'como', examen: 'tu' }, V = {};
  function vista() { return location.hash.slice(1).split('/')[0]; }
  function ir(v, enLugar) { if (vista() === v) { pinta(); return; } if (enLugar) { history.replaceState(null, '', '#' + v); pinta(); } else location.hash = v; }
  function pinta() {
    var v = vista(), con = !!GE.g(), re = P().re; au.pause(); if (hoja.open) cierraHoja();
    if (v === 'ya-estudie') return yaEstudie(); $('g-ya').hidden = true; app.hidden = false;
    if (con) {   // con guía: sus pantallas; y si quiere que le hagan las preguntas otra vez (re), solo esas tres
      if (v === 'examen' && !(re && P().lee && P().exp)) { nuevoP({ re: 1 }); v = 'como'; } else if (re && v !== 'como' && v !== 'examen' && v !== 'cual') { nuevoP(null); re = 0; }
      if (!V[v] || EMPEZAR[v] && !(re || P().re) || v === 'prueba' && !PR || v === 'frases' && !FR) v = 'hoy'; if (v === 'cual' && !P().R) v = 'como';
    } else {
      if (!EMPEZAR[v] && v !== 'examen' || v !== 'inicio' && v !== 'metas' && !P().metas.length) v = 'inicio'; if (v === 'examen' && !P().lee || v === 'cual' && !P().R) v = 'como'; if (v === 'sigo' && !GE.antes()) v = 'tu';
    }
    if (v !== 'examen' && v !== 'cual') X = null;
    if (v !== vista()) { try { history.replaceState(null, '', '#' + v); } catch (e) {} }   // la dirección dice la pantalla que se ve (si no, «Seguir» creería que ya está ahí)
    app.textContent = ''; app.setAttribute('data-v', v); V[v](); $('g-mas').hidden = v !== 'inicio' && v !== 'hoy';
    if (pinta.antes !== undefined && pinta.antes !== v) { scrollTo(0, 0); var t = app.querySelector('h1,h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } } pinta.antes = v;
  }
  function pie(aqui) { var f = h('nav', 'g-pie'); f.setAttribute('aria-label', 'Mi guía'); [['hoy', '📅 Hoy'], ['ruta', '🗺️ Mi ruta'], ['plan', '⚙️ Mi plan']].forEach(function (p) { var b = btn('', p[1], function () { ir(p[0]); }); if (p[0] === aqui) b.setAttribute('aria-current', 'page'); f.appendChild(b); }); return f; }
  /* «← Atrás» vuelve a donde estaba, como en toda la app (nav_atras.js). De «Hoy» sale al menú: lo de antes puede ser la actividad que acaba de hacer. */
  var interno = false, saltos = 0; try { interno = !!D.referrer && new URL(D.referrer).origin === location.origin; } catch (e) {}
  $('g-atras').onclick = function (ev) {
    var v = app.hidden ? 'ya-estudie' : app.getAttribute('data-v'), con = !!GE.g(), delMenu = /contenido\.html/.test(D.referrer) && !saltos;
    if (v === 'hoy' && !delMenu) return;   // el enlace: al menú
    ev.preventDefault(); if (interno && history.length > 1) return history.back();
    if (v === 'inicio' || v === 'hoy') { location.href = 'contenido.html'; return; }
    ir(con ? 'hoy' : ATRAS[v] || 'inicio');   // entró directo a esta pantalla: a la que va antes
  };

  /* ── lo que va contestando antes de tener guía (se recuerda en esta pestaña) ── */
  var borrador = null;
  function P() { if (!borrador) { try { borrador = JSON.parse(sessionStorage.getItem('guia_borrador') || 'null'); } catch (e) {} borrador = borrador || { metas: [], min: 20, veces: 5, lee: null, exp: null }; } return borrador; }
  function anotaP() { try { sessionStorage.setItem('guia_borrador', JSON.stringify(borrador)); } catch (e) {} }
  function nuevoP(x) { borrador = null; try { sessionStorage.removeItem('guia_borrador'); } catch (e) {} if (x) { P(); for (var k in x) borrador[k] = x[k]; anotaP(); } }

  /* ── para empezar ── */
  V.inicio = function () {
    var a = GE.antes(); pon(app, h('h1', '', '🧭 Mi guía'), h('p', '', 'Dime qué quieres lograr y cuánto sabes. Te armo tu plan.'));
    if (a) app.appendChild(h('p', 'g-aviso', 'Vas por la ' + a + '. Tu progreso no se toca.'));
    var c = h('div', 'g-caja'), ul = h('ul', 'g-puede'); ['🎯 Escoges para qué quieres el gujarati.', '⏱️ Dices cuánto tiempo tienes.', '📅 Cada vez que entres, tu sesión de hoy ya está lista.'].forEach(function (t) { ul.appendChild(h('li', '', t)); }); c.appendChild(ul);
    pon(app, c, btn('g-b', 'Empezar', function () { ir('metas'); }), btn('g-b lin', '✔ Marcar lo que ya estudié', function () { ir('ya-estudie'); }));
  };
  function tarjetasMetas(lista, alTocar) {
    var g = h('div', 'g-metas'); METAS.forEach(function (m) { var b = btn('g-meta', '', function () { alTocar(m[0]); }), k = lista.indexOf(m[0]); b.setAttribute('aria-pressed', k >= 0); pon(b, h('i', '', m[1]), h('b', '', m[2]), h('small', '', m[3]), k >= 0 ? h('em', '', k + 1) : null); g.appendChild(b); }); return g;
  }
  V.metas = function () {
    var p = P(), s = btn('g-b', 'Seguir', function () { ir('tu'); }); s.disabled = !p.metas.length;
    pon(app, h('h1', '', '¿Para qué quieres el gujarati?'), h('p', 'g-s', 'Toca lo que quieras, en orden de importancia.'), tarjetasMetas(p.metas, function (id) { var i = p.metas.indexOf(id); if (i >= 0) p.metas.splice(i, 1); else p.metas.push(id); anotaP(); pinta(); }), s);
  };
  function preguntaTu(p) {
    function f(k) { return function (v) { p[k] = v; anotaP(); pinta(); }; }
    pon(app, h('p', '', '¿Lees las letras gujaratis?'), seg([['no', 'No'], ['algunas', 'Algunas'], ['si', 'Sí']], p.lee, f('lee'), '¿Lees las letras?'), h('p', '', '¿Cuánto hablas?'), seg([['cero', 'Soy nuevo'], ['frases', 'Algunas frases'], ['armo', 'Armo oraciones'], ['converso', 'Converso']], p.exp, f('exp'), '¿Cuánto hablas?'));
  }
  V.tu = function () {
    var p = P(), a = GE.antes(); function f(k) { return function (v) { p[k] = v; anotaP(); pinta(); }; }
    app.appendChild(h('h1', '', a ? 'Tu tiempo' : 'Cuéntame de ti')); if (!a) preguntaTu(p);
    var s = btn('g-b', 'Seguir', function () { if (a) ir('sigo'); else evalua(); }); s.disabled = !a && (!p.lee || !p.exp);
    pon(app, h('p', '', '¿Cuánto tiempo tienes cada vez?'), seg(MIN, p.min, f('min'), 'Tiempo cada vez'), h('p', '', '¿Cuántas veces por semana?'), seg(VECES, p.veces, f('veces'), 'Veces por semana'), s);
  };
  V.sigo = function () {
    var a = GE.antes(); if (!a) return V.tu(); var x = GE.catalogo().ideas.filter(function (i) { return i.l === a; })[0];
    pon(app, h('h1', '', 'Vas por la ' + a), x ? h('p', 'g-s', x.n) : null, btn('g-b', 'Sigo desde ahí', function () { listo({ lee: GE.leia(), hasta: a, firmes: GE.firmesHasta(a) }); }), btn('g-b sec', 'Sé más que eso: ubícame', function () { ir('como'); }));
  };
  V.como = function () {
    var p = P(), s = btn('g-b', 'Seguir', evalua); s.disabled = !p.lee || !p.exp; app.appendChild(h('h1', '', 'Para ubicarte')); preguntaTu(p); app.appendChild(s);
  };
  function evalua() { var p = P(); if (p.lee === 'no' && p.exp === 'cero') return conResultado({ lee: '0', hasta: '0', flojas: [] }); X = null; ir('examen'); }

  /* ── el examen ── */
  V.examen = function () {
    var p = P(), G = GE.motor(); if (!X) X = G.examen({ lee: p.lee, exp: p.exp });
    var q = X.siguiente(); if (!q) return conResultado(X.resultado());
    var n = X.van(), bar = h('div', 'g-barra'), bi = h('i'); bi.style.width = Math.round(n * 100 / G.TOPE) + '%'; bar.appendChild(bi);
    if (!X.visto) app.appendChild(h('p', 'g-aviso', 'Unas preguntas para ubicarte. No hay nota. Si no sabes una, toca «No lo sé»: así tu guía sale mejor.'));
    pon(app, h('div', 'g-chico', q.fase === 'puedo' ? 'Solo dime · no es pregunta' : 'Pregunta ' + (n + 1) + ' · como mucho ' + G.TOPE), bar);
    function sigue(v) { X.responde(v); X.visto = 1; scrollTo(0, 0); pinta(); }
    if (q.fase !== 'puedo') return pintaPregunta(q, p.lee === 'si', sigue);
    var ul = h('ul', 'g-puede'), f = h('div', 'g-fila'); q.puede.forEach(function (x) { ul.appendChild(h('li', '', sinPunto(x.t))); });
    [['si', 'Sí', 'g-b'], ['mas', 'Más o menos', 'g-b sec'], ['no', 'Todavía no', 'g-b sec']].forEach(function (o) { f.appendChild(btn(o[2], o[1], function () { sigue(o[0]); })); });
    pon(app, h('h2', '', '¿Ya sabes decir esto en gujarati?'), ul, f);
  };
  function destapa(e) { [].forEach.call(e.querySelectorAll('.g-tapa'), function (t) { t.classList.remove('g-tapa'); [].forEach.call(t.querySelectorAll('.gu'), function (g) { g.replaceWith(g.cloneNode(true)); }); }); }
  /* Una pregunta (examen, «¿Se te quedó?» y «Ya lo sé»). lee: si lee, el «suena como» sale al contestar. porque: al fallar, explica y espera */
  function pintaPregunta(q, lee, alFin, porque) {
    var Q = q.q, conGu = q.tipo === 'oir' || q.tipo === 'hueco' || q.tipo === 'elige', tapa = lee || q.tipo === 'oir', todos = [], ops = h('div', 'g-ops' + (conGu && tapa ? ' g-tapa' : '')), nose;
    var tit = { oir: 'Escucha y toca la palabra', oye: 'Escucha. ¿Qué dijo?', real: Q.preg || 'Escucha. ¿Qué dijo?' }[q.tipo];
    if (q.tipo === 'real') app.appendChild(h('div', 'g-rot', 'Una voz real')); if (tit) app.appendChild(h('h2', '', tit));
    if (Q.a && q.tipo !== 'hueco' && q.tipo !== 'elige') { var bo = botonOir(Q.a); bo.setAttribute('aria-label', 'Oír otra vez'); app.appendChild(bo); setTimeout(function () { if (bo.isConnected) oir(Q.a, bo); }, 250); }
    /* una pregunta en español puede traer gujarati adentro; una frase por completar va entera */
    if (q.tipo === 'hueco' || q.tipo === 'elige') { var e = h('div', 'g-enun' + (lee ? ' g-tapa' : '')); if (/[a-záéíóúñ]/i.test(Q.gu)) pon(e, h('div', '', Q.gu)); else pon(e, h('div', '', Q.es || 'Completa:'), gu(Q.gu)); app.appendChild(e); }
    function fin(ok) {
      todos.forEach(function (b) { b.disabled = true; if (b.bien) b.classList.add('bien'); }); nose.remove(); destapa(app);
      if (q.tipo === 'oir' && Q.es) app.appendChild(h('p', 'g-s', 'Quiere decir: ' + Q.es));
      if (porque && !ok) { if (Q.por) app.appendChild(h('p', 'g-aviso', Q.por)); var s = btn('g-b', 'Seguir', function () { alFin(false); }); app.appendChild(s); s.focus({ preventScroll: true }); return; }
      setTimeout(function () { alFin(ok); }, ok ? 850 : 1700);
    }
    q.ops.forEach(function (o) { var b = btn('g-op', '', function () { if (!o.ok) b.classList.add('mal'); fin(o.ok); }); b.bien = o.ok; if (conGu && !/[a-záéíóúñ]/i.test(o.t)) { b.appendChild(gu(o.t)); solo(b, o.t); } else mezcla(b, o.t); todos.push(b); ops.appendChild(b); });
    nose = btn('g-b lin', 'No lo sé', function () { fin(false); }); pon(app, ops, nose);
  }
  /* El examen dio menos de lo que ya llevaba: si lo hizo en la app, su progreso manda y eso se repasa; si solo lo había dicho él, escoge */
  function conResultado(R) {
    var p = P(), G = GE.motor(), a = p.re ? GE.E().hasta : GE.antes(), C = GE.catalogo(); R = { lee: R.lee, hasta: R.hasta, firmes: R.firmes || {}, flojas: R.flojas || [], oido: R.oido }; X = null;
    if (!a || a === '0' || G.I(R.hasta) >= G.I(a)) return listo(R);
    if (!GE.hechoEnApp(a)) { p.R = R; anotaP(); return ir('cual', true); }
    C.ideas.forEach(function (x) { if (G.I(x.l) > G.I(R.hasta) && G.I(x.l) <= G.I(a) && R.flojas.length < 4 && R.flojas.indexOf(x.c) < 0) R.flojas.push(x.c); }); R.hasta = a; listo(R);
  }
  V.cual = function () {
    var p = P(), a = p.re ? GE.E().hasta : GE.antes(), R = p.R, d = R.hasta === '0' ? 'Desde el principio' : 'Desde la ' + R.hasta;
    pon(app, h('h1', '', '¿Desde dónde seguimos?'), h('p', 'g-s', 'Habías dicho que vas por la ' + a + '. En las preguntas te salió ' + (R.hasta === '0' ? 'empezar desde el principio' : 'hasta la ' + R.hasta) + '.'), btn('g-b', d, function () { listo(R); }), btn('g-b sec', 'Desde la ' + a, function () { R.hasta = a; listo(R); }));
  };
  function listo(R) { var p = P(); if (p.re) GE.reubicar(R); else GE.crear({ metas: p.metas, min: p.min, veces: p.veces }, R); nuevoP(null); ir('punto', true); }

  /* ── tu punto de partida ── */
  function pasoTxt(E) {
    var p = GE.motor().paso(E, 8), a = 'A este paso (' + E.min + ' min, ' + E.veces + ' veces por semana): ', b = ' en dos meses.';
    if (E.pausa) return 'Las lecciones están en pausa: tus sesiones son de tus metas.';
    if (p.lecciones) return a + (p.lecciones === 1 ? 'una lección' : 'unas ' + p.lecciones + ' lecciones') + b;
    if (p.ideas) return a + (p.ideas === 1 ? 'una idea nueva' : 'unas ' + p.ideas + ' ideas nuevas') + b; return 'Ya viste todo lo que hay: tus sesiones son de tus metas.';
  }
  function lista(ideas) { var ul = h('ul', 'g-puede'); ideas.forEach(function (x) { ul.appendChild(h('li', '', sinPunto(x.t))); }); return ul; }
  V.punto = function () {
    var E = GE.E(), M = GE.motor(), d = M.donde(E), ya = M.yaPuedo(E), o = GE.g().oido, c = h('div', 'g-caja aqui'), s = d.sigue; app.appendChild(h('h1', '', 'Tu punto de partida')); c.appendChild(h('div', 'g-rot', 'Sigues aquí'));
    if (s) pon(c, h('h3', '', s.ritmo === 'mini' ? 'La idea que sigue' : 'Lección ' + s.L), s.idea ? h('p', '', s.idea) : null, s.para ? h('p', 'g-s', conPunto('Para ' + s.para)) : null,
      h('p', 'g-chico', { completa: 'La lección completa: letras, palabras, la idea y el diálogo.', sin_letras: 'Ya lees esas letras: vas directo a la idea y al diálogo.', solo_letras: 'La idea ya la sabes: de esta lección haces solo las letras.', mini: 'Todavía no tiene lección. La ves con lo que ya hay en la app: se explica, la practicas, la oyes en tus frases y, dos sesiones después, compruebas si se te quedó.', repaso: 'El repaso del módulo: sus palabras, su nota, lo del módulo sin mirar y su diálogo.', n2: 'La lección completa, en tres sentadas.' }[s.ritmo] || ''));
    else c.appendChild(h('p', '', 'Ya viste todo lo que hay. Tus sesiones son de tus metas.')); app.appendChild(c);
    app.appendChild(pon(h('div', 'g-caja'), h('div', 'g-rot', 'Las letras'), h('p', '', d.lee === 'todo' ? 'Lees todas las letras. ✔' : d.lee === 'nada' ? 'Todavía no lees. Tus lecciones empiezan por las letras; y lo que suena ya lo puedes practicar.' : 'Lees hasta las de la lección ' + d.leeHasta + '. Las demás las aprendes en el camino.')));
    if (ya.length) app.appendChild(pon(h('div', 'g-caja'), h('div', 'g-rot', ya.length === 1 ? 'Ya puedes una cosa' : 'Ya puedes ' + ya.length + ' cosas'), lista(ya.slice(-3).reverse())));
    var t = pon(h('div', 'g-caja'), h('div', 'g-rot', 'Tu tiempo'), h('p', '', pasoTxt(E))), falta = o && o.bien < 2 && E.metas.indexOf('oir') < 0;
    if (o) t.appendChild(h('p', '', 'Con gente real entendiste ' + o.bien + ' de ' + o.de + '.' + (falta ? ' Te conviene la meta 👂.' : ''))); if (falta) t.appendChild(btn('g-b lin', 'Agregar la meta 👂 Entender lo que oigo', function () { E.metas.push('oir'); GE.rehacer(); pinta(); toast('Agregada.'); }));
    var rp = E.debe.map(function (q) { q = M.repasable(q, E); return q && q.n; }).filter(Boolean); if (rp.length) t.appendChild(h('p', '', 'Te toca repasar: ' + rp.join(' · '))); pon(app, t, btn('g-b', 'Ver mi sesión de hoy', function () { ir('hoy', true); }));
  };

  /* ── hoy ── */
  function celebra(r, x) {   // qué subió con lo que hizo
    var i = r.idea && GE.catalogo().ideas.filter(function (y) { return y.l === r.idea; })[0];
    if (r.idea) toast('★ Ya puedes ' + (i && i.para ? corta(i.para) : 'algo más') + '.'); else if (r.leccion) toast('🏁 Lección ' + r.leccion + ' terminada.'); else return false; return true;
  }
  function hice(x) { var r = GE.hacer(x); celebra(r, x); pinta(); }
  function abre(x) { if (GE.hizo(x)) return; if (x.chk) return prueba(x, x.L); if (x.fr) { FR = x; return ir('frases'); } location.href = GE.abre(x); }
  function cierraHoja() { if (hoja.close) hoja.close(); else hoja.removeAttribute('open'); }
  function abreHoja(x) {
    var ya = GE.hizo(x), S = GE.S(), M = GE.motor(), f = h('div', 'g-fila'); hoja.textContent = '';
    function b(cls, t, fn) { f.appendChild(btn(cls, t, function () { cierraHoja(); if (fn) fn(); })); }
    pon(hoja, h('div', 'g-rot', x.sub), h('h3', '', x.ico + ' ' + x.t), h('p', 'g-s', x.chk ? 'Dos preguntas para ver si la idea se te quedó. Si pasas, sube tu «Ya puedo…».' : x.fr ? 'La idea, en frases que ya vas a decir.' : x.min + ' minutos.'));
    if (ya) { if (!x.chk && !x.fr) b('g-b sec', 'Abrirla otra vez', function () { location.href = x.url; }); }
    else {
      b('g-b', x.chk ? '🎯 Contestar' : '▶ Abrir', function () { abre(x); }); if (!x.chk && !x.fr) b('g-b sec', '✔ Ya lo hice', function () { hice(x); });
      b('g-b sec', x.opc ? 'Saltar: ya lo sé' : 'Ahora no', function () { M.ahoraNo(GE.E(), S, x); if (!S.actual.length) S.actual = null; GE.guardar(); pinta(); toast(x.por === 'tronco' && !x.opc ? 'Vuelve en tu próxima sesión.' : x.opc ? 'Listo: no te lo vuelvo a poner.' : 'Cambiado. Eso no vuelve esta semana.'); });
      if (x.idea && x.por === 'tronco' && !x.chk && !x.otra && x.L) b('g-b lin', 'Ya sé esta idea', function () { prueba(null, x.L, true); });
    }
    b('g-b lin', 'Cerrar'); hoja.appendChild(f); if (hoja.showModal) hoja.showModal(); else hoja.setAttribute('open', '');
  }
  hoja.addEventListener('click', function (ev) { if (ev.target === hoja) cierraHoja(); });
  function fila(x, vista) {
    var ya = GE.hizo(x), b = vista ? h('div', 'g-paso') : btn('g-paso' + (ya ? ' hecho' : ''), '', function () { abreHoja(x); }), tx = h('span', 'tx'), t = h('b', '', x.t); if (x.nuevo) t.appendChild(h('span', 'g-nv', 'Nuevo'));
    pon(tx, t, h('small', '', x.sub)); pon(b, h('span', 'ic', x.ico), tx, h('span', 'mn', x.min + ' min')); if (!vista) { var ok = h('span', 'ok', '✓'); ok.setAttribute('aria-hidden', 'true'); b.appendChild(ok); if (ya) b.appendChild(sr('Hecho')); } return b;
  }
  function sr(t) { var e = h('span', '', t); e.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; return e; }
  function tarjetas() {   // lo que sale antes de la sesión, si hay algo que decir
    var E = GE.E(), M = GE.motor(), g = GE.g(), S = GE.S(), c, f, C = GE.catalogo();
    if (pregunta) { var x = pregunta; c = pon(h('div', 'g-caja nuevo'), h('h3', '', '¿Terminaste «' + x.t + '»?')); f = pon(h('div', 'g-fila'), btn('g-b', 'Sí', function () { pregunta = null; hice(x); }), btn('g-b sec', 'Todavía no', function () { pregunta = null; pinta(); })); pon(app, pon(c, f)); }
    if (g.nov === 'pend') {
      var nov = M.novedades(E, E.cat_v); c = pon(h('div', 'g-caja nuevo'), h('h3', '', '🎉 Hay algo nuevo para ti'), h('p', 'g-s', 'De todo lo que salió, esto te sirve hoy:'));
      nov.para.forEach(function (p) { c.appendChild(pon(h('div', 'g-paso'), h('span', 'ic', p.ico), pon(h('span', 'tx'), h('b', '', p.t), h('small', '', p.sub)))); });
      f = pon(h('div', 'g-fila'), btn('g-b', 'Agregar a mi plan', function () { GE.nuevo('agregado', nov); pinta(); toast('Agregado. Lo que ya hiciste sigue igual.'); }), btn('g-b sec', 'Ahora no', function () { GE.nuevo('luego'); pinta(); })); app.appendChild(pon(c, f));
    } else if (g.nov === 'agregado' && g.novDia === GE.dia()) { c = h('div', 'g-aviso', 'Lo nuevo ya está en tu plan. Tu sesión de hoy no cambia: la que sigue ya lo trae. '); if (E.antes) c.appendChild(btn('', 'Volver al plan de antes', function () { GE.nuevo('deshacer'); pinta(); toast('Listo: tu plan quedó como antes.'); })); app.appendChild(c); }
    if ((S.no || 0) >= 3 && !E.pausa && !g.ofrecio) {
      c = pon(h('div', 'g-caja nuevo'), h('h3', '', '¿Dejamos las lecciones por ahora?'), h('p', 'g-s', 'Has dicho «ahora no» varias veces a lo del curso. Puedes seguir solo con tus metas y reanudar cuando quieras.'));
      app.appendChild(pon(c, pon(h('div', 'g-fila'), btn('g-b', 'Sí, en pausa', function () { E.pausa = 1; g.ofrecio = 1; GE.rehacer(); pinta(); }), btn('g-b sec', 'No, las sigo', function () { g.ofrecio = 1; GE.guardar(); pinta(); }))));
    }
  }
  V.hoy = function () {
    var s = GE.hoy(), E = GE.E(), S = GE.S(), M = GE.motor(), g = GE.g(), N = E.veces || 5, pt = h('div', 'g-puntos'), i, c;
    app.appendChild(h('h1', '', 'Mi guía · semana ' + S.n)); for (i = 0; i < Math.max(N, S.hechas); i++) pt.appendChild(h('i', i < S.hechas ? 'ya' : i === S.hechas && s && s.length ? 'hoy' : ''));
    pon(app, pt, h('p', 'g-chico', S.hechas >= N ? '🎉 Semana completa: ' + S.hechas + ' de ' + N + ' sesiones.' : (g.pasada && !S.hechas ? 'La semana pasada: ' + g.pasada.h + ' de ' + g.pasada.v + '. ' : '') + S.hechas + ' de ' + N + ' sesiones esta semana.')); tarjetas();
    if (s && s.length) {
      var algo = s.some(GE.hizo), sig = s.filter(function (x) { return !GE.hizo(x); })[0]; c = h('div', 'g-caja'); c.appendChild(h('div', 'g-rot', 'Tu sesión de hoy · ' + M.minutos(s) + ' min'));
      if (s.some(function (x) { return x.regreso; })) c.appendChild(h('p', 'g-aviso', '👋 ¡Qué bueno verte! Empezamos con un repaso corto de lo último que viste.'));
      if (E.pausa && s.some(function (x) { return x.por === 'tronco'; })) c.appendChild(h('p', 'g-aviso', 'Tus metas todavía no tienen nada que puedas hacer hoy: seguimos con tus lecciones.'));
      s.forEach(function (x) { c.appendChild(fila(x)); }); c.appendChild(btn('g-b', algo ? '▶ Seguir' : '▶ Empezar', function () { abre(sig); }));
      if (algo) c.appendChild(btn('g-b lin', 'Terminar por hoy', function () { GE.terminarHoy(); pinta(); toast('Listo. Lo que dejaste vuelve solo.'); })); app.appendChild(c);
    } else app.appendChild(pon(h('div', 'g-caja'), h('h3', '', s ? 'Nada pendiente por hoy' : '✔ Sesión hecha'), h('p', 'g-s', s ? 'Ya viste todo lo que hay para tus metas. Puedes agregar otra en «Mi plan».' : S.hechas >= N ? 'Ya cumpliste tu semana. Si quieres más, adelante.' : 'Vuelve mañana, o haz otra ahora.'), s ? null : btn('g-b sec', 'Hacer otra sesión', function () { GE.hoy(true); pinta(); scrollTo(0, 0); })));
    var v = M.viene(E, S); if (v.length) { var d = plegable('viene', 'Lo que viene esta semana', v.length + (v.length === 1 ? ' sesión' : ' sesiones')); d.appendChild(h('p', 'g-chico', 'Si haces la de hoy completa. Si dejas algo, vuelve solo.')); v.forEach(function (q, k) { d.appendChild(h('div', 'g-rot', 'Sesión ' + (S.hechas + (S.actual ? 2 : 1) + k) + ' · ' + M.minutos(q) + ' min')); q.forEach(function (x) { d.appendChild(fila(x, 1)); }); }); app.appendChild(d); }
    app.appendChild(pie('hoy'));
  };

  /* ── la idea, en frases que ya va a decir ── */
  V.frases = function () {
    var x = FR; pon(app, h('div', 'g-rot', x.sub), h('h1', '', x.t), h('p', 'g-s', 'La idea, en frases que ya vas a decir. Oye cada una y dila en voz alta.'));
    var c = h('div', 'g-caja'); x.fr.forEach(function (f) { c.appendChild(pon(h('div', 'g-fr'), f.au ? botonOir(f.au, 1) : null, pon(h('div', 'tx'), gu(f.gu), h('small', 'es', f.es)))); });
    pon(app, c, btn('g-b', GE.hizo(x) ? 'Volver' : '✔ Listo', function () { if (!GE.hizo(x)) celebra(GE.hacer(x), x); ir('hoy', true); }));
  };

  /* ── «¿Se te quedó?» (x = el paso) y «Ya lo sé» (saber) ── */
  function prueba(x, L, saber) {
    var qs = GE.motor().comprueba(L); if (saber && !qs.length) { GE.sabida(L); toast('No tengo preguntas de esta idea: te creo.'); return pinta(); }
    PR = { x: x, L: L, saber: saber, qs: qs, k: 0, bien: 0 }; ir('prueba');
  }
  V.prueba = function () {
    var p = PR, M = GE.motor(), n = GE.catalogo().ideas.filter(function (i) { return i.l === p.L; })[0].n;
    if (p.k >= p.qs.length) {
      var ok = p.bien === p.qs.length; PR = null;
      if (p.saber) { if (ok) GE.sabida(p.L); toast(ok ? '¡Bien! La doy por sabida.' : 'Todavía no. Mejor estúdiala: va en tu ruta.'); } else if (ok) { if (!celebra(GE.hacer(p.x), p.x)) toast('¡Se te quedó!'); } else toast(GE.noPaso(p.x) ? 'Todavía no. Te pongo su práctica otra vez.' : 'Sigamos. Te la seguiré trayendo en los repasos.');
      return ir(p.saber ? 'ruta' : 'hoy', true);
    }
    pon(app, h('div', 'g-chico', (p.saber ? 'Ya lo sé' : '¿Se te quedó?') + ' · pregunta ' + (p.k + 1) + ' de ' + p.qs.length), h('p', 'g-s', n));
    pintaPregunta(p.qs[p.k], M.lector(GE.E()), function (ok) { if (PR !== p) return; p.bien += ok ? 1 : 0; p.k++; scrollTo(0, 0); pinta(); }, true);
  };

  /* ── mi ruta ── */
  V.ruta = function () {
    var E = GE.E(), M = GE.motor(), C = GE.catalogo(), todo = M.ruta(E, 19), r = todo.slice(0, mas ? 18 : 6), ya = M.yaPuedo(E), d; pon(app, h('h1', '', 'Mi ruta'), h('p', 'g-s', 'Lo que sigue, en orden. Tú decides si algo ya lo sabes o si quieres adelantarlo.'));
    if (ya.length) { d = plegable('ya', '⭐ Ya puedo ' + ya.length + (ya.length === 1 ? ' cosa' : ' cosas')); d.appendChild(lista(ya.slice().reverse())); app.appendChild(d); }
    if (!r.length) app.appendChild(h('div', 'g-caja', 'Ya viste todo lo que hay. Cuando salga un nivel, aparece aquí.'));
    r.forEach(function (x, i) {
      var c = h('div', 'g-caja' + (i ? '' : ' aqui')), f = h('div', 'g-fila'); pon(c, h('div', 'g-rot', (i ? '' : 'Sigues aquí · ') + (x.L[0] === '1' || C.pub.indexOf(x.L) >= 0 ? 'Lección ' + x.L : 'Idea ' + x.L) + (x.pedida ? ' · La pediste' : '')), h('h3', '', x.n), x.para ? h('p', 'g-s', conPunto(may(x.para))) : null,
        h('p', 'g-chico', COMO[x.como] + (x.faltan && x.como !== 'pronto' && x.como !== 'espera' ? ' · ' + (x.faltan < x.de ? 'te faltan ' + x.faltan + ' de ' + x.de + ' pasos' : x.de === 1 ? 'un paso' : x.de + ' pasos') + ' · ' + x.min + ' min' : '')));
      if (x.saltable) f.appendChild(btn('g-b lin', 'Ya lo sé', function () { prueba(null, x.L, true); })); if (x.adelantable) f.appendChild(btn('g-b lin', 'Estudiarla ya', function () { M.adelantar(E, x.L); GE.rehacer(); pinta(); toast('Hecho: va primero en tu próxima sesión.'); }));
      if (f.firstChild) c.appendChild(f); app.appendChild(c);
    });
    if (todo.length > r.length) app.appendChild(btn('g-b lin', 'Ver más', function () { mas = true; pinta(); })); pon(app, btn('g-b lin', '✔ Lo que ya estudié', function () { ir('ya-estudie'); }), pie('ruta'));
  };

  /* ── mi plan ── */
  V.plan = function () {
    var E = GE.E(), M = GE.motor(), S = GE.S(), C = GE.catalogo(), g = GE.g();
    function cambia(fn) { return function (v) { if (fn(v) === false) return; GE.rehacer(); pinta(); toast(S.actual ? 'Guardado. Vale desde tu próxima sesión.' : 'Guardado. Tu sesión ya cambió.'); }; }
    function sel(rot, primero, ops, fn) { var s = h('select', 'g-sel'); s.setAttribute('aria-label', rot); s.add(new Option(primero, '')); ops.forEach(function (o) { s.add(new Option(o[1], o[0])); }); s.onchange = function () { if (s.value !== '') fn(s.value); }; return s; }
    pon(app, h('h1', '', 'Mi plan'), h('p', 'g-s', 'Cámbialo cuando quieras. Lo que ya hiciste no se toca.'));
    if (g.nov === 'luego') app.appendChild(btn('g-b sec', '🎉 Ver lo nuevo que salió', function () { GE.nuevo('ver'); ir('hoy'); }));
    pon(app, h('h2', '', 'Mis metas'), h('p', 'g-chico', 'Toca para quitar o agregar. El número es el orden.'), tarjetasMetas(E.metas, cambia(function (id) { var i = E.metas.indexOf(id); if (i < 0) E.metas.push(id); else if (E.metas.length > 1) E.metas.splice(i, 1); else { toast('Deja al menos una meta.'); return false; } })));
    E.metas.forEach(function (o) { var m = M.metaHoy(E, o); app.appendChild(h('p', 'g-chico', M.IMETA[o] + ' ' + M.NMETA[o] + ': ' + (m.hoy ? m.hechas + ' de ' + m.hoy + ' hechas' + (m.sigue.length ? ' · sigue: ' + m.sigue[0] : '') : o === 'lee' ? 'empieza con las letras de tus lecciones; lo demás llega cuando leas un poco más.' : 'todavía nada que puedas hacer hoy; llega al avanzar.'))); });
    pon(app, h('h2', '', 'Mi tiempo'), seg(MIN, E.min, cambia(function (v) { E.min = v; }), 'Tiempo cada vez'), seg(VECES, E.veces, cambia(function (v) { E.veces = v; }), 'Veces por semana'), h('p', 'g-aviso', pasoTxt(E)));
    pon(app, h('h2', '', 'Las lecciones'), seg([[0, 'En marcha'], [1, 'En pausa: solo mis metas']], E.pausa ? 1 : 0, cambia(function (v) { E.pausa = v; }), 'Las lecciones'));
    if (Object.keys(E.firmes || {}).some(function (m) { return m[0] === '1'; })) pon(app, h('h2', '', 'Repasos ⚡ del nivel 1'), h('p', 'g-chico', 'El diálogo y las palabras de los módulos que diste por sabidos.'), seg([[0, 'Sí, de a poco'], [1, 'No, gracias']], E.sinRepasos ? 1 : 0, cambia(function (v) { E.sinRepasos = v; }), 'Repasos del nivel 1'));
    function parte(txt) { return function (h2, l) { M.partida(E, h2, l); GE.rehacer(); ir('ruta'); toast(txt); }; }
    pon(app, h('h2', '', 'Mi punto de partida'), h('p', 'g-chico', 'Lo que sabes decir. Lo que ya hiciste no se borra.'),
      sel('Cambiar mi punto de partida', 'Dejarlo como está' + (E.hasta === '0' ? '' : ' (vas por la ' + E.hasta + ')'), [['0', 'Empiezo de cero']].concat(C.modulos.filter(function (m) { return +m.id[0] <= 4; }).map(function (m) { return [M.ultima(m.id), 'Ya sé hasta el módulo ' + m.id + (m.t ? ' · ' + m.t : '')]; })), function (v) { parte('Listo: tu ruta sigue desde ahí.')(v); }),
      sel('Cambiar hasta dónde leo', 'Las letras: dejarlo como está (' + (M.lector(E) ? 'lees todo' : E.lee === '0' ? 'todavía no lees' : 'lees hasta la ' + E.lee) + ')', [['0', 'Todavía no leo']].concat(C.modulos.filter(function (m) { return m.id[0] === '1'; }).map(function (m) { return [m.lecs[m.lecs.length - 1], m.id === '1.4' ? 'Leo todas las letras' : 'Leo las letras hasta el módulo ' + m.id]; })), function (v) { parte('Listo: tus lecciones se ajustan a lo que lees.')(null, v); }),
      btn('g-b lin', '🎯 Hazme las preguntas otra vez', function () { nuevoP({ re: 1 }); ir('como'); }));
    var b = btn('g-b lin', 'Empezar mi guía de nuevo', function () { b.replaceWith(pon(h('div', 'g-caja nuevo'), h('p', '', 'Se borra tu plan. Lo que ya estudiaste no se borra.'), pon(h('div', 'g-fila'), btn('g-b', 'Sí, empezar de nuevo', function () { GE.borrar(); nuevoP(null); ir('inicio', true); }), btn('g-b sec', 'No', pinta)))); }); pon(app, b, pie('plan'));
  };

  /* ── lo que ya estudié (ya_estudie.js) ── */
  function yaEstudie() {
    app.hidden = true; $('g-mas').hidden = true; $('g-ya').hidden = false; var C = GE.catalogo(), p = $('g-ya-pie'), T = {}; C.modulos.forEach(function (m) { T[m.id] = m.t; });
    if (!yaEstudie.ya) { yaEstudie.ya = 1; YaEstudie.montar(C.pub.map(function (L) { var t = T[L.slice(0, 3)] || ''; return [L, /R$/.test(L) ? 'Repaso: ' + t.charAt(0).toLowerCase() + t.slice(1) : t]; }), function () { if (GE.g()) GE.abrir(); }); }
    p.textContent = ''; if (GE.g()) p.appendChild(pie('ruta')); else p.appendChild(btn('g-b', '🧭 Armar mi guía', function () { ir('inicio'); })); pinta.antes = 'ya-estudie'; scrollTo(0, 0);
  }

  /* ── abrir ── */
  function arranca() {
    return GE.abrir().then(function () {
      var v = GE.g() && GE.volvio(); pregunta = null; if (v && v.hecho === null) pregunta = v.x; pinta();
      if (v && v.hecho && !celebra(v, v.x)) toast('✔ ' + v.x.t);
    }).catch(function (e) { if (window.console) console.error(e); app.hidden = false; app.textContent = ''; pon(app, h('h1', '', '🧭 Mi guía'), h('p', '', 'No se pudo cargar. Revisa tu internet.'), btn('g-b', 'Intentar otra vez', function () { app.textContent = 'Un momento…'; arranca(); })); });
  }
  addEventListener('hashchange', function () { interno = true; saltos++; if (GE.motor()) pinta(); });
  addEventListener('pageshow', function (e) { if (e.persisted) arranca(); });   // el teléfono guardó la pantalla: al día otra vez
  D.addEventListener('visibilitychange', function () { if (!D.hidden && GE.g() && GE.g().dia !== GE.dia()) arranca(); });   // la dejó abierta y ya es otro día
  arranca();
})();
