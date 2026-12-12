import { expect, test } from './session'

test('opens a versioned research method and shows its verified base and transformed hexagrams', async ({
  page,
}) => {
  await page.goto('/nghien-cuu')
  const catalog = page.locator('.research-systems section')
  await expect(catalog).toHaveCount(8)
  await page.getByRole('link', { name: 'Nạp Giáp', exact: true }).click()
  await page.getByRole('button', { name: 'Lập quẻ' }).click()
  await expect(page.getByRole('heading', { name: /Quẻ chủ · Cấu/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Quẻ biến · Càn/ })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'Tân Sửu' })).toBeVisible()
  await expect(page.getByText('liu-yao-nap-giap-bat-cung@1.0.0')).toBeVisible()
})

test('shows the 2025 annual flying chart before the 2026 solar-year transition', async ({ page }) => {
  await page.goto('/huyen-khong')
  await page.getByLabel('Ngày xem', { exact: true }).fill('2026-02-03')
  await page.getByRole('button', { name: 'Lập bàn Phi Tinh năm' }).click()
  await expect(page.getByRole('heading', { name: 'Phi Tinh năm 2025' })).toBeVisible()
  const board = page.getByRole('table', { name: 'Bàn Phi Tinh năm' })
  await expect(board.getByRole('cell', { name: /Trung cung/ })).toContainText('2')
  await page.getByLabel('Ngày xem', { exact: true }).fill('2026-02-05')
  await page.getByRole('button', { name: 'Lập bàn Phi Tinh năm' }).click()
  await expect(page.getByRole('heading', { name: 'Phi Tinh năm 2026' })).toBeVisible()
  await expect(board.getByRole('cell', { name: /Tây Bắc/ })).toContainText('2')
  await expect(board.getByRole('cell', { name: /Trung cung/ })).toContainText('1')
})

test('calculates a versioned batch with repeated inputs and a row-level error', async ({ page }) => {
  await page.goto('/nghien-cuu')
  await page.getByRole('link', { name: 'Sách Bổ', exact: true }).click()
  await expect(page.getByLabel('Phương pháp')).toHaveValue('QI_MEN')
  await page.getByLabel('Chế độ tính').selectOption('batch')
  await page.getByLabel('Dữ liệu hàng loạt').fill('2025-01-29 12:00\n1989-01-29 12:00\n2025-01-29 12:00')
  await page.getByRole('button', { name: 'Tính kết quả' }).click()
  const batch = page.getByRole('region', { name: 'Kết quả nghiên cứu' })
  await expect(batch).toContainText('3 dòng · 2 đầu vào khác nhau')
  await batch.getByText(/Dòng 1 ·/).click()
  await expect(batch.getByText(/Dương độn cục 3/).first()).toBeVisible()
  await expect(batch.getByText(/Dòng 2 · .* · Lỗi/)).toBeVisible()
  await expect(batch.getByText('Các bước tính').first()).toBeVisible()
})

test('matches Thất Chính ecliptic longitudes with the independent JPL observation', async ({ page }) => {
  await page.goto('/thien-van')
  await page.getByLabel('Ngày quan sát', { exact: true }).fill('2026-02-05')
  await page.getByRole('button', { name: 'Tính vị trí Thất Chính' }).click()
  const table = page.getByRole('table', { name: 'Vị trí Thất Chính' })
  await expect(table.locator('tbody tr')).toHaveCount(7)
  for (const [name, longitude, latitude] of [
    ['Mặt Trời', 316.3922765, -0.0000323],
    ['Mặt Trăng', 177.5585459, -1.6694452],
    ['Thủy Tinh', 326.9281367, -1.5386176],
  ] as const) {
    const row = table.getByRole('row', { name: new RegExp(name) })
    const cells = await row.getByRole('cell').allTextContents()
    expect(Math.abs(Number.parseFloat(cells[0]!) - longitude)).toBeLessThan(0.002)
    expect(Math.abs(Number.parseFloat(cells[1]!) - latitude)).toBeLessThan(0.002)
  }
})
