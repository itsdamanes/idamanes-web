// Pruebas de api/aviso.js sin red: se reemplaza fetch y se revisa qué saldría hacia cada canal.
import assert from 'node:assert/strict';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]/9.30';
let enviados = [];
globalThis.fetch = async (url, op) => { enviados.push({ url: String(url), cuerpo: JSON.parse(op.body) }); return new Response('{}'); };
const cargar = async () => (await import('./publicar/api/aviso.js?' + Math.random())).default;      // cada carga empieza con la memoria limpia
const pedido = (cuerpo, cabeceras = {}, metodo = 'POST') => new Request('https://idamanes.vercel.app/api/aviso', { method: metodo, body: metodo === 'POST' ? (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) : undefined,
  headers: { 'content-type': 'application/json', host: 'idamanes.vercel.app', origin: 'https://idamanes.vercel.app', 'sec-fetch-site': 'same-origin', 'user-agent': UA, 'x-real-ip': '190.20.30.40', 'x-vercel-ip-country': 'CL', 'x-vercel-ip-city': 'Vi%C3%B1a%20del%20Mar', ...cabeceras } });
const visita = { tipo: 'visita', ruta: '/', referente: 'www.linkedin.com', idioma: 'es-CL', pantalla: 'teléfono' };
let n = 0; const caso = async (nombre, f) => { enviados = []; await f(); n++; console.log('  ok  ' + nombre); };

process.env.NTFY_TEMA = 'tema-de-prueba'; process.env.TELEGRAM_TOKEN = '123:abc'; process.env.TELEGRAM_CHAT = '42'; process.env.AVISO_WEBHOOK = 'https://hooks.example/x';
await caso('una visita avisa por los tres canales configurados', async () => {
  const f = await cargar(), r = await f.fetch(pedido(visita));
  assert.equal(r.status, 204); assert.equal(enviados.length, 3);
  const ntfy = enviados.find((e) => e.url === 'https://ntfy.sh/'), tg = enviados.find((e) => e.url.startsWith('https://api.telegram.org/bot123:abc/sendMessage')), wh = enviados.find((e) => e.url === 'https://hooks.example/x');
  assert.deepEqual([ntfy.cuerpo.topic, ntfy.cuerpo.title, ntfy.cuerpo.click], ['tema-de-prueba', 'Alguien entró a tu sitio', 'https://idamanes.vercel.app/']);
  assert.match(ntfy.cuerpo.message, /^Desde Viña del Mar, Chile, con un teléfono\.\nEntró por la portada y venía de www\.linkedin\.com\.\nIdioma del navegador: es-CL\.\n.+\(hora de Chile\), en idamanes\.vercel\.app\.$/);
  assert.equal(tg.cuerpo.chat_id, '42'); assert.ok(tg.cuerpo.text.startsWith('Alguien entró a tu sitio\nDesde Viña del Mar')); assert.equal(wh.cuerpo.text, tg.cuerpo.text);
  assert.ok(!JSON.stringify(enviados).includes('190.20.30.40'), 'la IP no sale del servidor');
  console.log('      ' + ntfy.cuerpo.message.split('\n').join('\n      '));
});
await caso('la misma persona no genera dos avisos seguidos, pero abrir el currículum sí avisa aparte', async () => {
  const f = await cargar(); await f.fetch(pedido(visita)); await f.fetch(pedido(visita)); assert.equal(enviados.length, 3);
  await f.fetch(pedido({ tipo: 'cv', ruta: '/cv', pantalla: 'computador' })); assert.equal(enviados.length, 6);
  assert.equal(enviados[3].cuerpo.title || '', 'Alguien abrió tu currículum con el código'); assert.ok(!/Entró por/.test(JSON.stringify(enviados.slice(3))));
  await f.fetch(pedido(visita, { 'x-real-ip': '200.1.1.1' })); assert.equal(enviados.length, 9, 'otra persona sí avisa');
});
await caso('no avisa: otros sitios, robots, pedidos mal formados, tipos desconocidos o cuerpos enormes', async () => {
  const f = await cargar();
  for (const [cuerpo, cab] of [[visita, { 'sec-fetch-site': 'cross-site' }], [visita, { origin: 'https://otro.example' }], [visita, { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }], [visita, { 'user-agent': 'Mozilla/5.0 HeadlessChrome/131' }], [visita, { 'user-agent': '' }],
    ['{no es json', {}], [{ tipo: 'otra-cosa' }, {}], [{ tipo: 'constructor' }, {}], [{ ...visita, relleno: 'x'.repeat(700) }, {}], ['', {}]]) { const r = await f.fetch(pedido(cuerpo, cab)); assert.equal(r.status, 204); }
  assert.equal(enviados.length, 0);
  assert.equal((await f.fetch(pedido(null, {}, 'GET'))).status, 405);
});
await caso('los datos raros se descartan en vez de reenviarse', async () => {
  const f = await cargar();
  await f.fetch(pedido({ tipo: 'visita', ruta: '/libro/<script>alert(1)</script>', referente: 'evil.com/?x=<b>', idioma: 'es"; drop', pantalla: 'nave espacial' }, { 'x-vercel-ip-city': '%E0%A4%A', 'x-vercel-ip-country': 'ZZZ' }));
  const m = enviados[0].cuerpo.message; assert.ok(!/[<>"]/.test(m), m); assert.match(m, /^Desde un lugar que no se pudo determinar\.\nEntró por la portada\.\n/);
});
await caso('rutas de libros y de código se nombran, y hay un tope de avisos por si alguien abusa', async () => {
  const f = await cargar();
  await f.fetch(pedido({ ...visita, ruta: '/libro/fundacion', referente: '' }, { 'x-real-ip': '1.1.1.1' })); assert.match(enviados[0].cuerpo.message, /Entró por la página de un libro \(fundacion\)\./);
  await f.fetch(pedido({ ...visita, ruta: '/codigo/Filoso_IA' }, { 'x-real-ip': '1.1.1.2' })); assert.match(enviados[3].cuerpo.message, /un proyecto de código \(Filoso_IA\) y venía de/);
  await f.fetch(pedido({ ...visita, ruta: '/conocimientos', referente: '' }, { 'x-real-ip': '1.1.1.3' })); assert.match(enviados[6].cuerpo.message, /Entró por el árbol de conocimientos\./);
  for (let i = 0; i < 40; i++) await f.fetch(pedido(visita, { 'x-real-ip': '10.0.0.' + i }));
  assert.equal(enviados.length / 3, 20, 'no más de 20 avisos en diez minutos');
});
delete process.env.NTFY_TEMA; delete process.env.TELEGRAM_TOKEN; delete process.env.TELEGRAM_CHAT; delete process.env.AVISO_WEBHOOK;
await caso('sin canales configurados responde igual y no envía nada', async () => { const f = await cargar(); assert.equal((await f.fetch(pedido(visita))).status, 204); assert.equal(enviados.length, 0); });
process.env.NTFY_TEMA = 't'; process.env.AVISO_WEBHOOK = 'https://hooks.example/secreto-123';
await caso('una tablet se nombra bien, y un pedido sin un nombre de sitio válido no avisa', async () => {
  const f = await cargar(); await f.fetch(pedido({ ...visita, pantalla: 'tablet' }));
  assert.match(enviados[0].cuerpo.message, /^Desde Viña del Mar, Chile, con una tablet\./);
  const antes = enviados.length; await f.fetch(pedido(visita, { host: 'malo"<x>.example', 'x-forwarded-host': 'malo"<x>.example', origin: '', 'sec-fetch-site': '', 'x-real-ip': '7.7.7.7' })); assert.equal(enviados.length, antes);
});
await caso('si un canal falla, la función no se cae y el registro no muestra datos ni direcciones', async () => {
  const avisos = []; const original = console.warn; console.warn = (...a) => avisos.push(a.join(' '));
  let n = 0; globalThis.fetch = async () => { if (n++ === 0) throw new Error('sin red hacia https://hooks.example/secreto-123'); return new Response('no', { status: 429 }); };
  const f = await cargar(); assert.equal((await f.fetch(pedido(visita))).status, 204); console.warn = original;
  assert.deepEqual(avisos, ['aviso (visita): 2 de 2 canales fallaron: sin respuesta, respuesta 429']);
});
console.log(n + ' casos, todos bien');
