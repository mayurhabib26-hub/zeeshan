import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const base = process.env.LUNAR_TEST_URL ?? 'http://127.0.0.1:5173/'
const artifacts = process.env.LUNAR_QA_ARTIFACTS
if (artifacts) await mkdir(artifacts, { recursive: true })

const browser = await chromium.launch({ channel: process.env.LUNAR_BROWSER_CHANNEL ?? 'msedge' })
const failures = []
const routes = [
  ['/', 'Mission Overview'], ['/explorer', 'Mission Explorer'], ['/sites', 'Landing Sites'],
  ['/analysis', 'Risk Analysis'], ['/comparison', 'Site Comparison'], ['/recommendations', 'Recommendations'],
  ['/history', 'Mission History'], ['/settings', 'Settings'],
]

function captureErrors(page) {
  page.on('pageerror', error => failures.push(error.message))
  page.on('console', message => {
    const motionPreferenceNotice = message.type() === 'warning' && message.text().startsWith('You have Reduced Motion enabled on your device.')
    if (!motionPreferenceNotice && ['error', 'warning'].includes(message.type())) failures.push(message.text())
  })
}

async function navigate(page, path, heading) {
  await page.goto(`${base}#${path}`)
  await page.getByRole('heading', { name: heading, exact: true, level: 1 }).waitFor()
}

async function screenshot(page, name) {
  if (!artifacts) return
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.screenshot({ path: join(artifacts, `${name}.png`) })
}

async function verifyScrollMotion(page) {
  const smoothRoot = page.locator('html.lenis')
  await smoothRoot.waitFor()
  await page.mouse.move(790, 465)
  await page.evaluate(() => {
    const positions = []
    window.lunarWheelPositions = positions
    window.addEventListener('wheel', () => {
      function sampleFrame() {
        positions.push(window.scrollY)
        if (positions.length < 12) requestAnimationFrame(sampleFrame)
      }
      requestAnimationFrame(sampleFrame)
    }, { capture: true, once: true, passive: true })
  })
  await page.mouse.wheel(0, 240)
  await page.waitForFunction(() => window.lunarWheelPositions.length === 12)
  const positions = await page.evaluate(() => window.lunarWheelPositions)
  assert.ok(new Set(positions.filter(position => position > 0 && position < 240)).size >= 4, 'Wheel movement should ease through intermediate positions')
  await page.waitForFunction(() => window.scrollY >= 238)
  await page.waitForFunction(() => {
    const transform = getComputedStyle(document.querySelector('.scroll-progress')).transform
    return new DOMMatrixReadOnly(transform).a > 0
  })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await smoothRoot.waitFor({ state: 'detached' })
  assert.equal(await page.locator('.hero-photo').evaluate(element => getComputedStyle(element).transform), 'none')
  await page.keyboard.press('Home')
  await page.waitForFunction(() => window.scrollY === 0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await smoothRoot.waitFor()

  await page.mouse.wheel(0, 240)
  await page.waitForFunction(() => window.scrollY > 20)
  await page.evaluate(() => document.querySelector('.search-trigger').click())
  const dialog = page.getByRole('dialog', { name: 'Search workspace' })
  await dialog.waitFor()
  const backgroundPosition = await page.evaluate(() => window.scrollY)
  const results = dialog.locator('.search-results')
  await results.hover()
  await page.mouse.wheel(0, 120)
  await page.waitForFunction(() => document.querySelector('.search-results').scrollTop > 0)
  assert.equal(await page.evaluate(() => window.scrollY), backgroundPosition, 'The dialog should stop background scroll momentum')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await page.keyboard.press('Home')
  await page.waitForFunction(() => window.scrollY === 0)
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 }, reducedMotion: 'no-preference' })
  captureErrors(page)
  await navigate(page, ...routes[0])
  for (const score of [91, 55, 76]) await page.locator(`[role='meter'][aria-valuenow='${score}']`).waitFor()
  await page.locator('.candidate-score').getByText('91%', { exact: true }).waitFor()
  await verifyScrollMotion(page)
  await screenshot(page, 'overview-desktop')
  await page.getByRole('link', { name: 'Open Mission Explorer' }).click()
  await page.getByRole('heading', { name: 'Mission Explorer', level: 1 }).waitFor()
  const inspector = page.getByRole('complementary', { name: 'Site inspector' })
  await page.getByRole('button', { name: 'Inspect Site B, High Risk' }).click()
  await inspector.getByRole('heading', { name: 'Site B' }).waitFor()
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await page.getByLabel('Map magnification 1.5 times').waitFor()
  await page.getByRole('button', { name: 'Zoom out' }).click()
  await page.getByRole('button', { name: 'Reset map' }).click()
  await page.getByLabel('Map magnification 1 times').waitFor()
  await page.getByRole('button', { name: 'Map layers' }).click()
  await page.getByRole('checkbox', { name: 'Candidate sites' }).uncheck()
  assert.equal(await page.getByRole('button', { name: 'Inspect Site B, High Risk' }).count(), 0)
  await page.getByRole('checkbox', { name: 'Terrain imagery' }).uncheck()
  assert.equal(await page.getByAltText('Shackleton crater mosaic from LROC and ShadowCam').count(), 0)
  await page.getByRole('checkbox', { name: 'Terrain imagery' }).check()
  await page.getByRole('checkbox', { name: 'Coordinate grid' }).uncheck()
  await page.getByRole('checkbox', { name: 'Coordinate grid' }).check()
  await page.getByRole('checkbox', { name: 'Risk halos' }).check()
  await page.getByRole('checkbox', { name: 'Candidate sites' }).check()
  await page.getByRole('button', { name: 'Map layers' }).click()
  await inspector.getByLabel('Candidate site').selectOption('LS-03')
  await inspector.getByRole('heading', { name: 'Site C' }).waitFor()
  await screenshot(page, 'explorer-desktop')
  await inspector.getByRole('link', { name: 'View risk analysis' }).click()
  for (const tab of ['Crater risk', 'Surface slope', 'Sunlight', 'Surface obstacles']) {
    await page.getByRole('tab', { name: tab }).click()
    await page.getByRole('tabpanel').getByRole('heading', { name: tab, exact: true }).waitFor()
  }
  await page.getByLabel('Candidate site').selectOption('LS-01')
  await page.getByRole('heading', { name: 'Site A' }).waitFor()
  assert.equal(await page.locator('.recharts-surface').count(), 2)

  await page.keyboard.press('Control+k')
  await page.getByRole('searchbox', { name: 'Search sites and pages' }).fill('Site B')
  await page.getByRole('dialog').getByRole('link', { name: /Site B/ }).click()
  await inspector.getByRole('heading', { name: 'Site B' }).waitFor()
  await page.getByRole('button', { name: /Notifications/ }).click()
  await page.getByRole('button', { name: 'Mark all as read' }).click()
  await page.getByText('You’re up to date.').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'User profile' }).click()
  await page.getByRole('link', { name: 'Workspace settings' }).click()
  await page.getByRole('heading', { name: 'Settings', level: 1 }).waitFor()

  await navigate(page, ...routes[2])
  await page.getByLabel('Filter by risk').selectOption('High Risk')
  assert.equal(await page.locator('tbody tr').count(), 1)
  await page.getByLabel('Minimum safety score').selectOption('85')
  await page.getByRole('heading', { name: 'No matching sites' }).waitFor()
  await page.getByLabel('Filter by risk').selectOption('all')
  await page.getByLabel('Minimum safety score').selectOption('0')
  await page.getByLabel('Sort landing sites').selectOption('lowest')
  assert.match(await page.locator('tbody tr').first().innerText(), /Site B/)
  await page.getByRole('searchbox', { name: 'Search landing sites' }).fill('LS-03')
  assert.equal(await page.locator('tbody tr').count(), 1)
  await page.getByRole('searchbox', { name: 'Search landing sites' }).clear()

  await page.getByRole('button', { name: 'Add location', exact: true }).click()
  const dialog = page.getByRole('dialog')
  const inputs = { 'Site name': 'Polar Test Ridge', 'Latitude (°)': '-89.25', 'Longitude (°)': '42.5', 'Crater hazard index (%)': '0', 'Surface slope (°)': '0', 'Sunlight availability (%)': '100' }
  await dialog.getByRole('button', { name: 'Add location', exact: true }).click()
  assert.equal(await dialog.locator('form').evaluate(form => form.checkValidity()), false)
  for (const [label, value] of Object.entries(inputs)) await dialog.getByLabel(label, { exact: true }).fill(value)
  await dialog.getByRole('button', { name: 'Add location', exact: true }).click()
  await page.getByRole('link', { name: 'Polar Test Ridge', exact: true }).waitFor()
  await navigate(page, ...routes[5])
  await page.getByRole('heading', { name: 'Polar Test Ridge' }).waitFor()
  await page.getByLabel('100% safety score').waitFor()

  await navigate(page, ...routes[2])
  await page.getByRole('button', { name: 'Edit Polar Test Ridge' }).click()
  await dialog.getByLabel('Sunlight availability (%)').fill('50')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await dialog.waitFor({ state: 'hidden' })
  assert.match(await page.getByRole('row').filter({ hasText: 'Polar Test Ridge' }).innerText(), /90%/)
  await page.reload()
  await page.getByRole('link', { name: 'Polar Test Ridge', exact: true }).waitFor()

  await navigate(page, ...routes[6])
  for (const name of ['Smoke test analysis', 'Second smoke analysis', 'Third smoke analysis']) {
    await page.getByRole('button', { name: 'Save current analysis' }).click()
    await dialog.getByLabel('Mission name').fill(name)
    await dialog.getByRole('button', { name: 'Save analysis' }).click()
    await dialog.waitFor({ state: 'hidden' })
  }
  await page.getByRole('button', { name: 'Next page' }).click()
  await page.getByText('2 / 2').waitFor()
  await page.getByRole('button', { name: 'Previous page' }).click()
  await page.getByLabel('Filter by analysis status').selectOption('Draft')
  assert.equal(await page.locator('tbody tr').count(), 1)
  await page.getByLabel('Filter by analysis status').selectOption('all')
  await page.getByLabel('Sort mission history').selectOption('oldest')
  await page.getByRole('searchbox', { name: 'Search mission history' }).fill('Smoke test analysis')
  await page.getByRole('button', { name: 'View Smoke test analysis analysis' }).click()
  await dialog.getByText('Polar Test Ridge', { exact: true }).waitFor()
  await page.keyboard.press('Escape')

  await navigate(page, ...routes[4])
  await page.getByRole('checkbox', { name: /Site C/ }).uncheck()
  await page.getByRole('checkbox', { name: /Site B/ }).uncheck()
  await page.getByRole('heading', { name: 'Two candidates are needed' }).waitFor()
  await page.getByRole('checkbox', { name: /Polar Test Ridge/ }).check()
  await page.getByRole('heading', { name: 'Site A ranks first' }).waitFor()
  await page.getByText('Strongest', { exact: true }).first().waitFor()

  await navigate(page, ...routes[7])
  await page.getByLabel('Crater risk weight (%)').fill('0')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await page.getByText('The scoring weights must add up to 100%.').waitFor()
  await page.getByLabel('Surface slope weight (%)').fill('0')
  await page.getByLabel('Sunlight weight (%)').fill('0')
  await page.getByLabel('Additional hazard name').fill('Boulder coverage')
  await page.getByLabel('Boulder coverage weight (%)').fill('100')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await page.getByText('Settings saved', { exact: true }).waitFor()
  await navigate(page, ...routes[5])
  await page.getByRole('heading', { name: 'Polar Test Ridge' }).waitFor()
  await page.getByText('Boulder coverage', { exact: true }).waitFor()
  await navigate(page, ...routes[7])
  await page.getByRole('button', { name: 'Restore defaults' }).click()
  await page.getByRole('button', { name: 'Save settings' }).click()
  await page.getByText('Settings saved', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Reload workspace' }).click()
  await page.getByRole('heading', { name: 'Settings', level: 1 }).waitFor()
  assert.equal(await page.getByLabel('Crater risk weight (%)').inputValue(), '45')

  await navigate(page, ...routes[2])
  await page.getByRole('button', { name: 'Delete Polar Test Ridge' }).click()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await page.getByRole('link', { name: 'Polar Test Ridge', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Delete Polar Test Ridge' }).click()
  await dialog.getByRole('button', { name: 'Delete location' }).click()
  await page.getByRole('link', { name: 'Polar Test Ridge', exact: true }).waitFor({ state: 'hidden' })
  await navigate(page, ...routes[6])
  await page.getByRole('button', { name: 'View Smoke test analysis analysis' }).click()
  await dialog.getByText('Polar Test Ridge', { exact: true }).waitFor()

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  captureErrors(mobile)
  await navigate(mobile, ...routes[0])
  await screenshot(mobile, 'overview-mobile')
  await mobile.getByRole('button', { name: 'Open navigation' }).click()
  await mobile.getByRole('dialog').getByRole('link', { name: 'Mission Explorer', exact: true }).click()
  await mobile.getByRole('heading', { name: 'Mission Explorer', level: 1 }).waitFor()
  await screenshot(mobile, 'explorer-mobile')
  for (const [path, heading] of routes) {
    await navigate(mobile, path, heading)
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${heading} overflows on mobile`)
  }
  await navigate(mobile, ...routes[2])
  await mobile.getByRole('button', { name: 'Add location' }).click()
  const mobileForm = mobile.getByRole('dialog')
  assert.ok((await mobileForm.boundingBox()).width < 390)
  await mobileForm.getByRole('button', { name: 'Cancel' }).click()
  assert.deepEqual(failures, [])
  console.log('Passed all eight routes, smooth scrolling, reduced motion, mobile layout, explorer controls, CRUD, filters, scoring, charts, recommendations, notifications and history.')
} finally {
  await browser.close()
}
