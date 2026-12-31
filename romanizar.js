/* romanizar.js (Claude, 27-dic-2026) — cómo suena el gujarati, escrito para quien lee en español.
   Rubén (27-dic): «que suene natural al estilo español: જ - ll, હ - j, આપવા - apua en lugar de apva». Reglas y ejemplos: _claude/contexto/ROMANIZACION_SENCILLA.md.
   Uso:  Romanizar('હું તમને મદદ કરવા આવીશ.')  →  'Ju tamne madad karua avish.'
         Romanizar.palabra('આપવા')            →  'apua'
   Un punto encima (k̇ ġ ċh ṫ ḋ ḃ) = aspirada, con un soplo de aire: ખ ઘ છ થ ધ ભ; ઠ y ઢ llevan los dos puntos.
   Un punto debajo (ṭ ḍ ṇ ṛ) = la lengua toca el paladar: ટ ઠ ડ ઢ ણ (Rubén, 27-dic). ળ = lʳ: «está entre l y r, no es ninguna de las dos» (Rubén, 12:32); por dentro se trabaja como ḷ y se escribe lʳ al salir (marca). ડ entre vocales: ṛ (અઠવાડિયું aṭuaṛiu).
   Tres pasos: (1) la palabra se parte en sílabas escritas; (2) se decide qué «a» no se pronuncia; (3) cada sonido se escribe según sus vecinos.
   Lo que ninguna regla puede saber (nombres, préstamos, lo que Rubén lee distinto) va en PALABRAS y RAICES. No depende de nada; sirve en el navegador y en Node. */
(function (raiz, crear) { if (typeof module === 'object' && module.exports) module.exports = crear(); else raiz.Romanizar = crear(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CONS = { 'ક': 'k', 'ખ': 'k', 'ગ': 'g', 'ઘ': 'g', 'ઙ': 'n', 'ચ': 'ch', 'છ': 'ch', 'જ': 'll', 'ઝ': 'll', 'ઞ': 'n', 'ટ': 'ṭ', 'ઠ': 'ṭ', 'ડ': 'ḍ', 'ઢ': 'ḍ', 'ણ': 'ṇ', 'ત': 't', 'થ': 't', 'દ': 'd', 'ધ': 'd', 'ન': 'n',
    'પ': 'p', 'ફ': 'f', 'બ': 'b', 'ભ': 'b', 'મ': 'm', 'ય': 'y', 'ર': 'r', 'લ': 'l', 'ળ': 'ḷ', 'વ': 'v', 'શ': 'sh', 'ષ': 'sh', 'સ': 's', 'હ': 'j' };
  var VOC = { 'અ': 'a', 'આ': 'A', 'ઇ': 'i', 'ઈ': 'i', 'ઉ': 'u', 'ઊ': 'u', 'ઋ': 'ru', 'એ': 'e', 'ઍ': 'e', 'ઐ': 'ai', 'ઓ': 'o', 'ઑ': 'o', 'ઔ': 'au' };   // A = આ (nunca se calla); a = la que puede callarse
  var MATRA = { 'ા': 'A', 'િ': 'i', 'ી': 'i', 'ુ': 'u', 'ૂ': 'u', 'ૃ': 'ru', 'ૄ': 'ru', 'ે': 'e', 'ૅ': 'e', 'ૈ': 'ai', 'ો': 'o', 'ૉ': 'o', 'ૌ': 'au' };
  var NUM = '૦૧૨૩૪૫૬૭૮૯', SONORA = { y: 1, r: 1, l: 1, v: 1, m: 1, n: 1, 'ḷ': 1, 'ṇ': 1 }, LETRA = 'a-zA-ZāĀṭḍṇḷṛṬḌṆḶṚⁿġċṫḋḃĠĊṪḊḂ\u0307';
  /* Un punto encima = aspirada: sale con un soplo de aire (Rubén, 27-dic: «una marca para los aspirados arriba, ya que quitaremos la h») */
  var SOPLO = { k: 'k\u0307', g: 'ġ', ch: 'ċh', ll: 'l\u0307l', t: 'ṫ', 'ṭ': 'ṭ\u0307', d: 'ḋ', 'ḍ': 'ḍ\u0307', b: 'ḃ' }, ASPIRADA = /[ખઘછઝથઠધઢભ]/;

  /* Palabras enteras que no siguen las reglas (la clave, en gujarati). Con mayúscula: nombres propios. */
  var PALABRAS = { 'રોડ': 'roḍ', 'કોડ': 'koḍ', 'મૂડ': 'muḍ', 'સ્પીડ': 'spiḍ', 'બ્રેડ': 'breḍ', 'રેડી': 'reḍi', 'બીઝી': 'bisi', 'બિઝી': 'bisi', 'સીમા': 'Simā', 'સીમાએ': 'Simāe', 'સીમાને': 'Simāne', 'સીમાની': 'Simāni', 'સીમાનો': 'Simāno', 'સીમાના': 'Simānā', 'સીમાનું': 'Simānu' };
  /* Comienzos de palabra que se leen siempre igual; lo que sigue (casos, plurales) pasa por las reglas. */
  var RAICES = { 'આપણ': 'āparⁿ', 'હૃદય': 'jradai', 'અઠવાડ': 'aṭ̇uāṛ', 'મેગેઝીન': 'meguesin', 'મેગેઝિન': 'meguesin', 'મૅગેઝિન': 'meguesin', 'મૅગેઝીન': 'meguesin', 'બાબત': 'bābat', 'યાજક': 'yāllak', 'હળીમળી': 'jaḷimaḷi', 'ફિલ્મ': 'film', 'પ્રાર્થના': 'prārṫnā', 'હંમેશ': 'jamesh', 'વીડિયો': 'viḍio', 'વિડિયો': 'viḍio', 'વિડીયો': 'viḍio', 'મીડિયા': 'miḍiā', 'રેડિયો': 'reḍio', 'ઑડિયો': 'oḍio', 'ઓડિયો': 'oḍio', 'એપિસોડ': 'episoḍ', 'અપલોડ': 'aploḍ', 'ડાઉનલોડ': 'ḍāunloḍ', 'મોડેલ': 'moḍel', 'ગાઇડ': 'gāiḍ', 'કેનેડા': 'Keneḍā', 'ડેવિડ': 'Ḍeviḍ', 'કંબોડિયા': 'Kamboḍiā', 'કોન્ફિડન્સ': 'konfiḍans', 'બ્રૉડકાસ્ટ': 'broḍkāsṭ', 'એડવર્ડ': 'Eḍvarḍ', 'પ્રકટ': 'prakaṭ', 'પ્રકટીકરણ': 'Prakaṭikaraṇ',
    'શાસ્ત્રવચન': 'shāstravachan', 'અંતઃકરણ': 'antakaraṇ', 'કુટુંબીજન': 'kuṭumbillan', 'ઇન્ટરનેટ': 'inṭerneṭ', 'ચિહ્ન': 'chinj', 'ટેલિવિઝન': 'ṭelevisan', 'ઝૂમ': 'sum', 'ખુશખબર': 'k̇ushk̇abar', 'માર્ગદર્શન': 'mārgdarshan', 'માર્ગદર્શિકા': 'mārgdarshikā', 'પર્યાવરણ': 'pariāvaraṇ',
    'ડાયરી': 'ḍāiri', 'ઝાયન્સ': 'sāians', 'વૉચટાવર': 'Vochṭāvar', 'ડિટેક્ટર': 'ḍiṭekṭar', 'ગુજરાત': 'Gullarāt',
    'યહોવા': 'Yajovā', 'ઈસુ': 'Isu', 'ઇસુ': 'Isu', 'ખ્રિસ્ત': 'K̇rist', 'બાઇબલ': 'Bāibal', 'બાઈબલ': 'Bāibal', 'ઇઝરાયેલ': 'Isrāel', 'ઇઝરાએલ': 'Isrāel', 'ઇજિપ્ત': 'Illipt', 'મૂસા': 'Musā', 'હારુન': 'Jārun', 'દાઉદ': 'Dāud', 'દાઊદ': 'Dāud', 'પાઉલ': 'Pāul', 'પાઊલ': 'Pāul',
    'પિતર': 'Pitar', 'પીતર': 'Pitar', 'યોહાન': 'Yojān', 'માથ્થી': 'Māṫi', 'મરિયમ': 'Mariam', 'દાનિયેલ': 'Dāniel', 'નુહ': 'Nuj', 'ઇબ્રાહિમ': 'Ibrājim', 'યરૂશાલેમ': 'Yarushālem', 'યર્મિયા': 'Yarmiā', 'યશાયા': 'Yashāiā', 'સુલેમાન': 'Sulemān', 'શેતાન': 'Shetān',
    'યૂસફ': 'Yusaf', 'યુસફ': 'Yusaf', 'યાકૂબ': 'Yākub', 'ઇસહાક': 'Isjāk', 'રિબકા': 'Ribkā', 'શમૂએલ': 'Shamuel', 'આદમ': 'Ādam', 'અયૂબ': 'Aiub', 'ઝખાર્યા': 'Sak̇āriā', 'હઝકિયેલ': 'Jaskiel', 'હઝકિયા': 'Jaskiā', 'યિફતા': 'Yiftā', 'બાબેલોન': 'Bābelon', 'બાબિલોન': 'Bābilon',
    'કનાન': 'Kanān', 'યહોશુઆ': 'Yajoshuā', 'યહોશાફાટ': 'Yajoshāfāṭ', 'યોનાથાન': 'Yonāṫān', 'યૂના': 'Yunā', 'એલિયા': 'Eliā', 'એસ્તેર': 'Ester', 'નહેમ્યા': 'Najemiā', 'સારાહ': 'Sārā', 'ગાલીલ': 'Gālil', 'રોમ': 'Rom', 'સદોમ': 'Sadom', 'લૂક': 'Luk', 'માર્ક': 'Mārk',
    'લાજરસ': 'Lāsaras', 'મારથા': 'Mārṫā', 'માર્થા': 'Mārṫā', 'ગેહઝી': 'Guejasi', 'મીખાહ': 'Mik̇ā', 'યહૂદા': 'Yajudā', 'સીમાબેન': 'Simāben', 'મનિષા': 'Manishā', 'મનીષા': 'Manishā', 'પરેશ': 'Paresh', 'રોહન': 'Rojan', 'રોશની': 'Roshni', 'રુબેન': 'Ruben', 'વીણા': 'Viṇā', 'વીના': 'Vinā', 'શ્રીયા': 'Shriyā', 'શ્રિયા': 'Shriyā',
    'ભરતભાઈ': 'Ḃaratḃāi', 'હેતલ': 'Jetal', 'કિરણભાઈ': 'Kiraṇḃāi', 'રૂબેન': 'Ruben', 'પ્રીતિ': 'Priti', 'લતા': 'Latā', 'ટોની': 'Ṭoni', 'રાહુલ': 'Rājul', 'ઇશિતા': 'Ishitā', 'સુરત': 'Surat', 'મુંબઈ': 'Mumbai', 'અમદાવાદ': 'Amdāvād', 'જામનગર': 'Llāmnagar', 'વડોદરા': 'Vaḍodarā', 'રાજકોટ': 'Rāchkoṭ', 'ભારત': 'Ḃārat', 'પનામા': 'Panāmā' };
  /* Palabras compuestas: cada parte se lee por su lado (સ્પષ્ટપણે spashtpane) */
  var COLAS = /^(.{2,}?)(પણે|પણું|પણી|પૂર્વક|પૂર્ણ|ભાઈ|બેન|બહેન|કરણ)((?:ન[ોીુંાાંે]+|થી|માં.*|એ|ઓ.*|[ોા])?)$/;

  /* 1 · sílabas escritas: { c: [consonantes], v: vocal o '' (virama), n: anusvara, ini: empieza con vocal } */
  function silabas(w) {
    var S = [], i = 0, x;
    while (i < w.length) {
      var ch = w[i];
      if (CONS[ch]) {
        x = { c: [], v: 'a', n: false };
        for (;;) {
          var l = w[i]; i++; if (w[i] === '઼') i++;
          x.c.push(l);
          if (w[i] === '્' && CONS[w[i + 1]]) { i++; continue; }
          break;
        }
        if (w[i] === '્') { x.v = ''; i++; } else if (MATRA[w[i]]) { x.v = MATRA[w[i]]; i++; }
        S.push(x);
      } else if (VOC[ch]) { S.push(x = { c: [], v: VOC[ch], n: false }); i++; }
      else if (MATRA[ch]) { S.push(x = { c: [], v: MATRA[ch], n: false }); i++; }              // terminación suelta: -ીને ine
      else { i++; if ((ch === 'ં' || ch === 'ઁ') && x) x.n = true; continue; }   // ઃ y lo demás no suenan
      while (w[i] === 'ં' || w[i] === 'ઁ' || w[i] === 'ઃ') { if (w[i] !== 'ઃ') x.n = true; i++; }
    }
    return S;
  }
  function doble(c) { return c.length === 2 && CONS[c[0]] === CONS[c[1]]; }                 // ક્ક, ચ્છ, દ્ધ: suenan como una
  function sola(c) { return c.length === 1 || doble(c); }

  /* 2 · la «a» que no se pronuncia, de derecha a izquierda */
  var TRAS_NASAL = /^(વ(ું|ી|ો|ા.*)|ત(ું|ા|ી|ો|ાં)|માં.*|ને|ન(ો|ી|ું|ા|ાં)|થી|જો|ડ(ું|ી|ો|ા).*)$/;
  var CASO = /^(ન(ો|ી|ું|ા|ાં|ે)|થી|માં.*)$/;                                               // lo que se pega a un nombre: વર્ષથી varshti, પાર્કમાં parkma
  function ultima(c) { return c[c.length - 1]; }
  /* Dos oclusivas distintas (ક્ત, બ્દ) necesitan su «a» para soltarse: ફક્ત fakta (Rubén, 27-dic, 17:06), શબ્દ shabda, ભક્ત ḃakta; se oye en las grabaciones.
     No tras s, sh o r (દોસ્ત dost, lo aprobó él; વર્ષ varsh) ni en préstamos con ટ o ડ (કોન્ટેક્ટ kontekṭ). */
  function sueltan(c) { return !doble(c) && /[કખગઘચછજઝટઠડઢતથદધપબભ]્?[કખગઘચછજઝતથદધપબભ]$/.test(c.join('')); }
  function muda(c) { return sola(c) || !SONORA[CONS[ultima(c)]] && !sueltan(c); }           // ¿se calla su «a» al final de palabra?
  function callar(S, w) {
    var n = S.length, i, s, ant, sig;
    S.forEach(function (x) { x.v0 = x.v; });                                                // la vocal escrita, antes de callar nada
    for (i = n - 1; i > 0; i--) {
      s = S[i]; if (s.v !== 'a' || !s.c.length || s.n) continue;
      ant = S[i - 1]; sig = S[i + 1];
      if (!sig) {                                                                           // la última: se calla, salvo ધર્મ darma, શક્ય shakia
        if (muda(s.c)) s.v = '';
        continue;
      }
      if (!sig.v || !sig.c.length || !ant.v) continue;                                      // sin apoyo a un lado: se dice
      var fin = CASO.test(resto(w, S, i + 1));
      if (fin && !sola(s.c) && muda(s.c)) { s.v = ''; continue; }                           // વર્ષથી varshti; pero ધર્મની darmani
      if (!sola(s.c) || !sola(sig.c) || doble(sig.c) && sig.c[1] !== 'ઠ') continue;                                             // junto a un grupo (નમસ્તે, ધર્મની): se dice
      if (s.c[0] === 'હ' && !fin || sig.c[0] === 'ય' && i + 1 === n - 1 || s.c[0] === 'ય' && ant.v === 'i') continue;   // નહતી najati, સમયે samaie, નિયમિત niamit
      if (sig.c[0] === 'ક' && sig.c.length === 1 && sig.v === 'o' && ant.v !== 'a') continue;    // el plural de los nombres en -ક guarda su «a»: બાળકો bāṛako, યાજકો yāllako
      if (/[ચછજઝ]/.test(s.c[0]) && /[શસ]/.test(sig.c[0])) continue;                          // વાંચશો vanchasho, સમજશે samllashe
      if (ant.n && !TRAS_NASAL.test(resto(w, S, i + 1))) continue;                          // મૂંઝવણ munllavan, વાંચશો vanchasho; pero વાંચવું vanchvu
      s.v = '';
    }
    return S;
  }
  function resto(w, S, k) { var t = 0, i; for (i = 0; i < k; i++) t += S[i].largo || 0; return w.slice(t); }
  function medir(S, w) {   // cuántas letras ocupa cada sílaba, para saber qué terminación sigue
    var i = 0, k; for (k = 0; k < S.length; k++) { var a = i; i++; while (i < w.length && !(VOC[w[i]] || (CONS[w[i]] && w[i - 1] !== '્'))) i++; S[k].largo = i - a; } return S;
  }

  /* La વ entre una consonante y «a» (કરવા, આપવા, અઠવાડિયું): ¿v o u?  Lo marcó Rubén con 19 palabras y con las oraciones 1 a 18 (27-dic).
     siempre v       tras r, l, ḷ, ṛ, ṇ (karvā, bolvā, maḷvā, pāṛvā, llāṇvā), t, ṭ (llitvā, uṭvā), ll (samachvā) y ng (māngvā)
     siempre u       tras p, b, f (āpuāmā), tras nch (vānchuāmā) y en las conjuntivas escritas (વિશ્વ vishua, સ્વર્ગ suarg)
     las dos         tras m, n, g, s, ch, d, ḍ: llamvā o llamuā, chaḍvā o chaḍuā, bagvān o baguān (en el habla rápida, u); tras k, rākuā o rākvā */
  function trasCons(a, antes, junta, rapido) {
    var x = a.x, nasal = !!antes && antes.x === 'N';
    if (/^[vNrlyḷṛṇ]$/.test(x)) return 'v';
    if (junta || /^[pbf]$/.test(x)) return 'u';
    if (/^[tṭ]$/.test(x) || x === 'll' || x === 'g' && nasal) return 'v';
    if (x === 'ch' && nasal) return 'u';
    var v = x === 'k' ? 'u' : 'v'; if (rapido === 'otra') { escribir.dos = true; return v === 'u' ? 'v' : 'u'; }
    return rapido ? 'u' : v;
  }

  /* El habla rápida, con lo que Rubén aceptó y rechazó en las 50 oraciones (27-dic). Al principio de la palabra la હ y la વ nunca se omiten.
     હ  «a» corta + હે → e: bajen → ben, rajevāno → revāno, kajevāṫi → kevāṫi (no en સહેલો); કહ્યું kaiu; નહિ nai, બહુ bau, સહન saan.  En las demás se queda: rajio, saji, chāje
     ય  consonante sin vocal abierta y ય: gaiā → guiā, ṫaio → ṫio, daiā → diā
     વ  la de llamvā → llamuā (trasCons) y la de કરવામાં → karāmā, કરવાનું → karānu
     વ  muda (Rubén, 31-dic, 14:47): tras una consonante sin vocal, «en muchas palabras la v es muda y la vocal se le asigna a la consonante anterior»: યાદ રાખવું rāk̇vu → rāk̇u.
        No en todas: solo en las que él oyó (VA_MUDA; el comienzo hasta la વ). Se pillan cada lunes en las palabras del tip, con va_muda.js; las que dijo que no, en VA_SUENA. */
  var VA_MUDA = ['રાખવ'], VA_SUENA = ['કરવ', 'પાડવ', 'કાઢવ', 'મળવ', 'વાંચવ'];   // «Esas 5 no las cambies» (Rubén, 31-dic, 14:56)
  function vaMuda(w) { return VA_MUDA.some(function (k) { return w.indexOf(k) === 0 && /^(ું|ુ|ો|ી)$/.test(w.slice(k.length)); }); }
  function acelerar(P, w) {
    var Q = P.slice(), i;
    for (i = 1; i < Q.length; i++) {
      var a = Q[i - 1], p = Q[i], b = Q[i + 1];
      if (p.x === 'j' && p.o === 'હ') {
        if (!b || a.t !== 'v' || a.x !== 'a' || a.larga) continue;
        if (b.x === 'e' && !/^સહેલ/.test(w)) { Q.splice(i - 1, 2); i--; }
        else if (/^(કહ|નહ[િી]|બહુ|સહન)/.test(w) && !b.larga) { Q.splice(i, 1); if (Q[i].x === 'y') i++; i--; }
      } else if (p.x === 'y' && a.t === 'v' && a.x === 'a' && !a.larga && i > 1 && Q[i - 2].t === 'c' && b && b.t === 'v' && (b.x !== 'a' || b.larga)) { Q.splice(i - 1, 1); i--; }
      else if (p.x === 'v' && a.x === 'r' && b && b.larga && i + 2 < Q.length && /^કરવા/.test(w)) { Q.splice(i, 1); i--; }
      else if (p.x === 'v' && a.t === 'c' && b && b.t === 'v' && vaMuda(w)) { Q.splice(i, 1); i--; }
    }
    return Q;
  }

  /* 3 · cada sonido, según sus vecinos.  rapido = true: como se dice en el habla rápida */
  function escribir(S, w, rapido) {
    var P = [], i, k;                                                                       // P: lista plana de letras {t:'c'|'v', x, o}
    S.forEach(function (s, i) {
      var c = s.c.slice(), flap = c.length === 1 && c[0] === 'ડ' && i && S[i - 1].v0 && !S[i - 1].n && !(S[i - 1].v === '' && ultima(S[i - 1].c) === 'ર');      // ડ entre vocales suena casi r (Rubén, 27-dic): અઠવાડિયું aṭuaṛiu, ગાડી gaṛi; no al principio (ડર ḍar), ni tras nasal (ઠંડું ṭanḍu), ni doble (અડ્ડો aḍo), ni tras r (ઓરડો orḍo)
      if (doble(c)) c = [c[1]];

      if (c.join('') === 'જઞ') P.push({ t: 'c', x: 'g' }, { t: 'c', x: 'n' });
      else for (k = 0; k < c.length; k++) if (!(k && CONS[c[k]] === CONS[c[k - 1]])) P.push({ t: 'c', x: flap ? 'ṛ' : CONS[c[k]], o: c[k], j: k > 0, h: ASPIRADA.test(c[k]) });
      if (s.v) (s.v === 'ai' || s.v === 'au' ? s.v.split('') : s.v === 'ru' ? ['ru'] : [s.v === 'A' ? 'a' : s.v]).forEach(function (v) { P.push({ t: 'v', x: v, larga: s.v === 'A' }); });
      if (s.n && S[i + 1] && S[i + 1].c.length && (S[i + 1].c[0] !== 'ય' || s.v === 'a') && !(s.v === 'A' && /^(ન[ોીુાે]?ં?|પાળક.*)$/.test(resto(w, S, i + 1)))) P.push({ t: 'c', x: 'N' });   // ઘેટાંને ġueṭāne: la ં del plural no suena antes de -ને, -ની…
    });
    if (rapido === true) P = acelerar(P, w);
    var r = '';
    for (i = 0; i < P.length; i++) {
      var p = P[i], a = P[i - 1], b = P[i + 1], x = p.x;
      if (p.t === 'v') {
        if (x === 'ru' && a && a.t === 'v') x = 'ru';
        r += p.larga ? 'ā' : x; continue;                                                        // la «a» abierta, આ y ા, lleva raya: savāre, Yajovā (Rubén, 27-dic)
      }
      if (x === 'N') { r += b && /^[pb]$/.test(b.x) ? 'm' : 'n'; continue; }                             // સંબંધ samband; હિંમત jinmat, સંમેલન sanmelan (Rubén, 27-dic)
      if (x === 'y') {
        if (!a) { r += 'y'; continue; }
        if (!b || b.t === 'c') { r += b || a.t === 'c' || a.x !== 'o' ? 'i' : 'y'; continue; }   // સમય samai, થાય ṫāi, ક્યારેય kiārei (Rubén, 27-dic); pero હોય joy
        if (a.t === 'v' && a.x === 'i') continue;                                           // દુનિયા dunia
        r += b.x === 'i' ? '' : 'i'; continue;                                              // કર્યા karia, ગયું gaiu
      }
      if (x === 'v') {
        if (!a) { r += 'v'; continue; }
        if (!b || b.t === 'c') { r += (!b || b.x !== 'y') && a.x === 'a' ? 'u' : 'v'; continue; }   // આવજો aullo, તાવ tau; pero આવ્યા avia, દિવસે divse
        if (a.t === 'c' && b.x === 'a') { r += trasCons(a, P[i - 2], p.j, rapido); continue; }
        r += p.j && /^(s|sh)$/.test(a.x) ? 'u' : 'v'; continue;                              // સ્વીકારે suikāre; pero પૃથ્વી pruṫvi
      }
      if (x === 'j' && !b && a && a.larga && P.filter(function (l) { return l.t === 'v'; }).length > 1) continue;   // સલાહ salā; pero રાહ rāj, નુહ nuj
      if (x === 'll') { r += !b || (b.t === 'c' && b.x !== 'y' && !(b.x === 'v' && b.j)) ? 'ch' : p.h ? SOPLO.ll : 'll'; continue; }   // સમાજ samach
      if (x === 'g' && b && (b.x === 'e' || b.x === 'i' || b.x === 'y')) { r += (p.h ? 'ġ' : 'g') + 'u'; continue; }   // લાગે lague, લાગ્યું laguiu
      if (x === 'ṇ' && a && b && b.t === 'v' && a.t === 'c' && /^[pbkgtdsj]$/.test(a.x)) { r += 'rⁿ'; continue; }   // ણ pegada a otra consonante: rⁿ (Rubén, 27-dic: આપણે āprⁿe)
      if (x === 'l' && a && a.x === 'l') continue;                                          // «ll» es જ: aquí nunca se escribe por casualidad
      r += p.h ? SOPLO[x] : x;
    }
    return r.normalize('NFC');
  }

  function limpia(w) { return w.replace(/[\u200b-\u200d\ufeff]/g, '').normalize('NFC'); }
  var RAPIDO = false, FIJAS_RAPIDAS = { 'મહત્ત્વ': 'mata', 'બહાર': 'bājar' };                                 // comienzos que en el habla rápida cambian más: મહત્ત્વનું matanu
  function reglas(w) { return escribir(callar(medir(silabas(w), w), w), w, RAPIDO); }
  function rapida(w) {                                                                      // la palabra en el habla rápida, o '' si suena igual
    w = limpia(w); var lenta = palabra(w), r; RAPIDO = true;
    try { r = palabra(w); for (var k in FIJAS_RAPIDAS) if (w.indexOf(k) === 0) r = unir(FIJAS_RAPIDAS[k], k, w.slice(k.length)); } finally { RAPIDO = false; }
    return r !== lenta ? r : '';
  }
  function otra(w) {                                                                        // la otra manera de decir la વ, si las dos están bien: બનવા banvā o banuā
    w = limpia(w); var lenta = palabra(w), r; RAPIDO = 'otra'; escribir.dos = false; try { r = palabra(w); } finally { RAPIDO = false; } return escribir.dos && r !== lenta ? r : '';
  }
  /* Dos palabras que se juntan (Rubén, 27-dic): કરી હતી ~ કરી’તી, કરતા હતા ~ કરતા’તા, «y así sucesivamente».
     Cuando la de antes termina igual que હતો · હતી · હતું · હતા, su હ se come: kari’ti, kartā’tā, guiā’tā, kaiu’tu. */
  var TERMINA = [[/ો$/, 'તો', 'o'], [/(ી|ઈ|ઇ)$/, 'તી', 'i'], [/(ું|ઉં)$/, 'તું', 'u'], [/ાં?$/, 'તાં?', 'ā']];
  function juntas(a, b) {                                                                   // la segunda ya junta (’ti) o '' si esas dos no se juntan
    a = limpia(a); b = limpia(b); for (var i = 0; i < 4; i++) if (TERMINA[i][0].test(a) && new RegExp('^હ' + TERMINA[i][1] + '$').test(b)) return '’t' + TERMINA[i][2]; return '';
  }
  function rapidas(t) {                                                                     // lo que cambia en una oración: [[lenta, rápida], …]
    var L = [], ya = {}, W = String(t || '').normalize('NFC').match(/[\u0a80-\u0ae3\u200c\u200d]+|[^\u0a80-\u0ae3\u200c\u200d]+/g) || [], i;
    function pon(a, b) { if (b && !ya[b]) { ya[b] = 1; L.push([a, b]); } }
    for (i = 0; i < W.length; i++) if (/[\u0a85-\u0ab9]/.test(W[i])) {
      var q = W[i + 1] === ' ' && W[i + 2] ? juntas(W[i], W[i + 2]) : '', m = palabra(W[i]), r = rapida(W[i]);
      if (q) { pon(m + ' ' + palabra(W[i + 2]), (r || m) + q); i += 2; } else pon(m, r);
    }
    return L;
  }
  function palabra(w) {
    w = limpia(w); if (PALABRAS[w] !== undefined) return PALABRAS[w];
    for (var k = w.length; k > 1; k--) { var ini = w.slice(0, k); if (RAICES[ini] !== undefined) return k === w.length ? RAICES[ini] : unir(RAICES[ini], ini, w.slice(k)); }
    var q = COLAS.exec(w); if (q && !/^[ા-ૌ્]/.test(q[2]) && w !== q[2]) return reglas(q[1]) + reglas(q[2] + q[3]);
    return reglas(w);
  }
  /* raíz ya leída + terminación: la terminación se lee como si siguiera a una vocal */
  function unir(leida, ini, fin) {
    if (ini === 'આપણ' && /^[ા-ૌ]/.test(fin)) return 'āprⁿ' + reglas('મ' + fin).slice(1);   // આપણે āprⁿe, pero આપણને āparⁿne
    var p = /^[ા-ૌ]/.test(fin) ? ini.slice(-1) : ''; if (!p) return leida + reglas('મા' + fin).slice(2);
    return leida.replace(new RegExp('(ċh|l\u0307l|ch|ll|sh|rⁿ|[' + LETRA.replace('\\u0307', '') + ']\u0307?)$'), '') + reglas('મા' + p + fin).slice(2);
  }
  function marca(t) { return t.replace(/ḷ/g, 'lʳ').replace(/Ḷ/g, 'Lʳ'); }                                       // ળ: ni l ni r
  function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  function frase(t) {
    var r = '', nueva = true;
    String(t == null ? '' : t).normalize('NFC').replace(/[\u0a80-\u0ae3\u0af9-\u0aff\u200c\u200d]+|[૦-૯]+|[^\u0a80-\u0aff\u200c\u200d]+/g, function (m) {
      if (/^[૦-૯]/.test(m)) { r += m.replace(/./g, function (d) { return NUM.indexOf(d); }); nueva = false; return ''; }
      if (/[\u0a80-\u0aff]/.test(m)) {
        if (m === 'જ' && new RegExp('[' + LETRA + '] $').test(r)) {                                             // «જ» suelta: ch pegada (બહુ જ bajuch, વાત જ vatach, હોય જ joich)
          r = r.slice(0, -1); r = /y$/.test(r) ? r.slice(0, -1) + 'ich' : r + (/[aeiouā]$/.test(r) ? 'ch' : 'ach'); return '';
        }
        var x = palabra(m); r += nueva ? mayus(x) : x; nueva = false; return '';
      }
      r += m; if (/[.?!।]["'»”’)]*\s|\n|^\s*[«"“‘(]*$/.test(m) && (/[.?!।\n]/.test(m) || !new RegExp('[' + LETRA + ']').test(r))) nueva = true; else if (/[a-z0-9]/i.test(m)) nueva = false;
      return '';
    });
    return marca(r.replace(/।/g, '.'));
  }
  /* Una letra, una sílaba o una unión sola, como se lee en las pantallas de letras: હ ja, છ ċha, કા kā (30-dic-2026, Rubén: «que quede igual al resto del curso») */
  frase.letra = function (g) { return frase(g).replace(/[.]$/, '').toLowerCase(); };
  frase.palabra = function (w) { return marca(palabra(w)); }; frase.otra = function (w) { return marca(otra(w)); }; frase.rapida = function (w) { return marca(rapida(w)); }; frase.rapidas = function (t) { return rapidas(t).map(function (p) { return p.map(marca); }); }; frase.juntas = juntas; frase.reglas = function (w) { return marca(reglas(limpia(w))); }; frase.PALABRAS = PALABRAS; frase.VA_MUDA = VA_MUDA; frase.VA_SUENA = VA_SUENA; frase.RAICES = RAICES; frase.version = 1;
  return frase;
});
