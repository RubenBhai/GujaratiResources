/* cita_voz.js · una cita de la Biblia: entenderla como se escriba, cómo se dice en gujarati y su voz (Claude, Opus 5.6, 30-dic-2026).
   Lo usan «📖 Citas de la Biblia» (citas.js) y «🔎 Busca una palabra y óyela» (busca.js). Rubén, 23:40: «si escribo una cita bíblica, que la resuelva "Arma tu cita" y traiga el audio como si hubiera escrito una palabra»;
   23:41: «darle la opción de que suene usando números ordinales o cardinales», en los dos lugares.
   Ordinales: ગલાતીઓ, પહેલો અધ્યાય, આઠમી કલમ. Cardinales: ગલાતીઓ, અધ્યાય એક, કલમ આઠ (el nombre va delante; así lo dicen los discursantes). Los libros con número, siempre «primero, segundo, tercero».
   Una cita es {b: libro 0-65, c: capítulo, v: versículo (0 = todo el capítulo), w: hasta el (0 = uno solo), s: 1 si son dos sueltos («3 y 5»)}. Datos: data/citas/citas.json (recursos/citas/construir_citas.py). Guarda: citas_num («c» = cardinales). */
(function () {
  'use strict';
  var DT = null, LB = [], BS = [], X = window.Citas = {};
  function E(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- cómo se dice ---------- */
  X.card = function () { try { return localStorage.getItem('citas_num') === 'c'; } catch (e) { return !!X.card.v; } };
  X.pon = function (c) { X.card.v = c === 'c'; try { localStorage.setItem('citas_num', c); } catch (e) {} };
  X.botones = function () { var c = X.card(); function b(k, t, e, si) { return '<button type="button" data-num="' + k + '" aria-pressed="' + si + '"><b>' + t + '</b><small>' + e + '</small></button>'; } return '<div class="ci-num" role="group" aria-label="Cómo decir los números">' + b('o', 'Ordinales', 'primer capítulo', !c) + b('c', 'Cardinales', 'capítulo uno', c) + '</div>'; };
  function orden(n, t) { return DT.irr[n] ? DT.irr[n] + t : DT.n[n - 1] + 'મ' + t; }   /* del 5 en adelante, el número y la misma terminación (Rubén); cambian del 1 al 4 y el 6 */
  function solo1(b) { return LB[b][3].length === 1; }   // Abdías, Filemón, 2 y 3 Juan, Judas: sin capítulo
  function dos(q) { return q.s || q.w === q.v + 1; }   // «seis y siete», no «del seis al siete»
  function trozos(q, hasta, card) {   // hasta: 1 libro · 2 capítulo · 3 todo.   a: archivo en audios/citas/ · p: la pausa que sigue · u: sin coma
    var N = DT.n, L = [{ g: LB[q.b][0], a: 'l' + ('0' + (q.b + 1)).slice(-2), n: 'El libro', p: .2 }], y = dos(q), nota = y ? 'El primero, y…' : 'Desde';
    if (hasta > 1 && !solo1(q.b)) L.push(card ? { g: 'અધ્યાય ' + N[q.c - 1], a: 'a' + q.c, n: 'El capítulo', p: .2 } : { g: orden(q.c, 'ો') + ' અધ્યાય', a: 'c' + q.c, n: 'El capítulo', p: .2 });
    if (hasta > 2 && q.v) {
      if (!q.w) L.push(card ? { g: 'કલમ ' + N[q.v - 1], a: 'k' + q.v, n: 'El versículo' } : { g: orden(q.v, 'ી') + ' કલમ', a: 'v' + q.v, n: 'El versículo' });
      else if (card) L.push({ g: 'કલમ ' + N[q.v - 1] + (y ? ' અને' : 'થી'), a: (y ? 'q' : 'p') + q.v, n: nota, p: .03, u: 1 }, { g: N[q.w - 1], a: 'n' + q.w, n: 'Hasta' });
      else L.push({ g: N[q.v - 1] + (y ? ' અને' : 'થી'), a: (y ? 'y' : 'd') + q.v, n: nota, p: .03, u: 1 }, { g: N[q.w - 1] + ' કલમ', a: 'h' + q.w, n: 'Hasta' });
      if (q.w && y) L[L.length - 1].n = 'El segundo';
    }
    return L;
  }
  function ver(q) { return q.v + (!q.w ? '' : (dos(q) ? ', ' : '-') + q.w); }
  X.trozos = trozos; X.ver = ver; X.solo1 = solo1;
  X.gu = function (q, hasta, card) { var L = trozos(q, hasta || 3, card); return L.map(function (x, i) { return x.g + (i + 1 < L.length ? x.u ? ' ' : ', ' : ''); }).join(''); };
  X.corta = function (q, hasta) { var s = LB[q.b][1]; if (hasta === 1) return s; if (hasta === 2 || !q.v) return s + (solo1(q.b) ? '' : ' ' + q.c); return s + ' ' + (solo1(q.b) ? '' : q.c + ':') + ver(q); };
  X.larga = function (q) { return LB[q.b][1] + (solo1(q.b) ? '' : ', capítulo ' + q.c) + (!q.v ? '' : !q.w ? ', versículo ' + q.v : ', versículos ' + q.v + (dos(q) ? ' y ' : ' al ') + q.w); };
  X.enlace = function (q) { var c = q.c || 1; return 'https://wol.jw.org/gu/wol/b/r73/lp-gu/nwt/' + (q.b + 1) + '/' + c + (q.v ? '#study=discover&v=' + (q.b + 1) + ':' + c + ':' + q.v : ''); };

  /* ---------- la voz: los trozos de una cita, unidos en un solo audio (así 🐢 y «otra vez» valen para toda) ---------- */
  var CX = null, BUF = {}, HECHO = {}, MUDO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  function cx() { if (!CX) { var A = window.AudioContext || window.webkitAudioContext; try { CX = new A({ sampleRate: 24000 }); } catch (e) { CX = new A(); } } return CX; }
  function trae(a) { return BUF[a] || (BUF[a] = fetch('audios/citas/' + a + '.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { var p = cx().decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }); }).catch(function (e) { delete BUF[a]; throw e; })); }
  X.une = function (L) {
    var k = L.map(function (x) { return x.a; }).join('+'); if (HECHO[k]) return Promise.resolve(HECHO[k]);
    return Promise.all(L.map(function (x) { return trae(x.a); })).then(function (B) {
      var h = cx().sampleRate, n = 0, i; B.forEach(function (b, j) { n += b.length + (j + 1 < B.length ? Math.round(h * (L[j].p || 0)) : 0); });
      var v = new DataView(new ArrayBuffer(44 + n * 2)), o = 44; function s(p, t) { for (var j = 0; j < t.length; j++) v.setUint8(p + j, t.charCodeAt(j)); }
      s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, h, true); v.setUint32(28, h * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
      B.forEach(function (b, j) { var c = b.getChannelData(0); for (i = 0; i < c.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 32767, true); if (j + 1 < B.length) o += 2 * Math.round(h * (L[j].p || 0)); });
      return (HECHO[k] = URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' })));
    });
  };
  X.despierta = function (au) { try { au.src = MUDO; var x = au.play(); if (x && x.catch) x.catch(function () {}); if (cx().state === 'suspended') cx().resume(); } catch (e) {} };   // en el iPhone, el primer sonido tiene que salir del toque

  /* ---------- entenderla: «Gál 1:8», «1 cor 1 2-5», «Gálatas, primer capítulo, octavo versículo», «primera de Pedro 5:6 y 7», «galatio 1:8», «ગલાતીઓનો પહેલો અધ્યાય અને આઠમી કલમ» ---------- */
  function sinM(s) { return String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u200c\u200d]/g, ''); }
  var NUM = {}, GN = {}, F = {}, CAP = /^(cap|caps|capitulos?|adh?[iy]a[iy]|prakaran)$/, VER = /^(v|vv|ver|vers|versos?|versiculos?|textos?|kala?m)$/;
  'uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve'.split(' ').forEach(function (w, i) { NUM[w] = i + 1; });
  'treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ').forEach(function (w, i) { NUM[w] = 30 + 10 * i; }); NUM.cien = NUM.ciento = 100;
  'primer segund tercer cuart quint sext septim octav noven decim undecim duodecim decimotercer decimocuart decimoquint decimosext decimoseptim decimoctav decimonoven vigesim'.split(' ').forEach(function (w, i) { NUM[w + 'o'] = NUM[w + 'a'] = i + 1; if (i % 10 === 0 || i % 10 === 2) NUM[w] = i + 1; }); NUM.setimo = NUM.setima = 7;
  'pahelo pajelo pehlo pelo paheli pajeli'.split(' ').forEach(function (w) { NUM[w] = 1; }); 'bijo billo biji billi'.split(' ').forEach(function (w) { NUM[w] = 2; }); 'trijo trillo triji trilli'.split(' ').forEach(function (w) { NUM[w] = 3; });
  'de del la el los las en desde libro carta cartas epistola evangelio segun san santo profeta cita como se dice eno ena eni'.split(' ').forEach(function (w) { F[w] = 1; });
  function limpio(s) { return sinM(s).replace(/[^a-z\u0a80-\u0aff ]+/g, ' ').split(' ').filter(function (w) { return w && !F[w]; }).join(' '); }
  function fon(s) { return sinM(s).replace(/[^a-z]+/g, '').replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'g').replace(/ch/g, '1').replace(/ph/g, 'f').replace(/c/g, 'k').replace(/z/g, 's').replace(/w/g, 'v').replace(/y/g, 'i').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/[jh]/g, '').replace(/(.)\1+/g, '$1'); }   // por cómo suena, a la española o a la inglesa
  function dista(a, b) { var v = [], i, j; for (j = 0; j <= b.length; j++) v[j] = j; for (i = 1; i <= a.length; i++) { var x = v[0]; v[0] = i; for (j = 1; j <= b.length; j++) { var y = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, x + (a[i - 1] === b[j - 1] ? 0 : 1)); x = y; } } return v[b.length]; }
  function gun(w) {   // un número en gujarati, con su terminación
    var n = GN[w] || GN[w.replace(/થી$/, '')] || GN[w.replace(/મ(ો|ી|ા|ું|ાં)$/, '')]; if (n) return n;
    for (var k in DT.irr) if (w.indexOf(DT.irr[k]) === 0 && /^(ો|ી|ા|ું)$/.test(w.slice(DT.irr[k].length))) return +k; return 0;
  }
  function piezas(t) {
    var s = sinM(String(t).replace(/(\d)\s*[ºª°]/g, '$1 ')).replace(/[\u0ae6-\u0aef]/g, function (c) { return c.charCodeAt(0) - 0xAE6; }).replace(/(\d)(ro|ra|er|do|da|to|ta|mo|ma|vo|va)(?![a-z])/g, '$1 ').replace(/(\d)\.(?=\d)/g, '$1:'), L = [];
    (s.match(/\d+|[a-z]+|[\u0a80-\u0aff]+|[:,;\-–—]/g) || []).forEach(function (w) {
      var u = L[L.length - 1], n;
      if (/^\d/.test(w)) return L.push({ k: 'n', v: +w }); if (/[:;]/.test(w)) return L.push({ k: ':' }); if (w === ',') return L.push({ k: ',' }); if (/[-–—]/.test(w)) return L.push({ k: 'r', g: 1 });
      if (/[\u0a80-\u0aff]/.test(w)) {
        if (/^(અધ્યાય|પ્રકરણ)/.test(w)) return L.push({ k: 'cap' }); if (/^કલમ/.test(w)) return L.push({ k: 'ver' }); if (w === 'અને') return L.push({ k: 'y' }); if (w === 'થી') return L.push({ k: 'r' }); if (/^એ?ન[ોાીું]+$/.test(w)) return;
        if ((n = gun(w))) { if (u && u.k === 'n' && u.v === 100 && u.p && n < 100) u.v += n; else L.push({ k: 'n', v: n, p: 1 }); if (/થી$/.test(w)) L.push({ k: 'r' }); return; }
        return L.push({ k: 'w', t: w });
      }
      if (CAP.test(w)) return L.push({ k: 'cap' }); if (VER.test(w)) return L.push({ k: 'ver' }); if (w === 'y' || w === 'e' || w === 'ane') return L.push({ k: 'y' }); if (w === 'a' || w === 'al' || w === 'hasta') return L.push({ k: 'r' }); if (F[w]) return L.push({ k: 'f' });
      if ((n = NUM[w])) {
        var z = L[L.length - 2]; if (n < 10 && u && u.k === 'y' && z && z.p && z.v >= 30 && z.v % 10 === 0) { L.pop(); z.v += n; return; }   // treinta y uno
        if (u && u.k === 'n' && u.p && (u.v === 100 && n < 100 || u.o && n < 10 && (u.v === 10 || u.v === 20))) { u.v += n; return; }   // ciento cinco, décimo tercero
        return L.push({ k: 'n', v: n, p: 1, o: /^(decim|vigesim)/.test(w) });
      }
      L.push({ k: 'w', t: w });
    });
    return L;
  }
  function libros(t, p) {   // los libros que se llaman así, del parecido más justo al más flojo
    var n = limpio(t), g = /[\u0a80-\u0aff]/.test(n) ? n.replace(/ન[ોાીું]+$/, '') : '', f = g ? '' : fon(n), P = BS.filter(function (x) { return !p || x.n === p; }), r = [];
    [function (x) { return x.es === n || x.o.indexOf(n) >= 0 || g && x.gu.replace(/ન[ોાીું]+$/, '') === g; }, function (x) { return n.length > 2 && x.es.indexOf(n) === 0 || g.length > 2 && x.gu.indexOf(g) === 0; }, function (x) { return f.length > 2 && (x.so === f || f.length > 4 && x.so.indexOf(f) === 0); },
      function (x) { return !g && n.length > 4 && dista(n, x.es) <= (n.length > 7 ? 2 : 1); }, function (x) { return f.length > 4 && dista(f, x.so) <= 1; }].some(function (h) { r = P.filter(h); return r.length; });
    if (!p && r.some(function (x) { return !x.n; })) r = r.filter(function (x) { return !x.n; });   // «Juan», el evangelio
    return r.slice(0, 3).map(function (x) { return x.i; });
  }
  /* devuelve null (no es una cita) o {L: [citas], mal: 'Génesis tiene 50 capítulos.', nada: 1 si solo dice el libro}. «Corintios 13:4» son dos: 1 y 2 Corintios */
  X.entiende = function (t) {
    if (!DT) return null; var L = piezas(t), i, a = -1, z = -1, W = [], p = 0; L.forEach(function (x, k) { if (x.k === 'w') { if (a < 0) a = k; z = k; } }); if (a < 0) return null;
    for (i = a; i <= z; i++) { if (L[i].k === 'w') W.push(L[i].t); else if (L[i].k !== 'f') return null; }
    if (W.length > 1 && /^i{1,3}$/.test(W[0])) p = W.shift().length;
    var j = a - 1, q0 = -1; while (j >= 0 && (L[j].k === 'f' || L[j].k === 'r' && !L[j].g)) j--; if (!p && j >= 0 && L[j].k === 'n' && L[j].v < 4 && !(j && /cap|ver/.test(L[j - 1].k))) { p = L[j].v; q0 = j; }
    var B = libros(W.join(' '), p); if (!B.length && q0 >= 0) { q0 = -1; B = libros(W.join(' '), 0); } if (!B.length) return null;
    L = L.filter(function (x, k) { return (k < a || k > z) && k !== q0 && x.k !== 'f'; });
    for (i = 0; i + 2 < L.length; i++) if (L[i].k === 'n' && (L[i + 1].k === 'r' || L[i + 1].k === 'y')) { var d = L[i + 2].k === 'ver' && i && L[i - 1].k === 'ver' ? 3 : 2, m = L[i + d]; if (m && m.k === 'n') { L[i].w = m.v; L[i].s = L[i + 1].k === 'y'; L[i].g = L[i + 1].g; L.splice(i + 1, d); } }
    var Y = [], sep = ''; L.forEach(function (x) { if (x.k === 'n') { x.e = sep; sep = ''; Y.push(x); } else if (x.k === 'cap' || x.k === 'ver') { sep = ''; Y.push(x); } else sep = x.k; });
    var C = null, V = null; Y.forEach(function (x, k) {   // «capítulo 1», «primer capítulo», «octavo versículo del capítulo 1»
      if (x.k === 'n') return; var y = Y[k - 1], n = Y[k + 1]; y = y && y.k === 'n' && !y.ya ? y : null; n = n && n.k === 'n' && !n.ya ? n : null;
      if (x.k === 'cap') { C = C || y || n; if (C) C.ya = 1; return; }
      if (V) return; if (y && n && !C && !(Y[k + 2] && Y[k + 2].k === 'cap')) { C = y; y.ya = 1; V = n; } else V = y || n; if (V) V.ya = 1;
    });
    var R = Y.filter(function (x) { return x.k === 'n' && !x.ya; }), nada = !C && !V && !R.length, uno = solo1(B[0]);
    if (uno) { if (!V && R.length) { if (R[1] && R[0].v === 1 && !R[0].w && R[1].e !== ',') R.shift(); V = R.shift(); } }
    else { if (!C && R.length) C = R.shift(); if (!V && R.length) V = R.shift(); }
    if (V && !V.w && R.length && R[0].e === ',' && R[0].v > V.v) { V.w = R[0].v; V.s = true; }
    if (C && C.w && !V && !uno) { if (C.g && LB[B[0]][3][C.v - 1] >= C.w) V = { v: C.w }; else return B[0] === 3 ? null : { L: [], mal: 'La cita va con un solo capítulo, como ' + LB[B[0]][1] + ' ' + C.v + '.' }; }   // «Juan 3-16» es Juan 3:16; «los números del 1 al 100» no es una cita
    var mal = '', O = B.map(function (b) {
      var c = uno ? 1 : C ? C.v : 1, v = V ? V.v : 0, w = V && V.w > V.v ? V.w : 0, m = LB[b][3], s = w > v + 1 && V.s ? 1 : 0, no = '';
      if (c < 1 || c > m.length) no = LB[b][1] + ' tiene ' + m.length + (m.length > 1 ? ' capítulos.' : ' capítulo.'); else if (Math.max(v, w) > m[c - 1] || V && !v) no = LB[b][1] + (m.length > 1 ? ' ' + c : '') + ' tiene ' + m[c - 1] + ' versículos.';
      if (no) { mal = mal || no; return null; } var tope = w > DT.max2 || w && v >= DT.max2; return { b: b, c: c, v: v, w: tope ? 0 : w, s: tope ? 0 : s, tope: tope ? 1 : 0 };
    }).filter(Boolean);
    return { L: O, mal: O.length ? '' : mal, nada: nada ? 1 : 0 };
  };

  /* ---------- los datos ---------- */
  X.trae = function () {
    return X.trae.p || (X.trae.p = fetch('data/citas/citas.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (x) {
      LB = x.l; x.n.slice(0, 100).forEach(function (w, i) { GN[w] = i + 1; }); GN['એકસો'] = 100; var R = window.Romanizar;
      BS = LB.map(function (b, i) { var n = +(/^([1-3]) /.exec(b[1]) || [0, 0])[1], g = n ? b[0].replace(/^\S+ /, '') : b[0]; return { i: i, n: n, es: limpio(b[1].replace(/^[1-3] /, '')), o: [b[2].replace(/^[1-3] /, '')].concat((b[4] || '').split(',')).map(limpio).filter(Boolean), gu: limpio(g), so: R ? fon(R(g)) : '' }; });
      DT = x; return x;
    }).catch(function (e) { X.trae.p = null; throw e; }));
  };
})();
