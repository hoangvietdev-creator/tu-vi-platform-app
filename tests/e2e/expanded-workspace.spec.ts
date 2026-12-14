import { selectBirthTime } from './birth-time'
import { expect, test } from './session'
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

test('propagates the life cycle and matches mandatory conditions independently of groups', async ({
  page,
}) => {
  await page.goto('/truy-xuat-la-so')
  await page.getByLabel('Từ ngày').fill('2025-01-29')
  await page.getByLabel('Đến ngày').fill('2025-01-29')
  await page.getByRole('button', { name: 'Chọn vòng Trường Sinh tại Ngọ' }).click()
  await expect(page.getByRole('combobox', { name: 'Vòng Trường Sinh', exact: true })
    .locator('option', { hasText: /^Trường Sinh$/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Đóng chỉnh sửa' }).click()
  await page.getByRole('button', { name: 'Chọn vòng Trường Sinh tại Thân' }).click()
  await page
    .getByRole('dialog')
    .getByRole('combobox', { name: 'Vòng Trường Sinh', exact: true })
    .selectOption('Trường Sinh')
  await page.getByRole('button', { name: 'Đóng chỉnh sửa' }).click()
  await expect(page.getByRole('button', { name: 'Chọn vòng Trường Sinh tại Dậu' })).toHaveText('Mộc Dục')
  await page.getByRole('button', { name: 'Chọn vòng Trường Sinh tại Thân' }).click()
  await page.getByLabel('Chiều an vòng').selectOption('-1')
  await page.getByRole('button', { name: 'Đóng chỉnh sửa' }).click()
  await expect(page.getByRole('button', { name: 'Chọn vòng Trường Sinh tại Dậu' })).toHaveText('Dưỡng')
  await page.getByRole('button', { name: 'Chọn Tuần hoặc Triệt tại Ngọ' }).click()
  await page.getByRole('checkbox', { name: 'Triệt' }).check()
  await page.getByRole('button', { name: 'Đóng chỉnh sửa' }).click()
  await expect(page.locator('.border-label')).toHaveText('Triệt')
  await page.getByLabel('Chế độ khớp').selectOption('ANY')
  const outbound = page.waitForRequest((request) => request.url().endsWith('/api/v1/charts/search'))
  await page.getByRole('button', { name: 'Truy xuất lá số' }).click()
  const query = (await outbound).postDataJSON()
  expect(query.required).toEqual([0, 1, 2, 3])
  expect(query.groups).toEqual([
    [0, 1],
    [2, 3],
  ])
})

test('publishes and withdraws consent for three accounts, and recalls only the sender’s chat message', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(55_000)
  const contexts = await Promise.all(
    Array.from({ length: 3 }, () =>
      browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } }),
    ),
  )
  const id = Date.now().toString(36)
  const names = ['test_a_', 'test_b_', 'test_c_'].map((prefix) => prefix + id)
  async function register(page: Page, name: string, index: number) {
    await page.goto('/dang-nhap?mode=register')
    const form = page.locator('.account-form')
    await form.getByLabel('Họ tên').fill('Ứng viên kiểm thử ' + index)
    await form.getByLabel('Tài khoản', { exact: true }).fill(name)
    await form.getByLabel('Mật khẩu').fill('sample-chat-123456')
    await form.getByRole('button', { name: 'Đăng ký', exact: true }).click()
    await expect(page.locator('.account-name')).toContainText('@' + name)
    await page.goto('/tai-khoan')
    const profile = page.locator('.account-columns > form')
    await profile.getByLabel('Ngày sinh').fill('1998-06-15')
    await selectBirthTime(profile, '12:30')
    await profile.getByRole('combobox', { name: 'Giới tính', exact: true }).selectOption('MALE')
    await profile.getByRole('checkbox').check()
    await profile.getByRole('button', { name: 'Lưu tài khoản' }).click()
    await expect(profile.getByRole('status')).toContainText('Đã lưu thông tin')
    await page.getByLabel('Cho phép thành viên tìm hồ sơ liên hệ').check()
    await page.getByRole('button', { name: 'Lưu liên hệ' }).click()
    await expect(page.getByText('Đã cập nhật thông tin liên hệ.')).toBeVisible()
  }
  try {
    const [alice, bob, carol] = await Promise.all(contexts.map((context) => context.newPage()))
    await register(alice!, names[0]!, 1)
    await register(bob!, names[1]!, 2)
    await register(carol!, names[2]!, 3)
    await alice!.goto('/ung-vien')
    await alice!.getByLabel('Tìm theo họ tên hoặc tên tài khoản').fill(id)
    await alice!.getByRole('button', { name: 'Tìm hồ sơ' }).click()
    await expect(alice!.locator('.candidate-row')).toHaveCount(2)
    const next = await alice!.request.get(
      '/api/v1/chat/candidate-pages?' +
        new URLSearchParams({
          name: id,
          after: names[1]!,
        }),
    )
    expect((await next.json()).profiles.map((profile: { username: string }) => profile.username)).toEqual([
      names[2],
    ])
    await alice!.getByLabel('Loại điều kiện').selectOption('BODY')
    await alice!.getByRole('button', { name: 'Xếp hạng' }).click()
    await expect(alice!.getByRole('link', { name: 'Đối chiếu lá số' })).toHaveCount(2)
    await carol!.getByRole('button', { name: 'Rút đồng ý' }).click()
    await expect(carol!.getByText('Đã rút đồng ý tra cứu.')).toBeVisible()
    await alice!.getByRole('button', { name: 'Tìm hồ sơ' }).click()
    await carol!.getByLabel('Cho phép thành viên tìm hồ sơ liên hệ').uncheck()
    await carol!.getByRole('button', { name: 'Lưu liên hệ' }).click()
    await expect(carol!.getByText('Đã cập nhật thông tin liên hệ.')).toBeVisible()
    await alice!.getByRole('button', { name: 'Tìm hồ sơ' }).click()
    await expect(alice!.locator('.candidate-row')).toHaveCount(1)
    await alice!.goto('/tin-nhan?voi=' + names[1])
    await bob!.goto('/tin-nhan?voi=' + names[0])
    await expect(alice!.getByRole('status')).toContainText('Đã kết nối')
    await expect(bob!.getByRole('status')).toContainText('Đã kết nối')
    await alice!.getByLabel('Tin nhắn', { exact: true }).fill('Cùng đối chiếu lá số nhé.')
    await alice!.getByRole('button', { name: 'Gửi', exact: true }).click()
    await expect(bob!.getByRole('log')).toContainText('Cùng đối chiếu lá số nhé.')
    await expect(bob!.getByRole('button', { name: 'Thu hồi' })).toHaveCount(0)
    await expect(alice!.getByText('Nhắn cho tài khoản')).toHaveCount(0)
    await expect(bob!.getByRole('button', { name: 'Sửa', exact: true })).toHaveCount(0)
    await alice!.getByRole('button', { name: 'Sửa', exact: true }).click()
    await alice!.getByLabel('Nội dung chỉnh sửa').fill('Đã đổi nội dung.')
    await alice!.getByRole('button', { name: 'Lưu sửa' }).click()
    await expect(bob!.getByRole('log')).toContainText('Đã đổi nội dung.')
    await bob!.getByRole('button', { name: 'Xóa phía tôi' }).click()
    await expect(bob!.getByRole('log')).not.toContainText('Đã đổi nội dung.')
    await bob!.reload()
    await expect(bob!.getByRole('log')).not.toContainText('Đã đổi nội dung.')
    await expect(alice!.getByRole('log')).toContainText('Đã đổi nội dung.')
    await alice!.getByLabel('Tin nhắn', { exact: true }).fill('Tin nhắn thứ hai')
    await alice!.getByRole('button', { name: 'Gửi', exact: true }).click()
    await expect(bob!.getByRole('log')).toContainText('Tin nhắn thứ hai')
    const sentMessage = alice!
      .getByRole('log')
      .locator('.message-out')
      .filter({ hasText: 'Tin nhắn thứ hai' })
    await expect(sentMessage).toBeVisible()
    const retraction = alice!.waitForResponse(
      (response) => response.url().endsWith('/api/v1/chat/retract') && response.request().method() === 'POST',
    )
    await sentMessage.getByRole('button', { name: 'Thu hồi' }).click()
    expect((await retraction).status()).toBe(204)
    await expect(bob!.getByRole('log')).toContainText('Tin nhắn đã được thu hồi')
    await bob!.reload()
    await expect(bob!.getByRole('log')).toContainText('Tin nhắn đã được thu hồi')
    await expect(bob!.getByRole('log')).not.toContainText('Tin nhắn thứ hai')
    await carol!.goto('/tai-khoan')
    await carol!.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
    await expect(carol!).toHaveURL(/\/dang-nhap$/)
    await expect(carol!.getByRole('form', { name: 'Đăng nhập' })).toBeVisible()
    expect((await carol!.request.get('/api/v1/chat/session')).status()).toBe(204)
    const visitor = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
    try {
      expect((await visitor.request.get('/api/v1/chat/messages?peer=' + names[0])).status()).toBe(401)
      expect((await visitor.request.get('/api/v1/charts/rules')).status()).toBe(401)
    } finally {
      await visitor.close()
    }
  } finally {
    await Promise.all(
      contexts.map(async (context) => {
        try {
          const session = await context.request.get('/api/v1/chat/session')
          if (session.status() !== 200) return
          const token = await context.request.get('/api/v1/chat/csrf')
          if (!token.ok()) return
          const headers = { 'X-CSRF-TOKEN': (await token.json()).token }
          await context.request.post('/api/v1/chat/withdraw-consent', { headers })
          await context.request.post('/api/v1/chat/preferences', { headers, data: { contactable: false } })
        } finally {
          await context.close()
        }
      }),
    )
  }
})

test('prevents duplicate star placements and opens the correct stored birth interval', async ({ page }) => {
  await page.goto('/truy-xuat-la-so')
  await page.getByLabel('Từ ngày').fill('2025-01-29')
  await page.getByLabel('Đến ngày').fill('2025-01-29')
  await page.getByRole('combobox', { name: 'Giới tính', exact: true }).selectOption('MALE')
  await page.getByLabel('Địa chi giờ').selectOption('4')
  await page.getByRole('button', { name: 'Chọn chính tinh tại Ngọ' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox', { name: 'Chính tinh', exact: true }).selectOption('Tử Vi')
  await dialog.getByRole('button', { name: 'Thêm sao' }).click()
  await dialog.getByRole('button', { name: 'Đóng chỉnh sửa' }).click()
  await page.getByRole('button', { name: 'Chọn chính tinh tại Tuất' }).click()
  await expect(dialog.getByRole('option', { name: 'Tử Vi', exact: true })).toHaveCount(0)
  await expect(
    page.locator('[data-branch="5"] [data-inferred]').getByText('Thiên Cơ', { exact: true }),
  ).toHaveCount(1)
  await dialog.getByRole('button', { name: 'Đóng chỉnh sửa' }).click()
  await page.getByRole('button', { name: 'Chọn tên cung tại Tuất' }).click()
  await dialog.getByRole('combobox', { name: 'Tên cung', exact: true }).selectOption('Mệnh')
  await dialog.getByRole('button', { name: 'Đóng chỉnh sửa' }).click()
  await expect(page.getByRole('button', { name: 'Chọn tên cung tại Hợi' })).toHaveText('Phụ Mẫu')
  await page.getByRole('button', { name: 'Truy xuất lá số' }).click()
  const row = page.locator('tbody tr')
  await expect(row).toHaveCount(1)
  await row.getByRole('link', { name: 'Lập lúc 07:00' }).click()
  await expect(page.locator('.populated-chart')).toBeVisible()
  await expect(page.locator('input[name=time]')).toHaveValue('07:00')
  await expect(page.locator('[data-branch="10"] .palace-heading')).toContainText('Mệnh')
})

test('uses the Hóa Cầm Chưởng rotation and draws palace relationships', async ({ page }) => {
  await page.goto('/van-han')
  await page.getByText('Vận niên theo Địa Chi · Hóa Cầm Chưởng').click()
  await page.getByLabel('Địa Chi năm sinh').selectOption('8')
  const target = page.getByLabel('Địa Chi năm xem')
  const fortune = page.getByLabel('Vận niên Hóa Cầm Chưởng')
  const wheel = [
    'Ngưu Hồi Sơn',
    'Hổ Nhập Nội',
    'Thố Lộng Nguyệt',
    'Long Đắc Vũ',
    'Xà Hãm Tỉnh',
    'Mã Trúng Đao',
    'Dương Hồi Ngàn',
    'Hầu Thực Quả',
    'Kê Hồi Viên',
    'Cẩu Cuồng Phong',
    'Trư Phùng Hỏa',
    'Thử Quy Điền',
  ]
  for (const [index, label] of wheel.entries()) {
    await target.selectOption(String((8 - index + 12) % 12))
    await expect(fortune).toHaveText(label)
  }
  await page.goto('/')
  await page.getByLabel('Ngày sinh', { exact: true }).fill('2004-07-13')
  await selectBirthTime(page, '17:00')
  await page.getByLabel('Giới tính').selectOption('MALE')
  await page.getByRole('button', { name: 'Lập lá số', exact: true }).click()
  const chart = page.locator('.populated-chart')
  await chart.locator('[data-branch="8"]').hover()
  await expect(chart.getByRole('img', { name: 'Thân xung chiếu Dần. Tam hợp Thân, Tý, Thìn.' })).toBeVisible()
  await expect(chart.locator('[data-branch="2"]')).toHaveAttribute('data-aspect', 'opposite')
  await expect(chart.locator('.chart-aspects polygon')).toHaveCSS('stroke', 'rgb(18, 132, 66)')
  await expect(chart.locator('.chart-aspects line')).toHaveCSS('stroke', 'rgb(220, 38, 38)')
  await expect(chart.locator('.chart-aspects line')).toHaveCSS('stroke-dasharray', '5px, 4px')
  await expect(chart).toHaveCSS('border-top-color', 'rgb(205, 208, 211)')
  await chart.locator('[data-branch="6"]').focus()
  await page.locator('.appearance-bar').hover()
  await expect(chart.getByRole('img', { name: 'Ngọ xung chiếu Tý. Tam hợp Ngọ, Tuất, Dần.' })).toBeVisible()
})
