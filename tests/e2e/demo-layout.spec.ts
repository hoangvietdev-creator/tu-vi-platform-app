import { expect, test } from '@playwright/test'

test('keeps the traditional branch positions inside the parchment frame', async ({ page }) => {
  await page.setViewportSize({ width: 1240, height: 900 })
  await page.goto('/')
  const chart = page.locator('.branch-chart')
  await expect(chart.locator('.branch-cell')).toHaveCount(12)
  await expect(chart.locator('.chart-center svg')).toHaveCount(0)
  await expect(page.locator('.chart-sheet')).toHaveCSS('background-image', /paper-.*webp/)
  await expect(page.locator('.chart-corner')).toHaveCount(4)
  expect(await page.locator('.chart-corner').first().evaluate(node => getComputedStyle(node, '::before').animationName)).toBe('metal-sheen')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await page.locator('.chart-corner').first().evaluate(node => getComputedStyle(node, '::before').animationName)).toBe('none')
  const positions = await chart.evaluate(grid => {
    const cells = [...grid.querySelectorAll<HTMLElement>('.branch-cell')]
    return cells.sort((a, b) => a.offsetTop - b.offsetTop || a.offsetLeft - b.offsetLeft)
      .map(cell => Number(cell.dataset.branch))
  })
  expect(positions).toEqual([5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11])
  await expect(page.getByRole('navigation')).not.toContainText('Testering')
})

test('keeps a populated chart readable on mobile and adjusts all palace rows together', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByLabel('Ngày sinh', { exact: true }).fill('1998-06-15')
  await page.getByLabel('Giờ sinh', { exact: true }).fill('12:30')
  await page.getByLabel('Giới tính').selectOption('MALE')
  await page.getByRole('button', { name: 'Lập lá số', exact: true }).click()
  const area = page.getByRole('region', { name: 'Lá số 12 cung' })
  await expect(area.locator('.chart-guardian')).toContainText('Kỳ Lân')
  await expect(page.getByText('Chú thích lá số')).toBeVisible()
  await expect(area.locator('.aux-stars').first()).toHaveCSS('font-size', '11px')
  const geometry = () => area.evaluate(grid => {
    const cells = [...grid.querySelectorAll<HTMLElement>('.branch-cell')]
    const sizes = cells.map(cell => cell.getBoundingClientRect())
    return {
      height: sizes[0]!.height,
      heightDifference: Math.max(...sizes.map(cell => cell.height)) - Math.min(...sizes.map(cell => cell.height)),
      widthDifference: Math.max(...sizes.map(cell => cell.width)) - Math.min(...sizes.map(cell => cell.width)),
      canScroll: grid.scrollWidth > grid.clientWidth,
      overflow: cells.some(cell => {
        const footer = cell.querySelector('.palace-footer')!.getBoundingClientRect()
        const stars = cell.querySelector('.aux-stars')!.getBoundingClientRect()
        return cell.scrollWidth > cell.clientWidth || stars.bottom > footer.top
      }),
    }
  })
  const before = await geometry()
  expect(before).toMatchObject({ canScroll: true, overflow: false })
  expect(before.heightDifference).toBeLessThan(1)
  expect(before.widthDifference).toBeLessThan(1)
  const slider = page.getByRole('slider', { name: 'Chiều cao ô cung' })
  await slider.press('End')
  const expanded = await geometry()
  expect(expanded.height).toBeGreaterThan(before.height)
  expect(expanded.heightDifference).toBeLessThan(1)
  await page.getByRole('button', { name: 'Đặt lại' }).click()
  expect((await geometry()).height).toBe(before.height)
  const drag = page.locator('.chart-drag')
  await drag.scrollIntoViewIfNeeded()
  const bounds = (await drag.boundingBox())!
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2 + 64)
  await page.mouse.up()
  expect((await geometry()).height).toBeGreaterThan(before.height)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  const theme = page.locator('.appearance-bar').getByLabel('Giao diện')
  for (const id of ['jade-gold', 'black-vermilion', 'porcelain-blue', 'ink-wash', 'antique-paper']) {
    await theme.selectOption(id)
    await expect(page.locator('html')).toHaveAttribute('data-theme', id)
    await expect(page.locator('.guardian-art')).toHaveCount(1)
    await expect(page.locator('.ink-wayfarer')).toHaveCSS('display', id === 'ink-wash' ? 'block' : 'none')
    await expect(area.locator('.chart-guardian')).toHaveAttribute('data-guardian', 'earth')
  }
  await page.getByRole('button', { name: 'Chế độ đêm' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-luminance', 'night')
})
