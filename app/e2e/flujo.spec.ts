import { expect, test, type Page } from '@playwright/test'
import ExcelJS from 'exceljs'

const USUARIO = process.env.E2E_USER
const CLAVE = process.env.E2E_PASS

async function entrar(page: Page) {
  await page.goto('/')
  await page.getByPlaceholder('Usuario').fill(USUARIO!)
  await page.getByPlaceholder('Contraseña').fill(CLAVE!)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Nueva convocatoria' })).toBeVisible()
}

async function borrarConvocatoriaActual(page: Page) {
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: /Borrar convocatoria/ }).click()
  await expect(page.getByRole('heading', { name: 'Nueva convocatoria' })).toBeVisible()
}

test.skip(!USUARIO || !CLAVE, 'Define E2E_USER y E2E_PASS para ejecutar los tests de navegador')

const tecla = (page: Page, t: string) => page.locator('.teclado').getByRole('button', { name: t, exact: true }).click()

async function leerDescarga(page: Page, boton: string) {
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: boton }).click()])
  const libro = new ExcelJS.Workbook()
  await libro.xlsx.readFile(await descarga.path())
  return { libro, nombre: descarga.suggestedFilename() }
}

const EPOCA_EXCEL = Date.UTC(1899, 11, 30)

/** Filas de una hoja; las celdas con formato de hora (que ExcelJS lee como fecha) se devuelven en segundos. */
const filas = (hoja: ExcelJS.Worksheet) => {
  const r: unknown[][] = []
  hoja.eachRow((f) =>
    r.push(
      (f.values as unknown[]).slice(1).map((v) => (v instanceof Date ? Math.round((v.getTime() - EPOCA_EXCEL) / 10) / 100 : v)),
    ),
  )
  return r
}

test('registrar marcas por dorsal sin lista previa y descargar resultados', async ({ page }) => {
  await entrar(page)
  await page.getByPlaceholder(/Nombre/).fill('1ª convocatoria 2027')
  await page.getByRole('button', { name: 'Crear' }).click()
  await expect(page.getByRole('heading', { name: '1ª convocatoria 2027' })).toBeVisible()
  for (const p of ['Abdominales', 'Flexiones', 'CVA', '6k']) await expect(page.getByText(p, { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: /Todo/ })).toBeDisabled() // aún sin marcas

  // Abdominales con el teclado táctil, dorsal cualquiera (sin lista previa)
  await page.getByRole('link', { name: /Abdominales/ }).click()
  await tecla(page, '2'); await tecla(page, '0'); await tecla(page, '5')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await tecla(page, '4'); await tecla(page, '2')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('✔ Dorsal 205: 42')).toBeVisible()
  await expect(page.getByText('1 registrados')).toBeVisible()

  // Dorsal 0 no vale
  await page.keyboard.type('0'); await page.keyboard.press('Enter')
  await expect(page.getByText('Introduce un dorsal')).toBeVisible()
  await page.keyboard.press('Escape')

  // Repetir dorsal avisa y sustituye
  await page.keyboard.type('205'); await page.keyboard.press('Enter')
  await expect(page.getByText('Ya tiene marca: 42. Se sustituirá.')).toBeVisible()
  await page.keyboard.type('45'); await page.keyboard.press('Enter')
  await expect(page.getByText('1 registrados')).toBeVisible()

  // Otro dorsal en abdominales
  await page.keyboard.type('7'); await page.keyboard.press('Enter')
  await page.keyboard.type('50'); await page.keyboard.press('Enter')
  await expect(page.getByText('2 registrados')).toBeVisible()

  // 6k (tiempo)
  await page.getByRole('link', { name: '‹ Convocatoria' }).click()
  await page.getByRole('link', { name: /6k/ }).click()
  await expect(page.getByRole('heading', { name: '6k' })).toBeVisible()
  await page.keyboard.type('205'); await page.keyboard.press('Enter')
  await page.keyboard.type('24:75'); await page.keyboard.press('Enter')
  await expect(page.getByText('Los segundos deben ser menores de 60')).toBeVisible()
  for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace')
  await page.keyboard.type('24:30,5'); await page.keyboard.press('Enter')
  await expect(page.getByText('✔ Dorsal 205: 24:30,50')).toBeVisible()

  // Resultados: solo dorsales con marcas, ordenados
  await page.getByRole('link', { name: '‹ Convocatoria' }).click()
  await expect(page.getByRole('heading', { name: 'Resultados (2 dorsales)' })).toBeVisible()
  const fila205 = page.locator('tr', { has: page.locator('td.dorsal', { hasText: /^205$/ }) })
  await expect(fila205).toContainText('45')
  await expect(fila205).toContainText('24:30,50')
  await page.screenshot({ path: 'e2e/capturas/convocatoria.png' })

  // Descarga total
  const total = await leerDescarga(page, /Todo/)
  expect(total.nombre).toBe('1ª_convocatoria_2027_total.xlsx')
  expect(total.libro.worksheets.map((h) => h.name)).toEqual(['Total', 'Abdominales', 'Flexiones', 'CVA', '6k'])
  expect(filas(total.libro.getWorksheet('Total')!)).toEqual([
    ['Dorsal', 'Abdominales', 'Flexiones', 'CVA', '6k'],
    [7, 50, undefined, undefined, undefined],
    [205, 45, undefined, undefined, 1470.5],
  ])
  expect(total.libro.getWorksheet('Total')!.getCell('E3').numFmt).toBe('[h]:mm:ss.00')

  // Descarga de una prueba
  const prueba = await leerDescarga(page, '⬇ Abdominales')
  expect(prueba.nombre).toBe('1ª_convocatoria_2027_Abdominales.xlsx')
  expect(filas(prueba.libro.worksheets[0])).toEqual([['Dorsal', 'Abdominales'], [7, 50], [205, 45]])
  await expect(page.getByRole('button', { name: '⬇ Flexiones' })).toBeDisabled() // sin marcas

  // Persisten al recargar
  await page.reload()
  await expect(fila205).toContainText('45')

  await borrarConvocatoriaActual(page) // no dejar datos de prueba en la nube
})

test('dos tablets comparten la convocatoria y una marca más reciente sustituye a la anterior', async ({ browser }) => {
  const NOMBRE = `Sincronización ${Date.now()}`
  const tabA = await (await browser.newContext()).newPage()
  const tabB = await (await browser.newContext()).newPage()
  await entrar(tabA)
  await entrar(tabB)

  await tabA.getByPlaceholder(/Nombre/).fill(NOMBRE)
  await tabA.getByRole('button', { name: 'Crear' }).click()
  await tabA.getByRole('link', { name: /Abdominales/ }).click()
  await expect(tabA.getByRole('heading', { name: 'Abdominales' })).toBeVisible()
  await tabA.keyboard.type('11'); await tabA.keyboard.press('Enter')
  await expect(tabA.getByText('Repeticiones')).toBeVisible()
  await tabA.keyboard.type('30'); await tabA.keyboard.press('Enter')
  await expect(tabA.getByText('✔ Dorsal 11: 30')).toBeVisible()

  // B ve la convocatoria y la marca de A (sincronización cada pocos segundos)
  await expect(tabB.getByRole('link', { name: NOMBRE })).toBeVisible({ timeout: 30_000 })
  await tabB.getByRole('link', { name: NOMBRE }).click()
  await tabB.getByRole('link', { name: /Abdominales/ }).click()
  await expect(tabB.getByRole('heading', { name: 'Abdominales' })).toBeVisible()
  await expect(tabB.getByText('1 registrados')).toBeVisible({ timeout: 30_000 })

  // B registra el mismo dorsal más tarde: A acaba con el valor de B y recibe aviso
  await tabB.keyboard.type('11'); await tabB.keyboard.press('Enter')
  await expect(tabB.getByText('Repeticiones')).toBeVisible()
  await tabB.keyboard.type('35'); await tabB.keyboard.press('Enter')
  await expect(tabB.getByText('✔ Dorsal 11: 35')).toBeVisible()
  await expect(tabA.getByText(/otra tablet registró una marca más reciente/)).toBeVisible({ timeout: 30_000 })
  await expect(tabA.getByRole('listitem').filter({ hasText: /^11\s*35/ })).toBeVisible()

  // Limpieza
  await tabA.getByRole('link', { name: '‹ Convocatoria' }).click()
  await borrarConvocatoriaActual(tabA)
  await expect(tabB.getByRole('link', { name: NOMBRE })).toHaveCount(0, { timeout: 30_000 })
})
