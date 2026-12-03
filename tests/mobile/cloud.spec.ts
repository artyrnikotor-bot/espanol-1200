import { test, expect, type BrowserContext } from '@playwright/test'
import type { Replica } from '../../src/cloud/replica'

test.use({ serviceWorkers: 'block' })
test('Google Drive flow merges two devices, retains offline answers and isolates accounts', async ({
  browser,
  context,
  page,
  baseURL,
}) => {
  const files = new Map<
    string,
    { subject: string; writer: string; version: number; payload: Replica }
  >()
  let denied = false
  async function connectMock(ctx: BrowserContext, identity: () => string) {
    await ctx.route('**/google-config.json', (r) =>
      r.fulfill({ json: { clientId: '1234-fixture.apps.googleusercontent.com' } }),
    )
    await ctx.route('https://accounts.google.com/gsi/client', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: `window.google={accounts:{oauth2:{initTokenClient:config=>({requestAccessToken:()=>{
      if(!config.client_id.endsWith('.apps.googleusercontent.com'))throw Error('missing client');
      config.callback({access_token:'fixture-token',expires_in:3600,scope:config.scope});
    }})}}}`,
      }),
    )
    await ctx.route('https://www.googleapis.com/**', async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        subject = identity()
      if (req.method() === 'OPTIONS')
        return route.fulfill({
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET,POST,PATCH',
            'Access-Control-Allow-Headers': 'authorization,content-type',
          },
        })
      expect(req.headers().authorization).toBe('Bearer fixture-token')
      if (url.pathname.endsWith('/userinfo'))
        return route.fulfill({ json: { sub: subject, email: subject + '@example.com' } })
      if (denied) return route.fulfill({ status: 401, body: 'expired' })
      const id = url.pathname.split('/').pop()!
      if (req.method() === 'GET' && id === 'files') {
        expect(url.searchParams.get('spaces')).toBe('appDataFolder')
        return route.fulfill({
          json: {
            files: [...files.entries()]
              .filter(([, f]) => f.subject === subject)
              .map(([id, f]) => ({
                id,
                version: String(f.version),
                appProperties: { writer: f.writer },
              })),
          },
        })
      }
      if (req.method() === 'POST') {
        const boundary = req.headers()['content-type'].split('boundary=')[1]
        const parts = req.postData()!.split('--' + boundary)
        const json = (i: number) => JSON.parse(parts[i].split('\r\n\r\n')[1].trim())
        const meta = json(1),
          payload = json(2)
        expect(meta.parents).toEqual(['appDataFolder'])
        expect(payload.subject).toBe(subject)
        expect(JSON.stringify(payload)).not.toContain('fixture-token')
        files.set(crypto.randomUUID(), {
          subject,
          writer: meta.appProperties.writer,
          version: 1,
          payload,
        })
        return route.fulfill({ json: {} })
      }
      const file = files.get(id)
      if (!file || file.subject !== subject) return route.fulfill({ status: 404 })
      if (req.method() === 'PATCH') {
        file.payload = req.postDataJSON()
        file.version++
        return route.fulfill({ json: {} })
      }
      return route.fulfill({ json: file.payload })
    })
  }
  let who = 'student-a'
  await connectMock(context, () => who)
  async function login(p: typeof page) {
    await p.goto(baseURL + '#/cloud')
    await p.getByRole('button', { name: 'Continue with Google' }).click()
    await expect(p.getByText('Прогрес синхронізовано з Google Drive.')).toBeVisible({
      timeout: 15000,
    })
  }
  async function answer(p: typeof page, topic: string) {
    await p.goto(baseURL + '#/topic/' + topic)
    await p.getByRole('button', { name: 'Почати спочатку · 20' }).click()
    await p.locator('.answer').first().click()
    await expect(p.locator('.feedback')).toBeVisible()
  }
  await login(page)
  await answer(page, 'A1-01')
  await expect
    .poll(() => [...files.values()].some((f) => f.payload.data.attempts.length === 1))
    .toBe(true)
  const second = await browser.newContext({ serviceWorkers: 'block' })
  try {
    await connectMock(second, () => 'student-a')
    const p = await second.newPage()
    await login(p)
    await p.locator('.brand:visible').click()
    await expect(p.getByRole('link', { name: 'Продовжити', exact: true })).toBeVisible()
    await second.setOffline(true)
    await answer(p, 'A1-02')
    await second.setOffline(false)
    await p.goto(baseURL + '#/cloud')
    await p.getByRole('button', { name: 'Синхронізувати зараз' }).click()
    await expect
      .poll(() => [...files.values()].some((f) => f.payload.data.attempts.length === 2))
      .toBe(true)
    // The server may receive the upload before the UI finishes the sync.
    await expect(p.getByText('Прогрес синхронізовано з Google Drive.')).toBeVisible()
    denied = true
    // An automatic sync can already have replaced this control with the reconnect action.
    const reconnect = p.getByText(/Поновіть доступ до Google Drive/)
    await expect
      .poll(async () => {
        if (await reconnect.isVisible()) return true
        await p.getByRole('button', { name: 'Синхронізувати зараз' }).evaluateAll((buttons) => {
          const button = buttons[0] as HTMLButtonElement | undefined
          if (button && !button.disabled) button.click()
        })
        return await reconnect.isVisible()
      })
      .toBe(true)
    denied = false
    await p.reload()
    await expect(p.getByText('student-a@example.com', { exact: true })).toBeVisible()
    await p.locator('.brand:visible').click()
    await expect(p.getByRole('link', { name: 'Продовжити', exact: true })).toBeVisible()
    await expect(p.getByText('2', { exact: true }).filter({ visible: true })).toBeVisible()
  } finally {
    await second.close()
  }
  await page.goto(baseURL + '#/cloud')
  await page.getByRole('button', { name: 'Синхронізувати зараз' }).click()
  await expect(page.getByText('Прогрес синхронізовано з Google Drive.')).toBeVisible()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Вийти з акаунта' }).click()
  who = 'student-b'
  await login(page)
  expect(
    [...files.values()]
      .filter((f) => f.subject === who)
      .every((f) => !f.payload.data.attempts.length),
  ).toBe(true)
  await page.locator('.brand:visible').click()
  await expect(page.getByRole('link', { name: 'Продовжити', exact: true })).toHaveCount(0)
})
