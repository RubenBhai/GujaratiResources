/* guia_motor.js (Claude, Fable 5.2, 28-dic-2026) — el motor de «Mi guía». Idea de Rubén: «un evaluador y constructor de guía de estudio» que crece con cada nivel.
   Es PURO: no toca la pantalla ni guarda nada. Recibe el catálogo y el banco (los escribe guia_datos.py) y el estado del alumno, y contesta qué preguntar y qué hacer.
   La app le pone encima el adaptador (lee Progreso, HastaLeccion e Hilo) y las pantallas. Diseño: GUIA_ESTUDIO.md · Pruebas: node probar_motor.js

   El estado del alumno (E). El adaptador lo arma cada vez que pinta; el motor nunca lo guarda:
     metas   ['pre','con']     en orden de prioridad (pre rev reu con oir lee)
     min     10 | 20 | 30      minutos por sesión · veces 3 | 5 | 7: sesiones por semana (su meta de la semana)
     lee     '0' | '1.2.3'     hasta qué lección lee las letras ('1.4.3' = lee todo)            ← lee_hasta
     hasta   '0' | '2.2.R'     hasta qué lección sabe las ideas                                  ← hasta_leccion
     firmes  {'1.1':1}         módulos que el examen dio por sabidos (no los hizo en la app)
     completa{'1.2.1':1}       lecciones terminadas en la app
     hecho   {id: cuándo}      pasos y recursos ya hechos (lo que dice la app + lo que anota la guía)
     saltado {id:1}            opcionales que dijo «saltar»
     debe    ['presente']      ideas que toca repasar (falló en el examen, o el hilo dice «vuelve pronto»)
     conCortas 1               aceptó hacer «en corto» las lecciones nuevas de ideas que ya vio
     primero ['ida:2.1.1']     recursos nuevos que aceptó: van primero en su meta
     huecos  ['2.4.1']         ideas que pasó de largo porque no había con qué estudiarlas
     sabidas {'2.2.1':1}       ideas que él dijo «Ya lo sé» (y pasó la comprobación) · adelanta ['2.1.3']: ideas que pidió estudiar ya
     vistas  {tener: 12}       en qué sesión terminó los pasos de cada idea · comprobadas {tener:1} · fallos {tener:1} · repractica {tener:1}
     nses    34                sesiones que lleva hechas (cuenta para «¿Se te quedó?») · pausa 1: lecciones en pausa (solo sus metas)
     ign     {id: 2}           veces que dejó pasar algo opcional (a la segunda, deja de insistir) · espera {idea: sesión}: repasos que descansan
     regreso 1                 volvió después de dos semanas o más (lo pone el adaptador): su sesión empieza con repasos y sin idea nueva
     sem     7                 número de semana · cat_v 155: la versión del catálogo que ya conoce */
(function (root) {
  'use strict';
  var MIN = { leccion_letra: 8, leccion_vocal: 8, leccion_palabra: 8, 'juego:a': 6, leccion_notas: 6, aprende: 6, compone: 5, lectura: 6, reto: 6, piensa: 5, generador: 5, video_interactivo: 8, video: 4, repaso: 8, 'repaso:dialogo': 6, firme: 5, s1: 12, s2: 12, s3: 12, rep: 15, leccion_fin: 2 };
  var NOM = { leccion_letra: 'Consonantes', leccion_vocal: 'Vocales', leccion_palabra: 'Las palabras', 'juego:a': 'Juegos', leccion_notas: 'La idea de hoy', aprende: 'Aprende las palabras', compone: 'Crea oraciones', lectura: 'Lectura guiada', reto: 'Reto', piensa: 'Piensa', generador: 'Genera oraciones', video_interactivo: 'El diálogo: tu turno', video: 'El diálogo, con escenas', repaso: 'Palabra → frase', 'repaso:dialogo': 'El diálogo: tu turno', firme: '¿Firme? Lo del módulo, sin mirar', s1: 'Sentada 1 · Escucha', s2: 'Sentada 2 · Entiende y arma', s3: 'Sentada 3 · Responde', rep: 'Repaso del módulo', leccion_fin: 'Cierre: «Ya puedes…»' };
  var URLP = { 'juego:a': 'juego.html?leccion=', leccion_palabra: 'leccion_palabra_intro.html?leccion=', video_interactivo: 'video.html?next=video_interactivo.html&modo=desafio&leccion=', 'repaso:dialogo': 'repaso.html?leccion=', s1: 'guia_navegacion.html?parte=s1&leccion=', s2: 'guia_navegacion.html?parte=s2&leccion=', s3: 'guia_navegacion.html?parte=s3&leccion=', rep: 'guia_navegacion.html?leccion=' };
  /* Los ritmos: los mismos pasos de la app (Progreso.PASOS), en su orden; solo cambia cuáles entran. */
  var RITMO = {
    completa: ['leccion_letra', 'leccion_vocal', 'leccion_palabra', 'juego:a', 'leccion_notas', 'aprende', 'compone', 'lectura', 'reto', 'piensa', 'generador', 'video_interactivo', 'leccion_fin'],
    sin_letras: ['leccion_palabra', 'leccion_notas', 'aprende', 'compone', 'lectura', 'video_interactivo', 'leccion_fin'],   // ya lee esas letras: va a la idea
    solo_letras: ['leccion_letra', 'leccion_vocal', 'leccion_palabra', 'juego:a'],   // ya sabe la idea (habla), le faltan las letras
    repaso: ['repaso', 'leccion_notas', 'firme', 'video', 'repaso:dialogo', 'leccion_fin'],   // los X.X.R del nivel 1: cada uno tiene los suyos (ver pasosDe)
    repaso2: ['rep', 'leccion_fin'],   // los X.X.R del nivel 2 en adelante (su secuencia la dará Nivel.partes)
    n2: ['s1', 's2', 's3', 'leccion_fin'],   // del nivel 2 en adelante una lección son tres sentadas (FORMATO_LECCION.md; las dará Nivel.partes)
    corta: ['s1', 's3', 'leccion_fin'] };   // la idea ya la vio con los recursos: oye el diálogo, conversa y cierra
  var DICE = { completa: '', sin_letras: 'ya lees: vas directo a la idea', solo_letras: 'solo las letras', repaso: 'repaso del módulo', repaso2: 'repaso del módulo', n2: '', corta: 'en corto: ya viste la idea' };
  var ICO = { tema: '📚', clase: '🎛️', par: '⚖️', bloque: '🧱', tarjeta: '🗂️', dialogo: '🧩', maestro: '🗣️', frases: '💬', real: '🎧', tip: '💡', hito: '⭐', palabras: '🔤', ida: '🔁', leccion: '📘', curioso: '🧐', inicio: '👄', repasa: '🔁' };
  var NMETA = { pre: 'Predicar', rev: 'Revisitas y cursos', reu: 'Las reuniones', con: 'Conversar', oir: 'Entender lo que oigo', lee: 'Leer las publicaciones' };
  var IMETA = { pre: '🚪', rev: '🔁', reu: '🏛️', con: '💬', oir: '👂', lee: '📖' };
  var ORDEN = { pre: ['tarjeta', 'dialogo', 'tarjeta', 'frases', 'ida', 'tarjeta', 'hito'], rev: ['tarjeta', 'dialogo', 'ida', 'maestro'], reu: ['tarjeta', 'dialogo', 'frases', 'ida'], con: ['tarjeta', 'dialogo', 'frases', 'ida'], oir: ['real', 'maestro'], lee: ['tema', 'bloque', 'tema', 'curioso'] };
  var TOPE = 18;   // preguntas del examen, como mucho

  function crear(CAT, BAN, opt) {
    opt = opt || {};
    var ORD = CAT.orden, PUB = {}, ACT = CAT.act, IDEA = {}, POR_C = {};
    CAT.pub.forEach(function (l) { PUB[l] = 1; }); CAT.ideas.forEach(function (x) { IDEA[x.l] = x; POR_C[x.c] = x; });
    /* El examen también pregunta cosas chicas que no son «la idea» de una lección (આ / એ, -માં, -ને, અને / પણ…). Si las falla, se repasan con el recurso de donde salió la pregunta. */
    var SUELTA = {}; Object.keys(BAN.ideas).forEach(function (m) { BAN.ideas[m].forEach(function (q) { if (!POR_C[q.c] && ACT[q.de]) { var s = SUELTA[q.c] = SUELTA[q.c] || []; if (s.indexOf(q.de) < 0) s.push(q.de); } }); });
    function I(l) { return !l || l === '0' ? -1 : ORD.indexOf(l); }
    function mayor(a, b) { return I(a) >= I(b) ? a : b; }
    var LETRAS = BAN.letras.map(function (x) { return x.l; }), FIN = LETRAS[LETRAS.length - 1];
    function lector(E) { return I(E.lee) >= I(FIN); }
    function tiene(E, o) { return E.metas.indexOf(o) >= 0; }
    function ultima(m) { var r = null; ORD.forEach(function (l) { if (l.slice(0, 3) === m) r = l; }); return r; }   // la última lección del módulo (su repaso, si lo tiene)
    function clon(x) { return JSON.parse(JSON.stringify(x)); }
    function hizo(E, id) { return !!(E.hecho[id] || (E.saltado || {})[id]); }
    function barajar(a, azar) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(azar() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    function pregunta(q, f, tipo, mod, azar) { return { fase: f, tipo: tipo, mod: mod, q: q, ops: barajar(q.ops.map(function (t, i) { return { t: t, ok: i === q.ok }; }), azar) }; }
    function suenaQ(q) { return !q.a ? false : !opt.audio || opt.audio(q.a); }

    /* ── 1. EL EXAMEN. No pone nota: busca dónde seguir. ──
       Tres partes: LETRAS (solo si dijo que lee algo) · IDEAS · OÍDO (dos voces reales).
       Las ideas: por cada módulo, «¿Ya sabes decir esto?» (sí · más o menos · todavía no). Son toques, no preguntas: así nadie tiene que adivinar lo que
       él mismo dice que no sabe, y el que sabe mucho sube de dos en dos. Se COMPRUEBA con dos preguntas (una bien y una mal: una tercera decide) el módulo
       más alto que dijo saber, y cualquiera al que diga «más o menos»; si falla, baja y vuelve a comprobar. Al final, hasta tres preguntas sueltas de
       módulos de más abajo: dicen qué le toca repasar (y si falla dos, queda debajo de la más baja que falló).
       decl = { lee: 'no'|'algunas'|'si', exp: 'cero'|'frases'|'armo'|'converso' } · azar: para las pruebas */
    function examen(decl, azar) {
      azar = azar || Math.random;
      var T = CAT.modulos.filter(function (m) { return (BAN.ideas[m.id] || []).length >= 3; }).map(function (m) { return m.id; });   // módulos con preguntas
      var R = { lee: '0', hasta: '0', firmes: {}, flojas: [], oido: null, n: 0, taps: 0, dijo: null }, usadas = {}, fase = 'letras', parada = null;
      var Lx = { lo: -1, hi: LETRAS.length, modo: decl.lee || 'no' };
      var Ix = { t: 'puerta', m: Math.min({ frases: 1, armo: 3, converso: 6 }[decl.exp] || 0, T.length - 1), dice: -1, lo: -1, hi: T.length, fallos: 0, n: 0, sueltas: null, vistos: {} };
      function comprobar(m) { Ix.t = 'comprueba'; Ix.m = m; }
      function baraja(a) { return barajar(a, azar); }
      function preg(q, f, tipo, mod) { return pregunta(q, f, tipo, mod, azar); }
      var suena = suenaQ;
      function letra(i, k) { var qs = BAN.letras[i].q; return preg(qs[k % qs.length], 'letras', 'oir', LETRAS[i]); }
      function elige(mod, n, evita) {   // n preguntas del módulo, de ideas distintas. Quien no lee: primero las de oído. Siempre: primero las de tres opciones.
        var lee = I(R.lee) >= I(FIN), pref = lee ? { hueco: 0, elige: 1, oye: 2 } : { oye: 0, hueco: 1, elige: 2 }, cs = {}, out = [];
        var pool = baraja((BAN.ideas[mod] || []).filter(function (q) { return !usadas[q.de + q.gu] && (q.tipo !== 'oye' || suena(q)); }))
          .sort(function (a, b) { return (b.ops.length > 2) - (a.ops.length > 2) || pref[a.tipo] - pref[b.tipo]; });
        (evita || []).forEach(function (c) { cs[c] = 1; });
        function toma(q) { out.push(q); usadas[q.de + q.gu] = 1; }
        pool.forEach(function (q) { if (out.length < n && !cs[q.c] && !usadas[q.de + q.gu]) { cs[q.c] = 1; toma(q); } });
        pool.forEach(function (q) { if (out.length < n && !usadas[q.de + q.gu]) toma(q); });
        return out.map(function (q) { return preg(q, 'ideas', q.tipo, mod); });
      }
      function puerta(m) { var pu = []; CAT.ideas.forEach(function (x) { if (x.l.slice(0, 3) === T[m] && x.para && pu.length < 3) pu.push({ c: x.c, n: x.n, t: x.para, ej: x.ej }); }); return { fase: 'puedo', mod: T[m], puede: pu }; }
      function cierraIdeas() {
        R.hasta = Ix.lo >= 0 ? ultima(T[Ix.lo]) : '0'; R.dijo = Ix.dice >= 0 ? T[Ix.dice] : null;
        CAT.modulos.forEach(function (m) { if (I(ultima(m.id)) <= I(R.hasta)) R.firmes[m.id] = 1; });
      }
      function nueva() {
        if (fase === 'letras') {
          if (Lx.modo === 'no') { R.lee = '0'; fase = 'ideas'; return nueva(); }
          if (Lx.modo === 'si') return { letras3: 1, qs: [letra(LETRAS.length - 2, 0), letra(LETRAS.length - 1, 0)], fin: function (b) { if (b >= 2) { R.lee = FIN; fase = 'ideas'; } else { Lx.modo = 'algunas'; Lx.hi = LETRAS.length - 2; } } };
          if (Lx.hi - Lx.lo <= 1) { R.lee = Lx.lo >= 0 ? LETRAS[Lx.lo] : '0'; fase = 'ideas'; return nueva(); }
          var mid = Math.floor((Lx.lo + Lx.hi) / 2);
          return { qs: [letra(mid, 0), letra(mid, 1)], fin: function (b) { if (b === 2) Lx.lo = mid; else Lx.hi = mid; } };
        }
        if (fase === 'ideas') {
          if (decl.exp === 'cero' || !T.length) { fase = 'oido'; return nueva(); }
          if (Ix.t === 'puerta') {
            var m = Ix.m;
            return { puerta: puerta(m), qs: [], dijo: function (r) {
              if (r === 'no') {
                Ix.hi = Math.min(Ix.hi, m);
                if (Ix.dice > Ix.lo) { if (Ix.hi - Ix.dice > 1) Ix.m = Ix.hi - 1; else comprobar(Ix.dice); }   // queda uno en medio sin preguntar · o ya se sabe hasta dónde dice que sabe
                else if (Ix.lo >= 0 || m === 0) Ix.t = 'sueltas';
                else Ix.m = Math.max(0, m - 2);
              } else {
                Ix.dice = Math.max(Ix.dice, m);
                if (r === 'mas' || m + 1 >= Ix.hi) comprobar(m); else Ix.m = Math.min(m + 2, Ix.hi - 1);   // «más o menos»: se comprueba ya
              }
            } };
          }
          if (Ix.t === 'comprueba') {
            if (Ix.hi - Ix.lo <= 1 || (Ix.paradas && (Ix.n >= 10 || R.n >= TOPE - 3))) { Ix.t = 'sueltas'; return nueva(); }
            var k = Math.max(Ix.lo + 1, Math.min(Ix.m, Ix.hi - 1)), qs = elige(T[k], 2);
            if (qs.length < 2) { Ix.hi = k; Ix.dice = Math.min(Ix.dice, k - 1); Ix.m = k - 1; return nueva(); }
            Ix.vistos[k] = 1; Ix.paradas = (Ix.paradas || 0) + 1;
            return { mod: T[k], qs: qs, fallos: [], fin: function (b) {
              if (b >= 2) {
                Ix.lo = k; R.flojas = R.flojas.concat(this.fallos);
                if (Ix.hi - Ix.lo <= 1) Ix.t = 'sueltas';
                else if (Ix.dice > Ix.lo) Ix.m = Ix.hi - 1;   // bajó de más: comprueba el de arriba
                else { Ix.t = 'puerta'; Ix.m = Ix.lo + 1; }   // comprobado; arriba no ha dicho nada: se le pregunta
              } else { Ix.hi = k; Ix.dice = Math.min(Ix.dice, k - 1); Ix.fallos++; Ix.m = k - (Ix.fallos > 1 ? 2 : 1); }
            } };
          }
          if (Ix.t === 'sueltas') {   // hasta tres preguntas sueltas de más abajo. Dicen qué repasar; y si falla dos, queda debajo de la más baja que falló
            if (!Ix.sueltas) { var c = []; for (var i = 0; i < Ix.lo; i++) if (!Ix.vistos[i]) c.push(i); Ix.sueltas = c.length <= 3 ? c : [c[0], c[Math.floor(c.length / 2)], c[c.length - 1]]; Ix.malas = []; }
            if (!Ix.sueltas.length || R.n >= TOPE - 2) { if (Ix.malas.length >= 2) Ix.lo = Math.min.apply(null, Ix.malas) - 1; Ix.t = 'cierra'; return nueva(); }
            var s = Ix.sueltas.shift(), q1 = elige(T[s], 1); if (!q1.length) return nueva();
            return { mod: T[s], qs: q1, fallos: [], suelta: 1, fin: function (b) { R.flojas = R.flojas.concat(this.fallos); if (!b) Ix.malas.push(s); } };
          }
          cierraIdeas(); fase = 'oido'; return nueva();
        }
        if (fase === 'oido') {   // dos voces reales de lo que ya sabe: una lenta y una a velocidad normal
          var cl = BAN.oido.filter(function (q) { return I(q.l) >= 0 && I(q.l) <= I(R.hasta) && suena(q); });
          if (I(R.hasta) < I('1.2.3') || cl.length < 2 || R.n > TOPE - 2) { fase = 'fin'; return null; }
          var a = baraja(cl.filter(function (q) { return q.vel === 'lenta'; }))[0] || cl[0], b = baraja(cl.filter(function (q) { return q.vel !== 'lenta' && q !== a; }))[0] || baraja(cl.filter(function (q) { return q !== a; }))[0];
          return { qs: [a, b].map(function (q) { return preg(q, 'oido', 'real', q.l); }), fin: function (n) { R.oido = { bien: n, de: 2 }; fase = 'fin'; } };
        }
        return null;
      }
      function pendiente() { return parada && (parada.puerta ? !parada.paso : parada.k < parada.qs.length); }
      return {
        siguiente: function () { while (fase !== 'fin' && !pendiente()) { parada = nueva(); if (parada) { parada.k = 0; parada.bien = 0; } } return fase === 'fin' ? null : parada.puerta ? parada.puerta : parada.qs[parada.k]; },
        responde: function (bien) {   // a «¿Ya sabes…?»: 'si' · 'mas' (más o menos) · 'no'. A una pregunta: true o false («No lo sé» cuenta como mal)
          var p = parada; R.taps++;
          if (p.puerta) { p.paso = 1; p.dijo(bien === true ? 'si' : bien === false ? 'no' : bien); return; }
          var q = p.qs[p.k]; p.bien += bien ? 1 : 0; p.k++; R.n++;
          if (q.fase === 'ideas') { Ix.n++; if (!bien) p.fallos.push(q.q.c); }
          if (p.k < p.qs.length) return;
          if (p.letras3 && p.qs.length === 2 && p.bien === 1) { p.qs.push(letra(LETRAS.length - 1, 1)); return; }
          if (q.fase === 'ideas' && !p.suelta && p.qs.length === 2 && p.bien === 1) { var x = elige(p.mod, 1, p.qs.map(function (y) { return y.q.c; })); if (x.length) { p.qs.push(x[0]); return; } }   // una bien y una mal: una tercera decide
          p.fin(p.bien);
        },
        resultado: function () { return R; }, modulos: T, van: function () { return R.n; }
      };
    }

    /* ── 2. LO SUYO: el tronco ── */
    function letrasDe(L) { if (L[0] !== '1') return FIN; var i = I(L); while (i >= 0 && LETRAS.indexOf(ORD[i]) < 0) i--; return i >= 0 ? ORD[i] : '0'; }
    function sabida(E, L) { return !!(E.sabidas || {})[L]; }
    function ritmo(L, E) {   // null = esa lección no le hace falta
      var sabe = I(L) <= I(E.hasta) || sabida(E, L), R = /R$/.test(L);
      if (L[0] !== '1') { if (R) return 'repaso2';   // «en corto» si ya sabe la idea o ya la vio con la mini-ruta
        return (sabe || vio(L, E)) && (E.huecos || []).indexOf(L) < 0 ? 'corta' : 'n2'; }
      if (R) return sabe ? null : 'repaso';
      var lee = I(letrasDe(L)) <= I(E.lee);
      return lee ? (sabe ? null : 'sin_letras') : sabe ? 'solo_letras' : 'completa';
    }
    function pasosDe(L, E, r) {
      r = r || ritmo(L, E); if (!r) return [];
      /* Cada lección tiene sus pasos (catálogo: act['lec:L'].pasos, del mapa de la lección): la 1.4.1 no tiene vocales; solo la 1.4.R tiene diálogo con escenas.
         El ritmo dice cuáles entran; la lección, cuáles existen. Un repaso lleva los suyos, en su orden. */
      var y = ACT['lec:' + L], tiene = y && y.pasos, ps = RITMO[r].filter(function (p) { return !tiene || p === 'leccion_fin' || tiene.indexOf(p) >= 0; });
      if (tiene && r === 'repaso') ps = tiene.concat('leccion_fin');
      return ps.map(function (p, k) {
        return { id: 'lec:' + L + '/' + p, L: L, p: p, t: NOM[p], sub: 'Lección ' + L + (IDEA[L] ? ' · ' + IDEA[L].n : '') + (DICE[r] ? ' · ' + DICE[r] : ''), min: MIN[p],
          url: (URLP[p] || p + '.html?leccion=') + L + (p === 'repaso:dialogo' ? '#dialogo' : ''), ico: p === 'leccion_fin' ? '🏁' : r === 'solo_letras' ? '🔤' : '📘', por: 'tronco', ritmo: r,
          fin: p === 'leccion_fin' ? 1 : 0, finLetras: r === 'solo_letras' && k === ps.length - 1 ? 1 : 0 };
      });
    }
    /* La idea que todavía no tiene lección se estudia con lo que ya existe (la MINI-RUTA): entenderla (temas, clase) → practicarla (¿Cuál va?, bloques) →
       oírla en las frases de su meta. Dos sesiones después: «¿Se te quedó?» (dos preguntas del banco). Con eso sube la frontera y sale «★ Ya puedes…». */
    function mini(L, E) { return PUB[L] ? [] : miniPasos(L, E); }   // solo mientras la idea no tenga lección
    function miniPasos(L, E) {
      var x = IDEA[L], s = []; if (!x) return s;
      function de(a, rol) { var y = ACT[a]; s.push({ id: a, t: y.t, sub: rol + ' · ' + x.n, min: y.min, url: y.url, ico: ICO[y.tipo], por: 'tronco', L: L, idea: x.c }); }
      function los(tipo, n) { return x.entiende.concat(x.practica).filter(function (a) { return ACT[a] && ACT[a].tipo === tipo; }).slice(0, n); }
      los('tema', 2).forEach(function (a, i) { de(a, i ? 'Otra mirada' : 'Entiende la idea'); });
      los('clase', 1).forEach(function (a) { de(a, s.length ? 'Mírala cambiar' : 'Entiende la idea'); });
      los('par', 2).forEach(function (a) { de(a, 'Practícala'); });
      los('bloque', 2).forEach(function (a) { de(a, 'Úsala en una frase'); });
      var o = E.metas.filter(function (m) { return x.fr[m]; })[0] || Object.keys(x.fr)[0];
      if (o && s.length) s.push({ id: 'ifr:' + x.c, t: 'La idea en tus frases', sub: NMETA[o] + ' · ' + x.n, min: 3, url: 'guia.html#frases/' + x.c + '/' + o, ico: '💬', por: 'tronco', L: L, idea: x.c, fr: x.fr[o] });
      return s;
    }
    function vio(L, E, hecha) { var ms = IDEA[L] ? miniPasos(L, E) : []; hecha = hecha || function (id) { return hizo(E, id); }; return ms.length > 0 && ms.every(function (s) { return hecha(s.id); }); }
    function preguntasDe(L) { var x = IDEA[L]; return x ? (BAN.ideas[L.slice(0, 3)] || []).filter(function (q) { return q.c === x.c && (q.tipo !== 'oye' || suenaQ(q)); }) : []; }
    function conPrueba(L) { return preguntasDe(L).length >= 2; }
    /* ¿Ya pasó por esa lección? 1 = sí · 2 = no había con qué estudiarla (hueco) · 3 = un repaso que todavía no existe · 0 = no.
       La frontera de ideas es siempre el tramo seguido de lecciones resueltas: así no importa en qué orden haga las cosas. */
    function resuelta(L, E, hecha) {
      if (E.completa[L] || sabida(E, L)) return 1;
      var x = IDEA[L], v = vio(L, E, hecha);
      if (PUB[L]) return L[0] !== '1' && v ? 1 : 0;   // con lección publicada: terminarla; o, del nivel 2 en adelante, haberla visto con la mini-ruta (su lección queda para hacerla «en corto»)
      if (!x) return 3;
      if (!miniPasos(L, E).length) return 2;
      return v && (!conPrueba(L) || (E.comprobadas || {})[x.c]) ? 1 : 0;   // vista y comprobada (si hay con qué comprobarla)
    }
    function pendientes(E) {   // lecciones del nivel 2 en adelante, ya publicadas, de ideas que él ya vio: se pueden hacer «en corto»
      return ORD.filter(function (L) { return L[0] !== '1' && PUB[L] && !E.completa[L] && I(L) <= I(E.hasta) && (E.huecos || []).indexOf(L) < 0; });
    }
    function leible(s, E) { var y = ACT[s.base || s.id]; return !y || !!y.au || I(y.lee) <= I(E.lee); }
    function puedeLec(L, E) { return L[0] === '1' || lector(E); }   // las lecciones del nivel 2 en adelante dan por leídas todas las letras
    function pasosIdea(L, E) { return PUB[L] ? pasosDe(L, E) : miniPasos(L, E); }
    function vistaL(L, E) { return !!E.completa[L] || resuelta(L, E, function (id) { return hizo(E, id); }) === 1; }
    function pasoPrueba(L, E) {   // «¿Se te quedó?»: toca dos sesiones después de terminar los pasos de la idea
      var x = IDEA[L], n = (E.fallos || {})[x.c] || 0;
      return { id: 'chk:' + x.c + '#' + n, t: '¿Se te quedó?', sub: 'Dos preguntas · ' + x.n, min: 2, url: 'guia.html#comprueba/' + L, ico: '🎯', por: 'tronco', L: L, idea: x.c, chk: 1 };
    }
    function pasoOtraVez(L, E) {   // falló la comprobación: su práctica, otra vez
      var x = IDEA[L], a = x.practica.concat(x.entiende)[0], y = ACT[a], n = (E.fallos || {})[x.c] || 0;
      return { id: a + '~r' + n, base: a, t: y.t, sub: 'Practícala otra vez · ' + x.n, min: y.min, url: y.url, ico: ICO[y.tipo], por: 'tronco', L: L, idea: x.c, otra: 1 };
    }
    function nuevas(E, n, puestos) {   // lo que sigue después de su frontera de ideas. puestos: lo que ya entró en ESTA sesión
      var out = [], ya = {}, abiertas = 0, hoyNueva = !!(puestos = puestos || {})['#nueva'], ns = E.nses || 0;
      function mete(s) { if (out.length < n && !puestos[s.id] && !ya[s.id] && !hizo(E, s.id)) { out.push(s); ya[s.id] = 1; } }
      (E.adelanta || []).forEach(function (L) {   // lo que él pidió estudiar ya
        if (vistaL(L, E)) return; var c = IDEA[L] && IDEA[L].c;
        if (!PUB[L] && vio(L, E)) { if ((E.repractica || {})[c]) mete(pasoOtraVez(L, E)); else if (ns >= (((E.vistas || {})[c]) || 0) + 2) mete(pasoPrueba(L, E)); return; }
        var ps = pasosIdea(L, E); if (PUB[L] ? puedeLec(L, E) : ps.every(function (s) { return leible(s, E); })) ps.forEach(mete);
      });
      (E.huecos || []).forEach(function (L) { if (PUB[L] && !E.completa[L] && puedeLec(L, E)) pasosDe(L, E, 'n2').forEach(mete); });   // una idea que se saltó porque no había nada: ya tiene lección
      for (var i = I(E.hasta) + 1; i < ORD.length && out.length < n; i++) {
        var L = ORD[i], x = IDEA[L]; if (sabida(E, L)) continue;
        if (PUB[L]) { if (E.completa[L] || (L[0] !== '1' && vio(L, E))) continue; if (!puedeLec(L, E)) break; pasosDe(L, E).forEach(mete); continue; }   // el que no lee todo espera aquí (no se la salta)
        if (!x) continue;
        var ms = miniPasos(L, E); if (!ms.length) continue;   // hueco: se pasa de largo
        if (!ms.every(function (s) { return leible(s, E); })) break;   // todavía no lee lo que esa idea pide: espera (no se salta)
        if (resuelta(L, E, function (id) { return hizo(E, id); }) === 1 || (E.adelanta || []).indexOf(L) >= 0) continue;
        if (vio(L, E)) {   // ya hizo sus pasos: espera su comprobación
          if ((E.repractica || {})[x.c]) { abiertas++; mete(pasoOtraVez(L, E)); }
          else if (ns >= (((E.vistas || {})[x.c]) || 0) + 2) mete(pasoPrueba(L, E));   // le toca hoy: ya no cuenta como abierta (si no la pasa, se verá mañana)
          else abiertas++;
          continue;
        }
        var empezada = hizo(E, ms[0].id);   // empezada = hizo su primer paso (un paso que comparte con otra idea no la da por empezada)
        if (!empezada) { if (abiertas >= 2 || hoyNueva) break; hoyNueva = true; }   // una idea nueva por sesión, y no más de dos abiertas a la vez
        abiertas++;
        ms.forEach(function (s) { if (!empezada) s.nueva = 1; mete(s); });
      }
      return out;
    }
    function principal(E, n, puestos) {
      puestos = puestos || {}; if (lector(E)) return nuevas(E, n, puestos);
      var out = [];   // todavía no lee todo: primero las lecciones del nivel 1, cada una al ritmo que le toca
      for (var i = 0; i < ORD.length && ORD[i][0] === '1' && out.length < n; i++) {
        var L = ORD[i]; if (!PUB[L] || E.completa[L]) continue;
        pasosDe(L, E).forEach(function (s) { if (out.length < n && !puestos[s.id] && !hizo(E, s.id)) out.push(s); });
      }
      return out.length ? out : nuevas(E, n, puestos);
    }
    function repasosFirmes(E) {   // ⚡ lo que el examen dio por sabido: el diálogo del módulo y sus palabras, en una sentada. Opcionales.
      var out = [];
      CAT.modulos.forEach(function (m) {
        if (m.id[0] !== '1' || !E.firmes[m.id] || !m.pub) return;
        var L = m.rep && PUB[m.rep] ? m.rep : m.lecs[m.lecs.length - 1]; if (!PUB[L] || E.completa[L]) return;
        out.push({ id: 'rep:' + m.id, t: 'Repaso del módulo ' + m.id, sub: L === m.rep ? 'Su diálogo y tu turno · opcional' : 'El diálogo de la ' + L + ' · opcional', min: 8, L: L, rep: L === m.rep ? 'repaso:dialogo' : 'video_interactivo',   // rep: el paso de esa lección que abre (por él sabe la app que lo hizo)
          url: L === m.rep ? URLP['repaso:dialogo'] + L + '#dialogo' : URLP.video_interactivo + L, ico: '⚡', por: 'tronco', opc: 1, pos: I(L) });
      });
      Object.keys(ACT).forEach(function (a) { var y = ACT[a]; if (y.tipo === 'palabras' && I(y.nv) <= I(E.hasta) && E.firmes[y.nv.slice(0, 3)]) out.push({ id: a, t: y.t, sub: 'Las palabras de esas lecciones, con audio · opcional', min: y.min, url: y.url, ico: '⚡', por: 'tronco', opc: 1, pos: I(y.nv) + 0.5 }); });
      return out.filter(function (x) { return ((E.ign || {})[x.id] || 0) < 2; }).sort(function (a, b) { return a.pos - b.pos; });   // si los deja pasar dos veces, no se le vuelven a poner (quedan en «Mi ruta»)
    }
    function lateral(E, n, puestos) {   // lo que va en sesiones alternas, sin frenar lo principal
      puestos = puestos || {}; var out = [];
      function mete(s) { if (out.length < n && !puestos[s.id] && !hizo(E, s.id)) out.push(s); }
      if (E.conCortas && lector(E)) pendientes(E).forEach(function (L) { if (out.length < n) pasosDe(L, E).forEach(mete); });
      if (lector(E)) { if (!E.sinRepasos && !(E.adelanta || []).length) repasosFirmes(E).forEach(mete); }   // si pidió estudiar algo ya, los ⚡ opcionales esperan
      else if (I(E.hasta) >= I(FIN)) nuevas(E, n, puestos).forEach(mete);   // habla pero no lee: las letras van primero y las ideas nuevas no se frenan
      return out;
    }

    /* ── 3. SUS METAS: una fila por meta, turnando los tipos; solo lo que hoy puede hacer ── */
    function colaDe(o) {
      var q = CAT.colas[o] || {}, pos = {}, out = [], vacias = 0, i = 0, ts = ORDEN[o] || [];
      while (ts.length && vacias < ts.length) { var t = ts[i++ % ts.length], l = (q[t] || []).filter(function (a) { return ACT[a].k !== 'semana'; }), p = pos[t] || 0; if (p < l.length) { out.push(l[p]); pos[t] = p + 1; vacias = 0; } else vacias++; }
      return out;
    }
    function apta(a, E) {   // ¿le sirve hoy? Lo que suena se puede hacer sin leer; lo demás pide sus letras. Y nada que esté a más de un módulo de su frontera.
      var y = ACT[a]; if (!y) return false;
      if (!y.au && I(y.lee) > I(E.lee)) return false;
      if (y.tipo === 'tema' || y.tipo === 'bloque' || y.tipo === 'hito') return !!y.nv && I(y.nv) <= I(E.hasta);
      return !y.nv || I(y.nv) <= I(E.hasta) + 4;
    }
    var SEMANAL = { reu: ['tip', 'tj:semana'], lee: ['tip'] };   // lo que cambia cada lunes: el tip de La Atalaya y las tarjetas del Salón
    function meta(E, o, usados, cabe, evita) {   // lo que sigue de esa meta. cabe: si se da, solo algo que dure eso o menos. evita: lo que ya va hoy en lo suyo
      usados = usados || {}; evita = evita || {}; var entra = function (m) { return cabe == null || m <= cabe; };
      var w = (SEMANAL[o] || []).map(function (a) { return semanal(a, E); }).filter(function (x) { return x && entra(x.min) && !usados[x.base] && !hizo(E, x.id) && (x.base !== 'tip' || I(E.lee) >= 0); })[0];   // lo de esta semana, en el turno de su meta
      if (w) { w.sub = IMETA[o] + ' Tu meta: ' + NMETA[o] + ' · de esta semana'; w.obj = o; return w; }
      var c = colaDe(o).filter(function (a) { return apta(a, E) && !usados[a] && !evita[a] && entra(ACT[a].min); }), ig = E.ign || {};
      if (o === 'lee') {   // «Leer»: los tipos se turnan con cada cosa que termina (tema, bloque, tema, curioso); de cada tipo, lo de sus ideas más recientes primero
        var ts = ORDEN.lee, nh = colaDe(o).filter(function (a) { return hizo(E, a); }).length, pick = null;
        for (var q = 0; q < ts.length && !pick; q++) {
          var tp = ts[(nh + q) % ts.length], l = c.filter(function (a) { return ACT[a].tipo === tp && !hizo(E, a) && ((E.ign || {})[a] || 0) < 2; });
          if (tp !== 'curioso') l.sort(function (a, b) { return I(ACT[b].nv) - I(ACT[a].nv); });
          pick = l[0] || null;
        }
        if (pick) c = [pick].concat(c.filter(function (a) { return a !== pick; }));
      }
      var pr = (usados['#'] || 0) % 2 ? [] : (E.primero || []).filter(function (a) { return c.indexOf(a) >= 0 && !hizo(E, a); }).slice(0, 1);   // lo nuevo que aceptó va primero, una vez sí y una no: que no sea todo lo mismo
      c = pr.concat(c.filter(function (a) { return pr.indexOf(a) < 0; }));
      c = c.filter(function (a) { return (ig[a] || 0) < 2; }).concat(c.filter(function (a) { return (ig[a] || 0) >= 2; }));   // lo que dejó pasar dos veces va al final
      var a = c.filter(function (a) { return !hizo(E, a); })[0], otra = false;
      if (!a && c.length) { a = c.filter(function (x) { return E.hecho[x]; }).sort(function (x, y) { return E.hecho[x] - E.hecho[y]; })[0]; otra = !!a; }   // se acabó lo nuevo de esa meta: vuelve lo que hizo hace más tiempo
      if (!a) return null;
      var y = ACT[a];
      return { id: otra ? a + '~' + (E.sem || 0) + '.' + (usados['#'] || 0) : a, base: a, t: y.t, sub: IMETA[o] + ' Tu meta: ' + NMETA[o] + (otra ? ' · otra vez' : ''), min: y.min, url: y.url, ico: ICO[y.tipo], por: 'meta', obj: o, nuevo: E.cat_v && y.v > E.cat_v ? 1 : 0 };
    }
    function semanal(a, E) { var y = ACT[a]; return y ? { id: a + '@' + (E.sem || 0), base: a, t: y.t, sub: 'De esta semana', min: y.min, url: y.url, ico: ICO[y.tipo], por: 'meta' } : null; }
    function metaHoy(E, o) {   // para «Mis metas»: cuánto hay de esa meta que hoy puede hacer, cuánto lleva, y si nada todavía
      var c = colaDe(o), ap = c.filter(function (a) { return apta(a, E); });
      return { total: c.length, hoy: ap.length, hechas: ap.filter(function (a) { return hizo(E, a); }).length, sigue: ap.filter(function (a) { return !hizo(E, a); }).slice(0, 3).map(function (a) { return ACT[a].t; }) };
    }
    /* Con qué se repasa una idea (o algo suelto del examen): { n: su nombre, hilo, a: el recurso }. null = no hay con qué, o todavía no lo lee */
    function repasable(c, E) {
      var x = POR_C[c], s = SUELTA[c], as, a;
      if (x) { as = x.practica.concat(x.entiende); a = as.filter(function (k) { return !E || leible({ id: k }, E); })[0] || as[0]; return x.hilo || a ? { n: x.n, hilo: x.hilo, a: a } : null; }
      if (!s) return null; as = s.filter(function (k) { return !E || leible({ id: k }, E); }); if (!as.length) return null;
      var tema = s.filter(function (k) { return ACT[k].tipo === 'tema'; })[0] || s[0]; a = as.filter(function (k) { return ACT[k].tipo === 'par'; })[0] || as[0];
      return { n: ACT[tema].t.replace(/^¿Cuál va\? /, ''), hilo: 0, a: a };
    }
    function vuelve(E, usados, cabe) {   // «Repasa un minuto»: lo que le costó en el examen · lo que comprobó hace tiempo · y, si no hay nada, las palabras de sus lecciones
      var ns = E.nses || 0, v = E.vistas || {}, esp = E.espera || {}, co = E.comprobadas || {};
      var c = (E.debe || []).concat(Object.keys(co).filter(function (c) { return ns - (v[c] || 0) >= 10 && !E.hecho['vuelve:' + c]; }))
        .filter(function (c) { return !usados['vuelve:' + c] && !(esp[c] > ns) && repasable(c, E); })[0];
      if (!c) {
        var r = ACT['repaso:lecciones']; if (!r || usados['repaso:lecciones'] || (cabe != null && r.min > cabe) || !Object.keys(E.completa).some(function (L) { return L[0] === '1' && !/R$/.test(L); })) return null;
        return { id: 'repaso:lecciones@' + (E.sem || 0), base: 'repaso:lecciones', t: r.t, sub: 'Las palabras de las lecciones que ya terminaste', min: r.min, url: r.url, ico: ICO.repasa, por: 'vuelve' };
      }
      var x = repasable(c, E), a = x.a;
      var it = { id: 'vuelve:' + c + '@' + (E.sem || 0) + '.' + ns, base: 'vuelve:' + c, t: x.hilo ? 'Repasa un minuto' : 'Repasa lo que te costó', sub: x.n, min: x.hilo ? 2 : ACT[a].min, url: x.hilo ? 'vuelven.html?idea=' + c : ACT[a].url, ico: '🔁', por: 'vuelve', idea: c };
      return cabe != null && it.min > cabe ? null : it;
    }

    function regresa(E, usados, cabe) {   // volvió después de dos semanas o más: repasos cortos de lo último que vio (tres como mucho), antes de seguir
      usados = usados || {}; var co = E.comprobadas || {}, out = [], t = 0, ya = {};
      var cs = (E.debe || []).slice(0, 1).concat(CAT.ideas.filter(function (x) { return (co[x.c] || E.completa[x.l]) && I(x.l) <= I(E.hasta); }).map(function (x) { return x.c; }).reverse());
      cs.forEach(function (c) {
        var x = repasable(c, E); if (!x || ya[c] || usados['vuelve:' + c] || out.length >= 3) return; ya[c] = 1; var a = x.a;
        var it = { id: 'vuelve:' + c + '@' + (E.sem || 0) + '.' + (E.nses || 0), base: 'vuelve:' + c, t: x.hilo ? 'Repasa un minuto' : 'Repasa lo que viste', sub: x.n, min: x.hilo ? 2 : ACT[a].min, url: x.hilo ? 'vuelven.html?idea=' + c : ACT[a].url, ico: '🔁', por: 'vuelve', idea: c, regreso: 1 };
        if (t + it.min <= cabe) { out.push(it); t += it.min; }
      });
      return out;
    }

    /* ── 4. LA SESIÓN ── */
    var PAT = { 1: [0], 2: [0, 1, 0, 1, 0], 3: [0, 1, 2, 0, 1], 4: [0, 1, 2, 3, 0], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
    function turno(E, j) {   // a qué meta le toca el hueco número j de la semana: la primera, más veces; de la cuarta en adelante se turnan de semana en semana
      var m = E.metas, n = Math.min(m.length, 6); if (!n) return null;
      var i = PAT[n][j % PAT[n].length]; if (n > 3 && i >= 2) i = 2 + (i - 2 + (E.sem || 0)) % (n - 2);
      return m[i % n];
    }
    /* La sesión número k de la semana (0 = la primera que se le arma). usados: lo de sus metas y los repasos que ya le salieron esta semana (para no repetir),
       y en '#' cuántos huecos de meta lleva (para los turnos). Lo suyo (lecciones e ideas) no se anota ahí: sale de lo que de verdad tiene hecho.
       Orden: lo suyo → su meta → un repaso. El tiempo: primero se aparta el de su meta; el primer paso de lo suyo entra siempre. */
    function sesion(E, k, usados) {
      usados = usados || {}; var s = [], puestos = {}, min = E.min || 20, t = 0, nm = 0;
      var soloMeta = !!E.pausa || (min <= 10 && E.metas.length && (k % 5 === 2 || k % 5 === 4));   // lecciones en pausa · o, con 10 minutos, dos de cada cinco sesiones son de su meta
      function pon(x) {
        if (!x) return x; s.push(x); t += x.min;
        if (x.por === 'tronco') { puestos[x.id] = 1; if (x.nueva) puestos['#nueva'] = 1; } else { usados[x.base || x.id] = 1; if (x.por === 'meta') { usados['#'] = (usados['#'] || 0) + 1; nm++; } }
        return x;
      }
      var tr = [], m1 = null;
      function unaMetaOtra(m) { var u = Object.assign({}, usados); u[m.base || m.id] = 1; u['#'] = (u['#'] || 0) + 1; var g = usados; usados = u; var x = unaMeta(Math.max(min + 2 - t - tr[0].min - m.min, 0)); usados = g; return x; }
      function unaMeta(cabe) {
        if (!E.metas.length) return null; var ev = Object.assign({}, puestos); tr.forEach(function (y) { ev[y.id] = 1; });   // nada que hoy ya le toque en lo suyo
        var o = turno(E, usados['#'] || 0), x = meta(E, o, usados, cabe, ev);
        for (var i = 0; !x && i < E.metas.length; i++) if (E.metas[i] !== o) x = meta(E, E.metas[i], usados, cabe, ev);
        return x;
      }
      var cs = ACT.como_suena;
      if (cs && !lector(E) && !hizo(E, 'como_suena') && !usados.como_suena) pon({ id: 'como_suena', t: cs.t, sub: 'Antes de empezar: cómo leer el «suena como»', min: cs.min, url: cs.url, ico: ICO.inicio, por: 'inicio' });
      function loSuyo() { var a = k % 2 === 1 ? lateral(E, 8, puestos) : []; if (!a.length) a = principal(E, 8, puestos); if (!a.length) a = lateral(E, 8, puestos); return a; }
      function llena(cabe) {
        while (tr.length) {
          var x = tr.shift(), pegado = x.fin && s.length && s[s.length - 1].L === x.L;   // el cierre va siempre pegado al último paso de su lección
          if ((volvio.length || s.some(function (y) { return y.por === 'tronco'; })) && t + x.min > cabe && !pegado) break;
          pon(x); if (x.opc) tr = principal(E, 8, puestos);   // después de un repaso opcional, si queda tiempo, sigue lo suyo
        }
      }
      var volvio = E.regreso ? regresa(E, usados, Math.max(Math.floor(min / 2), 4)) : [];   // «¡Qué bueno verte!»: primero, repasos de lo último; hoy no empieza idea nueva
      if (volvio.length) { volvio.forEach(pon); puestos['#nueva'] = 1; }
      if (!soloMeta) tr = loSuyo();
      if (min > 10 || soloMeta || !tr.length) m1 = unaMeta(tr.length ? Math.max(min + 2 - t - tr[0].min, 0) : min + 2 - t);   // su meta: algo que quepa junto al primer paso de lo suyo
      var m2 = min >= 30 && m1 && tr.length ? unaMetaOtra(m1) : null;   // con 30 minutos se apartan dos metas
      llena(Math.max(min - (m1 ? m1.min : 0) - (m2 ? m2.min : 0), 0));
      pon(m1); pon(m2);
      if (soloMeta && !nm && (!E.pausa || !E.metas.some(function (o) { return meta(E, o, { '#': 0 }); }))) { tr = loSuyo(); llena(min); }   // era día de su meta y no hay nada nuevo (o, en pausa, sus metas no tienen nada que hoy pueda hacer): sigue lo suyo
      var mx;
      if (!volvio.length && (min >= 20 || k % 2 === 0 || soloMeta)) pon(vuelve(E, usados, min + 2 - t));
      var tope = s.some(function (y) { return y.por === 'tronco'; }) ? 3 : min >= 30 ? 5 : min >= 20 ? 4 : 2;   // cuántas cosas de sus metas caben en una sesión: tres junto a lo suyo; sin nada de lo suyo, las que llenen su tiempo
      while (nm < tope && min - t >= 4 && (mx = unaMeta(min - t))) pon(mx);   // si lo suyo quedó corto y sobra tiempo: más de sus metas
      if (!s.some(function (y) { return y.por === 'tronco' || y.por === 'meta'; })) {   // ni lo suyo ni sus metas (ya hizo esta semana todo lo de sus metas): vuelve lo que hizo hace más tiempo, dos cosas como mucho. La sesión no sale vacía.
        var libres = { '#': usados['#'] || 0 }, g = usados;
        usados = libres; while (nm < (min >= 20 ? 3 : 2) && (mx = unaMeta(min + 2 - t))) { usados = g; pon(mx); libres[mx.base || mx.id] = 1; libres['#'] = g['#'] || 0; usados = libres; } usados = g;
      }
      return s;
    }
    function frontera(E, hecha) {   // hasta dónde llega hoy el tramo seguido de lecciones resueltas. null = no se mueve. (El adaptador la llama al abrir: pudo estudiar algo por su cuenta.)
      hecha = hecha || function (id) { return hizo(E, id); }; var ult = -1, hu = [];
      for (var i = I(E.hasta) + 1; i < ORD.length; i++) { var r = resuelta(ORD[i], E, hecha); if (!r) break; if (r === 1) ult = i; if (r === 2) hu.push(i); }
      return ult < 0 ? null : { hasta: ORD[ult], huecos: hu.filter(function (i) { return i < ult; }).map(function (i) { return ORD[i]; }) };
    }
    function recienVistas(E, hecha) {   // ideas (sin lección) cuyos pasos quedan todos hechos y que aún no tienen anotado cuándo: empieza su cuenta para «¿Se te quedó?»
      var out = [], v = E.vistas || {};
      for (var i = I(E.hasta) + 1, n = 0; i < ORD.length && n < 12; i++) { var L = ORD[i], x = IDEA[L]; if (!x || PUB[L]) continue; n++; if (v[x.c] == null && vio(L, E, hecha)) out.push(x.c); }
      return out;
    }
    /* Lo que cambia en el alumno cuando termina un paso. El adaptador lo escribe donde la app lo guarda:
       completa (la lección) · lee · hasta · hueco · vista (terminó los pasos de una idea) · comprobada (pasó «¿Se te quedó?») */
    function efectos(E, x) {
      var f = [], fin = x.fin || x.finLetras, comp = E.completa, co = E.comprobadas || {};
      if (fin) { f.push(['completa', x.L]); comp = Object.assign({}, comp); comp[x.L] = 1; }
      if ((x.fin && x.ritmo === 'completa' || x.finLetras) && I(letrasDe(x.L)) > I(E.lee)) f.push(['lee', letrasDe(x.L)]);
      if (x.chk) { f.push(['comprobada', x.idea]); co = Object.assign({}, co); co[x.idea] = 1; }
      var hecha = function (id) { return id === x.id || hizo(E, id); }, E2 = Object.assign({}, E, { completa: comp, comprobadas: co });
      recienVistas(E2, hecha).forEach(function (c) { f.push(['vista', c]); });
      var fr = frontera(E2, hecha);
      if (fr) { f.push(['hasta', fr.hasta]); fr.huecos.forEach(function (L) { f.push(['hueco', L]); }); }
      return f;
    }
    function aplicar(E, x) {   // lo mismo, sobre un estado de prueba (da por pasada la comprobación)
      E.reloj = (E.reloj || 0) + 1; var fs = efectos(E, x); E.hecho[x.id] = E.reloj; if (x.base) E.hecho[x.base] = E.reloj;
      if (x.por === 'vuelve') E.debe = (E.debe || []).filter(function (c) { return c !== x.idea; });
      if (x.otra && E.repractica) Object.keys(E.repractica).forEach(function (c) { var y = POR_C[c]; if (c === x.idea || (y && y.practica.concat(y.entiende)[0] === x.base)) delete E.repractica[c]; });   // la misma práctica sirve a las ideas que la comparten
      fs.forEach(function (f) {
        if (f[0] === 'completa') { E.completa[f[1]] = 1; E.huecos = (E.huecos || []).filter(function (l) { return l !== f[1]; }); }
        if (f[0] === 'lee') E.lee = f[1];
        if (f[0] === 'hueco' && (E.huecos || []).indexOf(f[1]) < 0) E.huecos = (E.huecos || []).concat(f[1]);
        if (f[0] === 'vista') { E.vistas = E.vistas || {}; E.vistas[f[1]] = E.nses || 0; }
        if (f[0] === 'comprobada') { E.comprobadas = E.comprobadas || {}; E.comprobadas[f[1]] = 1; }
        if (f[0] === 'hasta') E.hasta = f[1];
      });
      if ((E.adelanta || []).length) E.adelanta = E.adelanta.filter(function (L) { return !vistaL(L, E); });
      return E;
    }
    function noPaso(E, L) {   // falló «¿Se te quedó?»: su práctica otra vez y, dos sesiones después, otra comprobación. A la segunda falla se sigue adelante y la idea queda en sus repasos.
      var c = IDEA[L].c; E.fallos = E.fallos || {}; E.fallos[c] = (E.fallos[c] || 0) + 1;
      if (E.fallos[c] >= 2) { aplicar(E, pasoPrueba(L, E)); if ((E.debe || []).indexOf(c) < 0) E.debe = (E.debe || []).concat(c); return false; }
      E.vistas = E.vistas || {}; E.vistas[c] = E.nses || 0; E.repractica = E.repractica || {}; E.repractica[c] = 1; return true;
    }

    /* ── 4b. LA SEMANA QUE RUEDA. S = { n: semana, hechas: sesiones cerradas, k: sesiones armadas, usados: {}, actual: [pasos] | null } (JSON; lo guarda el adaptador).
       Solo la sesión abierta queda fija. Lo demás se calcula cada vez con lo que el alumno de verdad hizo: si deja algo, vuelve solo; si hace de más, no se repite. ── */
    function semanaNueva(E) { return { n: E.sem || 1, hechas: 0, k: 0, usados: {}, actual: null }; }
    function hoy(E, S) { if (!S.actual || !S.actual.length) { S.actual = sesion(E, S.k || 0, S.usados); S.k = (S.k || 0) + 1; } return S.actual; }   // la sesión de hoy: se arma una vez y no cambia sola
    function terminar(E, S) {   // cerrar la sesión: con todo hecho, con «Terminar por hoy», o sola al día siguiente. Cuenta si hizo algo. Lo que dejó vuelve solo.
      var algo = false; E.ign = E.ign || {};
      (S.actual || []).forEach(function (x) {
        var b = x.base || x.id; if (hizo(E, x.id)) { algo = true; delete E.ign[b]; return; }
        if (x.por !== 'tronco') delete S.usados[b];   // lo de su meta que no hizo vuelve en su turno
        if (x.por !== 'tronco' || x.opc) E.ign[b] = (E.ign[b] || 0) + 1;   // …y se anota que lo dejó pasar (a la segunda, deja de insistir)
        if (x.por === 'vuelve' && x.idea && E.ign[b] >= 2) { E.espera = E.espera || {}; E.espera[x.idea] = (E.nses || 0) + 5; delete E.ign[b]; }
      });
      if (algo) { S.hechas++; E.nses = (E.nses || 0) + 1; delete E.regreso; } S.actual = null; return algo;
    }
    function ahoraNo(E, S, x) {   // «Ahora no» en un paso: sale de hoy. Lo de su meta se cambia por otra cosa de esa meta (una vez) y no vuelve esta semana; lo suyo vuelve la próxima sesión y su tiempo se llena con algo de sus metas.
      var i = (S.actual || []).map(function (y) { return y.id; }).indexOf(x.id); if (i < 0) return S;
      S.actual.splice(i, 1);
      var min = E.min || 20, ev = {}; S.actual.forEach(function (y) { ev[y.id] = 1; if (y.base) ev[y.base] = 1; });
      function otraMeta(cabe) {   // algo más de sus metas, por turno, que no vaya ya hoy
        var o = turno(E, S.usados['#'] || 0), m = meta(E, o, S.usados, cabe, ev);
        for (var j = 0; !m && j < E.metas.length; j++) if (E.metas[j] !== o) m = meta(E, E.metas[j], S.usados, cabe, ev);
        if (m) { S.usados[m.base || m.id] = 1; S.usados['#'] = (S.usados['#'] || 0) + 1; ev[m.id] = 1; if (m.base) ev[m.base] = 1; S.actual.push(m); }
        return m;
      }
      if (x.por === 'meta') { var b = x.base || x.id; E.ign = E.ign || {}; E.ign[b] = (E.ign[b] || 0) + 1; }   // cuenta como haberlo dejado pasar (a la segunda, deja de insistir)
      if (x.por === 'meta' && !x.cambio && x.obj) { var r = meta(E, x.obj, S.usados, Math.max(x.min, min + 2 - minutos(S.actual)), ev); if (r) { r.cambio = 1; S.usados[r.base || r.id] = 1; S.actual.splice(i, 0, r); } }
      if (x.por === 'tronco' && !x.opc) S.no = (S.no || 0) + 1;   // el adaptador, a la tercera, le ofrece poner las lecciones en pausa
      if (x.opc) { E.ign = E.ign || {}; E.ign[x.id] = 2; }
      if (x.por === 'tronco' && E.metas.length) { var nm = S.actual.filter(function (y) { return y.por === 'meta'; }).length; while (nm < 3 && min - minutos(S.actual) >= 5 && otraMeta(min - minutos(S.actual))) nm++; }
      if (!S.actual.some(function (y) { return y.por !== 'inicio'; }) && E.metas.length) otraMeta(min + 2);   // se quedó sin nada para hoy: algo de sus metas
      return S;
    }
    function rehacer(E, S) {   // cambió algo de su plan y la sesión de hoy está sin empezar: se arma de nuevo con los cambios (la misma sesión de la semana, no la que sigue)
      if (S.actual && !S.actual.some(function (x) { return hizo(E, x.id); })) {
        S.actual.forEach(function (x) { if (x.por !== 'tronco') { delete S.usados[x.base || x.id]; if (x.por === 'meta') S.usados['#'] = Math.max((S.usados['#'] || 1) - 1, 0); } });
        S.actual = null; S.k = Math.max((S.k || 1) - 1, 0);
      }
      return S;
    }
    function lunes(E, S) { E.sem = (E.sem || 1) + 1; S.n = E.sem; S.hechas = 0; S.k = 0; S.usados = {}; S.no = 0; if (S.actual && !S.actual.some(function (x) { return hizo(E, x.id); })) S.actual = null; return S; }   // semana nueva; una sesión a medias se conserva
    function viene(E, S) { var n = Math.max((E.veces || 5) - S.hechas - (S.actual ? 1 : 0), 0); return proyecta(E, S.k || 0, (S.k || 0) + n, S.usados, S.actual || []); }   // vista de lo que falta de la semana
    function lista(E, S) { return S.hechas >= (E.veces || 5); }   // ¿ya cumplió su semana?
    /* Lo que viene: las sesiones k0 … n-1, como si hiciera la de hoy (actual) y las que siguen. Es una vista: se vuelve a calcular con lo que de verdad haga. */
    function proyecta(E, k0, n, usados, actual) {
      var E2 = clon(E), us = Object.assign({}, usados || {}), out = [];
      if ((actual || []).length) { actual.forEach(function (x) { if (!hizo(E2, x.id)) aplicar(E2, x); }); E2.nses = (E2.nses || 0) + 1; delete E2.regreso; }
      for (var k = k0; k < n; k++) { var s = sesion(E2, k, us); s.forEach(function (x) { aplicar(E2, x); }); if (s.length) { out.push(s); E2.nses = (E2.nses || 0) + 1; delete E2.regreso; } }
      return out;
    }
    function semana(E, n) { return proyecta(E, 0, n || E.veces || 5, {}, null); }   // la semana entera, de una vez (para las pruebas y para la primera vista)
    function paso(E, semanas) {   // «A este paso…»: cuántas lecciones termina y cuántas ideas nuevas ve en esas semanas, si cumple. Para que escoja su tiempo sabiendo qué da.
      var E2 = clon(E), n = semanas || 8, c0 = Object.keys(E2.completa).length, h0 = I(E2.hasta), us; delete E2.regreso;
      for (var w = 0; w < n; w++) { us = {}; E2.sem = (E2.sem || 1) + 1; for (var k = 0; k < (E2.veces || 5); k++) { sesion(E2, k, us).forEach(function (x) { aplicar(E2, x); }); E2.nses = (E2.nses || 0) + 1; } }
      var ideas = CAT.ideas.filter(function (x) { return I(x.l) > h0 && I(x.l) <= I(E2.hasta) && (E2.huecos || []).indexOf(x.l) < 0; }).length;
      return { semanas: n, lecciones: Object.keys(E2.completa).length - c0, ideas: ideas, hasta: E2.hasta };
    }
    /* La vista larga, «Mi ruta»: las próximas ideas en orden, y cómo las va a estudiar.
       como: completa · sin_letras · solo_letras · repaso · n2 · corta · mini · prueba (espera su «¿Se te quedó?») · espera (pide leer más) · pronto (todavía no hay con qué) */
    function ruta(E, n) {
      var out = [], hu = E.huecos || [], ad = E.adelanta || [];
      for (var i = 0; i < ORD.length && out.length < (n || 8); i++) {
        var L = ORD[i], x = IDEA[L], ps, como; if (E.completa[L] || (sabida(E, L) && !(PUB[L] && L[0] === '1' && ritmo(L, E)))) continue;   // sabida = fuera de la ruta, salvo que aún le falten sus letras
        if (PUB[L]) {
          if (L[0] !== '1' && !(I(L) > I(E.hasta) || hu.indexOf(L) >= 0)) continue;
          ps = hu.indexOf(L) >= 0 ? pasosDe(L, E, 'n2') : pasosDe(L, E); if (!ps.length) continue; como = puedeLec(L, E) ? ps[0].ritmo : 'espera';
        } else {
          if (!x || I(L) <= I(E.hasta)) continue;
          ps = miniPasos(L, E); como = !ps.length ? 'pronto' : !ps.every(function (s) { return leible(s, E); }) ? 'espera' : 'mini';
          if (como === 'mini' && vio(L, E)) { if (resuelta(L, E, function (id) { return hizo(E, id); }) === 1) continue; como = 'prueba'; }
        }
        var faltan = ps.filter(function (s) { return !hizo(E, s.id); });
        out.push({ L: L, c: x ? x.c : '', n: x ? x.n : 'Repaso del módulo ' + L.slice(0, 3), para: x ? x.para : '', como: como, faltan: faltan.length, de: ps.length, min: minutos(faltan), pedida: ad.indexOf(L) >= 0 ? 1 : 0,
          saltable: x && como !== 'pronto' && como !== 'solo_letras' && como !== 'prueba' ? 1 : 0, adelantable: out.length > 0 && (como === 'mini' || (PUB[L] && L[0] !== '1' && como !== 'espera')) && ad.indexOf(L) < 0 ? 1 : 0 });
      }
      return out;
    }
    /* «Ya lo sé» y «¿Se te quedó?»: hasta dos preguntas de esa idea (las dos bien = pasa). Sin preguntas en el banco: [] (en «Ya lo sé» se le cree). */
    function comprueba(L, azar) {
      azar = azar || Math.random; var qs = barajar(preguntasDe(L), azar).sort(function (a, b) { return (b.ops.length > 2) - (a.ops.length > 2); }), ya = {}, out = [];
      qs.forEach(function (q) { if (out.length < 2 && !ya[q.gu]) { ya[q.gu] = 1; out.push(pregunta(q, 'ideas', q.tipo, L.slice(0, 3), azar)); } });
      return out;
    }
    function darPorSabida(E, L) {   // pasó «Ya lo sé»: la idea queda sabida y la frontera se pone al día
      E.sabidas = E.sabidas || {}; E.sabidas[L] = 1; E.adelanta = (E.adelanta || []).filter(function (l) { return l !== L; });
      return alDia(E);
    }
    function alDia(E) {   // pone la frontera al día. El adaptador la llama al abrir la guía (pudo estudiar por su cuenta) y cuando llega un catálogo nuevo (una idea que vio ya tiene lección)
      var fr = frontera(E); if (fr) { E.hasta = fr.hasta; fr.huecos.forEach(function (h) { if ((E.huecos || []).indexOf(h) < 0) E.huecos = (E.huecos || []).concat(h); }); }
      return E;
    }
    function partida(E, hasta, lee) {   // él cambia su punto de partida (y, si quiere, hasta dónde lee): vale lo que diga. Lo hecho no se borra.
      if (hasta != null) {
        E.hasta = hasta; E.firmes = {}; CAT.modulos.forEach(function (m) { if (I(ultima(m.id)) <= I(hasta)) E.firmes[m.id] = 1; });
        E.sabidas = {}; E.adelanta = (E.adelanta || []).filter(function (L) { return I(L) > I(hasta); }); E.huecos = (E.huecos || []).filter(function (L) { return I(L) <= I(hasta); });
      }
      if (lee != null) E.lee = lee;   // solo las letras: lo demás queda igual
      return E;
    }
    function adelantar(E, L) { if ((E.adelanta || []).indexOf(L) < 0) E.adelanta = (E.adelanta || []).concat(L); return E; }
    function minutos(s) { return s.reduce(function (t, x) { return t + x.min; }, 0); }

    /* ── 5. LO NUEVO: de todo lo que entró al catálogo después de la versión v0, solo lo que le sirve HOY (tres cosas como mucho) ── */
    function novedades(E, v0) {
      var h = I(E.hasta), sigue = [], rec = [], luego = 0, hay = false, pen = E.conCortas || !lector(E) ? [] : pendientes(E).filter(function (L) { return ACT['lec:' + L] && ACT['lec:' + L].v > v0; });
      Object.keys(ACT).forEach(function (a) {
        var y = ACT[a]; if (!(y.v > v0)) return; hay = true;
        if (y.tipo === 'leccion') {
          var L = a.slice(4), i = I(L); if (E.completa[L]) return; if (!puedeLec(L, E)) { luego++; return; }
          if ((E.huecos || []).indexOf(L) >= 0 || (i > h && (L[0] === '1' || i <= h + 4))) sigue.push(L); else if (i > h) luego++;
          return;
        }
        if (y.obj.some(function (o) { return tiene(E, o); }) && apta(a, E) && !hizo(E, a)) rec.push(a);
      });
      var para = [], uno = function (o) { return E.metas.indexOf(o) < 0 ? 99 : E.metas.indexOf(o); }, mejor = function (a) { return Math.min.apply(null, ACT[a].obj.map(uno)); };
      sigue.sort(function (a, b) { return I(a) - I(b); }); rec.sort(function (a, b) { return mejor(a) - mejor(b); });
      if (sigue.length) para.push({ tipo: 'sigue', Ls: sigue, ico: '📘', t: 'Lo que sigue en tu ruta ya tiene su lección', sub: 'Lección ' + sigue[0] + (IDEA[sigue[0]] ? ' · ' + IDEA[sigue[0]].n : '') + ': con su diálogo y su conversación.' });
      var ni = pen.filter(function (L) { return !/R$/.test(L); }).length;
      if (pen.length) para.push({ tipo: 'corta', Ls: pen, ico: '🎬', t: ni > 1 ? ni + ' ideas que ya viste ahora tienen su lección' : ni ? 'Una idea que ya viste ahora tiene su lección' : 'Ya está el repaso de un módulo que viste', sub: 'En corto: oyes el diálogo y conversas. Una por semana, sin frenar lo tuyo.' });
      if (rec.length) { var o = ACT[rec[0]].obj.slice().sort(function (a, b) { return uno(a) - uno(b); })[0]; para.push({ tipo: 'meta', as: rec.slice(0, 6), ico: ICO[ACT[rec[0]].tipo], t: ACT[rec[0]].t, sub: IMETA[o] + ' Para tu meta: ' + NMETA[o] + (rec.length > 1 ? ' · y ' + (rec.length - 1) + ' más' : '') }); }
      return { hay: hay, para: para.slice(0, 3), luego: luego };
    }
    function aceptar(E, nov, v) {   // «Agregar a mi plan»: suma; no quita ni reordena lo que ya tenía. Deja guardado cómo estaba, para «Volver al plan de antes».
      E.antes = { conCortas: E.conCortas || 0, primero: (E.primero || []).slice(), v: E.cat_v };
      nov.para.forEach(function (p) { if (p.tipo === 'corta') E.conCortas = 1; if (p.tipo === 'meta') E.primero = p.as.concat(E.primero || []); });
      E.cat_v = v; return E;
    }
    function deshacer(E) { if (E.antes) { E.conCortas = E.antes.conCortas; E.primero = E.antes.primero; delete E.antes; } return E; }
    function yaPuedo(E) { return CAT.ideas.filter(function (x) { return I(x.l) <= I(E.hasta) && x.para && (E.huecos || []).indexOf(x.l) < 0; }).map(function (x) { return { l: x.l, c: x.c, n: x.n, t: x.para }; }); }
    function donde(E) {   // «Tu punto de partida», en datos
      var p = principal(E, 1)[0] || lateral(E, 1)[0], lee = lector(E) ? 'todo' : I(E.lee) < 0 ? 'nada' : 'parte';
      return { sigue: p ? { L: p.L, idea: p.L && IDEA[p.L] ? IDEA[p.L].n : '', para: p.L && IDEA[p.L] ? IDEA[p.L].para : '', ritmo: p.ritmo || (p.opc ? 'repaso' : 'mini'), t: p.t } : null, lee: lee, leeHasta: E.lee, puede: yaPuedo(E).length };
    }
    function nuevoE(perfil, R) { return { metas: perfil.metas.slice(), min: perfil.min, lee: R.lee, hasta: R.hasta, firmes: R.firmes, hecho: {}, completa: {}, saltado: {}, debe: R.flojas.filter(function (c, i, a) { return a.indexOf(c) === i; }).slice(0, 6), conCortas: 0, primero: [], huecos: [], vistas: {}, comprobadas: {}, fallos: {}, repractica: {}, sabidas: {}, adelanta: [], ign: {}, espera: {}, nses: 0, pausa: 0, veces: perfil.veces || 5, sem: 1, cat_v: CAT.v }; }
    return { I: I, repasable: repasable, examen: examen, ritmo: ritmo, pasosDe: pasosDe, mini: mini, principal: principal, lateral: lateral, meta: meta, apta: apta, colaDe: colaDe, sesion: sesion, semana: semana, proyecta: proyecta, semanaNueva: semanaNueva, hoy: hoy, terminar: terminar, ahoraNo: ahoraNo, rehacer: rehacer, lunes: lunes, viene: viene, lista: lista, ruta: ruta, comprueba: comprueba, darPorSabida: darPorSabida, alDia: alDia, partida: partida, regresa: regresa, adelantar: adelantar, noPaso: noPaso, paso: paso, metaHoy: metaHoy, resuelta: resuelta, conPrueba: conPrueba, miniPasos: miniPasos, efectos: efectos, aplicar: aplicar,
      novedades: novedades, aceptar: aceptar, deshacer: deshacer, pendientes: pendientes, frontera: frontera, RITMO: RITMO, MIN: MIN, yaPuedo: yaPuedo, donde: donde, nuevoE: nuevoE, lector: lector, ultima: ultima, letrasDe: letrasDe, minutos: minutos, NMETA: NMETA, IMETA: IMETA, ICO: ICO, FIN: FIN, TOPE: TOPE };
  }
  root.GuiaMotor = { crear: crear, version: 3 };
  if (typeof module !== 'undefined') module.exports = root.GuiaMotor;
})(typeof window !== 'undefined' ? window : globalThis);
