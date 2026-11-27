import { test, type Page } from '@playwright/test'

// Captures README screenshots from the running application. Run with CAPTURE_SCREENSHOTS=1 (npm run screenshots).
const OUT = '../../screenshots'
test.skip(!process.env.CAPTURE_SCREENSHOTS, 'screenshot capture only on demand')

const go = async (page: Page, name: string) => {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click()
  await page.waitForLoadState('networkidle')
  await page.mouse.move(0, 0)
  await page.waitForTimeout(600)
}
const shot = (page: Page, file: string, fullPage = true) => page.screenshot({ path: `${OUT}/${file}.png`, fullPage })

async function load(page: Page, key: string) {
  await page.goto('/')
  await page.getByTestId(`scenario-${key}`).getByRole('button', { name: 'Run demo analysis' }).click()
  await page.getByTestId('dashboard').waitFor()
  await page.mouse.move(0, 0)
  await page.waitForTimeout(800)
}

test('capture desktop screenshots (light + dark)', async ({ page }) => {
  await page.goto('/')
  await page.waitForSelector('[data-testid^="scenario-"]')
  await shot(page, '00-overview-empty-state')

  // E-commerce with simulated AI suggestions for the review screenshots
  await page.goto('/settings')
  await page.getByTestId('simulate-ai-toggle').check()
  await page.getByLabel('Reviewer name').fill('cfo@example.com')
  await load(page, 'ecommerce')
  await go(page, 'Automation Opportunities')
  const rows = page.getByTestId('ai-review-row')
  await rows.nth(0).getByRole('button', { name: 'Approve' }).click()
  await rows.nth(0).getByText('Approved').waitFor()
  await rows.nth(2).getByRole('button', { name: 'Reject' }).click()
  await rows.nth(2).getByText('Rejected').waitFor()
  await page.mouse.move(0, 0)
  await shot(page, '03-automation-opportunities-ai-review')

  // Manufacturing, deterministic only
  await page.goto('/settings')
  await page.getByTestId('simulate-ai-toggle').uncheck()
  await load(page, 'manufacturing')
  await shot(page, '01-overview-dashboard')
  await go(page, 'Business Assessment'); await shot(page, '02-business-assessment')
  await go(page, 'ROI Calculator'); await shot(page, '04-roi-calculator')
  await go(page, 'Transformation Roadmap'); await shot(page, '05-transformation-roadmap')
  await go(page, 'Risk Assessment'); await shot(page, '06-risk-assessment')
  await go(page, 'Reports')
  await page.getByLabel('Email recipient').fill('cfo@example.com')
  await page.getByTestId('request-email').click()
  await page.getByTestId('approvals-table').waitFor()
  await page.getByTestId('request-n8n').click()
  await page.getByTestId('approvals-table').getByRole('button', { name: 'Approve' }).first().click()
  await page.getByTestId('approvals-table').getByText('approved').waitFor()
  await page.mouse.move(0, 0)
  await shot(page, '07-reports')
  await go(page, 'Settings'); await shot(page, '08-settings')

  // Dark mode
  await page.getByTestId('theme-toggle').click()
  await go(page, 'Overview'); await shot(page, '09-overview-dashboard-dark')
  await go(page, 'Settings'); await shot(page, '10-settings-dark')
})

test('capture AI review in dark mode', async ({ page }) => {
  await page.goto('/settings')
  await page.getByRole('radio', { name: 'Dark' }).check()
  await page.getByTestId('simulate-ai-toggle').check()
  await page.getByLabel('Reviewer name').fill('cfo@example.com')
  await load(page, 'professional-services')
  await go(page, 'Automation Opportunities')
  await page.getByTestId('ai-review-row').nth(1).getByRole('button', { name: 'Approve' }).click()
  await page.getByTestId('ai-review-row').nth(1).getByText('Approved').waitFor()
  await page.mouse.move(0, 0)
  await shot(page, '11-automation-opportunities-ai-review-dark')
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  test('capture mobile screenshots', async ({ page }) => {
    await load(page, 'professional-services')
    await shot(page, '12-mobile-overview', false)
    await page.getByTestId('menu-button').click()
    await page.getByTestId('mobile-sidebar').waitFor()
    await shot(page, '13-mobile-navigation', false)
    await page.getByTestId('mobile-sidebar').getByRole('link', { name: 'Reports' }).click()
    await page.getByTestId('theme-toggle').click()
    await page.waitForTimeout(500)
    await shot(page, '14-mobile-reports-dark', false)
  })
})
