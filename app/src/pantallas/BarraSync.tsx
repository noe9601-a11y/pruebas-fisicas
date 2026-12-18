import { descartarAvisos, sincronizar, useEstadoSync } from '../datos/sync'

const TEXTO = {
  inactivo: '',
  sincronizando: 'Sincronizando…',
  'al-dia': '✔ Sincronizado',
  'sin-conexion': 'Sin conexión: se guarda en esta tablet',
  error: 'No se pudo sincronizar; se reintentará',
} as const

export default function BarraSync() {
  const s = useEstadoSync()
  return (
    <div className="tenue" style={{ padding: '4px 12px', fontSize: 14 }}>
      {TEXTO[s.estado]}
      {s.pendientes > 0 && ` · ${s.pendientes} cambio${s.pendientes === 1 ? '' : 's'} por subir`}{' '}
      <button onClick={() => void sincronizar()}>↻</button>
      {s.avisos.map((a, i) => (
        <p key={i} role="alert">
          ⚠ {a}
        </p>
      ))}
      {s.avisos.length > 0 && <button onClick={descartarAvisos}>Entendido</button>}
    </div>
  )
}
