import { expect, test } from '@playwright/test'

test('desktop reference grid uses the approved branch positions and visual tokens', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 743, height: 667 })
  await page.goto('/')
  const chart = page.locator('.branch-chart')
  await expect(page.locator('.sidebar')).toHaveCSS('width', '174px')
  await expect(page.locator('.brand')).toHaveCSS('background-color', 'rgb(32, 68, 59)')
  await expect(chart.locator('.branch-cell')).toHaveCount(12)
  await expect(chart.locator('[data-branch="5"]')).toHaveCSS('background-color', 'rgb(244, 226, 217)')
  await expect(chart.locator('[data-branch="0"]')).toHaveCSS('background-color', 'rgb(224, 234, 240)')
  await expect(chart.locator('.chart-center')).toHaveCSS('background-color', 'rgb(255, 253, 243)')
  const positions = await chart.evaluate(grid => {
    const cells = [...grid.querySelectorAll<HTMLElement>('.branch-cell')]
    return cells.sort((a, b) => a.offsetTop - b.offsetTop || a.offsetLeft - b.offsetLeft)
      .map(cell => Number(cell.dataset.branch))
  })
  expect(positions).toEqual([5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11])
  await expect(page.getByRole('navigation')).not.toContainText('Testering')
  await testInfo.attach('desktop reference viewport', { body: await page.screenshot(), contentType: 'image/png' })
})

test('compact header and chart apply all five theme palettes', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 587, height: 720 })
  await page.goto('/')
  const theme = page.locator('.mobile-theme').getByLabel('Giao diện')
  await expect(theme).toBeVisible()
  for (const [id, fire, paper] of [
    ['jade-gold', 'rgb(244, 226, 217)', 'rgb(255, 253, 243)'],
    ['porcelain-blue', 'rgb(242, 231, 233)', 'rgb(255, 255, 255)'],
    ['ink-wash', 'rgb(240, 240, 237)', 'rgb(252, 252, 248)'],
    ['black-vermilion', 'rgb(71, 39, 42)', 'rgb(41, 35, 38)'],
    ['antique-paper', 'rgb(240, 214, 189)', 'rgb(255, 243, 213)'],
  ]) {
    await theme.selectOption(id!)
    await expect(page.locator('[data-branch="5"]')).toHaveCSS('background-color', fire!)
    await expect(page.locator('.chart-center')).toHaveCSS('background-color', paper!)
  }
  await theme.selectOption('jade-gold')
  await testInfo.attach('compact reference viewport', { body: await page.screenshot(), contentType: 'image/png' })
})
