import { selectBirthTime } from './birth-time'
import { test, expect } from './session'

test('submits the chart form to the calendar backend and shows the valid birth window', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Lập lá số' })).toBeVisible()
  await expect(page.locator('.chart-center')).toHaveText('')
  await page.getByLabel('Họ tên').fill('Khách kiểm thử')
  await page.getByLabel('Năm xem').fill('2026')
  await page.getByLabel('Ngày sinh', { exact: true }).fill('2023-03-22')
  await selectBirthTime(page, '23:30')
  const request = page.waitForRequest('**/api/v1/calendar/lookup')
  await page.getByRole('button', { name: 'Lập lá số', exact: true }).click()
  expect((await request).postDataJSON()).toEqual({ date: '2023-03-22', time: '23:30' })
  await expect(page.locator('.chart-center')).toContainText('1/2/2023 (nhuận)')
  await expect(page.locator('.chart-center')).toContainText('Khách kiểm thử')
  await expect(page.locator('.chart-center')).toContainText('2026')
  await expect(page.locator('.chart-center')).toContainText('Giáp Tý · 23:00–24:00')
  await expect(page.locator('.selected-branch')).toContainText('Tý')
  await expect(page.locator('.branch-chart')).not.toContainText(/7\.68|Nguyễn Văn A|Tuần|Triệt|Tử Vi/i)
})

test('converts the selected leap lunar month back to Gregorian', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Loại lịch').selectOption('lunar')
  await page.getByLabel('Năm', { exact: true }).fill('2023')
  await page.getByRole('combobox', { name: 'Tháng', exact: true }).selectOption('2')
  await page.getByRole('combobox', { name: 'Ngày', exact: true }).selectOption('1')
  await page.getByLabel('Tháng nhuận', { exact: true }).check()
  await page.getByRole('button', { name: 'Lập lá số', exact: true }).click()
  await expect(page.locator('.chart-center')).toContainText('22/03/2023')
})

test('searches exact lunar conditions including regular and leap month', async ({ page }) => {
  await page.goto('/truy-xuat')
  await page.getByLabel('Từ ngày', { exact: true }).fill('2023-01-01')
  await page.getByLabel('Đến ngày').fill('2023-12-31')
  await page.getByRole('combobox', { name: 'Ngày âm', exact: true }).selectOption('1')
  await page.getByRole('combobox', { name: 'Tháng âm', exact: true }).selectOption('2')
  await page.getByLabel('Khung giờ hiển thị').selectOption('0')
  await page.getByRole('button', { name: 'Tìm ngày' }).click()
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText('20/02/2023')
  await expect(rows.last()).toContainText('22/03/2023')
  await expect(rows.last()).toContainText('23:00–24:00')
  await expect(page.getByRole('button', { name: 'Trang sau' })).toBeDisabled()
})

test('paginates in ascending date order and can return to the previous page', async ({ page }) => {
  await page.goto('/truy-xuat')
  await page.getByRole('button', { name: 'Tìm ngày' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(25)
  await expect(page.locator('tbody tr').first()).toContainText('01/01/2025')
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await expect(page.locator('tbody tr').first()).toContainText('26/01/2025')
  await page.getByRole('button', { name: 'Trang trước' }).click()
  await expect(page.locator('tbody tr').first()).toContainText('01/01/2025')
})

test('switches themes without resetting an active form and restores the selected theme', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('.appearance-bar h1')).toHaveText('Lập lá số')
  await page.getByRole('button', { name: 'Điều hướng' }).click()
  await expect(page.getByRole('link', { name: 'Tra cứu lịch' })).toBeVisible()
  await page.getByRole('button', { name: 'Điều hướng' }).click()
  await page.getByLabel('Họ tên').fill('Nguyễn An')
  await page.getByLabel('Ngày sinh', { exact: true }).fill('2025-01-29')
  await page.getByRole('button', { name: 'Lập lá số', exact: true }).click()
  await expect(page.locator('.chart-center')).toContainText('1/1/2025')
  const lookupRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/calendar/')) lookupRequests.push(request.url())
  })
  const toolbarMotifs = new Set<string>()
  const menuMotifs = new Set<string>()
  for (const [theme, label] of [
    ['porcelain-blue', 'Thủy'],
    ['ink-wash', 'Kim'],
    ['black-vermilion', 'Hỏa'],
    ['antique-paper', 'Thổ'],
    ['jade-gold', 'Mộc'],
  ]) {
    await page.getByRole('button', { name: 'Giao diện' }).click()
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await expect(page.getByLabel('Họ tên')).toHaveValue('Nguyễn An')
    toolbarMotifs.add(
      await page.locator('.appearance-bar').evaluate((bar) => getComputedStyle(bar).backgroundImage),
    )
    await page.getByRole('button', { name: 'Điều hướng' }).click()
    menuMotifs.add(
      await page.locator('.sidebar nav.menu-open').evaluate((menu) => getComputedStyle(menu).backgroundImage),
    )
    await page.getByRole('button', { name: 'Điều hướng' }).click()
  }
  expect(toolbarMotifs.size).toBe(5)
  expect(menuMotifs.size).toBe(5)
  expect([...toolbarMotifs, ...menuMotifs]).not.toContain('none')
  await page.getByRole('button', { name: 'Giao diện' }).click()
  await page.getByRole('button', { name: 'Thổ', exact: true }).click()
  expect(lookupRequests).toHaveLength(0)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'antique-paper')
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-luminance', 'night')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'antique-paper')
  expect(await page.locator('body').evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(390)
})

test('searches the star catalog without Vietnamese accents', async ({ page }) => {
  await page.goto('/tinh-dieu')
  await page.getByRole('searchbox').fill('hy than')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('listitem')).toHaveText('Hỷ Thần')
})

test('protects Testering and displays real health after engineering authentication', async ({
  browser,
  request,
  baseURL,
}) => {
  const anonymous = await request.get('/api/testering')
  expect(anonymous.status()).toBe(401)
  expect((await request.get('/api/v1/internal/diagnostics/health')).status()).toBe(401)
  const password = process.env.TUVI_ENGINEERING_PASSWORD
  expect(password, 'The Compose engineering credential is required for this test.').toBeTruthy()
  const context = await browser.newContext({
    baseURL,
    storageState: { cookies: [], origins: [] },
    httpCredentials: { username: 'engineer', password: password! },
  })
  try {
    const page = await context.newPage()
    // Authenticate the canonical entry as well as verifying deep-link refresh behavior.
    await page.goto('/api/testering')
    await expect(page.getByRole('heading', { name: 'Giám sát hệ thống' })).toBeVisible()
    await expect(page.getByText('UP', { exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Giám sát hệ thống' }).click()
    await page.reload()
    await expect(page.getByText('UP', { exact: true })).toBeVisible()
  } finally {
    await context.close()
  }
})
