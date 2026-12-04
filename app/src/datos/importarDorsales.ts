import { extraerDorsales } from '../dominio/dorsales'
import { leerFilasExcel } from './importarExcel'
import { anadirDorsales } from './repositorio'

export async function importarDesdeExcel(convocatoriaId: string, archivo: File) {
  const { dorsales, avisos } = extraerDorsales(await leerFilasExcel(archivo))
  const nuevos = await anadirDorsales(convocatoriaId, dorsales)
  const yaEstaban = dorsales.length - nuevos
  let texto = `${nuevos} dorsales importados`
  if (yaEstaban) texto += ` (${yaEstaban} ya estaban)`
  return { texto, avisos }
}
