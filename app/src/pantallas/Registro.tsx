import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  borrarMarca,
  guardarMarca,
  listarMarcasPrueba,
  obtenerMarca,
  obtenerPrueba,
} from '../datos/repositorio'
import { formatearMarca, interpretarMarca } from '../dominio/marcas'

type Fase = { paso: 'dorsal' } | { paso: 'marca'; dorsal: number; anterior?: number }

export default function Registro() {
  const { convocatoriaId = '', pruebaId = '' } = useParams()
  const prueba = useLiveQuery(() => obtenerPrueba(pruebaId), [pruebaId])
  const marcas = useLiveQuery(() => listarMarcasPrueba(pruebaId), [pruebaId]) ?? []

  const [fase, setFase] = useState<Fase>({ paso: 'dorsal' })
  const [entrada, setEntrada] = useState('')
  const [error, setError] = useState('')
  const [confirmacion, setConfirmacion] = useState('')

  const esTiempo = prueba?.tipo === 'tiempo'

  const pulsar = useCallback(
    (tecla: string) => {
      setError('')
      setConfirmacion('')
      if (tecla === '⌫') return setEntrada((e) => e.slice(0, -1))
      if (tecla === 'C') return setEntrada('')
      setEntrada((e) => (e.length >= 10 ? e : e + tecla))
    },
    [],
  )

  const aceptar = useCallback(async () => {
    if (!prueba) return
    if (fase.paso === 'dorsal') {
      const dorsal = Number(entrada)
      if (!entrada || !Number.isInteger(dorsal) || dorsal <= 0) return setError('Introduce un dorsal')
      // Cambio de paso inmediato (para no perder dígitos pulsados enseguida); el aviso llega después.
      setFase({ paso: 'marca', dorsal })
      setEntrada('')
      const anterior = await obtenerMarca(pruebaId, dorsal)
      if (anterior) setFase((f) => (f.paso === 'marca' && f.dorsal === dorsal ? { ...f, anterior: anterior.valor } : f))
      return
    }
    const r = interpretarMarca(prueba.tipo, entrada)
    if (!r.ok) return setError(r.error)
    // La pantalla se reinicia al instante (antes de guardar) para no mezclar los dígitos siguientes.
    const dorsal = fase.dorsal
    setConfirmacion(`✔ Dorsal ${dorsal}: ${formatearMarca(prueba.tipo, r.valor)}`)
    setFase({ paso: 'dorsal' })
    setEntrada('')
    try {
      await guardarMarca({ convocatoriaId, pruebaId, dorsal, valor: r.valor })
    } catch {
      setConfirmacion('')
      setError(`No se pudo guardar el dorsal ${dorsal}. Vuelve a introducirlo.`)
    }
  }, [prueba, fase, entrada, convocatoriaId, pruebaId])

  const cancelar = () => {
    setFase({ paso: 'dorsal' })
    setEntrada('')
    setError('')
  }

  // Teclado físico (útil para probar en el ordenador)
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) pulsar(e.key)
      else if (fase.paso === 'marca' && esTiempo && (e.key === ':' || e.key === ',' || e.key === '.')) {
        pulsar(e.key === '.' ? ',' : e.key)
      } else if (e.key === 'Backspace') pulsar('⌫')
      else if (e.key === 'Enter') aceptar()
      else if (e.key === 'Escape') cancelar()
    }
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  }, [pulsar, aceptar, fase.paso, esTiempo])

  if (!prueba) return <main className="pagina">Cargando…</main>

  const teclasExtra = fase.paso === 'marca' && esTiempo ? [':', ','] : ['C', '']
  const teclas = ['7', '8', '9', '4', '5', '6', '1', '2', '3', teclasExtra[0], '0', teclasExtra[1]]

  async function borrar(id: string, dorsal: number) {
    if (confirm(`¿Borrar la marca del dorsal ${dorsal}?`)) await borrarMarca(id)
  }

  return (
    <main className="pagina registro">
      <header className="cabecera">
        <Link to={`/c/${convocatoriaId}`} className="volver">‹ Convocatoria</Link>
        <h1>{prueba.nombre}</h1>
        <span className="tenue">
          {marcas.length} registrados
        </span>
      </header>

      <div className="registro-cuerpo">
        <section className="tarjeta teclado-zona">
          <div className="paso">
            {fase.paso === 'dorsal' ? (
              'Dorsal'
            ) : (
              <>
                Dorsal <strong>{fase.dorsal}</strong> · {esTiempo ? 'Tiempo' : 'Repeticiones'}
              </>
            )}
          </div>
          {fase.paso === 'marca' && fase.anterior !== undefined && (
            <div className="aviso">Ya tiene marca: {formatearMarca(prueba.tipo, fase.anterior)}. Se sustituirá.</div>
          )}
          <div className="pantalla" aria-live="polite">
            {entrada || <span className="tenue">{fase.paso === 'marca' && esTiempo ? 'm:ss,dd' : '—'}</span>}
          </div>
          {error && <div className="error">{error}</div>}
          {confirmacion && <div className="ok">{confirmacion}</div>}

          <div className="teclado">
            {teclas.map((t, i) =>
              t ? (
                <button key={i} className="tecla" onClick={() => pulsar(t)}>
                  {t}
                </button>
              ) : (
                <button key={i} className="tecla" onClick={() => pulsar('⌫')} aria-label="Borrar">
                  ⌫
                </button>
              ),
            )}
          </div>
          <div className="acciones">
            {fase.paso === 'marca' && (
              <button className="tecla secundaria" onClick={cancelar}>
                Cancelar
              </button>
            )}
            <button className="tecla primario" onClick={aceptar}>
              {fase.paso === 'dorsal' ? 'Siguiente' : 'Guardar'}
            </button>
          </div>
        </section>

        <section className="tarjeta ultimas">
          <h2>Últimas marcas</h2>
          {marcas.length === 0 && <p className="tenue">Sin marcas todavía.</p>}
          <ul className="lista">
            {marcas.slice(0, 30).map((m) => (
              <li key={m.id} className="marca-fila">
                <span className="dorsal">{m.dorsal}</span>
                <span className="valor">{formatearMarca(prueba.tipo, m.valor)}</span>
                <button className="enlace" onClick={() => borrar(m.id, m.dorsal)}>
                  Borrar
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}
