import { selectBirthTime } from './birth-time'
import { expect, test } from './session'

test('keeps the chart positions, reduces motion and moves the page title to the compact bar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1240, height: 900 })
  await page.goto('/')
  const chart = page.locator('.branch-chart')
  await expect(chart.locator('.branch-cell')).toHaveCount(12)
  await expect(chart.locator('.chart-center svg')).toHaveCount(0)
  await expect(chart.locator('.zodiac-icon')).toHaveCount(12)
  const frame = page.locator('.chart-metal-frame')
  await expect(frame).toBeVisible()
  expect(await frame.evaluate((node) => getComputedStyle(node, '::after').animationName)).toBe(
    'chart-frame-lap',
  )
  const frameBounds = (await frame.boundingBox())!
  const chartBounds = (await chart.boundingBox())!
  expect(chartBounds.x).toBeGreaterThan(frameBounds.x)
  expect(chartBounds.x + chartBounds.width).toBeLessThan(frameBounds.x + frameBounds.width)
  await expect(chart).toHaveCSS('border-top-color', 'rgb(205, 208, 211)')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(frame).toBeHidden()
  await page.emulateMedia({ media: 'print', reducedMotion: 'no-preference' })
  await expect(frame).toBeHidden()
  await expect(chart.locator('.zodiac-icon').first()).toBeVisible()
  await page.emulateMedia({ media: 'screen' })
  const positions = await chart.evaluate((grid) => {
    const cells = [...grid.querySelectorAll<HTMLElement>('.branch-cell')]
    return cells
      .sort((a, b) => a.offsetTop - b.offsetTop || a.offsetLeft - b.offsetLeft)
      .map((cell) => Number(cell.dataset.branch))
  })
  expect(positions).toEqual([5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11])
  await expect(page.locator('.appearance-bar h1')).toHaveText('Lập lá số')
  await expect(page.getByRole('navigation').filter({ hasText: 'Testering' })).toHaveCount(0)
})

test('fits twelve coloured palaces at 320px and keeps their palette across desktop themes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('/')
  await page.getByLabel('Ngày sinh', { exact: true }).fill('1998-06-15')
  await selectBirthTime(page, '0110')
  await expect(page.locator('input[name=time]')).toHaveValue('01:10')
  await page.getByLabel('Họ tên', { exact: true }).fill('Nguyễn Thảo')
  await page.getByLabel('Giới tính').selectOption('MALE')
  await page.getByRole('button', { name: 'Lập lá số', exact: true }).click()
  const area = page.getByRole('region', { name: 'Lá số 12 cung' })
  await expect(area.locator('.chart-center h2')).toHaveText('Lá số Tử Vi')
  await expect(area.locator('.chart-center')).toContainText('Nguyễn Thảo')
  await expect(area.locator('.chart-center')).toContainText('Chủ mệnh')
  await expect(area.locator('.chart-center')).toContainText('Chủ thân')
  await expect(area.locator('.chart-center')).toContainText('Lai nhân cung')
  const center = area.locator('.chart-center')
  await expect(center).toHaveCSS('background-image', 'none')
  await expect(center.locator('dd').last()).toHaveCSS('color', 'rgb(139, 41, 41)')
  expect(
    await center.evaluate(
      (node) =>
        node.getBoundingClientRect().bottom - node.querySelector('dl')!.getBoundingClientRect().bottom,
    ),
  ).toBeGreaterThanOrEqual(16)
  const palette = await area.locator('.branch-cell').evaluateAll((cells) => {
    function luminance(color: string) {
      const channels = color.match(/\d+/g)!.map((channel) => {
        const value = Number(channel) / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      })
      return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722
    }
    return cells.map((cell) => {
      const background = getComputedStyle(cell).backgroundColor
      const contrast = [
        ...cell.querySelectorAll('[data-phase], [data-dignity], .palace-heading strong, .palace-footer > *'),
      ].map((star) => {
        const ink = luminance(getComputedStyle(star).color)
        const paper = luminance(background)
        return (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05)
      })
      return { element: cell.getAttribute('data-element'), background, contrast }
    })
  })
  expect(new Set(palette.map((cell) => cell.element)).size).toBe(5)
  expect(new Set(palette.map((cell) => cell.background)).size).toBe(5)
  expect(Math.min(...palette.flatMap((cell) => cell.contrast))).toBeGreaterThan(4.5)
  await expect(page.getByText('Chú thích lá số')).toBeVisible()
  await expect(page.getByRole('slider', { name: 'Chiều cao ô cung' })).toHaveCount(0)
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    const toolbar = page.locator('.appearance-bar')
    const modeToggle = toolbar.getByRole('button', { name: 'Dark mode' })
    await expect(modeToggle).toHaveText('')
    await expect(toolbar.locator('h1 + button + button')).toHaveAccessibleName('Giao diện')
    const titlePosition = await toolbar.getByRole('heading').boundingBox()
    const togglePosition = await modeToggle.boundingBox()
    expect(togglePosition!.x).toBeGreaterThan(titlePosition!.x)
    const geometry = await area.evaluate((grid) => {
      const cells = [...grid.querySelectorAll<HTMLElement>('.branch-cell')]
      const heights = cells.map((cell) => cell.getBoundingClientRect().height)
      return {
        difference: Math.max(...heights) - Math.min(...heights),
        crop: grid.scrollWidth - grid.clientWidth,
        outside: document.documentElement.scrollWidth,
      }
    })
    expect(geometry.difference).toBeLessThan(1)
    expect(geometry.crop).toBeLessThanOrEqual(1)
    expect(geometry.outside).toBeLessThanOrEqual(width)
  }
  await page.getByRole('button', { name: 'Giao diện' }).click()
  await page.getByRole('button', { name: 'Thủy', exact: true }).click()
  expect(
    await area
      .locator('.branch-cell')
      .evaluateAll((cells) => cells.map((cell) => getComputedStyle(cell).backgroundColor)),
  ).toEqual(palette.map((cell) => cell.background))
  const modeToggle = page.getByRole('button', { name: 'Dark mode' })
  await expect(modeToggle).toHaveAttribute('aria-pressed', 'false')
  await modeToggle.press('Space')
  await expect(modeToggle).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Ngôn ngữ').selectOption('zh-TW')
  await expect(page.locator('.appearance-bar h1')).toHaveText('排命盤')
  await expect(page.getByLabel('出生日期')).toHaveValue('1998-06-15')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW')
  await expect(page.locator('html')).toHaveAttribute('data-luminance', 'night')
})

test('aligns four real calculation results in the comparison workspace', async ({ page, request }) => {
  const dates = ['1998-06-15', '1992-08-17', '2001-07-16', '2002-10-15']
  const charts = await Promise.all(
    dates.map(async (date, index) => {
      const birth = { date, time: '12:30', gender: 'MALE' }
      const response = await request.post('/api/v1/charts/natal', { data: birth })
      expect(response.ok()).toBeTruthy()
      const result = await response.json()
      return {
        birth,
        result,
        chart: result.chart,
        ruleVersion: result.ruleVersion,
        id: 'test-' + index,
        label: 'Hồ sơ ' + (index + 1),
        name: 'Hồ sơ ' + (index + 1),
        savedAt: '',
        forecastYear: '',
      }
    }),
  )
  await page.addInitScript(
    ({ records, owner }) => localStorage.setItem('tuvi.local-charts.v1:' + owner, JSON.stringify(records)),
    { records: charts, owner: process.env.TUVI_E2E_USERNAME },
  )
  await page.goto('/so-sanh')
  const choices = page.getByRole('checkbox')
  await expect(choices).toHaveCount(4)
  for (const choice of await choices.all()) await choice.check()
  const sheets = page.locator('.comparison-grid .branch-chart')
  await expect(sheets).toHaveCount(4)
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: 840 })
    const result = await sheets.evaluateAll((items) =>
      items.map((item) => {
        const dimensions = item.getBoundingClientRect()
        return {
          width: dimensions.width,
          height: dimensions.height,
          overflow:
            (item.closest('.chart-scroll')?.scrollWidth ?? 0) -
            (item.closest('.chart-scroll')?.clientWidth ?? 0),
        }
      }),
    )
    for (const sheet of result) {
      expect(Math.abs(sheet.width - result[0]!.width)).toBeLessThan(1)
      expect(Math.abs(sheet.height - result[0]!.height)).toBeLessThan(1)
      expect(sheet.overflow).toBeLessThanOrEqual(1)
    }
  }
})
