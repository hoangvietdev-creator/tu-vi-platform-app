import { expect, test } from './session'

test('keeps visitors outside protected pages and exposes password recovery', async ({ browser, baseURL }) => {
  const guest = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
  try {
    const page = await guest.newPage()
    await page.goto('/tin-nhan')
    await expect(page).toHaveURL(/\/dang-nhap$/)
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.getByRole('form', { name: 'Đăng nhập' })).toBeVisible()
    await page.getByRole('link', { name: 'Quên mật khẩu?' }).click()
    await expect(page.getByLabel('Email đã xác minh')).toBeVisible()
    expect((await guest.request.get('/api/v1/chat/candidate-pages')).status()).toBe(401)
  } finally {
    await guest.close()
  }
})

test('removes retired modules while retaining the account and research tools', async ({ page }) => {
  await page.goto('/vi')
  await expect(page.getByRole('heading', { name: 'Trang không tồn tại' })).toBeVisible()
  await page.goto('/thuat-so')
  await expect(page.getByRole('heading', { name: 'Trang không tồn tại' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Phòng nghiên cứu' })).toBeVisible()
  expect((await page.request.get('/api/v1/chat/wallet')).ok()).toBe(false)
})

test('projects house age across fifty years', async ({ page }) => {
  await page.goto('/tuoi-lam-nha')
  await page.getByLabel('Ngày sinh dương lịch').fill('1978-02-07')
  await page.getByLabel('Năm dự kiến').fill('2026')
  await page.getByLabel('Số năm sau').selectOption('50')
  await page.getByRole('button', { name: 'Xem tuổi làm nhà' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(51)
  await expect(page.locator('tbody tr').last()).toContainText('2076')
})
