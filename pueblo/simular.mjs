// Simula una partida del pueblo.
//   node pueblo/simular.mjs --semilla 7                       cada gobernante es una consulta aparte a Claude (se paga por uso)
//   node pueblo/simular.mjs --semilla 7 --decisiones a.json   sin IA: juega con decisiones escritas a mano y muestra cómo sigue
// Opciones: --salida pueblo/partidas/x.json   --tope 5 (dólares)   --modelo claude-opus-5-6
// Credenciales para la IA: `ant auth login`, o la variable ANTHROPIC_API_KEY. Nunca se guardan en la partida.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GOBERNANTES, NOMBRES, LEYES, EVENTOS, TOTAL, jugar } from './reglas.js';
import { PERSONAJES } from './personajes.js';

const PRECIOS = { 'claude-opus-5-6': [4, 20], 'claude-sonnet-5-6': [2, 10], 'claude-haiku-5-5': [0.1, 0.5] };       // dólares por millón de tokens (entrada, salida), diciembre de 2026
const op = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const semilla = Number(op('semilla', 1)), modelo = op('modelo', 'claude-opus-5-6'), tope = Number(op('tope', 5));
const aqui = path.dirname(fileURLToPath(import.meta.url)), salida = op('salida', path.join(aqui, 'partidas', 'partida-' + semilla + '.json'));
if (!Number.isInteger(semilla)) throw new Error('--semilla tiene que ser un número entero');
if (!(tope > 0)) throw new Error('--tope tiene que ser un número de dólares mayor que cero');

const estadoTexto = (e) => `Población ${e.poblacion} · grano ${e.grano} · tesoro ${e.tesoro} monedas · igualdad ${e.igualdad}/100 · rendimiento del campo ${e.campo} % · ánimo: campesinos ${e.animo.campesinos}, artesanos ${e.animo.artesanos}, comerciantes ${e.animo.comerciantes} (de 100)${e.guardia ? ' · hay guardia' : ''}${e.escuela ? ' · hay escuela' : ''}`;
const REGLAS = `Tres gobernantes dirigen un pueblo durante ${TOTAL} estaciones: Platón, Maquiavelo y Marx. En cada estación ocurre algo, cada uno propone una ley con un discurso público y después todos votan. Nadie puede votar por su propia propuesta. Si hay empate decide quien preside, que va rotando.
Cada habitante come 0,3 de grano por estación. La tierra da (con el campo al 100 %) 10 en primavera, 70 en verano, 50 en otoño y nada en invierno. Si falta grano, muere gente y el ánimo se derrumba. Si el ánimo de un grupo baja de 15, se rebela y el gobierno cae. Una ley no puede repetirse en la estación siguiente. Con igualdad sobre 50 el ánimo de los campesinos sube cada estación y el de los comerciantes baja; bajo 50, al revés.
Leyes:\n${Object.entries(LEYES).map(([id, l]) => `- ${id}: ${l.nombre}. ${l.texto}`).join('\n')}`;
const sistema = (g) => `${PERSONAJES[g].caracter}\n\n${REGLAS}\n\nDecide como ese personaje, pero mirando los números. Escribe en español claro y actual, sin citas textuales de libros. El discurso es público: los demás lo leen antes de votar. El pensamiento es privado, solo lo ve el público de la obra: ahí dices qué buscas de verdad. Discurso: dos o tres frases. Pensamiento y razón del voto: una o dos frases.`;

function memoria(g, turnos) {
  if (!turnos.length) return 'Es la primera estación.';
  return 'Lo que ha pasado:\n' + turnos.map((t) => `${t.n + 1}. ${NOMBRES[t.n % 4]}, ${EVENTOS[t.evento].nombre}. ${GOBERNANTES.map((x) => `${PERSONAJES[x].nombre} propuso ${t.propuestas[x].ley} y votó por ${PERSONAJES[t.votos[x].por].nombre}`).join('; ')}. Se aprobó ${t.ley}. Tú pensabas: «${t.propuestas[g].pensamiento}»`).join('\n');
}

if (op('decisiones')) {
  const p = JSON.parse(fs.readFileSync(op('decisiones'), 'utf8')), r = jugar(semilla, p.decisiones || p);
  const u = r.turnos.at(-1); if (u) console.log(`Se aprobó ${u.ley} (${u.desempate ? 'desempató ' + u.desempate : 'por mayoría'}). Cosecha ${u.cosecha}, comida ${u.comida}, muertes ${u.muertes}.\nQuedó: ${estadoTexto(u.despues)}`);
  if (r.siguiente) console.log(`\nEstación ${r.siguiente.n + 1}, ${NOMBRES[r.siguiente.n % 4]}: ${EVENTOS[r.siguiente.evento].nombre}. Preside ${r.siguiente.preside}.\n${estadoTexto(r.siguiente.estado)}\nLeyes posibles: ${r.siguiente.leyes.join(', ')}`);
  else console.log(r.rebelde ? 'FIN: se rebelaron los ' + r.rebelde : 'FIN: el gobierno llegó al final.');
} else {
  if (!PRECIOS[modelo]) throw new Error('No conozco el precio de ' + modelo + ': agrégalo en PRECIOS para poder respetar el tope de gasto.');
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const { betaJSONSchemaOutputFormat } = await import('@anthropic-ai/sdk/helpers/beta/json-schema');
  const cliente = new Anthropic(); let gasto = 0;
  const objeto = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  async function preguntar(g, texto, esquema) {
    for (let intento = 0; intento < 3; intento++) {
      if (gasto >= tope) throw new Error(`Se alcanzó el tope de ${tope} dólares. La partida queda sin guardar.`);
      const r = await cliente.beta.messages.create({ model: modelo, max_tokens: 8000, system: sistema(g), betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: 'medium', format: betaJSONSchemaOutputFormat(esquema) }, messages: [{ role: 'user', content: texto }] });
      gasto += (r.usage.input_tokens * PRECIOS[modelo][0] + r.usage.output_tokens * PRECIOS[modelo][1]) / 1e6;
      if (r.stop_reason === 'end_turn') return JSON.parse(r.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
      if (r.stop_reason === 'refusal') throw new Error('El modelo no quiso responder por ' + g);
    }
    throw new Error('Sin respuesta utilizable de ' + g + ' en tres intentos');
  }
  const decisiones = []; let r = jugar(semilla, decisiones);
  while (r.siguiente) {
    const s = r.siguiente, cabeza = (g) => `${memoria(g, r.turnos)}\n\nEstación ${s.n + 1} de ${TOTAL}: ${NOMBRES[s.n % 4]}. ${EVENTOS[s.evento].nombre}: ${EVENTOS[s.evento].texto} (ya está descontado abajo, salvo la cosecha). Preside ${PERSONAJES[s.preside].nombre}.\n${estadoTexto(s.estado)}`;
    const T = (description) => ({ type: 'string', description });
    const propuestas = Object.fromEntries(await Promise.all(GOBERNANTES.map(async (g) => [g, await preguntar(g, cabeza(g) + '\n\nPropón una ley.', objeto({ pensamiento: T('Privado'), ley: { type: 'string', enum: s.leyes }, discurso: T('Público') }))])));
    const lista = GOBERNANTES.map((x) => `- ${PERSONAJES[x].nombre} (${x}) propone ${propuestas[x].ley}: «${propuestas[x].discurso}»`).join('\n');
    const votos = Object.fromEntries(await Promise.all(GOBERNANTES.map(async (g) => [g, await preguntar(g, `${cabeza(g)}\n\nPropuestas:\n${lista}\n\nVota por la propuesta de otro gobernante.`, objeto({ por: { type: 'string', enum: GOBERNANTES.filter((x) => x !== g) }, razon: T('Pública, por qué votas así') }))])));
    decisiones.push({ propuestas, votos }); r = jugar(semilla, decisiones);
    const u = r.turnos.at(-1); console.log(`${s.n + 1}. ${EVENTOS[s.evento].nombre} → ${LEYES[u.ley].nombre} | ${estadoTexto(u.despues)} | US$ ${gasto.toFixed(2)}`);
  }
  fs.writeFileSync(salida, JSON.stringify({ semilla, modelo, modo: 'independientes', fecha: new Date().toISOString().slice(0, 10), decisiones }, null, 2) + '\n');
  console.log(`${r.rebelde ? 'Cayó el gobierno: se rebelaron los ' + r.rebelde : 'El gobierno llegó al final'}. Guardada en ${salida}. Gasto aproximado: US$ ${gasto.toFixed(2)}`);
}
