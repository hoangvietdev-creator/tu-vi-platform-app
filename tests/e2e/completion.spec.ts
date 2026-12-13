import { selectBirthTime } from './birth-time'
import { expect, test } from './session'
import { readFile } from 'node:fs/promises'

test('streams the complete calendar search from the active filters', async ({ page }) => {
  await page.goto('/truy-xuat')
  await page.getByLabel('Từ ngày').fill('2025-01-01')
  await page.getByLabel('Đến ngày').fill('2025-04-30')
  await page.getByRole('button', { name: 'Tìm ngày' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(25)
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await expect(page.locator('tbody tr').first()).toContainText('26/01/2025')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất toàn bộ CSV' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('tuvi-lich.csv')
  const csv = await readFile(await file.path(), 'utf8')
  expect(csv.trim().split('\r\n')).toHaveLength(121)
  expect(csv).toContain('2025-01-01')
  expect(csv).toContain('2025-04-30')
})

test('applies the selected leap-month convention in the natal web form', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Loại lịch').selectOption('lunar')
  await page.getByLabel('Năm', { exact: true }).fill('2023')
  await page.getByRole('combobox', { name: 'Tháng', exact: true }).selectOption('2')
  await page.getByRole('combobox', { name: 'Ngày', exact: true }).selectOption('16')
  await page.getByLabel('Tháng nhuận', { exact: true }).check()
  await selectBirthTime(page, '12:00')
  await page.getByRole('combobox', { name: 'Giới tính', exact: true }).selectOption('MALE')
  await page.getByLabel('Quy ước tháng nhuận').selectOption('SPLIT_AFTER_15')
  await page.getByRole('button', { name: 'Lập lá số', exact: true }).click()
  await expect(page.locator('.populated-chart')).toBeVisible()
  await expect(page.locator('[data-branch="10"] .palace-heading')).toContainText('Mệnh')
  await expect(page.getByRole('status')).toContainText('Tháng dùng để an sao: 3')
})

test('runs protected server verification and persists an engineer schedule', async ({
  browser,
  baseURL,
  request,
}) => {
  expect((await request.get('/api/v1/internal/diagnostics/checks')).status()).toBe(401)
  const password = process.env.TUVI_ENGINEERING_PASSWORD
  expect(password).toBeTruthy()
  const context = await browser.newContext({
    baseURL,
    storageState: { cookies: [], origins: [] },
    httpCredentials: { username: 'engineer', password: password! },
  })
  try {
    const page = await context.newPage()
    await page.goto('/api/testering/checks')
    await expect(page.getByRole('heading', { name: 'Kiểm thử tự động' })).toBeVisible()
    await page.getByRole('button', { name: 'Chạy kiểm thử ngay' }).click()
    await expect(page.getByRole('status')).toContainText('Đã chạy bộ đối chứng')
    await expect(page.locator('summary').first()).toContainText('5/5 đạt')
    await page.getByLabel('Bật lịch').check()
    await page.getByLabel('Chu kỳ (phút)').fill('120')
    await page.getByRole('button', { name: 'Lưu lịch' }).click()
    await expect(page.getByRole('status')).toContainText('Đã lưu lịch kiểm thử')
    await page.reload()
    await expect(page.getByLabel('Bật lịch')).toBeChecked()
    await expect(page.getByLabel('Chu kỳ (phút)')).toHaveValue('120')
    await page.getByLabel('Bật lịch').uncheck()
    await page.getByRole('button', { name: 'Lưu lịch' }).click()
    await expect(page.getByText('Lịch đang tắt.')).toBeVisible()
  } finally {
    await context.close()
  }
})
