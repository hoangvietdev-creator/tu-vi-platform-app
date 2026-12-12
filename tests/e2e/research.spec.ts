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
