/* Arnés de las demostraciones: corre dentro del marco aislado, antes que el código del proyecto.
   Avisa al sitio lo que pasa (consola, errores, avisos) y suple lo que un marco aislado no tiene. */
(function () {
  var sitio = window.parent;
  function enviar(t, d) { try { sitio.postMessage({ idamanes: 1, t: t, d: d || {} }, '*'); } catch (e) { /* sin sitio alrededor */ } }
  function texto(a) { try { if (typeof a === 'string') return a; if (a instanceof Error) return a.name + ': ' + a.message; if (a && typeof a === 'object') return JSON.stringify(a); return String(a); } catch (e) { return String(a); } }

  // Almacenamiento: un marco aislado no tiene localStorage, así que se guarda en memoria
  function memoria() { var m = {}; return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; }, clear: function () { m = {}; }, key: function (i) { return Object.keys(m)[i] || null; }, get length() { return Object.keys(m).length; } }; }
  ['localStorage', 'sessionStorage'].forEach(function (n) { var sirve = true; try { window[n].getItem('x'); } catch (e) { sirve = false; } if (!sirve) { try { Object.defineProperty(window, n, { value: memoria(), configurable: true }); } catch (e) { /* se queda sin almacenamiento */ } } });

  // Consola y errores
  ['log', 'info', 'warn', 'error', 'debug'].forEach(function (n) { var original = console[n]; console[n] = function () { enviar('consola', { n: n, x: [].map.call(arguments, texto).join(' ').slice(0, 2000) }); if (original) return original.apply(console, arguments); }; });
  window.addEventListener('error', function (e) {
    if (e.message) enviar('error', { x: String(e.message).slice(0, 600), l: e.lineno || 0 });
    else if (e.target && e.target.tagName) { var u = e.target.currentSrc || e.target.src || e.target.href; if (u && String(u).slice(0, 5) !== 'data:') enviar('recurso', { x: String(u).slice(0, 300), e: e.target.tagName.toLowerCase() }); }
  }, true);
  window.addEventListener('unhandledrejection', function (e) { enviar('error', { x: ('Promesa rechazada: ' + texto(e.reason)).slice(0, 600) }); });

  // Ventanas de aviso: se muestran en el sitio en vez de bloquear la página
  window.alert = function (m) { enviar('aviso', { x: String(m).slice(0, 600) }); };
  window.confirm = function (m) { enviar('aviso', { x: String(m).slice(0, 600) + ' (se respondió «Aceptar»)' }); return true; };
  window.prompt = function (m, porDefecto) { enviar('aviso', { x: String(m).slice(0, 600) }); return porDefecto == null ? '' : String(porDefecto); };
  ['pushState', 'replaceState'].forEach(function (n) { var original = history[n]; history[n] = function () { try { return original.apply(history, arguments); } catch (e) { /* la dirección del marco no se puede cambiar */ } }; });

  // Enlaces y formularios: nada navega fuera de la demostración
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    var h = a.getAttribute('href') || '';
    if (h.charAt(0) === '#') { e.preventDefault(); if (h.length > 1) { try { location.hash = h; } catch (x) { /* sin ancla */ } } return; }
    if (/^(mailto|tel):/i.test(h)) return;
    if (/^(https?:)?\/\//i.test(h)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; enviar('enlace', { x: a.href.slice(0, 300) }); return; }
    e.preventDefault(); enviar('enlace', { x: h.slice(0, 300), interno: 1 });
  }, true);
  window.addEventListener('submit', function (e) { if (e.defaultPrevented) return; e.preventDefault(); enviar('formulario'); });

  document.addEventListener('DOMContentLoaded', function () { enviar('listo', { titulo: String(document.title || '').slice(0, 120) }); });
  window.addEventListener('load', function () { enviar('cargado'); });
})();
