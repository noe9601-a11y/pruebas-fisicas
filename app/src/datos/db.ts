import { Dexie, type EntityTable } from 'dexie'
import type { Convocatoria, EntradaCola, Marca, Prueba } from './modelo'

/** Base de datos local de la tablet (IndexedDB). Más adelante se sincronizará con Supabase. */
export const db = new Dexie('pruebas-fisicas') as Dexie & {
  convocatorias: EntityTable<Convocatoria, 'id'>
  pruebas: EntityTable<Prueba, 'id'>
  marcas: EntityTable<Marca, 'id'>
  cola: EntityTable<EntradaCola, 'seq'>
}

db.version(1).stores({
  convocatorias: 'id, fecha',
  pruebas: 'id, convocatoriaId',
  participantes: 'id, convocatoriaId',
  marcas: 'id, convocatoriaId, pruebaId',
})

// v2: ya no se guarda lista de participantes; los dorsales salen de las marcas.
db.version(2).stores({ participantes: null })

// v3: cola de cambios pendientes de subir a Supabase y marca de borrado (para sincronizar borrados).
db.version(3).stores({ cola: '++seq' })
