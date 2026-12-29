// Pruebas del pueblo (npm test). No usan internet ni IA.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GOBERNANTES, GRUPOS, LEYES, TOTAL, inicial, calendario, llegaEvento, posibles, contar, cerrar, jugar } from './pueblo/reglas.js';
import { PERSONAJES } from './pueblo/personajes.js';

let bien = 0; const prueba = (que, f) => { f(); bien++; console.log('  ✓ ' + que); };
const P = (a, b, c) => ({ platon: { ley: a }, maquiavelo: { ley: b }, marx: { ley: c } }), V = (a, b, c) => ({ platon: { por: a }, maquiavelo: { por: b }, marx: { por: c } });

prueba('la misma semilla da el mismo calendario, sin sucesos seguidos iguales', () => {
  for (let s = 0; s < 300; s++) { const c = calendario(s); assert.deepEqual(c, calendario(s)); assert.equal(c.length, TOTAL); c.forEach((e, i) => assert.notEqual(e, c[i - 1])); }
});
prueba('gana la mayoría, y dos gobernantes pueden pedir la misma ley', () => {
  assert.deepEqual(contar(0, P('fiesta', 'riego', 'tierras'), V('marx', 'marx', 'platon')), { ley: 'tierras', conteo: 2, desempate: null });
  assert.equal(contar(0, P('tierras', 'riego', 'tierras'), V('marx', 'platon', 'platon')).conteo, 3);
});
prueba('en un empate decide quien preside', () => {
  const p = P('fiesta', 'riego', 'tierras'), v = V('maquiavelo', 'marx', 'platon');
  assert.deepEqual(contar(0, p, v), { ley: 'riego', conteo: 1, desempate: 'platon' }); assert.equal(contar(1, p, v).ley, 'tierras'); assert.equal(contar(2, p, v).ley, 'fiesta');
});
prueba('nadie puede votar por su propia propuesta', () => { assert.throws(() => contar(0, P('fiesta', 'riego', 'tierras'), V('platon', 'marx', 'platon'))); });
prueba('no se propone lo que no se puede pagar, lo ya fundado ni la ley recién aprobada', () => {
  const l = posibles({ ...inicial(), tesoro: 0, grano: 0 }, 'riqueza'); ['riego', 'escuela', 'guardia', 'fiesta', 'compra', 'reparto', 'riqueza'].forEach((x) => assert.ok(!l.includes(x), x)); assert.ok(l.length >= 3);
  assert.ok(!posibles({ ...inicial(), tesoro: 99, escuela: true }, null).includes('escuela'));
});
prueba('la guardia reduce el robo a la mitad', () => { const e = { ...inicial(), tesoro: 50 }; assert.equal(llegaEvento(e, 'ladrones').tesoro, 26); assert.equal(llegaEvento({ ...e, guardia: true }, 'ladrones').tesoro, 38); });
prueba('sin grano muere gente, y un grupo desesperado se rebela', () => {
  const r = cerrar(3, { ...inicial(), grano: 0, animo: { campesinos: 20, artesanos: 60, comerciantes: 60 } }, 'calma', 'mercado'); assert.equal(r.muertes, 15); assert.equal(r.estado.poblacion, 85); assert.equal(r.estado.grano, 0); assert.equal(r.rebelde, 'campesinos');
});
prueba('ninguna partida al azar deja números imposibles ni a los gobernantes sin leyes', () => {
  let x = 12345; const al = (n) => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  for (let s = 0; s < 500; s++) { const d = []; let r = jugar(s, d); while (r.siguiente) { const L = r.siguiente.leyes; assert.ok(L.length); d.push({ propuestas: P(L[al(L.length)], L[al(L.length)], L[al(L.length)]), votos: V('marx', 'platon', 'maquiavelo') }); r = jugar(s, d); const e = r.estado; [e.poblacion, e.grano, e.tesoro, e.campo].forEach((n) => assert.ok(Number.isInteger(n) && n >= 0)); GRUPOS.forEach((g) => assert.ok(e.animo[g] >= 0 && e.animo[g] <= 100)); } }
});
prueba('las partidas guardadas respetan las reglas y llegan a un final', () => {
  for (const f of fs.readdirSync(new URL('./pueblo/partidas/', import.meta.url))) {
    const p = JSON.parse(fs.readFileSync(new URL('./pueblo/partidas/' + f, import.meta.url), 'utf8')), r = jugar(p.semilla, p.decisiones); assert.equal(r.siguiente, null, f); assert.equal(r.turnos.length, p.decisiones.length, f);
    p.decisiones.forEach((d) => GOBERNANTES.forEach((g) => { assert.ok(d.propuestas[g].discurso && d.propuestas[g].pensamiento && d.votos[g].razon, f); }));
  }
});
prueba('cada personaje enlaza a un libro de la biblioteca', () => { const datos = fs.readFileSync(new URL('./src/datos.js', import.meta.url), 'utf8'); GOBERNANTES.forEach((g) => assert.ok(datos.includes("{ id: '" + PERSONAJES[g].libro + "'"))); assert.ok(Object.keys(LEYES).length); });
console.log('Pueblo: ' + bien + ' pruebas bien.');
