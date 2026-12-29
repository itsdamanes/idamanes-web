// La repetición de una partida del pueblo (/pueblo). Vuelve a calcular todo con las reglas de pueblo/reglas.js: la partida solo guarda decisiones.
import { GOBERNANTES, GRUPOS, NOMBRES, LEYES, EVENTOS, jugar } from '../pueblo/reglas.js';
import { PERSONAJES } from '../pueblo/personajes.js';
import partida from '../pueblo/partidas/partida-1.json';

const $ = (id) => document.getElementById(id);
const crear = (etq, clase, texto) => { const e = document.createElement(etq); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; };
const { turnos, rebelde, estado: final } = jugar(partida.semilla, partida.decisiones);
const FASES = ['Qué pasó', 'El debate', 'La votación'], quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pasos = turnos.length * 3;                     // tres momentos por estación
let paso = 0, reloj = null;
const nombre = (g) => PERSONAJES[g].nombre, signo = (n) => (n > 0 ? '+' : '−') + Math.abs(n);

// ── Retratos ──
const ROSTRO = {
  platon: '<path d="M8 60c2-12 12-17 22-17s20 5 22 17z" fill="#E9F1FE"/><path d="M14 26c0 26 8 31 16 31s16-5 16-31z" fill="#C9D3E6"/><circle cx="30" cy="24" r="13" fill="#E3B998"/><path d="M17 29c3 5 8 3 13 3s10 2 13-3c1 14-5 22-13 22s-14-8-13-22z" fill="#EEF2FA"/><path d="M16 22c0-11 6-15 14-15s14 4 14 15c-3-7-8-8-14-8s-11 1-14 8z" fill="#EEF2FA"/><path d="M16 17c8-5 20-5 28 0" stroke="#4C8A5B" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  maquiavelo: '<path d="M8 60c2-12 12-16 22-16s20 4 22 16z" fill="#8E2F35"/><path d="M24 44h12l-6 9z" fill="#F4F6FB"/><path d="M21 25c0 14 4 20 9 20s9-6 9-20z" fill="#E8C3A3"/><circle cx="30" cy="25" r="11.5" fill="#E8C3A3"/><path d="M17 29c-3-15 4-21 13-21s16 6 13 21c-1-6-3-10-5-12-5 2-11 2-16 0-2 2-4 6-5 12z" fill="#241E22"/><path d="M26 37c3 2 6 1 8-1" stroke="#8A4B3A" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  marx: '<path d="M8 60c2-12 12-16 22-16s20 4 22 16z" fill="#1E2A44"/><circle cx="30" cy="25" r="19" fill="#7E8798"/><ellipse cx="30" cy="24" rx="11" ry="12" fill="#DDB08D"/><path d="M12 29c4 4 10 2 18 2s14 2 18-2c2 16-7 26-18 26s-20-10-18-26z" fill="#98A1B2"/><path d="M22 32c3-3 6-2 8 0 2-2 5-3 8 0-3 3-13 3-16 0z" fill="#3D4453"/>'
};
const OJOS = '<circle cx="25.500" cy="25" r="1.500" fill="#1B2235"/><circle cx="34.500" cy="25" r="1.500" fill="#1B2235"/>';
const retrato = (g) => '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="30" fill="#B9D4F5"/><clipPath id="r-' + g + '"><circle cx="30" cy="30" r="30"/></clipPath><g clip-path="url(#r-' + g + ')">' + ROSTRO[g] + OJOS + '</g></svg>';

// ── El pueblo: un dibujo que sale del estado (casas, campo, granero, obras) ──
const CIELO = ['#CFE3FA', '#BFE0FF', '#E9DCC9', '#DCE4F0'], CERRO = ['#8DB58A', '#7FA96F', '#B79A5E', '#EDF2F9'], SUELO = ['#A9C99A', '#B5C67F', '#CDB57A', '#F8FAFD'], TRIGO = ['#6FA05F', '#E0A93B', '#C98A2B', '#D5DEEB'];
function casa(x, y, k, techo, nieve) { return `<g transform="translate(${x} ${y}) scale(${k})"><rect x="0" y="-26" width="34" height="26" fill="#FBF7EF"/><path d="M-4-26 17-44 38-26z" fill="${techo}"/>${nieve ? '<path d="M-4-26 17-44 38-26 32-27 17-39 2-27z" fill="#fff"/>' : ''}<rect x="13" y="-14" width="8" height="14" fill="#5A4636"/><rect x="4" y="-20" width="6" height="6" fill="#F4C65B"/><rect x="24" y="-20" width="6" height="6" fill="#F4C65B"/></g>`; }
const LUGARES = [[500, 236, .8], [548, 230, .8], [596, 238, .8], [644, 230, .8], [478, 276, 1], [536, 270, 1], [594, 280, 1], [652, 272, 1], [458, 326, 1.15], [520, 334, 1.15], [640, 334, 1.15], [700, 322, 1.15], [708, 270, 1], [692, 236, .8]];
function dibujar(e, n, evento, comunes) {
  const s = n % 4, nieve = s === 3, casas = Math.min(LUGARES.length, Math.round(e.poblacion / 8)), filas = Math.max(3, Math.round(e.campo / 100 * 6)), lleno = Math.min(1, e.grano / 120);
  let v = `<rect width="1000" height="400" fill="${CIELO[s]}"/><circle cx="${[820, 760, 860, 800][s]}" cy="${[70, 56, 92, 84][s]}" r="28" fill="${nieve ? '#FFFFFF' : '#FBD777'}"/><path d="M0 190C140 120 250 150 380 176S660 110 1000 180V400H0z" fill="${CERRO[s]}"/><path d="M0 226C240 186 460 216 1000 204V400H0z" fill="${SUELO[s]}"/>`;
  // el campo: más hileras cuando rinde más; las cercas desaparecen cuando la tierra es de todos
  for (let i = 0; i < filas; i++) { const y = 244 + i * (138 / filas), x0 = 34 - i * 2, ancho = 336; for (let k = 0; k < 24; k++) { const x = x0 + k * ancho / 24, seco = evento === 'sequia' && (k + i) % 2; v += s === 3 ? `<path d="M${x} ${y}h7" stroke="${TRIGO[3]}" stroke-width="3" stroke-linecap="round"/>` : `<path d="M${x} ${y}v${s === 0 ? -7 : -15}" stroke="${seco ? '#A58A5C' : TRIGO[s]}" stroke-width="${s === 0 ? 3 : 4}" stroke-linecap="round"/>`; } }
  if (!comunes) v += '<g stroke="#7A5C3E" stroke-width="3" fill="none"><path d="M20 392V230M134 392V226M252 392V226M382 392V230"/><path d="M20 250H382M20 318H382" stroke-width="2" opacity=".6"/></g>';
  if (e.acequia) v += '<path d="M430 214C400 250 414 300 392 400" stroke="#4E8FE0" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M430 214C400 250 414 300 392 400" stroke="#BBDCFF" stroke-width="3" fill="none" stroke-dasharray="14 18"/>';
  LUGARES.slice(0, casas).sort((a, b) => a[1] - b[1]).forEach((p, i) => { v += casa(p[0], p[1], p[2], ['#1D4ED8', '#274690', '#5B7DB8'][i % 3], nieve); });
  // granero con una ventana que muestra cuánto queda
  v += `<g transform="translate(800 336)"><path d="M0 0V-86L38-116 76-86V0z" fill="#8E3B2F"/><path d="M-6-84 38-120 82-84" stroke="${nieve ? '#fff' : '#5E261E'}" stroke-width="8" fill="none" stroke-linejoin="round"/><rect x="22" y="-74" width="32" height="64" rx="4" fill="#3B1B16"/><rect x="22" y="${-10 - 64 * lleno}" width="32" height="${64 * lleno}" rx="4" fill="#E9B949"/></g>`;
  if (e.escuela) v += '<g transform="translate(888 292)"><rect x="0" y="-34" width="76" height="34" fill="#F4F7FD"/><path d="M-6-34 38-60 82-34z" fill="#0B1B3A"/><path d="M12 0V-34M29 0V-34M47 0V-34M64 0V-34" stroke="#C3CFE6" stroke-width="7"/></g>';
  if (e.guardia) v += '<g transform="translate(758 236)"><path d="M0 0V-62H28V0z" fill="#7C879C"/><path d="M-5-62V-76H3V-69H10V-76H18V-69H25V-76H33V-62z" fill="#5E687C"/><path d="M14-76V-104" stroke="#3B4356" stroke-width="3"/><path d="M14-104 38-97 14-89z" fill="#1D4ED8"/></g>';
  if (evento === 'incendio') v += '<g transform="translate(596 262)"><path d="M0 0C-16-22 4-28-2-50 18-38 12-26 22-20 26-30 24-34 24-38 40-20 36-6 26 0z" fill="#E4572E"/><path d="M6 0C0-12 10-14 9-26 20-16 22-8 18 0z" fill="#F9C74F"/><path d="M14-54C4-74 28-80 16-104" stroke="#6B7280" stroke-width="9" opacity=".45" fill="none" stroke-linecap="round"/></g>';
  if (evento === 'peste') v += '<g fill="#3B4356" opacity=".8"><path d="M436 380v-22M427 366h18M462 388v-22M453 374h18M488 382v-22M479 368h18" stroke="#3B4356" stroke-width="5"/></g>';
  if (evento === 'plaga') for (let i = 0; i < 26; i++) v += `<ellipse cx="${786 + (i * 37) % 112}" cy="${214 + (i * 53) % 110}" rx="4" ry="2.500" fill="#2A2118"/>`;
  if (evento === 'caravana') [0, 1, 2].forEach((i) => { v += `<g transform="translate(${520 + i * 62} 384)"><path d="M0-8V-22C8-36 36-36 44-22V-8z" fill="#F4F7FD"/><rect x="-2" y="-12" width="48" height="7" fill="#7A5C3E"/><circle cx="9" cy="-3" r="6" fill="#4A3626"/><circle cx="35" cy="-3" r="6" fill="#4A3626"/></g>`; });
  if (nieve) for (let i = 0; i < 46; i++) v += `<circle cx="${(i * 211) % 1000}" cy="${(i * 97) % 330}" r="${2 + i % 2}" fill="#fff"/>`;
  return `<svg viewBox="0 0 1000 400" role="img" aria-label="${NOMBRES[s]} en el pueblo: ${e.poblacion} habitantes y ${e.grano} medidas en el granero">${v}</svg>`;
}

function pintarCifras(e, antes) {
  const c = $('cifras'); c.textContent = '';
  [['Habitantes', 'poblacion'], ['Grano', 'grano'], ['Monedas', 'tesoro'], ['Igualdad, de 100', 'igualdad']].forEach(([t, k]) => { const d = crear('dl', 'cifra'), dd = crear('dd', null, e[k]); d.appendChild(crear('dt', null, t)); dd.appendChild(crear('small', null, e[k] === antes[k] ? 'sin cambios' : signo(e[k] - antes[k]))); d.appendChild(dd); c.appendChild(d); });
  const a = crear('dl', 'animo');
  GRUPOS.forEach((g) => { const f = crear('div'), m = crear('span', 'medidor'), i = crear('i'), d = e.animo[g] - antes.animo[g], dd = crear('dd', null, e.animo[g] + (d ? ' (' + signo(d) + ')' : '')); i.style.width = antes.animo[g] + '%'; requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = e.animo[g] + '%'; })); m.appendChild(i); f.append(crear('dt', null, g[0].toUpperCase() + g.slice(1)), m, dd); a.appendChild(f); });
  a.setAttribute('aria-label', 'Ánimo de cada grupo, de 0 a 100'); c.appendChild(a);
}
function voz(t, g, conVotos) {
  const p = t.propuestas[g], a = crear('article', 'voz'), h = crear('div', 'voz-cabeza'), h3 = crear('h3', 'titulo'), enlace = crear('a', null, nombre(g)), secreto = crear('p', 'secreto');
  h.innerHTML = retrato(g); enlace.href = '/libro/' + PERSONAJES[g].libro; h3.appendChild(enlace); h.appendChild(h3);
  if (conVotos) {
    const v = crear('p', 'voto'); v.append(crear('b', null, 'Vota por ' + nombre(t.votos[g].por) + ': ' + LEYES[t.propuestas[t.votos[g].por].ley].nombre), t.votos[g].razon); a.append(h, v);
  } else {
    secreto.append(crear('b', null, 'Lo que no dice'), p.pensamiento);
    const l = crear('div'); l.append(crear('p', 'ley', 'Propone: ' + LEYES[p.ley].nombre), crear('p', 'efecto', LEYES[p.ley].texto)); a.append(h, l, crear('p', 'dicho', '«' + p.discurso + '»'), secreto);
  }
  return a;
}
function pintarFin() {
  const f = crear('section', 'fin'), d = final.poblacion - turnos[0].antes.poblacion;
  f.append(crear('h2', 'titulo', rebelde ? 'Se rebelaron los ' + rebelde : 'El gobierno sobrevivió'), crear('p', null, `Quedan ${final.poblacion} habitantes (${d ? Math.abs(d) + (d < 0 ? ' menos' : ' más') : 'los mismos'} que al comenzar) y la igualdad pasó de ${turnos[0].antes.igualdad} a ${final.igualdad}. Estas fueron las leyes:`));
  const ol = crear('ol'); turnos.forEach((t) => ol.appendChild(crear('li', null, NOMBRES[t.n % 4] + ' del año ' + (t.n < 4 ? 1 : 2) + ': ' + LEYES[t.ley].nombre + (t.desempate ? ', por desempate de ' + nombre(t.desempate) : '')))); f.appendChild(ol); return f;
}
function pintar() {
  const t = turnos[Math.floor(paso / 3)], fase = paso % 3, e = fase === 2 ? t.despues : t.durante;
  const hechas = turnos.slice(0, t.n + (fase === 2 ? 1 : 0)).map((x) => x.ley);
  $('escena').innerHTML = dibujar({ ...e, acequia: hechas.includes('riego') }, t.n, t.evento, hechas.includes('tierras'));
  pintarCifras(e, fase === 2 ? t.durante : t.antes);
  const acto = $('acto'), s = crear('section', 'suceso'); acto.textContent = '';
  if (fase === 0) s.append(crear('h2', 'titulo', EVENTOS[t.evento].nombre), crear('p', null, EVENTOS[t.evento].texto), crear('p', 'tenue', 'Preside ' + nombre(t.preside) + ': si hay empate, decide.'));
  if (fase === 1) s.appendChild(crear('h2', 'titulo', '¿Qué hacemos?'));
  if (fase === 2) {
    s.append(crear('h2', 'titulo', 'Se aprueba: ' + LEYES[t.ley].nombre), crear('p', null, t.desempate ? 'Cada propuesta sacó un voto. ' + nombre(t.desempate) + ' preside y desempata.' : t.conteo === 3 ? 'Votación unánime.' : 'Dos votos contra uno.'));
    s.appendChild(crear('p', 'tenue', (t.cosecha ? `La tierra dio ${t.cosecha} de grano` : 'No hubo cosecha') + ` y el pueblo comió ${t.comida}.` + (t.muertes ? ` No alcanzó: murieron ${t.muertes} personas.` : '')));
  }
  acto.appendChild(s);
  if (fase) { const d = crear('div', 'debate'); GOBERNANTES.forEach((g) => d.appendChild(voz(t, g, fase === 2))); acto.appendChild(d); }
  if (paso === pasos - 1) acto.appendChild(pintarFin());
  [...$('tiempo').children].forEach((b, i) => { b.classList.toggle('vista-ya', i < t.n); if (i === t.n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  $('atras').disabled = paso === 0; $('seguir').textContent = paso === pasos - 1 ? 'Ver de nuevo' : ['Escuchar el debate', 'Ver la votación', 'Siguiente estación'][fase];
  $('donde').textContent = `${NOMBRES[t.n % 4]}, año ${t.n < 4 ? 1 : 2}. ${FASES[fase]}`;
}
function ir(n) { paso = (n + pasos) % pasos; pintar(); if ($('escena').getBoundingClientRect().top < 0) $('tiempo').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); }
function parar() { clearTimeout(reloj); reloj = null; $('solo').textContent = 'Reproducir'; $('solo').setAttribute('aria-pressed', 'false'); }
function correr() { reloj = setTimeout(() => { if (paso === pasos - 1) return parar(); ir(paso + 1); correr(); }, 2500 + $('acto').textContent.length * 38); }          // da tiempo a leer
turnos.forEach((t) => { const b = crear('button'); b.type = 'button'; b.append(crear('span', 'largo', NOMBRES[t.n % 4]), crear('span', 'corto', t.n + 1)); b.setAttribute('aria-label', NOMBRES[t.n % 4] + ' del año ' + (t.n < 4 ? 1 : 2)); b.addEventListener('click', () => { parar(); ir(t.n * 3); }); $('tiempo').appendChild(b); });
$('atras').addEventListener('click', () => { parar(); ir(paso - 1); });
$('seguir').addEventListener('click', () => { parar(); ir(paso + 1); });
$('solo').addEventListener('click', () => { if (reloj) return parar(); if (paso === pasos - 1) ir(0); $('solo').textContent = 'Pausar'; $('solo').setAttribute('aria-pressed', 'true'); correr(); });
$('nota-modo').textContent = partida.modo === 'independientes' ? 'Cada gobernante es una consulta aparte a un modelo de IA (' + partida.modelo + '): solo conoce lo público y sus propios pensamientos.' : 'En esta primera partida, un mismo modelo de IA (' + partida.modelo + ') interpretó a los tres en una sola conversación, estación por estación. Por eso cada personaje podía intuir lo que pensaban los otros.';
Object.values(LEYES).forEach((l) => $('leyes').appendChild(crear('li', null, l.nombre + '. ' + l.texto)));
pintar();
