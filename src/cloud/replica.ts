import { z } from 'zod'
import { byId } from '../bank'
import { exportBackup, validateBackup, writeBackup, type BackupData } from '../backup'
import type { CourseDB } from '../db'
import { updateProgress, type Attempt, type Progress, type Concept, type Session } from '../engine'

const marks = z.array(
  z.object({
    id: z
      .string()
      .refine(
        (id) => id === 'setting/theme' || (id.startsWith('bookmark/') && byId.has(id.slice(9))),
      ),
    at: z.number().int().nonnegative(),
    present: z.boolean(),
  }),
)
type Mark = z.infer<typeof marks>[number]
export type Replica = {
  format: 'espanol-1200-drive'
  version: 1
  subject: string
  data: BackupData
  marks: Mark[]
}
const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const byKey = <T extends { id: string }>(xs: Iterable<T>) =>
  [...xs].sort((a, b) => order(a.id, b.id))

export function parseReplica(input: unknown, subject: string): Replica {
  const value = z
    .object({
      format: z.literal('espanol-1200-drive'),
      version: z.literal(1),
      subject: z.literal(subject),
      data: z.unknown(),
      marks,
    })
    .parse(input)
  const data = validateBackup(value.data)
  const saved = new Set(data.bookmarks.map((row) => row.id))
  const keys = new Set<string>()
  for (const mark of value.marks) {
    if (keys.has(mark.id)) throw Error('Повтор мітки у хмарній копії.')
    keys.add(mark.id)
    if (mark.id.startsWith('bookmark/') && saved.has(mark.id.slice(9)) !== mark.present)
      throw Error('Пошкоджені закладки у хмарній копії.')
  }
  return { ...value, data }
}

export async function readReplica(store: CourseDB, subject: string): Promise<Replica> {
  return store.transaction('r', store.tables, async () => {
    const data = validateBackup(await exportBackup(store))
    data.settings = data.settings.filter((s) => s.key === 'contentVersion' || s.key === 'theme')
    return {
      format: 'espanol-1200-drive',
      version: 1,
      subject,
      data,
      marks: await store.cloudMarks.toArray(),
    }
  })
}

// Every device owns its Drive file. Merge immutable attempt IDs before deriving
// counters; two devices can answer the same saved question while both are offline.
export function mergeReplicas(replicas: Replica[]): Replica {
  const subject = replicas[0].subject
  const attempts = new Map<string, Attempt>(),
    sessions = new Map<string, Session>()
  const selections = new Map<string, { mark: Mark; value: string }>()
  function pick(mark: Mark, value: string) {
    const old = selections.get(mark.id)
    if (
      !old ||
      mark.at > old.mark.at ||
      (mark.at === old.mark.at &&
        (Number(mark.present) < Number(old.mark.present) ||
          (mark.present === old.mark.present && value > old.value)))
    )
      selections.set(mark.id, { mark, value })
  }
  for (const r of replicas) {
    if (r.subject !== subject) throw Error('Хмарна копія належить іншому акаунту.')
    for (const a of r.data.attempts) {
      const old = attempts.get(a.id)
      if (!old || a.at < old.at || (a.at === old.at && JSON.stringify(a) < JSON.stringify(old)))
        attempts.set(a.id, a)
    }
    for (const s of r.data.sessions) {
      const old = sessions.get(s.id)
      if (!old) {
        sessions.set(s.id, s)
        continue
      }
      if (
        JSON.stringify(old.ids) !== JSON.stringify(s.ids) ||
        Object.keys(old.orders).some((id) => old.orders[id].join() !== s.orders[id]?.join())
      )
        throw Error('Конфлікт структури сесії.')
      const time = (x: Session) => x.modified ?? x.started
      const chosen = time(s) > time(old) || (time(s) === time(old) && s.index > old.index) ? s : old
      sessions.set(s.id, { ...chosen, finished: Math.max(s.finished, old.finished) })
    }
    const stamps = new Map(r.marks.map((m) => [m.id, m]))
    for (const b of r.data.bookmarks) {
      const id = 'bookmark/' + b.id
      pick(stamps.get(id) ?? { id, at: 0, present: true }, '')
    }
    for (const m of r.marks) if (!m.present) pick(m, '')
    const theme = r.data.settings.find((s) => s.key === 'theme')?.value
    if (theme)
      pick(stamps.get('setting/theme') ?? { id: 'setting/theme', at: 0, present: true }, theme)
  }
  const progress = new Map<string, Progress>(),
    concepts = new Map<string, Concept>()
  const histories = new Map<string, Attempt[]>()
  for (const a of [...attempts.values()].sort((a, b) => a.at - b.at || order(a.id, b.id))) {
    const history = histories.get(a.qid) ?? []
    history.push(a)
    histories.set(a.qid, history)
    progress.set(a.qid, updateProgress(progress.get(a.qid), a))
    for (const id of a.concepts) {
      const c = concepts.get(id) ?? { id, correct: 0, total: 0 }
      c.total++
      c.correct += Number(a.correct)
      concepts.set(id, c)
    }
  }
  // Preserve the originating device's scheduled local dates when its full
  // question history survived. Recompute only genuinely combined histories.
  const preserved = new Map<string, Progress>()
  for (const r of replicas) {
    const unchanged = new Map<string, number>()
    for (const a of r.data.attempts)
      if (JSON.stringify(a) === JSON.stringify(attempts.get(a.id)))
        unchanged.set(a.qid, (unchanged.get(a.qid) ?? 0) + 1)
    for (const p of r.data.progress) {
      if (p.total !== histories.get(p.id)?.length || p.total !== unchanged.get(p.id)) continue
      const old = preserved.get(p.id)
      if (!old || JSON.stringify(p) < JSON.stringify(old)) preserved.set(p.id, p)
    }
  }
  for (const p of preserved.values()) progress.set(p.id, p)
  const allMarks = byKey([...selections.values()].map((s) => s.mark))
  const settings = [{ key: 'contentVersion', value: '1' }]
  const theme = selections.get('setting/theme')
  if (theme?.mark.present) settings.push({ key: 'theme', value: theme.value })
  const data = validateBackup({
    format: 'espanol-1200',
    version: 1,
    contentVersion: '1',
    sessions: byKey(sessions.values()),
    attempts: byKey(attempts.values()),
    progress: byKey(progress.values()),
    concepts: byKey(concepts.values()),
    bookmarks: allMarks
      .filter((m) => m.present && m.id.startsWith('bookmark/'))
      .map((m) => ({ id: m.id.slice(9) })),
    settings,
  })
  return { format: 'espanol-1200-drive', version: 1, subject, data, marks: allMarks }
}

export async function applyReplicas(store: CourseDB, subject: string, remote: Replica[]) {
  return store.transaction('rw', store.tables, async () => {
    const local = await readReplica(store, subject)
    const merged = mergeReplicas([local, ...remote])
    if (JSON.stringify(local.data) !== JSON.stringify(merged.data))
      await writeBackup(store, merged.data)
    if (JSON.stringify(local.marks) !== JSON.stringify(merged.marks)) {
      await store.cloudMarks.clear()
      await store.cloudMarks.bulkPut(merged.marks)
    }
    return merged
  })
}
