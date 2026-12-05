interface MarcaSimple {
  pruebaId: string
  dorsal: number
  valor: number
}

export interface FilaTotal {
  dorsal: number
  /** Un valor por prueba, en el mismo orden que la lista de pruebas. */
  valores: (number | undefined)[]
}

/** Resultados de todos los dorsales que tienen alguna marca. */
export function tablaTotal(pruebas: { id: string }[], marcas: MarcaSimple[]): FilaTotal[] {
  const columna = new Map(pruebas.map((p, i) => [p.id, i]))
  const filas = new Map<number, FilaTotal>()
  for (const marca of marcas) {
    const i = columna.get(marca.pruebaId)
    if (i === undefined) continue
    let fila = filas.get(marca.dorsal)
    if (!fila) {
      fila = { dorsal: marca.dorsal, valores: pruebas.map(() => undefined) }
      filas.set(marca.dorsal, fila)
    }
    fila.valores[i] = marca.valor
  }
  return [...filas.values()].sort((a, b) => a.dorsal - b.dorsal)
}

export function tablaPrueba(pruebaId: string, marcas: MarcaSimple[]): { dorsal: number; valor: number }[] {
  return marcas
    .filter((m) => m.pruebaId === pruebaId)
    .map(({ dorsal, valor }) => ({ dorsal, valor }))
    .sort((a, b) => a.dorsal - b.dorsal)
}
