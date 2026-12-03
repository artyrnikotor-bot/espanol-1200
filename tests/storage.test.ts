import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, expect, it } from 'vitest'
import { db, begin, submit, finish, CourseDB } from '../src/db'
import { questions } from '../src/bank'
import { exportBackup, restore, validateBackup } from '../src/backup'
const q = questions[0]
afterEach(async () => {
  await db.delete()
  await db.open()
})
it('serializes competing submissions and records concepts and outcomes', async () => {
  const id = await begin([q], 'study', 'Тема')
  const wrong = q.options.find((o) => o.id !== q.correctOptionId)!.id
  await Promise.all([submit(id, q.id, wrong, 1500), submit(id, q.id, q.correctOptionId, 850)])
  expect(await db.attempts.count()).toBe(1)
  expect(await db.progress.get(q.id)).toMatchObject({
    total: 1,
    correct: 0,
    previous: wrong,
    stage: 0,
  })
  expect(await db.concepts.get(q.conceptIds[0])).toMatchObject({ total: 1, correct: 0 })
  await finish((await db.sessions.get(id))!)
  await submit(id, q.id, q.correctOptionId, 4)
  expect(await db.attempts.count()).toBe(1)
})
it('recovers session order and cursor across close/open and prevents premature completion', async () => {
  const qs = questions.slice(0, 2),
    id = await begin(qs, 'study', 'Тема')
  const s = (await db.sessions.get(id))!
  await expect(finish(s)).rejects.toThrow()
  await submit(id, qs[0].id, qs[0].correctOptionId, 1400)
  await db.sessions.update(id, { index: 1 })
  db.close()
  await db.open()
  expect(await db.sessions.get(id)).toMatchObject({ orders: s.orders, index: 1 })
  expect(await db.attempts.count()).toBe(1)
  expect((await db.progress.get(q.id))?.correct).toBe(1)
})
it('restores a full backup atomically and rejects damaged references and versions', async () => {
  const id = await begin([q], 'study', 'Практика')
  await submit(id, q.id, q.correctOptionId, 200)
  await finish((await db.sessions.get(id))!)
  await db.bookmarks.put({ id: q.id })
  await db.settings.put({ key: 'theme', value: 'dark' })
  const b = validateBackup(await exportBackup())
  await db.delete()
  await db.open()
  await restore(JSON.parse(JSON.stringify(b)))
  expect(await exportBackup()).toEqual(b)
  for (const bad of [
    { ...b, version: 333 },
    { ...b, sessions: [] },
    { ...b, attempts: [{ ...b.attempts[0], option: 'e' }] },
    { ...b, sessions: [{ ...b.sessions[0], orders: {} }] },
  ]) {
    await expect(restore(bad)).rejects.toThrow()
    expect(await exportBackup()).toEqual(b)
  }
})
it('migrates version one without losing progress, sessions, settings or bookmarks', async () => {
  const name = 'es-legacy-test',
    legacy = new Dexie(name)
  legacy.version(1).stores({
    attempts: 'id,session,qid,at',
    progress: 'id,due',
    concepts: 'id',
    sessions: 'id,started,finished',
    bookmarks: 'id',
    settings: 'key',
  })
  const id = await begin([q], 'study', 'Практика')
  await submit(id, q.id, q.correctOptionId, 33)
  const p = await db.progress.get(q.id),
    s = await db.sessions.get(id)
  await legacy.table('sessions').put(s)
  await legacy.table('progress').put(p)
  await legacy.table('bookmarks').put({ id: q.id })
  await legacy.table('settings').put({ key: 'theme', value: 'dark' })
  legacy.close()
  const upgraded = new CourseDB(name)
  await upgraded.open()
  expect(await upgraded.progress.get(q.id)).toEqual(p)
  expect(await upgraded.sessions.get(id)).toEqual(s)
  expect(await upgraded.bookmarks.count()).toBe(1)
  expect((await upgraded.settings.get('theme'))?.value).toBe('dark')
  expect((await upgraded.settings.get('contentVersion'))?.value).toBe('1')
  await upgraded.delete()
})
