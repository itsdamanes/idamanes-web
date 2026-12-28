// Pruebas de api/resenas.mjs (la función ya generada, tal como se publica), sin red y con las reseñas en memoria.
import assert from 'node:assert/strict';
import { enMemoria } from './src/api/en-memoria.js';
let avisos = [], fallaAviso = false;
globalThis.fetch = async (url, op) => { if (fallaAviso) throw new Error('sin red'); avisos.push({ url: String(url), cuerpo: JSON.parse(op.body) }); return new Response('{}'); };
const cargar = () => import('./publicar/api/resenas.mjs?' + Math.random());          // cada carga empieza con los límites en cero
const CLAVE = 'una clave larga, con ñ', URL_API = 'https://idamanes.vercel.app/api/resenas', LLAVE = { authorization: 'Bearer ' + encodeURIComponent(CLAVE) };
const pedido = (metodo, cuerpo, cabeceras = {}, busca = '') => new Request(URL_API + busca, { method: metodo, body: metodo === 'GET' ? undefined : (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)),
  headers: { 'content-type': 'application/json', host: 'idamanes.vercel.app', 'sec-fetch-site': 'same-origin', 'x-real-ip': '190.20.30.40', ...(metodo === 'GET' ? {} : { origin: 'https://idamanes.vercel.app' }), ...cabeceras } });
const buena = { libro: 'fundacion', nombre: 'Ana', texto: 'Me quedé con la idea de los ciclos.', nota: 4 };
let n = 0; const caso = async (nombre, f) => { avisos = []; await f(await nuevo()); n++; console.log('  ok  ' + nombre); };
async function nuevo() {
  const { atender } = await cargar(), almacen = enMemoria(), pedir = async (...x) => { const r = await atender(pedido(...x), almacen); return { estado: r.status, cache: r.headers.get('cache-control'), datos: await r.json() }; };
  return { almacen, pedir, enviar: (r, cab) => pedir('POST', r, cab), publicas: async () => (await pedir('GET')).datos.libros, todas: async () => (await pedir('GET', null, LLAVE, '?moderar')).datos.resenas, decidir: (id, accion, cab = LLAVE) => pedir('PATCH', { id, accion }, cab) };
}
process.env.RESENAS_CLAVE = CLAVE; process.env.NTFY_TEMA = 'tema-de-prueba';

await caso('una reseña queda por revisar, avisa al dueño y solo se ve cuando se publica', async (s) => {
  assert.deepEqual((await s.enviar(buena)).estado, 201); assert.deepEqual(await s.publicas(), {});
  assert.equal(avisos.length, 1); assert.deepEqual([avisos[0].cuerpo.title, avisos[0].cuerpo.click], ['Nueva reseña por revisar', 'https://idamanes.vercel.app/moderar']);
  assert.equal(avisos[0].cuerpo.message, '«Fundación», 4 de 5, de Ana.\nMe quedé con la idea de los ciclos.\nDecide si se publica: https://idamanes.vercel.app/moderar');
  const [r] = await s.todas(); assert.deepEqual([r.libro, r.titulo, r.nota, r.publicada], ['fundacion', 'Fundación', 4, false]);
  assert.equal((await s.decidir(r.id, 'publicar')).estado, 200);
  const p = await s.publicas(); assert.deepEqual(Object.keys(p), ['fundacion']); assert.deepEqual(Object.keys(p.fundacion[0]).sort(), ['fecha', 'nombre', 'nota', 'texto'], 'lo público no lleva nada más');
  await s.decidir(r.id, 'retirar'); assert.deepEqual(await s.publicas(), {}); assert.equal((await s.todas()).length, 1);
  await s.decidir(r.id, 'borrar'); assert.equal((await s.todas()).length, 0); assert.equal((await s.decidir(r.id, 'borrar')).estado, 404);
});
await caso('basta la puntuación o el texto, y el nombre es opcional', async (s) => {
  assert.equal((await s.enviar({ libro: 'criton', nota: 5 })).estado, 201); assert.equal((await s.enviar({ libro: 'criton', texto: 'Breve.', nota: 0 })).estado, 201);
  assert.match(avisos[0].cuerpo.message, /^«Critón», 5 de 5, de alguien sin nombre\.\nDecide/); assert.match(avisos[1].cuerpo.message, /^«Critón», de alguien sin nombre\.\nBreve\./);
});
await caso('se rechaza lo que no es una reseña', async (s) => {
  for (const [cuerpo, estado] of [[{ ...buena, libro: 'no-existe' }, 400], [{ ...buena, libro: 'constructor' }, 400], [{ ...buena, libro: '__proto__' }, 400], [{ ...buena, libro: ['fundacion'] }, 400], [{ ...buena, nota: 6 }, 400], [{ ...buena, nota: -1 }, 400], [{ ...buena, nota: 3.5 }, 400], [{ ...buena, nota: '5' }, 400],
    [{ libro: 'fundacion', nota: 0, texto: ' x ' }, 400], [{ libro: 'fundacion', nota: 0 }, 400], ['{no es json', 400], ['null', 400], ['[]', 400], ['', 400], [{ ...buena, texto: 'x'.repeat(9000) }, 413]]) assert.equal((await s.enviar(cuerpo)).estado, estado, JSON.stringify(cuerpo).slice(0, 80));
  assert.equal((await s.todas()).length, 0); assert.equal(avisos.length, 0);
  assert.equal((await s.pedir('DELETE', {})).estado, 405); assert.equal((await s.pedir('GET', null, {}, '?x=1')).estado, 400);
});
await caso('solo el propio sitio puede escribir o moderar', async (s) => {
  for (const cab of [{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, { origin: 'https://otro.example' }, { origin: 'null' }, { origin: 'https://idamanes.vercel.app.otro.example' }]) {
    assert.equal((await s.enviar(buena, cab)).estado, 403); assert.equal((await s.decidir(1, 'publicar', { ...LLAVE, ...cab })).estado, 403); }
  assert.equal((await s.pedir('GET', null, { ...LLAVE, 'sec-fetch-site': 'cross-site' }, '?moderar')).estado, 403);
  assert.equal((await s.pedir('GET', null, { 'sec-fetch-site': 'cross-site' })).estado, 200, 'leer lo publicado no necesita permiso'); assert.equal((await s.todas()).length, 0);
});
await caso('quien envía no decide nada más que su reseña', async (s) => {
  await s.enviar({ ...buena, id: 77, publicada: true, aprobada: '2020-01-01', fecha: '2020-01-01', titulo: 'Otro' }); const [r] = await s.todas();
  assert.deepEqual(Object.keys(r).sort(), ['fecha', 'id', 'libro', 'nombre', 'nota', 'publicada', 'texto', 'titulo']); assert.deepEqual([r.id, r.publicada, r.titulo], [1, false, 'Fundación']); assert.ok(Date.now() - new Date(r.fecha) < 5000);
  await s.enviar(buena, { host: 'panel-falso.example', origin: 'https://panel-falso.example' }); assert.equal(avisos[1].cuerpo.click, 'https://idamanes.vercel.app/moderar', 'el aviso siempre lleva al panel verdadero');
});
await caso('el texto se limpia sin perder saltos de línea, tildes ni emojis', async (s) => {
  await s.enviar({ ...buena, nombre: '  Ana\n\u202Eatsuj  ', texto: 'Uno\r\nDos\u0000\u0007\n\n\n\n\nTres \u200Fñandú 👩🏽‍🚀  ' }); let [r] = await s.todas();
  assert.deepEqual([r.nombre, r.texto], ['Ana atsuj', 'Uno\nDos\n\nTres  ñandú 👩🏽‍🚀'.replace('Dos\n', 'Dos  \n')]);
  await s.enviar({ ...buena, nombre: 'x'.repeat(39) + '😀', texto: 'y'.repeat(1199) + '😀' }); [r] = await s.todas(); assert.ok(r.nombre.length <= 40 && r.texto.length <= 1200 && r.nombre.isWellFormed() && r.texto.isWellFormed(), 'un emoji cortado por la mitad no deja caracteres rotos');
});
await caso('hay topes: cinco por persona en media hora y trescientas esperando', async (s) => {
  for (let i = 0; i < 5; i++) assert.equal((await s.enviar(buena)).estado, 201); assert.deepEqual([(await s.enviar(buena)).estado, (await s.enviar(buena)).datos.error], [429, 'espera']);
  assert.equal((await s.enviar(buena, { 'x-real-ip': '200.1.1.1' })).estado, 201, 'otra persona sí puede');
  for (let i = 0; i < 294; i++) await s.almacen.guardar(buena, 1000); assert.equal((await s.todas()).length, 300);
  assert.equal((await s.enviar(buena, { 'x-real-ip': '200.1.1.2' })).estado, 429); assert.equal((await s.todas()).length, 300);
});
await caso('sin la clave no se ve ni se cambia nada, y probar claves se frena', async (s) => {
  await s.enviar(buena); const id = (await s.todas())[0].id;
  for (const cab of [{}, { authorization: 'Bearer ' }, { authorization: 'Bearer otra' }, { authorization: 'Bearer %E0%A4%A' }, { authorization: CLAVE.slice(0, 5) }]) { assert.equal((await s.pedir('GET', null, cab, '?moderar')).estado, 401); assert.equal((await s.decidir(id, 'publicar', cab)).estado, 401); }
  assert.deepEqual(await s.publicas(), {}); assert.equal((await s.pedir('GET', null, LLAVE, '?moderar')).estado, 429, 'tras diez claves malas hay que esperar, aunque llegue la buena');
  assert.equal((await s.pedir('GET', null, { ...LLAVE, 'x-real-ip': '200.1.1.9' }, '?moderar')).estado, 200, 'desde otra conexión, la buena entra');
  for (const clave of ['', 'corta']) { process.env.RESENAS_CLAVE = clave; const r = await s.pedir('GET', null, { authorization: 'Bearer ' + clave, 'x-real-ip': '9.9.9.9' }, '?moderar'); assert.deepEqual([r.estado, r.datos.error], [503, 'sin-clave']); } process.env.RESENAS_CLAVE = CLAVE;
});
await caso('moderar solo acepta tres acciones sobre una reseña', async (s) => {
  await s.enviar(buena); const id = (await s.todas())[0].id;
  for (const [i, accion] of [[id, 'guardar'], [id, 'todas'], [id, 'constructor'], [id, ''], [String(id), 'borrar'], [1.5, 'borrar'], [0, 'borrar'], [2 ** 40, 'borrar'], [null, 'borrar']]) assert.equal((await s.decidir(i, accion)).estado, 400);
  assert.equal((await s.pedir('PATCH', '{mal', LLAVE)).estado, 400); assert.equal((await s.todas()).length, 1);
});
await caso('solo lo publicado se guarda en la red de Vercel', async (s) => {
  assert.match((await s.pedir('GET')).cache, /^public, max-age=0, s-maxage=60/); for (const r of [await s.pedir('GET', null, LLAVE, '?moderar'), await s.pedir('GET', null, {}, '?moderar'), await s.enviar(buena), await s.enviar('mal')]) assert.equal(r.cache, 'no-store');
});
await caso('si falla el aviso, la reseña se guarda igual; si falla la base, se dice y el registro no muestra datos', async (s) => {
  const registro = [], [w, e] = [console.warn, console.error]; console.warn = console.error = (...a) => registro.push(a.join(' '));
  fallaAviso = true; assert.equal((await s.enviar(buena)).estado, 201); fallaAviso = false; assert.equal((await s.todas()).length, 1);
  s.almacen.guardar = s.almacen.publicadas = async () => { throw Object.assign(new Error('postgresql://dueno:secreta@servidor: ' + buena.texto), { code: '08006' }); };
  const r = await s.enviar(buena), g = await s.pedir('GET'); console.warn = w; console.error = e;
  assert.deepEqual([r.estado, r.datos.error, g.estado, g.cache], [503, 'base', 503, 'no-store']); assert.deepEqual(registro, ['reseñas: 1 de 1 canales de aviso fallaron', 'reseñas: 08006', 'reseñas: 08006']);
});
await caso('si varias visitas crean la tabla a la vez, ninguna falla', async () => {
  const { enNeon } = await cargar(), deAntes = globalThis.fetch, mal = (code) => new Response(JSON.stringify({ message: code, code }), { status: 400 });
  // responde como el servicio de Neon: la tabla no existe, crearla choca con otra visita y, al repetir, ya está
  const conChoque = (code) => { let creada = false; globalThis.fetch = async (_, op) => { if (/^CREATE TABLE/.test(JSON.parse(op.body).query)) { creada = true; return mal(code); } return creada ? new Response(JSON.stringify({ command: 'SELECT', rowCount: 0, rows: [], fields: [] })) : mal('42P01'); }; return enNeon('postgresql://dueno:secreta@ep-prueba.us-east-1.aws.neon.tech/base').publicadas(); };
  for (const code of ['23505', '42P07', '42710']) assert.deepEqual(await conChoque(code), [], code);
  await assert.rejects(conChoque('42501'), (e) => e.code === '42501', 'un error de verdad, como no tener permiso, no se esconde'); globalThis.fetch = deAntes;
});
await caso('sin base de datos configurada, el sitio lo sabe y no ofrece el formulario', async () => {
  delete process.env.DATABASE_URL; delete process.env.POSTGRES_URL; const f = (await cargar()).default, r = await f.fetch(pedido('GET')); assert.deepEqual([r.status, await r.json()], [503, { error: 'sin-base' }]);
});
console.log(n + ' casos, todos bien');
