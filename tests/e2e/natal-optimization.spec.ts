import { expect, test } from './session'

test('ranks real charts in a separate search and opens the exact scored candidate', async ({ page }) => {
  await page.goto('/truy-xuat-la-so')
  await expect(page.getByRole('link', { name: 'Truy xuất theo điều kiện' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await page.getByRole('link', { name: 'Tìm lá số tối ưu' }).click()
  await expect(page.getByRole('heading', { name: 'Tìm lá số theo tổ hợp cung và mục tiêu' })).toBeVisible()
  await page.getByLabel('Từ ngày').fill('1998-06-15')
  await page.getByLabel('Đến ngày').fill('1998-06-16')
  await page.getByRole('combobox', { name: 'Giới tính', exact: true }).selectOption('MALE')
  await page.getByLabel('Địa chi giờ').selectOption('6')
  await page.getByRole('button', { name: 'Chọn cả 12 cung' }).click()
  await page.getByLabel('Thêm mục tiêu').selectOption('finance')
  await page.getByLabel('Thêm mục tiêu').selectOption('career')
  await page.getByLabel('Kết hợp Cân Xương').check()
  await page.getByRole('button', { name: 'Nhân bản cấu hình' }).click()
  const payload = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/v1/charts/optimize') && response.request().method() === 'POST',
  )
  await page.getByRole('button', { name: 'Tìm và xếp hạng lá số' }).click()
  const response = await payload
  expect(response.ok()).toBe(true)
  const result = await response.json()
  expect(result.surveyed).toBe(2)
  expect(result.rankings).toHaveLength(2)
  expect(result.candidates[0].palaces).toHaveLength(12)
  const highest = result.rankings[0].candidates[0]
  const expected = result.candidates.find((candidate: { id: string }) => candidate.id === highest.id)
  await expect(page.getByRole('heading', { name: 'Kết quả tìm lá số tối ưu' })).toBeVisible()
  await page.getByRole('button', { name: 'Top cấu trúc lá số' }).click()
  await expect(page.getByLabel('Nhóm theo')).toBeVisible()
  await page.getByRole('button', { name: 'Top ứng viên' }).click()
  await page.getByRole('link', { name: 'Xem lá số' }).first().click()
  await expect(page).toHaveURL(new RegExp('date=' + expected.day.solarDate))
  await expect(page.getByRole('heading', { name: 'Điểm của ứng viên · Cấu hình 1' })).toBeVisible()
  await expect(page.locator('.chart-frame').getByText(expected.bureau, { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Về kết quả tối ưu' }).click()
  await expect(page.getByRole('heading', { name: 'Kết quả tìm lá số tối ưu' })).toBeVisible()
})

test('reference panels share the whole content width with horizontal weight tables', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 1000 })
  await page.goto('/nguon')
  const cards = page.locator('.reference-layout > section')
  await expect(cards).toHaveCount(5)
  const bounds = await cards.evaluateAll((nodes) =>
    nodes.map((node) => {
      const { width, left, top, bottom } = node.getBoundingClientRect()
      return { width, left, top, bottom }
    }),
  )
  for (const [i, box] of bounds.entries()) {
    expect(Math.abs(box.width - bounds[0]!.width)).toBeLessThan(1)
    expect(box.left).toBe(bounds[0]!.left)
    if (i > 0) expect(box.top).toBeGreaterThan(bounds[i - 1]!.bottom)
  }
  await expect(page.getByRole('heading', { name: 'Quy tắc Tử Vi và phép tính liên quan' })).toBeVisible()
  const tables = page.locator('.weight-reference-grid details')
  await expect(tables).toHaveCount(4)
  expect(
    await tables.evaluateAll((nodes) => new Set(nodes.map((node) => node.getBoundingClientRect().top)).size),
  ).toBe(1)
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.locator('.reference-layout').evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(
    390,
  )
  const footer = page.getByRole('contentinfo')
  await expect(footer).toContainText('TuVi Engine 5.0')
  await expect(footer).toContainText('UTC+07:00')
  await expect(footer.getByRole('link', { name: 'Nguồn tham khảo' })).toHaveAttribute('aria-current', 'page')
  expect(await footer.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(390)
  await footer.getByRole('link', { name: 'Truy xuất', exact: true }).click()
  await expect(page).toHaveURL(/\/truy-xuat-la-so$/)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.site-footer')).toBeHidden()
})
