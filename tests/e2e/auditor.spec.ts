import { expect, test } from '@playwright/test'

test.describe('demo mode', () => {
  test('home shows demo banner and three fictional scenarios', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('demo-banner')).toContainText('deterministic rule-based engine')
    await expect(page.locator('[data-testid^="scenario-"]')).toHaveCount(3)
    await expect(page.getByText('Fictional', { exact: true })).toHaveCount(3)
  })

  test('running a demo scenario renders dashboard, opportunities, ROI, roadmap, governance and report', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('scenario-northwind-logistics').getByRole('button', { name: 'Run demo analysis' }).click()
    await expect(page.getByTestId('dashboard')).toBeVisible()
    await expect(page.getByTestId('company-name')).toHaveText('Northwind Freight & Logistics (fictional)')
    await expect(page.getByTestId('engine-label')).toContainText('Deterministic')
    await expect(page.getByTestId('kpi-processes')).toContainText('8')
    await expect(page.getByTestId('kpi-readiness')).toContainText('/100')
    await expect(page.locator('.recharts-surface').first()).toBeVisible()

    await page.getByRole('link', { name: 'Opportunities' }).click()
    await expect(page.getByTestId('opportunity-card')).toHaveCount(8)
    await expect(page.getByText('Human oversight').first()).toBeVisible()

    await page.getByRole('link', { name: 'ROI scenarios' }).click()
    await expect(page.getByTestId('roi-table')).toContainText('Payback period')
    await expect(page.getByTestId('roi-table')).toContainText('Annual cash savings')

    await page.getByRole('link', { name: 'Roadmap' }).click()
    await expect(page.getByTestId('roadmap')).toContainText('Quick wins')
    await expect(page.getByTestId('roadmap')).toContainText('Long-term transformation')

    await page.getByRole('link', { name: 'Governance & risk' }).click()
    await expect(page.getByTestId('governance')).toContainText('AI hallucination risks')
    await expect(page.getByTestId('governance')).toContainText('Vendor dependency')

    await page.getByRole('link', { name: 'Report & actions' }).click()
    await expect(page.getByTestId('report-md')).toContainText('# AI Business Transformation Audit')
  })
})

test('multi-step assessment validates input and produces an analysis', async ({ page }) => {
  await page.goto('/assessment/new')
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
})

test('consequential action requires approval by a different person', async ({ page, request }) => {
  const load = await request.post('/api/demo/scenarios/brightcart-retail/load')
  const { analysis_id } = await load.json()
  await page.goto(`/analyses/${analysis_id}/report`)
  await page.getByLabel('Requested by').fill('analyst@example.com')
  await page.getByRole('button', { name: 'Request approval' }).click()
  await expect(page.getByTestId('approval-created')).toContainText('pending')

  await page.goto('/approvals')
  await page.getByLabel('Acting approver').fill('analyst@example.com')
  await page.getByRole('row', { name: /analyst@example.com.*pending/ }).first().getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByRole('alert')).toContainText('Segregation of duties')

  await page.getByLabel('Acting approver').fill('manager@example.com')
  await page.getByRole('row', { name: /analyst@example.com.*pending/ }).first().getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByTestId('approval-status').first()).toHaveText('approved')
})

test('ROI calculator handles errors and computes scenarios', async ({ page }) => {
  await page.goto('/roi-calculator')
  await page.getByLabel('Hourly cost (USD)').fill('-10')
  await page.getByRole('button', { name: 'Calculate' }).click()
  await expect(page.getByRole('alert')).toContainText('hourly_cost')
  await page.getByLabel('Hourly cost (USD)').fill('40')
  await page.getByRole('button', { name: 'Calculate' }).click()
  await expect(page.getByTestId('roi-calc-result')).toContainText('Payback')
  // 1000 tx x 6 min = 100 h; expected: x0.6 rate x0.8 adoption = 48 h
  await expect(page.getByTestId('roi-calc-result')).toContainText('48.0')
})

test('unknown analysis shows an error instead of crashing', async ({ page }) => {
  await page.goto('/analyses/does-not-exist')
  await expect(page.getByRole('alert')).toContainText('Analysis not found')
})
