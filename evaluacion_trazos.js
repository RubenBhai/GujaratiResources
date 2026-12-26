/* ═══════════════════════════════════════════════════════════════
   evaluacion_trazos.js — Evaluación de la plana (compartido)
   ═══════════════════════════════════════════════════════════════
   Usado por leccion_plana.html y leccion_vocal.html (paso "plana"). Matemática pura, sin DOM ni canvas.

   26-dic-2026 (versión 139): evalúa la FORMA de la letra, no si pasó por la guía. Pedido de Rubén (17-dic): «debe inferir la forma de la línea
   aunque no pase exactamente en las líneas guías». Diseño: Claude Fable (_claude/plana_evaluar/DISENO_EVALUACION.md); ajuste con los 51 dibujos
   reales de Rubén: Claude Opus. De 48 bien dibujados celebra 46 (antes, 3); los 3 que tenían un error no los celebra.
     1. Acomoda el dibujo sobre la guía (lugar, tamaño, un poco de giro y de ancho): nada de eso baja la nota.
     2. Empareja la tinta con la guía: qué parte de la letra está y qué parte del dibujo es de la letra.
     3. Si falta un pedazo o hay una raya de más, no hay celebración (tope 69) y se dice qué pasó.
     4. El sentido, el orden y levantar el dedo no bajan la nota: dan un consejo.

   Expone (igual que antes, para no tocar las pantallas):
     validarPlanaCompleta(segmentosJSON, trazosEstudiante) → { porcentaje: 0-100, porSegmento: [...], consejos: [...] }
     planaSinDibujar(trazosEstudiante, anchoPlana)         → true si no hay nada dibujado (o solo un toque suelto)
     pistaParaPlana(segmentosJSON, trazosEstudiante, resultado, anchoPlana) → qué corregir, en una frase ('' si no hace falta)
   ═══════════════════════════════════════════════════════════════ */

var EF = {
  PASO: 0.05,        // separación entre puntos, en «tamaños» (el tamaño de una letra es su radio medio)
  PESO_DIR: 0.30,    // cuánto cuenta que la línea vaya en la misma dirección que la guía al buscar su pareja
  T0: 0.07,          // hasta aquí de separación, el punto vale 1
  T1: 0.30,          // desde aquí, vale 0
  GIRO_MAX: 14,      // grados que se le perdonan de inclinación
  ANCHO_MIN: 0.80, ANCHO_MAX: 1.25,   // cuánto más ancha o más angosta que alta se le perdona
  VUELTAS: 14,
  FALTA_MIN: 0.30,   // un pedazo de la guía sin dibujar, así de largo o más (en tamaños), frena la celebración
  SOBRA_MIN: 0.40,   // un pedazo dibujado que no es de la letra, así de largo o más, también
  TRAZO_DE_MAS: 0.25,// un trazo entero (de apoyar a levantar el dedo) que no es de la letra, desde este largo
  SEG_MIN: 0.45,     // cada trazo de la guía tiene que quedar cubierto al menos en esta parte
  REPASO: 0.25,      // tinta sin pareja pero a esta distancia o menos de la guía: repasó o se pasó un poquito; no es «de más» (26-dic, con los 51 dibujos de Rubén)
  TOPE: 69           // la nota más alta si falta o sobra algo
};
function efLargo(t){ var s = 0; for (var i = 1; i < t.length; i++) s += Math.hypot(t[i].x - t[i-1].x, t[i].y - t[i-1].y); return s; }
function efGuiaATrazos(seg){
  return Object.keys(seg).sort(function(a, b){ return parseInt(a.split('_')[1]) - parseInt(b.split('_')[1]); })
    .map(function(n){ var v = seg[n]; return [v[0].origen].concat(v.map(function(x){ return x.destino; })); });
}
// puntos a paso fijo, cada uno con la dirección de la línea (tx, ty), su trazo (k) y su avance en el trazo (u de 0 a 1)
function efMuestrear(trazos, paso){
  var P = [];
  trazos.forEach(function(t, k){
    var L = efLargo(t); if (t.length < 2 || L === 0) return;
    var n = Math.max(2, Math.round(L / paso) + 1), d = L / (n - 1), i = 1, ac = 0, a = t[0], pts = [{x: a.x, y: a.y}];
    while (pts.length < n && i < t.length){
      var b = t[i], s = Math.hypot(b.x - a.x, b.y - a.y);
      if (ac + s >= d && s > 0){ var f = (d - ac) / s; a = {x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y)}; pts.push(a); ac = 0; }
      else { ac += s; a = b; i++; }
    }
    while (pts.length < n) pts.push({x: t[t.length-1].x, y: t[t.length-1].y});
    for (var j = 0; j < n; j++){
      var p0 = pts[Math.max(0, j - 2)], p1 = pts[Math.min(n - 1, j + 2)], dx = p1.x - p0.x, dy = p1.y - p0.y, m = Math.hypot(dx, dy) || 1;
      P.push({x: pts[j].x, y: pts[j].y, tx: dx / m, ty: dy / m, k: k, u: j / (n - 1)});
    }
  });
  return P;
}
function efCentro(P){ var x = 0, y = 0; P.forEach(function(p){ x += p.x; y += p.y; }); return {x: x / P.length, y: y / P.length}; }
function efRadio(P, c){ var s = 0; P.forEach(function(p){ s += (p.x - c.x) * (p.x - c.x) + (p.y - c.y) * (p.y - c.y); }); return Math.sqrt(s / P.length) || 1; }
// lleva una nube a «tamaños»: centro en 0 y radio medio 1
function efNormal(trazos){
  var todos = [].concat.apply([], trazos), c = efCentro(todos), tmp = efMuestrear(trazos, Math.max(1e-9, efLargo(todos) / 400));
  if (!tmp.length) return null;
  c = efCentro(tmp); var r = efRadio(tmp, c);
  return {c: c, r: r, trazos: trazos.map(function(t){ return t.map(function(p){ return {x: (p.x - c.x) / r, y: (p.y - c.y) / r}; }); })};
}
// la pareja más cercana de p en la nube Q, contando posición y dirección (la dirección sin sentido: una raya al revés es la misma raya)
function efPareja(p, Q, peso){
  var mejor = -1, md = Infinity;
  for (var i = 0; i < Q.length; i++){
    var q = Q[i], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
    if (d >= md) continue;
    var cr = p.tx * q.ty - p.ty * q.tx; d += peso * peso * cr * cr;
    if (d < md){ md = d; mejor = i; }
  }
  return {i: mejor, d: Math.sqrt(md)};
}
function efMover(P, T){   // T = {a, b, sx, sy, x, y}: primero ancho y alto, después giro y tamaño (a, b), después traslado
  return P.map(function(p){
    var X = p.x * T.sx, Y = p.y * T.sy, tx = p.tx * T.sx, ty = p.ty * T.sy, m;
    var x = T.a * X - T.b * Y + T.x, y = T.b * X + T.a * Y + T.y, ux = T.a * tx - T.b * ty, uy = T.b * tx + T.a * ty; m = Math.hypot(ux, uy) || 1;
    return {x: x, y: y, tx: ux / m, ty: uy / m, k: p.k, u: p.u};
  });
}
// acomoda el dibujo E sobre la guía G: traslado, tamaño, un poco de giro y un poco de ancho/alto. Parejas en los dos sentidos, sin las peores.
function efAcomodar(G, E, T0){
  var T = T0 || {a: 1, b: 0, sx: 1, sy: 1, x: 0, y: 0}, giroMax = EF.GIRO_MAX * Math.PI / 180;
  for (var v = 0; v < EF.VUELTAS; v++){
    var M = efMover(E, T), pares = [], i, r;
    for (i = 0; i < M.length; i++){ r = efPareja(M[i], G, EF.PESO_DIR); pares.push([E[i], G[r.i], r.d]); }
    for (i = 0; i < G.length; i++){ r = efPareja(G[i], M, EF.PESO_DIR); pares.push([E[r.i], G[i], r.d]); }
    var ds = pares.map(function(x){ return x[2]; }).sort(function(a, b){ return a - b; }), corte = Math.max(0.25, 2.5 * ds[Math.floor(ds.length / 2)]);
    pares = pares.filter(function(x){ return x[2] <= corte; }); if (pares.length < 6) break;
    // con ancho/alto fijos: el mejor giro + tamaño + traslado (mínimos cuadrados cerrados)
    var n = pares.length, ex = 0, ey = 0, gx = 0, gy = 0;
    pares.forEach(function(x){ ex += x[0].x * T.sx; ey += x[0].y * T.sy; gx += x[1].x; gy += x[1].y; }); ex /= n; ey /= n; gx /= n; gy /= n;
    var sxx = 0, sxy = 0, see = 0;
    pares.forEach(function(x){ var px = x[0].x * T.sx - ex, py = x[0].y * T.sy - ey, qx = x[1].x - gx, qy = x[1].y - gy; sxx += px * qx + py * qy; sxy += px * qy - py * qx; see += px * px + py * py; });
    var ang = Math.atan2(sxy, sxx), esc = Math.hypot(sxx, sxy) / (see || 1);
    if (ang > giroMax) ang = giroMax; if (ang < -giroMax) ang = -giroMax;
    esc = (sxx * Math.cos(ang) + sxy * Math.sin(ang)) / (see || 1); if (!(esc > 0.2)) esc = 0.2; if (esc > 5) esc = 5;
    T.a = esc * Math.cos(ang); T.b = esc * Math.sin(ang); T.x = gx - (T.a * ex - T.b * ey); T.y = gy - (T.b * ex + T.a * ey);
    // en la segunda mitad: un poco de ancho/alto (se resuelve en el marco del dibujo, antes del giro)
    if (v >= EF.VUELTAS / 2){
      var c = Math.cos(-ang), s = Math.sin(-ang), nx = 0, dxx = 0, ny = 0, dyy = 0, mx = 0, my = 0, qmx = 0, qmy = 0;
      var loc = pares.map(function(x){ var qx = (x[1].x - T.x) / esc, qy = (x[1].y - T.y) / esc; return [x[0].x, x[0].y, c * qx - s * qy, s * qx + c * qy]; });
      loc.forEach(function(l){ mx += l[0]; my += l[1]; qmx += l[2]; qmy += l[3]; }); mx /= n; my /= n; qmx /= n; qmy /= n;
      loc.forEach(function(l){ nx += (l[0] - mx) * (l[2] - qmx); dxx += (l[0] - mx) * (l[0] - mx); ny += (l[1] - my) * (l[3] - qmy); dyy += (l[1] - my) * (l[1] - my); });
      var kx = nx / (dxx || 1), ky = ny / (dyy || 1), razon = (kx > 0 && ky > 0) ? kx / ky : 1;
      razon = Math.max(EF.ANCHO_MIN, Math.min(EF.ANCHO_MAX, razon)); var g = Math.sqrt(razon); T.sx = g; T.sy = 1 / g;
    }
  }
  return T;
}
function efValor(d){ return d <= EF.T0 ? 1 : d >= EF.T1 ? 0 : 1 - (d - EF.T0) / (EF.T1 - EF.T0); }
// parejas de uno a uno: cada punto de la guía recibe un solo punto del dibujo (así un trazo repetido o de más no se esconde detrás de otro)
function efUnoAUno(M, G){
  var c = [], i, j, T2 = EF.T1 * EF.T1;
  for (i = 0; i < M.length; i++) for (j = 0; j < G.length; j++){
    var dx = M[i].x - G[j].x, dy = M[i].y - G[j].y, d = dx * dx + dy * dy; if (d > T2) continue;
    var cr = M[i].tx * G[j].ty - M[i].ty * G[j].tx; d += EF.PESO_DIR * EF.PESO_DIR * cr * cr; if (d <= T2) c.push([d, i, j]);
  }
  c.sort(function(a, b){ return a[0] - b[0]; });
  var me = new Array(M.length).fill(-1), mg = new Array(G.length).fill(-1), de = new Array(M.length).fill(Infinity), dg = new Array(G.length).fill(Infinity);
  c.forEach(function(x){ if (me[x[1]] < 0 && mg[x[2]] < 0){ me[x[1]] = x[2]; mg[x[2]] = x[1]; de[x[1]] = dg[x[2]] = Math.sqrt(x[0]); } });
  return {me: me, mg: mg, de: de, dg: dg};
}
// el tramo seguido más largo sin pareja dentro de un mismo trazo (en tamaños)
function efTramo(P, m, paso){
  var mejor = 0, act = 0, k = -1, donde = -1;
  for (var i = 0; i < P.length; i++){
    if (P[i].k !== k){ k = P[i].k; act = 0; }
    if (m[i] < 0){ act++; if (act > mejor){ mejor = act; donde = k; } } else act = 0;
  }
  return {largo: mejor * paso, trazo: donde};
}
function evaluarForma(segmentosJSON, trazosEstudiante){
  var vacio = {porcentaje: 0, falta: 100, sobra: 0, porSegmento: [], consejos: [], detalle: null};
  var gt = efGuiaATrazos(segmentosJSON), et = (trazosEstudiante || []).filter(function(t){ return t && t.length > 1 && efLargo(t) > 0; });
  if (!et.length) return vacio;
  var ng = efNormal(gt), ne = efNormal(et); if (!ng || !ne) return vacio;
  var G = efMuestrear(ng.trazos, EF.PASO), E = efMuestrear(ne.trazos, EF.PASO); if (G.length < 4 || E.length < 4) return vacio;
  // dos arranques: por el centro y el radio (ya normalizados) y por la caja; se queda con el que mejor acomoda
  function caja(P){ var a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; P.forEach(function(p){ a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y); }); return {cx: (a + c) / 2, cy: (b + d) / 2, m: Math.max(c - a, d - b) || 1}; }
  var cg = caja(G), ce = caja(E), k = cg.m / ce.m, arranques = [null, {a: k, b: 0, sx: 1, sy: 1, x: cg.cx - k * ce.cx, y: cg.cy - k * ce.cy}], mejor = null;
  arranques.forEach(function(a0){
    var T = efAcomodar(G, E, a0);
    // el dibujo ya acomodado se vuelve a puntear al mismo paso que la guía
    var mov = ne.trazos.map(function(t){ return t.map(function(p){ var X = p.x * T.sx, Y = p.y * T.sy; return {x: T.a * X - T.b * Y + T.x, y: T.b * X + T.a * Y + T.y}; }); });
    var M = efMuestrear(mov, EF.PASO), u = efUnoAUno(M, G), i, sE = 0, sG = 0;
    for (i = 0; i < M.length; i++) if (u.me[i] >= 0) sE += efValor(u.de[i]);
    for (i = 0; i < G.length; i++) if (u.mg[i] >= 0) sG += efValor(u.dg[i]);
    var pre = sE / M.length, cob = sG / G.length, nota = (pre + cob) > 0 ? 2 * pre * cob / (pre + cob) : 0;
    if (!mejor || nota > mejor.nota) mejor = {nota: nota, pre: pre, cob: cob, T: T, M: M, u: u};
  });
  var M = mejor.M, u = mejor.u;
  var porSeg = gt.map(function(_, s){ var a = 0, n = 0; G.forEach(function(g, i){ if (g.k === s){ n++; if (u.mg[i] >= 0) a += efValor(u.dg[i]); } }); return n ? Math.round(100 * a / n) : 0; });
  // lo que no tiene pareja pero va pegado a la guía es un repaso (subir y bajar por la misma raya, un piquito): no cuenta como raya de más
  var cerca = M.map(function(p, i){ if (u.me[i] >= 0) return true; for (var j = 0; j < G.length; j++) if (Math.hypot(p.x - G[j].x, p.y - G[j].y) <= EF.REPASO) return true; return false; });
  var lejos = M.map(function(_, i){ return cerca[i] ? 0 : -1; });
  var falta = efTramo(G, u.mg, EF.PASO), sobra = efTramo(M, lejos, EF.PASO), nPre = 0, vPre = 0;
  // la limpieza se mide sin castigar los repasos hechos en el mismo trazo que ya dibujó una parte buena
  M.forEach(function(p, i){ if (u.me[i] >= 0){ nPre++; vPre += efValor(u.de[i]); } else if (!cerca[i]) nPre++; });
  var pre2 = nPre ? vPre / nPre : 0, nota = 100 * ((pre2 + mejor.cob) > 0 ? 2 * pre2 * mejor.cob / (pre2 + mejor.cob) : 0), consejos = [];
  // lo que frena la celebración: que falte o sobre un pedazo entero, por corto que sea frente a toda la letra
  var tope = 100;
  if (falta.largo >= EF.FALTA_MIN){ tope = Math.min(tope, EF.TOPE); consejos.push({tipo: 'falta', segmento: falta.trazo + 1}); }
  if (sobra.largo >= EF.SOBRA_MIN){ tope = Math.min(tope, EF.TOPE); consejos.push({tipo: 'sobra', trazo: sobra.trazo + 1}); }
  porSeg.forEach(function(p, s){ if (p < 100 * EF.SEG_MIN && !consejos.some(function(c){ return c.tipo === 'falta'; })){ tope = Math.min(tope, EF.TOPE); consejos.push({tipo: 'falta', segmento: s + 1}); } });
  et.forEach(function(_, t){   // un trazo entero de más (no un ganchito pegado a un trazo bueno, ni un toque suelto)
    var n = 0, sin = 0; M.forEach(function(p, i){ if (p.k === t){ n++; if (u.me[i] < 0) sin++; } });
    if (n * EF.PASO >= EF.TRAZO_DE_MAS && sin >= 0.6 * n && !consejos.some(function(c){ return c.tipo === 'sobra'; })){ tope = Math.min(tope, EF.TOPE); consejos.push({tipo: 'sobra', trazo: t + 1}); }
  });
  // consejos que no cambian la nota: sentido, orden y levantar el dedo
  var dueno = [], pedazos = G.map(function(){ return 0; });
  et.forEach(function(_, t){
    var cuenta = {}, us = [], n = 0;
    M.forEach(function(p, i){ if (p.k !== t || u.me[i] < 0) return; var g = G[u.me[i]]; cuenta[g.k] = (cuenta[g.k] || 0) + 1; us.push([p.u, g.k, g.u]); });
    var ks = Object.keys(cuenta).map(Number).sort(function(a, b){ return cuenta[b] - cuenta[a]; });
    if (!us.length){ dueno.push(-1); return; }
    var pr = ks[0]; dueno.push(pr);
    var sx = 0, sy = 0, sxy = 0; us.forEach(function(x){ if (x[1] === pr){ n++; sx += x[0]; sy += x[2]; } });
    us.forEach(function(x){ if (x[1] === pr) sxy += (x[0] - sx / n) * (x[2] - sy / n); });
    if (n > 5 && sxy < 0) consejos.push({tipo: 'sentido', segmento: pr + 1});
    var tam = function(s){ return G.filter(function(g){ return g.k === s; }).length; }, grandes = ks.filter(function(s){ return cuenta[s] >= 0.6 * tam(s); });
    if (grandes.length > 1) consejos.push({tipo: 'levanta', segmento: Math.min(grandes[0], grandes[1]) + 1});
  });
  gt.forEach(function(_, s){ var n = dueno.filter(function(d){ return d === s; }).length; if (n > 1 && porSeg[s] >= 60) consejos.push({tipo: 'seguido', segmento: s + 1}); });
  var orden = dueno.filter(function(d, i){ return d >= 0 && dueno.indexOf(d) === i; });
  for (var o = 1; o < orden.length; o++) if (orden[o] < orden[o-1]){ consejos.push({tipo: 'orden', segmento: orden[o] + 1}); break; }
  return {porcentaje: Math.round(Math.min(nota, tope)), forma: Math.round(nota), falta: Math.round(100 * (1 - mejor.cob)), sobra: Math.round(100 * (1 - mejor.pre)), porSegmento: porSeg, consejos: consejos,
          detalle: {giro: Math.round(Math.atan2(mejor.T.b, mejor.T.a) * 180 / Math.PI), ancho: +(mejor.T.sx / mejor.T.sy).toFixed(2), tramoFalta: +falta.largo.toFixed(2), tramoSobra: +sobra.largo.toFixed(2), puntos: [G.length, M.length]}};
}

// -----------------------------------------------------------------------------
// LO QUE USAN LAS PANTALLAS
// -----------------------------------------------------------------------------
const PISTA_NOTA_OK     = 80;    // desde aquí hay celebración (UMBRAL_VICTORIA)
const PISTA_SIN_DIBUJAR = 0.10;  // fracción del ancho: menos que esto es no haber dibujado

function validarPlanaCompleta(segmentosJSON, trazosEstudiante){ return evaluarForma(segmentosJSON, trazosEstudiante); }

function planaSinDibujar(trazosEstudiante, anchoPlana){
  let total = 0;
  (trazosEstudiante || []).forEach(function(t){ total += efLargo(t); });
  return total < anchoPlana * PISTA_SIN_DIBUJAR;
}

// Ninguna pista pide «más cerca de los puntos»: lo que cuenta es la forma.
function pistaParaPlana(segmentosJSON, trazosEstudiante, resultado, anchoPlana){
  const n = Object.keys(segmentosJSON).length;
  function hay(tipo){ return (resultado.consejos || []).some(function(c){ return c.tipo === tipo; }); }
  const levanta = 'Son ' + n + ' trazos: levanta el dedo entre uno y otro.';
  if (resultado.porcentaje >= PISTA_NOTA_OK){          // ya celebró: solo un consejo, si hace falta
    if (hay('sentido')) return 'La forma está bien. Mira las flechas: un trazo va para el otro lado.';
    if (hay('levanta')) return 'La forma está bien. ' + levanta;
    if (hay('orden'))   return 'La forma está bien. La próxima vez empieza por donde dice 1.';
    if (hay('seguido')) return 'La forma está bien. ' + (n === 1 ? 'Es un solo trazo: hazlo sin levantar el dedo.' : 'No levantes el dedo a mitad de un trazo.');
    return '';
  }
  if (hay('levanta')) return levanta;
  if (hay('falta'))   return 'Te faltó un pedazo. Toca «Ver» y compara.';
  if (hay('sobra'))   return 'Hay una raya de más.';
  return (resultado.porcentaje >= 60)
    ? 'Vas bien. Hazla despacio y fíjate en la forma.'
    : 'Toca «Ver» y mira cómo se hace.';
}
