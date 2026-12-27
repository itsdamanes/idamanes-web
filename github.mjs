// Conecta el sitio con GitHub: lee cada repositorio propio, commit por commit, y deja en
// src/codigo.json una versión de cada día de trabajo lista para ejecutarse dentro del sitio.
//
//   npm run github               actualiza desde GitHub y genera src/codigo.json
//   npm run github -- --sin-red  usa solo lo ya descargado en github/
//
// El código de los repositorios se lee y se compila, pero nunca se ejecuta en esta máquina.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const raiz = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(raiz, 'github'), CLONES = path.join(DIR, 'repos'), DEMOS = path.join(DIR, 'demos');
const px = path.posix;
const leerJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const ajustes = leerJson(path.join(DIR, 'ajustes.json'), {});
const estado = leerJson(path.join(DIR, 'estado.json'), {});      // resultado de probar cada demostración en un navegador
const SIN_RED = process.argv.includes('--sin-red');
const USUARIO = ajustes.usuario;
if (!USUARIO) { console.error('Falta "usuario" en github/ajustes.json'); process.exit(1); }

const huella = (t) => crypto.createHash('sha1').update(t).digest('hex').slice(0, 12);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const enScript = (js) => js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const comoDato = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
const humano = (s) => s.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
const plantilla = (n) => fs.readFileSync(path.join(DIR, 'plantillas', n), 'utf8');
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon', avif: 'image/avif' };
const EXTERNA = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;
const LIMITE_EN_LINEA = 60000;       // hojas de estilo y scripts locales más grandes se piden a la CDN
const VERSION = { react17: '17.0.2', react18: '18.3.1', propTypes: '15.8.1', bootstrap: '5.3.3' };
const npmCdn = (paquete, version, archivo) => `https://cdn.jsdelivr.net/npm/${paquete}@${version}/${archivo}`;

/* ═══════════ 1. Lista de repositorios y copias locales ═══════════ */
async function listaRepos() {
  const cache = path.join(DIR, 'repos.json');
  if (!SIN_RED) {
    try {
      const todos = [];
      for (let pagina = 1; pagina <= 10; pagina++) {
        const r = await fetch(`https://api.github.com/users/${USUARIO}/repos?per_page=100&page=${pagina}&sort=created&direction=asc`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'sitio-' + USUARIO }, signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw new Error('GitHub respondió ' + r.status);
        const d = await r.json(); todos.push(...d); if (d.length < 100) break;
      }
      const repos = todos.map((r) => ({ name: r.name, created_at: r.created_at, pushed_at: r.pushed_at, fork: r.fork, size: r.size, default_branch: r.default_branch, language: r.language, html_url: r.html_url }));
      fs.writeFileSync(cache, JSON.stringify({ usuario: USUARIO, leido: new Date().toISOString().slice(0, 10), repos }, null, 1));
      return repos;
    } catch (e) { console.warn('No pude leer la lista desde GitHub (' + e.message + '). Uso la que está guardada en github/repos.json.'); }
  }
  return leerJson(cache, { repos: [] }).repos;
}
function sincronizar(repo) {
  const dir = path.join(CLONES, repo.name), url = `https://github.com/${USUARIO}/${repo.name}.git`;
  if (!SIN_RED) {
    try {
      const op = { stdio: 'ignore', timeout: 240000 };
      if (!fs.existsSync(path.join(dir, '.git'))) { fs.mkdirSync(CLONES, { recursive: true }); execFileSync('git', ['clone', '--quiet', url, dir], op); }
      else { execFileSync('git', ['-C', dir, 'fetch', '--quiet', 'origin'], op); execFileSync('git', ['-C', dir, 'reset', '--quiet', '--hard', 'origin/' + repo.default_branch], op); }
    } catch (e) { if (fs.existsSync(path.join(dir, '.git'))) console.warn('  ' + repo.name + ': no se pudo actualizar; uso la copia que ya tenía.'); }
  }
  return fs.existsSync(path.join(dir, '.git'));
}
const git = (repo, args) => execFileSync('git', ['-C', path.join(CLONES, repo), ...args], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });

/* Los commits del proyecto: los hechos desde que se creó el repositorio (lo anterior viene de la plantilla). */
function commitsDe(repo) {
  let salida; try { salida = git(repo.name, ['log', '--no-merges', '--format=%H%x1f%aI%x1f%as%x1f%an%x1f%s']); } catch { return { propios: [], base: null }; }
  const todos = salida.trim().split('\n').filter(Boolean).map((l) => { const [sha, iso, fecha, autor, mensaje] = l.split('\x1f'); return { sha, iso, fecha, autor, mensaje }; });
  const desde = Date.parse(repo.created_at) - 36 * 3600e3;
  const propios = todos.filter((c) => Date.parse(c.iso) >= desde && !/\[bot\]$/.test(c.autor)).reverse();
  let base = null;
  if (propios.length && propios.length < todos.length) { try { base = git(repo.name, ['rev-parse', '--verify', '--quiet', propios[0].sha + '^']).trim() || null; } catch { base = null; } }
  return { propios, base };
}

/* ═══════════ 2. Los archivos de una versión ═══════════ */
function listar(dir, rel = '') {
  const fuera = [];
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isSymbolicLink()) { fs.rmSync(path.join(dir, r), { force: true, recursive: true }); continue; }   // un repositorio no puede apuntar a archivos de esta máquina
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.git') fuera.push(...listar(dir, r)); }
    else if (e.isFile()) fuera.push(r);
  }
  return fuera;
}
function contexto(repo, sha) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-'));
  const tar = execFileSync('git', ['-C', path.join(CLONES, repo), 'archive', '--format=tar', sha], { maxBuffer: 1024 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  execFileSync('tar', ['-x', '-C', dir, '--exclude=node_modules', '--no-same-owner'], { input: tar, stdio: ['pipe', 'ignore', 'ignore'] });
  const archivos = new Set(listar(dir));
  const porNombre = new Map(); archivos.forEach((f) => { const b = px.basename(f); porNombre.set(b, porNombre.has(b) ? null : f); });
  const cdn = (ruta) => `https://cdn.jsdelivr.net/gh/${USUARIO}/${repo}@${sha}/` + ruta.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  return {
    repo, sha, dir, archivos, cdn,
    carpetaCdn: (d) => cdn(d) + (d ? '/' : ''),
    existe: (f) => archivos.has(f),
    texto: (f) => fs.readFileSync(path.join(dir, f), 'utf8'),
    peso: (f) => fs.statSync(path.join(dir, f)).size,
    recurso(f) { const ext = px.extname(f).slice(1).toLowerCase(); return MIME[ext] && this.peso(f) <= 6000 ? `data:${MIME[ext]};base64,` + fs.readFileSync(path.join(dir, f)).toString('base64') : cdn(f); },
    // el archivo al que apunta una referencia escrita en el código (ruta relativa, absoluta, o solo el nombre)
    resolver(base, ref, raices = ['']) {
      let r = ref.replace(/[?#].*$/, ''); try { r = decodeURIComponent(r); } catch { /* se usa tal cual */ }
      if (!r) return null;
      const candidatos = r.startsWith('/') ? raices.map((x) => px.join(x, r.slice(1))) : [px.normalize(px.join(base, r))];
      for (const c of candidatos) if (archivos.has(c)) return c;
      return porNombre.get(px.basename(r)) || null;
    },
    cerrar: () => fs.rmSync(dir, { recursive: true, force: true })
  };
}

/* ═══════════ 3. Páginas HTML: se dejan en un solo documento ═══════════ */
const atributo = (tag, n) => { const m = new RegExp('\\s' + n + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? (m[1] ?? m[2] ?? m[3]) : null; };
const ponerAtributo = (tag, n, v) => tag.replace(new RegExp('(\\s' + n + '\\s*=\\s*)(?:"[^"]*"|\'[^\']*\'|[^\\s>]+)', 'i'), (_, a) => a + '"' + esc(v) + '"');
const dirDe = (f) => (px.dirname(f) === '.' ? '' : px.dirname(f));
function cssConUrls(ctx, css, rutaCss, raices) {
  return css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (todo, q, ref) => { if (EXTERNA.test(ref)) return todo; const f = ctx.resolver(dirDe(rutaCss), ref, raices); return f ? `url("${ctx.recurso(f)}")` : todo; });
}
function paginaVacia(html) {
  const cuerpo = (/<body\b[^>]*>([\s\S]*)<\/body>/i.exec(html) || [null, html])[1];
  return !/<(img|script|canvas|svg|input|button|video|iframe|form)\b/i.test(cuerpo) && !cuerpo.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').trim();
}
async function paginaEstatica(ctx, rutaHtml, raices = [''], html = null, omitirGuion = null) {
  const base = dirDe(rutaHtml);
  html = html ?? ctx.texto(rutaHtml);
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, a, css, c) => a + cssConUrls(ctx, css, rutaHtml, raices) + c);
  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = atributo(tag, 'href'); if (!href || EXTERNA.test(href)) return tag;
    const f = ctx.resolver(base, href, raices); if (!f) return tag;
    if (!/stylesheet/i.test(atributo(tag, 'rel') || '')) return ponerAtributo(tag, 'href', ctx.recurso(f));
    const css = ctx.texto(f);
    return css.length > LIMITE_EN_LINEA ? ponerAtributo(tag, 'href', ctx.cdn(f)) : `<style data-archivo="${esc(f)}">\n${cssConUrls(ctx, css, f, raices).replace(/<\/style/gi, '<\\/style')}\n</style>`;
  });
  const guiones = [];
  html = html.replace(/<script\b[^>]*>\s*<\/script>/gi, (tag) => {
    const src = atributo(tag, 'src'); if (!src || EXTERNA.test(src)) return tag;
    const f = ctx.resolver(base, src, raices); if (!f) return tag;
    if (omitirGuion && omitirGuion(f)) return '';            // el código fuente de una app entra compilado, no como archivo suelto
    guiones.push({ f, tipo: atributo(tag, 'type') }); return '\u0000guion' + (guiones.length - 1) + '\u0000';
  });
  for (let i = 0; i < guiones.length; i++) {
    const { f, tipo } = guiones[i]; let js = ctx.texto(f), fuera;
    if (tipo === 'module' && /(^|\n)\s*(import|export)\s[^\n]*['"]\.{1,2}\//.test(js)) {   // módulos con import: se juntan en uno
      const r = await esbuild.build({ entryPoints: [path.join(ctx.dir, f)], bundle: true, write: false, format: 'esm', platform: 'browser', target: ['es2019'], charset: 'utf8', logLevel: 'silent' });
      js = r.outputFiles[0].text;
    }
    if (js.length > LIMITE_EN_LINEA) fuera = `<script${tipo ? ` type="${esc(tipo)}"` : ''} src="${esc(ctx.cdn(f))}"></script>`;
    else fuera = `<script${tipo ? ` type="${esc(tipo)}"` : ''} data-archivo="${esc(f)}">\n${enScript(js)}\n</script>`;
    html = html.replace('\u0000guion' + i + '\u0000', () => fuera);
  }
  html = html.replace(/<(?:img|source|video|audio|embed|input)\b[^>]*>/gi, (tag) => {
    const src = atributo(tag, 'src'); if (!src || EXTERNA.test(src)) return tag;
    const f = ctx.resolver(base, src, raices); return f ? ponerAtributo(tag, 'src', ctx.recurso(f)) : tag;
  });
  return html;
}
/* Deja el lugar para el arnés del sitio (consola, enlaces, almacenamiento) y fija de dónde salen los archivos sueltos. */
function conArnes(html, baseCdn) {
  const extra = '<!--ARNES--><base href="' + esc(baseCdn) + '">';
  const m = /<head\b[^>]*>/i.exec(html) || /<html\b[^>]*>/i.exec(html) || /<!doctype[^>]*>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + extra + html.slice(m.index + m[0].length) : extra + html;
}

/* ═══════════ 4. Aplicaciones con paso de compilación (React, webpack, Vite) ═══════════ */
function detectarApps(ctx) {
  const apps = [];
  for (const f of ctx.archivos) {
    if (px.basename(f) !== 'package.json') continue;
    const r = dirDe(f), en = (p) => (r ? r + '/' : '') + p;
    let pkg = {}; try { pkg = JSON.parse(ctx.texto(f)); } catch { /* package.json ilegible */ }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    let app = null;
    if (ctx.existe(en('index.html'))) {                                     // Vite
      const tag = (ctx.texto(en('index.html')).match(/<script\b[^>]*>\s*<\/script>/gi) || []).find((t) => atributo(t, 'type') === 'module' && atributo(t, 'src') && !EXTERNA.test(atributo(t, 'src')));
      const e = tag && ctx.resolver(r, atributo(tag, 'src'), [r]);
      if (e) app = { tipo: 'vite', entrada: e, plantilla: en('index.html'), quitar: tag, raices: [en('public'), r], publica: en('public') };
    }
    if (!app && ctx.existe(en('webpack.config.js'))) {                      // webpack
      const cfg = ctx.texto(en('webpack.config.js'));
      const bloque = (/entry\s*:\s*(\[[\s\S]*?\]|["'][^"']+["'])/.exec(cfg) || [])[1] || '';
      const entradas = [...bloque.matchAll(/["']([^"']+\.(?:jsx?|tsx?|mjs))["']/g)].map((m) => ctx.resolver(r, m[1], [r])).filter(Boolean);
      const t = /template\s*:\s*["']([^"']+)["']/.exec(cfg);
      if (entradas.length) app = { tipo: 'webpack', entrada: entradas[entradas.length - 1], plantilla: t ? ctx.resolver(r, t[1], [r]) : null, raices: [r], publica: r };
    }
    if (!app && deps['react-scripts']) {                                    // Create React App
      const e = ['src/index.js', 'src/index.jsx', 'src/index.tsx'].map(en).find((x) => ctx.existe(x));
      if (e) app = { tipo: 'cra', entrada: e, plantilla: ctx.existe(en('public/index.html')) ? en('public/index.html') : null, raices: [en('public'), r], publica: en('public') };
    }
    if (!app && (deps.jest || /jest/.test((pkg.scripts || {}).test || ''))) {  // pruebas con Jest
      const pruebas = [...ctx.archivos].filter((x) => dirDe(x) === r && /(^|\/)(test|[^/]*\.(test|spec))\.js$/.test(x)).sort();
      if (pruebas.length) app = { tipo: 'jest', pruebas };
    }
    if (app) apps.push({ raiz: r, deps, ...app });
  }
  return apps.sort((a, b) => a.raiz.localeCompare(b.raiz));
}
async function construirApp(ctx, app) {
  const reactVer = /^\D*1[0-7]\./.test(app.deps.react || '') ? VERSION.react17 : VERSION.react18;
  const usa = new Set();
  const enlaces = {
    name: 'sitio',
    setup(b) {
      // Bootstrap, React y PropTypes no se empaquetan: la página los pide a la CDN
      b.onResolve({ filter: /^~?bootstrap\/dist\/css\/.+\.css$/ }, (a) => {
        if (a.kind === 'import-rule') return { path: npmCdn('bootstrap', VERSION.bootstrap, 'dist/css/bootstrap.min.css'), external: true };
        usa.add('bootstrap-css'); return { path: 'vacio', namespace: 'vacio' };
      });
      b.onResolve({ filter: /^(react|react-dom|react-dom\/client|prop-types|bootstrap|bootstrap\/dist\/js\/[\w.-]+|@popperjs\/core)$/ }, (a) => ({ path: a.path, namespace: 'global' }));
      b.onLoad({ filter: /.*/, namespace: 'global' }, (a) => {
        if (a.path === 'react') { usa.add('react'); return { contents: 'module.exports = window.React;', loader: 'js' }; }
        if (a.path.startsWith('react-dom')) { usa.add('react'); usa.add('react-dom'); return { contents: 'module.exports = window.ReactDOM;', loader: 'js' }; }
        if (a.path === 'prop-types') { usa.add('prop-types'); return { contents: 'module.exports = window.PropTypes;', loader: 'js' }; }
        usa.add('bootstrap-js'); return { contents: 'module.exports = window.bootstrap || {};', loader: 'js' };
      });
      b.onResolve({ filter: /^web-vitals$/ }, () => ({ path: 'nada', namespace: 'nada' }));   // telemetría: no hace falta en la demostración
      b.onLoad({ filter: /.*/, namespace: 'nada' }, () => ({ contents: 'module.exports = new Proxy({}, { get: function () { return function () {}; } });', loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'vacio' }, () => ({ contents: '', loader: 'js' }));
      // imágenes y tipografías: quedan como direcciones hacia el propio repositorio
      b.onResolve({ filter: /\.(png|jpe?g|gif|webp|svg|ico|avif|bmp|woff2?|ttf|eot|otf|mp4|webm|mp3)([?#].*)?$/i }, (a) => {
        if (EXTERNA.test(a.path)) return { path: a.path, external: true };
        const base = path.relative(ctx.dir, a.resolveDir).split(path.sep).join('/');
        const f = ctx.resolver(base, a.path, app.raices);
        if (!f) return { path: a.path, external: true };
        const url = ctx.recurso(f);
        return a.kind === 'url-token' ? { path: url, external: true } : { path: url, namespace: 'recurso' };
      });
      b.onLoad({ filter: /.*/, namespace: 'recurso' }, (a) => ({ contents: 'module.exports = ' + JSON.stringify(a.path) + ';', loader: 'js' }));
    }
  };
  const res = await esbuild.build({
    entryPoints: [path.join(ctx.dir, app.entrada)], bundle: true, write: false, outdir: path.join(ctx.dir, '__salida'), format: 'iife', platform: 'browser', target: ['es2019'],
    minify: true, legalComments: 'none', charset: 'utf8', jsx: 'transform', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment', loader: { '.js': 'jsx' },
    define: { 'process.env.NODE_ENV': '"production"', 'process.env.PUBLIC_URL': '""', 'import.meta.env': '{"MODE":"production","PROD":true,"DEV":false,"BASE_URL":"/"}' },
    logLevel: 'silent', plugins: [enlaces]
  });
  let js = '', css = '';
  for (const o of res.outputFiles) { if (o.path.endsWith('.js')) js += o.text; else if (o.path.endsWith('.css')) css += o.text; }
  if (/\bReact\.createElement\b/.test(js)) usa.add('react');
  // rutas absolutas hacia la carpeta pública del proyecto ("/assets/foto.jpg")
  const publica = (t) => t.replace(/(["'`(])(\/[^"'`()\s?#]+\.(?:png|jpe?g|gif|webp|svg|ico|avif|mp4|webm))/gi, (todo, q, p) => {
    const f = app.raices.map((r) => px.join(r, p.slice(1))).find((x) => ctx.existe(x)); return f ? q + ctx.recurso(f) : todo;
  });
  let html = app.plantilla ? ctx.texto(app.plantilla) : '<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(ctx.repo) + '</title>\n</head>\n<body>\n<div id="root"></div>\n<div id="app"></div>\n</body>\n</html>';
  if (app.quitar) html = html.replace(app.quitar, () => '');
  if (app.tipo === 'cra') html = html.replace(/%PUBLIC_URL%/g, () => ctx.cdn(app.publica));
  const fuente = (f) => f === app.entrada || ['src', 'dist', 'build'].some((d) => f.startsWith(px.join(app.raiz, d) + '/'));
  html = publica(await paginaEstatica(ctx, app.plantilla || px.join(app.raiz, 'index.html'), app.raices, html, fuente));
  let cabeza = '', pie = '';
  if (usa.has('bootstrap-css') && !/<link[^>]+bootstrap[^>]*\.css/i.test(html)) cabeza += `<link rel="stylesheet" href="${npmCdn('bootstrap', VERSION.bootstrap, 'dist/css/bootstrap.min.css')}">\n`;
  if (css.trim()) cabeza += '<style data-origen="estilos del proyecto">\n' + publica(css).replace(/<\/style/gi, '<\\/style') + '</style>\n';
  const deCdn = (url) => `<script crossorigin="anonymous" src="${url}"></script>\n`;
  if (usa.has('react')) pie += deCdn(npmCdn('react', reactVer, 'umd/react.production.min.js'));
  if (usa.has('react-dom')) pie += deCdn(npmCdn('react-dom', reactVer, 'umd/react-dom.production.min.js'));
  if (usa.has('prop-types')) pie += deCdn(npmCdn('prop-types', VERSION.propTypes, 'prop-types.min.js'));
  if (usa.has('bootstrap-js') && !/<script[^>]+bootstrap[^>]*\.js/i.test(html)) pie += deCdn(npmCdn('bootstrap', VERSION.bootstrap, 'dist/js/bootstrap.bundle.min.js'));
  pie += '<script data-origen="proyecto compilado">\n' + enScript(publica(js)) + '</script>\n';
  html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, () => cabeza + '</head>') : cabeza + html;
  html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, () => pie + '</body>') : html + pie;
  return html;
}

/* ═══════════ 5. Pruebas, programas de consola y cuadernos ═══════════ */
function paginaPruebas(ctx, app) {
  const archivos = {};
  for (const f of ctx.archivos) if (/\.(js|json)$/.test(f) && (app.raiz === '' || f.startsWith(app.raiz + '/')) && !/(^|\/)package(-lock)?\.json$/.test(f) && ctx.peso(f) < 40000) archivos[app.raiz ? f.slice(app.raiz.length + 1) : f] = /\.json$/.test(f) ? 'module.exports = ' + ctx.texto(f) + ';' : ctx.texto(f);
  const pruebas = app.pruebas.map((f) => (app.raiz ? f.slice(app.raiz.length + 1) : f));
  return plantilla('pruebas.html').replace('/*ARCHIVOS*/', () => comoDato(archivos)).replace('/*PRUEBAS*/', () => comoDato(pruebas));
}
function paginaConsola(ctx, f) {
  return plantilla('consola.html').replace(/\/\*NOMBRE\*\//g, () => esc(px.basename(f))).replace('/*CODIGO*/', () => enScript(ctx.texto(f)));
}
function celdasDe(ctx, f) {
  const nb = JSON.parse(ctx.texto(f)), corto = (t, n) => (t.length > n ? t.slice(0, n) + '\n…' : t), une = (x) => (Array.isArray(x) ? x.join('') : String(x ?? ''));
  return (nb.cells || []).map((c) => {
    if (c.cell_type === 'markdown') return { t: 'md', s: une(c.source) };
    if (c.cell_type !== 'code') return null;
    const o = (c.outputs || []).map((s) => {
      if (s.output_type === 'stream') return { x: corto(une(s.text), 6000) };
      if (s.output_type === 'error') return { x: corto((s.traceback || [s.ename + ': ' + s.evalue]).join('\n').replace(/\u001b\[[0-9;]*m/g, ''), 3000), err: 1 };
      const d = s.data || {};
      if (d['image/png']) return { img: 'data:image/png;base64,' + une(d['image/png']).replace(/\s+/g, '') };
      if (d['text/html'] && une(d['text/html']).length < 20000) return { html: une(d['text/html']) };
      return d['text/plain'] ? { x: corto(une(d['text/plain']), 6000) } : null;
    }).filter(Boolean);
    return { t: 'py', s: une(c.source), o };
  }).filter(Boolean);
}
const paginaCuaderno = (ctx, f) => plantilla('cuaderno.html').replace('/*NOMBRE*/', () => esc(px.basename(f))).replace('/*CELDAS*/', () => comoDato(celdasDe(ctx, f)));

/* ═══════════ 6. Qué se puede ejecutar en una versión ═══════════ */
const NO_DEMO = /(^|\/)(node_modules|dist|build|docs|\.learn|\.devcontainer|\.github)\//;
async function demosDe(ctx) {
  const demos = [], avisos = [];
  const apps = detectarApps(ctx);
  const enApp = (f) => apps.some((a) => a.tipo !== 'jest' && (a.raiz === '' || f.startsWith(a.raiz + '/')));
  const esIndex = (f) => px.basename(f).toLowerCase() === 'index.html';
  const paginas = [...ctx.archivos].filter((f) => /\.html?$/i.test(f) && !NO_DEMO.test(f) && !enApp(f)).sort((a, b) => esIndex(b) - esIndex(a) || a.split('/').length - b.split('/').length || a.localeCompare(b));
  for (const f of paginas.slice(0, 4)) {
    if (paginaVacia(ctx.texto(f))) { avisos.push(f + ': la página no tiene contenido'); continue; }
    demos.push({ nombre: px.basename(f), modo: 'pagina', html: conArnes(await paginaEstatica(ctx, f), ctx.carpetaCdn(dirDe(f))) });
  }
  for (const app of apps) {
    const nombre = (ajustes.apps || {})[px.join(ctx.repo, app.raiz)] || (app.raiz ? humano(px.basename(app.raiz)) : null);
    try {
      if (app.tipo === 'jest') demos.push({ nombre: nombre || 'Pruebas', modo: 'pruebas', html: conArnes(paginaPruebas(ctx, app), ctx.carpetaCdn(app.raiz)) });
      else demos.push({ nombre: nombre || 'Aplicación', modo: 'pagina', compilado: app.tipo, html: conArnes(await construirApp(ctx, app), ctx.carpetaCdn(app.publica && [...ctx.archivos].some((x) => x.startsWith(app.publica + '/')) ? app.publica : app.raiz)) });
    } catch (e) { avisos.push((app.raiz || 'raíz') + ': no se pudo compilar (' + String((e.errors && e.errors[0] && e.errors[0].text) || e.message).slice(0, 160) + ')'); }
  }
  if (!demos.length && !apps.length) {
    for (const f of [...ctx.archivos].filter((x) => !x.includes('/') && /\.(js|mjs)$/.test(x) && ctx.peso(x) < 40000).sort().slice(0, 3)) demos.push({ nombre: f, modo: 'consola', html: conArnes(paginaConsola(ctx, f), ctx.carpetaCdn('')) });
  }
  for (const f of [...ctx.archivos].filter((x) => /\.ipynb$/.test(x) && !NO_DEMO.test(x)).sort().slice(0, 3)) {
    try { demos.push({ nombre: px.basename(f), modo: 'cuaderno', html: conArnes(paginaCuaderno(ctx, f), ctx.carpetaCdn(dirDe(f))) }); } catch (e) { avisos.push(f + ': el cuaderno no se pudo leer'); }
  }
  return { demos, avisos, apps };
}

/* ═══════════ 7. El código que se muestra al lado ═══════════ */
const ES_TEXTO = /\.(html?|css|scss|js|jsx|mjs|cjs|ts|tsx|json|py|txt|csv|readme|md)$/i;
const NO_FUENTE = /(^|\/)(node_modules|dist|build|docs|\.learn|\.devcontainer|\.vscode|\.github|_utils|bootstrap-[^/]*-dist)\/|(^|\/)(package(-lock)?\.json|yarn\.lock|\.DS_Store|\.eslintrc(\.cjs)?|\.gitignore|\.gitpod\.yml|\.htaccess|CHANGELOG\.md|README\.md|vite\.config\.js|webpack\.config\.js|deploy-to-github\.js|manifest\.json|robots\.txt|setupTests\.js|reportWebVitals\.js|App\.test\.js)$/i;
const ORDEN = ['html', 'htm', 'jsx', 'js', 'mjs', 'ts', 'tsx', 'py', 'css', 'scss', 'json', 'csv', 'md', 'txt', 'readme'];
function fuentesDe(ctx, repo, base) {
  let cambiados = null;
  if (base) { try { cambiados = new Set(git(repo, ['diff', '--name-only', '--no-renames', '-z', base, ctx.sha]).split('\0').filter(Boolean)); } catch { cambiados = null; } }
  const lista = [...ctx.archivos].filter((f) => ES_TEXTO.test(f) && !NO_FUENTE.test(f) && (!cambiados || cambiados.has(f)) && ctx.peso(f) > 0)
    .sort((a, b) => ORDEN.indexOf(px.extname(a).slice(1).toLowerCase()) - ORDEN.indexOf(px.extname(b).slice(1).toLowerCase()) || a.split('/').length - b.split('/').length || a.localeCompare(b));
  const fuera = []; let total = 0;
  for (const f of lista.slice(0, 14)) {
    let t = ctx.texto(f); if (t.includes('\u0000')) continue;
    if (t.length > 30000) t = t.slice(0, 30000) + '\n… (archivo recortado: sigue en GitHub)';
    if (total + t.length > 140000) break; total += t.length; fuera.push([f, t]);
  }
  for (const f of [...ctx.archivos].filter((x) => /\.ipynb$/.test(x) && !NO_DEMO.test(x)).slice(0, 2)) {   // de un cuaderno se muestran sus celdas de código
    try { const codigo = celdasDe(ctx, f).filter((c) => c.t === 'py').map((c, i) => '# Celda ' + (i + 1) + '\n' + c.s.trim()).join('\n\n\n'); if (codigo) fuera.unshift([px.basename(f).replace(/\.ipynb$/, '') + ' (celdas).py', codigo]); } catch { /* cuaderno ilegible */ }
  }
  return fuera;
}
function tecnologiasDe(ctx, apps, demos) {
  const hay = (re) => [...ctx.archivos].some((f) => re.test(f) && !NO_FUENTE.test(f));
  const deps = Object.assign({}, ...apps.map((a) => a.deps || {}));
  const bootstrap = deps.bootstrap || demos.some((d) => /bootstrap/i.test(d.html)) ? ['Bootstrap'] : [];
  if (deps.react) return ['React', ...bootstrap];
  if (hay(/\.(py|ipynb)$/i)) return ['Python'];
  if (hay(/\.(js|jsx|mjs)$/i)) return ['JavaScript', ...(apps.some((a) => a.tipo === 'jest') ? ['Jest'] : []), ...(hay(/\.html?$/i) && !apps.length ? ['HTML', 'CSS'] : []), ...bootstrap];
  return ['HTML', 'CSS', ...bootstrap];
}

/* ═══════════ 8. Todo junto ═══════════ */
const repos = (await listaRepos()).filter((r) => !r.fork);
const blobs = [], indice = new Map();
const guardar = (t) => { if (!indice.has(t)) { indice.set(t, blobs.length); blobs.push(t); } return indice.get(t); };
const proyectos = [], informe = [];
fs.rmSync(DEMOS, { recursive: true, force: true }); fs.mkdirSync(DEMOS, { recursive: true });
const propios = new Set(ajustes.autores || []);

for (const repo of repos) {
  const nota = { repo: repo.name, versiones: [] }; informe.push(nota);
  if ((ajustes.ocultar || {})[repo.name]) { nota.fuera = 'oculto en ajustes.json: ' + ajustes.ocultar[repo.name]; continue; }
  if (!sincronizar(repo)) { nota.fuera = 'no se pudo descargar'; continue; }
  const { propios: commits, base } = commitsDe(repo);
  if (!commits.length) { nota.fuera = 'sin commits propios (vacío o solo la plantilla)'; continue; }
  const versiones = []; let tec = [];
  for (const c of commits) {
    if ((ajustes.ocultarVersiones || []).includes(repo.name + '@' + c.sha.slice(0, 7))) { nota.versiones.push({ sha: c.sha.slice(0, 7), fecha: c.fecha, mensaje: c.mensaje, demos: [], descartadas: [], avisos: ['oculta en ajustes.json'] }); continue; }
    const ctx = contexto(repo.name, c.sha), v = { sha: c.sha.slice(0, 7), fecha: c.fecha, mensaje: c.mensaje, demos: [], descartadas: [], avisos: [] };
    try {
      const { demos, avisos, apps } = await demosDe(ctx);
      v.avisos = avisos;
      const buenas = [];
      for (const d of demos) {
        if ((ajustes.plantillas || []).some((marca) => d.html.includes(marca))) { v.descartadas.push({ nombre: d.nombre, huella: '', error: 'es la página inicial de la plantilla, sin cambios visibles' }); continue; }
        const h = huella(d.html); fs.writeFileSync(path.join(DEMOS, h + '.html'), d.html);
        const e = estado[h]; d.huella = h;
        if (e && e.ok === false) v.descartadas.push({ nombre: d.nombre, huella: h, error: e.error }); else { buenas.push(d); v.demos.push({ nombre: d.nombre, modo: d.modo, huella: h, probada: !!e }); }
      }
      if (buenas.length) {
        tec = tecnologiasDe(ctx, apps, buenas);
        versiones.push({
          sha: c.sha.slice(0, 7), fecha: c.fecha, t: Math.round(Date.parse(c.iso) / 1000), mensaje: c.mensaje.slice(0, 140), ...(propios.size && !propios.has(c.autor) ? { colab: 1 } : {}),
          demos: buenas.map((d) => ({ nombre: d.nombre, modo: d.modo, ...(d.compilado ? { compilado: d.compilado } : {}), html: guardar(d.html) })),
          archivos: fuentesDe(ctx, repo.name, base).map(([f, t]) => [f, guardar(t)])
        });
      }
    } catch (e) { v.avisos.push('error al preparar la versión: ' + e.message); }
    finally { ctx.cerrar(); }
    nota.versiones.push(v);
  }
  if (!versiones.length) { nota.fuera = 'ninguna versión se puede ejecutar'; continue; }
  const a = (ajustes.proyectos || {})[repo.name] || {};
  const familia = tec[0] === 'React' ? 'react' : tec[0] === 'Python' ? 'python' : tec[0] === 'JavaScript' ? 'js' : 'web';
  proyectos.push({ id: repo.name, titulo: a.titulo || humano(repo.name), resumen: a.resumen || '', tec, familia, url: repo.html_url, versiones });
}
if (!proyectos.length) { console.error('No se pudo preparar ningún proyecto (¿sin conexión y sin copias en github/repos?). Se conserva el src/codigo.json que ya había.'); process.exit(1); }
proyectos.sort((a, b) => a.versiones[0].t - b.versiones[0].t);
const salida = { usuario: USUARIO, generado: new Date().toISOString().slice(0, 10), blobs, proyectos };
fs.writeFileSync(path.join(raiz, 'src', 'codigo.json'), JSON.stringify(salida));
fs.writeFileSync(path.join(DIR, 'informe.json'), JSON.stringify(informe, null, 1));
const nVersiones = proyectos.reduce((s, p) => s + p.versiones.length, 0);
console.log(`src/codigo.json: ${proyectos.length} proyectos, ${nVersiones} versiones, ${blobs.length} textos, ${(JSON.stringify(salida).length / 1024).toFixed(0)} KB`);
for (const n of informe) {
  const sinProbar = n.versiones.reduce((s, v) => s + v.demos.filter((d) => !d.probada).length, 0), malas = n.versiones.reduce((s, v) => s + v.descartadas.length, 0);
  console.log('  ' + (n.fuera ? '–' : '✓') + ' ' + n.repo + (n.fuera ? ': ' + n.fuera : ': ' + n.versiones.filter((v) => v.demos.length).length + ' de ' + n.versiones.length + ' versiones') + (malas ? ` | ${malas} descartadas por fallar` : '') + (sinProbar ? ` | ${sinProbar} sin probar` : ''));
  n.versiones.forEach((v) => v.avisos.forEach((x) => console.log('      aviso ' + v.sha + ': ' + x)));
}
