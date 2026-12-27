// Panel privado para revisar las reseñas de los visitantes: /moderar. Solo lo usa el dueño del sitio.
// construir.mjs lo compila con esbuild; React se descarga únicamente al abrir este panel.
import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const GUARDADA = 'idamanes-moderar';
const MENSAJES = {
  clave: 'Esa clave no es la correcta.',
  'sin-clave': 'Falta la clave del panel. Crea en Vercel la variable RESENAS_CLAVE, de 16 caracteres o más, y vuelve a publicar.',
  'sin-base': 'Falta la base de datos. Conéctala al proyecto en Vercel y vuelve a publicar.',
  base: 'La base de datos no respondió. Inténtalo de nuevo en un momento.',
  espera: 'Demasiados intentos con una clave equivocada. Espera media hora.',
  'no-existe': 'Esa reseña ya no existe. Actualiza la lista.',
  red: 'No hay conexión con el sitio.'
};
const recordada = () => { try { return localStorage.getItem(GUARDADA) || ''; } catch { return ''; } };
const recordar = (clave) => { try { if (clave) localStorage.setItem(GUARDADA, clave); else localStorage.removeItem(GUARDADA); } catch { /* sin almacenamiento: se pide cada vez */ } };

async function pedir(clave, cambio) {
  let r;
  try {
    r = await fetch(cambio ? '/api/resenas' : '/api/resenas?moderar', {
      method: cambio ? 'PATCH' : 'GET', body: cambio && JSON.stringify(cambio),
      headers: { authorization: 'Bearer ' + encodeURIComponent(clave), 'content-type': 'application/json' }
    });
  } catch { throw new Error('red'); }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(MENSAJES[datos.error] ? datos.error : 'base');
  return datos;
}

function Entrada({ error, probando, alEntrar }) {
  const [clave, setClave] = useState('');
  return (
    <form className="cerradura blanca" onSubmit={(ev) => { ev.preventDefault(); if (clave.trim()) alEntrar(clave.trim()); }}>
      <p className="cerradura-texto">Este panel es privado. Escribe la clave que guardaste en Vercel.</p>
      <label className="campo">Clave<input type="password" autoComplete="current-password" value={clave} onChange={(ev) => setClave(ev.target.value)} autoFocus /></label>
      <button className="boton" type="submit" disabled={probando}>{probando ? 'Comprobando…' : 'Entrar'}</button>
      <div className="aviso" role="alert">{error && MENSAJES[error]}</div>
    </form>
  );
}

function Resena({ r, ocupada, alDecidir }) {
  const [borrando, setBorrando] = useState(false);
  return (
    <li className="revision">
      <div className="revision-cabeza">
        <a className="titulo" href={'/libro/' + r.libro} target="_blank" rel="noopener">{r.titulo}</a>
        {r.nota > 0 && <span className="revision-nota" aria-label={r.nota + ' de 5 estrellas'}>{'★★★★★'.slice(0, r.nota) + '☆☆☆☆☆'.slice(r.nota)}</span>}
      </div>
      {r.texto ? <p className="revision-texto">{r.texto}</p> : <p className="tenue">Solo dejó la puntuación.</p>}
      <p className="tenue revision-pie">{r.nombre || 'Sin nombre'}, {new Date(r.fecha).toLocaleString('es-CL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
      <div className="revision-botones">
        {borrando ? <>
          <button className="boton peligro" type="button" disabled={ocupada} onClick={() => alDecidir(r, 'borrar')}>Sí, borrar para siempre</button>
          <button className="boton linea" type="button" disabled={ocupada} onClick={() => setBorrando(false)}>No, conservar</button>
        </> : <>
          {r.publicada ? <button className="boton linea" type="button" disabled={ocupada} onClick={() => alDecidir(r, 'retirar')}>Retirar del sitio</button>
            : <button className="boton" type="button" disabled={ocupada} onClick={() => alDecidir(r, 'publicar')}>Publicar</button>}
          <button className="boton linea" type="button" disabled={ocupada} onClick={() => setBorrando(true)}>Borrar</button>
        </>}
      </div>
    </li>
  );
}

function Lista({ titulo, vacia, resenas, ...resto }) {
  return (
    <section className="revisiones">
      <h2 className="titulo">{titulo} <small>{resenas.length}</small></h2>
      {resenas.length ? <ul>{resenas.map((r) => <Resena key={r.id} r={r} ocupada={resto.ocupada === r.id} alDecidir={resto.alDecidir} />)}</ul> : <p className="tenue">{vacia}</p>}
    </section>
  );
}

function Panel() {
  const [clave, setClave] = useState(recordada), [resenas, setResenas] = useState(null), [error, setError] = useState(''), [aviso, setAviso] = useState(''), [ocupada, setOcupada] = useState(0), [cargando, setCargando] = useState(!!clave);
  const salir = useCallback((motivo) => { recordar(''); setClave(''); setResenas(null); setAviso(''); setError(motivo || ''); }, []);
  const cargar = useCallback(async (con) => {
    setCargando(true);
    try { const d = await pedir(con); recordar(con); setClave(con); setResenas(d.resenas); setError(''); }
    catch (e) { if (e.message === 'clave') salir('clave'); else setError(e.message); }
    setCargando(false);
  }, [salir]);
  useEffect(() => { if (clave) cargar(clave); }, []);          // al abrir el panel, con la clave que recordó este navegador

  async function decidir(r, accion) {
    setOcupada(r.id); setAviso('');
    try {
      await pedir(clave, { id: r.id, accion });
      setResenas((antes) => accion === 'borrar' ? antes.filter((x) => x.id !== r.id) : antes.map((x) => (x.id === r.id ? { ...x, publicada: accion === 'publicar' } : x)));
      setError(''); setAviso(accion === 'borrar' ? 'Reseña borrada.' : accion === 'publicar' ? 'Publicada. En unos minutos se verá en la página del libro.' : 'Retirada. En unos minutos dejará de verse; aquí sigue por si cambias de opinión.');
    } catch (e) { if (e.message === 'clave') salir('clave'); else setError(e.message); }
    setOcupada(0);
  }

  if (!resenas) return <><h1 className="titulo">Reseñas</h1>{clave && cargando ? <p className="tenue">Cargando las reseñas…</p> : <Entrada error={error} probando={cargando} alEntrar={cargar} />}</>;
  const lista = { ocupada, alDecidir: decidir };
  return (
    <>
      <div className="panel-cabeza">
        <h1 className="titulo">Reseñas</h1>
        <div className="revision-botones">
          <button className="pastilla" type="button" disabled={cargando} onClick={() => { setAviso(''); cargar(clave); }}>{cargando ? 'Actualizando…' : 'Actualizar'}</button>
          <button className="pastilla" type="button" onClick={() => salir()}>Salir</button>
        </div>
      </div>
      <p className="aviso" role="status">{aviso}</p>
      {error && <p className="panel-error" role="alert">{MENSAJES[error]}</p>}
      <Lista titulo="Por revisar" vacia="No hay reseñas esperando." resenas={resenas.filter((r) => !r.publicada)} {...lista} />
      <Lista titulo="Publicadas" vacia="Todavía no has publicado ninguna." resenas={resenas.filter((r) => r.publicada)} {...lista} />
    </>
  );
}

createRoot(document.getElementById('panel')).render(<Panel />);
