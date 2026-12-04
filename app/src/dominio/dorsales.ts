export type Celda = string | number | null | undefined

export interface ResultadoDorsales {
  dorsales: number[]
  avisos: string[]
}

function esVacia(c: Celda) {
  return c === null || c === undefined || String(c).trim() === ''
}

function aDorsal(c: Celda): number | null {
  const s = String(c).trim()
  return /^\d+$/.test(s) && Number(s) > 0 ? Number(s) : null
}

/**
 * Saca la lista de dorsales de las filas de una hoja de cálculo.
 * Busca una cabecera "dorsal"; si no la hay, usa la primera columna con un número.
 */
export function extraerDorsales(filas: Celda[][]): ResultadoDorsales {
  let columna = -1
  let inicio = 0

  const cabecera = filas[0] ?? []
  const idx = cabecera.findIndex((c) => String(c ?? '').trim().toLowerCase() === 'dorsal')
  if (idx >= 0) {
    columna = idx
    inicio = 1
  } else {
    for (const fila of filas) {
      const i = fila.findIndex((c) => aDorsal(c) !== null)
      if (i >= 0) {
        columna = i
        break
      }
    }
  }

  const dorsales: number[] = []
  const avisos: string[] = []
  if (columna < 0) return { dorsales, avisos: ['No se ha encontrado ninguna columna de dorsales'] }

  const vistos = new Set<number>()
  for (let f = inicio; f < filas.length; f++) {
    const celda = filas[f][columna]
    if (esVacia(celda)) continue
    const dorsal = aDorsal(celda)
    if (dorsal === null) {
      avisos.push(`Fila ${f + 1}: "${String(celda).trim()}" no es un dorsal válido`)
    } else if (vistos.has(dorsal)) {
      avisos.push(`Fila ${f + 1}: dorsal ${dorsal} repetido`)
    } else {
      vistos.add(dorsal)
      dorsales.push(dorsal)
    }
  }
  return { dorsales, avisos }
}
