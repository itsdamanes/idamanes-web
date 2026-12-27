// Cambia el código que abre el currículum, sin instalar nada y sin volver a generar el sitio.
// Uso:  node cambiar-codigo.mjs      (pregunta el código nuevo; el actual lo lee de codigo-cv.txt)
// Deja el código nuevo en codigo-cv.txt y vuelve a cifrar el currículum (español e inglés) en publicar/datos/ y en vista-previa/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const raiz = path.dirname(fileURLToPath(import.meta.url));
const normal = (s) => s.normalize('NFC').trim().toLowerCase();      // el sitio compara igual: sin espacios en los bordes y sin distinguir mayúsculas
const archivoCodigo = path.join(raiz, 'codigo-cv.txt');
const paginas = [['publicar', 'datos', 'cv.es.json'], ['publicar', 'datos', 'cv.en.json'], ['vista-previa', 'Idamanes_sitio_interactivo.html'], ['vista-previa', 'Idamanes_sitio_interactivo_en.html']].map((p) => path.join(raiz, ...p)).filter((p) => fs.existsSync(p));
const SUELTO = /^(\{"sal":"[A-Za-z0-9+/=]+","iv":"[A-Za-z0-9+/=]+","datos":"[A-Za-z0-9+/=]+","vueltas":\d+\})$/;      // publicar/datos/cv.*.json: el archivo entero es el currículum cifrado
const patron = (p) => (p.endsWith('.json') ? SUELTO : PATRON);
const PATRON = /const CV_CIFRADO = (\{"sal":"[A-Za-z0-9+/=]+","iv":"[A-Za-z0-9+/=]+","datos":"[A-Za-z0-9+/=]+","vueltas":\d+\});/;
const salir = (mensaje) => { console.error(mensaje); process.exit(1); };

if (!paginas.length) salir('No encuentro el sitio generado (publicar/datos/cv.es.json). Ejecuta este archivo desde la carpeta del proyecto.');
if (!fs.existsSync(archivoCodigo)) salir('Falta codigo-cv.txt con el código actual (una sola línea).');
const actual = normal(fs.readFileSync(archivoCodigo, 'utf8'));

function abrir(caja, codigo) {
  const datos = Buffer.from(caja.datos, 'base64'), clave = crypto.pbkdf2Sync(codigo, Buffer.from(caja.sal, 'base64'), caja.vueltas, 32, 'sha256');
  const d = crypto.createDecipheriv('aes-256-gcm', clave, Buffer.from(caja.iv, 'base64')); d.setAuthTag(datos.subarray(datos.length - 16));
  return Buffer.concat([d.update(datos.subarray(0, datos.length - 16)), d.final()]);
}
function cerrar(claro, codigo, vueltas) {
  const sal = crypto.randomBytes(16), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(codigo, sal, vueltas, 32, 'sha256'), iv);
  const datos = Buffer.concat([c.update(claro), c.final(), c.getAuthTag()]);
  return { sal: sal.toString('base64'), iv: iv.toString('base64'), datos: datos.toString('base64'), vueltas };
}

// 1) Abrir el currículum con el código actual (así se comprueba que codigo-cv.txt corresponde a este sitio)
const textos = paginas.map((p) => fs.readFileSync(p, 'utf8'));
const cajas = textos.map((t, i) => { const m = t.trim().match(patron(paginas[i])); if (!m) salir('No encuentro el currículum cifrado en ' + path.relative(raiz, paginas[i]) + '.'); return JSON.parse(m[1]); });
const claros = cajas.map((c, i) => { try { const claro = abrir(c, actual); JSON.parse(claro.toString('utf8')); return claro; } catch (e) { salir('El código de codigo-cv.txt no abre el currículum de ' + path.relative(raiz, paginas[i]) + '. No se cambió nada.'); } });

// 2) Pedir el código nuevo
let nuevo = process.env.CODIGO_NUEVO;
if (nuevo === undefined) {
  const rl = readline.createInterface({ input: process.stdin }), lineas = rl[Symbol.asyncIterator]();
  const preguntar = async (texto) => { process.stdout.write(texto); const r = await lineas.next(); return r.done ? '' : r.value; };
  console.log('Elige un código largo: cuatro palabras al azar o más de 16 caracteres. Mayúsculas y minúsculas dan igual.');
  nuevo = await preguntar('Código nuevo: ');
  const repetido = await preguntar('Escríbelo otra vez: ');
  rl.close();
  if (normal(nuevo) !== normal(repetido)) salir('Los dos códigos no coinciden. No se cambió nada.');
}
nuevo = normal(nuevo);
if (nuevo.length < 8) salir('El código tiene menos de 8 caracteres. No se cambió nada.');
if (nuevo === actual) salir('Ese ya es el código actual. No se cambió nada.');
if (nuevo.length < 12) console.warn('Aviso: tiene menos de 12 caracteres. Uno más largo protege mejor el currículum.');

// 3) Cifrar de nuevo, comprobar que abre con el código nuevo y recién entonces guardar
const nuevas = claros.map((claro, i) => { const caja = cerrar(claro, nuevo, cajas[i].vueltas); if (!abrir(caja, nuevo).equals(claro)) salir('La comprobación falló. No se cambió nada.'); return caja; });
const nuevos = textos.map((t, i) => (paginas[i].endsWith('.json') ? JSON.stringify(nuevas[i]) : t.replace(PATRON, () => 'const CV_CIFRADO = ' + JSON.stringify(nuevas[i]) + ';')));
paginas.forEach((p, i) => fs.writeFileSync(p, nuevos[i]));
fs.writeFileSync(archivoCodigo, nuevo + '\n');
console.log('Listo. El currículum ahora se abre con el código nuevo (' + nuevo.length + ' caracteres), guardado en codigo-cv.txt.');
console.log('Actualizado: ' + paginas.map((p) => path.relative(raiz, p)).join(', ') + '. Vuelve a publicar para que el cambio llegue al sitio.');
