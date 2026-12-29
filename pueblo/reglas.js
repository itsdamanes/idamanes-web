// Las reglas del pueblo. Aquí no hay IA ni azar escondido: con la misma semilla y las mismas decisiones, sale siempre la misma historia.
export const GOBERNANTES = ['platon', 'maquiavelo', 'marx'];
export const GRUPOS = ['campesinos', 'artesanos', 'comerciantes'];
export const NOMBRES = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
export const TOTAL = 8;                       // dos años
const SIEMBRA = [10, 70, 50, 0];              // grano que da la tierra en cada estación
const RACION = 0.3, INGRESO = 8;              // grano por habitante y monedas que entran, por estación

export const inicial = () => ({ poblacion: 100, grano: 60, tesoro: 45, igualdad: 40, campo: 100, guardia: false, escuela: false, animo: { campesinos: 50, artesanos: 50, comerciantes: 60 } });

// costo: lo que tiene que haber en el tesoro (monedas) o en el granero para poder proponerla
export const LEYES = {
  riqueza:  { nombre: 'Impuesto a los ricos', texto: 'Tesoro +30, igualdad +8, comerciantes −14, campesinos +3', ef: { tesoro: 30, igualdad: 8, comerciantes: -14, campesinos: 3 } },
  diezmo:   { nombre: 'Impuesto para todos', texto: 'Tesoro +35, igualdad −4, todos los grupos −8', ef: { tesoro: 35, igualdad: -4, todos: -8 } },
  reparto:  { nombre: 'Repartir grano', texto: 'Cuesta 30 de grano. Igualdad +6, campesinos +12, artesanos +10', costo: { grano: 30 }, ef: { grano: -30, igualdad: 6, campesinos: 12, artesanos: 10 } },
  riego:    { nombre: 'Construir acequias', texto: 'Cuesta 40 monedas. Las cosechas suben 20 puntos para siempre, campesinos +5, artesanos +5', costo: { tesoro: 40 }, ef: { tesoro: -40, campo: 20, campesinos: 5, artesanos: 5 } },
  escuela:  { nombre: 'Fundar una escuela', texto: 'Cuesta 35 monedas, una sola vez. Igualdad +5, artesanos +8, y desde entonces todos los grupos +1 por estación', costo: { tesoro: 35 }, una: 'escuela', ef: { tesoro: -35, igualdad: 5, artesanos: 8, escuela: true } },
  guardia:  { nombre: 'Armar una guardia', texto: 'Cuesta 25 monedas, una sola vez. Los robos hacen la mitad del daño, comerciantes +8, campesinos −4, y cuesta 3 monedas por estación', costo: { tesoro: 25 }, una: 'guardia', ef: { tesoro: -25, comerciantes: 8, campesinos: -4, guardia: true } },
  tierras:  { nombre: 'Tierras en común', texto: 'Igualdad +20, campesinos +16, comerciantes −22, y las cosechas bajan 10 puntos', ef: { igualdad: 20, campesinos: 16, comerciantes: -22, campo: -10 } },
  mercado:  { nombre: 'Mercado libre', texto: 'Tesoro +18, comerciantes +14, artesanos +3, igualdad −10, campesinos −5', ef: { tesoro: 18, comerciantes: 14, artesanos: 3, igualdad: -10, campesinos: -5 } },
  fiesta:   { nombre: 'Gran fiesta', texto: 'Cuesta 20 monedas. Todos los grupos +9', costo: { tesoro: 20 }, ef: { tesoro: -20, todos: 9 } },
  compra:   { nombre: 'Comprar grano', texto: 'Cuesta 30 monedas. Grano +45', costo: { tesoro: 30 }, ef: { tesoro: -30, grano: 45 } }
};

export const EVENTOS = {
  calma:     { nombre: 'Una estación tranquila', texto: 'No pasa nada fuera de lo común.' },
  sequia:    { nombre: 'Sequía', texto: 'La cosecha de esta estación rinde menos de la mitad.' },
  plaga:     { nombre: 'Plaga en el granero', texto: 'Se pierden hasta 30 medidas de grano.' },
  ladrones:  { nombre: 'Ladrones en el camino', texto: 'Se llevan hasta 24 monedas, o 12 si hay guardia.' },
  peste:     { nombre: 'Peste', texto: 'Mueren 8 personas y el ánimo de todos baja 6.' },
  caravana:  { nombre: 'Llega una caravana', texto: 'Deja 20 monedas y comerciantes contentos (+6).' },
  incendio:  { nombre: 'Incendio en los talleres', texto: 'Cuesta 10 monedas y el ánimo de los artesanos baja 12.' },
  forasteros:{ nombre: 'Llegan forasteros', texto: 'La población crece en 14 personas.' }
};

function azar(s) { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// El calendario se sortea con la semilla, sin repetir un evento dos estaciones seguidas. Los gobernantes no lo conocen de antemano.
export function calendario(semilla) {
  const r = azar(semilla), ids = Object.keys(EVENTOS), lista = [];
  while (lista.length < TOTAL) { const e = ids[Math.floor(r() * ids.length)]; if (e !== lista[lista.length - 1]) lista.push(e); }
  return lista;
}

const copia = (e) => ({ ...e, animo: { ...e.animo } });
const entre = (n, a, b) => Math.max(a, Math.min(b, n));
function sumar(e, ef) {
  for (const [k, v] of Object.entries(ef)) {
    if (k === 'todos') GRUPOS.forEach((g) => { e.animo[g] = entre(e.animo[g] + v, 0, 100); });
    else if (GRUPOS.includes(k)) e.animo[k] = entre(e.animo[k] + v, 0, 100);
    else if (v === true) e[k] = true;
    else e[k] = entre(e[k] + v, 0, k === 'igualdad' ? 100 : k === 'campo' ? 200 : 9999);
  }
}
export function llegaEvento(estado, evento) {
  const e = copia(estado);
  if (evento === 'plaga') sumar(e, { grano: -30 });
  if (evento === 'ladrones') sumar(e, { tesoro: e.guardia ? -12 : -24 });
  if (evento === 'peste') sumar(e, { poblacion: -8, todos: -6 });
  if (evento === 'caravana') sumar(e, { tesoro: 20, comerciantes: 6 });
  if (evento === 'incendio') sumar(e, { tesoro: -10, artesanos: -12 });
  if (evento === 'forasteros') sumar(e, { poblacion: 14 });
  return e;
}
// Leyes que se pueden proponer: alcanza para pagarlas, no se fundaron ya, y no es la que se aprobó recién
export function posibles(estado, anterior) {
  return Object.keys(LEYES).filter((id) => { const l = LEYES[id]; return id !== anterior && !(l.una && estado[l.una]) && Object.entries(l.costo || {}).every(([k, v]) => estado[k] >= v); });
}
export const presidente = (n) => GOBERNANTES[n % GOBERNANTES.length];
// Nadie vota por su propia propuesta. Gana la ley con más votos; si hay empate, decide quien preside, que no puede elegir la suya.
export function contar(n, propuestas, votos) {
  const v = {};
  for (const g of GOBERNANTES) { const por = votos[g].por; if (por === g || !GOBERNANTES.includes(por)) throw new Error(g + ' votó por ' + por); const ley = propuestas[por].ley; v[ley] = (v[ley] || 0) + 1; }
  const max = Math.max(...Object.values(v)), arriba = Object.keys(v).filter((l) => v[l] === max);
  return arriba.length === 1 ? { ley: arriba[0], conteo: max, desempate: null } : { ley: propuestas[votos[presidente(n)].por].ley, conteo: max, desempate: presidente(n) };
}
export function cerrar(n, estado, evento, ley) {
  const e = copia(estado); sumar(e, LEYES[ley].ef);
  const cosecha = Math.round(SIEMBRA[n % 4] * e.campo / 100 * (evento === 'sequia' ? 0.4 : 1)), comida = Math.round(e.poblacion * RACION);
  let muertes = 0; e.grano += cosecha - comida;
  if (e.grano < 0) { muertes = Math.ceil(-e.grano / 2); e.grano = 0; sumar(e, { poblacion: -muertes, todos: -14 }); }
  sumar(e, { tesoro: INGRESO - (e.guardia ? 3 : 0) });
  const d = Math.round((e.igualdad - 50) / 8); sumar(e, { campesinos: d, comerciantes: -d, ...(e.escuela ? { todos: 1 } : {}) });
  const rebelde = GRUPOS.find((g) => e.animo[g] < 15) || null;
  return { estado: e, cosecha, comida, muertes, rebelde };
}
// Juega con decisiones ya tomadas. Sirve para armar la repetición y para comprobar que una partida guardada no fue retocada.
export function jugar(semilla, decisiones) {
  const eventos = calendario(semilla), turnos = []; let estado = inicial(), anterior = null, rebelde = null;
  for (let n = 0; n < decisiones.length && n < TOTAL && !rebelde; n++) {
    const evento = eventos[n], durante = llegaEvento(estado, evento), { propuestas, votos } = decisiones[n], sirve = posibles(durante, anterior);
    for (const g of GOBERNANTES) if (!sirve.includes(propuestas[g].ley)) throw new Error('estación ' + (n + 1) + ': ' + g + ' no puede proponer ' + propuestas[g].ley);
    const cuenta = contar(n, propuestas, votos), fin = cerrar(n, durante, evento, cuenta.ley);
    turnos.push({ n, evento, preside: presidente(n), antes: estado, durante, propuestas, votos, ...cuenta, cosecha: fin.cosecha, comida: fin.comida, muertes: fin.muertes, despues: fin.estado });
    estado = fin.estado; anterior = cuenta.ley; rebelde = fin.rebelde;
  }
  const n = turnos.length, sigue = !rebelde && n < TOTAL;
  return { turnos, estado, rebelde, anterior, siguiente: sigue ? { n, evento: eventos[n], estado: llegaEvento(estado, eventos[n]), leyes: posibles(llegaEvento(estado, eventos[n]), anterior), preside: presidente(n) } : null };
}
