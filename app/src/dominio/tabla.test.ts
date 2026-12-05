import { describe, expect, it } from 'vitest'
import { tablaPrueba, tablaTotal } from './tabla'

const pruebas = [
  { id: 'a', nombre: 'Abdominales' },
  { id: 'b', nombre: '6k' },
]
const m = (pruebaId: string, dorsal: number, valor: number) => ({ pruebaId, dorsal, valor })

describe('tablaTotal', () => {
  it('una fila por dorsal con marca en alguna prueba, ordenada por dorsal', () => {
    const t = tablaTotal(pruebas, [m('a', 20, 40), m('b', 5, 1500), m('a', 5, 45)])
    expect(t).toEqual([
      { dorsal: 5, valores: [45, 1500] },
      { dorsal: 20, valores: [40, undefined] },
    ])
  })
  it('sin marcas, tabla vacía', () => {
    expect(tablaTotal(pruebas, [])).toEqual([])
  })
  it('ignora marcas de pruebas que no están en la lista', () => {
    expect(tablaTotal(pruebas, [m('x', 1, 9)])).toEqual([])
  })
})

describe('tablaPrueba', () => {
  it('solo las marcas de esa prueba, ordenadas por dorsal', () => {
    expect(tablaPrueba('a', [m('a', 9, 30), m('b', 1, 1), m('a', 2, 50)])).toEqual([
      { dorsal: 2, valor: 50 },
      { dorsal: 9, valor: 30 },
    ])
  })
})
