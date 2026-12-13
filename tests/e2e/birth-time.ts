import type { Locator, Page } from '@playwright/test'

export async function selectBirthTime(scope: Page | Locator, time: string) {
  const [hour, minute] = time.replace(':', '').match(/.{2}/g) ?? []
  if (!hour || !minute) throw new Error('Expected hours and minutes')
  await scope.getByLabel('Giờ (24 giờ)', { exact: true }).selectOption(hour)
  await scope.getByLabel('Phút', { exact: true }).selectOption(minute)
}
