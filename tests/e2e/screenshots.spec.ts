import { test } from '@playwright/test'

// Captures README screenshots from the running application. Run with CAPTURE_SCREENSHOTS=1.
const OUT = '../../screenshots'
test.skip(!process.env.CAPTURE_SCREENSHOTS, 'screenshot capture only on demand')

test('capture screenshots', async ({ page }) => {
  await page.goto('/')
  await page.waitForSelector('[data-testid^="scenario-"]')
  await page.screenshot({ path: `${OUT}/01-home-demo-scenarios.png`, fullPage: true })

  await page.getByTestId('scenario-northwind-logistics').getByRole('button').click()
  await page.getByTestId('dashboard').waitFor()
  await page.mouse.move(0, 0)
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}/02-executive-dashboard.png`, fullPage: true })
  const base = page.url()
  const shots: [string, string][] = [['opportunities', '03-opportunities'], ['roi', '04-roi-scenarios'], ['roadmap', '05-roadmap'], ['governance', '06-governance'], ['report', '07-report-approval']]
  for (const [path, name] of shots) {
    await page.goto(`${base}/${path}`)
    await page.waitForTimeout(800)
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true })
  }

  await page.goto('/assessment/new')
  await page.getByLabel('Company name').fill('Example Manufacturing (fictional)')
  await page.getByLabel('Industry').fill('Manufacturing')
  await page.getByLabel('Number of employees').fill('250')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('Finance').check()
  await page.getByLabel('Default fully-loaded hourly employee cost').fill('45')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('Process name').fill('Supplier invoice entry')
  await page.locator('#p0-dept').selectOption('finance')
  await page.locator('#p0-cat').selectOption('document_processing')
  await page.getByLabel('Monthly transactions').fill('1500')
  await page.getByLabel('Avg. minutes per transaction').fill('7')
  await page.screenshot({ path: `${OUT}/08-assessment-wizard.png`, fullPage: true })

  await page.goto('/roi-calculator')
  await page.getByRole('button', { name: 'Calculate' }).click()
  await page.getByTestId('roi-calc-result').waitFor()
  await page.screenshot({ path: `${OUT}/09-roi-calculator.png`, fullPage: true })

  const load = await page.request.post('/api/demo/scenarios/maple-health-clinics/load')
  const { analysis_id } = await load.json()
  await page.goto(`/analyses/${analysis_id}`)
  await page.getByTestId('dashboard').waitFor()
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}/10-dashboard-maple-health.png`, fullPage: true })
})
