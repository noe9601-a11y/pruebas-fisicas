/**
 * Único punto de acceso a los datos. Las pantallas solo usan estas funciones.
 * Se escribe siempre en local (funciona sin cobertura) y cada cambio se anota en `cola`
 * para que `sync.ts` lo suba a Supabase cuando haya conexión.
 */
import { db } from './db'
import { PRUEBAS_POR_DEFECTO, type Convocatoria, type Marca, type Prueba } from './modelo'
import { avisarCambioLocal } from './sync'

function nuevoId(): string {
  // randomUUID solo existe en contextos seguros (https/localhost).
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

// ---- Lecturas ----

export const listarConvocatorias = () => db.convocatorias.orderBy('fecha').reverse().toArray()
export const obtenerConvocatoria = (id: string) => db.convocatorias.get(id)
export const listarPruebas = (convocatoriaId: string) =>
  db.pruebas.where({ convocatoriaId }).sortBy('orden')
export const obtenerPrueba = (id: string) => db.pruebas.get(id)
export const listarMarcasConvocatoria = (convocatoriaId: string) => db.marcas.where({ convocatoriaId }).toArray()
export const listarMarcasPrueba = async (pruebaId: string) =>
  (await db.marcas.where({ pruebaId }).toArray()).sort((a, b) => b.registradaEn - a.registradaEn)
export const obtenerMarca = (pruebaId: string, dorsal: number) => db.marcas.get(`${pruebaId}:${dorsal}`)

// ---- Escrituras ----

export async function crearConvocatoria(nombre: string, fecha: string): Promise<string> {
  const id = nuevoId()
  const convocatoria: Convocatoria = { id, nombre: nombre.trim(), fecha, creadaEn: Date.now() }
  const pruebas: Prueba[] = PRUEBAS_POR_DEFECTO.map((p) => ({ ...p, id: nuevoId(), convocatoriaId: id }))
  await db.transaction('rw', db.convocatorias, db.pruebas, db.cola, async () => {
    await db.convocatorias.add(convocatoria)
    await db.pruebas.bulkAdd(pruebas)
    await db.cola.bulkAdd([
      { tabla: 'convocatorias', fila: convocatoria },
      ...pruebas.map((fila) => ({ tabla: 'pruebas' as const, fila })),
    ])
  })
  avisarCambioLocal()
  return id
}

export async function borrarConvocatoria(id: string) {
  await db.transaction('rw', [db.convocatorias, db.pruebas, db.marcas, db.cola], async () => {
    const convocatoria = await db.convocatorias.get(id)
    await db.marcas.where({ convocatoriaId: id }).delete()
    await db.pruebas.where({ convocatoriaId: id }).delete()
    await db.convocatorias.delete(id)
    if (convocatoria) await db.cola.add({ tabla: 'convocatorias', fila: { ...convocatoria, borrada: true } })
  })
  avisarCambioLocal()
}

async function borrarMarcas(marcas: Marca[]) {
  const ahora = Date.now()
  await db.transaction('rw', db.marcas, db.cola, async () => {
    await db.marcas.bulkDelete(marcas.map((m) => m.id))
    await db.cola.bulkAdd(
      marcas.map((m) => ({ tabla: 'marcas' as const, fila: { ...m, registradaEn: ahora, borrada: true } })),
    )
  })
  avisarCambioLocal()
}

/** Borra todas las marcas de un dorsal en la convocatoria. */
export async function quitarDorsal(convocatoriaId: string, dorsal: number) {
  const marcas = await db.marcas.where({ convocatoriaId }).filter((m) => m.dorsal === dorsal).toArray()
  await borrarMarcas(marcas)
}

export async function guardarMarca(m: Omit<Marca, 'id' | 'registradaEn'>) {
  const marca: Marca = { ...m, id: `${m.pruebaId}:${m.dorsal}`, registradaEn: Date.now() }
  await db.transaction('rw', db.marcas, db.cola, async () => {
    await db.marcas.put(marca)
    await db.cola.add({ tabla: 'marcas', fila: marca })
  })
  avisarCambioLocal()
}

export async function borrarMarca(id: string) {
  const marca = await db.marcas.get(id)
  if (marca) await borrarMarcas([marca])
}
