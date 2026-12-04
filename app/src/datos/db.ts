import { Dexie, type EntityTable } from 'dexie'
import type { Convocatoria, Marca, Participante, Prueba } from './modelo'

/** Base de datos local de la tablet (IndexedDB). Más adelante se sincronizará con Supabase. */
export const db = new Dexie('pruebas-fisicas') as Dexie & {
  convocatorias: EntityTable<Convocatoria, 'id'>
  pruebas: EntityTable<Prueba, 'id'>
  participantes: EntityTable<Participante, 'id'>
  marcas: EntityTable<Marca, 'id'>
}

db.version(1).stores({
  convocatorias: 'id, fecha',
  pruebas: 'id, convocatoriaId',
  participantes: 'id, convocatoriaId',
  marcas: 'id, convocatoriaId, pruebaId',
})
