// Traducción en la construcción: el sitio se escribe en español y aquí se arma la versión en inglés con un diccionario
// (src/en/*.json). Si queda un texto sin traducir, el constructor lo dice y se detiene.
import { parse } from 'acorn';

const TEXTO_SEGURO = new Set(['aria-label', 'title', 'placeholder', 'alt', 'aria-description']);
const LLAMADAS_CODIGO = new Set(['$', 'icono', 'querySelector', 'querySelectorAll', 'closest', 'matches', 'addEventListener', 'removeEventListener', 'getAttribute', 'removeAttribute', 'hasAttribute', 'setProperty', 'getPropertyValue', 'createElement', 'createElementNS', 'getElementById', 'toggle', 'add', 'remove', 'contains', 'includes', 'indexOf', 'startsWith', 'endsWith', 'replace', 'split', 'join', 'test', 'match', 'getItem', 'setItem', 'removeItem', 'load', 'importKey', 'deriveKey', 'trazo', 'lazo', 'cargarGuion', 'irA', 'direccion', 'fetch', 'getPropertyPriority', 'attachShadow', 'observe', 'postMessage', 'requestFullscreen', 'toLocaleDateString', 'toLocaleString', 'localeCompare', 'gsap', 'from', 'to', 'fromTo', 'set', 'registerPlugin', 'matchMedia', 'd3Force', 'scrollIntoView', 'focus', 'insertAdjacentHTML', 'setAttributeNS', 'RegExp', 'Error', 'semilla', 'azar', 'muestra', 'botonTema', 'ponerTema', 'Blob', 'DecompressionStream', 'TextDecoder', 'font']);
const PROPIEDADES_TEXTO = new Set(['textContent', 'title', 'placeholder', 'alt', 'innerText']);
const pareceCodigo = (v) => /^(#|\.|--|https?:|\/|data:|[a-z]+\(|M\d|[\d\s.,%+\-]*$)/.test(v) || /^[\w$\-]+$/.test(v) && !/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}$/.test(v) || /[{};=<>]|px|rgba|\bvar\(/.test(v);
const pareceTexto = (v) => /[a-zA-ZáéíóúñÁÉÍÓÚÑ]/.test(v) && (/\s/.test(v.trim()) || /[áéíóúñÁÉÍÓÚÑ¿¡«»]/.test(v) || /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}$/.test(v.trim()) || /^\s|\s$/.test(v) && /[a-z]{2}/i.test(v));

// Recorre el árbol y devuelve los textos de un archivo JS: { ini, fin, valor, comilla, seguro }
export function textosDeJs(codigo, modo, extra) {
  const arbol = parse(codigo, { ecmaVersion: 'latest', sourceType: 'script' }), salida = [];
  (function andar(n, padre, clave, ctx) {
    if (!n || typeof n.type !== 'string') return;
    let c = ctx;                                             // 'texto' | 'codigo' | null
    if (padre) {
      if (padre.type === 'CallExpression' && padre.callee !== n) {
        const f = padre.callee, nombre = f.type === 'Identifier' ? f.name : f.type === 'MemberExpression' && f.property ? f.property.name : '', i = padre.arguments.indexOf(n);
        if (nombre === 'crear') c = i === 2 ? 'texto' : 'codigo';
        else if (nombre === 'setAttribute') { const a0 = padre.arguments[0]; c = i === 1 && a0 && a0.type === 'Literal' && TEXTO_SEGURO.has(a0.value) ? 'texto' : 'codigo'; }
        else if (nombre === 'createTextNode' || nombre === 'avisoSitio' || (nombre === 'plural' && i > 0) || (nombre === 'grupo' && i === 1)) c = 'texto';
        else if (LLAMADAS_CODIGO.has(nombre)) c = 'codigo';
      } else if (padre.type === 'NewExpression' && padre.callee !== n) c = 'codigo';
      else if (padre.type === 'AssignmentExpression' && padre.right === n && padre.left.type === 'MemberExpression' && padre.left.property) c = PROPIEDADES_TEXTO.has(padre.left.property.name) ? 'texto' : (ctx === 'texto' ? ctx : 'codigo');
      else if (padre.type === 'BinaryExpression' && /^[!=]==?$|^[<>]=?$|^in$/.test(padre.operator)) c = 'codigo';
      else if (padre.type === 'Property' && padre.key === n && !padre.computed) c = 'codigo';
      else if (padre.type === 'MemberExpression' && padre.property === n) c = 'codigo';
      else if (padre.type === 'SwitchCase' && padre.test === n) c = 'codigo';
      else if (padre.type === 'ConditionalExpression' && padre.test === n) c = 'codigo';
    }
    if (n.type === 'Literal' && typeof n.value === 'string') {
      if (modo === 'datos') { if (c !== 'codigo') salida.push({ ini: n.start, fin: n.end, valor: n.value, comilla: codigo[n.start], seguro: false }); }
      else if (extra && extra.has(n.value)) salida.push({ ini: n.start, fin: n.end, valor: n.value, comilla: codigo[n.start], seguro: true });
      else if (c === 'texto' ? /[a-zA-ZáéíóúñÁÉÍÓÚÑ]/.test(n.value) : (c !== 'codigo' && pareceTexto(n.value) && !pareceCodigo(n.value))) salida.push({ ini: n.start, fin: n.end, valor: n.value, comilla: codigo[n.start], seguro: c === 'texto' });
      return;
    }
    if (n.type === 'TemplateLiteral') n.quasis.forEach((q) => { if (c !== 'codigo' && pareceTexto(q.value.cooked) && !pareceCodigo(q.value.cooked)) salida.push({ ini: q.start, fin: q.end, valor: q.value.cooked, comilla: '`', seguro: c === 'texto' }); });
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((x) => andar(x, n, k, c)); else if (v && typeof v.type === 'string') andar(v, n, k, c); }
  })(arbol, null, null, null);
  return salida;
}
const comillas = (s, q) => q === '`' ? s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') : q + s.replace(/\\/g, '\\\\').replace(new RegExp(q, 'g'), '\\' + q).replace(/\n/g, '\\n') + q;
// Cambia cada texto por su traducción. dic: { español: inglés }. ignorar: Set de textos que se dejan igual.
export function traducirJs(codigo, dic, ignorar, modo, extra) {
  const faltan = new Set(); let salida = codigo;
  const lista = textosDeJs(codigo, modo, extra).sort((a, b) => b.ini - a.ini);
  for (const t of lista) {
    if (ignorar.has(t.valor)) continue;
    if (!(t.valor in dic)) { faltan.add(t.valor); continue; }
    salida = salida.slice(0, t.ini) + comillas(dic[t.valor], t.comilla) + salida.slice(t.fin);
  }
  return { codigo: salida, faltan: [...faltan] };
}
// Textos visibles de la plantilla: nodos de texto y algunos atributos. Devuelve el HTML traducido y lo que falta.
const ATRIBUTOS = /\b(aria-label|title|placeholder|alt)="([^"]*)"/g;
export function traducirPlantilla(html, dic, ignorar) {
  const faltan = new Set(); let dentro = null;
  const uno = (s) => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), t = m[2]; if (!t || !/[a-zA-ZáéíóúñÁÉÍÓÚÑ]/.test(t) || /^\{\{[^}]+\}\}$/.test(t) || ignorar.has(t)) return s; if (!(t in dic)) { faltan.add(t); return s; } return m[1] + dic[t] + m[3]; };
  const partes = html.split(/(<!--[\s\S]*?-->|<[^>]+>)/).map((p) => {
    if (p.startsWith('<!--')) return p;
    if (p.startsWith('<')) {
      const etq = /^<\/?([a-z0-9]+)/i.exec(p); const nombre = etq ? etq[1].toLowerCase() : '';
      if (nombre === 'script' || nombre === 'style' || nombre === 'svg') dentro = p[1] === '/' ? null : (dentro || nombre);
      if (dentro && dentro !== 'svg') return p;
      return p.replace(ATRIBUTOS, (todo, a, v) => { if (!v || /^\{\{/.test(v) || ignorar.has(v)) return todo; if (!(v in dic)) { faltan.add(v); return todo; } return a + '="' + dic[v].replace(/"/g, '&quot;') + '"'; });
    }
    return dentro ? p : uno(p);
  });
  return { html: partes.join(''), faltan: [...faltan] };
}
