// Aviso de visitas: cuando alguien entra al sitio, o abre el currículum con el código, le manda un mensaje al dueño.
//
// No usa cookies y no guarda nada. La dirección IP no se registra ni se reenvía: solo se mezcla con una sal
// que vive en memoria para no avisar dos veces por la misma persona en media hora.
//
// Se activa con variables de entorno del proyecto en Vercel (Settings → Environment Variables). Basta una:
//   NTFY_TEMA                        tema de ntfy.sh (app gratuita para el teléfono); el nombre hace de contraseña
//   TELEGRAM_TOKEN y TELEGRAM_CHAT   bot de Telegram y el chat que recibe el mensaje
//   AVISO_WEBHOOK                    webhook entrante de Slack, o cualquiera que reciba {"text": "…"}
// Sin ninguna, la función responde igual y no hace nada.
import { createHash, randomBytes } from 'node:crypto';

const SAL = randomBytes(16);
const vistos = new Map();              // huella de la visita → momento del último aviso (solo en memoria)
let recientes = [];                    // momentos de los últimos avisos, para frenar abusos
const MEDIA_HORA = 30 * 60e3, DIEZ_MINUTOS = 10 * 60e3, MAXIMO_EN_DIEZ_MINUTOS = 20;
const TIPOS = { visita: 'Alguien entró a tu sitio', cv: 'Alguien abrió tu currículum con el código' };
const PANTALLAS = { 'teléfono': 'un teléfono', tablet: 'una tablet', computador: 'un computador' };
const SECCIONES = { '/': 'la portada', '/ingenieria': 'Ingeniería', '/conocimientos': 'el árbol de conocimientos', '/literatura': 'Literatura', '/mapa': 'el mapa de lecturas', '/eventos': 'Eventos', '/cv': 'Currículum' };
const ES_ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|pingdom|uptime|monitor|curl|wget|python|scrapy|axios|node-fetch|go-http|facebookexternalhit|vercel-/i;   // quien abre el enlace desde LinkedIn o WhatsApp es una persona y sí cuenta

const limpio = (valor, largo, patron) => { const t = typeof valor === 'string' ? valor.trim().slice(0, largo) : ''; return patron.test(t) ? t : ''; };
function seccion(ruta) {
  if (SECCIONES[ruta]) return SECCIONES[ruta];
  if (ruta.startsWith('/libro/')) return 'la página de un libro (' + ruta.slice(7) + ')';
  if (ruta.startsWith('/codigo/')) return 'un proyecto de código (' + ruta.slice(8) + ')';
  return ruta;
}
export function canales(titulo, mensaje, enlace) {          // también la usa src/api/resenas.js
  const env = process.env, envios = [];
  const enviar = (url, cuerpo) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(4000) });
  if (env.NTFY_TEMA) envios.push(enviar((env.NTFY_SERVIDOR || 'https://ntfy.sh').replace(/\/+$/, '') + '/', { topic: env.NTFY_TEMA, title: titulo, message: mensaje, tags: ['eyes'], click: enlace }));
  if (env.TELEGRAM_TOKEN && env.TELEGRAM_CHAT) envios.push(enviar('https://api.telegram.org/bot' + env.TELEGRAM_TOKEN + '/sendMessage', { chat_id: env.TELEGRAM_CHAT, text: titulo + '\n' + mensaje, disable_web_page_preview: true }));
  if (env.AVISO_WEBHOOK) envios.push(enviar(env.AVISO_WEBHOOK, { text: titulo + '\n' + mensaje }));
  return envios;
}

export default {
  async fetch(request) {
    const nada = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
    try {
      const h = request.headers, sitio = limpio((h.get('x-forwarded-host') || h.get('host') || '').toLowerCase(), 100, /^[a-z0-9.:-]+$/);
      // Solo se atiende al propio sitio: nada de otros orígenes ni de robots
      if (!sitio) return nada();
      const procedencia = h.get('sec-fetch-site'); if (procedencia && procedencia !== 'same-origin') return nada();
      const origen = h.get('origin'); if (origen && new URL(origen).host.toLowerCase() !== sitio) return nada();
      const agente = h.get('user-agent') || ''; if (!agente || ES_ROBOT.test(agente)) return nada();
      const texto = await request.text(); if (!texto || texto.length > 600) return nada();
      const d = JSON.parse(texto);
      const tipo = Object.prototype.hasOwnProperty.call(TIPOS, d.tipo) ? d.tipo : null; if (!tipo) return nada();

      // Una misma persona no genera más de un aviso de cada tipo en media hora, y hay un tope general
      const ahora = Date.now(), ip = (h.get('x-real-ip') || h.get('x-forwarded-for') || '').split(',')[0].trim();
      const huella = createHash('sha256').update(SAL).update(ip + '|' + agente + '|' + tipo).digest('base64');
      for (const [k, t] of vistos) if (ahora - t > MEDIA_HORA) vistos.delete(k);
      if (vistos.has(huella)) return nada();
      recientes = recientes.filter((t) => ahora - t < DIEZ_MINUTOS);
      if (recientes.length >= MAXIMO_EN_DIEZ_MINUTOS) return nada();
      vistos.set(huella, ahora); recientes.push(ahora);

      // Lo que dice el aviso: lugar aproximado (lo calcula Vercel), por dónde entró, de dónde venía y con qué
      const pais = limpio(h.get('x-vercel-ip-country'), 3, /^[A-Za-z]{2}$/).toUpperCase();
      let ciudad = ''; try { ciudad = decodeURIComponent(h.get('x-vercel-ip-city') || '').replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 60); } catch { ciudad = ''; }
      let nombrePais = pais; try { if (pais) nombrePais = new Intl.DisplayNames(['es'], { type: 'region' }).of(pais) || pais; } catch { nombrePais = pais; }
      const lugar = [ciudad, nombrePais].filter(Boolean).join(', ') || 'un lugar que no se pudo determinar';
      const ruta = limpio(d.ruta, 80, /^\/[\w./%-]*$/) || '/';
      const referente = limpio(d.referente, 80, /^[a-z0-9.-]+$/i);
      const pantalla = Object.prototype.hasOwnProperty.call(PANTALLAS, d.pantalla) ? PANTALLAS[d.pantalla] : '';
      const idioma = limpio(d.idioma, 12, /^[A-Za-z-]+$/);
      const hora = new Date(ahora).toLocaleString('es-CL', { timeZone: 'America/Santiago', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
      const lineas = [
        'Desde ' + lugar + (pantalla ? ', con ' + pantalla : '') + '.',
        tipo === 'visita' ? 'Entró por ' + seccion(ruta) + (referente ? ' y venía de ' + referente : '') + '.' : null,
        idioma ? 'Idioma del navegador: ' + idioma + '.' : null,
        hora + ' (hora de Chile), en ' + sitio + '.'
      ].filter(Boolean);
      const envios = await Promise.allSettled(canales(TIPOS[tipo], lineas.join('\n'), 'https://' + sitio + '/'));
      // En los registros de Vercel queda solo el resultado, sin datos de la visita ni direcciones de los canales
      const fallidos = envios.filter((r) => r.status === 'rejected' || !r.value.ok).map((r) => (r.status === 'rejected' ? 'sin respuesta' : 'respuesta ' + r.value.status));
      if (fallidos.length) console.warn('aviso (' + tipo + '): ' + fallidos.length + ' de ' + envios.length + ' canales fallaron: ' + fallidos.join(', '));
    } catch (e) { /* un pedido mal formado no merece respuesta distinta */ }
    return nada();
  }
};
