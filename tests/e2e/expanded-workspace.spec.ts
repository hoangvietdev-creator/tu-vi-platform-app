import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

test('checks the 1978 fixture, year timeline, house age and full bone tables', async ({ page }) => {
  await page.goto('/van-han')
  await page.getByLabel('Ngày sinh dương lịch').fill('1978-02-07')
  await page.getByRole('combobox', { name: 'Giới tính', exact: true }).selectOption('MALE')
  await page.getByLabel('Năm xem sao hạn').fill('2024')
  await page.getByRole('button', { name: 'Xem niên vận và sao lưu' }).click()
  const summary = page.locator('.annual-summary')
  for (const line of [
    '47 tuổi mụ',
    '07/02/1978 đến 27/01/1979',
    'Thổ Tú',
    'Ngũ Mộ',
    'Thố Lộng Nguyệt',
    'Hỏa và Hỏa · Bình hòa',
    'Mậu gặp Giáp · Tương khắc',
    'Ngọ gặp Thìn · Bình hòa',
  ]) {
    await expect(summary).toContainText(line)
  }
  await expect(page.locator('.annual-timeline tbody tr')).toHaveCount(21)
  await page.getByRole('button', { name: '2026', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Niên vận 2026 · Bính Ngọ' })).toBeVisible()
  await page.goto('/tuoi-lam-nha')
  await page.getByLabel('Ngày sinh dương lịch').fill('1978-02-07')
  await page.getByLabel('Năm dự kiến').fill('2022')
  await page.getByRole('button', { name: 'Xem tuổi làm nhà' }).click()
  const row = page.getByRole('row').filter({ hasText: '2022' })
  await expect(row).toContainText('45')
  await expect(row).toContainText('Không phạm')
  await expect(row).toContainText('Tam Địa Sát')
  await expect(row).toContainText('Cung xấu')
  await expect(row).toContainText('1/3')
  await expect(row).toContainText('Phạm nhẹ')
  await page.goto('/nguon')
  await page.getByText('Năm · 60 mục').click()
  await expect(page.locator('.weight-reference-grid details').first().locator('tbody tr')).toHaveCount(60)
})

test('supports alternative, required, and negative criteria selected on the fixed chart', async ({
  page,
}) => {
  await page.goto('/truy-xuat-la-so')
  await page.getByLabel('Từ ngày').fill('2025-01-29')
  await page.getByLabel('Đến ngày').fill('2025-01-29')
  await page.getByRole('button', { name: 'Ngọ', exact: true }).click()
  await page.locator('.branch-condition:visible').getByLabel('Loại điều kiện').selectOption('TRIET')
  await page.locator('.branch-condition:visible').getByLabel('Nhóm logic').selectOption('0')
  await page.getByRole('button', { name: 'Tý', exact: true }).click()
  await page.locator('.branch-condition:visible').getByLabel('Loại điều kiện').selectOption('TRIET')
  await page.locator('.branch-condition:visible').getByLabel('Nhóm logic').selectOption('0')
  await page.getByRole('button', { name: 'Truy xuất lá số' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(24)
  await page.getByLabel('Chế độ khớp').selectOption('ANY')
  await page.getByRole('button', { name: 'Truy xuất lá số' }).click()
  await expect(page.getByText('Không có kết quả phù hợp.')).toBeVisible()
  await page.locator('.branch-condition:visible').getByLabel('Phủ định').check()
  await page.getByRole('button', { name: 'Truy xuất lá số' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(24)
})

test('publishes and withdraws consent for three accounts, and recalls only the sender’s chat message', async ({
  browser,
  baseURL,
  request,
}) => {
  const contexts = await Promise.all(Array.from({ length: 3 }, () => browser.newContext({ baseURL })))
  const id = Date.now().toString(36)
  const names = ['test_a_', 'test_b_', 'test_c_'].map((prefix) => prefix + id)
  async function register(page: Page, name: string, index: number) {
    await page.goto('/tai-khoan?mode=register')
    const form = page.locator('.account-form')
    await form.getByLabel('Họ tên').fill('Ứng viên kiểm thử ' + index)
    await form.getByLabel('Tài khoản', { exact: true }).fill(name)
    await form.getByLabel('Mật khẩu').fill('sample-chat-123456')
    await form.getByRole('button', { name: 'Đăng ký', exact: true }).click()
    await expect(page.locator('.account-name')).toContainText('@' + name)
    await form.getByLabel('Ngày sinh').fill('1998-06-15')
    await form.getByRole('textbox', { name: 'Giờ sinh', exact: true }).fill('12:30')
    await form.getByRole('combobox', { name: 'Giới tính', exact: true }).selectOption('MALE')
    await form.getByRole('checkbox').check()
    await form.getByRole('button', { name: 'Lưu tài khoản' }).click()
    await expect(page.getByRole('status')).toContainText('Đã lưu thông tin')
  }
  try {
    const [alice, bob, carol] = await Promise.all(contexts.map((context) => context.newPage()))
    await register(alice!, names[0]!, 1)
    await register(bob!, names[1]!, 2)
    await register(carol!, names[2]!, 3)
    await alice!.goto('/ung-vien')
    await alice!.getByLabel('Tìm theo họ tên hoặc tên tài khoản').fill(id)
    await alice!.getByRole('button', { name: 'Tìm hồ sơ' }).click()
    await expect(alice!.locator('.candidate-row')).toHaveCount(3)
    await alice!.getByLabel('Loại điều kiện').selectOption('BODY')
    await alice!.getByRole('button', { name: 'Xếp hạng' }).click()
    await expect(alice!.getByRole('link', { name: 'Đối chiếu lá số' })).toHaveCount(3)
    await carol!.getByRole('button', { name: 'Rút đồng ý' }).click()
    await expect(carol!.getByRole('status')).toContainText('Đã rút đồng ý')
    await alice!.getByRole('button', { name: 'Tìm hồ sơ' }).click()
    await expect(alice!.locator('.candidate-row')).toHaveCount(2)
    await alice!.goto('/tin-nhan?voi=' + names[1])
    await bob!.goto('/tin-nhan?voi=' + names[0])
    await expect(alice!.getByRole('status')).toContainText('Đã kết nối')
    await expect(bob!.getByRole('status')).toContainText('Đã kết nối')
    await alice!.getByLabel('Tin nhắn', { exact: true }).fill('Cùng đối chiếu lá số nhé.')
    await alice!.getByRole('button', { name: 'Gửi', exact: true }).click()
    await expect(bob!.getByRole('log')).toContainText('Cùng đối chiếu lá số nhé.')
    await expect(bob!.getByRole('button', { name: 'Thu hồi' })).toHaveCount(0)
    await alice!.getByRole('button', { name: 'Thu hồi' }).click()
    await expect(bob!.getByRole('log')).toContainText('Tin nhắn đã được thu hồi')
    await bob!.reload()
    await expect(bob!.getByRole('log')).toContainText('Tin nhắn đã được thu hồi')
    await expect(bob!.getByRole('log')).not.toContainText('Cùng đối chiếu lá số nhé.')
    expect((await request.get('/api/v1/chat/messages?peer=' + names[0])).status()).toBe(401)
  } finally {
    for (const context of contexts) {
      const csrf = await context.request.get('/api/v1/chat/csrf')
      if (csrf.ok())
        await context.request.post('/api/v1/chat/withdraw-consent', {
          headers: { 'X-CSRF-TOKEN': (await csrf.json()).token },
        })
      await context.close()
    }
  }
})

test('prevents duplicate star placements and opens the correct stored birth interval', async ({ page }) => {
  await page.goto('/truy-xuat-la-so')
  await page.getByLabel('Từ ngày').fill('2025-01-29')
  await page.getByLabel('Đến ngày').fill('2025-01-29')
  await page.getByRole('combobox', { name: 'Giới tính', exact: true }).selectOption('MALE')
  await page.getByLabel('Địa chi giờ').selectOption('4')
  await page.getByRole('button', { name: 'Ngọ', exact: true }).click()
  const active = page.locator('.branch-condition:visible')
  await active.getByRole('combobox', { name: 'Tinh diệu', exact: true }).selectOption('Tử Vi')
  await page.getByRole('button', { name: 'Tuất', exact: true }).click()
  await expect(active.getByRole('option', { name: 'Tử Vi', exact: true })).toHaveJSProperty('disabled', true)
  await active.getByLabel('Loại điều kiện').selectOption('PALACE')
  await active.getByRole('combobox', { name: 'Tên cung', exact: true }).selectOption('Mệnh')
  await page.getByRole('button', { name: 'Truy xuất lá số' }).click()
  const row = page.locator('tbody tr')
  await expect(row).toHaveCount(1)
  await row.getByRole('link', { name: 'Lập lúc 07:00' }).click()
  await expect(page.locator('.populated-chart')).toBeVisible()
  await expect(page.getByLabel('Giờ sinh', { exact: true })).toHaveValue('07:00')
  await expect(page.locator('[data-branch="10"] .palace-heading')).toContainText('Mệnh')
})
