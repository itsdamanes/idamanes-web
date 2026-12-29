// Arma el sitio en español y en inglés, de dos formas:
//   publicar/        lo que se sube a Vercel: una página por dirección, con estilos, librerías y datos en archivos aparte
//   vista-previa/    el sitio entero en un solo archivo por idioma, para abrirlo con doble clic (navega con #)
// Uso: npm run build   (toma el código del currículum de codigo-cv.txt; si no están ni el código ni el currículum, conserva el que ya está cifrado)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { traducirJs, traducirPlantilla } from './i18n.mjs';
import * as esbuild from 'esbuild';

const raiz = path.dirname(fileURLToPath(import.meta.url));
const leer = (...p) => fs.readFileSync(path.join(raiz, ...p), 'utf8');
// El código del currículum vive en codigo-cv.txt (fuera de git). También sirve la variable CODIGO_CV.
// En una copia recién bajada de git no están ni el código ni src/cv-privado.json: ahí se conserva el currículum ya cifrado de publicar/datos/.
const archivoCodigo = path.join(raiz, 'codigo-cv.txt');
const codigo = (process.env.CODIGO_CV || (fs.existsSync(archivoCodigo) ? fs.readFileSync(archivoCodigo, 'utf8') : '')).normalize('NFC').trim().toLowerCase();
const hayCv = fs.existsSync(path.join(raiz, 'src', 'cv-privado.json')), conservarCv = !codigo && !hayCv;
if (!codigo && hayCv) { console.error('Falta el código del currículum: escríbelo en codigo-cv.txt (una sola línea).'); process.exit(1); }
if (codigo && !hayCv) { console.error('Falta el currículum sin cifrar (src/cv-privado.json): sin él no se puede cifrar con el código de codigo-cv.txt.'); process.exit(1); }
if (codigo && codigo.length < 12) console.warn('Aviso: el código tiene menos de 12 caracteres. Uno más largo (por ejemplo, cuatro palabras al azar) protege mejor el currículum.');

// ── Iconos de Lucide (ISC), incrustados como SVG ──
function svgIcono(nombre) {
  const bruto = leer('node_modules', 'lucide-static', 'icons', nombre + '.svg');
  const cuerpo = bruto.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();
  return cuerpo.replace(/<svg[^>]*>/, '<svg class="icono" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">');
}
const plantilla = leer('src', 'plantilla.html').replace(/\{\{icono:([a-z0-9-]+)\}\}/g, (_, n) => svgIcono(n));
const app = leer('src', 'app.js');
const datos = leer('src', 'datos.js');
// Dirección pública (el primer dominio de DOMINIOS en src/datos.js) para las etiquetas de vista previa, e icono incrustado
const dominio = (datos.match(/const DOMINIOS = \[\s*'([a-z0-9.-]+)'/) || [])[1];
if (!dominio) { console.error('Falta el dominio del sitio: revisa DOMINIOS en src/datos.js.'); process.exit(1); }
const SITIO = 'https://' + dominio;
const favicon = 'data:image/svg+xml,' + encodeURIComponent(leer('publicar', 'favicon.svg').trim());
const enJs = [...new Set([...app.matchAll(/icono\('([a-z0-9-]+)'\)/g)].map((m) => m[1]))];
const ICONOS = Object.fromEntries(enJs.map((n) => [n, svgIcono(n)]));

// ── Árbol de conocimientos: revisar que los datos no tengan cabos sueltos antes de publicar ──
{
  const { RAMAS, SABERES, LIBROS } = new Function(datos + '; return { RAMAS, SABERES, LIBROS };')();
  const tema = Object.fromEntries(SABERES.map((s) => [s.id, s])), rama = Object.fromEntries(RAMAS.map((r) => [r.id, r])), libro = new Set(LIBROS.map((l) => l.id)), fallas = [];
  if (Object.keys(tema).length !== SABERES.length) fallas.push('hay temas con el mismo id');
  RAMAS.forEach((r) => { if (!['ing', 'lit', 'eve'].includes(r.tono) || !['izq', 'der'].includes(r.lado)) fallas.push('rama ' + r.id + ': tono o lado desconocido'); if (tema[r.id]) fallas.push('la rama ' + r.id + ' y un tema comparten id'); });
  SABERES.forEach((s) => {
    if (!rama[s.rama]) fallas.push(s.id + ': rama desconocida (' + s.rama + ')');
    s.base.forEach((b) => { if (!tema[b]) fallas.push(s.id + ': se apoya en un tema que no existe (' + b + ')'); else if (!s.en && tema[b].en) fallas.push(s.id + ': ya está cursado pero se apoya en ' + b + ', que todavía no'); });
    (s.libros || []).forEach((l) => { if (!libro.has(l)) fallas.push(s.id + ': nombra un libro que no existe (' + l + ')'); });
  });
  SABERES.concat(RAMAS).forEach((s) => (s.ver || []).forEach((v) => { const m = /^#\/libro\/(.+)$/.exec(v[1]); if (m && !libro.has(m[1])) fallas.push(s.id + ': enlaza un libro que no existe (' + m[1] + ')'); }));
  const visto = {};
  function seguir(id, camino) { if (camino.includes(id)) { fallas.push('los temas se apoyan en círculo: ' + camino.concat(id).join(' → ')); return; } if (visto[id] || !tema[id]) return; tema[id].base.forEach((b) => seguir(b, camino.concat(id))); visto[id] = 1; }
  SABERES.forEach((s) => seguir(s.id, []));
  if (fallas.length) { console.error('Revisa RAMAS y SABERES en src/datos.js:\n  - ' + [...new Set(fallas)].join('\n  - ')); process.exit(1); }
}

// ── Datos por idioma: el español es la fuente; el inglés sale de src/en/datos.json ──
const D = new Function(datos + '; return { DOMINIOS, TEMAS, LIBROS, ENTRADAS, TRABAJOS, EVENTOS, CHARLAS_FECHA, CHARLAS, RAIZ_SABER, RAMAS, SABERES, CORREO, DESTACADOS };')();
if (D.CORREO && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(D.CORREO)) { console.error('Revisa CORREO en src/datos.js: «' + D.CORREO + '» no parece una dirección de correo. Si no quieres mostrar una, déjalo vacío (\'\').'); process.exit(1); }
const EN = { datos: JSON.parse(leer('src', 'en', 'datos.json')), interfaz: JSON.parse(leer('src', 'en', 'interfaz.json')), plantilla: JSON.parse(leer('src', 'en', 'plantilla.json')) };
const faltas = [];
function datosEn() {
  const t = EN.datos, d = JSON.parse(JSON.stringify(D)), falta = (que) => faltas.push('datos: ' + que);
  d.TEMAS = Object.fromEntries(Object.keys(D.TEMAS).map((k) => [k, t.TEMAS[k] || (falta('tema ' + k), D.TEMAS[k])]));
  d.CHARLAS_FECHA = t.CHARLAS_FECHA;
  d.LIBROS.forEach((l) => { const x = t.libros[l.id]; if (!x) return falta('libro ' + l.id); l.titulo = x[0]; if (l.corto) l.corto = x[1] || x[0]; l.autor = t.autores[l.autor] || l.autor; l.etiquetas = l.etiquetas.map((e) => t.etiquetas[e] || (falta('etiqueta ' + e), e)); if (l.resena) l.resena = (t.resenas || {})[l.id] || (falta('reseña del libro ' + l.id + ' (resenas)'), l.resena); });
  d.TRABAJOS.forEach((x, i) => Object.assign(x, t.TRABAJOS[i] || (falta('trabajo ' + i), {})));
  d.EVENTOS.forEach((e) => Object.assign(e, t.EVENTOS[e.id] || (falta('evento ' + e.id), {})));
  const ver = (lista) => (lista || []).map((v) => [t.ver[v[0]] || (falta('enlace «' + v[0] + '»'), v[0]), v[1]]);
  d.RAMAS.forEach((r) => { const x = t.RAMAS[r.id]; if (!x) return falta('rama ' + r.id); r.nombre = x[0]; r.texto = x[1]; if (r.ver) r.ver = ver(r.ver); });
  d.SABERES.forEach((s) => { const x = t.SABERES[s.id]; if (!x) return falta('tema del árbol ' + s.id); s.nombre = x[0]; s.texto = x[1]; if (s.ver) s.ver = ver(s.ver); });
  return d;
}
const DATOS = { es: D, en: datosEn() };
const datosJs = { es: datos, en: Object.keys(D).map((k) => 'const ' + k + ' = ' + JSON.stringify(DATOS.en[k]) + ';').join('\n') };
// ── Interfaz por idioma ──
const appJs = { es: app };
{ const r = traducirJs(app, EN.interfaz.textos, new Set(EN.interfaz.ignorar), 'ui', new Set(EN.interfaz.extra)); appJs.en = r.codigo; r.faltan.forEach((x) => faltas.push('interfaz (src/en/interfaz.json): ' + JSON.stringify(x))); }
const plantillaDe = { es: plantilla };
{ const r = traducirPlantilla(plantilla, EN.plantilla.textos, new Set(EN.plantilla.ignorar)); plantillaDe.en = r.html; r.faltan.forEach((x) => faltas.push('plantilla (src/en/plantilla.json): ' + JSON.stringify(x))); }
if (faltas.length) { console.error('Falta traducir al inglés:\n  - ' + faltas.join('\n  - ')); process.exit(1); }

// ── Currículum cifrado: AES-256-GCM con clave derivada del código (PBKDF2-SHA256) ──
const vueltas = 310000;
function cifrar(objeto) {
  const sal = crypto.randomBytes(16), iv = crypto.randomBytes(12), cifra = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(codigo, sal, vueltas, 32, 'sha256'), iv);
  const cifrado = Buffer.concat([cifra.update(Buffer.from(JSON.stringify(objeto), 'utf8')), cifra.final(), cifra.getAuthTag()]);
  return { sal: sal.toString('base64'), iv: iv.toString('base64'), datos: cifrado.toString('base64'), vueltas };
}
const cvClaro = {}, CV = {};
if (conservarCv) for (const idioma of ['es', 'en']) {          // se lee ahora porque más abajo publicar/datos/ se borra y se vuelve a escribir
  try { CV[idioma] = JSON.parse(leer('publicar', 'datos', 'cv.' + idioma + '.json')); } catch (e) { CV[idioma] = null; }
  if (!CV[idioma] || !['sal', 'iv', 'datos', 'vueltas'].every((k) => CV[idioma][k])) { console.error('No están codigo-cv.txt ni src/cv-privado.json, y tampoco hay un currículum cifrado que conservar en publicar/datos/cv.' + idioma + '.json.'); process.exit(1); }
} else {
  cvClaro.es = JSON.parse(leer('src', 'cv-privado.json'));
  cvClaro.en = fs.existsSync(path.join(raiz, 'src', 'cv-privado.en.json')) ? JSON.parse(leer('src', 'cv-privado.en.json')) : cvClaro.es;
  CV.es = cifrar(cvClaro.es); CV.en = cifrar(cvClaro.en);
}

// ── Proyectos de GitHub (los prepara "npm run github") ──
const hayCodigo = fs.existsSync(path.join(raiz, 'src', 'codigo.json'));
const { blobs, ...indiceEs } = hayCodigo ? JSON.parse(leer('src', 'codigo.json')) : { blobs: [], proyectos: [] };
{ const faltan = hayCodigo ? D.DESTACADOS.filter((id) => !indiceEs.proyectos.some((p) => p.id === id)) : []; if (faltan.length) { console.error('Revisa DESTACADOS en src/datos.js: no hay un proyecto llamado ' + faltan.join(' ni ') + ' en src/codigo.json.'); process.exit(1); } }
const miniatura = path.join(raiz, 'publicar', 'miniaturas', (D.DESTACADOS[0] || '-') + '.webp'), hayMiniatura = hayCodigo && fs.existsSync(miniatura);          // la imagen del primer proyecto destacado
const indice = { es: indiceEs, en: JSON.parse(JSON.stringify(indiceEs)) };
indice.en.proyectos.forEach((p) => { const x = EN.datos.codigo[p.id]; if (x) { p.titulo = x[0]; p.resumen = x[1]; } p.versiones.forEach((v) => v.demos.forEach((dm) => { dm.nombre = EN.datos.demos[dm.nombre] || dm.nombre; })); });
// El índice con la dirección de la miniatura: un archivo en el sitio publicado y la imagen incrustada en la vista previa
const conMiniatura = (idioma, url) => hayMiniatura ? { ...indice[idioma], proyectos: indice[idioma].proyectos.map((p) => (p.id === D.DESTACADOS[0] ? { ...p, miniatura: url } : p)) } : indice[idioma];
const ARNES = hayCodigo ? leer('src', 'arnes.js') : '';

// ── Piezas comunes ──
const seguro = (js) => js.replace(/<\/script/gi, '<\\/script');
const lib = (...p) => leer('node_modules', ...p);
const version = (p) => JSON.parse(leer('node_modules', p, 'package.json')).version;
const GSAP = `/* GSAP ${version('gsap')} · gsap.com · licencia estándar sin costo de GSAP */\n${lib('gsap', 'dist', 'gsap.min.js')}\n/* GSAP Flip */\n${lib('gsap', 'dist', 'Flip.min.js')}`;
const GRAFO = `/* force-graph ${version('force-graph')} · github.com/vasturiano/force-graph · licencia MIT */\n${lib('force-graph', 'dist', 'force-graph.min.js')}`;
const CSS = leer('src', 'estilos.css');
const arnes = { es: ARNES, en: Object.entries(EN.interfaz.arnes || {}).reduce((t, [de, a]) => { if (ARNES && !t.includes(de)) { console.error('src/arnes.js ya no contiene: ' + de); process.exit(1); } return t.replaceAll(de, a); }, ARNES) };
const propio = (idioma, extra) => `/* Iconos: Lucide ${version('lucide-static')} · lucide.dev · licencia ISC */\nconst ICONOS = ${JSON.stringify(ICONOS)};\nconst ARNES = ${JSON.stringify(arnes[idioma])};\n${extra}\n${datosJs[idioma]}\n${appJs[idioma]}\n`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const TXT = {
  es: { sitio: 'Technical Business Manager en Robotipy: automatización y agentes de IA. En este sitio están mis proyectos en ejecución, mi biblioteca y un árbol con lo que sé y me gusta saber.', local: 'es_CL', alt: 'Ignacio Damanes. Tres entradas: Ingeniería, Literatura y Eventos.' },
  en: { sitio: 'Technical Business Manager at Robotipy: automation and AI agents. This site has my projects running live, my library and a tree of what I know and like to learn.', local: 'en_US', alt: 'Ignacio Damanes. Three doors: Engineering, Reading and Events.' }
};

// ── Direcciones: las mismas reglas que src/app.js ──
const SEG = { ingenieria: 'engineering', conocimientos: 'knowledge', literatura: 'reading', mapa: 'map', libro: 'book', eventos: 'events', cv: 'resume', codigo: 'code', bitacora: 'log', estante: 'shelf', catalogo: 'catalog', empezar: 'start' };
function direccion(ruta, idioma) { const p = ruta ? ruta.split('/') : []; if (idioma === 'en') { if (p.length > 1 && (p[0] === 'ingenieria' || p[0] === 'literatura')) p[1] = SEG[p[1]] || p[1]; if (p.length) p[0] = SEG[p[0]] || p[0]; p.unshift('en'); } return '/' + p.join('/'); }

// ── Páginas: una por dirección, cada una con su título, su descripción y su imagen para compartir ──
function paginas(idioma) {
  const d = DATOS[idioma], en = idioma === 'en', L = [];
  const p = (ruta, titulo, texto, imagen) => L.push({ ruta, titulo, texto, imagen });
  p('', 'Ignacio Damanes', TXT[idioma].sitio, 'portada');
  p('ingenieria', en ? 'Engineering' : 'Ingeniería', en ? "What I've built and where I've worked on the technical side, plus a log that runs my GitHub projects day by day." : 'Lo que he construido y dónde he trabajado desde el lado técnico, y una bitácora que ejecuta mis proyectos de GitHub día por día.', 'ingenieria');
  p('ingenieria/bitacora', en ? 'Code log' : 'Bitácora de código', en ? 'Each row is a day I wrote code. Pick one and that day’s code runs inside the page.' : 'Cada fila es un día en que programé. Elige uno y el código de ese día se ejecuta dentro de la página.', 'ingenieria');
  p('conocimientos', en ? 'What I know and like to learn' : 'Lo que sé y me gusta saber', en ? 'What I studied, what I learned on the job and what I read for pleasure, in a single tree.' : 'Lo que estudié, lo que aprendí trabajando y lo que leo por gusto, en un solo árbol.', 'saber');
  d.RAMAS.concat(d.SABERES).forEach((s) => p('conocimientos/' + s.id, s.nombre + (en ? ' · What I know' : ' · Lo que sé'), s.texto, 'saber'));
  p('literatura', en ? 'Reading' : 'Literatura', en ? 'My library: a shelf to browse, a map to get lost in and reviews open to anyone.' : 'Mi biblioteca: un estante para hojear, un mapa para perderse y reseñas abiertas a quien quiera opinar.', 'literatura');
  [['empezar', en ? 'Where to start' : 'Por dónde empezar'], ['estante', en ? 'The shelf' : 'El estante'], ['catalogo', en ? 'The whole library' : 'Toda la biblioteca']].forEach((x) => p('literatura/' + x[0], x[1], en ? 'My library, book by book.' : 'Mi biblioteca, libro por libro.', 'literatura'));
  p('mapa', en ? 'The map of my reading' : 'El mapa de mis lecturas', en ? 'Each dot is a book; lines join the ones that share an author or themes.' : 'Cada punto es un libro; las líneas unen los que comparten autor o temas.', 'literatura');
  d.LIBROS.forEach((l) => p('libro/' + l.id, l.titulo + ', ' + l.autor, en ? '“' + l.titulo + '” by ' + l.autor + ': tags, neighboring books and visitor reviews.' : '«' + l.titulo + '», de ' + l.autor + ': etiquetas, libros vecinos y reseñas de visitantes.', 'libro-' + l.id));
  p('eventos', en ? 'Events' : 'Eventos', en ? 'Gatherings I’ve organized or helped make happen: TEDxVitacura and the “AI and the Future of Work” conference.' : 'Encuentros que he organizado o ayudado a sacar adelante: TEDxVitacura y el congreso «IA y el Futuro del Trabajo».', 'eventos');
  p('cv', en ? 'Résumé' : 'Currículum', en ? 'This section opens with a code.' : 'Esta sección se abre con un código.', 'portada');
  indice[idioma].proyectos.forEach((x) => p('codigo/' + x.id, x.titulo + (en ? ' · Code log' : ' · Bitácora de código'), x.resumen, 'ingenieria'));
  return L;
}
// Quién es, en el formato que leen los buscadores (schema.org): el cargo sale del primer trabajo de TRABAJOS
const persona = (idioma) => JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: 'Ignacio Damanes', url: SITIO + '/', jobTitle: DATOS[idioma].TRABAJOS[0].rol, worksFor: { '@type': 'Organization', name: DATOS[idioma].TRABAJOS[0].titulo }, sameAs: ['https://www.linkedin.com/in/idamanes', 'https://github.com/' + (indiceEs.usuario || 'itsdamanes')] }).replace(/</g, '\\u003c');
const imagenOg = (idioma, nombre) => { for (const c of ['og/' + idioma + '/' + nombre + '.png', 'og/' + idioma + '/' + nombre.replace(/^libro-.*/, 'literatura') + '.png', 'og/idamanes.png']) if (fs.existsSync(path.join(raiz, 'publicar', c))) return c; return 'og/idamanes.png'; };
function cabeza(idioma, pg, suelto) {
  const titulo = pg.ruta ? pg.titulo + ' · Ignacio Damanes' : pg.titulo, url = SITIO + direccion(pg.ruta, idioma), otro = idioma === 'en' ? 'es' : 'en', r = suelto ? '' : '/';
  return [`<title>${esc(titulo)}</title>`, `<meta name="description" content="${esc(pg.texto)}">`, `<link rel="canonical" href="${url}">`,
    `<link rel="alternate" hreflang="${idioma}" href="${url}">`, `<link rel="alternate" hreflang="${otro}" href="${SITIO + direccion(pg.ruta, otro)}">`, `<link rel="alternate" hreflang="x-default" href="${SITIO + direccion(pg.ruta, 'es')}">`,
    `<link rel="icon" href="${r}favicon.ico" sizes="32x32">`, `<link rel="icon" href="${suelto ? favicon : '/favicon.svg'}" type="image/svg+xml">`, `<link rel="apple-touch-icon" href="${r}apple-touch-icon.png">`,
    '<meta property="og:type" content="website">', `<meta property="og:locale" content="${TXT[idioma].local}">`, '<meta property="og:site_name" content="Ignacio Damanes">', `<meta property="og:title" content="${esc(titulo)}">`, `<meta property="og:description" content="${esc(pg.texto)}">`,
    `<meta property="og:url" content="${url}">`, `<meta property="og:image" content="${SITIO}/${imagenOg(idioma, pg.imagen)}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', `<meta property="og:image:alt" content="${esc(pg.ruta ? titulo : TXT[idioma].alt)}">`, '<meta name="twitter:card" content="summary_large_image">'].concat(pg.ruta || pg.perdida ? [] : `<script type="application/ld+json">${persona(idioma)}</script>`).join('\n');
}
const armar = (idioma, pg, o) => plantillaDe[idioma].replace('{{idioma}}', idioma).replace('{{atributos}}', o.atributos || '').replace('{{otra}}', esc(o.otra)).replaceAll('{{otro}}', idioma === 'en' ? 'es' : 'en')
  .replace('<!--CABEZA-->', () => cabeza(idioma, pg, o.suelto)).replace('<!--FUENTES-->', () => o.fuentes).replace('<!--CSS-->', () => o.css).replace('<!--CODIGO-->', () => o.codigo || '').replace('<!--JS-->', () => o.js);

// ── 1) vista-previa/: todo en un archivo por idioma ──
const ARCHIVO = { es: 'Idamanes_sitio_interactivo.html', en: 'Idamanes_sitio_interactivo_en.html' };
const GOOGLE = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&family=Space+Grotesk:wght@500;700&display=swap">';
const textosGz = zlib.gzipSync(Buffer.from(JSON.stringify(blobs), 'utf8'), { level: 9 }).toString('base64');
const escritos = [];
fs.mkdirSync(path.join(raiz, 'vista-previa'), { recursive: true });
for (const idioma of ['es', 'en']) {
  const otro = idioma === 'en' ? 'es' : 'en';
  const html = armar(idioma, paginas(idioma)[0], { suelto: true, otra: ARCHIVO[otro], fuentes: GOOGLE, css: '<style>\n' + CSS + '</style>',
    codigo: hayCodigo ? `<script type="application/json" id="codigo-indice">${JSON.stringify(conMiniatura(idioma, hayMiniatura && 'data:image/webp;base64,' + fs.readFileSync(miniatura, 'base64'))).replace(/</g, '\\u003c')}</script>\n<script type="text/plain" id="codigo-textos">${textosGz}</script>` : '',
    js: `<script>${seguro(GSAP)}</script>\n<script>${seguro(GRAFO)}</script>\n<script>\n${seguro(propio(idioma, 'const CV_CIFRADO = ' + JSON.stringify(CV[idioma]) + ';\nconst OTRO_ARCHIVO = ' + JSON.stringify(ARCHIVO[otro]) + ';'))}</script>` });
  fs.writeFileSync(path.join(raiz, 'vista-previa', ARCHIVO[idioma]), html); escritos.push(path.join(raiz, 'vista-previa', ARCHIVO[idioma]));
}

// ── 2) publicar/: una página por dirección y las partes pesadas en archivos con caché ──
const pub = (...p) => path.join(raiz, 'publicar', ...p);
['assets', 'datos', 'fuentes', 'en', 'ingenieria', 'literatura', 'libro', 'codigo', 'conocimientos'].forEach((c) => fs.rmSync(pub(c), { recursive: true, force: true }));
fs.readdirSync(pub()).filter((f) => f.endsWith('.html') || f === 'sitemap.xml' || f === 'robots.txt').forEach((f) => fs.rmSync(pub(f)));
const huella = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 10);
const guardar = (rel, contenido) => { const f = pub(rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, contenido); escritos.push(f); return '/' + rel; };
const conHuella = (nombre, ext, contenido) => guardar('assets/' + nombre + '.' + huella(contenido) + '.' + ext, contenido);
// fuentes propias (licencia SIL OFL): solo los juegos latinos; el navegador baja las que la página usa
const FUENTES = [['newsreader', 'Newsreader', 'standard', ['normal', 'italic'], '200 800'], ['inter', 'Inter', 'wght', ['normal'], '100 900'], ['space-grotesk', 'Space Grotesk', 'wght', ['normal'], '300 700']];
const RANGO = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', 'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' };
let cssFuentes = '', precarga = '';
for (const [paquete, familia, eje, estilos, pesos] of FUENTES) for (const estilo of estilos) for (const juego of ['latin-ext', 'latin']) {
  const nombre = `${paquete}-${juego}-${eje}-${estilo}.woff2`, origen = path.join(raiz, 'node_modules', '@fontsource-variable', paquete, 'files', nombre);
  fs.mkdirSync(pub('fuentes'), { recursive: true }); fs.copyFileSync(origen, pub('fuentes', nombre));
  cssFuentes += `@font-face{font-family:'${familia}';font-style:${estilo};font-weight:${pesos};font-display:swap;src:url(/fuentes/${nombre}) format('woff2');unicode-range:${RANGO[juego]}}\n`;
  if (juego === 'latin' && estilo === 'normal' && paquete !== 'space-grotesk') precarga += `<link rel="preload" as="font" type="font/woff2" crossorigin href="/fuentes/${nombre}">\n`;
}
// en publicar/ los estilos y el código propio van compactados (sin cambiar nombres); las fuentes legibles quedan en src/
const compacto = (texto, tipo) => esbuild.transformSync(texto, { loader: tipo, minify: true, legalComments: 'inline', target: tipo === 'js' ? 'es2020' : undefined }).code;
const urlCss = conHuella('estilos', 'css', compacto(cssFuentes + CSS, 'css')), urlGsap = conHuella('gsap', 'js', GSAP), urlGrafo = conHuella('grafo', 'js', GRAFO), urlTextos = hayCodigo ? conHuella('codigo', 'json', JSON.stringify(blobs)) : '';
let total = 0; const mapa = [];
for (const idioma of ['es', 'en']) {
  const otro = idioma === 'en' ? 'es' : 'en';
  guardar('datos/cv.' + idioma + '.json', JSON.stringify(CV[idioma]));
  const urlApp = conHuella('app.' + idioma, 'js', compacto(propio(idioma, 'const PARTES = ' + JSON.stringify({ grafo: urlGrafo, textos: urlTextos, cv: '/datos/cv.' + idioma + '.json' }) + ';\nconst CODIGO_INDICE = ' + JSON.stringify(conMiniatura(idioma, '/miniaturas/' + D.DESTACADOS[0] + '.webp')) + ';'), 'js'));
  const o = (pg, atributos) => ({ atributos: ' data-rutas' + (atributos || ''), otra: direccion(pg.ruta, otro), fuentes: precarga + '<link rel="preconnect" href="https://covers.openlibrary.org">\n<link rel="stylesheet" href="' + urlCss + '">', css: '', js: `<script defer src="${urlGsap}"></script>\n<script defer src="${urlApp}"></script>` });
  for (const pg of paginas(idioma)) {
    const d = direccion(pg.ruta, idioma).slice(1);
    guardar(d === '' ? 'index.html' : d === 'en' ? 'en/index.html' : d + '.html', armar(idioma, pg, o(pg))); total++;
    mapa.push(`<url><loc>${SITIO}${direccion(pg.ruta, idioma)}</loc><xhtml:link rel="alternate" hreflang="es" href="${SITIO}${direccion(pg.ruta, 'es')}"/><xhtml:link rel="alternate" hreflang="en" href="${SITIO}${direccion(pg.ruta, 'en')}"/></url>`);
  }
  if (idioma === 'es') guardar('404.html', armar('es', { ruta: '', perdida: true, titulo: 'Esa página no existe', texto: 'Esa página no existe.', imagen: 'portada' }, o({ ruta: '' }, ' data-perdida')).replace('<title>Esa página no existe</title>', '<title>Esa página no existe · Ignacio Damanes</title>\n<meta name="robots" content="noindex">'));
}
// ── Reseñas: la función que las guarda (con el controlador de Neon incluido) y el panel para moderarlas, en /moderar ──
const empaquetar = async (entrada, opciones) => (await esbuild.build({ entryPoints: [path.join(raiz, 'src', ...entrada)], bundle: true, write: false, legalComments: 'inline', logLevel: 'error', ...opciones })).outputFiles[0].text;
const [apiResenas, panel] = await Promise.all([
  empaquetar(['api', 'resenas.js'], { platform: 'node', format: 'esm', target: 'node20', minifySyntax: true, minifyWhitespace: true, define: { LIBROS_DEL_SITIO: JSON.stringify(Object.fromEntries(D.LIBROS.map((l) => [l.id, l.titulo]))), DOMINIO_DEL_SITIO: JSON.stringify(dominio) } }),
  empaquetar(['moderar.jsx'], { platform: 'browser', format: 'iife', target: 'es2020', minify: true, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' } })
]);
guardar('api/resenas.mjs', '// Lo genera "npm run build" a partir de src/api/resenas.js: los cambios se hacen allá.\n' + apiResenas);
guardar('moderar.html', leer('src', 'moderar.html').replace('{{estilos}}', urlCss).replace('{{guion}}', conHuella('moderar', 'js', panel)));
// ── El pueblo que gobiernan tres filósofos, en /pueblo (las reglas y las partidas están en pueblo/) ──
guardar('pueblo.html', leer('src', 'pueblo.html').replace('{{estilos}}', urlCss).replace('{{guion}}', conHuella('pueblo', 'js', await empaquetar(['pueblo.js'], { platform: 'browser', format: 'iife', target: 'es2020', minify: true }))));
guardar('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + mapa.join('\n') + '\n</urlset>\n');
guardar('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + SITIO + '/sitemap.xml\n');

// ── El texto del currículum no debe aparecer en claro en ningún archivo generado ──
const publico = [plantilla, datos, app, JSON.stringify(indiceEs), JSON.stringify(EN)].join('\n');
const privados = []; (function juntar(v) { if (typeof v === 'string') { if (v.length > 11 && !publico.includes(v)) privados.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(juntar); })([cvClaro.es, cvClaro.en]);
const conFuga = escritos.filter((f) => /\.(html|m?js|json|css|xml|txt)$/.test(f)).filter((f) => { const t = fs.readFileSync(f, 'utf8'); return privados.some((s) => t.includes(s) || t.includes(JSON.stringify(s).slice(1, -1))); });
if (conFuga.length) { escritos.forEach((f) => fs.rmSync(f, { force: true })); console.error('No se guardó el sitio: había datos del currículum a la vista en ' + conFuga.length + ' archivo(s).'); process.exit(1); }
const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
console.log('publicar/: ' + total + ' páginas en 2 idiomas | página: ' + kb(pub('index.html')) + ' | estilos: ' + kb(pub(urlCss.slice(1))) + ' | librería de animación: ' + kb(pub(urlGsap.slice(1))) + ' | grafo (solo en el mapa): ' + kb(pub(urlGrafo.slice(1))) + (urlTextos ? ' | código (solo en la bitácora): ' + kb(pub(urlTextos.slice(1))) : ''));
console.log('vista-previa/: ' + ARCHIVO.es + ' ' + kb(path.join(raiz, 'vista-previa', ARCHIVO.es)) + ' y ' + ARCHIVO.en + ' | dominio: ' + dominio + ' | ' + (conservarCv ? 'currículum: se conservó el que ya estaba cifrado' : 'datos privados revisados: ' + privados.length + ' · a la vista: ninguno'));
