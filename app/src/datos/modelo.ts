import type { TipoMarca } from '../dominio/marcas'

export interface Convocatoria {
  id: string
  nombre: string
  fecha: string // AAAA-MM-DD
  creadaEn: number
}

export interface Prueba {
  id: string
  convocatoriaId: string
  nombre: string
  tipo: TipoMarca
  /** Qué marca es mejor: más repeticiones o menos tiempo. */
  mejor: 'mayor' | 'menor'
  orden: number
}

/** Una marca por dorsal y prueba: registrar otra vez la sustituye. */
export interface Marca {
  id: string // `${pruebaId}:${dorsal}`
  convocatoriaId: string
  pruebaId: string
  dorsal: number
  valor: number // repeticiones o segundos
  registradaEn: number
}

export const PRUEBAS_POR_DEFECTO: Omit<Prueba, 'id' | 'convocatoriaId'>[] = [
  { nombre: 'Abdominales', tipo: 'repeticiones', mejor: 'mayor', orden: 1 },
  { nombre: 'Flexiones', tipo: 'repeticiones', mejor: 'mayor', orden: 2 },
  { nombre: 'CVA', tipo: 'tiempo', mejor: 'menor', orden: 3 },
  { nombre: '6k', tipo: 'tiempo', mejor: 'menor', orden: 4 },
]

/** Cambio local pendiente de subir. Los borrados viajan como `borrada: true`. */
export type EntradaCola =
  | { seq?: number; tabla: 'convocatorias'; fila: Convocatoria & { borrada?: boolean } }
  | { seq?: number; tabla: 'pruebas'; fila: Prueba & { borrada?: boolean } }
  | { seq?: number; tabla: 'marcas'; fila: Marca & { borrada?: boolean } }
