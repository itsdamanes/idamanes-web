// Reseñas de visitantes: recibe las nuevas, entrega las aprobadas y permite moderarlas.
//
//   GET    /api/resenas            las publicadas, por libro (la red de Vercel guarda la respuesta un minuto)
//   POST   /api/resenas            una reseña nueva: queda por revisar y avisa al dueño por los canales de api/aviso.js
//   GET    /api/resenas?moderar    todas, para el panel /moderar             ┐ piden la clave de RESENAS_CLAVE
//   PATCH  /api/resenas            publicar, retirar o borrar una reseña     ┘ (cabecera Authorization)
//
// Variables de entorno del proyecto en Vercel:
//   DATABASE_URL     la agrega sola la integración de Neon (Postgres)
//   RESENAS_CLAVE    la contraseña del panel, de 16 caracteres o más
// La tabla se crea la primera vez que hace falta. No se guarda la dirección IP: solo se mezcla con una sal que vive
// en memoria para frenar a quien envía demasiado.
//
// construir.mjs junta este archivo con el controlador oficial de Neon en publicar/api/resenas.mjs, que es el que se publica.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { canales } from '../../publicar/api/aviso.js';

// Lo que está en mayúsculas al lado derecho lo reemplaza construir.mjs con lo que dice src/datos.js
const LIBROS = LIBROS_DEL_SITIO;          // id → título
const PANEL = 'https://' + DOMINIO_DEL_SITIO + '/moderar';          // fijo, no el que diga el pedido: ahí se escribe la clave
const SAL = randomBytes(16);
const MEDIA_HORA = 30 * 60e3, POR_PERSONA = 5, CLAVES_MALAS = 10, POR_REVISAR = 300, MINIMO_CLAVE = 16;
const envios = new Map(), fallos = new Map();          // huella de la persona → momentos de sus envíos o claves malas (solo en memoria)

/* ── La base de datos ── */
// Una sola instrucción, para que la tabla nunca quede a medias. La línea del ALTER la cierra a todo el que no sea su dueño, que es
// esta función: Neon puede ofrecer la base por una API pública (Data API) y, sin eso, quien entrara por ahí leería o publicaría reseñas.
const TABLA = `DO $$ BEGIN
  CREATE TABLE IF NOT EXISTS resenas (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    libro text NOT NULL,
    nombre text NOT NULL,
    texto text NOT NULL,
    nota smallint NOT NULL CHECK (nota BETWEEN 0 AND 5),
    enviada timestamptz NOT NULL DEFAULT now(),
    aprobada timestamptz
  );
  ALTER TABLE resenas ENABLE ROW LEVEL SECURITY;
END $$`;
export function enNeon(url) {
  const sql = neon(url);
  async function pedir(consulta) {
    try { return await consulta(); } catch (e) { if (e.code !== '42P01') throw e; }          // 42P01: la tabla todavía no existe
    try { await sql.query(TABLA); } catch (e) { if (!['23505', '42P07', '42710'].includes(e.code)) throw e; }          // otro pedido la creó al mismo tiempo
    return consulta();
  }
  return {
    publicadas: () => pedir(() => sql`SELECT libro, nombre, texto, nota, enviada AS fecha FROM resenas WHERE aprobada IS NOT NULL ORDER BY enviada DESC LIMIT 1000`),
    todas: () => pedir(() => sql`SELECT id, libro, nombre, texto, nota, enviada AS fecha, aprobada IS NOT NULL AS publicada FROM resenas ORDER BY enviada DESC LIMIT 1000`),
    // guarda solo si no hay demasiadas esperando: así nadie llena la base
    guardar: async (r, tope) => (await pedir(() => sql`INSERT INTO resenas (libro, nombre, texto, nota) SELECT ${r.libro}, ${r.nombre}, ${r.texto}, ${r.nota}::smallint WHERE (SELECT count(*) FROM resenas WHERE aprobada IS NULL) < ${tope}::int RETURNING id`)).length > 0,
    publicar: async (id) => (await pedir(() => sql`UPDATE resenas SET aprobada = now() WHERE id = ${id} RETURNING id`)).length > 0,
    retirar: async (id) => (await pedir(() => sql`UPDATE resenas SET aprobada = NULL WHERE id = ${id} RETURNING id`)).length > 0,
    borrar: async (id) => (await pedir(() => sql`DELETE FROM resenas WHERE id = ${id} RETURNING id`)).length > 0
  };
}

/* ── Piezas ── */
const responder = (estado, cuerpo, cabeceras) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cabeceras } });
function excede(mapa, huella, maximo) {
  const ahora = Date.now();
  for (const [k, momentos] of mapa) { const vigentes = momentos.filter((t) => ahora - t < MEDIA_HORA); if (vigentes.length) mapa.set(k, vigentes); else mapa.delete(k); }
  return (mapa.get(huella) || []).length >= maximo;
}
const anotar = (mapa, huella) => mapa.set(huella, (mapa.get(huella) || []).concat(Date.now()));
// Sin caracteres de control ni marcas invisibles que cambian el orden del texto; los saltos de línea se conservan
const limpio = (valor, largo) => (typeof valor === 'string' ? valor : '').toWellFormed().normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, largo).toWellFormed().trim();
const mezclar = (texto) => createHash('sha256').update(texto, 'utf8').digest();

/* ── Recibir una reseña ── */
async function recibir(request, almacen, huella) {
  if (excede(envios, huella, POR_PERSONA)) return responder(429, { error: 'espera' });
  const cuerpo = await request.text(); if (cuerpo.length > 8000) return responder(413, { error: 'datos' });
  let d = null; try { d = JSON.parse(cuerpo); } catch { /* sigue como null y se rechaza abajo */ }
  const libro = typeof d?.libro === 'string' && Object.hasOwn(LIBROS, d.libro) ? d.libro : '';
  const nota = Number.isInteger(d?.nota) && d.nota >= 0 && d.nota <= 5 ? d.nota : -1;
  const nombre = limpio(d?.nombre, 40).replace(/\s+/g, ' '), texto = limpio(d?.texto, 1200);
  if (!libro || nota < 0 || (!nota && texto.length < 2)) return responder(400, { error: 'datos' });
  anotar(envios, huella);
  if (!await almacen.guardar({ libro, nombre, texto, nota }, POR_REVISAR)) return responder(429, { error: 'espera' });

  const extracto = texto.length > 280 ? texto.slice(0, 280) + '…' : texto;
  const mensaje = ['«' + LIBROS[libro] + '»' + (nota ? ', ' + nota + ' de 5' : '') + ', de ' + (nombre || 'alguien sin nombre') + '.', extracto, 'Decide si se publica: ' + PANEL].filter(Boolean).join('\n');
  const avisos = await Promise.allSettled(canales('Nueva reseña por revisar', mensaje, PANEL));
  const mal = avisos.filter((r) => r.status === 'rejected' || !r.value.ok).length;
  if (mal) console.warn('reseñas: ' + mal + ' de ' + avisos.length + ' canales de aviso fallaron');
  return responder(201, { estado: 'por-revisar' });
}

/* ── Moderar ── */
function sinPermiso(request, huella) {          // null si la clave es la correcta; si no, la respuesta que corresponde
  const clave = (process.env.RESENAS_CLAVE || '').trim();
  if (clave.length < MINIMO_CLAVE) return responder(503, { error: 'sin-clave' });
  if (excede(fallos, huella, CLAVES_MALAS)) return responder(429, { error: 'espera' });
  let dada = ''; try { dada = decodeURIComponent((request.headers.get('authorization') || '').replace(/^Bearer /, '')).trim(); } catch { /* una clave mal escrita no abre */ }
  if (timingSafeEqual(mezclar(dada), mezclar(clave))) return null;
  anotar(fallos, huella);
  return responder(401, { error: 'clave' });
}
async function decidir(request, almacen) {
  let d = null; try { d = await request.json(); } catch { /* sigue como null y se rechaza abajo */ }
  if (!Number.isInteger(d?.id) || d.id < 1 || d.id > 2147483647 || !['publicar', 'retirar', 'borrar'].includes(d.accion)) return responder(400, { error: 'datos' });
  return await almacen[d.accion](d.id) ? responder(200, { id: d.id }) : responder(404, { error: 'no-existe' });
}

/* ── Quién atiende cada pedido. "almacen" es la base de datos; servir.mjs y las pruebas pasan uno en memoria ── */
export async function atender(request, almacen) {
  try {
    const h = request.headers, metodo = request.method, busca = new URL(request.url, 'https://sitio').searchParams, panel = busca.has('moderar');
    const sitio = (h.get('x-forwarded-host') || h.get('host') || '').toLowerCase(); if (!/^[a-z0-9.:-]{1,100}$/.test(sitio)) return responder(400, { error: 'datos' });
    if (metodo === 'GET' && !panel) {
      if (busca.size) return responder(400, { error: 'datos' });          // una dirección distinta se saltaría la copia que guarda la red de Vercel
      const libros = {}; (await almacen.publicadas()).forEach(({ libro, ...resto }) => { (libros[libro] = libros[libro] || []).push(resto); });
      return responder(200, { libros }, { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=240' });
    }
    // De aquí en adelante, solo el propio sitio
    const procedencia = h.get('sec-fetch-site'), origen = h.get('origin');
    if ((procedencia && procedencia !== 'same-origin') || (origen && (!URL.canParse(origen) || new URL(origen).host.toLowerCase() !== sitio))) return responder(403, { error: 'origen' });
    const huella = createHash('sha256').update(SAL).update((h.get('x-real-ip') || h.get('x-forwarded-for') || '').split(',')[0].trim()).digest('base64');
    if (metodo === 'POST') return await recibir(request, almacen, huella);
    if (metodo === 'PATCH' || metodo === 'GET') {
      const negado = sinPermiso(request, huella); if (negado) return negado;
      if (metodo === 'PATCH') return await decidir(request, almacen);
      return responder(200, { resenas: (await almacen.todas()).map((r) => ({ ...r, titulo: LIBROS[r.libro] || r.libro })) });
    }
    return responder(405, { error: 'metodo' }, { allow: 'GET, POST, PATCH' });
  } catch (e) {
    console.error('reseñas: ' + (e?.code || e?.name || 'error'));          // solo el tipo de error: el detalle podría traer la reseña o la dirección de la base
    return responder(503, { error: 'base' });
  }
}

let almacen = null;
export default {
  async fetch(request) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) return responder(503, { error: 'sin-base' });
    try { almacen = almacen || enNeon(url); } catch { console.error('reseñas: DATABASE_URL no es una dirección de Postgres'); return responder(503, { error: 'sin-base' }); }
    return atender(request, almacen);
  }
};
