import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const PAGES = ['Overview', 'Business Assessment', 'Automation Opportunities', 'ROI Calculator', 'Transformation Roadmap', 'Risk Assessment', 'Reports', 'Settings']
const REPORT_SECTIONS = ['Executive summary', 'Business assessment', 'Automation opportunities', 'Financial projections', 'Risk assessment', 'Recommended technology stack', 'Transformation roadmap', 'Assumptions and limitations']

const nav = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true })

async function loadScenario(page: Page, key: string) {
  await page.goto('/')
  await page.getByTestId(`scenario-${key}`).getByRole('button', { name: 'Run demo analysis' }).click()
  await expect(page.getByTestId('dashboard')).toBeVisible()
}

test('overview: demo banner, sidebar with exactly the 8 pages, and the 3 fictional scenarios', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('demo-banner')).toContainText('deterministic rule-based engine')
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(PAGES)
  await expect(page.locator('[data-testid^="scenario-"]')).toHaveCount(3)
  await expect(page.getByTestId('scenario-ecommerce')).toContainText('E-commerce')
  await expect(page.getByTestId('scenario-professional-services')).toContainText('Professional services')
  await expect(page.getByTestId('scenario-manufacturing')).toContainText('Manufacturing')
  for (const key of ['ecommerce', 'professional-services', 'manufacturing']) await expect(page.getByTestId(`scenario-${key}`)).toContainText('(fictional)')
})

test('pages without an active analysis show an empty state with working calls to action', async ({ page }) => {
  for (const path of ['/opportunities', '/roadmap', '/risk', '/reports']) {
    await page.goto(path)
    await expect(page.getByTestId('empty-state')).toContainText('No analysis selected')
  }
  await page.getByRole('link', { name: 'Load a demo scenario' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('[data-testid^="scenario-"]')).toHaveCount(3)
})

test('manufacturing demo: dashboard has every required widget and all pages render the active analysis', async ({ page }) => {
  await loadScenario(page, 'manufacturing')
  await expect(page.getByTestId('company-name')).toHaveText('Ridgeline Precision Components (fictional)')
  await expect(page.getByTestId('engine-label')).toContainText('Deterministic')
  for (const id of ['kpi-readiness', 'kpi-processes', 'kpi-opportunities', 'kpi-value', 'kpi-cash', 'kpi-impl', 'kpi-net', 'kpi-payback', 'kpi-roi', 'kpi-gov']) {
    await expect(page.getByTestId(id)).toBeVisible()
  }
  await expect(page.getByTestId('kpi-processes')).toContainText('9')
  for (const t of ['Department automation potential', 'Risk distribution', 'Opportunity prioritisation matrix', 'Before vs. after', 'Scenario comparison']) {
    await expect(page.getByRole('heading', { name: t })).toBeVisible()
  }
  await expect(page.locator('.recharts-wrapper')).toHaveCount(5)

  // active analysis survives a reload
  await page.reload()
  await expect(page.getByTestId('company-name')).toHaveText('Ridgeline Precision Components (fictional)')

  await nav(page, 'Business Assessment').click()
  await expect(page.getByTestId('process-table').locator('tbody tr')).toHaveCount(9)
  await nav(page, 'Automation Opportunities').click()
  await expect(page.getByTestId('opportunity-card')).toHaveCount(9)
  await expect(page.getByTestId('ai-review-empty')).toBeVisible()
  await nav(page, 'ROI Calculator').click()
  await expect(page.getByTestId('roi-table')).toContainText('Payback period')
  await nav(page, 'Transformation Roadmap').click()
  await expect(page.getByTestId('roadmap')).toContainText('Quick wins')
  await expect(page.getByTestId('tech-stack')).toContainText('n8n')
  await nav(page, 'Risk Assessment').click()
  await expect(page.getByTestId('governance')).toContainText('AI hallucination risks')
  await expect(page.getByTestId('opportunity-risks').locator('tbody tr')).toHaveCount(9)
  await nav(page, 'Reports').click()
  await expect(page.getByTestId('report-sections').locator('li')).toHaveText(REPORT_SECTIONS)
})

test('theme toggle switches to dark mode and the choice persists across reloads', async ({ page }) => {
  await page.goto('/')
  const html = page.locator('html')
  await expect(html).not.toHaveClass(/dark/)
  await page.getByTestId('theme-toggle').click()
  await expect(html).toHaveClass(/dark/)
  const bg = await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(bg).toBe('rgb(11, 18, 34)') // dark slate page background
  await page.reload()
  await expect(html).toHaveClass(/dark/)
  await nav(page, 'Settings').click()
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await page.getByRole('radio', { name: 'Light' }).check()
  await expect(html).not.toHaveClass(/dark/)
  await page.reload()
  await expect(html).not.toHaveClass(/dark/)
})

test('reports: PDF and CSV download with all eight sections', async ({ page }) => {
  await loadScenario(page, 'professional-services')
  await nav(page, 'Reports').click()

  const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByTestId('download-pdf').click()])
  expect(pdf.suggestedFilename()).toMatch(/^ai-audit-harborview-advisory-group-fictional-[0-9a-f]{8}\.pdf$/)
  const pdfBytes = readFileSync((await pdf.path())!)
  expect(pdfBytes.subarray(0, 5).toString()).toBe('%PDF-')
  expect(pdfBytes.length).toBeGreaterThan(10_000)
  await expect(page.getByTestId('download-status')).toContainText('.pdf')

  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByTestId('download-csv').click()])
  expect(csv.suggestedFilename()).toMatch(/\.csv$/)
  const text = readFileSync((await csv.path())!, 'utf8').replace(/^\uFEFF/, '')
  expect(text.split('\n')[0].trim()).toBe('section,subject,field,value')
  const sections = new Set(text.split('\n').slice(1).filter(Boolean).map((l) => l.split(',')[0]))
  for (const s of REPORT_SECTIONS) expect(sections.has(s)).toBe(true)
  expect(text).toContain('Harborview Advisory Group (fictional)')

  await page.getByTestId('toggle-preview').click()
  await expect(page.getByTestId('report-preview')).toContainText('# AI Business Transformation Audit')
})

test('AI review UI: simulated suggestions can be approved and rejected without changing deterministic totals', async ({ page }) => {
  await page.goto('/settings')
  await page.getByTestId('simulate-ai-toggle').check()
  await page.getByLabel('Reviewer name').fill('cfo@example.com')
  await loadScenario(page, 'ecommerce')
  await expect(page.getByTestId('engine-label')).toContainText('SIMULATED')
  const netBefore = await page.getByTestId('kpi-net').textContent()

  await nav(page, 'Automation Opportunities').click()
  const rows = page.getByTestId('ai-review-row')
  await expect(rows).toHaveCount(6)
  await expect(page.getByTestId('ai-review-status')).toHaveText(Array(6).fill('Pending review'))
  await rows.nth(0).getByRole('button', { name: 'Approve' }).click()
  await expect(rows.nth(0).getByTestId('ai-review-status')).toHaveText('Approved')
  await expect(rows.nth(0)).toContainText('by cfo@example.com')
  await rows.nth(1).getByRole('button', { name: 'Reject' }).click()
  await expect(rows.nth(1).getByTestId('ai-review-status')).toHaveText('Rejected')
  await expect(rows.nth(0).getByRole('button')).toHaveCount(0)

  await page.reload()
  await expect(page.getByTestId('ai-review-row').nth(0).getByTestId('ai-review-status')).toHaveText('Approved')
  await nav(page, 'Overview').click()
  await expect(page.getByTestId('kpi-net')).toHaveText(netBefore!)
})

test('AI review: re-run an analysis with simulated suggestions from the empty review panel', async ({ page }) => {
  await loadScenario(page, 'manufacturing')
  await nav(page, 'Automation Opportunities').click()
  await page.getByTestId('rerun-simulated').click()
  await expect(page.getByTestId('ai-review-row')).toHaveCount(9)
  await page.getByRole('button', { name: 'Approve' }).first().click()
  await expect(page.getByRole('alert')).toContainText('Enter your name as reviewer')
})

test('email report request needs approval by a different person; the app never sends it', async ({ page }) => {
  await loadScenario(page, 'ecommerce')
  await nav(page, 'Reports').click()
  await expect(page.getByTestId('approvals-empty')).toBeVisible()
  await expect(page.getByTestId('request-email')).toBeDisabled()
  await page.getByLabel('Email recipient').fill('cfo@example.com')
  await page.getByTestId('request-email').click()
  const table = page.getByTestId('approvals-table')
  await expect(table).toContainText('Email report')
  await expect(table).toContainText('to cfo@example.com')

  await page.getByLabel('Approver').fill('analyst@example.com')
  await table.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByRole('alert')).toContainText('Segregation of duties')
  await page.getByLabel('Approver').fill('manager@example.com')
  await table.getByRole('button', { name: 'Approve' }).click()
  await expect(table).toContainText('approved')
  await expect(table).toContainText('never sends email itself')
})

test('business assessment wizard validates input and produces an analysis', async ({ page }) => {
  await page.goto('/assessment')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('alert')).toContainText('Company name must be at least 2 characters')
  await page.getByLabel('Company name').fill('E2E Test Manufacturing')
  await page.getByLabel('Industry').fill('Manufacturing')
  await page.getByLabel('Number of employees').fill('250')
  await page.getByRole('button', { name: 'Next' }).click()

  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('alert')).toContainText('Select at least one department')
  await page.getByLabel('Finance').check()
  await page.getByLabel('Operations').check()
  await page.getByLabel('Existing software systems').fill('SAP, Excel')
  await page.getByLabel('Default fully-loaded hourly employee cost').fill('45')
  await page.getByRole('button', { name: 'Next' }).click()

  await page.getByLabel('Process name').fill('Supplier invoice entry')
  await page.locator('#p0-dept').selectOption('finance')
  await page.locator('#p0-cat').selectOption('document_processing')
  await page.getByLabel('Monthly transactions').fill('-5')
  await page.getByLabel('Avg. minutes per transaction').fill('7')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('alert')).toContainText('monthly volume must be 0 or more')
  await page.getByLabel('Monthly transactions').fill('1500')
  await page.getByRole('button', { name: '+ Add process' }).click()
  await page.locator('#p1-name').fill('Weekly production report')
  await page.locator('#p1-dept').selectOption('operations')
  await page.locator('#p1-cat').selectOption('reporting')
  await page.locator('#p1-vol').fill('4')
  await page.locator('#p1-min').fill('300')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('SOX').check()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByTestId('review')).toContainText('E2E Test Manufacturing')
  await page.getByRole('button', { name: 'Run analysis' }).click()

  await expect(page.getByTestId('company-name')).toHaveText('E2E Test Manufacturing')
  await expect(page.getByTestId('kpi-processes')).toContainText('2')
  await expect(page.getByTestId('active-analysis').locator('option:checked')).toHaveText('E2E Test Manufacturing')
})

test('ROI calculator: validation error, then deterministic scenarios', async ({ page }) => {
  await page.goto('/roi')
  await page.getByRole('tab', { name: 'Single-process calculator' }).click()
  await expect(page.getByTestId('roi-calc-empty')).toBeVisible()
  await page.getByLabel('Hourly cost (USD)').fill('-10')
  await page.getByRole('button', { name: 'Calculate' }).click()
  await expect(page.getByRole('alert')).toContainText('hourly_cost')
  await page.getByLabel('Hourly cost (USD)').fill('40')
  await page.getByRole('button', { name: 'Calculate' }).click()
  // 1000 tx x 6 min = 100 h; expected: x0.6 rate x0.8 adoption = 48 h
  await expect(page.getByTestId('roi-calc-result')).toContainText('48.0')
  await page.getByRole('tab', { name: 'Formulas & assumptions' }).click()
  await expect(page.getByText('Annual productivity value').first()).toBeVisible()
})

test('settings show configuration status without revealing secrets', async ({ page }) => {
  await page.goto('/settings')
  await expect(page.getByTestId('settings-mode')).toHaveText('demo')
  await expect(page.getByTestId('ai-key-status')).toHaveText(/Present|Not set/)
  await expect(page.getByTestId('admin-key-status')).toHaveText(/Present|Not set/)
  await page.getByTestId('theme-setting').getByRole('radio', { name: 'Dark' }).check()
  await page.getByTestId('reset-preferences').click()
  await expect(page.getByRole('status')).toContainText('Local preferences reset')
  await expect(page.locator('html')).not.toHaveClass(/dark/)
})

test('deep link to a missing analysis shows a notice instead of crashing', async ({ page }) => {
  await page.goto('/analyses/does-not-exist')
  await expect(page.getByTestId('notice')).toContainText('was not found')
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect(page.getByTestId('notice')).toHaveCount(0)
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test('sidebar collapses into a menu and pages fit the screen', async ({ page }) => {
    await loadScenario(page, 'ecommerce')
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden()
    await page.getByTestId('menu-button').click()
    await expect(page.getByTestId('mobile-sidebar')).toBeVisible()
    await page.getByTestId('mobile-sidebar').getByRole('link', { name: 'Reports' }).click()
    await expect(page.getByTestId('mobile-sidebar')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Reports', exact: true })).toBeVisible()
    for (const path of ['/', '/assessment', '/opportunities', '/roi', '/roadmap', '/risk', '/reports', '/settings']) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0)
    }
  })
})
