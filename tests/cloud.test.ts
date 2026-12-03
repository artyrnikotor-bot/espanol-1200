import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { begin, db, submit, setBookmark, setTheme, moveCursor } from '../src/db'
import { questions } from '../src/bank'
import { applyReplicas, mergeReplicas, parseReplica, readReplica } from '../src/cloud/replica'
import { exportBackup } from '../src/backup'
const sub = 'test-user'
async function answered(correct: boolean) {
  const q = questions[0]
  const id = await begin([q], 'study', 'Тема')
  await submit(id, q.id, q.options.find((o) => (o.id === q.correctOptionId) === correct)!.id, 210)
  return readReplica(db, sub)
}
async function reset() {
  await db.delete()
  await db.open()
}
afterEach(reset)
it('combines disjoint offline sessions and derives counters once', async () => {
  const left = await answered(true)
  await reset()
  const right = await answered(false)
  const result = await applyReplicas(db, sub, [left])
  expect(result.data.attempts).toHaveLength(2)
  expect(result.data.progress[0]).toMatchObject({ total: 2, correct: 1 })
  expect(result.data.concepts[0]).toMatchObject({ total: 2, correct: 1 })
  expect(mergeReplicas([left, right])).toEqual(mergeReplicas([right, left]))
  expect(await applyReplicas(db, sub, [left, right])).toEqual(result)
})
it('converges on a single answer for concurrent responses to the same question', async () => {
  const first = await answered(false),
    second = structuredClone(first)
  const q = questions[0]
  second.data.attempts[0] = {
    ...second.data.attempts[0],
    option: q.correctOptionId,
    correct: true,
    at: first.data.attempts[0].at + 5000,
  }
  second.data.progress[0] = {
    ...second.data.progress[0],
    correct: 1,
    previous: q.correctOptionId,
    stage: 1,
    streak: 1,
    lastCorrect: true,
  }
  second.data.concepts.forEach((c) => (c.correct = 1))
  const merged = mergeReplicas([second, first])
  expect(merged.data.attempts).toEqual(first.data.attempts)
  expect(merged.data.progress[0].correct).toBe(0)
  expect(mergeReplicas([first, second])).toEqual(merged)
})
it('preserves removed bookmarks, current cursor and newer theme across stale uploads', async () => {
  const id = await begin(questions.slice(0, 2), 'study', 'Тема')
  await setBookmark(questions[0].id, true)
  await setTheme('dark')
  const old = await readReplica(db, sub)
  await setBookmark(questions[0].id, false)
  await moveCursor(id, 1)
  await setTheme('light')
  await applyReplicas(db, sub, [old])
  expect(await db.bookmarks.count()).toBe(0)
  expect((await db.sessions.get(id))?.index).toBe(1)
  expect((await db.settings.get('theme'))?.value).toBe('light')
  expect(await exportBackup()).not.toHaveProperty('cloudMeta')
})
it('rejects a foreign account or damaged data without altering progress', async () => {
  const original = await answered(true)
  expect(() => parseReplica(original, 'another-user')).toThrow()
  const invalid = structuredClone(original)
  invalid.data.attempts[0].id = 'invalid'
  expect(() => parseReplica(invalid, sub)).toThrow()
  await expect(applyReplicas(db, 'another-user', [original])).rejects.toThrow()
  expect(await readReplica(db, sub)).toEqual(original)
})
