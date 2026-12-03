import type { Question } from './schema'
export type Progress = {
  id: string
  total: number
  correct: number
  streak: number
  previous: string
  lastCorrect: boolean
  stage: number
  due: number
  lastSession: string
}
export type Attempt = {
  id: string
  session: string
  qid: string
  option: string
  correct: boolean
  at: number
  duration: number
  concepts: string[]
}
export type Session = {
  id: string
  mode: 'study' | 'exam' | 'review'
  title: string
  ids: string[]
  orders: Record<string, string[]>
  index: number
  modified?: number
  started: number
  finished: number
  delayed: boolean
}
export const intervals = [1, 3, 7, 14, 30]
export function dayKey(time: number) {
  const d = new Date(time)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function plusDays(time: number, days: number) {
  const d = new Date(time)
  d.setDate(d.getDate() + days)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
export function updateProgress(p: Progress | undefined, a: Attempt): Progress {
  const advance = a.correct && (!p || (a.at >= p.due && p.lastSession !== a.session))
  const stage = a.correct ? Math.min(5, (p?.stage ?? 0) + (advance ? 1 : 0)) : 0
  const due =
    !a.correct || advance || !p ? plusDays(a.at, intervals[Math.max(0, stage - 1)]) : p.due
  return {
    id: a.qid,
    total: (p?.total ?? 0) + 1,
    correct: (p?.correct ?? 0) + Number(a.correct),
    streak: a.correct ? (p?.streak ?? 0) + 1 : 0,
    previous: a.option,
    lastCorrect: a.correct,
    stage,
    due,
    lastSession: a.session,
  }
}
export function status(p?: Progress, now = Date.now()) {
  if (!p) return 'Нове'
  if (!p.lastCorrect) return 'Помилка'
  if (p.due <= now) return 'На повторення'
  return p.stage === 5 ? 'Засвоєне' : 'Вивчається'
}
export function shuffle<T>(xs: readonly T[], random = Math.random): T[] {
  const items = [...xs]
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}
export type Concept = { id: string; total: number; correct: number }
export type Pool = 'all' | 'studied' | 'mistakes' | 'adaptive'
export function eligible(
  bank: Question[],
  levels: string[],
  topics: string[],
  pool: Pool,
  ps: Map<string, Progress>,
) {
  const studied = new Set(bank.filter((q) => ps.has(q.id)).map((q) => q.topicId))
  return bank.filter(
    (q) =>
      (!levels.length || levels.includes(q.level)) &&
      (!topics.length || topics.includes(q.topicId)) &&
      (pool !== 'studied' || studied.has(q.topicId)) &&
      (pool !== 'mistakes' || ps.get(q.id)?.lastCorrect === false),
  )
}
export function sample(
  bank: Question[],
  adaptive: boolean,
  ps: Map<string, Progress>,
  cs: Map<string, Concept>,
  now = Date.now(),
  random = Math.random,
) {
  if (!adaptive) return shuffle(bank, random).slice(0, 20)
  return bank
    .map((q) => {
      const p = ps.get(q.id)
      const weakness = Math.max(
        0,
        ...q.conceptIds.map((id) => {
          const c = cs.get(id)
          return c ? (c.total - c.correct) / (c.total + 1) : 0
        }),
      )
      const weight = 1 + (p && p.due <= now ? 5 : 0) + 4 * weakness + (p && !p.lastCorrect ? 2 : 0)
      return { q, rank: -Math.log(1 - random()) / weight }
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 20)
    .map((x) => x.q)
}
export function grade(score: number) {
  return score >= 19
    ? 'Відмінно'
    : score >= 17
      ? 'Добре'
      : score >= 15
        ? 'Задовільно'
        : score >= 12
          ? 'Потрібне повторення'
          : 'Недостатнє засвоєння матеріалу'
}
export function streak(attempts: Attempt[], now = Date.now()) {
  const days = new Set(attempts.map((a) => dayKey(a.at)))
  let d = days.has(dayKey(now)) ? now : plusDays(now, -1),
    n = 0
  while (days.has(dayKey(d))) {
    n++
    d = plusDays(d, -1)
  }
  return n
}
export function percent(n: number, d: number) {
  return d ? Math.round((100 * n) / d) : 0
}
