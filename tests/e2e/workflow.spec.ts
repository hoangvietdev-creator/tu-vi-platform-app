import { test, expect } from '@playwright/test'

test('converts dates and shows the valid birth window', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Lịch sinh & Can Chi' })).toBeVisible()
  await expect(page.locator('.chart-center')).toContainText('1/1/2025')
  await expect(page.locator('.selected-branch')).toContainText('Thìn')
  await page.getByLabel('Họ tên').fill('Khách kiểm thử')
  await page.getByLabel('Ngày sinh dương lịch').fill('2023-03-22')
  await page.getByLabel('Giờ sinh Không bắt buộc', { exact: true }).fill('23:30')
  await page.getByRole('button', { name: 'Xem lịch sinh' }).click()
  await expect(page.locator('.chart-center')).toContainText('1/2/2023 (nhuận)')
  await expect(page.locator('.chart-center')).toContainText('Khách kiểm thử')
  await expect(page.locator('.chart-center')).toContainText('23:00–24:00')
})

test('converts the selected leap lunar month back to Gregorian', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.chart-center')).toContainText('1/1/2025')
  await page.getByRole('button', { name: 'Âm lịch', exact: true }).click()
  await page.getByLabel('Năm', { exact: true }).fill('2023')
  await page.getByLabel('Tháng', { exact: true }).fill('2')
  await page.getByLabel('Tháng nhuận').check()
  await page.getByRole('button', { name: 'Xem lịch sinh' }).click()
  await expect(page.locator('.chart-center')).toContainText('22/03/2023')
})

test('searches exact lunar conditions including regular and leap month', async ({ page }) => {
  await page.goto('/truy-xuat')
  await page.getByLabel('Từ ngày').fill('2023-01-01')
  await page.getByLabel('Đến ngày').fill('2023-12-31')
  await page.getByLabel('Ngày âm', { exact: true }).fill('1')
  await page.getByLabel('Tháng âm', { exact: true }).fill('2')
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
  await expect(page.locator('.chart-center')).toContainText('1/1/2025')
  await page.getByLabel('Họ tên').fill('Nguyễn An')
  for (const theme of ['porcelain-blue', 'ink-wash', 'black-vermilion', 'antique-paper', 'jade-gold']) {
    await page.getByLabel('Giao diện').selectOption(theme)
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await expect(page.getByLabel('Họ tên')).toHaveValue('Nguyễn An')
  }
  await page.getByLabel('Giao diện').selectOption('antique-paper')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'antique-paper')
  expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(390)
})

test('searches the star catalog without Vietnamese accents', async ({ page }) => {
  await page.goto('/tinh-dieu')
  await page.getByRole('searchbox').fill('hy than')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('listitem')).toHaveText('Hỷ Thần')
})

test('protects Testering and displays real health after engineering authentication', async ({ browser, request, baseURL }) => {
  const anonymous = await request.get('/api/testering')
  expect(anonymous.status()).toBe(401)
  expect((await request.get('/api/v1/internal/diagnostics/health')).status()).toBe(401)
  const password = process.env.TUVI_ENGINEERING_PASSWORD
  expect(password, 'The Compose engineering credential is required for this test.').toBeTruthy()
  const context = await browser.newContext({
    baseURL,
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
