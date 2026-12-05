import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { descargarPrueba, descargarTodo } from '../datos/exportarExcel'
import {
  borrarConvocatoria,
  listarMarcasConvocatoria,
  listarPruebas,
  obtenerConvocatoria,
  quitarDorsal,
} from '../datos/repositorio'
import { formatearFecha } from '../dominio/fechas'
import { formatearMarca } from '../dominio/marcas'
import { tablaTotal } from '../dominio/tabla'

export default function DetalleConvocatoria() {
  const { convocatoriaId = '' } = useParams()
  const navegar = useNavigate()
  const convocatoria = useLiveQuery(() => obtenerConvocatoria(convocatoriaId), [convocatoriaId])
  const pruebas = useLiveQuery(() => listarPruebas(convocatoriaId), [convocatoriaId]) ?? []
  const marcas = useLiveQuery(() => listarMarcasConvocatoria(convocatoriaId), [convocatoriaId]) ?? []
  const [error, setError] = useState('')

  if (convocatoria === undefined) return <main className="pagina">Cargando…</main>

  const filas = tablaTotal(pruebas, marcas)

  async function exportar(accion: () => Promise<void>) {
    setError('')
    try {
      await accion()
    } catch {
      setError('No se ha podido generar el Excel. Inténtalo de nuevo.')
    }
  }

  async function quitar(d: number) {
    if (confirm(`¿Borrar todas las marcas del dorsal ${d}?`)) await quitarDorsal(convocatoriaId, d)
  }

  async function borrar() {
    if (confirm(`¿Borrar la convocatoria "${convocatoria!.nombre}" con todas sus marcas? No se puede deshacer.`)) {
      await borrarConvocatoria(convocatoriaId)
      navegar('/')
    }
  }

  return (
    <main className="pagina">
      <header className="cabecera">
        <Link to="/" className="volver">‹ Convocatorias</Link>
        <h1>{convocatoria.nombre}</h1>
        <span className="tenue">{formatearFecha(convocatoria.fecha)}</span>
      </header>

      <section className="tarjeta">
        <h2>Registrar marcas</h2>
        <div className="rejilla-pruebas">
          {pruebas.map((p) => (
            <Link key={p.id} to={`/c/${convocatoriaId}/p/${p.id}`} className="boton-prueba">
              <span className="nombre-prueba">{p.nombre}</span>
              <span className="tenue">{marcas.filter((m) => m.pruebaId === p.id).length} registrados</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="tarjeta">
        <h2>Descargas (Excel)</h2>
        <div className="fila-form">
          <button className="primario" disabled={marcas.length === 0} onClick={() => exportar(() => descargarTodo(convocatoria, pruebas, marcas))}>
            ⬇ Todo (total + una hoja por prueba)
          </button>
        </div>
        <div className="fila-form" style={{ marginTop: '0.5rem' }}>
          {pruebas.map((p) => {
            const n = marcas.filter((m) => m.pruebaId === p.id).length
            return (
              <button key={p.id} disabled={n === 0} onClick={() => exportar(() => descargarPrueba(convocatoria, p, marcas))}>
                ⬇ {p.nombre}
              </button>
            )
          })}
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="tarjeta">
        <h2>Resultados ({filas.length} dorsales)</h2>
        {filas.length === 0 && <p className="tenue">Todavía no hay marcas registradas.</p>}
        {filas.length > 0 && (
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
                {filas.map((f) => (
                  <tr key={f.dorsal}>
                    <td className="dorsal">{f.dorsal}</td>
                    {pruebas.map((p, i) => (
                      <td key={p.id}>
                        {f.valores[i] === undefined ? <span className="tenue">—</span> : formatearMarca(p.tipo, f.valores[i])}
                      </td>
                    ))}
                    <td>
                      <button className="enlace" onClick={() => quitar(f.dorsal)} aria-label={`Borrar marcas del dorsal ${f.dorsal}`}>
                        Borrar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="zona-peligro">
        <button className="peligro" onClick={borrar}>
          Borrar convocatoria
        </button>
      </section>
    </main>
  )
}
