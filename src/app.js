'use strict';
/* ═══════════ Utilidades ═══════════ */
const $ = (id) => document.getElementById(id);
const SIN_MOV = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsapOk = typeof gsap !== 'undefined';
const flipOk = gsapOk && typeof Flip !== 'undefined';
if (flipOk) gsap.registerPlugin(Flip);

/* ═══════════ Direcciones ═══════════
   Dentro del código las rutas son siempre las canónicas, en español ("libro/fundacion"). En el sitio publicado se
   muestran como direcciones reales (/libro/fundacion, o /en/book/fundacion en inglés); en el archivo suelto, con #. */
const IDIOMA = document.documentElement.lang === 'en' ? 'en' : 'es';
const LOCAL = IDIOMA === 'en' ? 'en-US' : 'es-CL';
const EN_RUTAS = document.documentElement.hasAttribute('data-rutas') && /^https?:$/.test(location.protocol);
const SEGMENTOS = { ingenieria: 'engineering', conocimientos: 'knowledge', literatura: 'reading', mapa: 'map', libro: 'book', eventos: 'events', cv: 'resume', codigo: 'code', bitacora: 'log', estante: 'shelf', catalogo: 'catalog', empezar: 'start', 'no-contarme': 'dont-count-me', contarme: 'count-me' };
const SEGMENTOS_ES = {}; Object.keys(SEGMENTOS).forEach((k) => { SEGMENTOS_ES[SEGMENTOS[k]] = k; });
const conSub = (s) => s === 'ingenieria' || s === 'literatura';
function direccion(ruta, idioma) {
  ruta = String(ruta).replace(/^#?\/?/, '').replace(/\/+$/, '');
  if (!EN_RUTAS) return '#/' + ruta;
  const p = ruta ? ruta.split('/') : [];
  if ((idioma || IDIOMA) === 'en') { if (p.length > 1 && conSub(p[0])) p[1] = SEGMENTOS[p[1]] || p[1]; if (p.length) p[0] = SEGMENTOS[p[0]] || p[0]; p.unshift('en'); }
  return '/' + p.join('/');
}
function rutaActual() {
  if (!EN_RUTAS) return location.hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  const p = location.pathname.replace(/^\/+|\/+$/g, '').split('/');
  if (p[0] === 'en') p.shift();
  if (IDIOMA === 'en' && p.length) { p[0] = SEGMENTOS_ES[p[0]] || p[0]; if (p.length > 1 && conSub(p[0])) p[1] = SEGMENTOS_ES[p[1]] || p[1]; }
  return p.join('/');
}
/* Ir a una ruta. Con "reemplazar" solo cambia la dirección, sin volver a pintar. */
function irA(ruta, reemplazar) {
  const d = direccion(ruta);
  if (reemplazar) { try { history.replaceState(null, '', d); } catch (e) { /* la dirección queda como está */ } return; }
  if (!EN_RUTAS) { if (location.hash === d || (d === '#/' && !location.hash)) navegar(); else location.hash = d; return; }
  if (d !== location.pathname) history.pushState(null, '', d);
  navegar();
}
const rutaDe = (a) => a.dataset.ruta || a.getAttribute('href');
if (EN_RUTAS) {          // los enlaces se escriben como "#/ruta"; aquí pasan a ser direcciones reales, también los que se crean después
  const fijar = (a) => { const r = a.getAttribute('href'); a.dataset.ruta = r; a.setAttribute('href', direccion(r)); };
  const revisar = (n) => { if (n.nodeType !== 1) return; if (n.matches('a[href^="#/"]')) fijar(n); n.querySelectorAll('a[href^="#/"]').forEach(fijar); };
  revisar(document.body);
  new MutationObserver((ms) => ms.forEach((m) => { if (m.type === 'attributes') revisar(m.target); else m.addedNodes.forEach(revisar); })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
}
/* Partes que se cargan solo cuando hacen falta (en el archivo suelto ya vienen dentro) */
const PARTES_SITIO = typeof PARTES !== 'undefined' ? PARTES : {};
const guiones = {};
function cargarGuion(url) { return guiones[url] || (guiones[url] = new Promise((ok, mal) => { const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = () => { delete guiones[url]; mal(new Error('no cargó ' + url)); }; document.head.appendChild(s); })); }

function crear(etq, clase, texto) { const e = document.createElement(etq); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; }
function icono(nombre) { const t = document.createElement('template'); t.innerHTML = ICONOS[nombre] || ''; return t.content.firstElementChild; }
function semilla(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function azar(s) { let a = s >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function normal(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
function miles(n) { return n.toLocaleString(LOCAL); }
function estrellasTexto(n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
function enLista(palabras) { return palabras.length < 2 ? palabras.join('') : palabras.slice(0, -1).join(', ') + ' y ' + palabras[palabras.length - 1]; }

const estado = { filtro: 'todos', etiqueta: null, busca: '', orden: 'tema', ordenEstante: 'tema', nota: 0, libro: null, todos: false, resenas: {} };
const PORID = {};
LIBROS.forEach((l, i) => { PORID[l.id] = l; l.i = i; });
function resenasDe(id) { const r = estado.resenas[id]; return Array.isArray(r) ? r : []; }
function mediaNum(lista) { const con = lista.filter((x) => x.nota > 0); return con.length ? con.reduce((s, x) => s + x.nota, 0) / con.length : 0; }
function mediaTexto(lista) { const m = mediaNum(lista); return m ? (IDIOMA === 'en' ? m.toFixed(1) : m.toFixed(1).replace('.', ',')) : ''; }

/* ═══════════ Reseñas de visitantes: las guarda /api/resenas y se ven cuando Ignacio las aprueba (en /moderar) ═══════════
   situacion: 'cargando', 'listas', 'caidas' (no respondieron) o 'apagadas' (en el archivo suelto, o si el sitio no tiene
   base de datos: ahí no se ofrece dejar una reseña que nadie leería). */
const Resenas = (function () {
  let situacion = EN_RUTAS ? 'cargando' : 'apagadas', pedida = false;
  async function cargar() {
    if (pedida || situacion === 'apagadas') return; pedida = true;
    try {
      const r = await fetch('/api/resenas'), d = await r.json().catch(() => ({}));
      if (r.ok && d.libros) { estado.resenas = d.libros; situacion = 'listas'; }
      else situacion = r.status === 404 || d.error === 'sin-base' ? 'apagadas' : 'caidas';
    } catch (e) { situacion = 'caidas'; }
    if (situacion === 'caidas') pedida = false;          // se vuelve a intentar en la visita siguiente
    pintarResumen(); pintarOrden(); if (hay()) pintarRejilla(false); if (estado.libro) pintarOpiniones(PORID[estado.libro]);
  }
  async function enviar(resena) {          // '' si llegó; si no, por qué
    try {
      const r = await fetch('/api/resenas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(resena) });
      return r.ok ? '' : r.status === 429 ? 'espera' : 'falla';
    } catch (e) { return 'falla'; }
  }
  const hay = () => LIBROS.some((l) => resenasDe(l.id).length);
  return { cargar, enviar, hay, situacion: () => situacion };
})();

/* ═══════════ La red: enlaces por autor y etiquetas compartidas ═══════════ */
const ARISTAS = [];
const VECINOS = {};
(function () {
  const pares = [];
  for (let i = 0; i < LIBROS.length; i++) for (let j = i + 1; j < LIBROS.length; j++) {
    const a = LIBROS[i], b = LIBROS[j];
    const comunes = a.etiquetas.filter((e) => b.etiquetas.includes(e));
    const mismoAutor = a.autor === b.autor;
    const peso = comunes.length + (mismoAutor ? 2 : 0);
    if (peso > 0) pares.push({ a: a.id, b: b.id, peso, comunes, mismoAutor });
  }
  const grado = {}; LIBROS.forEach((l) => { grado[l.id] = 0; VECINOS[l.id] = []; });
  const usar = new Set();
  const sumar = (p) => { usar.add(p); grado[p.a]++; grado[p.b]++; };
  pares.filter((p) => p.peso >= 2).forEach(sumar);
  LIBROS.forEach((l) => {  // nadie queda aislado: completa con sus mejores vínculos de una sola etiqueta
    if (grado[l.id] >= 2) return;
    pares.filter((p) => !usar.has(p) && (p.a === l.id || p.b === l.id)).sort((x, y) => y.peso - x.peso).slice(0, 2 - grado[l.id]).forEach(sumar);
  });
  usar.forEach((p) => {
    ARISTAS.push(p);
    VECINOS[p.a].push({ id: p.b, peso: p.peso, comunes: p.comunes, mismoAutor: p.mismoAutor });
    VECINOS[p.b].push({ id: p.a, peso: p.peso, comunes: p.comunes, mismoAutor: p.mismoAutor });
  });
  LIBROS.forEach((l) => VECINOS[l.id].sort((x, y) => y.peso - x.peso));
})();
function loQueComparten(v) { return (v.mismoAutor ? 'Mismo autor' + (v.comunes.length ? '; ' : '') : '') + (v.comunes.length ? 'comparten ' + enLista(v.comunes) : ''); }

/* ═══════════ Tapas: la portada pública o una dibujada ═══════════ */
function tapa(l, grande, conAlt) {
  // Siempre se dibuja una tapa; la foto (de Open Library, o una tuya) se pone encima solo cuando termina de cargar.
  const d = crear('div', 'tapa t-' + l.tema + (grande ? ' grande' : '')), dibujo = crear('div', 'tapa-dibujo');
  const h = semilla(l.id);
  d.style.setProperty('--d', (52 + h % 38) + '%'); d.style.setProperty('--px', (8 + (h >>> 4) % 50) + '%'); d.style.setProperty('--py', (30 + (h >>> 9) % 40) + '%');
  dibujo.setAttribute('aria-hidden', 'true');
  dibujo.appendChild(crear('span', 'tapa-titulo', l.titulo)); dibujo.appendChild(crear('span', 'tapa-autor', l.autor)); d.appendChild(dibujo);
  if (l.portada) {
    const img = new Image();
    img.alt = conAlt ? 'Portada de «' + l.titulo + '»' : '';
    img.decoding = 'async'; if (!grande) img.loading = 'lazy';
    if (l.recorte) img.style.aspectRatio = l.recorte;
    img.addEventListener('load', () => {
      if (img.naturalWidth < 20) { img.remove(); return; }            // Open Library responde 1×1 cuando no tiene la portada
      d.classList.add('con-imagen');
    });
    img.addEventListener('error', () => img.remove());
    const propia = typeof l.portada === 'string', foto = (talla) => propia ? l.portada : 'https://covers.openlibrary.org/b/id/' + l.portada + '-' + talla + '.jpg';
    if (!grande && !propia) img.srcset = foto('M') + ' 1x, ' + foto('L') + ' 2x';   // la M mide 180 px de ancho: en pantallas finas se vería borrosa
    img.src = foto(grande ? 'L' : 'M');
    d.appendChild(img);
  }
  return d;
}
function muestra(tema) { return crear('span', 'muestra t-' + tema); }
function notaTexto(id) { const r = resenasDe(id); const m = mediaTexto(r); return r.length ? (m ? '★ ' + m + ', ' : '') + plural(r.length, 'reseña', 'reseñas') : ''; }

/* ═══════════ Transición compartida: del lomo o la tapa a la página del libro ═══════════ */
let flipEstado = null;
function recordarOrigen(el, id) {
  if (!flipOk || SIN_MOV || !el) { flipEstado = null; return; }
  el.dataset.flipId = 'libro-' + id; flipEstado = Flip.getState(el); delete el.dataset.flipId;
}
function fichaLibro(l, pie) {
  const a = crear('a', 'ficha-libro'); a.href = '#/libro/' + l.id;
  const t = tapa(l); a.appendChild(t);
  a.appendChild(crear('span', 'fl-titulo', l.titulo)); a.appendChild(crear('span', 'fl-autor', l.autor));
  const nota = pie || notaTexto(l.id); if (nota) a.appendChild(crear('span', 'fl-nota', nota));
  a.addEventListener('click', () => recordarOrigen(t, l.id));
  return a;
}

/* ═══════════ Globo de los lomos ═══════════ */
function mostrarGlobo(el, l) {
  const g = $('globo'); g.textContent = '';
  g.appendChild(crear('b', null, l.titulo)); g.appendChild(document.createTextNode([l.autor, TEMAS[l.tema], notaTexto(l.id)].filter(Boolean).join('. ') + '.'));
  g.hidden = false;
  const r = el.getBoundingClientRect(); const mitad = g.offsetWidth / 2;
  g.style.left = Math.min(window.innerWidth - mitad - 8, Math.max(mitad + 8, r.left + r.width / 2)) + 'px';
  g.style.top = Math.max(g.offsetHeight + 8, r.top - 30) + 'px';
}
function ocultarGlobo() { $('globo').hidden = true; }

/* ═══════════ Literatura: cabecera, entradas, estante, catálogo ═══════════ */
function pintarResumen() {
  const todas = LIBROS.reduce((s, l) => s + resenasDe(l.id).length, 0);
  $('lit-resumen').textContent = LIBROS.length + ' libros en ' + Object.keys(TEMAS).length + ' temas, unidos por ' + ARISTAS.length + ' conexiones' +
    (todas ? ' y ' + plural(todas, 'reseña de visitantes', 'reseñas de visitantes') : '') + (Resenas.situacion() === 'apagadas' ? '. Recorre el estante, vuela por el mapa o elige un libro al azar.' : '. Recorre el estante, vuela por el mapa o deja tu opinión en cualquier libro.');
}
function pintarCielo() {
  const caja = $('cielo-puntos'); caja.textContent = '';
  const base = { fil: 24, des: 52, lit: 72, cie: 89 }; const ancho = { fil: 30, des: 18, lit: 14, cie: 8 };
  LIBROS.forEach((l) => {
    const r = azar(semilla(l.id + 'cielo'));
    const p = crear('span', 'punto t-' + l.tema);
    p.style.left = (base[l.tema] + (r() - .5) * ancho[l.tema]) + '%'; p.style.top = (16 + r() * 50) + '%';
    p.style.setProperty('--r', (7 + Math.min(9, VECINOS[l.id].length)) + 'px');
    p.style.setProperty('--dur', (4 + r() * 4).toFixed(1) + 's'); p.style.setProperty('--ret', (-r() * 6).toFixed(1) + 's');
    p.style.setProperty('--dx', ((r() - .5) * 18).toFixed(0) + 'px'); p.style.setProperty('--dy', ((r() - .5) * 20).toFixed(0) + 'px');
    caja.appendChild(p);
  });
}
function pintarEntradas() {
  const caja = $('entradas'); caja.textContent = '';
  ENTRADAS.forEach((en) => {
    const tarjeta = crear('div', 'entrada');
    const h = crear('h3'); h.appendChild(muestra(en.tema)); h.appendChild(document.createTextNode(TEMAS[en.tema])); tarjeta.appendChild(h);
    const pareja = crear('div', 'pareja');
    en.libros.forEach((id) => {
      const l = PORID[id]; if (!l) return;
      const a = crear('a'); a.href = '#/libro/' + l.id; a.setAttribute('aria-label', l.titulo + ', de ' + l.autor);
      const t = tapa(l); a.appendChild(t); a.addEventListener('click', () => recordarOrigen(t, l.id));
      pareja.appendChild(a);
    });
    tarjeta.appendChild(pareja); caja.appendChild(tarjeta);
  });
}

const huecos = {};
function crearEstante() {
  const cont = $('lomos'); cont.textContent = '';
  LIBROS.forEach((l) => {
    const h = semilla(l.id); const texto = l.corto || l.titulo; const largo = texto.length;
    const hueco = crear('div', 'hueco'); hueco.setAttribute('role', 'listitem');
    const lomo = crear('a', 'lomo t-' + l.tema); lomo.href = '#/libro/' + l.id; lomo.dataset.id = l.id;
    lomo.setAttribute('aria-label', l.titulo + ', de ' + l.autor);
    const ancho = l.paginas ? Math.max(30, Math.min(64, Math.round(26 + l.paginas / 14))) : (largo > 24 ? 56 : largo > 15 ? 41 + h % 6 : 32 + h % 8);
    lomo.style.setProperty('--w', ancho + 'px'); lomo.style.setProperty('--hf', ((182 + (h >>> 3) % 58) / 250).toFixed(3));   // alto como fracción de la repisa
    lomo.appendChild(crear('span', 'lomo-titulo', texto));
    lomo.addEventListener('mouseenter', () => mostrarGlobo(lomo, l)); lomo.addEventListener('focus', () => mostrarGlobo(lomo, l));
    lomo.addEventListener('mouseleave', ocultarGlobo); lomo.addEventListener('blur', ocultarGlobo);
    lomo.addEventListener('click', () => { ocultarGlobo(); recordarOrigen(lomo, l.id); });
    lomo.addEventListener('keydown', (ev) => {
      const lista = Array.from(cont.querySelectorAll('.lomo')); const i = lista.indexOf(lomo);
      const destino = ev.key === 'ArrowRight' ? lista[i + 1] : ev.key === 'ArrowLeft' ? lista[i - 1] : ev.key === 'Home' ? lista[0] : ev.key === 'End' ? lista[lista.length - 1] : null;
      if (destino) { ev.preventDefault(); destino.focus(); }
    });
    hueco.appendChild(lomo); huecos[l.id] = hueco; cont.appendChild(hueco);
  });
}
function ordenDeLomos() {
  const l = LIBROS.slice();
  if (estado.ordenEstante === 'titulo') l.sort((a, b) => a.titulo.localeCompare(b.titulo, IDIOMA));
  if (estado.ordenEstante === 'autor') l.sort((a, b) => a.autor.localeCompare(b.autor, IDIOMA) || a.titulo.localeCompare(b.titulo, IDIOMA));
  return l;
}
function reordenarEstante() {
  const cont = $('lomos');
  const antes = (flipOk && !SIN_MOV) ? Flip.getState(cont.children) : null;
  ordenDeLomos().forEach((l) => cont.appendChild(huecos[l.id]));
  if (antes) Flip.from(antes, { duration: .6, ease: 'power2.inOut', stagger: .012 });
}
function pintarOrdenEstante() {
  const caja = $('orden-estante'); caja.textContent = '';
  [['tema', 'Por tema'], ['autor', 'Por autor'], ['titulo', 'Por título']].forEach((par) => {
    const b = crear('button', null, par[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(estado.ordenEstante === par[0]));
    b.addEventListener('click', () => { if (estado.ordenEstante === par[0]) return; estado.ordenEstante = par[0]; pintarOrdenEstante(); reordenarEstante(); });
    caja.appendChild(b);
  });
}
function cuentaPorTema(t) { return LIBROS.filter((l) => l.tema === t).length; }
function botonTema(t, alPulsar, pulsado) {
  const b = crear('button'); b.type = 'button'; if (pulsado != null) b.setAttribute('aria-pressed', String(pulsado));
  b.appendChild(muestra(t)); b.appendChild(document.createTextNode(TEMAS[t])); b.appendChild(crear('small', null, String(cuentaPorTema(t))));
  b.addEventListener('click', alPulsar); return b;
}
function ponerFiltro(f) { estado.filtro = f; pintarLeyenda(); pintarFiltros(); apagarLomos(); pintarRejilla(true); }
function pintarLeyenda() {
  const caja = $('leyenda'); caja.textContent = '';
  Object.keys(TEMAS).forEach((t) => caja.appendChild(botonTema(t, () => ponerFiltro(estado.filtro === t ? 'todos' : t), estado.filtro === t)));
}
function apagarLomos() { LIBROS.forEach((l) => huecos[l.id].firstChild.classList.toggle('apagado', estado.filtro !== 'todos' && l.tema !== estado.filtro)); }
function pintarFiltros() {
  const caja = $('filtros'); caja.textContent = '';
  [['todos', 'Todos']].concat(Object.keys(TEMAS).map((k) => [k, TEMAS[k]])).forEach((par) => {
    const b = crear('button', 'filtro', par[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(estado.filtro === par[0]));
    b.addEventListener('click', () => ponerFiltro(par[0])); caja.appendChild(b);
  });
  const q = $('quitar-etiqueta'); q.hidden = !estado.etiqueta; if (estado.etiqueta) q.textContent = 'Etiqueta: ' + estado.etiqueta + ' (quitar)';
}
function librosVisibles() {
  const q = normal(estado.busca.trim());
  const l = LIBROS.filter((x) => (estado.filtro === 'todos' || x.tema === estado.filtro) && (!estado.etiqueta || x.etiquetas.includes(estado.etiqueta)) &&
    (!q || normal(x.titulo + ' ' + x.autor + ' ' + TEMAS[x.tema] + ' ' + x.etiquetas.join(' ')).includes(q)));
  const o = estado.orden;
  if (o === 'titulo') l.sort((a, b) => a.titulo.localeCompare(b.titulo, IDIOMA));
  if (o === 'autor') l.sort((a, b) => a.autor.localeCompare(b.autor, IDIOMA));
  if (o === 'valorados') l.sort((a, b) => mediaNum(resenasDe(b.id)) - mediaNum(resenasDe(a.id)) || a.i - b.i);
  if (o === 'resenados') l.sort((a, b) => resenasDe(b.id).length - resenasDe(a.id).length || a.i - b.i);
  return l;
}
/* «Mejor valorados» y «Más reseñados» solo se ofrecen cuando hay reseñas */
function pintarOrden() {
  const hay = Resenas.hay(); $('orden').querySelectorAll('option').forEach((o) => { if (o.value === 'valorados' || o.value === 'resenados') { o.hidden = !hay; o.disabled = !hay; } });
}
const CHICA = window.matchMedia('(max-width: 760px)'), PRIMEROS = 8;          // en el teléfono el catálogo parte con unos pocos libros
function pintarRejilla(animar) {
  const caja = $('rejilla'); caja.textContent = '';
  const l = librosVisibles(), corta = CHICA.matches && !estado.todos && l.length > PRIMEROS + 2;
  (corta ? l.slice(0, PRIMEROS) : l).forEach((x) => caja.appendChild(fichaLibro(x)));
  $('ver-todos').hidden = !corta; $('ver-todos').textContent = 'Ver los ' + l.length + ' libros';
  $('cuenta').textContent = l.length + ' de ' + LIBROS.length + ' libros';
  $('sin-resultados').hidden = l.length > 0;
  if (animar && gsapOk && !SIN_MOV && l.length) gsap.from(Array.from(caja.children).slice(0, 14), { opacity: 0, y: 12, duration: .3, ease: 'power1.out', stagger: .025, clearProps: 'opacity,transform' });
}

/* ═══════════ Página de un libro ═══════════ */
function pintarEstrellas() {
  const caja = $('estrellas'); caja.textContent = '';
  for (let n = 1; n <= 5; n++) {
    const b = crear('button', 'estrella' + (n <= estado.nota ? ' llena' : '')); b.type = 'button';
    b.setAttribute('aria-label', n + ' de 5 estrellas'); b.setAttribute('aria-pressed', String(n === estado.nota));
    b.appendChild(icono('star'));
    b.addEventListener('click', () => { estado.nota = (estado.nota === n ? 0 : n); pintarEstrellas(); });
    caja.appendChild(b);
  }
  $('mi-nota').textContent = estado.nota ? estado.nota + ' de 5' : 'Sin puntuar';
}
function pintarOpiniones(l) {
  const r = resenasDe(l.id), m = mediaTexto(r), situacion = Resenas.situacion();
  $('libro-promedio').hidden = !r.length; $('libro-media').textContent = m ? '★ ' + m : ''; $('libro-media').hidden = !m;
  $('libro-cuenta').textContent = plural(r.length, 'reseña de visitantes', 'reseñas de visitantes');
  $('libro-resenas').hidden = situacion === 'apagadas'; $('formulario').hidden = situacion === 'caidas' && !estado.nota && !$('campo-texto').value;          // a quien ya estaba escribiendo no se le quita el formulario
  $('sin-opiniones').hidden = r.length > 0;
  $('sin-opiniones').textContent = situacion === 'cargando' ? 'Cargando las reseñas…' : situacion === 'caidas' ? 'Las reseñas no cargaron. Vuelve a intentarlo en un rato.' : 'Nadie ha reseñado este libro todavía. Sé la primera persona.';
  const ul = $('opiniones'); ul.textContent = '';
  r.forEach((op) => {
    const li = crear('li', 'opinion'); const cab = crear('div', 'opinion-cabeza');
    cab.appendChild(crear('b', null, op.nombre || 'Anónimo'));
    if (op.nota) { const s = crear('span', null, estrellasTexto(op.nota)); s.setAttribute('role', 'img'); s.setAttribute('aria-label', op.nota + ' de 5 estrellas'); cab.appendChild(s); }
    li.appendChild(cab); if (op.texto) li.appendChild(crear('p', null, op.texto));
    li.appendChild(crear('div', 'opinion-pie', new Date(op.fecha).toLocaleDateString(LOCAL, { day: 'numeric', month: 'short', year: 'numeric' })));
    ul.appendChild(li);
  });
}
function pintarLibro(id) {
  const l = PORID[id]; if (!l) return;
  const cambia = estado.libro !== id; estado.libro = id;
  if (cambia) { estado.nota = 0; $('campo-nombre').value = ''; $('campo-texto').value = ''; $('aviso').textContent = ''; }
  const caja = $('libro-tapa-caja'); caja.textContent = '';
  const grande = tapa(l, true, true); caja.appendChild(grande);
  const tema = $('libro-tema'); tema.textContent = ''; tema.appendChild(muestra(l.tema)); tema.appendChild(document.createTextNode(TEMAS[l.tema]));
  $('libro-titulo').textContent = l.titulo; $('libro-autor').textContent = l.autor;
  const et = $('libro-etiquetas'); et.textContent = '';
  l.etiquetas.forEach((e) => { const b = crear('button', 'etiqueta', e); b.type = 'button'; b.setAttribute('aria-label', 'Ver libros con la etiqueta ' + e);
    b.addEventListener('click', () => { estado.etiqueta = e; estado.filtro = 'todos'; estado.busca = ''; $('busca').value = ''; pintarLeyenda(); pintarFiltros(); apagarLomos(); pintarRejilla(false); irA('literatura/catalogo'); }); et.appendChild(b); });
  const enArbol = SABERES.filter((s) => (s.libros || []).includes(id)), sab = $('libro-saberes'); sab.textContent = ''; sab.hidden = !enArbol.length;
  if (enArbol.length) { sab.appendChild(document.createTextNode('En lo que sé y me gusta saber: ')); enArbol.forEach((s) => { const a = crear('a', 'etiqueta', s.nombre); a.href = '#/conocimientos/' + s.id; sab.appendChild(a); }); }
  $('libro-mia-caja').hidden = !l.resena && !l.estrellas; $('libro-mia').textContent = [l.estrellas ? estrellasTexto(l.estrellas) : '', l.resena].filter(Boolean).join('  ');
  pintarOpiniones(l); pintarEstrellas();
  const vec = $('libro-vecinos'); vec.textContent = '';
  VECINOS[id].slice(0, 6).forEach((v) => { const f = fichaLibro(PORID[v.id], loQueComparten(v)); vec.appendChild(f); });
  const ant = LIBROS[(l.i - 1 + LIBROS.length) % LIBROS.length], sig = LIBROS[(l.i + 1) % LIBROS.length];
  [['anterior', ant, 'Anterior'], ['siguiente', sig, 'Siguiente']].forEach((p) => { const a = $(p[0]); a.textContent = ''; a.href = '#/libro/' + p[1].id; a.appendChild(crear('small', null, p[2])); a.appendChild(crear('span', null, p[1].titulo)); });
  $('ver-en-mapa').href = '#/mapa/' + id; $('copiar-texto').textContent = 'Copiar enlace';
  if (flipEstado) {
    grande.dataset.flipId = 'libro-' + id;
    try { Flip.from(flipEstado, { targets: grande, duration: .6, ease: 'power2.inOut', scale: true, onComplete: () => { delete grande.dataset.flipId; } }); } catch (e) { /* sin transición */ }
    flipEstado = null;
  } else if (gsapOk && !SIN_MOV && cambia) {
    gsap.from(grande, { rotationY: -28, x: -24, opacity: 0, duration: .5, ease: 'power2.out', transformPerspective: 1000, transformOrigin: 'left center', clearProps: 'transform,opacity' });
  }
}
$('formulario').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const l = PORID[estado.libro], aviso = $('aviso'), boton = $('enviar-resena'); if (!l || boton.disabled) return;
  const texto = $('campo-texto').value.trim();
  if (!estado.nota && texto.length < 2) { aviso.textContent = 'Marca una puntuación o escribe una reseña antes de enviarla.'; return; }
  boton.disabled = true; aviso.textContent = 'Enviando tu reseña…';
  const falla = await Resenas.enviar({ libro: l.id, nombre: $('campo-nombre').value.trim(), texto: texto, nota: estado.nota });
  boton.disabled = false;
  if (estado.libro !== l.id) { avisoSitio(falla ? 'Tu reseña anterior no se pudo enviar.' : 'Tu reseña llegó. Gracias.'); return; }          // cambió de libro mientras se enviaba
  if (falla) { aviso.textContent = falla === 'espera' ? 'Llegaron muchas reseñas seguidas. Lo que escribiste sigue aquí: envíalo más tarde.' : 'No se pudo enviar. Lo que escribiste sigue aquí: inténtalo de nuevo en un momento.'; return; }
  estado.nota = 0; $('campo-nombre').value = ''; $('campo-texto').value = ''; pintarEstrellas();
  aviso.textContent = 'Gracias. Leeré tu reseña y, si todo está bien, aparecerá aquí.';
});
$('copiar').addEventListener('click', () => {
  const hecho = () => { $('copiar-texto').textContent = 'Enlace copiado'; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(hecho, () => { $('copiar-texto').textContent = 'No se pudo copiar'; });
  else $('copiar-texto').textContent = 'Copia la dirección de la barra';
});

/* ═══════════ El mapa (force-graph) ═══════════ */
const Mapa = (function () {
  let G = null, sel = null, sobre = null, vecinosSel = new Set(), col = {}, primeraVez = true;
  const CENTROS = { fil: [-150, -30], des: [210, -150], lit: [200, 150], cie: [-10, 240] };
  function colores() {
    const cs = getComputedStyle(document.documentElement); const v = (n) => cs.getPropertyValue(n).trim();
    const oscuro = document.documentElement.getAttribute('data-tema') === 'oscuro';
    col = { texto: v('--texto'), acento: v('--acento'), fondo: v('--fondo-mapa'), base: oscuro ? '255,255,255' : '11,27,58' };
    Object.keys(TEMAS).forEach((t) => { col[t] = { r: v('--t-' + t), b: v('--b-' + t) }; });
  }
  function radio(n) { return 5 + Math.min(9, n.grado * 0.9); }
  function extremo(x) { return (x && typeof x === 'object') ? x.id : x; }
  function deSel(l) { return sel && (extremo(l.source) === sel || extremo(l.target) === sel); }
  function nodo(id) { return G.graphData().nodes.find((n) => n.id === id); }
  function dibujarNodo(n, ctx, k) {
    const r = radio(n), c = col[n.tema];
    ctx.globalAlpha = (!sel || n.id === sel || vecinosSel.has(n.id)) ? 1 : 0.14;
    ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 2 * Math.PI); ctx.fillStyle = c.r; ctx.fill();
    ctx.lineWidth = 1.5 / k; ctx.strokeStyle = c.b; ctx.stroke();
    if (n.id === sel || n.id === sobre) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 4 / k, 0, 2 * Math.PI); ctx.lineWidth = 2 / k; ctx.strokeStyle = col.acento; ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function nombres(ctx, k) {
    const ns = G.graphData().nodes.filter((n) => n.id === sel || n.id === sobre || (sel && vecinosSel.has(n.id)) || (!sel && k > 2.2));
    if (!ns.length) return;
    const orden = (n) => (n.id === sel ? 0 : n.id === sobre ? 1 : 2);
    ns.sort((a, b) => orden(a) - orden(b) || b.grado - a.grado);
    const alto = 15 / k, sep = 7 / k, puestos = [];
    const discos = ns.map((n) => ({ id: n.id, x: n.x, y: n.y, r: radio(n) + 3 / k }));
    ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    ns.forEach((n) => {
      const r = radio(n);
      ctx.font = (n.id === sel ? '600 ' : '500 ') + (12.5 / k) + 'px Inter, system-ui, sans-serif';
      const ancho = ctx.measureText(n.titulo).width;
      const opciones = [
        { x: n.x + r + sep, y: n.y - alto / 2 }, { x: n.x - r - sep - ancho, y: n.y - alto / 2 },
        { x: n.x - ancho / 2, y: n.y + r + sep * 0.7 }, { x: n.x - ancho / 2, y: n.y - r - sep * 0.7 - alto }
      ];
      const libre = (o) => !puestos.some((p) => o.x < p.x + p.w && o.x + ancho > p.x && o.y < p.y + p.h && o.y + alto > p.y) &&
        !discos.some((d) => { if (d.id === n.id) return false; const cx = Math.max(o.x, Math.min(d.x, o.x + ancho)), cy = Math.max(o.y, Math.min(d.y, o.y + alto)); return (d.x - cx) * (d.x - cx) + (d.y - cy) * (d.y - cy) < d.r * d.r; });
      const o = opciones.find(libre) || opciones[0];
      puestos.push({ x: o.x, y: o.y, w: ancho, h: alto });
      ctx.lineWidth = 4 / k; ctx.strokeStyle = col.fondo; ctx.strokeText(n.titulo, o.x, o.y + alto / 2);
      ctx.fillStyle = col.texto; ctx.fillText(n.titulo, o.x, o.y + alto / 2);
    });
    ctx.restore();
  }
  function rotulos(ctx) {
    if (sel) return;
    const suma = {};
    G.graphData().nodes.forEach((n) => { const s = suma[n.tema] || (suma[n.tema] = { x: 0, arriba: Infinity }); const tope = n.y - radio(n); if (tope < s.arriba) { s.arriba = tope; s.x = n.x; } });
    ctx.save(); ctx.font = 'italic 400 17px Newsreader, Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(' + col.base + ',.62)';
    Object.keys(suma).forEach((t) => { const s = suma[t]; ctx.fillText(TEMAS[t], s.x, s.arriba - 12); });
    ctx.restore();
  }
  function fuerzaTemas() {
    let nodos = [];
    const f = (alfa) => { nodos.forEach((n) => { const c = CENTROS[n.tema]; n.vx += (c[0] - n.x) * 0.11 * alfa; n.vy += (c[1] - n.y) * 0.11 * alfa; }); };
    f.initialize = (ns) => { nodos = ns; }; return f;
  }
  function crearGrafo() {
    colores();
    // el lienzo no pide las tipografías por sí solo: se cargan antes de dibujar los rótulos
    if (document.fonts && document.fonts.load) { document.fonts.load('italic 400 17px Newsreader').catch(() => {}); document.fonts.load('500 12px Inter').catch(() => {}); }
    const r = azar(20261215);
    const datos = {
      nodes: LIBROS.map((l) => ({ id: l.id, tema: l.tema, titulo: l.corto || l.titulo, grado: VECINOS[l.id].length, x: CENTROS[l.tema][0] + (r() - .5) * 150, y: CENTROS[l.tema][1] + (r() - .5) * 150 })),
      links: ARISTAS.map((a) => ({ source: a.a, target: a.b, peso: a.peso }))
    };
    G = new ForceGraph($('mapa'))
      .backgroundColor('rgba(0,0,0,0)')
      .nodeRelSize(1).nodeVal((n) => radio(n) * radio(n)).nodeLabel(() => '')
      .nodeCanvasObject(dibujarNodo)
      .nodePointerAreaPaint((n, color, ctx) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(n.x, n.y, radio(n) + 5, 0, 2 * Math.PI); ctx.fill(); })
      .linkColor((l) => deSel(l) ? col.acento : 'rgba(' + col.base + ',' + (sel ? .05 : .2) + ')')
      .linkWidth((l) => deSel(l) ? 1.8 : 0.7 + Math.min(3, l.peso) * 0.25)
      .linkDirectionalParticles((l) => deSel(l) && !SIN_MOV ? 2 : 0)
      .linkDirectionalParticleWidth(3).linkDirectionalParticleSpeed(0.007).linkDirectionalParticleColor(() => col.acento)
      .onNodeClick((n) => elegir(n.id))
      .onNodeHover((n) => { sobre = n ? n.id : null; })
      .onBackgroundClick(() => soltar(true))
      .onRenderFramePost((ctx, k) => { rotulos(ctx); nombres(ctx, k); })
      .enableNodeDrag(false).autoPauseRedraw(false)
      .minZoom(0.5).maxZoom(7)
      .warmupTicks(160).cooldownTicks(80).d3VelocityDecay(0.4)
      .graphData(datos);
    G.d3Force('charge').strength(-110).distanceMax(240);
    G.d3Force('link').distance((l) => 74 - Math.min(4, l.peso) * 9).strength((l) => 0.2 + 0.1 * Math.min(4, l.peso));
    G.d3Force('center', null);
    G.d3Force('temas', fuerzaTemas());
    G.d3ReheatSimulation();
  }
  function medir() {
    const caja = $('mapa-lienzo');
    if (window.innerWidth > 760) caja.style.height = Math.max(460, window.innerHeight - Math.max(0, caja.getBoundingClientRect().top + window.scrollY)) + 'px'; else caja.style.height = '';
    G.width(caja.clientWidth).height(caja.clientHeight);
  }
  function verTodo(ms) { G.zoomToFit(SIN_MOV ? 0 : ms, 70); }
  function pintarTarjeta(id) {
    const l = PORID[id], t = $('mapa-tarjeta'); t.textContent = '';
    const cab = crear('div', 'mt-cabeza'); cab.appendChild(tapa(l));
    const txt = crear('div'); txt.appendChild(crear('h2', 'titulo', l.titulo)); txt.appendChild(crear('p', null, l.autor)); txt.appendChild(crear('p', null, [TEMAS[l.tema], notaTexto(l.id)].filter(Boolean).join('. ') + '.')); cab.appendChild(txt);
    const cerrar = crear('button', 'mt-cerrar'); cerrar.type = 'button'; cerrar.setAttribute('aria-label', 'Cerrar y ver todo el mapa'); cerrar.appendChild(icono('x')); cerrar.addEventListener('click', () => soltar(true)); cab.appendChild(cerrar);
    t.appendChild(cab);
    const leer = crear('a', 'boton linea', 'Abrir la página del libro'); leer.href = '#/libro/' + id; t.appendChild(leer);
    const caja = crear('div', 'mt-vecinos'); caja.appendChild(crear('h3', null, 'Vecinos: elige uno para viajar'));
    const max = Math.max.apply(null, VECINOS[id].map((v) => v.peso).concat([1]));
    VECINOS[id].forEach((v) => {
      const o = PORID[v.id]; const b = crear('button', 'vecino'); b.type = 'button'; b.title = loQueComparten(v);
      b.setAttribute('aria-label', o.titulo + '. ' + loQueComparten(v));
      b.appendChild(muestra(o.tema)); b.appendChild(crear('span', null, o.titulo));
      const barra = crear('span', 'barra-fuerza'); const i = crear('i'); i.style.width = Math.round(v.peso / max * 100) + '%'; barra.appendChild(i); b.appendChild(barra);
      b.addEventListener('click', () => elegir(v.id)); caja.appendChild(b);
    });
    t.appendChild(caja); t.hidden = false;
  }
  function elegir(id) {
    const n = nodo(id); if (!n) return;
    sel = id; vecinosSel = new Set(VECINOS[id].map((v) => v.id));
    const k = 2.4, ms = SIN_MOV ? 0 : 900;
    const ancha = window.innerWidth > 760;                  // deja sitio a la tarjeta: a la derecha o abajo
    G.centerAt(n.x + (ancha ? 170 / k : 0), n.y + (ancha ? 0 : $('mapa-lienzo').clientHeight * 0.24 / k), ms).zoom(k, ms);
    pintarTarjeta(id);
    irA('mapa/' + id, true);
    actual = { vista: 'mapa', id };
  }
  function soltar(mover) {
    sel = null; vecinosSel = new Set(); $('mapa-tarjeta').hidden = true;
    if (mover && G) verTodo(700);
    irA('mapa', true);
    actual = { vista: 'mapa', id: null };
  }
  function pintarLeyenda() {
    const caja = $('mapa-leyenda'); caja.textContent = '';
    Object.keys(TEMAS).forEach((t) => caja.appendChild(botonTema(t, () => { soltar(false); G.zoomToFit(SIN_MOV ? 0 : 800, 90, (n) => n.tema === t); })));
    $('mapa-cuenta').textContent = LIBROS.length + ' libros, ' + ARISTAS.length + ' conexiones';
  }
  function buscador() {
    const entrada = $('mapa-busca'), lista = $('mapa-sugerencias'); let activo = -1, opciones = [];
    function cerrar() { lista.hidden = true; entrada.setAttribute('aria-expanded', 'false'); activo = -1; }
    function pintar() {
      const q = normal(entrada.value.trim()); lista.textContent = '';
      opciones = q ? LIBROS.filter((l) => normal(l.titulo + ' ' + l.autor).includes(q)).slice(0, 7) : [];
      if (!opciones.length) { cerrar(); return; }
      opciones.forEach((l, i) => { const li = crear('li', null, l.titulo + ', ' + l.autor); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === activo));
        li.addEventListener('mousedown', (ev) => { ev.preventDefault(); ir(l.id); }); lista.appendChild(li); });
      lista.hidden = false; entrada.setAttribute('aria-expanded', 'true');
    }
    function ir(id) { entrada.value = ''; cerrar(); elegir(id); }
    entrada.addEventListener('input', () => { activo = -1; pintar(); });
    entrada.addEventListener('blur', () => setTimeout(cerrar, 120));
    entrada.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { if (!opciones.length) return; ev.preventDefault(); activo = (activo + (ev.key === 'ArrowDown' ? 1 : -1) + opciones.length) % opciones.length; pintar(); }
      else if (ev.key === 'Enter' && opciones.length) { ev.preventDefault(); ir(opciones[Math.max(0, activo)].id); }
      else if (ev.key === 'Escape') cerrar();
    });
  }
  let preparado = false;
  return {
    mostrar(id) {
      if (typeof ForceGraph === 'undefined') { if (PARTES_SITIO.grafo) cargarGuion(PARTES_SITIO.grafo).then(() => { if (!$('vista-mapa').hidden) Mapa.mostrar(id); }, () => {}); return; }
      if (!preparado) { pintarLeyenda(); buscador(); preparado = true;
        $('mapa-mas').addEventListener('click', () => G.zoom(G.zoom() * 1.5, SIN_MOV ? 0 : 300));
        $('mapa-menos').addEventListener('click', () => G.zoom(G.zoom() / 1.5, SIN_MOV ? 0 : 300));
        $('mapa-casa').addEventListener('click', () => soltar(true));
        window.addEventListener('resize', () => { if (G && !$('vista-mapa').hidden) medir(); });
      }
      if (!G) crearGrafo();
      medir(); G.resumeAnimation();
      const alLlegar = () => { if (id && id !== sel) elegir(id); else if (!id) { if (sel) soltar(false); verTodo(primeraVez ? 0 : 500); } primeraVez = false; };
      if (primeraVez) setTimeout(alLlegar, 60); else alLlegar();
    },
    pausar() { if (G) G.pauseAnimation(); },
    recolorear() { if (G) colores(); }
  };
})();

/* ═══════════ Ingeniería ═══════════ */
function pintarTrabajos() {
  const ol = $('trabajos'); ol.textContent = '';
  TRABAJOS.forEach((t, i) => {
    const li = crear('li', 'trabajo'); const id = 'trabajo-' + i;
    const b = crear('button', 'trabajo-cabeza'); b.type = 'button'; b.setAttribute('aria-expanded', String(i === 0)); b.setAttribute('aria-controls', id);
    b.appendChild(crear('span', 'trabajo-fecha', t.fecha));
    const tit = crear('span'); tit.appendChild(crear('span', 'trabajo-titulo', t.titulo)); tit.appendChild(crear('span', 'trabajo-rol', t.rol)); b.appendChild(tit);
    b.appendChild(icono('chevron-down'));
    b.addEventListener('click', () => b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true')));
    const cuerpo = crear('div', 'trabajo-cuerpo'); cuerpo.id = id; const dentro = crear('div'); const interior = crear('div', 'trabajo-interior');
    interior.appendChild(crear('p', null, t.texto));
    const chips = crear('div', 'etiquetas'); t.tecnologias.forEach((x) => chips.appendChild(crear('span', 'etiqueta', x))); interior.appendChild(chips);
    const botones = crear('div', 'trabajo-botones');
    if (t.codigo && Codigo.proyecto(t.codigo)) { const e = crear('a', 'boton', 'Ejecutar el código'); e.href = '#/codigo/' + encodeURIComponent(t.codigo); botones.appendChild(e); }
    if (t.enlace) { const a = crear('a', 'boton linea', t.enlaceTexto || 'Ver más'); a.href = t.enlace; a.rel = 'noopener'; a.target = '_blank'; botones.appendChild(a); }
    if (botones.firstChild) interior.appendChild(botones);
    dentro.appendChild(interior); cuerpo.appendChild(dentro); li.appendChild(b); li.appendChild(cuerpo); ol.appendChild(li);
  });
}

/* ═══════════ Eventos ═══════════ */
function pintarEventos() {
  const caja = $('eventos'); caja.textContent = '';
  EVENTOS.forEach((e) => {
    const art = crear('article', 'evento');
    const izq = crear('div'); izq.appendChild(crear('h2', 'titulo', e.nombre));
    const meta = crear('p', 'evento-meta'); meta.appendChild(crear('b', null, e.rol)); meta.appendChild(crear('span', null, e.fecha)); izq.appendChild(meta);
    const der = crear('div'); der.appendChild(crear('p', 'evento-texto', e.texto));
    const datos = crear('div', 'evento-datos'); e.datos.forEach((d) => { const x = crear('div'); x.appendChild(crear('b', null, d[0])); x.appendChild(crear('span', null, d[1])); datos.appendChild(x); }); der.appendChild(datos);
    art.appendChild(izq); art.appendChild(der); caja.appendChild(art);
  });
  const total = CHARLAS.reduce((s, c) => s + c[3], 0);
  $('charlas-resumen').textContent = 'Las ' + CHARLAS.length + ' charlas publicadas en el canal TEDx Talks suman ' + miles(total) + ' visualizaciones en YouTube (al ' + CHARLAS_FECHA + '). Están ordenadas de la más vista a la menos vista, y cada una abre su video en una pestaña nueva.';
  pintarCharlas();
}
/* Las charlas, siempre de la más vista a la menos vista. Cada renglón completo (título y nombre) es el enlace al video. */
function pintarCharlas() {
  const lista = CHARLAS.slice().sort((a, b) => b[3] - a[3]);
  const max = lista.length ? lista[0][3] : 1;
  const ol = $('charlas'); ol.textContent = '';
  lista.forEach((c) => {
    const li = crear('li', 'charla'), a = crear('a'); a.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(c[0]); a.target = '_blank'; a.rel = 'noopener';
    const texto = crear('span', 'charla-texto'); texto.appendChild(crear('span', 'charla-titulo', c[1])); texto.appendChild(crear('span', 'charla-orador', c[2])); a.appendChild(texto);
    const vistas = crear('span', 'charla-vistas', miles(c[3])); vistas.appendChild(crear('small', null, 'vistas')); a.appendChild(vistas);
    const ver = crear('span', 'charla-ver'); ver.appendChild(icono('play')); ver.appendChild(document.createTextNode('Ver video')); a.appendChild(ver);
    const barra = crear('span', 'charla-barra'), i = crear('i'); i.style.setProperty('--ancho', (c[3] / max * 100).toFixed(1) + '%'); barra.appendChild(i); a.appendChild(barra);
    li.appendChild(a); ol.appendChild(li);
  });
}

/* ═══════════ Correo: la dirección está solo en CORREO (datos.js); aquí se pone en cada botón de contacto ═══════════ */
const Correo = (function () {
  const hay = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(CORREO);
  function enlace(para) {
    if (para !== 'cv') return 'mailto:' + CORREO;
    const asunto = 'Quiero ver tu currículum', cuerpo = ['Hola, Ignacio:', '', 'Me gustaría ver tu currículum. Soy '].join('\r\n');
    return 'mailto:' + CORREO + '?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);
  }
  document.querySelectorAll('[data-correo]').forEach((a) => { a.hidden = !hay; if (!hay) return; a.href = enlace(a.dataset.correo); if (a.hasAttribute('data-direccion')) a.textContent = CORREO; });
  document.querySelectorAll('[data-correo-bloque]').forEach((x) => { x.hidden = !hay; });
  return { hay, enlace };
})();

/* ═══════════ Currículum: va cifrado y solo se abre con el código ═══════════ */
const CV = (function () {
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function descifrar(codigo) {
    const C = typeof CV_CIFRADO !== 'undefined' ? CV_CIFRADO : await (await fetch(PARTES_SITIO.cv, { cache: 'no-cache' })).json();          // en el sitio publicado el currículum cifrado va en un archivo aparte
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(codigo.normalize('NFC').trim().toLowerCase()), 'PBKDF2', false, ['deriveKey']);
    const clave = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(C.sal), iterations: C.vueltas, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(C.iv) }, clave, bytes(C.datos));
    return JSON.parse(new TextDecoder().decode(claro));
  }
  function bloque(titulo) { const s = crear('section', 'cv-bloque'); s.appendChild(crear('h3', null, titulo)); return s; }
  function pintar(cv) {
    const caja = $('cv-contenido'); caja.textContent = ''; const raiz = crear('div', 'cv');
    const cab = crear('div', 'cv-cabeza'); const izq = crear('div'); izq.appendChild(crear('h2', 'titulo', cv.nombre)); izq.appendChild(crear('p', null, cv.titular)); cab.appendChild(izq);
    const con = crear('div', 'cv-contacto'); cv.contacto.forEach((c) => { const a = crear('a', null, c[1]); a.href = c[2]; a.setAttribute('aria-label', c[0] + ': ' + c[1]); con.appendChild(a); }); cab.appendChild(con); raiz.appendChild(cab);
    raiz.appendChild(crear('p', 'cv-resumen', cv.resumen));
    const logros = crear('div', 'cv-logros'); cv.logros.forEach((x) => { const d = crear('div'); d.appendChild(crear('b', null, x[0])); d.appendChild(crear('span', null, x[1])); logros.appendChild(d); }); raiz.appendChild(logros);
    const exp = bloque('Experiencia');
    cv.experiencia.forEach((e) => { const it = crear('div', 'cv-item'); it.appendChild(crear('span', 'cv-fecha', e[2])); const d = crear('div'); d.appendChild(crear('h4', null, e[0])); d.appendChild(crear('p', 'rol', e[1]));
      if (e[3].length) { const ul = crear('ul'); e[3].forEach((x) => ul.appendChild(crear('li', null, x))); d.appendChild(ul); } it.appendChild(d); exp.appendChild(it); });
    raiz.appendChild(exp);
    const edu = bloque('Educación');
    cv.educacion.forEach((e) => { const it = crear('div', 'cv-item'); it.appendChild(crear('span', 'cv-fecha', e[2])); const d = crear('div'); d.appendChild(crear('h4', null, e[0])); d.appendChild(crear('p', 'rol', e[1] + (e[3] ? '. ' + e[3] : ''))); it.appendChild(d); edu.appendChild(it); });
    raiz.appendChild(edu);
    const hab = bloque('Habilidades'); const ul = crear('ul', 'cv-habilidades'); cv.habilidades.forEach((x) => ul.appendChild(crear('li', null, x))); hab.appendChild(ul); raiz.appendChild(hab);
    const cerrar = crear('button', 'boton linea', 'Cerrar el currículum'); cerrar.type = 'button'; cerrar.style.alignSelf = 'flex-start';
    cerrar.addEventListener('click', () => { caja.hidden = true; caja.textContent = ''; $('cv-puerta').hidden = false; $('cv-codigo').value = ''; $('cv-aviso').textContent = ''; $('cv-codigo').focus(); });
    raiz.appendChild(cerrar);
    caja.appendChild(raiz); caja.hidden = false; $('cv-puerta').hidden = true;
    if (gsapOk && !SIN_MOV) gsap.from(raiz.children, { opacity: 0, y: 14, duration: .4, ease: 'power2.out', stagger: .05, clearProps: 'opacity,transform' });
  }
  $('cerradura').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const codigo = $('cv-codigo').value, aviso = $('cv-aviso'), forma = $('cerradura');
    if (!codigo.trim()) { aviso.textContent = 'Escribe el código para abrir el currículum.'; return; }
    if (!window.crypto || !crypto.subtle) { aviso.textContent = 'Este navegador no puede abrir el currículum desde esta dirección. Ábrelo por https o como archivo local.'; return; }
    aviso.textContent = 'Comprobando el código…';
    try { const cv = await descifrar(codigo); aviso.textContent = ''; pintar(cv); Visitas.pagina(EN_RUTAS ? direccion('cv') + '/abierto' : '/cv/abierto', EN_RUTAS ? direccion('cv') + '/abierto' : '/cv/abierto'); Visitas.avisar('cv', '/cv'); }
    catch (e) { aviso.textContent = 'Ese código no abre el currículum. Revisa que esté bien escrito.'; forma.classList.remove('error'); void forma.offsetWidth; forma.classList.add('error'); $('cv-codigo').select(); }
  });
  return { alEntrar(enfocar) { if (!$('cv-puerta').hidden && enfocar) $('cv-codigo').focus({ preventScroll: true }); } };
})();

/* ═══════════ Buscador general (Ctrl o Cmd + K) ═══════════ */
const Paleta = (function () {
  const dlg = $('paleta'), entrada = $('paleta-entrada'), lista = $('paleta-lista'); let activo = 0, opciones = [];
  const SECCIONES = [['Portada', '#/'], ['Ingeniería', '#/ingenieria'], ['Lo que sé y me gusta saber (árbol de conocimientos)', '#/conocimientos'], ['Bitácora de código', '#/ingenieria/bitacora'], ['Literatura', '#/literatura'], ['El estante', '#/literatura/estante'], ['El mapa de lecturas', '#/mapa'], ['Eventos', '#/eventos'], ['Currículum', '#/cv']];
  const ACCIONES = [['Sorpréndeme: un libro, un tema o un proyecto al azar', () => sorprender()]].concat(Correo.hay ? [['Escribirle un correo a Ignacio', () => { location.href = Correo.enlace(); }]] : []);
  function pintar() {
    const q = normal(entrada.value.trim()); lista.textContent = '';
    opciones = SECCIONES.filter((s) => !q || normal(s[0]).includes(q)).map((s) => ({ texto: s[0], tipo: 'Sección', ir: s[1] }))
      .concat(ACCIONES.filter((x) => !q || normal(x[0]).includes(q)).map((x) => ({ texto: x[0], tipo: 'Acción', hacer: x[1] })))
      .concat(LIBROS.filter((l) => !q || normal(l.titulo + ' ' + l.autor + ' ' + l.etiquetas.join(' ')).includes(q)).map((l) => ({ texto: l.titulo, tipo: l.autor, ir: '#/libro/' + l.id })))
      .concat(Codigo.proyectos.filter((p) => q && normal(p.titulo + ' ' + p.tec.join(' ') + ' codigo').includes(q)).map((p) => ({ texto: p.titulo, tipo: 'Código en ejecución', ir: '#/codigo/' + encodeURIComponent(p.id) })))
      .concat(SABERES.filter((s) => q && normal(s.nombre + ' ' + s.texto + ' conocimiento').includes(q)).map((s) => ({ texto: s.nombre, tipo: 'Conocimiento' + (s.en ? ', en ' + s.en : ''), ir: '#/conocimientos/' + s.id })));
    if (!q) opciones = opciones.slice(0, 14);
    activo = Math.min(activo, Math.max(0, opciones.length - 1));
    if (!opciones.length) { lista.appendChild(crear('li', 'vacio', 'Nada coincide con esa búsqueda.')); return; }
    opciones.forEach((o, i) => { const li = crear('li'); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === activo)); li.appendChild(crear('span', null, o.texto)); li.appendChild(crear('span', null, o.tipo));
      li.addEventListener('click', () => abrirOpcion(o)); lista.appendChild(li); if (i === activo) li.scrollIntoView({ block: 'nearest' }); });
  }
  function abrirOpcion(o) { dlg.close(); flipEstado = null; if (o.hacer) o.hacer(); else irA(o.ir); }
  function abrir() { if (dlg.open) return; entrada.value = ''; activo = 0; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); pintar(); entrada.focus(); }
  entrada.addEventListener('input', () => { activo = 0; pintar(); });
  entrada.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (opciones.length) { activo = (activo + (ev.key === 'ArrowDown' ? 1 : -1) + opciones.length) % opciones.length; pintar(); } }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (opciones[activo]) abrirOpcion(opciones[activo]); }
    else if (ev.key === 'Escape') { ev.preventDefault(); dlg.close(); }   // un solo Esc cierra, aunque haya texto escrito
  });
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
  $('abrir-paleta').addEventListener('click', abrir);
  return { abrir };
})();

/* ═══════════ Tema claro u oscuro ═══════════ */
function ponerTema(t) {
  document.documentElement.setAttribute('data-tema', t);
  try { localStorage.setItem('idamanes-tema', t); } catch (e) {}
  $('texto-tema').textContent = t === 'oscuro' ? 'Modo claro' : 'Modo oscuro';
  $('boton-tema').setAttribute('aria-pressed', String(t === 'oscuro'));
  Mapa.recolorear();
}
$('boton-tema').addEventListener('click', () => ponerTema(document.documentElement.getAttribute('data-tema') === 'oscuro' ? 'claro' : 'oscuro'));

/* ═══════════ Rutas: cada sección y cada libro tienen su propia dirección ═══════════ */
/* ═══════════ Conocimientos: el plan de estudios como un árbol ═══════════
   El CSS acomoda ramas y hojas; aquí se dibujan las líneas entre ellas (SVG) y las conexiones del tema elegido. */
const Saberes = (function () {
  const arbol = $('arbol'), trazos = $('arbol-trazos'), lazos = $('arbol-lazos'), ficha = $('saber-ficha'), casa = $('saber-casa');
  const NS = 'http://www.w3.org/2000/svg';
  const POR = {}, RAMA = {}, DE_RAMA = {}, FRUTOS = {}, boton = {}, linea = {};
  RAMAS.forEach((r) => { RAMA[r.id] = r; DE_RAMA[r.id] = []; });
  SABERES.forEach((s) => { POR[s.id] = s; DE_RAMA[s.rama].push(s); });
  SABERES.forEach((s) => s.base.forEach((b) => { (FRUTOS[b] = FRUTOS[b] || []).push(s.id); }));
  let fijo = null, asomado = null, armado = false, crecido = false, enColumna = false, reloj = 0, fichaDe;
  const abiertas = new Set(), rama = {};          // en el teléfono las ramas se abren y se cierran con un toque
  const existe = (id) => !!(POR[id] || RAMA[id]);
  const lado = (id) => RAMA[POR[id].rama].lado;

  function trazo(clase) { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', clase); return p; }
  function armar() {
    if (armado) return; armado = true;
    $('arbol-raiz-nombre').textContent = RAIZ_SABER;
    const leidos = new Set(); SABERES.forEach((s) => (s.libros || []).forEach((l) => leidos.add(l)));
    $('arbol-raiz-cuenta').textContent = SABERES.length + ' temas y ' + leidos.size + ' libros';
    $('saber-cuenta').textContent = SABERES.length + ' temas, ' + leidos.size + ' libros, ' + SABERES.reduce((n, s) => n + s.base.length, 0) + ' conexiones';
    RAMAS.forEach((r) => {
      const li = crear('li', 'rama c-' + r.tono), b = crear('button', 'rama-nombre'), ul = crear('ul', 'hojas'); rama[r.id] = li;
      b.type = 'button'; b.dataset.id = r.id; b.setAttribute('aria-pressed', 'false'); boton[r.id] = b;
      b.appendChild(crear('span', null, r.nombre)); b.appendChild(crear('span', 'rama-cuenta', DE_RAMA[r.id].length + ' temas')); b.appendChild(icono('chevron-down'));
      linea[r.id] = trazos.appendChild(trazo('tronco c-' + r.tono));
      DE_RAMA[r.id].forEach((s) => {
        const h = crear('li'), fila = crear('div', 'hoja-fila'), hb = crear('button', 'hoja' + (s.en ? ' brote' : '')); hb.type = 'button'; hb.dataset.id = s.id; hb.setAttribute('aria-pressed', 'false');
        hb.appendChild(crear('i', 'nudo')); hb.appendChild(crear('span', null, s.nombre)); if (s.en) hb.appendChild(crear('span', 'anio', s.en));
        fila.appendChild(hb);
        if (s.libros && s.libros.length) {          // los libros que acompañan al tema, como lomos pequeños: llevan a la página de cada libro
          hb.appendChild(crear('span', 'oculto', ', ' + (s.libros.length === 1 ? 'un libro' : s.libros.length + ' libros')));
          const frutos = crear('span', 'frutos'); frutos.setAttribute('aria-hidden', 'true');
          s.libros.forEach((l) => { const a = crear('a', 'librito t-' + PORID[l].tema); a.href = '#/libro/' + l; a.tabIndex = -1; a.addEventListener('pointerenter', () => mostrarGlobo(a, PORID[l])); a.addEventListener('pointerleave', ocultarGlobo); a.addEventListener('click', ocultarGlobo); frutos.appendChild(a); });
          fila.appendChild(frutos);
        }
        h.appendChild(fila); ul.appendChild(h); boton[s.id] = hb;
        linea[s.id] = trazos.appendChild(trazo('ramita c-' + r.tono + (s.en ? ' brote' : '')));
      });
      li.appendChild(b); li.appendChild(crear('p', 'rama-texto', r.texto)); li.appendChild(ul); $(r.lado === 'izq' ? 'arbol-izq' : 'arbol-der').appendChild(li);
    });
    const deArbol = (ev) => { const b = ev.target.closest && ev.target.closest('button[data-id]'); return b && !ficha.contains(b) ? b : null; };
    arbol.addEventListener('click', (ev) => {
      const b = deArbol(ev); if (!b) return; const id = b.dataset.id;
      if (enColumna && RAMA[id]) {          // en el teléfono, tocar una rama la abre o la cierra
        if (abiertas.has(id)) { abiertas.delete(id); if (fijo && POR[fijo] && POR[fijo].rama === id) { elegir(null); return; } } else abiertas.add(id);
        pintarAbiertas(); trazar(); return;
      }
      elegir(id === fijo ? null : id, ev.detail === 0);
    });
    $('arbol-raiz').addEventListener('click', () => elegir(null));
    arbol.addEventListener('pointerover', (ev) => { const b = ev.pointerType === 'mouse' && deArbol(ev); if (b) asomar(b.dataset.id); });
    arbol.addEventListener('pointerout', (ev) => { const b = ev.pointerType === 'mouse' && deArbol(ev); if (b && !b.contains(ev.relatedTarget)) asomar(null); });
    arbol.addEventListener('focusin', (ev) => { const b = deArbol(ev); if (b && b.matches(':focus-visible')) asomar(b.dataset.id); });
    arbol.addEventListener('focusout', (ev) => { if (deArbol(ev)) asomar(null); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && fijo && !$('vista-conocimientos').hidden && !$('paleta').open) { const volver = ficha.contains(document.activeElement) ? boton[fijo] : null; elegir(null); if (volver) volver.focus(); } });
    if (window.ResizeObserver) new ResizeObserver(() => trazar()).observe(arbol); else window.addEventListener('resize', () => trazar());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => trazar());
  }

  /* ── Líneas: del centro a cada rama y de cada rama a sus hojas ── */
  function caja(el) { const a = arbol.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height, cy: r.top - a.top + r.height / 2, cx: r.left - a.left + r.width / 2 }; }
  const n1 = (v) => Math.round(v * 10) / 10;
  function curva(x1, y1, x2, y2) { const m = (x1 + x2) / 2; return 'M' + n1(x1) + ' ' + n1(y1) + 'C' + n1(m) + ' ' + n1(y1) + ' ' + n1(m) + ' ' + n1(y2) + ' ' + n1(x2) + ' ' + n1(y2); }
  function codo(x1, y1, x2, y2) { const r = Math.max(0, Math.min(10, y2 - y1, x2 - x1)); return 'M' + n1(x1) + ' ' + n1(y1) + 'V' + n1(y2 - r) + 'Q' + n1(x1) + ' ' + n1(y2) + ' ' + n1(x1 + r) + ' ' + n1(y2) + 'H' + n1(x2); }
  function trazar() {
    if (!armado || !arbol.offsetWidth) return;
    const antes = enColumna; enColumna = getComputedStyle(arbol).getPropertyValue('--modo').trim() === 'columna';
    const raiz = caja($('arbol-raiz'));
    RAMAS.forEach((r) => {
      const p = caja(boton[r.id]), izq = r.lado === 'izq';
      linea[r.id].setAttribute('d', enColumna ? codo(raiz.x + 14, raiz.y + raiz.h, p.x, p.cy) : izq ? curva(raiz.x, raiz.cy, p.x + p.w, p.cy) : curva(raiz.x + raiz.w, raiz.cy, p.x, p.cy));
      DE_RAMA[r.id].forEach((s) => {
        if (!boton[s.id].offsetParent) { linea[s.id].setAttribute('d', ''); return; }
        const q = caja(boton[s.id].firstChild);
        linea[s.id].setAttribute('d', enColumna ? codo(p.x + 14, p.y + p.h, q.x, q.cy) : izq ? curva(p.x, p.cy, q.x + q.w, q.cy) : curva(p.x + p.w, p.cy, q.x, q.cy));
      });
    });
    if (antes !== enColumna) { fichaDe = undefined; if (enColumna && fijo && RAMA[fijo]) { abiertas.add(fijo); fijo = null; pintarFoco(); } pintarAbiertas(); pintarFicha(); requestAnimationFrame(trazar); }
    pintarLazos();
  }
  function pintarAbiertas() {
    RAMAS.forEach((r) => { const si = abiertas.has(r.id) || !!(fijo && POR[fijo] && POR[fijo].rama === r.id); rama[r.id].classList.toggle('abierta', si); if (enColumna) boton[r.id].setAttribute('aria-expanded', String(si)); else boton[r.id].removeAttribute('aria-expanded'); });
  }
  /* Una conexión entre dos temas: se curva hacia el centro del árbol, por encima de las ramas */
  function lazo(a, b, clase) {
    const A = caja(boton[a].firstChild), B = caja(boton[b].firstChild), sa = lado(a) === 'izq' ? 1 : -1, sb = lado(b) === 'izq' ? 1 : -1;
    const xa = A.cx + sa * 7, xb = B.cx + sb * 7, R = caja(boton[POR[a].rama]), hueco = Math.max(20, (sa > 0 ? R.x - A.cx : A.cx - R.x - R.w) - 8);
    const tiro = sa === sb ? Math.max(18, Math.min(hueco * 1.15, 14 + Math.abs(B.cy - A.cy) * .1)) : Math.abs(xb - xa) * .42;
    const p = trazo(clase); p.setAttribute('d', 'M' + n1(xa) + ' ' + n1(A.cy) + 'C' + n1(xa + sa * tiro) + ' ' + n1(A.cy) + ' ' + n1(xb + sb * tiro) + ' ' + n1(B.cy) + ' ' + n1(xb) + ' ' + n1(B.cy));
    return lazos.appendChild(p);
  }
  function pintarLazos(animar) {
    lazos.textContent = '';
    const id = asomado || fijo; if (!id || !POR[id] || enColumna) return;
    const nuevos = POR[id].base.map((b) => lazo(id, b, 'base')).concat((FRUTOS[id] || []).map((f) => lazo(id, f, 'fruto')));
    if (animar && gsapOk && !SIN_MOV) nuevos.forEach((p) => { if (p.classList.contains('fruto')) gsap.from(p, { opacity: 0, duration: .3 }); else { const L = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: .35, ease: 'power2.out', clearProps: 'strokeDasharray,strokeDashoffset' }); } });
  }

  /* ── Qué queda encendido: el tema elegido, su rama y los temas con que se conecta ── */
  function pintarFoco(animar) {
    const id = asomado || fijo;
    arbol.classList.toggle('con-foco', !!id);
    Object.keys(boton).forEach((k) => { boton[k].classList.remove('es-foco', 'es-vecino', 'es-rama'); boton[k].setAttribute('aria-pressed', String(k === fijo)); linea[k].classList.remove('activo'); });
    if (id && RAMA[id]) { boton[id].classList.add('es-foco'); linea[id].classList.add('activo'); DE_RAMA[id].forEach((s) => { boton[s.id].classList.add('es-rama'); linea[s.id].classList.add('activo'); }); }
    else if (id) {
      const s = POR[id]; boton[id].classList.add('es-foco'); boton[s.rama].classList.add('es-rama'); linea[id].classList.add('activo'); linea[s.rama].classList.add('activo');
      s.base.concat(FRUTOS[id] || []).forEach((v) => boton[v].classList.add('es-vecino'));
    }
    pintarLazos(animar);
  }

  /* ── La ficha: qué es el tema, en qué se apoya, a qué da paso y dónde aparece en el sitio ── */
  function grupo(clase, titulo) { const g = crear('div', 'ficha-grupo ' + clase); g.appendChild(crear('h3', null, titulo)); return g; }
  function temas(g, ids) {
    const ul = crear('ul', 'ficha-lista');
    ids.forEach((v) => { const li = crear('li', 'c-' + RAMA[POR[v].rama].tono), b = crear('button', 'etiqueta' + (POR[v].en ? ' brote' : '')); b.type = 'button'; b.appendChild(crear('i', 'nudo')); b.appendChild(crear('span', null, POR[v].nombre));
      b.addEventListener('click', (ev) => elegir(v, ev.detail === 0)); li.appendChild(b); ul.appendChild(li); });
    g.appendChild(ul); return g;
  }
  function lecturas(ids) {
    const g = grupo('lecturas' + (ids.length > 3 ? ' muchas' : ''), ids.length === 1 ? 'Lo leí en' : 'Lo leí en estos libros'), ul = crear('ul', 'ficha-enlaces');
    ids.forEach((l) => { const li = crear('li'), a = crear('a'); a.href = '#/libro/' + l; a.appendChild(crear('i', 'librito t-' + PORID[l].tema)); a.appendChild(crear('span', null, PORID[l].corto || PORID[l].titulo)); li.appendChild(a); li.appendChild(crear('span', 'tenue', ', ' + PORID[l].autor.replace(/ \(.*\)$/, ''))); ul.appendChild(li); });
    g.appendChild(ul); return g;
  }
  function enlaces(lista) { const g = grupo('sitio', 'En este sitio'), ul = crear('ul', 'ficha-enlaces'); lista.forEach((v) => { const li = crear('li'), a = crear('a', null, v[0]); a.href = v[1]; li.appendChild(a); ul.appendChild(li); }); g.appendChild(ul); return g; }
  function pintarFicha() {
    const id = enColumna ? fijo : (asomado || fijo), clave = id + '|' + enColumna + '|' + (id === fijo);
    if (clave === fichaDe) return; fichaDe = clave;
    if (enColumna && fijo) { if (RAMA[fijo]) boton[fijo].after(ficha); else boton[fijo].closest('li').appendChild(ficha); } else if (ficha.parentNode !== casa) casa.appendChild(ficha);
    ficha.textContent = ''; ficha.className = 'saber-ficha' + (id ? '' : ' vacia');
    const cabeza = crear('div', 'ficha-cabeza'); ficha.appendChild(cabeza);
    if (!id) {
      cabeza.appendChild(crear('p', 'ficha-texto', 'Elige un tema del árbol: verás en qué otros se apoya, a cuáles da paso y qué libros lo acompañan.'));
      const claves = crear('p', 'ficha-claves'); [['', 'Se apoya en'], ['fruto', 'Da paso a']].forEach((c) => { const s = crear('span'); s.appendChild(crear('i', c[0])); s.appendChild(document.createTextNode(c[1])); claves.appendChild(s); }); ficha.appendChild(claves);
      return;
    }
    const s = POR[id], r = s ? RAMA[s.rama] : RAMA[id];
    const arriba = crear('p', 'ficha-rama c-' + r.tono);
    if (s) { arriba.appendChild(crear('i', 'nudo' + (s.en ? ' brote' : ''))); arriba.appendChild(document.createTextNode(r.nombre)); if (s.en) arriba.appendChild(crear('span', 'anio', 'Lo curso en ' + s.en)); }
    else arriba.appendChild(document.createTextNode('Rama con ' + DE_RAMA[id].length + ' temas'));
    cabeza.appendChild(arriba);
    cabeza.appendChild(crear('h2', null, (s || r).nombre)).tabIndex = -1;
    cabeza.appendChild(crear('p', 'ficha-texto', (s || r).texto));
    if (s) {
      if (s.base.length) ficha.appendChild(temas(grupo('base', 'Se apoya en'), s.base));
      if (FRUTOS[id]) ficha.appendChild(temas(grupo('fruto', 'Da paso a'), FRUTOS[id]));
      if (s.libros && s.libros.length) ficha.appendChild(lecturas(s.libros));
    } else ficha.appendChild(temas(grupo('temas', 'Sus temas'), DE_RAMA[id].map((x) => x.id)));
    if ((s || r).ver) ficha.appendChild(enlaces((s || r).ver));
    if (id === fijo) { const x = crear('button', 'ficha-cerrar'); x.type = 'button'; x.setAttribute('aria-label', 'Quitar la selección'); x.appendChild(icono('x')); x.addEventListener('click', () => { const volver = boton[fijo]; elegir(null); volver.focus({ preventScroll: true }); }); ficha.appendChild(x); }
  }

  function asomar(id) { clearTimeout(reloj); reloj = setTimeout(() => { if (asomado === id) return; asomado = id; pintarFoco(true); pintarFicha(); }, id ? 70 : 150); }
  function elegir(id, conTeclado) {
    clearTimeout(reloj); fijo = existe(id) ? id : null; asomado = null;
    if (enColumna && fijo && RAMA[fijo]) { abiertas.add(fijo); fijo = null; }
    if (fijo && POR[fijo]) abiertas.add(POR[fijo].rama);
    irA('conocimientos' + (fijo ? '/' + fijo : ''), true);
    pintarAbiertas(); if (enColumna) trazar();
    pintarFoco(true); pintarFicha();
    if (fijo && enColumna) requestAnimationFrame(() => boton[fijo].scrollIntoView({ block: 'nearest' }));
    if (fijo && conTeclado) { const h = ficha.querySelector('h2'); if (h) h.focus({ preventScroll: !enColumna }); }
  }
  /* La primera vez, el árbol crece desde el centro */
  function crecer() {
    if (crecido) return; crecido = true;
    if (!gsapOk || SIN_MOV) return;
    const todas = Array.from(trazos.querySelectorAll('path'));
    todas.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    gsap.to(trazos.querySelectorAll('.tronco'), { strokeDashoffset: 0, duration: .6, ease: 'power2.out', stagger: .05 });
    gsap.to(trazos.querySelectorAll('.ramita'), { strokeDashoffset: 0, duration: .45, ease: 'power2.out', stagger: .012, delay: .3, onComplete: () => todas.forEach((p) => { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; }) });
    gsap.from(arbol.querySelectorAll('.rama-nombre'), { opacity: 0, duration: .35, stagger: .05, delay: .15, clearProps: 'opacity' });
    gsap.from(arbol.querySelectorAll('.hoja'), { opacity: 0, duration: .3, stagger: .012, delay: .45, clearProps: 'opacity' });
  }
  function mostrar(id) {
    armar(); clearTimeout(reloj); fijo = existe(id) ? id : null; asomado = null;
    enColumna = getComputedStyle(arbol).getPropertyValue('--modo').trim() === 'columna';
    if (enColumna && fijo && RAMA[fijo]) { abiertas.add(fijo); fijo = null; }
    if (fijo && POR[fijo]) abiertas.add(POR[fijo].rama);
    pintarAbiertas(); trazar(); crecer(); pintarFoco(); pintarFicha();
    if (fijo && enColumna) requestAnimationFrame(() => boton[fijo].scrollIntoView({ block: 'center' }));
  }
  return { mostrar, existe, temas: SABERES, rama: (id) => RAMA[id] };
})();
$('entrada-arbol-texto').textContent = 'Un árbol con ' + SABERES.length + ' temas y mis ' + LIBROS.length + ' libros: lo que estudié, lo que aprendí trabajando y lo que leo.';

/* ═══════════ Visitas: contador sin cookies y aviso al dueño del sitio ═══════════
   Solo funciona con el sitio publicado. Usa Vercel Web Analytics (datos agregados, sin cookies) y la función /api/aviso.
   No cuenta a quien pide no ser seguido (Do Not Track o Global Privacy Control) ni al navegador que entró por #/no-contarme. */
const Visitas = (function () {
  const CLAVE = 'idamanes-no-contar', sitio = location.hostname;
  const publicado = location.protocol === 'https:' && (DOMINIOS.includes(sitio) || /\.vercel\.app$/.test(sitio));
  const pideNoSeguir = navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true || navigator.webdriver === true;   // tampoco se cuentan los navegadores manejados por un programa
  let excluido = false, cargado = false, ultima = null;
  try { excluido = localStorage.getItem(CLAVE) === '1'; } catch (e) { /* sin almacenamiento */ }
  const activo = () => publicado && !excluido && !pideNoSeguir;
  function pagina(ruta, patron) {
    if (!activo() || ruta === ultima) return; ultima = ruta;
    if (!cargado) {            // el script oficial de Vercel, con el registro automático apagado: como el sitio navega con #, cada página se informa a mano
      cargado = true; window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
      const s = document.createElement('script'); s.defer = true; s.src = '/_vercel/insights/script.js'; s.dataset.disableAutoTrack = '1'; document.head.appendChild(s);
    }
    window.va('pageview', { route: patron || ruta, path: ruta });
  }
  function avisar(tipo, ruta) {
    if (!activo()) return;
    try { const k = 'idamanes-aviso-' + tipo; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* sin almacenamiento: se avisa igual */ }
    let referente = ''; try { referente = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { referente = ''; }
    if (referente === sitio) referente = '';
    const ancho = Math.min(window.innerWidth, screen.width || window.innerWidth), tactil = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    const cuerpo = JSON.stringify({ tipo: tipo, ruta: ruta, referente: referente, idioma: String(navigator.language || '').slice(0, 12), pantalla: ancho < 700 ? 'teléfono' : (tactil && ancho < 1100 ? 'tablet' : 'computador') });
    try { fetch('/api/aviso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: cuerpo, keepalive: true }).catch(() => {}); } catch (e) { /* sin red */ }
  }
  function excluir(si) { excluido = si; try { if (si) localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE); return true; } catch (e) { return false; } }
  return { pagina, avisar, excluir };
})();
let relojAvisoSitio = 0;
function avisoSitio(texto) { const a = $('aviso-sitio'); a.textContent = texto; a.hidden = false; clearTimeout(relojAvisoSitio); relojAvisoSitio = setTimeout(() => { a.hidden = true; }, 7000); }

/* ═══════════ Código: los proyectos de GitHub, ejecutados dentro del sitio ═══════════ */
const Codigo = (function () {
  let INDICE = null;
  try { const dato = document.getElementById('codigo-indice'); INDICE = typeof CODIGO_INDICE !== 'undefined' ? CODIGO_INDICE : dato ? JSON.parse(dato.textContent) : null; } catch (e) { INDICE = null; }
  const PROYECTOS = INDICE ? INDICE.proyectos : [], POR = {}, PASOS = [];   // PASOS: cada versión de cada proyecto, en orden de fecha
  PROYECTOS.forEach((p) => { POR[p.id] = p; p.versiones.forEach((v) => PASOS.push({ p, v })); });
  PASOS.sort((a, b) => a.v.t - b.v.t).forEach((x, n) => { x.v.paso = n; });
  const FAMILIAS = { web: 'HTML y CSS', js: 'JavaScript', react: 'React', python: 'Python' };
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const partes = (f) => f.split('-').map(Number);
  const fechaCorta = (f) => { const x = partes(f); return x[2] + ' ' + MESES[x[1] - 1].slice(0, 3) + ' ' + x[0]; };
  const fechaLarga = (f) => { const x = partes(f); return IDIOMA === 'en' ? MESES[x[1] - 1] + ' ' + x[2] + ', ' + x[0] : x[2] + ' de ' + MESES[x[1] - 1] + ' de ' + x[0]; };
  const mesLargo = (f) => { const x = partes(f); return IDIOMA === 'en' ? MESES[x[1] - 1] + ' ' + x[0] : MESES[x[1] - 1] + ' de ' + x[0]; };
  const diaSemana = (f) => { const x = partes(f); return DIAS[new Date(Date.UTC(x[0], x[1] - 1, x[2])).getUTCDay()]; };
  const ruta = (p, v, demo) => '#/codigo/' + encodeURIComponent(p.id) + (v ? '/' + v.sha + (demo ? '/' + demo : '') : '');

  /* Los textos (código fuente y demostraciones) van comprimidos; se abren la primera vez que hacen falta */
  let promesaTextos = null;
  function textos() {
    if (!promesaTextos) promesaTextos = (async function () {
      if (PARTES_SITIO.textos) { const r = await fetch(PARTES_SITIO.textos); if (!r.ok) throw new Error('sin textos'); return r.json(); }
      if (typeof DecompressionStream !== 'function') throw new Error('sin descompresión');
      const binario = Uint8Array.from(atob(document.getElementById('codigo-textos').textContent.trim()), (c) => c.charCodeAt(0));
      return JSON.parse(await new Response(new Blob([binario]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    })();
    return promesaTextos;
  }

  /* ── La bitácora de Ingeniería: los proyectos para empezar (DESTACADOS, en datos.js) ── */
  const destacados = DESTACADOS.map((id) => POR[id]).filter(Boolean);
  function pintarDestacados() {
    const caja = $('destacados'); caja.textContent = ''; caja.hidden = !destacados.length;
    destacados.forEach((p, i) => {
      const a = crear('a', 'destacado'), ult = p.versiones[p.versiones.length - 1]; a.href = ruta(p);
      if (!i && p.miniatura) { a.classList.add('con-imagen'); const img = new Image(1200, 750); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.src = p.miniatura; img.addEventListener('error', () => { img.remove(); a.classList.remove('con-imagen'); }); a.appendChild(img); }
      const texto = crear('span', 'destacado-texto');
      texto.appendChild(crear('span', 'destacado-tec', p.tec.join(', ') + ' · ' + partes(ult.fecha)[0]));
      texto.appendChild(crear('span', 'destacado-titulo titulo', p.titulo));
      texto.appendChild(crear('span', 'destacado-resumen', p.resumen));
      const ir = crear('span', 'paso-ir'); ir.appendChild(icono('play')); ir.appendChild(document.createTextNode('Ejecutar')); texto.appendChild(ir);
      a.appendChild(texto); caja.appendChild(a);
    });
  }
  function abrirDias(si) {
    $('bitacora-dias').hidden = !si; $('ver-dias').setAttribute('aria-expanded', String(si));
    $('ver-dias').textContent = si ? 'Ocultar los días' : 'Ver los ' + PROYECTOS.length + ' proyectos, día por día';
  }
  $('ver-dias').addEventListener('click', () => abrirDias($('bitacora-dias').hidden));

  /* ── Y todo lo programado: un renglón por día, del más nuevo al más antiguo ── */
  let filtro = 'todo';
  function pintarBitacora() {
    if (!PROYECTOS.length) return;
    if ($('bitacora').hidden) { $('bitacora').hidden = false; $('sin-bitacora').hidden = true; pintarDestacados(); abrirDias(!destacados.length); }
    const filtros = $('bitacora-filtros'); filtros.textContent = '';
    [['todo', 'Todo']].concat(Object.keys(FAMILIAS).filter((k) => PROYECTOS.some((p) => p.familia === k)).map((k) => [k, FAMILIAS[k]])).forEach((par) => {
      const b = crear('button', 'filtro'); b.type = 'button'; b.setAttribute('aria-pressed', String(filtro === par[0]));
      if (par[0] !== 'todo') b.appendChild(crear('span', 'fam fam-' + par[0]));
      b.appendChild(document.createTextNode(par[1]));
      b.addEventListener('click', () => { filtro = par[0]; pintarBitacora(); });
      filtros.appendChild(b);
    });
    const pasos = PASOS.filter((x) => filtro === 'todo' || x.p.familia === filtro);
    const porDia = new Map();
    pasos.slice().reverse().forEach((x) => { if (!porDia.has(x.v.fecha)) porDia.set(x.v.fecha, new Map()); const delDia = porDia.get(x.v.fecha); if (!delDia.has(x.p.id)) delDia.set(x.p.id, []); delDia.get(x.p.id).push(x); });
    const dias = $('dias'); dias.textContent = '';
    let mes = null, lista = null;
    porDia.forEach((proyectos, fecha) => {
      if (mesLargo(fecha) !== mes) { mes = mesLargo(fecha); const s = crear('section', 'mes'); s.appendChild(crear('h3', null, mes.charAt(0).toUpperCase() + mes.slice(1))); lista = crear('ol'); s.appendChild(lista); dias.appendChild(s); }
      const li = crear('li', 'dia'), cuando = crear('time', 'dia-fecha'); cuando.dateTime = fecha;
      cuando.appendChild(crear('b', null, String(partes(fecha)[2]))); cuando.appendChild(document.createTextNode(diaSemana(fecha))); li.appendChild(cuando);
      const caja = crear('div');
      proyectos.forEach((xs) => {
        const ult = xs[0], a = crear('a', 'paso'); a.href = ruta(ult.p, ult.v);
        const titulo = crear('span', 'paso-titulo'); titulo.appendChild(crear('span', 'fam fam-' + ult.p.familia)); titulo.appendChild(document.createTextNode(ult.p.titulo)); a.appendChild(titulo);
        a.appendChild(crear('span', 'paso-mensaje', '«' + ult.v.mensaje + '»' + (xs.length > 1 ? ', ' + xs.length + ' versiones ese día' : '')));
        const lado = crear('span', 'paso-lado'); lado.appendChild(crear('span', 'paso-tec', ult.p.tec.join(', ')));
        const ir = crear('span', 'paso-ir'); ir.appendChild(icono('play')); ir.appendChild(document.createTextNode('Ejecutar')); lado.appendChild(ir); a.appendChild(lado);
        caja.appendChild(a);
      });
      li.appendChild(caja); lista.appendChild(li);
    });
    const nProyectos = new Set(pasos.map((x) => x.p.id)).size;
    $('bitacora-cuenta').textContent = pasos.length ? nProyectos + (nProyectos === 1 ? ' proyecto y ' : ' proyectos y ') + pasos.length + (pasos.length === 1 ? ' versión en ' : ' versiones en ') + porDia.size + (porDia.size === 1 ? ' día' : ' días') + ', entre ' + mesLargo(pasos[0].v.fecha) + ' y ' + mesLargo(pasos[pasos.length - 1].v.fecha) + '.' : '';
    const nota = $('bitacora-nota'); nota.textContent = 'El código viene de ';
    const enlace = crear('a', null, 'github.com/' + INDICE.usuario); enlace.href = 'https://github.com/' + INDICE.usuario; enlace.rel = 'noopener'; nota.appendChild(enlace);
    nota.appendChild(document.createTextNode(', copiado el ' + fechaLarga(INDICE.generado) + '. Solo aparecen las versiones que se ejecutan sin errores.'));
  }

  /* ── Código fuente con colores ── */
  const REGLAS = {
    js: [/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|this|null|undefined|true|false)\b|(\b\d+(?:\.\d+)?\b)|(<\/?[A-Za-z][\w.]*)/g, ['c', 's', 'k', 'n', 't']],
    py: [/(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[fr]?"(?:\\.|[^"\\\n])*"|[fr]?'(?:\\.|[^'\\\n])*')|\b(def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|with|try|except|finally|raise|pass|break|continue|lambda|None|True|False)\b|(\b\d+(?:\.\d+)?\b)/g, ['c', 's', 'k', 'n']],
    css: [/(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@[\w-]+)|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|ms|s|deg|fr|%)?)|([\w-]+)(?=\s*:)/g, ['c', 's', 'k', 'n', 'a']],
    html: [/(<!--[\s\S]*?-->)|(<\/?[A-Za-z][^>]*>)/g, ['c', 'etiqueta']],
    etiqueta: [/(^<\/?[\w:-]+|\/?>$)|("[^"]*"|'[^']*')|([\w:-]+)(?==)/g, ['t', 's', 'a']]
  };
  const LENGUAJE = { js: 'js', jsx: 'js', mjs: 'js', cjs: 'js', ts: 'js', tsx: 'js', json: 'js', py: 'py', css: 'css', scss: 'css', html: 'html', htm: 'html', svg: 'html' };
  function trozos(texto, lenguaje) {
    const regla = REGLAS[lenguaje]; if (!regla) return [['', texto]];
    const re = regla[0], clases = regla[1], fuera = []; let i = 0, m; re.lastIndex = 0;
    while ((m = re.exec(texto))) {
      if (m[0] === '') { re.lastIndex++; continue; }
      if (m.index > i) fuera.push(['', texto.slice(i, m.index)]);
      let clase = ''; for (let g = 1; g < m.length; g++) if (m[g] != null) { clase = clases[g - 1]; break; }
      if (clase === 'etiqueta') trozos(m[0], 'etiqueta').forEach((x) => fuera.push(x)); else fuera.push([clase, m[0]]);
      i = m.index + m[0].length;
    }
    if (i < texto.length) fuera.push(['', texto.slice(i)]);
    return fuera;
  }
  function pintarFuente(texto, nombre) {
    const destino = $('fuente-codigo'); destino.textContent = '';
    const fragmento = document.createDocumentFragment(); let linea = crear('span', 'ln'), n = 0;
    const cerrar = () => { fragmento.appendChild(linea); linea = crear('span', 'ln'); n++; };
    trozos(texto.replace(/\r\n?/g, '\n').replace(/\t/g, '  '), LENGUAJE[(nombre.split('.').pop() || '').toLowerCase()]).forEach((par) => {
      par[1].split('\n').forEach((pedazo, k) => { if (k > 0) cerrar(); if (pedazo) { if (par[0]) linea.appendChild(crear('span', par[0], pedazo)); else linea.appendChild(document.createTextNode(pedazo)); } });
    });
    cerrar(); destino.appendChild(fragmento);
    const caja = $('fuente'); caja.scrollTop = 0; caja.scrollLeft = 0; caja.setAttribute('aria-label', 'Código de ' + nombre + ', ' + n + ' líneas');
  }

  /* ── El reproductor ── */
  let actualP = null, actualV = null, actualD = 0, turno = 0, marco = null, alListo = null, estaListo = false, tamano = 'natural', archivo = null, relojes = [], relojAviso = 0, nLineas = 0, nRecursos = 0, listos = null;
  const espera = (f, ms) => { relojes.push(setTimeout(f, ms)); };
  function resolver(id, sha, demo) {
    const p = POR[id]; if (!p) return null;
    let vi = p.versiones.findIndex((v) => v.sha === sha); if (vi < 0) vi = p.versiones.length - 1;
    const d = parseInt(demo, 10);
    return { id: id, vi: vi, demo: d > 0 && d < p.versiones[vi].demos.length ? d : 0 };
  }
  function limpiar() { relojes.forEach(clearTimeout); relojes = []; clearTimeout(relojAviso); if (marco) { marco.remove(); marco = null; } alListo = null; estaListo = false; }
  function ajustar() {
    if (!marco) return;
    const lienzo = $('lienzo'), ancho = lienzo.clientWidth, alto = lienzo.clientHeight, pagina = actualV.demos[actualD].modo === 'pagina';
    // por defecto la página usa el ancho disponible; los botones la muestran como en un teléfono o como en un computador, a escala
    const elegible = pagina && ancho > 560, natural = !elegible || tamano === 'natural' ? ancho : (tamano === 'telefono' ? 390 : Math.max(ancho, 1280)), escala = Math.min(1, ancho / natural);
    marco.style.width = natural + 'px'; marco.style.height = Math.round(alto / escala) + 'px';
    marco.style.transform = escala === 1 ? '' : 'scale(' + escala + ')';
    marco.style.marginLeft = ancho > natural ? Math.round((ancho - natural) / 2) + 'px' : '0';
    lienzo.classList.toggle('telefono', ancho > natural);
    $('ver-telefono').hidden = $('ver-escritorio').hidden = !elegible;      // en pantallas chicas la página ya se ve a tamaño de teléfono
  }
  function anotar(tipo, texto, esError) {
    const lista = $('consola-lista'); if (nLineas >= 300) return;
    if (!nLineas) lista.textContent = '';
    const li = crear('li', esError ? 'error' : null); li.appendChild(crear('span', null, tipo)); li.appendChild(crear('span', null, texto)); lista.appendChild(li);
    nLineas++; $('consola-cuenta').textContent = '(' + nLineas + ')'; lista.scrollTop = lista.scrollHeight;
  }
  function avisar(texto) { const a = $('aviso-demo'); a.textContent = texto; a.hidden = false; clearTimeout(relojAviso); relojAviso = setTimeout(() => { a.hidden = true; }, 5200); }
  window.addEventListener('message', (e) => {
    if (!marco || e.source !== marco.contentWindow || !e.data || e.data.idamanes !== 1) return;     // solo se escucha a la demostración abierta
    const t = e.data.t, d = e.data.d || {}, x = typeof d.x === 'string' ? d.x : '';
    if (t === 'listo') { if (!estaListo) { estaListo = true; if (alListo) alListo(); } }
    else if (t === 'consola') anotar(d.n === 'error' ? 'error' : d.n === 'warn' ? 'advertencia' : 'consola', x, d.n === 'error');
    else if (t === 'error') { anotar('error', x, true); $('consola').open = true; }
    else if (t === 'aviso') { anotar('ventana', x); avisar('La página dice: ' + x); }
    else if (t === 'formulario') { anotar('formulario', 'La página envió su formulario. En la demostración no se manda nada.'); avisar('Formulario enviado. En la demostración no se manda nada a ningún servidor.'); }
    else if (t === 'enlace') {
      if (d.interno) { anotar('enlace', x + ': lleva a otra página del proyecto, que no forma parte de esta demostración.'); avisar('Ese enlace lleva a otra página del proyecto, que no forma parte de esta demostración.'); }
      else anotar('enlace', 'Se abrió en otra pestaña: ' + x);
    }
    else if (t === 'recurso') { nRecursos++; if (nRecursos <= 4) anotar('recurso', 'No cargó ' + x); else if (nRecursos === 5) anotar('recurso', 'Hay más archivos externos que no cargaron.'); }
  });
  function arrancar() {
    limpiar();
    const v = actualV, d = v.demos[actualD], caja = $('arranque'), miTurno = turno;
    caja.textContent = ''; caja.classList.remove('fuera'); caja.hidden = false;
    const lineas = ['Versión del ' + fechaLarga(v.fecha) + ', commit ' + v.sha];
    if (d.modo === 'pruebas') lineas.push('Ejecutando las pruebas en un intérprete compatible con Jest');
    else if (d.modo === 'consola') lineas.push('Ejecutando ' + d.nombre + ' y mostrando lo que escribe en la consola');
    else if (d.modo === 'cuaderno') lineas.push('Abriendo el cuaderno con las salidas que quedaron guardadas');
    else if (d.compilado) lineas.push('Código compilado desde los archivos fuente del proyecto');
    else lineas.push('Abriendo ' + d.nombre + ' con sus estilos');
    lineas.push('Dentro de un marco aislado del resto del sitio');
    lineas.forEach((t, i) => { const p = crear('p', null, t); caja.appendChild(p); if (SIN_MOV) p.classList.add('ve'); else espera(() => p.classList.add('ve'), 40 + i * 170); });
    $('consola-lista').textContent = ''; $('consola-lista').appendChild(crear('li', 'vacia', 'Lo que la página escriba en la consola aparecerá aquí.'));
    nLineas = 0; nRecursos = 0; $('consola-cuenta').textContent = ''; $('consola').open = false; $('aviso-demo').hidden = true;
    const varias = v.demos.length > 1, pestanas = $('demos'); pestanas.hidden = !varias; pestanas.textContent = '';
    if (varias) v.demos.forEach((x, i) => { const b = crear('button', null, x.nombre); b.type = 'button'; b.setAttribute('aria-pressed', String(i === actualD)); b.addEventListener('click', () => { irA(ruta(actualP, v, i)); }); pestanas.appendChild(b); });
    $('pantalla-nombre').textContent = varias ? '' : d.nombre;
    $('ver-telefono').hidden = $('ver-escritorio').hidden = d.modo !== 'pagina';
    const nota = [];
    if (d.compilado) nota.push('Esta versión se compiló con esbuild desde el código fuente; React y Bootstrap llegan desde una CDN.');
    if (v.colab) nota.push('El commit de esta versión lo hizo otra persona del equipo.');
    nota.push('La demostración corre en un marco aislado: no puede leer ni cambiar nada del resto del sitio.');
    $('codigo-nota').textContent = nota.join(' ');
    textos().then((T) => {
      if (miTurno !== turno) return;
      pintarArchivos(T);
      marco = document.createElement('iframe'); marco.className = 'marco'; marco.title = 'Demostración de ' + actualP.titulo;
      marco.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox');   // allow-forms: sin él, los formularios ni siquiera avisan que se enviaron marco.setAttribute('referrerpolicy', 'no-referrer');
      marco.srcdoc = T[d.html].replace('<!--ARNES-->', () => '<script>' + ARNES + '</' + 'script>');
      const lienzo = $('lienzo'); lienzo.insertBefore(marco, lienzo.firstChild); ajustar();
      const inicio = Date.now(), abrir = () => { if (miTurno !== turno) return; caja.classList.add('fuera'); espera(() => { if (miTurno === turno) caja.hidden = true; }, 380); };
      alListo = () => espera(abrir, Math.max(0, (SIN_MOV ? 0 : 950) - (Date.now() - inicio)));
      espera(() => { if (miTurno === turno && !estaListo) caja.appendChild(crear('p', 've falla', 'La página está tardando en responder. Si esto es una vista previa, abre el sitio en el navegador.')); }, 8000);
    }, () => {
      if (miTurno !== turno) return;
      const p = crear('p', 've falla', 'Este navegador no puede abrir las demostraciones. Prueba con una versión reciente de Chrome, Firefox o Safari.'); caja.appendChild(p);
    });
  }
  function pintarArchivos(T) {
    const caja = $('archivos'), lista = actualV.archivos; caja.textContent = '';
    if (!lista.length) { const d = $('fuente-codigo'); d.textContent = ''; d.appendChild(crear('span', 'fuente-vacia', 'En esta versión no hay archivos de código propios para mostrar.')); return; }
    if (!lista.some((x) => x[0] === archivo)) archivo = lista[0][0];
    const base = (n) => n.split('/').pop(), repetido = (n) => lista.filter((x) => base(x[0]) === base(n)).length > 1;
    lista.forEach((par) => {
      const nombre = par[0], b = crear('button', 'pestana', repetido(nombre) ? nombre.split('/').slice(-3).join('/') : base(nombre));
      b.type = 'button'; b.title = nombre; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(nombre === archivo));
      b.addEventListener('click', () => { archivo = nombre; pintarArchivos(T); });
      caja.appendChild(b);
    });
    const elegido = lista.find((x) => x[0] === archivo); pintarFuente(T[elegido[1]], elegido[0]);
  }
  function pintarVersiones() {
    const ol = $('versiones'); ol.textContent = '';
    actualP.versiones.forEach((v) => {
      const li = crear('li'), a = crear('a', 'version'); a.href = ruta(actualP, v);
      a.appendChild(crear('b', null, fechaCorta(v.fecha))); a.appendChild(crear('span', null, v.mensaje));
      if (v.colab) a.appendChild(crear('small', null, 'Commit de otra persona del equipo'));
      if (v === actualV) { a.setAttribute('aria-current', 'true'); requestAnimationFrame(() => { const nav = ol.parentNode; nav.scrollLeft = Math.max(0, li.offsetLeft - nav.clientWidth / 2 + li.offsetWidth / 2); }); }
      li.appendChild(a); ol.appendChild(li);
    });
  }
  function vecino(delta) { const x = actualV ? PASOS[actualV.paso + delta] : null; return x ? ruta(x.p, x.v) : null; }
  function pintarVecinos() {
    [['codigo-anterior', -1, 'Antes'], ['codigo-siguiente', 1, 'Después']].forEach((c) => {
      const a = $(c[0]), x = PASOS[actualV.paso + c[1]]; a.textContent = '';
      if (!x) { a.hidden = true; a.removeAttribute('href'); return; }
      a.hidden = false; a.href = ruta(x.p, x.v); a.appendChild(crear('small', null, c[2] + ', el ' + fechaCorta(x.v.fecha))); a.appendChild(crear('span', null, x.p.titulo));
    });
  }
  function mostrar(r) {
    const p = POR[r.id], cambio = actualP !== p;
    actualP = p; actualV = p.versiones[r.vi]; actualD = r.demo; turno++;
    if (cambio) archivo = null;
    $('codigo-titulo').textContent = p.titulo; $('codigo-resumen').textContent = p.resumen; $('codigo-resumen').hidden = !p.resumen;
    const tec = $('codigo-tec'); tec.textContent = ''; p.tec.forEach((x) => tec.appendChild(crear('span', 'etiqueta', x)));
    $('codigo-github').href = p.url;
    pintarVersiones(); pintarVecinos(); arrancar();
    return cambio;
  }
  function ampliar(si) {
    const pantalla = $('pantalla'), b = $('ampliar'); pantalla.classList.toggle('amplia', si);
    b.setAttribute('aria-pressed', String(si)); b.setAttribute('aria-label', si ? 'Volver al tamaño normal' : 'Ampliar la pantalla'); b.title = b.getAttribute('aria-label');
    b.textContent = ''; b.appendChild(si ? icono('minimize-2') : icono('maximize-2')); ajustar();
  }
  function salir() { turno++; limpiar(); if ($('pantalla').classList.contains('amplia')) ampliar(false); actualP = null; actualV = null; }
  if (PROYECTOS.length) {
    $('reiniciar').addEventListener('click', () => { if (actualV) { turno++; arrancar(); } });
    [['ver-telefono', 'telefono'], ['ver-escritorio', 'escritorio']].forEach((par) => $(par[0]).addEventListener('click', () => {
      tamano = tamano === par[1] ? 'natural' : par[1];
      $('ver-telefono').setAttribute('aria-pressed', String(tamano === 'telefono')); $('ver-escritorio').setAttribute('aria-pressed', String(tamano === 'escritorio')); ajustar();
    }));
    $('ampliar').addEventListener('click', () => ampliar(!$('pantalla').classList.contains('amplia')));
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && $('pantalla').classList.contains('amplia')) ampliar(false); });
    if (typeof ResizeObserver === 'function') new ResizeObserver(ajustar).observe($('lienzo')); else window.addEventListener('resize', ajustar);
  }
  return { proyectos: PROYECTOS, destacados, proyecto: (id) => POR[id] || null, resolver, mostrar, salir, vecino, pintarBitacora, activo: () => !!actualV };
})();

/* ═══════════ «Sorpréndeme»: una página al azar, distinta de la anterior ═══════════ */
let ultimaSorpresa = '';
function sorprender() {
  const clases = [LIBROS.map((l) => 'libro/' + l.id), SABERES.map((s) => 'conocimientos/' + s.id), Codigo.destacados.map((p) => 'codigo/' + encodeURIComponent(p.id))].filter((c) => c.length);
  const una = (lista) => lista[Math.floor(Math.random() * lista.length)];
  let destino; do destino = una(una(clases)); while (destino === ultimaSorpresa || destino === rutaActual());          // primero qué tipo de página y después cuál: así los proyectos también salen
  ultimaSorpresa = destino; flipEstado = null; irA(destino);
}
$('sorpresa').addEventListener('click', sorprender);

const VISTAS = ['portada', 'ingenieria', 'conocimientos', 'codigo', 'literatura', 'mapa', 'libro', 'eventos', 'cv'];
const TITULOS = { portada: 'Ignacio Damanes', ingenieria: 'Ingeniería', conocimientos: 'Lo que sé y me gusta saber', literatura: 'Literatura', mapa: 'El mapa de mis lecturas', eventos: 'Eventos', cv: 'Currículum' };
let actual = null, scrollLit = 0, primera = true, portadaVista = false;
let scrollIng = 0;
function leerRuta() {
  let h = rutaActual();
  try { h = decodeURIComponent(h); } catch (e) {}
  const p = h.split('/');
  if (p[0] === 'no-contarme' || p[0] === 'contarme') return { vista: 'portada', contar: p[0] === 'contarme' };
  if (p[0] === 'ingenieria') return { vista: 'ingenieria', ancla: p[1] === 'bitacora' ? 'bitacora' : null };
  if (p[0] === 'conocimientos') return { vista: 'conocimientos', id: Saberes.existe(p[1]) ? p[1] : null };
  if (p[0] === 'eventos' || p[0] === 'cv') return { vista: p[0] };
  if (p[0] === 'codigo') { const x = Codigo.resolver(p[1], p[2], p[3]); return x ? Object.assign({ vista: 'codigo' }, x) : { vista: 'ingenieria' }; }
  if (p[0] === 'literatura') return { vista: 'literatura', ancla: ['empezar', 'estante', 'catalogo'].includes(p[1]) ? p[1] : null };
  if (p[0] === 'mapa') return { vista: 'mapa', id: PORID[p[1]] ? p[1] : null };
  if (p[0] === 'libro') return PORID[p[1]] ? { vista: 'libro', id: p[1] } : { vista: 'literatura' };
  return { vista: 'portada' };
}
function rutaContada(r) { return r.vista === 'portada' ? '/' : r.vista === 'libro' ? '/libro/' + r.id : r.vista === 'codigo' ? '/codigo/' + r.id : '/' + r.vista; }
function patronContado(r) { return r.vista === 'libro' ? '/libro/[libro]' : r.vista === 'codigo' ? '/codigo/[proyecto]' : rutaContada(r); }
function navegar() {
  const r = leerRuta();
  if (r.contar !== undefined) {          // #/no-contarme y #/contarme: para que las visitas propias no ensucien el conteo
    const guardado = Visitas.excluir(!r.contar);
    avisoSitio(!guardado ? 'Este navegador no deja guardar la preferencia.' : r.contar ? 'Las visitas desde este navegador vuelven a contarse.' : 'Listo: las visitas desde este navegador ya no se cuentan ni generan avisos.');
    irA('', true);
  }
  const cambia = !actual || actual.vista !== r.vista;
  const antes = actual ? actual.vista : null;
  if (antes === 'literatura' && cambia) scrollLit = window.scrollY;
  if (antes === 'ingenieria' && cambia) scrollIng = window.scrollY;
  if (cambia) {
    VISTAS.forEach((v) => { $('vista-' + v).hidden = v !== r.vista; });
    document.querySelectorAll('[data-nav]').forEach((a) => { const on = a.dataset.nav === r.vista || (a.dataset.nav === 'literatura' && (r.vista === 'mapa' || r.vista === 'libro')) || (a.dataset.nav === 'ingenieria' && r.vista === 'codigo'); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    ocultarGlobo();
  }
  if (r.vista !== 'libro') flipEstado = null;
  if (r.vista === 'libro') pintarLibro(r.id);
  if (r.vista === 'mapa') Mapa.mostrar(r.id); else Mapa.pausar();
  if (r.vista === 'cv') CV.alEntrar(!primera);
  if (r.vista === 'conocimientos') Saberes.mostrar(r.id);
  if (r.vista === 'literatura' || r.vista === 'libro' || r.vista === 'mapa') Resenas.cargar();
  let otroProyecto = false;
  if (r.vista === 'codigo') otroProyecto = Codigo.mostrar(r); else if (Codigo.activo()) Codigo.salir();
  const saber = r.vista === 'conocimientos' && r.id ? RAMAS.concat(SABERES).find((s) => s.id === r.id) : null;          // el mismo título que trae la página ya armada de cada dirección
  document.title = r.vista === 'libro' ? PORID[r.id].titulo + ', ' + PORID[r.id].autor + ' · Ignacio Damanes' : r.vista === 'codigo' ? [Codigo.proyecto(r.id).titulo, 'Bitácora de código'].join(' · ') + ' · Ignacio Damanes' : saber ? [saber.nombre, 'Lo que sé'].join(' · ') + ' · Ignacio Damanes' : (r.vista === 'portada' ? TITULOS.portada : TITULOS[r.vista] + ' · Ignacio Damanes');
  if (r.vista === 'ingenieria' && cambia && antes === 'codigo' && scrollIng > 0) window.scrollTo(0, scrollIng);          // de vuelta en la bitácora, en el mismo renglón
  else if ((r.vista === 'literatura' || r.vista === 'ingenieria') && r.ancla) { const el = $(r.ancla); requestAnimationFrame(() => el.scrollIntoView({ block: 'start' })); }
  else if (r.vista === 'literatura' && cambia && (antes === 'libro' || antes === 'mapa')) window.scrollTo(0, scrollLit);
  else if (cambia || r.vista === 'libro' || otroProyecto) window.scrollTo(0, 0);
  if (cambia && !primera) {
    const vista = $('vista-' + r.vista);
    if (gsapOk && !SIN_MOV && r.vista !== 'portada') gsap.fromTo(vista, { opacity: 0 }, { opacity: 1, duration: .3, ease: 'power1.out', clearProps: 'opacity' });
    const h = vista.querySelector('h1'); if (h && r.vista !== 'cv') h.focus({ preventScroll: true });
  }
  if (r.vista === 'portada' && cambia) entrarPortada();
  $('cambiar-idioma').setAttribute('href', EN_RUTAS ? direccion(rutaActual(), IDIOMA === 'en' ? 'es' : 'en') : (typeof OTRO_ARCHIVO !== 'undefined' ? OTRO_ARCHIVO : '') + '#/' + rutaActual());
  Visitas.pagina(EN_RUTAS ? direccion(rutaContada(r)) : rutaContada(r), EN_RUTAS ? direccion(patronContado(r)) : patronContado(r)); if (primera) Visitas.avisar('visita', rutaContada(r));
  actual = r; primera = false;
}
function entrarPortada() {
  if (portadaVista || !gsapOk || SIN_MOV) { portadaVista = true; return; }
  portadaVista = true;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.repisa', { scaleX: 0, transformOrigin: 'left center', duration: .7 })
    .from('.puerta', { yPercent: 108, duration: .9, stagger: .09, clearProps: 'transform' }, '-=.45')
    .from('.cajon', { y: -24, opacity: 0, duration: .5, clearProps: 'transform,opacity' }, '-=.4')
    .from('.pregunta', { y: -14, opacity: 0, duration: .45, clearProps: 'transform,opacity' }, '-=.25');
}

document.addEventListener('keydown', (ev) => {
  const escribiendo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); Paleta.abrir(); return; }
  if (escribiendo || $('paleta').open) return;
  if (ev.key === '/') { ev.preventDefault(); Paleta.abrir(); }
  if (actual && actual.vista === 'codigo' && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && !ev.altKey && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) { const destino = Codigo.vecino(ev.key === 'ArrowLeft' ? -1 : 1); if (destino) irA(destino); return; }
  if (actual && actual.vista === 'libro' && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && !ev.altKey && !ev.metaKey && !ev.ctrlKey) { flipEstado = null; irA(rutaDe($(ev.key === 'ArrowLeft' ? 'anterior' : 'siguiente'))); }
});
window.addEventListener('scroll', ocultarGlobo, { passive: true });
// Los enlaces internos cambian la ruta a mano: así el sitio navega igual dentro de una vista previa incrustada.
document.addEventListener('click', (ev) => {
  if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  const a = ev.target.closest ? ev.target.closest('a[href^="#/"], a[data-ruta]') : null;
  if (!a || a.target === '_blank') return;
  ev.preventDefault();
  irA(rutaDe(a));
});
window.addEventListener(EN_RUTAS ? 'popstate' : 'hashchange', navegar);

/* ═══════════ Inicio ═══════════ */
(function () {
  if (/Mac|iPhone|iPad/.test(navigator.platform || '')) $('atajo').textContent = '⌘ K';
  ponerTema(document.documentElement.getAttribute('data-tema') === 'oscuro' ? 'oscuro' : 'claro');
  pintarResumen(); pintarCielo(); pintarEntradas(); crearEstante(); pintarOrdenEstante(); pintarLeyenda(); pintarFiltros(); pintarOrden(); pintarRejilla(false);
  pintarTrabajos(); Codigo.pintarBitacora(); pintarEventos();
  $('busca').addEventListener('input', (ev) => { estado.busca = ev.target.value; pintarRejilla(false); });
  $('ver-todos').addEventListener('click', () => { estado.todos = true; pintarRejilla(false); const sigue = $('rejilla').children[PRIMEROS]; if (sigue) sigue.focus({ preventScroll: true }); });
  if (CHICA.addEventListener) CHICA.addEventListener('change', () => pintarRejilla(false));
  $('orden').addEventListener('change', (ev) => { estado.orden = ev.target.value; pintarRejilla(true); });
  $('quitar-etiqueta').addEventListener('click', () => { estado.etiqueta = null; pintarFiltros(); pintarRejilla(true); });
  if (EN_RUTAS && /^#\//.test(location.hash)) irA(location.hash, true);
  if (EN_RUTAS) window.addEventListener('hashchange', () => { if (/^#\//.test(location.hash)) { irA(location.hash, true); navegar(); } });          // un enlace antiguo con # pasa a su dirección real
  if (EN_RUTAS && document.documentElement.hasAttribute('data-perdida')) {
    if (/^\/en(\/|$)/.test(location.pathname)) { location.replace('/en'); return; }          // la página de error está en español: una dirección en inglés vuelve a la portada en inglés
    irA('', true); avisoSitio('Esa página no existe. Te dejé en la portada.');
  }
  navegar();
})();
