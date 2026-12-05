import type { Convocatoria, Marca, Prueba } from './modelo'
import { tablaPrueba, tablaTotal } from '../dominio/tabla'

// Los tiempos se guardan en segundos; Excel los quiere como fracción de día con formato de hora.
const FORMATO_TIEMPO = '[h]:mm:ss.00'

function celda(prueba: Prueba, valor: number | undefined) {
  if (valor === undefined) return null
  return prueba.tipo === 'tiempo' ? valor / 86400 : valor
}

function formato(prueba: Prueba) {
  return prueba.tipo === 'tiempo' ? FORMATO_TIEMPO : '0'
}

function nombreHoja(nombre: string) {
  return nombre.replace(/[\\/?*[\]:]/g, '-').slice(0, 31)
}

function nombreArchivo(...partes: string[]) {
  return partes.join('_').replace(/[^\p{L}\p{N}._-]+/gu, '_') + '.xlsx'
}

function estiloCabecera(fila: import('exceljs').Row) {
  fila.font = { bold: true }
  fila.alignment = { horizontal: 'center' }
}

async function descargar(libro: import('exceljs').Workbook, archivo: string) {
  const datos = await libro.xlsx.writeBuffer()
  const url = URL.createObjectURL(
    new Blob([datos], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = archivo
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

async function nuevoLibro() {
  const { default: ExcelJS } = await import('exceljs') // carga perezosa: la librería es grande
  return new ExcelJS.Workbook()
}

function hojaTotal(libro: import('exceljs').Workbook, pruebas: Prueba[], marcas: Marca[]) {
  const hoja = libro.addWorksheet('Total')
  estiloCabecera(hoja.addRow(['Dorsal', ...pruebas.map((p) => p.nombre)]))
  hoja.getColumn(1).width = 10
  pruebas.forEach((p, i) => {
    hoja.getColumn(i + 2).width = 16
    hoja.getColumn(i + 2).numFmt = formato(p)
    hoja.getColumn(i + 2).alignment = { horizontal: 'right' }
  })
  for (const f of tablaTotal(pruebas, marcas)) {
    hoja.addRow([f.dorsal, ...f.valores.map((v, i) => celda(pruebas[i], v))])
  }
  hoja.views = [{ state: 'frozen', ySplit: 1 }]
}

function hojaPrueba(libro: import('exceljs').Workbook, prueba: Prueba, marcas: Marca[]) {
  const hoja = libro.addWorksheet(nombreHoja(prueba.nombre))
  estiloCabecera(hoja.addRow(['Dorsal', prueba.nombre]))
  hoja.getColumn(1).width = 10
  hoja.getColumn(2).width = 16
  hoja.getColumn(2).numFmt = formato(prueba)
  hoja.getColumn(2).alignment = { horizontal: 'right' }
  for (const f of tablaPrueba(prueba.id, marcas)) hoja.addRow([f.dorsal, celda(prueba, f.valor)])
  hoja.views = [{ state: 'frozen', ySplit: 1 }]
}

/** Un solo Excel con la hoja «Total» y una hoja por prueba. */
export async function descargarTodo(c: Convocatoria, pruebas: Prueba[], marcas: Marca[]) {
  const libro = await nuevoLibro()
  hojaTotal(libro, pruebas, marcas)
  for (const p of pruebas) hojaPrueba(libro, p, marcas)
  await descargar(libro, nombreArchivo(c.nombre, 'total'))
}

/** Excel con los resultados de una sola prueba. */
export async function descargarPrueba(c: Convocatoria, prueba: Prueba, marcas: Marca[]) {
  const libro = await nuevoLibro()
  hojaPrueba(libro, prueba, marcas)
  await descargar(libro, nombreArchivo(c.nombre, prueba.nombre))
}
