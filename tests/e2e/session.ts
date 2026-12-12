import { test as base } from '@playwright/test'

export { expect } from '@playwright/test'
export const test = base.extend({
  storageState: async ({}, use) => {
    const path = process.env.TUVI_E2E_STATE
    if (!path) throw new Error('Playwright did not initialize the account session.')
    await use(path)
  },
})
