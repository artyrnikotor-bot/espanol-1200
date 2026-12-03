import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

const prefix = '/espanol-1200/'
const mime: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
}

test('retains the current answer when an updated service worker activates', async ({ page }) => {
  const files = new Set(await readdir('dist', { recursive: true }))
  let workerVersion = 1
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    const name = url.pathname === prefix ? 'index.html' : url.pathname.slice(prefix.length)
    if (!url.pathname.startsWith(prefix) || !files.has(name)) {
      res.writeHead(404).end()
      return
    }
    const asset = await readFile(path.join('dist', name))
    res.setHeader('content-type', mime[path.extname(name)] ?? 'application/octet-stream')
    res.setHeader('cache-control', 'no-store')
    res.end(name === 'sw.js' ? asset.toString() + '\n// Test release ' + workerVersion : asset)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw Error('HTTP server unavailable')
    await page.goto('http://127.0.0.1:' + address.port + prefix + '#/topic/A1-01')
    await page.getByRole('button', { name: 'Почати спочатку · 20' }).click()
    await page.locator('.answer').first().click()
    await expect(page.locator('.feedback')).toBeVisible()
    const savedUrl = page.url()
    const feedback = await page.locator('.feedback strong').innerText()
    await page.goto(new URL('#/settings', savedUrl).href)
    await expect(page.getByText(/Готово до офлайн-навчання/)).toBeVisible()
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    workerVersion = 2
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update()
    })
    const update = page.getByRole('button', { name: 'Застосувати оновлення' })
    await expect(update).toBeVisible({ timeout: 15000 })
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), update.click()])
    await expect(update).toHaveCount(0, { timeout: 15000 })
    await page.goto(savedUrl)
    await expect(page.locator('.feedback strong')).toHaveText(feedback)
    await expect(page.locator('.answer:disabled')).toHaveCount(4)
  } finally {
    server.close()
    server.closeAllConnections()
  }
})

test('downloads and restores a backup and rejects a damaged file', async ({ page }, info) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true }),
  )
  await page.goto('./#/topic/A1-01')
  await page.getByRole('button', { name: 'Почати спочатку · 20' }).click()
  await page.locator('.answer').first().click()
  await expect(page.locator('.feedback')).toBeVisible()
  await page.goto('./#/backup')
  await page.getByRole('button', { name: 'Підготувати копію' }).click()
  const pendingDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Зберегти файл' }).click()
  const download = await pendingDownload
  const target = info.outputPath(download.suggestedFilename())
  await download.saveAs(target)
  const data = JSON.parse(await readFile(target, 'utf8'))
  expect(data.attempts).toHaveLength(1)
  expect(data.sessions).toHaveLength(1)
  const picker = page.getByLabel('Оберіть резервну копію')
  await picker.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByText(/Не вдалося відновити копію/)).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await picker.setInputFiles(target)
  await expect(page.getByText('Прогрес відновлено.')).toBeVisible()
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Продовжити', exact: true })).toBeVisible()
})
