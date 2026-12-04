/** "2026-12-04" -> "04/12/2026" sin pasar por Date (evita desfases de zona horaria). */
export function formatearFecha(iso: string): string {
  const [a, m, d] = iso.split('-')
  return a && m && d ? `${d}/${m}/${a}` : iso
}
