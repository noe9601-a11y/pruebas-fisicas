export type TipoMarca = 'repeticiones' | 'tiempo'

export type Interpretacion = { ok: true; valor: number } | { ok: false; error: string }

const NUMERO = /^\d+([.,]\d+)?$/

function aNumero(s: string): number | null {
  return NUMERO.test(s) ? Number(s.replace(',', '.')) : null
}

/** Convierte lo tecleado en el valor que se guarda: repeticiones o segundos. */
export function interpretarMarca(tipo: TipoMarca, entrada: string): Interpretacion {
  const s = entrada.trim()
  if (s === '') return { ok: false, error: 'Introduce una marca' }

  if (tipo === 'repeticiones') {
    return /^\d+$/.test(s)
      ? { ok: true, valor: Number(s) }
      : { ok: false, error: 'Las repeticiones deben ser un número entero' }
  }

  const partes = s.split(':')
  if (partes.length > 3) return { ok: false, error: 'Formato de tiempo no válido' }
  const segundos = aNumero(partes[partes.length - 1])
  const enteros = partes.slice(0, -1).map((p) => (/^\d+$/.test(p) ? Number(p) : null))
  if (segundos === null || enteros.includes(null)) {
    return { ok: false, error: 'Formato de tiempo no válido (ej. 12,4 · 24:30 · 1:02:03)' }
  }
  // Tras "h:" los minutos y tras ":" los segundos deben ser < 60
  if (partes.length > 1 && segundos >= 60) return { ok: false, error: 'Los segundos deben ser menores de 60' }
  if (partes.length === 3 && (enteros[1] as number) >= 60) {
    return { ok: false, error: 'Los minutos deben ser menores de 60' }
  }

  // [h, m] o [m] -> minutos totales
  const minutos = enteros.reduce<number>((acc, n) => acc * 60 + (n as number), 0)
  const total = minutos * 60 + segundos
  const valor = Math.round(total * 100) / 100
  return valor > 0 ? { ok: true, valor } : { ok: false, error: 'El tiempo debe ser mayor que cero' }
}

function dosDigitos(n: number) {
  return String(n).padStart(2, '0')
}

export function formatearMarca(tipo: TipoMarca, valor: number): string {
  if (tipo === 'repeticiones') return String(valor)

  const centesimas = Math.round(valor * 100)
  const enteros = Math.floor(centesimas / 100)
  const frac = centesimas % 100
  const sufijo = frac ? ',' + dosDigitos(frac) : ''

  if (enteros < 60) return `${enteros},${dosDigitos(frac)}`
  const h = Math.floor(enteros / 3600)
  const m = Math.floor((enteros % 3600) / 60)
  const s = enteros % 60
  return h ? `${h}:${dosDigitos(m)}:${dosDigitos(s)}${sufijo}` : `${m}:${dosDigitos(s)}${sufijo}`
}
