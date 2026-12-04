import { describe, expect, it } from 'vitest'
import { formatearMarca, interpretarMarca } from './marcas'

describe('interpretarMarca — repeticiones', () => {
  it('acepta enteros', () => {
    expect(interpretarMarca('repeticiones', '42')).toEqual({ ok: true, valor: 42 })
    expect(interpretarMarca('repeticiones', '0')).toEqual({ ok: true, valor: 0 })
  })
  it('rechaza decimales, vacío y texto', () => {
    expect(interpretarMarca('repeticiones', '4,5').ok).toBe(false)
    expect(interpretarMarca('repeticiones', '').ok).toBe(false)
    expect(interpretarMarca('repeticiones', 'abc').ok).toBe(false)
  })
})

describe('interpretarMarca — tiempo (se guarda en segundos)', () => {
  it('segundos con décimas, con coma o punto', () => {
    expect(interpretarMarca('tiempo', '12,4')).toEqual({ ok: true, valor: 12.4 })
    expect(interpretarMarca('tiempo', '12.45')).toEqual({ ok: true, valor: 12.45 })
  })
  it('minutos:segundos', () => {
    expect(interpretarMarca('tiempo', '24:30')).toEqual({ ok: true, valor: 1470 })
    expect(interpretarMarca('tiempo', '24:30,5')).toEqual({ ok: true, valor: 1470.5 })
  })
  it('horas:minutos:segundos', () => {
    expect(interpretarMarca('tiempo', '1:02:03')).toEqual({ ok: true, valor: 3723 })
  })
  it('rechaza segundos o minutos >= 60 tras los dos puntos', () => {
    expect(interpretarMarca('tiempo', '24:75').ok).toBe(false)
    expect(interpretarMarca('tiempo', '1:75:00').ok).toBe(false)
  })
  it('rechaza cero, vacío y basura', () => {
    expect(interpretarMarca('tiempo', '0').ok).toBe(false)
    expect(interpretarMarca('tiempo', '').ok).toBe(false)
    expect(interpretarMarca('tiempo', '12::3').ok).toBe(false)
  })
})

describe('formatearMarca', () => {
  it('repeticiones tal cual', () => {
    expect(formatearMarca('repeticiones', 42)).toBe('42')
  })
  it('tiempo < 1 min en segundos con 2 decimales', () => {
    expect(formatearMarca('tiempo', 12.4)).toBe('12,40')
  })
  it('tiempo >= 1 min en m:ss', () => {
    expect(formatearMarca('tiempo', 1470)).toBe('24:30')
    expect(formatearMarca('tiempo', 1470.5)).toBe('24:30,50')
    expect(formatearMarca('tiempo', 3723)).toBe('1:02:03')
  })
})
