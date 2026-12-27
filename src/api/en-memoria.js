// El mismo almacén de reseñas que src/api/resenas.js tiene en Neon, pero en la memoria del programa.
// Lo usan "npm start" (para probar el sitio en este computador) y probar-resenas.mjs. No se publica.
export function enMemoria() {
  let filas = [], ultimo = 0;
  const cambiar = (id, aprobada) => { const r = filas.find((x) => x.id === id); if (r) r.aprobada = aprobada; return !!r; };
  return {
    publicadas: async () => filas.filter((r) => r.aprobada).map(({ libro, nombre, texto, nota, fecha }) => ({ libro, nombre, texto, nota, fecha })).reverse(),
    todas: async () => filas.map(({ aprobada, ...r }) => ({ ...r, publicada: !!aprobada })).reverse(),
    guardar: async (r, tope) => { if (filas.filter((x) => !x.aprobada).length >= tope) return false; filas.push({ id: ++ultimo, ...r, fecha: new Date(), aprobada: null }); return true; },
    publicar: async (id) => cambiar(id, new Date()),
    retirar: async (id) => cambiar(id, null),
    borrar: async (id) => { const antes = filas.length; filas = filas.filter((x) => x.id !== id); return filas.length < antes; }
  };
}
