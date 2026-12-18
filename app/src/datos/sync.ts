/**
 * Sincronización local ⇄ Supabase.
 * 1) Sube la cola de cambios locales (upsert; los borrados van con `borrada: true`).
 * 2) Descarga lo cambiado en el servidor desde el último cursor.
 * Conflicto en una misma marca: gana la registrada más tarde (también lo impone la base de datos).
 */
import { useSyncExternalStore } from 'react'
import { db } from './db'
import type { Convocatoria, EntradaCola, Marca, Prueba } from './modelo'
import { supabase } from './supabase'

export interface EstadoSync {
  estado: 'inactivo' | 'sincronizando' | 'al-dia' | 'sin-conexion' | 'error'
  pendientes: number
  avisos: string[]
}

let estado: EstadoSync = { estado: 'inactivo', pendientes: 0, avisos: [] }
const oyentes = new Set<() => void>()
function poner(parcial: Partial<EstadoSync>) {
  estado = { ...estado, ...parcial }
  oyentes.forEach((o) => o())
}
export const useEstadoSync = () =>
  useSyncExternalStore(
    (o) => (oyentes.add(o), () => oyentes.delete(o)),
    () => estado,
  )
export const descartarAvisos = () => poner({ avisos: [] })

// ---- Conversión de filas ----

type Fila = Record<string, unknown>
const aRemoto = (e: EntradaCola): Fila => {
  const borrada = e.fila.borrada ?? false
  if (e.tabla === 'convocatorias') {
    const f = e.fila
    return { id: f.id, nombre: f.nombre, fecha: f.fecha, creada_en: f.creadaEn, borrada }
  }
  if (e.tabla === 'pruebas') {
    const f = e.fila
    return { id: f.id, convocatoria_id: f.convocatoriaId, nombre: f.nombre, tipo: f.tipo, mejor: f.mejor, orden: f.orden, borrada }
  }
  const f = e.fila
  return { id: f.id, convocatoria_id: f.convocatoriaId, prueba_id: f.pruebaId, dorsal: f.dorsal, valor: f.valor, registrada_en: f.registradaEn, borrada }
}
const aConvocatoria = (r: Fila): Convocatoria => ({ id: r.id as string, nombre: r.nombre as string, fecha: r.fecha as string, creadaEn: Number(r.creada_en) })
const aPrueba = (r: Fila): Prueba => ({ id: r.id as string, convocatoriaId: r.convocatoria_id as string, nombre: r.nombre as string, tipo: r.tipo as Prueba['tipo'], mejor: r.mejor as Prueba['mejor'], orden: r.orden as number })
const aMarca = (r: Fila): Marca => ({ id: r.id as string, convocatoriaId: r.convocatoria_id as string, pruebaId: r.prueba_id as string, dorsal: r.dorsal as number, valor: r.valor as number, registradaEn: Number(r.registrada_en) })

// ---- Subida ----

const ORDEN = ['convocatorias', 'pruebas', 'marcas'] as const

async function subir() {
  const cola = await db.cola.orderBy('seq').toArray()
  if (!cola.length) return
  const ultima = cola[cola.length - 1].seq!
  for (const tabla of ORDEN) {
    // Una sola fila por id (la última): Postgres no admite repetir id en un mismo upsert.
    const porId = new Map<string, Fila>()
    for (const e of cola) if (e.tabla === tabla) porId.set(e.fila.id, aRemoto(e))
    const filas = [...porId.values()]
    for (let i = 0; i < filas.length; i += 500) {
      const { error } = await supabase.from(tabla).upsert(filas.slice(i, i + 500))
      if (error) throw error
    }
  }
  await db.cola.where('seq').belowOrEqual(ultima).delete()
}

// ---- Bajada ----

const CURSOR = (t: string) => `sync-cursor-${t}`

async function descargar(tabla: (typeof ORDEN)[number]) {
  for (;;) {
    const desde = localStorage.getItem(CURSOR(tabla)) ?? '1970-01-01T00:00:00Z'
    const { data, error } = await supabase
      .from(tabla)
      .select('*')
      .gt('actualizada_en', desde)
      .order('actualizada_en')
      .limit(1000)
    if (error) throw error
    if (!data.length) return
    await aplicar(tabla, data as Fila[])
    localStorage.setItem(CURSOR(tabla), data[data.length - 1].actualizada_en as string)
    if (data.length < 1000) return
  }
}

async function aplicar(tabla: (typeof ORDEN)[number], filas: Fila[]) {
  const avisos: string[] = []
  await db.transaction('rw', [db.convocatorias, db.pruebas, db.marcas], async () => {
    for (const r of filas) {
      if (tabla === 'convocatorias') {
        if (r.borrada) {
          const id = r.id as string
          await db.marcas.where({ convocatoriaId: id }).delete()
          await db.pruebas.where({ convocatoriaId: id }).delete()
          await db.convocatorias.delete(id)
        } else await db.convocatorias.put(aConvocatoria(r))
      } else if (tabla === 'pruebas') {
        // Si la convocatoria no existe en local (borrada), se ignora.
        if (!(await db.convocatorias.get(r.convocatoria_id as string))) continue
        if (r.borrada) await db.pruebas.delete(r.id as string)
        else await db.pruebas.put(aPrueba(r))
      } else {
        if (!(await db.convocatorias.get(r.convocatoria_id as string))) continue
        const remota = aMarca(r)
        const local = await db.marcas.get(remota.id)
        if (local && local.registradaEn > remota.registradaEn) continue // la local es más reciente
        if (r.borrada) await db.marcas.delete(remota.id)
        else {
          if (local && local.valor !== remota.valor) {
            const prueba = await db.pruebas.get(remota.pruebaId)
            avisos.push(`Dorsal ${remota.dorsal} en ${prueba?.nombre ?? 'una prueba'}: otra tablet registró una marca más reciente y sustituyó la tuya.`)
          }
          await db.marcas.put(remota)
        }
      }
    }
  })
  if (avisos.length) poner({ avisos: [...estado.avisos, ...avisos] })
}

// ---- Ciclo ----

let enCurso = false
let repetir = false

export async function sincronizar() {
  if (enCurso) {
    repetir = true
    return
  }
  const { data } = await supabase.auth.getSession()
  if (!data.session) return
  enCurso = true
  poner({ estado: 'sincronizando' })
  try {
    do {
      repetir = false
      await subir()
      for (const t of ORDEN) await descargar(t)
    } while (repetir)
    poner({ estado: 'al-dia', pendientes: await db.cola.count() })
  } catch {
    poner({ estado: navigator.onLine ? 'error' : 'sin-conexion', pendientes: await db.cola.count() })
  } finally {
    enCurso = false
  }
}

let temporizador: ReturnType<typeof setTimeout> | undefined
export function avisarCambioLocal() {
  void db.cola.count().then((pendientes) => poner({ pendientes }))
  clearTimeout(temporizador)
  temporizador = setTimeout(() => void sincronizar(), 500)
}

let iniciado = false
export function iniciarSincronizacion() {
  if (iniciado) return
  iniciado = true
  void db.cola.count().then((pendientes) => poner({ pendientes }))
  void sincronizar()
  window.addEventListener('online', () => void sincronizar())
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void sincronizar())
  setInterval(() => void sincronizar(), 10_000)
}
