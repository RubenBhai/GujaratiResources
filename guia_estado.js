/* guia_estado.js (Claude, 28-dic-2026) — une «Mi guía» con el progreso de verdad del alumno. El motor (guia_motor.js) no guarda nada ni sabe de fechas: eso va aquí.
   Lee lo que la app ya guarda (Progreso, HastaLeccion, Hilo, estudio_hecho, cv_…, real_hecha_…) y escribe en las mismas claves; no inventa otro progreso.
   Lo propio vive en localStorage:
     guia       { v:2, e:{lo que solo sabe la guía}, S:{la semana y la sesión de hoy}, dia, lunes, ult, cerrada, pasada, res:{resumen para el menú} }
     mis_metas  ["pre","con"]                       en orden (la misma clave que usará «Ida y vuelta»)
     lee_hasta  '0' | '1.2.3'                       solo si lo que lee no coincide con su nivel (hasta_leccion.js)
     guia_en    { id, base, t, url, seg, ini }      la actividad que abrió desde la guía (la cuenta guia_chip.js)
   Reglas: hasta_leccion nunca baja sola · nada se borra · una sesión sin empezar no se cierra al cambiar el día · todo en hora local.
   Diseño: _claude/ruta_curso/guia/GUIA_ESTUDIO.md, parte 8. */
(function () {
  'use strict';
  var K = 'guia', P = window.Progreso, H = window.HastaLeccion, DIA = 864e5, USO = 40;   // USO: segundos de uso que valen como «lo hizo» cuando la app no lo sabe
  var PROPIOS = ['min', 'veces', 'firmes', 'hecho', 'saltado', 'debe', 'conCortas', 'primero', 'huecos', 'sabidas', 'adelanta', 'vistas', 'comprobadas', 'fallos', 'repractica', 'nses', 'pausa', 'ign', 'espera', 'sinRepasos', 'sem', 'cat_v', 'antes', 'regreso'];
  var G = null, CAT = null, BAN = null, g = null, E = null, S = null, senas = {}, delHilo = [], vuelta = null;

  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function poner(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function json(k) { try { return JSON.parse(leer(k) || 'null'); } catch (e) { return null; } }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function dia(d) { d = d || new Date(); return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function lunes() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dia(d); }
  function entre(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DIA); }   // días de una fecha a otra
  function hizo(id) { return !!(E.hecho[id] || (E.saltado || {})[id]); }

  /* ── Lo que la app sabe: {id de la actividad o del paso: cuándo} ── */
  function leerSenas() {
    var s = {}, d = json('progreso_lecciones') || {}, es = json('estudio_hecho') || {}, rec = (d.rec && d.rec.h) || {};
    CAT.pub.forEach(function (L) {
      var h = (d[L] && d[L].h) || {}, k;
      for (k in h) if (h[k]) s['lec:' + L + '/' + k] = +h[k] || 1;   // todo lo que la app anotó de esa lección: sus pasos (también los de un repaso: su nota, su «¿Firme?»)
      if (P.completa(L)) s['lec:' + L + '/leccion_fin'] = s['lec:' + L] = 1;
    });
    Object.keys(CAT.act).forEach(function (a) {
      var y = CAT.act[a], k = y.k, m, v = 0;
      if (/^estudio:/.test(k)) v = es[k.slice(8)];
      else if (/^rec:/.test(k)) v = rec[k.slice(4)];
      else if (/^cv:/.test(k)) v = leer('cv_dom_' + k.slice(3)) === '1' || +leer('cv_cinco_' + k.slice(3)) > 0;   // lo domina, o ya hizo una ronda casi perfecta. Abrirlo (cv_visto) no es hacerlo
      else if (/^real:/.test(k)) v = leer('real_hecha_' + k.slice(5).replace(/\./g, '_')) === '1';
      else if (k === 'lec:listo') { m = d['1.4.R']; v = m && m.h && m.h.listo; }
      if (!v && y.ya && rec[y.ya] === 1) v = 1;   // él marcó ese grupo entero en «Lo que ya estudié» (un 1; una fecha es que la app lo vio usarlo un rato)
      if (v) s[a] = +v || 1;
    });
    return s;
  }
  /* Que quede también en la app, para que se vea en el mapa, en la lista del módulo y en «Lo que ya estudié» */
  function anotarEnApp(x) {
    var a = x.base || x.id, m = /^lec:([^/]+)\/(.+)$/.exec(a), y = CAT.act[a], k = y ? y.k : '', o;
    if (m) { if (m[2] !== 'leccion_fin' && m[1][0] === '1') P.hecho(m[2], m[1]); return; }   // la lección terminada la escribe guardar()
    if (/^estudio:/.test(k)) { o = json('estudio_hecho') || {}; if (!o[k.slice(8)]) { o[k.slice(8)] = Date.now(); poner('estudio_hecho', JSON.stringify(o)); } }
    else if (/^rec:/.test(k)) P.hecho(k.slice(4));
    else if (/^real:/.test(k)) poner('real_hecha_' + k.slice(5).replace(/\./g, '_'), '1');
    else if (k === 'lec:listo') P.hecho('listo', '1.4.R');
  }

  /* ── El estado del alumno ── */
  function nivel() { var v = H.valor(); return v && CAT.orden.indexOf(v) >= 0 ? v : '0'; }
  function letras(h) { var n = h === '0' ? '0' : H.nivelLetras(h); return n && CAT.orden.indexOf(n) >= 0 ? n : '0'; }
  function armar() {
    var e = g.e || {}, k; E = {}; senas = leerSenas();
    PROPIOS.forEach(function (c) { if (e[c] !== undefined) E[c] = JSON.parse(JSON.stringify(e[c])); });
    E.metas = json('mis_metas') || []; E.hasta = nivel(); k = leer('lee_hasta'); E.lee = k !== null && (k === '0' || CAT.orden.indexOf(k) >= 0) ? k : letras(E.hasta);
    E.completa = {}; CAT.pub.forEach(function (L) { if (P.completa(L)) E.completa[L] = 1; });
    E.hecho = E.hecho || {}; for (k in senas) if (!E.hecho[k]) E.hecho[k] = senas[k];
    E.reloj = Date.now(); E.debe = E.debe || [];
    delHilo = []; if (window.Hilo) { var m = Hilo.memoria().i; CAT.ideas.forEach(function (x) { if (x.hilo && m[x.c] && E.debe.indexOf(x.c) < 0 && Hilo.como(x.c) === 'vuelve') delHilo.push(x.c); }); }   // lo que «Vuelven» y «¿Firme?» dicen que toca repasar
    E.debe = E.debe.concat(delHilo); S = g.S;
  }
  function guardar() {
    var e = {}, h = {}, k, v = nivel(), p = S.actual && S.actual.filter(function (x) { return !hizo(x.id); })[0], prev = json(K) || {};
    CAT.pub.forEach(function (L) { if (E.completa[L] && !P.completa(L)) P.terminar(L, true); });
    if (E.hasta !== v || H.valor() === null) H.fijar(E.hasta);
    if (E.lee === letras(E.hasta)) { if (leer('lee_hasta') !== null) H.fijarLectura(null); } else if (leer('lee_hasta') !== E.lee) H.fijarLectura(E.lee);
    PROPIOS.forEach(function (c) { if (E[c] !== undefined) e[c] = E[c]; });
    for (k in E.hecho) if (!senas[k]) h[k] = E.hecho[k]; e.hecho = h;   // lo que la app ya sabe no se guarda dos veces: si él lo desmarca, la guía lo respeta
    e.debe = E.debe.filter(function (c) { return delHilo.indexOf(c) < 0; });
    g.e = e; g.S = S; g.creada = g.creada || prev.creada || dia();
    g.res = { n: S.n, h: S.hechas, v: E.veces || 5, min: S.actual ? G.minutos(S.actual) : 0, van: S.actual ? S.actual.filter(function (x) { return hizo(x.id); }).length : 0, de: S.actual ? S.actual.length : 0, sig: p ? { t: p.t, ico: p.ico } : null };
    poner('mis_metas', JSON.stringify(E.metas)); poner(K, JSON.stringify(g));
  }

  /* ── Al día: lo que hizo por su cuenta, las letras y las ideas ── */
  function ponerAlDia() {
    var I = G.I, L, l, i;
    (S.actual || []).forEach(function (x) { var k = x.rep && 'lec:' + x.L + '/' + x.rep; if (k && senas[k] && !E.hecho[x.id]) E.hecho[x.id] = senas[k]; });   // un ⚡ abre un paso de una lección: hecho ese paso, hecho el ⚡
    (S.actual || []).forEach(function (x) { if (!x.ap && hizo(x.id)) { if (!(E.saltado || {})[x.id]) G.aplicar(E, x); x.ap = 1; } });
    CAT.pub.forEach(function (L) {   // terminó las letras de una lección cuya idea ya sabía: esa lección quedó hecha
      if (L[0] !== '1' || E.completa[L] || G.ritmo(L, E) !== 'solo_letras') return;
      var ps = G.pasosDe(L, E); if (ps.length && ps.every(function (s) { return hizo(s.id); })) G.aplicar(E, ps[ps.length - 1]);
    });
    for (i = 0; i < CAT.orden.length && (L = CAT.orden[i])[0] === '1'; i++) { l = G.letrasDe(L); if (I(l) <= I(E.lee)) continue; if (!E.completa[L]) break; E.lee = l; }
    G.alDia(E);
  }
  function fechas() {
    var hoy = dia(), lu = lunes();
    if (g.dia && g.dia !== hoy && S.actual && S.actual.some(function (x) { return hizo(x.id); })) G.terminar(E, S);   // la sesión de otro día, si hizo algo. Sin empezar, sigue siendo su sesión
    if (g.lunes && g.lunes !== lu) { g.pasada = entre(g.lunes, lu) === 7 && S.hechas ? { h: S.hechas, v: E.veces || 5 } : null; G.lunes(E, S); }
    if (g.ult && E.nses > 0 && !E.regreso && entre(g.ult, hoy) >= 14) { E.regreso = 1; G.rehacer(E, S); }
    g.dia = hoy; g.lunes = lu;
  }
  function traer(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function cargar() {
    if (G) return Promise.resolve();
    return Promise.all([traer('data/guia/catalogo.json'), traer('data/guia/banco.json'), H.cargar()]).then(function (x) {
      CAT = x[0]; BAN = x[1]; G = window.GuiaMotor.crear(CAT, BAN, { audio: function () { return navigator.onLine !== false; } });
    });
  }
  function abrir() {   // → true si ya tiene guía
    return cargar().then(function () {
      H.refrescar(); g = json(K); if (!g || g.v !== 2 || !g.S || !(json('mis_metas') || []).length) { g = null; return false; }
      armar(); var h0 = E.hasta, c0 = Object.keys(E.completa).length; ponerAlDia(); vuelta = verVuelta();
      if (vuelta && E.hasta !== h0) vuelta.idea = E.hasta; if (vuelta && Object.keys(E.completa).length > c0) vuelta.leccion = vuelta.x.L;
      fechas(); if (vuelta) vuelta.cerro = cierra(); else cierra(); mirarNuevo(); guardar(); return true;
    });
  }
  function cierra() { if (S.actual && S.actual.length && S.actual.every(function (x) { return hizo(x.id); })) { G.terminar(E, S); g.cerrada = dia(); return true; } return false; }
  /* Volvió de una actividad que abrió desde la guía → { x, hecho } · hecho: true, false (casi ni la miró) o null (no se sabe: hay que preguntarle) */
  function verVuelta() {
    var en = json('guia_en'), x = en && (S.actual || []).filter(function (y) { return y.id === en.id; })[0]; poner('guia_en', null); if (!x) return null;
    g.ult = dia(); if (hizo(x.id)) return { x: x, hecho: true };
    var y = CAT.act[x.base || x.id], sabe = x.rep ? true : y ? !/^(t|semana)$/.test(y.k) && x.id === (x.base || x.id) : /^lec:1/.test(x.id);   // ¿la app sabe cuándo se termina?
    var m = /^vuelve:(.+)$/.exec(x.base || ''), hm = m && window.Hilo && Hilo.memoria().i[m[1]];   // «Repasa un minuto»: el hilo anota cada frase que contesta
    if (!sabe && en.seg >= USO || hm && hm.t * 1000 >= en.ini - 2000 && /^vuelven\.html/.test(x.url)) { G.aplicar(E, x); x.ap = 1; return { x: x, hecho: true }; }
    return { x: x, hecho: en.seg >= 8 ? null : false };
  }
  function mirarNuevo() {   // llegó un catálogo más nuevo: tres cosas como mucho; si nada le sirve, no ve nada
    if (!E.cat_v) E.cat_v = CAT.v; if (CAT.v <= E.cat_v) return;
    if (G.novedades(E, E.cat_v).para.length) g.nov = 'pend'; else { E.cat_v = CAT.v; g.nov = ''; }
  }

  window.GuiaEstado = {
    cargar: cargar, abrir: abrir, guardar: guardar,
    motor: function () { return G; }, catalogo: function () { return CAT; }, E: function () { return E; }, S: function () { return S; }, g: function () { return g; },
    hizo: function (x) { return hizo(x.id); },
    /* ¿Ya tenía progreso antes de abrir la guía? → hasta qué lección */
    antes: function () { var v = H.valor(), n = nivel(); return v && n !== '0' ? n : null; },
    leia: function () { var k = leer('lee_hasta'); return k !== null ? k : letras(nivel()); },
    /* Con lo que dijo (perfil) y dónde quedó (R), su guía */
    crear: function (perfil, R) {
      g = { v: 2, creada: dia() }; E = G.nuevoE(perfil, { lee: R.lee, hasta: R.hasta, firmes: R.firmes || {}, flojas: R.flojas || [] }); poner('mis_metas', JSON.stringify(perfil.metas));
      if (R.oido) g.oido = R.oido; S = G.semanaNueva(E); g.S = S; senas = {}; delHilo = []; guardar();   // escribe lo suyo…
      armar(); ponerAlDia(); fechas(); guardar();   // …y lo junta con lo que la app ya sabía
    },
    dia: dia,
    firmesHasta: function (L) { var f = {}; CAT.modulos.forEach(function (m) { if (L !== '0' && G.I(G.ultima(m.id)) <= G.I(L) && !m.lecs.every(function (l) { return P.completa(l); })) f[m.id] = 1; }); return f; },   // los módulos que da por sabidos quien dice «voy por la L» (los que hizo en la app no: esos los hizo)
    hechoEnApp: function (L) { return CAT.pub.some(function (l) { return G.I(l) >= G.I(L) && P.completa(l); }); },   // ¿llegó hasta ahí haciendo lecciones en la app (y no solo diciéndolo)?
    reubicar: function (R) {   // hizo el examen otra vez, desde «Mi plan»
      G.partida(E, R.hasta, R.lee); for (var m in R.firmes) E.firmes[m] = 1;
      R.flojas.forEach(function (c) { if (E.debe.indexOf(c) < 0) E.debe.push(c); }); if (R.oido) g.oido = R.oido; G.alDia(E); this.rehacer();
    },
    /* «Ya lo sé»: pasó la comprobación (o no había con qué preguntarle) */
    sabida: function (L) { G.darPorSabida(E, L); if (S.actual) { S.actual = S.actual.filter(function (y) { return y.L !== L || hizo(y.id); }); if (!S.actual.length) S.actual = null; } G.alDia(E); cierra(); guardar(); },
    /* Lo nuevo de una publicación: 'agregado' (con lo que ofreció) · 'luego' · 'ver' (abrirlo otra vez) · 'deshacer' */
    nuevo: function (que, nov) {
      if (que === 'agregado') { g.novDe = E.cat_v; G.aceptar(E, nov, CAT.v); } else if (que === 'luego') { g.novDe = E.cat_v; E.cat_v = CAT.v; } else if (que === 'ver') E.cat_v = g.novDe || E.cat_v; else G.deshacer(E);
      g.nov = que === 'ver' ? 'pend' : que === 'deshacer' ? 'luego' : que; g.novDia = dia(); guardar();
    },
    borrar: function () { poner(K, null); poner('guia_en', null); g = E = S = null; },
    /* Lo hizo: el paso queda anotado en la guía y en la app. Devuelve qué subió: { idea, leccion, cerro } */
    hacer: function (x) {
      var h0 = E.hasta, c0 = JSON.stringify(E.completa), r = {}; G.aplicar(E, x); x.ap = 1; anotarEnApp(x);
      if (E.hasta !== h0) r.idea = E.hasta; if (JSON.stringify(E.completa) !== c0 && x.L) r.leccion = x.L;
      g.ult = dia(); r.cerro = cierra(); guardar(); return r;
    },
    noPaso: function (x) { var s = G.noPaso(E, x.L); E.hecho[x.id] = E.reloj = (E.reloj || 0) + 1; x.ap = 1; g.ult = dia(); cierra(); guardar(); return s; },
    terminarHoy: function () { G.terminar(E, S); g.cerrada = dia(); guardar(); },
    /* La sesión de hoy: null si ya la cerró hoy (puede pedir otra) */
    hoy: function (otra) { if (otra) g.cerrada = ''; if (!S.actual && g.cerrada === dia()) return null; var s = G.hoy(E, S); if (!s.length) { S.actual = null; S.k = Math.max(S.k - 1, 0); return []; } guardar(); return s; },
    rehacer: function () { G.rehacer(E, S); guardar(); },
    volvio: function () { var v = vuelta; vuelta = null; return v; },   // lo que abrió desde aquí y de lo que acaba de volver (una vez)
    abre: function (x) {   // anota qué abre y dice a dónde ir
      var u = x.url, m = /^lec:([^/]+)\/(.+)$/.exec(x.id);
      if (m && x.L[0] === '1' && (x.ritmo === 'completa' || x.ritmo === 'repaso') && G.pasosDe(x.L, E, x.ritmo)[0].id === x.id && !P.empezada(x.L)) u = 'leccion_loader.html?leccion=' + x.L;   // el primer paso, la primera vez: por la puerta de la lección (su video y su inicio)
      poner('guia_en', JSON.stringify({ id: x.id, base: x.base || x.id, t: x.t, url: x.url, seg: 0, ini: Date.now() })); return u;
    }
  };
})();
