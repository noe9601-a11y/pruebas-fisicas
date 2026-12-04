import { formatearFecha } from '../dominio/fechas'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { crearConvocatoria, listarConvocatorias } from '../datos/repositorio'

function hoy() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function Convocatorias() {
  const convocatorias = useLiveQuery(listarConvocatorias)
  const [nombre, setNombre] = useState('')
  const [fecha, setFecha] = useState(hoy())
  const navegar = useNavigate()

  async function crear(e: FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) return
    const id = await crearConvocatoria(nombre, fecha)
    navegar(`/c/${id}`)
  }

  return (
    <main className="pagina">
      <header className="cabecera">
        <h1>Pruebas físicas</h1>
      </header>

      <section className="tarjeta">
        <h2>Nueva convocatoria</h2>
        <form className="fila-form" onSubmit={crear}>
          <input
            placeholder="Nombre (ej. 1ª convocatoria 2027)"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          <button className="primario" disabled={!nombre.trim()}>
            Crear
          </button>
        </form>
      </section>

      <section className="tarjeta">
        <h2>Convocatorias</h2>
        {convocatorias?.length === 0 && <p className="tenue">Todavía no hay ninguna.</p>}
        <ul className="lista">
          {convocatorias?.map((c) => (
            <li key={c.id}>
              <Link to={`/c/${c.id}`} className="enlace-fila">
                <strong>{c.nombre}</strong>
                <span className="tenue">{formatearFecha(c.fecha)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
