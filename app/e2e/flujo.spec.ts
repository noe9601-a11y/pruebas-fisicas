import { expect, test } from '@playwright/test'
import ExcelJS from 'exceljs'
import path from 'node:path'
import os from 'node:os'

async function excelDorsales(): Promise<string> {
  const libro = new ExcelJS.Workbook()
  const hoja = libro.addWorksheet('Listado')
  hoja.addRow(['Nº', 'Dorsal'])
  for (let i = 1; i <= 150; i++) hoja.addRow([i, 100 + i])
  hoja.addRow([151, 101]) // duplicado
  const ruta = path.join(os.tmpdir(), `dorsales-${Date.now()}.xlsx`)
  await libro.xlsx.writeFile(ruta)
  return ruta
}

test('crear convocatoria, importar dorsales y registrar marcas', async ({ page }) => {
  await page.goto('/')
  await page.getByPlaceholder(/Nombre/).fill('1ª convocatoria 2027')
  await page.getByRole('button', { name: 'Crear' }).click()
  await expect(page.getByRole('heading', { name: '1ª convocatoria 2027' })).toBeVisible()
  for (const p of ['Abdominales', 'Flexiones', 'CVA', '6k']) await expect(page.getByText(p, { exact: true })).toBeVisible()

  await page.locator('input[type=file]').setInputFiles(await excelDorsales())
  await expect(page.getByText('150 dorsales importados')).toBeVisible()
  await expect(page.getByText('Fila 152: dorsal 101 repetido')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Participantes (150)' })).toBeVisible()
  await page.screenshot({ path: 'e2e/capturas/convocatoria.png', fullPage: false })

  // Abdominales (repeticiones) con el teclado táctil
  await page.getByRole('link', { name: /Abdominales/ }).click()
  const tecla = (t: string) => page.locator('.teclado').getByRole('button', { name: t, exact: true }).click()
  await tecla('1'); await tecla('0'); await tecla('5')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await tecla('4'); await tecla('2')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('✔ Dorsal 105: 42')).toBeVisible()
  await expect(page.getByText('1 / 150 registrados')).toBeVisible()

  // Dorsal inexistente
  await page.keyboard.type('999'); await page.keyboard.press('Enter')
  await expect(page.getByText('El dorsal 999 no está en esta convocatoria')).toBeVisible()
  await page.keyboard.press('Escape')

  // Repetir dorsal avisa y sustituye
  await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace')
  await page.keyboard.type('105'); await page.keyboard.press('Enter')
  await expect(page.getByText('Ya tiene marca: 42. Se sustituirá.')).toBeVisible()
  await page.keyboard.type('45'); await page.keyboard.press('Enter')
  await expect(page.getByText('1 / 150 registrados')).toBeVisible()
  await page.screenshot({ path: 'e2e/capturas/registro-reps.png' })

  // 6k (tiempo)
  await page.getByRole('link', { name: '‹ Convocatoria' }).click()
  await page.getByRole('link', { name: /6k/ }).click()
  await expect(page.getByRole('heading', { name: '6k' })).toBeVisible()
  await page.keyboard.type('110'); await page.keyboard.press('Enter')
  await expect(page.locator('.teclado').getByRole('button', { name: ':' })).toBeVisible()
  await page.keyboard.type('24:75'); await page.keyboard.press('Enter')
  await expect(page.getByText('Los segundos deben ser menores de 60')).toBeVisible()
  for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace')
  await page.keyboard.type('24:30,5'); await page.keyboard.press('Enter')
  await expect(page.getByText('✔ Dorsal 110: 24:30,50')).toBeVisible()
  await page.keyboard.type('11')
  await page.screenshot({ path: 'e2e/capturas/registro-tiempo.png' })

  // Tabla de resultados
  await page.getByRole('link', { name: '‹ Convocatoria' }).click()
  const fila105 = page.locator('tr', { has: page.locator('td.dorsal', { hasText: /^105$/ }) })
  await expect(fila105).toContainText('45')
  const fila110 = page.locator('tr', { has: page.locator('td.dorsal', { hasText: /^110$/ }) })
  await expect(fila110).toContainText('24:30,50')

  // Los datos persisten al recargar
  await page.reload()
  await expect(fila105).toContainText('45')
})
