import { describe, expect, it } from 'vitest'
import { extraerDorsales } from './dorsales'

describe('extraerDorsales', () => {
  it('usa la columna con cabecera "Dorsal" aunque no sea la primera', () => {
    const filas = [
      ['Nº', 'Dorsal', 'Observaciones'],
      [1, 101, ''],
      [2, 102, 'x'],
    ]
    expect(extraerDorsales(filas)).toEqual({ dorsales: [101, 102], avisos: [] })
  })

  it('sin cabecera reconocible usa la primera columna numérica', () => {
    expect(extraerDorsales([[5], [6], [7]]).dorsales).toEqual([5, 6, 7])
  })

  it('acepta dorsales escritos como texto', () => {
    expect(extraerDorsales([['DORSAL'], [' 12 '], ['13']]).dorsales).toEqual([12, 13])
  })

  it('ignora filas vacías y avisa de duplicados y valores no válidos', () => {
    const r = extraerDorsales([['dorsal'], [1], [null], [1], ['abc'], [2.5], [2]])
    expect(r.dorsales).toEqual([1, 2])
    expect(r.avisos).toEqual([
      'Fila 4: dorsal 1 repetido',
      'Fila 5: "abc" no es un dorsal válido',
      'Fila 6: "2.5" no es un dorsal válido',
    ])
  })
})
