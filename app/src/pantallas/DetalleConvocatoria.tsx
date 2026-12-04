import { formatearFecha } from '../dominio/fechas'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { importarDesdeExcel } from '../datos/importarDorsales'
import {
  anadirDorsales,
  borrarConvocatoria,
  listarDorsales,
  listarMarcasConvocatoria,
  listarPruebas,
  obtenerConvocatoria,
  quitarDorsal,
} from '../datos/repositorio'
import { formatearMarca } from '../dominio/marcas'

export default function DetalleConvocatoria() {
  const { convocatoriaId = '' } = useParams()
  const navegar = useNavigate()
  const convocatoria = useLiveQuery(() => obtenerConvocatoria(convocatoriaId), [convocatoriaId])
  const pruebas = useLiveQuery(() => listarPruebas(convocatoriaId), [convocatoriaId]) ?? []
  const dorsales = useLiveQuery(() => listarDorsales(convocatoriaId), [convocatoriaId]) ?? []
  const marcas = useLiveQuery(() => listarMarcasConvocatoria(convocatoriaId), [convocatoriaId]) ?? []

  const [mensaje, setMensaje] = useState<{ texto: string; avisos: string[] } | null>(null)
  const [dorsalManual, setDorsalManual] = useState('')
  const archivo = useRef<HTMLInputElement>(null)

  if (convocatoria === undefined) return <main className="pagina">Cargando…</main>

  async function importar(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      setMensaje(await importarDesdeExcel(convocatoriaId, f))
    } catch {
      setMensaje({ texto: 'No se ha podido leer el archivo. ¿Es un Excel (.xlsx)?', avisos: [] })
    }
  }

  async function anadirManual(e: FormEvent) {
    e.preventDefault()
    const n = Number(dorsalManual)
    if (!Number.isInteger(n) || n <= 0) return
    const nuevos = await anadirDorsales(convocatoriaId, [n])
    setMensaje({ texto: nuevos ? `Dorsal ${n} añadido` : `El dorsal ${n} ya estaba`, avisos: [] })
    setDorsalManual('')
  }

  async function quitar(d: number) {
    const tiene = marcas.some((m) => m.dorsal === d)
    if (confirm(`¿Quitar el dorsal ${d}${tiene ? ' y sus marcas' : ''}?`)) await quitarDorsal(convocatoriaId, d)
  }

  async function borrar() {
    if (confirm(`¿Borrar la convocatoria "${convocatoria!.nombre}" con todas sus marcas? No se puede deshacer.`)) {
      await borrarConvocatoria(convocatoriaId)
      navegar('/')
    }
  }

  const marca = (pruebaId: string, dorsal: number) => marcas.find((m) => m.pruebaId === pruebaId && m.dorsal === dorsal)

  return (
    <main className="pagina">
      <header className="cabecera">
        <Link to="/" className="volver">‹ Convocatorias</Link>
        <h1>{convocatoria.nombre}</h1>
        <span className="tenue">{formatearFecha(convocatoria.fecha)}</span>
      </header>

      <section className="tarjeta">
        <h2>Registrar marcas</h2>
        {dorsales.length === 0 && <p className="aviso">Primero carga los dorsales de los participantes.</p>}
        <div className="rejilla-pruebas">
          {pruebas.map((p) => {
            const hechas = marcas.filter((m) => m.pruebaId === p.id).length
            return (
              <Link key={p.id} to={`/c/${convocatoriaId}/p/${p.id}`} className="boton-prueba">
                <span className="nombre-prueba">{p.nombre}</span>
                <span className="tenue">
                  {hechas} / {dorsales.length}
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="tarjeta">
        <h2>Participantes ({dorsales.length})</h2>
        <div className="fila-form">
          <button className="primario" onClick={() => archivo.current?.click()}>
            Importar Excel de dorsales
          </button>
          <input ref={archivo} type="file" accept=".xlsx" hidden onChange={importar} />
          <form className="fila-form" onSubmit={anadirManual}>
            <input
              inputMode="numeric"
              placeholder="Dorsal"
              value={dorsalManual}
              onChange={(e) => setDorsalManual(e.target.value.replace(/\D/g, ''))}
              style={{ width: '7rem' }}
            />
            <button disabled={!dorsalManual}>Añadir</button>
          </form>
        </div>
        {mensaje && (
          <div className="mensaje">
            <p>{mensaje.texto}</p>
            {mensaje.avisos.length > 0 && (
              <ul>
                {mensaje.avisos.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <p className="tenue">El Excel debe tener una columna con la cabecera «Dorsal» (o los dorsales en la primera columna).</p>
      </section>

      {dorsales.length > 0 && (
        <section className="tarjeta">
          <h2>Resultados</h2>
          <div className="tabla-scroll">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Dorsal</th>
                  {pruebas.map((p) => (
                    <th key={p.id}>{p.nombre}</th>
                  ))}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {dorsales.map((d) => (
                  <tr key={d}>
                    <td className="dorsal">{d}</td>
                    {pruebas.map((p) => {
                      const m = marca(p.id, d)
                      return <td key={p.id}>{m ? formatearMarca(p.tipo, m.valor) : <span className="tenue">—</span>}</td>
                    })}
                    <td>
                      <button className="enlace" onClick={() => quitar(d)} aria-label={`Quitar dorsal ${d}`}>
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="zona-peligro">
        <button className="peligro" onClick={borrar}>
          Borrar convocatoria
        </button>
      </section>
    </main>
  )
}
