import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import type { Topic } from '../../src/schema'
const t = JSON.parse(readFileSync('src/content/A1/A1-01.json', 'utf8')) as Topic
test('mobile study, feedback, lock, recovery, offline exam and progress', async ({
  page,
  context,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '¡Hola!' })).toBeVisible()
  await expect(page.getByText('Засвоєно 0 із 1200')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('home.png') })
  const accessibility = () =>
    new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect((await accessibility()).violations).toEqual([])
  await page.goto('./#/settings')
  await expect(page.getByText(/Готово до офлайн-навчання/)).toBeVisible()
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Налаштування', exact: true })).toBeVisible()
  await page.goto('./#/topics')
  await page.getByRole('button', { name: 'C2', exact: true }).click()
  await expect(page.locator('.topic-card')).toHaveCount(4)
  await page.locator('.topic-card').last().click()
  await expect(page.getByRole('heading', { name: 'Теорія' })).toBeVisible()
  await page.goto('./#/topic/A1-01')
  await page.getByRole('button', { name: 'Почати спочатку · 20' }).click()
  const opt = (n: number, correct: boolean) => {
    const q = t.questions[n],
      o = q.options.find((o) => (o.id === q.correctOptionId) === correct)!
    return page.locator('.answer').filter({ has: page.getByText(o.text, { exact: true }) })
  }
  await opt(0, false).click()
  await expect(page.locator('.answer.wrong')).toHaveCount(1)
  await expect(page.locator('.answer.right')).toHaveCount(1)
  await expect(page.locator('.answer:disabled')).toHaveCount(4)
  await expect(page.getByText(t.questions[0].explanationUk, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Зберегти запитання' }).click()
  await page.screenshot({ path: info.outputPath('question.png') })
  expect((await accessibility()).violations).toEqual([])
  await page.getByRole('button', { name: 'Далі' }).click()
  await opt(1, true).click()
  await expect(page.getByText('Правильно!', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.locator('.answer.right')).toHaveCount(1)
  await page.getByRole('button', { name: 'Назад', exact: true }).click()
  await expect(page.locator('.answer.wrong')).toHaveCount(1)
  await page.goto('./#/exam')
  await page.getByLabel('Джерело запитань').selectOption('mistakes')
  await expect(page.getByText(/Доступно 1\./)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Почати коротке повторення' })).toBeVisible()
  await page.getByLabel('Джерело запитань').selectOption('all')
  await page.getByLabel('Показати відповіді лише після завершення').check()
  await page.getByRole('button', { name: 'Почати іспит' }).click()
  for (let n = 0; n < 20; n++) {
    await page.locator('.answer').first().click()
    await expect(page.getByText('Відповідь збережено.', { exact: true })).toBeVisible()
    expect(await page.locator('.feedback').count()).toBe(0)
    await page.getByRole('button', { name: n === 19 ? 'Завершити' : 'Далі', exact: true }).click()
  }
  await expect(page.getByRole('heading', { name: 'Результат сесії' })).toBeVisible()
  await page.goto('./#/progress')
  await expect(page.getByRole('heading', { name: 'Завершені іспити · 1' })).toBeVisible()
  await page.goto('./#/saved')
  await expect(page.getByRole('button', { name: 'Почати повторення · 1' })).toBeVisible()
  expect(errors).toEqual([])
})
