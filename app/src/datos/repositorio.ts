/**
 * Único punto de acceso a los datos. Las pantallas solo usan estas funciones,
 * así podremos añadir la sincronización con Supabase sin tocar la interfaz.
 */
import { db } from './db'
import { PRUEBAS_POR_DEFECTO, type Convocatoria, type Marca } from './modelo'

function nuevoId(): string {
  // randomUUID solo existe en contextos seguros (https/localhost); en la tablet por IP local no.
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

// ---- Lecturas ----

export const listarConvocatorias = () => db.convocatorias.orderBy('fecha').reverse().toArray()
export const obtenerConvocatoria = (id: string) => db.convocatorias.get(id)
export const listarPruebas = (convocatoriaId: string) =>
  db.pruebas.where({ convocatoriaId }).sortBy('orden')
export const obtenerPrueba = (id: string) => db.pruebas.get(id)
export const listarDorsales = async (convocatoriaId: string) =>
  (await db.participantes.where({ convocatoriaId }).toArray()).map((p) => p.dorsal).sort((a, b) => a - b)
export const listarMarcasConvocatoria = (convocatoriaId: string) => db.marcas.where({ convocatoriaId }).toArray()
export const listarMarcasPrueba = async (pruebaId: string) =>
  (await db.marcas.where({ pruebaId }).toArray()).sort((a, b) => b.registradaEn - a.registradaEn)
export const obtenerMarca = (pruebaId: string, dorsal: number) => db.marcas.get(`${pruebaId}:${dorsal}`)
export const existeDorsal = async (convocatoriaId: string, dorsal: number) =>
  (await db.participantes.get(`${convocatoriaId}:${dorsal}`)) !== undefined

// ---- Escrituras ----

export async function crearConvocatoria(nombre: string, fecha: string): Promise<string> {
  const id = nuevoId()
  const convocatoria: Convocatoria = { id, nombre: nombre.trim(), fecha, creadaEn: Date.now() }
  await db.transaction('rw', db.convocatorias, db.pruebas, async () => {
    await db.convocatorias.add(convocatoria)
    await db.pruebas.bulkAdd(PRUEBAS_POR_DEFECTO.map((p) => ({ ...p, id: nuevoId(), convocatoriaId: id })))
  })
  return id
}

export async function borrarConvocatoria(id: string) {
  await db.transaction('rw', [db.convocatorias, db.pruebas, db.participantes, db.marcas], async () => {
    await db.marcas.where({ convocatoriaId: id }).delete()
    await db.participantes.where({ convocatoriaId: id }).delete()
    await db.pruebas.where({ convocatoriaId: id }).delete()
    await db.convocatorias.delete(id)
  })
}

/** Añade dorsales a la convocatoria. Devuelve cuántos eran nuevos. */
export async function anadirDorsales(convocatoriaId: string, dorsales: number[]): Promise<number> {
  const ids = dorsales.map((d) => `${convocatoriaId}:${d}`)
  const existentes = await db.participantes.bulkGet(ids)
  const nuevos = dorsales.filter((_, i) => existentes[i] === undefined)
  await db.participantes.bulkPut(nuevos.map((dorsal) => ({ id: `${convocatoriaId}:${dorsal}`, convocatoriaId, dorsal })))
  return nuevos.length
}

export async function quitarDorsal(convocatoriaId: string, dorsal: number) {
  await db.transaction('rw', db.participantes, db.marcas, async () => {
    await db.marcas.where({ convocatoriaId }).filter((m) => m.dorsal === dorsal).delete()
    await db.participantes.delete(`${convocatoriaId}:${dorsal}`)
  })
}

export async function guardarMarca(m: Omit<Marca, 'id' | 'registradaEn'>) {
  await db.marcas.put({ ...m, id: `${m.pruebaId}:${m.dorsal}`, registradaEn: Date.now() })
}

export const borrarMarca = (id: string) => db.marcas.delete(id)
