import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

test('checks the 1978 fixture, year timeline, house age and full bone tables', async ({ page }) => {
  await page.goto('/van-han')
  await page.getByLabel('Ngày sinh để xem sao hạn').fill('1978-02-07')
  await page.getByLabel('Năm xem sao hạn').fill('2024')
  await page.getByRole('button', { name: 'Tính niên vận' }).click()
  const summary = page.locator('.annual-summary')
  for (const line of ['47 tuổi mụ', '07/02/1978 đến 27/01/1979', 'Thổ Tú', 'Ngũ Mộ', 'Thố Lộng Nguyệt',
    'Hỏa và Hỏa · Bình hòa', 'Mậu gặp Giáp · Tương khắc', 'Ngọ gặp Thìn · Bình hòa']) {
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
  await page.goto('/nguon')
  await page.getByText('Năm · 60 mục').click()
  await expect(page.locator('.weight-reference-grid details').first().locator('tbody tr')).toHaveCount(60)
})

test('supports alternative, required, and negative criteria selected on the fixed chart', async ({ page }) => {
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

test('seeds eight fictional profiles once and ranks them', async ({ page }) => {
  await page.goto('/ung-vien')
  await page.getByRole('button', { name: 'Nạp 8 hồ sơ mẫu' }).click()
  await expect(page.getByRole('status')).toContainText('tám hồ sơ hư cấu')
  await expect(page.getByRole('button', { name: 'Rút đồng ý' })).toHaveCount(8)
  await page.reload()
  await page.getByRole('button', { name: 'Nạp 8 hồ sơ mẫu' }).click()
  await expect(page.getByRole('status')).toContainText('tám hồ sơ hư cấu')
  await expect(page.getByRole('button', { name: 'Rút đồng ý' })).toHaveCount(8)
  await page.getByLabel('Loại điều kiện').selectOption('BODY')
  await page.getByRole('button', { name: 'Xếp hạng' }).click()
  await expect(page.getByRole('link', { name: 'Đối chiếu lá số' })).toHaveCount(8)
})

test('delivers private messages between two authenticated browser sessions', async ({ browser, baseURL, request }) => {
  const contexts = await Promise.all([browser.newContext({ baseURL }), browser.newContext({ baseURL })])
  const id = Date.now().toString(36)
  const names = ['test_a_' + id, 'test_b_' + id]
  async function register(page: Page, name: string) {
    await page.goto('/tin-nhan')
    await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
    await page.getByLabel('Tài khoản', { exact: true }).fill(name)
    await page.getByLabel('Mật khẩu').fill('sample-chat-123456')
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
    await expect(page.getByRole('status')).toContainText('Đã kết nối')
  }
  try {
    const alice = await contexts[0]!.newPage()
    const bob = await contexts[1]!.newPage()
    await register(alice, names[0]!)
    await register(bob, names[1]!)
    for (const [page, name] of [[alice, names[1]], [bob, names[0]]] as const) {
      await page.getByLabel('Nhắn cho tài khoản').fill(name!)
      await page.getByRole('button', { name: 'Mở cuộc trò chuyện' }).click()
      await expect(page.getByRole('status')).toContainText('Đã kết nối')
    }
    await alice.getByLabel('Tin nhắn', { exact: true }).fill('Cùng đối chiếu lá số mẫu nhé.')
    await alice.getByRole('button', { name: 'Gửi', exact: true }).click()
    await expect(bob.getByRole('log')).toContainText('Cùng đối chiếu lá số mẫu nhé.')
    await bob.reload()
    await expect(bob.getByRole('log')).toContainText('Cùng đối chiếu lá số mẫu nhé.')
    expect((await request.get('/api/v1/chat/messages?peer=' + names[0])).status()).toBe(401)
    await bob.getByRole('button', { name: 'Đăng xuất' }).click()
    await expect(bob.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeVisible()
  } finally {
    await Promise.all(contexts.map(context => context.close()))
  }
})
