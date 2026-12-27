// Sirve publicar/ en este computador como lo hace Vercel: direcciones sin .html, las reescrituras de vercel.json y la página 404.
//   npm start            → http://localhost:4173          (otro puerto: PUERTO=8080 npm start)
// No necesita "npm install". Es solo para mirar el sitio antes de publicarlo: el contador de visitas no corre en localhost
// y las reseñas de visitantes quedan en la memoria de este programa: se borran al detenerlo.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enMemoria } from './src/api/en-memoria.js';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), 'publicar');
const puerto = Number(process.env.PUERTO) || 4173;
if (!fs.existsSync(path.join(raiz, 'index.html'))) { console.error('No encuentro publicar/index.html. Ejecuta primero: npm run build'); process.exit(1); }
// La misma función de reseñas que se publica, con un almacén en memoria en lugar de la base de datos
const { atender } = await import('./publicar/api/resenas.mjs');
const almacen = enMemoria(), CLAVE = 'clave-de-prueba-local'; process.env.RESENAS_CLAVE = CLAVE;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const reescrituras = (JSON.parse(fs.readFileSync(path.join(raiz, 'vercel.json'), 'utf8')).rewrites || []).map((r) => ({
  patron: new RegExp('^' + r.source.replace(/:(\w+)\+/g, '(?<$1>.+)').replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), destino: r.destination }));

function archivo(ruta) {                              // /libro/fundacion → libro/fundacion.html ; / → index.html
  const r = ruta.replace(/^\/+|\/+$/g, '');
  const candidatos = (path.extname(r) ? [r] : []).concat(r ? [r + '.html', r + '/index.html'] : ['index.html']);
  for (const c of candidatos) {
    const f = path.join(raiz, c);
    if (f.startsWith(raiz + path.sep) && !c.startsWith('api/') && !c.startsWith('.') && c !== 'vercel.json' && fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}
function reescrita(ruta) {
  for (const r of reescrituras) { const m = ruta.match(r.patron); if (m) return r.destino.replace(/:(\w+)/g, (_, n) => (m.groups || {})[n] || ''); }
  return null;
}

http.createServer((pedido, respuesta) => {
  let ruta;
  try { ruta = decodeURIComponent(new URL(pedido.url, 'http://localhost').pathname); } catch (e) { respuesta.writeHead(400).end(); return; }
  if (ruta === '/api/aviso') {                        // en Vercel esto avisa al teléfono; aquí solo se muestra en la terminal
    let cuerpo = ''; pedido.on('data', (d) => { if (cuerpo.length < 2000) cuerpo += d; });
    pedido.on('end', () => { console.log('  (aviso que se enviaría) ' + cuerpo.slice(0, 200)); respuesta.writeHead(204).end(); });
    return;
  }
  if (ruta === '/api/resenas') {
    const partes = []; let largo = 0; pedido.on('data', (d) => { largo += d.length; if (largo < 100000) partes.push(d); });
    pedido.on('end', async () => {
      const conCuerpo = pedido.method !== 'GET' && pedido.method !== 'HEAD';
      const r = await atender(new Request('http://localhost' + pedido.url, { method: pedido.method, headers: pedido.headers, body: conCuerpo ? Buffer.concat(partes) : undefined }), almacen);
      if (r.status === 201) console.log('  (reseña nueva: para aprobarla, http://localhost:' + puerto + '/moderar con la clave ' + CLAVE + ')');
      respuesta.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
    });
    return;
  }
  if (/\.html$/.test(ruta) || (ruta.length > 1 && ruta.endsWith('/'))) {          // como Vercel: sin .html y sin barra final
    respuesta.writeHead(308, { Location: ruta.replace(/(\/index)?\.html$/, '').replace(/\/+$/, '') || '/' }).end(); return;
  }
  let f = archivo(ruta), estado = 200;
  if (!f) { const d = reescrita(ruta); if (d) f = archivo(d); }
  if (!f) { f = path.join(raiz, '404.html'); estado = 404; }
  respuesta.writeHead(estado, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  if (pedido.method === 'HEAD') { respuesta.end(); return; }
  fs.createReadStream(f).pipe(respuesta);
  if (path.extname(f) === '.html') console.log(estado + '  ' + ruta);
}).listen(puerto, '127.0.0.1', () => {
  console.log('El sitio está en  http://localhost:' + puerto + '      (inglés: http://localhost:' + puerto + '/en)');
  console.log('Las reseñas se moderan en http://localhost:' + puerto + '/moderar      (clave de prueba: ' + CLAVE + ')');
  console.log('Para detenerlo: Ctrl + C');
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? 'El puerto ' + puerto + ' está ocupado. Prueba: PUERTO=8080 npm start' : e.message); process.exit(1); });
