import { randomUUID } from 'node:crypto'
import { expect, test } from './session'

test('keeps visitors outside protected pages and exposes password recovery', async ({ browser, baseURL }) => {
  const guest = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
  try {
    const page = await guest.newPage()
    await page.goto('/vi')
    await expect(page).toHaveURL(/\/dang-nhap$/)
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.getByRole('form', { name: 'Đăng nhập' })).toBeVisible()
    await page.getByRole('link', { name: 'Quên mật khẩu?' }).click()
    await expect(page.getByLabel('Email đã xác minh')).toBeVisible()
    expect((await guest.request.get('/api/v1/chat/wallet')).status()).toBe(401)
  } finally {
    await guest.close()
  }
})

test('deduplicates concurrent wallet requests and protects balance and administration', async ({
  request,
}) => {
  const csrf = await request.get('/api/v1/chat/csrf')
  const headers = { 'X-CSRF-TOKEN': (await csrf.json()).token }
  const key = randomUUID()
  const data = { amount: 20_000, direction: 'DEPOSIT', channel: 'BANK', requestKey: key }
  const attempts = await Promise.all(
    Array.from({ length: 6 }, () => request.post('/api/v1/chat/wallet/orders', { headers, data })),
  )
  for (const attempt of attempts) expect(attempt.status()).toBe(200)
  const orders = await Promise.all(attempts.map((attempt) => attempt.json()))
  expect(new Set(orders.map((order) => order.id)).size).toBe(1)
  expect(orders[0].status).toBe('PENDING')
  const modified = await request.post('/api/v1/chat/wallet/orders', {
    headers,
    data: { ...data, amount: 40_000 },
  })
  expect(modified.status()).toBe(409)
  const withdraw = await request.post('/api/v1/chat/wallet/orders', {
    headers,
    data: { ...data, requestKey: randomUUID(), direction: 'WITHDRAW' },
  })
  expect(withdraw.status()).toBe(409)
  const wallet = await (await request.get('/api/v1/chat/wallet')).json()
  expect(wallet.available).toBe(0)
  expect(wallet.orders.filter((order: { requestKey: string }) => order.requestKey === key)).toHaveLength(1)
  expect((await request.get('/api/v1/chat/admin/orders')).status()).toBe(403)
  expect(
    (
      await request.post('/api/v1/chat/admin/orders/' + orders[0].id, {
        headers,
        data: { status: 'SETTLED', reference: 'TEST-1234' },
      })
    ).status(),
  ).toBe(403)
})

test('lists the 85 systems and checks the traditional reference tables', async ({ page }) => {
  await page.goto('/thuat-so')
  await expect(page.locator('.system-group li')).toHaveCount(85)
  await page.getByLabel('Góc phương vị (0° là Bắc)').fill('352.5')
  await expect(page.locator('#son output')).toHaveText('Sơn Tý · tâm 0°')
  await page.getByLabel('Góc phương vị (0° là Bắc)').fill('7.5')
  await expect(page.locator('#son output')).toHaveText('Sơn Quý · tâm 15°')
  await expect(page.locator('.luo-shu tr').first().locator('td')).toHaveText(['4', '9', '2'])
  await page.getByLabel('Năm theo chu kỳ Can Chi').fill('2026')
  await expect(page.locator('#can-chi output')).toHaveText('Bính Ngọ · Dương · Can Bính')
  await page.goto('/tuoi-lam-nha')
  await page.getByLabel('Ngày sinh dương lịch').fill('1978-02-07')
  await page.getByLabel('Năm dự kiến').fill('2026')
  await page.getByLabel('Số năm sau').selectOption('50')
  await page.getByRole('button', { name: 'Xem tuổi làm nhà' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(51)
  await expect(page.locator('tbody tr').last()).toContainText('2076')
})
