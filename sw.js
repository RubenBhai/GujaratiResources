// sw.js — Service Worker de "Piensa en Gujarati"
//
// TRES cachés con propósitos distintos (más la de PRECARGA, pasajera: ver precargar):
//  1. ESTRUCTURAL (piensa-en-gujarati-vN): HTML, JS, CSS, JSON vistos en línea.
//     Red primero. Se versiona: al subir VERSION, se borra la vieja y todos
//     reciben el código nuevo.
//  2. MEDIOS (gujarati-media): audios e imágenes descargados por el usuario
//     para uso sin internet. Caché primero. NUNCA se borra al versionar,
//     para que lo que el usuario bajó para offline no se pierda en cada update.
//     El control de versión de cada archivo lo hace el loader con "?v=".
//  3. MOTOR (gujarati-motor): el motor completo que baja main_loader.js.
//     Tampoco se borra al versionar: main_loader lo mantiene al día.

const CACHE_VERSION = 'v104';
const CACHE_ESTRUCTURAL = 'piensa-en-gujarati-' + CACHE_VERSION;
const CACHE_MEDIOS = 'gujarati-media';   // audios/imágenes descargados, estable
const CACHE_MOTOR  = 'gujarati-motor';   // motor completo (main_loader.js), estable
const CONSERVAR    = [CACHE_ESTRUCTURAL, CACHE_MEDIOS, CACHE_MOTOR];
// Precarga en línea (ver precargar): lo que la app baja por adelantado para la
// pantalla siguiente. NO está en CONSERVAR a propósito: cada versión nueva la
// borra, así nunca se sirve una imagen o un audio que se cambió al publicar.
const CACHE_PRECARGA = 'gujarati-precarga';
const PRECARGA_MAX   = 60;   // archivos (unos 9 MB como mucho); se van los más viejos


self.addEventListener('install', function (event) {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (nombres) {
      return Promise.all(
        nombres
          // Borra todo lo que NO sea la estructural actual, la de medios ni la del motor.
          .filter(function (n) { return CONSERVAR.indexOf(n) === -1; })
          .map(function (n) { return caches.delete(n); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

// ¿Es un recurso multimedia de la lección? (audio o imagen del repositorio)
function esMultimedia(url) {
  // Mismo origen que sirve la app (portable: piensaengujarati.com o *.github.io),
  // y bajo una carpeta de medios. Detecta por CARPETA, no por dominio ni extensión,
  // así cubre .mp3/.jpg/.png y también .mp4 futuros sin enumerar extensiones.
  if (url.origin !== self.location.origin) return false;
  var p = url.pathname;
  return p.indexOf('/audios/')   !== -1 ||
         p.indexOf('/imagenes/') !== -1 ||
         p.indexOf('/videos/')   !== -1 ||
         p.indexOf('/audio/')    !== -1 ||   // curso de frases (data/frases/*.json)
         p.indexOf('/img/')      !== -1;
}

// iOS Safari pide audio/vídeo con "Range: bytes=..." y solo reproduce si
// recibe un 206. La caché guarda el archivo entero (200): aquí se recorta
// al rango pedido. Sin cabecera Range se devuelve tal cual.
function conRango(req, resp) {
  var range = req.headers.get('range');
  if (!range || resp.status !== 200) return Promise.resolve(resp);
  // blob() y no arrayBuffer(): blob.slice() no copia el archivo entero al heap
  // del SW (iOS lo mata si se pasa de memoria; Safari pide muchos rangos por audio).
  return resp.blob().then(function (buf) {
    var total = buf.size;
    var m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    var h = new Headers(resp.headers);
    h.set('Accept-Ranges', 'bytes');
    if (!m || (m[1] === '' && m[2] === '')) {
      // Multi-rango o malformado: se entrega entero.
      return new Response(buf, { status: 200, statusText: 'OK', headers: h });
    }
    var ini, fin;
    if (m[1] === '') {                       // "bytes=-500": los últimos 500
      ini = Math.max(0, total - Number(m[2]));
      fin = total - 1;
    } else {
      ini = Number(m[1]);
      fin = (m[2] === '') ? total - 1 : Math.min(Number(m[2]), total - 1);
    }
    if (ini >= total || ini > fin) {
      return new Response(null, {
        status: 416, statusText: 'Range Not Satisfiable',
        headers: { 'Content-Range': 'bytes */' + total }
      });
    }
    h.set('Content-Range', 'bytes ' + ini + '-' + fin + '/' + total);
    h.set('Content-Length', String(fin - ini + 1));
    return new Response(buf.slice(ini, fin + 1), { status: 206, statusText: 'Partial Content', headers: h });
  });
}

// Descarga VIGILADA de un medio en línea (sin "Range": imágenes, descargas del loader).
// Si la conexión se traba a mitad (pasa TRABADA_MS sin llegar nada), el teléfono
// esperaría sin fin y mostraría media imagen. Aquí se corta lo trabado y se pide
// de nuevo SOLO lo que falta ("Range" + "If-Range", para no mezclar dos versiones
// del archivo), hasta REINTENTOS veces: lo mismo que hace el usuario al retroceder
// y volver, pero solo. El último intento ya no se vigila (espera como antes).
// Todo va en flujo (sin juntar el archivo en memoria). "listo" avisa al fetch
// cuando la descarga terminó, falló o la página ya no la quiere.
var TRABADA_MS = 4000;
var REINTENTOS = 3;

function conPlazo(promesa, ms, alVencer) {
  return new Promise(function (ok, mal) {
    var reloj = setTimeout(function () { alVencer(); mal(new Error('trabada')); }, ms);
    promesa.then(function (v) { clearTimeout(reloj); ok(v); },
                 function (e) { clearTimeout(reloj); mal(e); });
  });
}

// Lector que descarta los primeros n bytes (cuando el servidor ignora "Range"
// y manda el archivo entero: lo ya entregado no se repite).
function saltarBytes(lector, n) {
  return {
    read: function leer() {
      return lector.read().then(function (r) {
        if (r.done || n <= 0) return r;
        if (r.value.byteLength <= n) { n -= r.value.byteLength; return leer(); }
        var resto = r.value.subarray(n); n = 0;
        return { done: false, value: resto };
      });
    }
  };
}

function traerVigilado(req, listo) {
  var url = req.url;
  var recibidos = 0, total = 0, intentos = 0, validador = null;
  var lector = null, ctl = null, cancelado = false;

  function cortar() { try { ctl && ctl.abort(); } catch (e) {} }
  if (req.signal) req.signal.addEventListener('abort', function () { cancelado = true; cortar(); listo(); });

  function definitivo(msg) { var e = new Error(msg); e.definitivo = true; return e; }

  function abrir() {
    var c = ctl = new AbortController();
    var h = {};
    if (recibidos > 0) { h['Range'] = 'bytes=' + recibidos + '-'; if (validador) h['If-Range'] = validador; }
    // El primer pedido respeta el modo de caché de la página (las descargas
    // del loader piden 'reload'); los reintentos van siempre a la red.
    var modo = intentos ? 'no-store' : (req.cache === 'only-if-cached' ? 'default' : req.cache);
    var p = fetch(url, { headers: h, signal: c.signal, credentials: 'same-origin', cache: modo });
    return intentos < REINTENTOS ? conPlazo(p, TRABADA_MS, function () { c.abort(); }) : p;
  }

  // La primera petición: si se traba antes de que llegue la respuesta, se repite.
  function primera() {
    return abrir().catch(function (e) {
      if (cancelado || intentos >= REINTENTOS) throw e;
      intentos++;
      return primera();
    });
  }

  // A mitad del archivo: corta lo trabado y pide desde el byte que falta.
  function reanudar() {
    intentos++;
    cortar();
    return abrir().then(function (r) {
      if (r.status === 206 && r.body) {
        var m = /^bytes (\d+)-/.exec(r.headers.get('Content-Range') || '');
        if (!m || Number(m[1]) !== recibidos) throw definitivo('rango distinto');
        lector = r.body.getReader();
        return;
      }
      if (r.status === 200 && r.body) {
        var v = r.headers.get('ETag') || r.headers.get('Last-Modified');
        if (v !== validador) throw definitivo('el archivo cambió');   // no se mezclan versiones
        lector = saltarBytes(r.body.getReader(), recibidos);
        return;
      }
      throw new Error('estado ' + r.status);
    }).catch(function (e) {
      if (cancelado || e.definitivo || intentos >= REINTENTOS) throw e;
      return reanudar();
    });
  }

  function leerUno() {
    var c = ctl;
    var p = lector.read();
    if (intentos < REINTENTOS) p = conPlazo(p, TRABADA_MS, function () { c.abort(); });
    return p.then(function (r) {
      // Terminó antes de tiempo (llegó menos de lo anunciado): falta un pedazo.
      if (r.done && total && recibidos < total) {
        if (cancelado || intentos >= REINTENTOS) throw new Error('incompleta');
        return reanudar().then(leerUno);
      }
      return r;
    }, function (e) {
      if (cancelado || intentos >= REINTENTOS) throw e;
      return reanudar().then(leerUno);
    });
  }

  return primera().then(function (r) {
    // Solo se vigila una respuesta 200 normal y sin comprimir (los "Range"
    // cuentan bytes del archivo tal cual). Lo demás va como venga.
    if (r.status !== 200 || !r.body || r.headers.get('Content-Encoding')) { listo(); return r; }
    validador = r.headers.get('ETag') || r.headers.get('Last-Modified');
    total = Number(r.headers.get('Content-Length')) || 0;
    lector = r.body.getReader();
    var cuerpo = new ReadableStream({
      pull: function (salida) {
        return leerUno().then(function (x) {
          if (x.done) { salida.close(); listo(); return; }
          recibidos += x.value.byteLength;
          salida.enqueue(x.value);
        }).catch(function (e) { salida.error(e); cortar(); listo(); });
      },
      cancel: function () { cancelado = true; cortar(); listo(); }
    });
    return new Response(cuerpo, { status: 200, statusText: 'OK', headers: r.headers });
  }).catch(function (e) { listo(); throw e; });
}

// PRECARGA (en línea): la página le pasa al SW los medios de la pantalla que
// viene (p. ej. las dos palabras siguientes) y el SW los baja en segundo plano,
// uno por uno y vigilados, a CACHE_PRECARGA. Al llegar a esa pantalla salen de
// la caché al instante (el fetch de medios mira todas las cachés). Si el usuario
// llega mientras se está bajando, espera a esa descarga en vez de pedirla otra vez.
// Lo ya guardado (en cualquier caché) no se vuelve a bajar.
var enPrecarga = {};                 // url → promesa de la descarga en curso
var colaPrecarga = Promise.resolve();

self.addEventListener('message', function (event) {
  var d = event.data;
  if (!d || d.tipo !== 'precargar' || !Array.isArray(d.urls)) return;
  event.waitUntil(precargar(d.urls.slice(0, 8)));
});

function precargar(urls) {
  colaPrecarga = colaPrecarga.then(function () {
    return urls.reduce(function (p, u) {
      return p.then(function () { return precargarUno(u); });
    }, Promise.resolve());
  }).then(recortarPrecarga).catch(function () {});
  return colaPrecarga;
}

function precargarUno(u) {
  var url;
  try { url = new URL(u, self.registration.scope); } catch (e) { return Promise.resolve(); }
  if (!esMultimedia(url) || enPrecarga[url.href]) return Promise.resolve();
  var req = new Request(url.href, { credentials: 'same-origin' });
  var p = caches.match(req).then(function (ya) {
    if (ya) return;
    return traerVigilado(req, function () {}).then(function (resp) {
      if (!resp || resp.status !== 200) return;
      return caches.open(CACHE_PRECARGA).then(function (c) { return c.put(req, resp); });
    });
  }).catch(function () {}).then(function () { delete enPrecarga[url.href]; });
  enPrecarga[url.href] = p;
  return p;
}

function recortarPrecarga() {
  return caches.open(CACHE_PRECARGA).then(function (c) {
    return c.keys().then(function (claves) {
      var sobran = claves.length - PRECARGA_MAX;   // las claves vienen de la más vieja a la más nueva
      return Promise.all(claves.slice(0, Math.max(0, sobran)).map(function (k) { return c.delete(k); }));
    });
  });
}

// Respaldo sin conexión: primero la estructural (lo último visto en línea),
// luego el motor y por último medios (JSON de lección bajados por el loader).
// Con caches.match() a secas ganaría la caché MÁS ANTIGUA, y tras subir
// VERSION esa es 'gujarati-media', con JSON posiblemente viejos.
function buscarEnOrden(clave) {
  return [CACHE_ESTRUCTURAL, CACHE_MOTOR, CACHE_MEDIOS].reduce(function (p, nombre) {
    return p.then(function (r) {
      return r || caches.open(nombre).then(function (c) { return c.match(clave); });
    });
  }, Promise.resolve(undefined));
}

// Página mínima para navegaciones sin conexión a algo que no está guardado
// (en vez de la página de error del navegador, sin salida).
// El enlace usa la raíz de la app (scope del SW): un enlace relativo, en una
// ruta profunda (data/..., audios/...), llevaría a otra página sin conexión.
function htmlSinConexion() {
  var raiz = (self.registration && self.registration.scope) || './';
  return '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>Sin conexión · Piensa en Gujarati</title></head>' +
    '<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;' +
    'background:#2C2420;color:#E8D9C0;font-family:sans-serif;text-align:center;padding:24px">' +
    '<div><p style="font-size:1.3rem;font-weight:700">Esta página no está guardada en tu teléfono</p>' +
    '<p>Conéctate a internet para abrirla.</p>' +
    '<p><a href="' + raiz + 'contenido.html" style="color:#B8863D;display:inline-block;padding:12px 20px">Ir al curso</a></p>' +
    '</div></body></html>';
}

self.addEventListener('fetch', function (event) {
  const req = event.request;
  const url = new URL(req.url);

  // 1. MULTIMEDIA: caché primero. Si el usuario lo descargó, se sirve al
  //    instante desde la caché. Si NO está (modo "solo en línea"),
  //    se trae de la red y se muestra SIN guardarlo (no ocupa espacio).
  //    OJO: sin ignoreSearch a propósito: la descarga "?v=" del loader debe ir
  //    a la red, no recibir la copia vieja de la caché.
  //    En línea, lo que se pide entero (imágenes, descargas del loader) va
  //    VIGILADO: si la conexión se traba a mitad, se pide de nuevo lo que falta
  //    (ver traerVigilado). Lo que llega con "Range" (audio y vídeo) va directo.
  if (esMultimedia(url)) {
    var listo;
    var fin = new Promise(function (r) { listo = r; });
    event.waitUntil(fin);   // el SW sigue vivo mientras dure la descarga vigilada
    // ¿La precarga lo está bajando ahora mismo? Se espera a esa descarga (hasta
    // 6 s; si se alarga, la página lo pide por su cuenta).
    var enCurso = enPrecarga[url.href];
    var antes = enCurso
      ? Promise.race([enCurso, new Promise(function (r) { setTimeout(r, 6000); })])
      : Promise.resolve();
    event.respondWith(
      antes.then(function () { return caches.match(req); }).then(function (enCache) {
        if (enCache) { listo(); return conRango(req, enCache); }
        if (req.method !== 'GET' || req.headers.has('range')) { listo(); return fetch(req); }
        return traerVigilado(req, listo);   // en línea, sin cachear
      }).catch(function (e) { listo(); throw e; })
    );
    return;
  }

  // 2. ESTRUCTURAL: red primero (código siempre fresco), caché de respaldo.
  if (req.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Clave canónica: sin parámetros. El archivo (html/js/css/json) es el mismo
  // sin importar el ?leccion= o el ?t=; esos los lee el JavaScript en runtime.
  const cacheKey = url.origin + url.pathname;

  // version.txt solo sirve en línea (detecta versiones nuevas): sin red, mejor
  // que falle a que la caché devuelva un número viejo y provoque recargas.
  if (url.pathname.slice(-12) === '/version.txt') {
    event.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then(function (respuesta) {
        if (respuesta && respuesta.ok) {
          const clone = respuesta.clone();
          event.waitUntil(caches.open(CACHE_ESTRUCTURAL).then(function (cache) {
            return cache.put(cacheKey, clone);
          }));
        }
        return respuesta;
      })
      .catch(function () {
        return buscarEnOrden(cacheKey).then(function (enCache) {
          if (enCache) return enCache;
          if (req.mode === 'navigate') {
            return new Response(htmlSinConexion(), {
              headers: { 'Content-Type': 'text/html; charset=utf-8' }
            });
          }
          return Response.error();
        });
      })
  );
});
