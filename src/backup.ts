import { z } from 'zod'
import { byId } from './bank'
import { db, type CourseDB } from './db'
const number = z.number().int().nonnegative(),
  key = z.string().min(1)
const qid = key.refine((id) => byId.has(id), 'Невідоме запитання')
const answer = z.enum(['a', 'b', 'c', 'd'])
const unique = (xs: string[]) => new Set(xs).size === xs.length
const attempt = z.object({
  id: key,
  session: key,
  qid,
  option: answer,
  correct: z.boolean(),
  at: number,
  duration: number,
  concepts: z.array(key),
})
const progress = z.object({
  id: qid,
  total: number,
  correct: number,
  streak: number,
  previous: answer,
  lastCorrect: z.boolean(),
  stage: number.max(5),
  due: number,
  lastSession: key,
})
const session = z
  .object({
    id: key,
    mode: z.enum(['study', 'exam', 'review']),
    title: key,
    ids: z.array(qid).min(1).refine(unique),
    orders: z.record(key, z.array(answer).length(4).refine(unique)),
    index: number,
    modified: number.optional(),
    started: number,
    finished: number,
    delayed: z.boolean(),
  })
  .refine(
    (s) =>
      s.index < s.ids.length &&
      s.ids.every((id) => s.orders[id]) &&
      (s.mode !== 'exam' || s.ids.length === 20) &&
      (!s.finished || s.finished >= s.started),
  )
const schema = z.object({
  format: z.literal('espanol-1200'),
  version: z.literal(1),
  contentVersion: z.literal('1'),
  attempts: z.array(attempt),
  progress: z.array(progress),
  concepts: z.array(z.object({ id: key, total: number, correct: number })),
  sessions: z.array(session),
  bookmarks: z.array(z.object({ id: qid })),
  settings: z.array(z.object({ key, value: z.string() })),
})
export type BackupData = z.infer<typeof schema>
const backupTables = [
  'sessions',
  'attempts',
  'progress',
  'concepts',
  'bookmarks',
  'settings',
] as const
export async function exportBackup(store: CourseDB = db) {
  return store.transaction(
    'r',
    backupTables.map((name) => store.table(name)),
    async () => ({
      format: 'espanol-1200',
      version: 1,
      contentVersion: '1',
      ...Object.fromEntries(
        await Promise.all(
          backupTables.map(async (name) => [name, await store.table(name).toArray()]),
        ),
      ),
    }),
  )
}
export function validateBackup(input: unknown) {
  const b = schema.parse(input)
  const sessions = new Map(b.sessions.map((s) => [s.id, s]))
  const invalid = () => {
    throw Error('Пошкоджені зв’язки між записами резервної копії.')
  }
  for (const rows of [b.sessions, b.attempts, b.progress, b.concepts, b.bookmarks])
    if (!unique(rows.map((r) => r.id))) invalid()
  if (!unique(b.settings.map((s) => s.key))) invalid()
  const attemptsById = new Map(b.attempts.map((a) => [a.id, a]))
  const sessionCounts = new Map<string, number>()
  const questionTotals = new Map<string, { total: number; correct: number }>()
  const conceptTotals = new Map<string, { total: number; correct: number }>()
  for (const a of b.attempts) {
    const q = byId.get(a.qid)!
    if (
      a.id !== a.session + '/' + a.qid ||
      !sessions.get(a.session)?.ids.includes(a.qid) ||
      a.correct !== (a.option === q.correctOptionId) ||
      a.concepts.join('|') !== q.conceptIds.join('|')
    )
      invalid()
    sessionCounts.set(a.session, (sessionCounts.get(a.session) ?? 0) + 1)
    const totals = questionTotals.get(a.qid) ?? { total: 0, correct: 0 }
    totals.total++
    totals.correct += Number(a.correct)
    questionTotals.set(a.qid, totals)
    for (const id of a.concepts) {
      const totals = conceptTotals.get(id) ?? { total: 0, correct: 0 }
      totals.total++
      totals.correct += Number(a.correct)
      conceptTotals.set(id, totals)
    }
  }
  for (const s of b.sessions) if (s.finished && sessionCounts.get(s.id) !== s.ids.length) invalid()
  if (b.progress.length !== questionTotals.size || b.concepts.length !== conceptTotals.size)
    invalid()
  for (const p of b.progress) {
    const totals = questionTotals.get(p.id),
      last = attemptsById.get(p.lastSession + '/' + p.id)
    if (
      totals?.total !== p.total ||
      totals.correct !== p.correct ||
      p.streak > p.correct ||
      last?.option !== p.previous ||
      last.correct !== p.lastCorrect
    )
      invalid()
  }
  for (const c of b.concepts) {
    const totals = conceptTotals.get(c.id)
    if (totals?.total !== c.total || totals.correct !== c.correct) invalid()
  }
  return b
}
// Called inside the caller's transaction after schema and reference validation.
export async function writeBackup(store: CourseDB, b: BackupData) {
  for (const name of backupTables) {
    await store.table(name).clear()
    await store.table(name).bulkAdd(b[name])
  }
}

export async function restore(input: unknown, store: CourseDB = db) {
  const b = validateBackup(input)
  await store.transaction('rw', store.tables, async () => {
    await writeBackup(store, b)
    await store.cloudMarks.clear()
  })
}
