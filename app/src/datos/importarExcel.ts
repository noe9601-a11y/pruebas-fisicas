import type { Celda } from '../dominio/dorsales'

function normalizar(v: unknown): Celda {
  if (v === null || v === undefined) return null
  if (typeof v === 'number' || typeof v === 'string') return v
  if (typeof v === 'object') {
    const o = v as { result?: unknown; richText?: { text: string }[]; text?: string }
    if ('result' in o) return normalizar(o.result) // celda con fórmula
    if (o.richText) return o.richText.map((t) => t.text).join('')
    if (typeof o.text === 'string') return o.text // hipervínculo
  }
  return String(v)
}

/** Lee la primera hoja de un .xlsx y devuelve sus filas como celdas simples. */
export async function leerFilasExcel(archivo: File): Promise<Celda[][]> {
  const { default: ExcelJS } = await import('exceljs') // carga perezosa: la librería es grande
  const libro = new ExcelJS.Workbook()
  await libro.xlsx.load(await archivo.arrayBuffer())
  const hoja = libro.worksheets[0]
  if (!hoja) return []
  const filas: Celda[][] = []
  hoja.eachRow({ includeEmpty: true }, (fila) => {
    const valores = (fila.values as unknown[]).slice(1) // ExcelJS indexa desde 1
    filas.push(valores.map(normalizar))
  })
  return filas
}
