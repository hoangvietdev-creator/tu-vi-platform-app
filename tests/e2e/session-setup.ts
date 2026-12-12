import { randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from '@playwright/test'
import type { FullConfig } from '@playwright/test'

export default async function setup(config: FullConfig) {
  const folder = await mkdtemp(join(tmpdir(), 'tuvi-suite-'))
  const baseURL = config.projects[0]?.use.baseURL
  const session = await request.newContext({ baseURL })
  const username = 'browser_' + randomBytes(8).toString('hex')
  const password = 'test-' + randomBytes(20).toString('hex')
  async function auth(
    route: string,
    input: { data?: Record<string, string>; form?: Record<string, string> },
  ) {
    const csrf = await session.get('/api/v1/chat/csrf')
    if (!csrf.ok()) throw new Error(`CSRF endpoint returned ${csrf.status()}`)
    const response = await session.post('/api/v1/chat/' + route, {
      ...input,
      headers: { 'X-CSRF-TOKEN': (await csrf.json()).token },
    })
    if (!response.ok()) throw new Error(`Test session ${route} returned ${response.status()}`)
  }
  try {
    await auth('register', { data: { username, password } })
    await auth('login', { form: { username, password } })
    const path = join(folder, 'session.json')
    await session.storageState({ path })
    process.env.TUVI_E2E_STATE = path
    process.env.TUVI_E2E_USERNAME = username
  } catch (failure) {
    await rm(folder, { recursive: true, force: true })
    throw failure
  } finally {
    await session.dispose()
  }
  return () => rm(folder, { recursive: true, force: true })
}
