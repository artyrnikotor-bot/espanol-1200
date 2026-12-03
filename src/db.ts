import Dexie, { type Table } from 'dexie'
import { savedProfile, profileDatabase, type Profile } from './cloud/profile'
import { byId } from './bank'
import {
  shuffle,
  updateProgress,
  type Attempt,
  type Concept,
  type Progress,
  type Session,
} from './engine'
import type { Question } from './schema'
export class CourseDB extends Dexie {
  attempts!: Table<Attempt, string>
  progress!: Table<Progress, string>
  concepts!: Table<Concept, string>
  sessions!: Table<Session, string>
  bookmarks!: Table<{ id: string }, string>
  settings!: Table<{ key: string; value: string }, string>
  cloudMarks!: Table<{ id: string; at: number; present: boolean }, string>
  cloudMeta!: Table<{ key: string; value: string }, string>
  constructor(name = 'espanol-1200') {
    super(name)
    this.version(1).stores({
      attempts: 'id,session,qid,at',
      progress: 'id,due',
      concepts: 'id',
      sessions: 'id,started,finished',
      bookmarks: 'id',
      settings: 'key',
    })
    this.version(2)
      .stores({ sessions: 'id,started,finished,mode' })
      .upgrade((tx) =>
        tx
          .table('settings')
          .put({ key: 'contentVersion', value: '1' })
          .then(() => {}),
      )
    this.version(3).stores({ cloudMarks: 'id', cloudMeta: 'key' })
    this.on('populate', (tx) => tx.table('settings').put({ key: 'contentVersion', value: '1' }))
  }
}
const initialProfile = savedProfile()
export const guestDb = new CourseDB()
export let db = initialProfile ? new CourseDB(profileDatabase(initialProfile.sub)) : guestDb

export function selectDatabase(profile?: Profile) {
  const name = profile ? profileDatabase(profile.sub) : guestDb.name
  if (name === db.name) return
  db = profile ? new CourseDB(name) : guestDb
}

export async function setBookmark(id: string, present: boolean) {
  const store = db
  await store.transaction('rw', store.bookmarks, store.cloudMarks, async () => {
    const key = 'bookmark/' + id
    const old = await store.cloudMarks.get(key)
    await store.cloudMarks.put({ id: key, at: Math.max(Date.now(), (old?.at ?? 0) + 1), present })
    if (present) await store.bookmarks.put({ id })
    else await store.bookmarks.delete(id)
  })
}

export async function setTheme(value: string) {
  const store = db
  await store.transaction('rw', store.settings, store.cloudMarks, async () => {
    const id = 'setting/theme'
    const old = await store.cloudMarks.get(id)
    await store.cloudMarks.put({ id, at: Math.max(Date.now(), (old?.at ?? 0) + 1), present: true })
    await store.settings.put({ key: 'theme', value })
  })
}

export async function moveCursor(id: string, index: number) {
  return db.sessions
    .where('id')
    .equals(id)
    .modify((s) => {
      s.index = index
      s.modified = Math.max(Date.now(), (s.modified ?? s.started) + 1)
    })
}
export async function begin(qs: Question[], mode: Session['mode'], title: string, delayed = false) {
  if (!qs.length) throw Error('Немає запитань для цього режиму.')
  if (mode === 'exam' && qs.length !== 20) throw Error('Іспит має містити 20 запитань.')
  if (new Set(qs.map((q) => q.id)).size !== qs.length)
    throw Error('У сесії є повторювані запитання.')
  const s: Session = {
    id: crypto.randomUUID(),
    ids: qs.map((q) => q.id),
    orders: Object.fromEntries(qs.map((q) => [q.id, shuffle(q.options.map((o) => o.id))])),
    mode,
    title,
    index: 0,
    started: Date.now(),
    finished: 0,
    delayed,
  }
  await db.sessions.add(s)
  return s.id
}
export async function submit(sid: string, qid: string, option: string, duration: number) {
  const store = db
  return store.transaction(
    'rw',
    [store.attempts, store.progress, store.concepts, store.sessions],
    async () => {
      const s = await store.sessions.get(sid),
        q = byId.get(qid)
      if (
        !s ||
        s.finished ||
        !q ||
        s.ids[s.index] !== qid ||
        !q.options.some((o) => o.id === option)
      )
        return
      const id = sid + '/' + qid
      if (await store.attempts.get(id)) return
      const a: Attempt = {
        id,
        session: sid,
        qid,
        option,
        correct: option === q.correctOptionId,
        at: Date.now(),
        duration: Math.max(0, Math.round(duration)),
        concepts: q.conceptIds,
      }
      await store.attempts.add(a)
      await store.progress.put(updateProgress(await store.progress.get(qid), a))
      for (const id of q.conceptIds) {
        const c = await store.concepts.get(id)
        await store.concepts.put({
          id,
          total: (c?.total ?? 0) + 1,
          correct: (c?.correct ?? 0) + Number(a.correct),
        })
      }
    },
  )
}
export async function finish(s: Session) {
  const store = db
  await store.transaction('rw', [store.sessions, store.attempts], async () => {
    if ((await store.attempts.where('session').equals(s.id).count()) !== s.ids.length)
      throw Error('Спершу дайте відповідь на всі запитання.')
    if (!(await store.sessions.get(s.id))?.finished)
      await store.sessions.update(s.id, { finished: Date.now() })
  })
}
