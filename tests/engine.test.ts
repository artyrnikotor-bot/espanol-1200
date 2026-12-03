import { describe, it, expect } from 'vitest'
import { questions, topics } from '../src/bank'
import {
  eligible,
  sample,
  shuffle,
  grade,
  intervals,
  plusDays,
  status,
  streak,
  updateProgress,
  type Attempt,
  type Progress,
} from '../src/engine'
import { categories, topicSchema } from '../src/schema'
const first = questions[0]
const answer = (correct: boolean, at: number, session = 's'): Attempt => ({
  id: session + '/' + first.id,
  qid: first.id,
  correct,
  at,
  session,
  duration: 3500,
  option: 'a',
  concepts: first.conceptIds,
})
describe('published bank', () => {
  it('contains 60 complete topics and globally stable identifiers', () => {
    expect(topics).toHaveLength(60)
    expect(new Set(questions.map((q) => q.id)).size).toBe(1200)
    for (const t of topics) expect(topicSchema.safeParse(t).success, t.id).toBe(true)
    expect(categories.map((c) => questions.filter((q) => q.type === c).length)).toEqual([
      300, 240, 180, 240, 120, 120,
    ])
  })
  it('shuffles options without changing the answer key or source array', () => {
    const opts = first.options.map((o) => o.id),
      mixed = shuffle(opts, () => 0)
    expect(mixed).not.toEqual(opts)
    expect(mixed.slice().sort()).toEqual([...opts].sort())
    expect(
      first.options.find((o) => o.id === mixed[mixed.indexOf(first.correctOptionId)])?.id,
    ).toBe(first.correctOptionId)
  })
})
describe('exams and reviews', () => {
  const ps = new Map([[first.id, updateProgress(undefined, answer(false, 1))]])
  it('intersects level/topic filters and returns only eligible questions', () => {
    expect(eligible(questions, ['A1'], [first.topicId], 'all', ps)).toHaveLength(20)
    expect(eligible(questions, ['C2'], [first.topicId], 'all', ps)).toHaveLength(0)
    expect(eligible(questions, [], [], 'studied', ps)).toHaveLength(20)
    expect(eligible(questions, [], [], 'mistakes', ps)).toEqual([first])
  })
  it.each([true, false])(
    'samples without replacement and preserves short pools (%s)',
    (adaptive) => {
      const result = sample(questions, adaptive, ps, new Map())
      expect(new Set(result.map((q) => q.id)).size).toBe(20)
      expect(sample([first], adaptive, ps, new Map())).toEqual([first])
    },
  )
  it('gives due and weak items higher priority at equal random draws', () => {
    const bank = questions.slice(0, 40),
      q = bank[39],
      p = updateProgress(undefined, { ...answer(false, 1), qid: q.id })
    expect(sample(bank, true, new Map([[q.id, p]]), new Map(), Date.now(), () => 0.5)[0]).toBe(q)
  })
  it.each([
    [0, 'Недостатнє засвоєння матеріалу'],
    [12, 'Потрібне повторення'],
    [15, 'Задовільно'],
    [17, 'Добре'],
    [19, 'Відмінно'],
    [20, 'Відмінно'],
  ])('assigns the correct grade for %s', (n, label) => expect(grade(Number(n))).toBe(label))
})
describe('scheduled retrieval', () => {
  const now = new Date(2026, 1, 1, 19).getTime()
  it('advances at most once per scheduled day and session', () => {
    let p = updateProgress(undefined, answer(true, now))
    expect(status(p, now)).toBe('Вивчається')
    const same = updateProgress(p, answer(true, p.due, 's'))
    expect(same.stage).toBe(1)
    expect(updateProgress(p, answer(true, p.due - 1, 'early')).stage).toBe(1)
    for (let stage = 2; stage <= 5; stage++) {
      const due = p.due
      p = updateProgress(p, answer(true, due, 'r' + stage))
      expect(p.stage).toBe(stage)
      expect(p.due).toBe(plusDays(due, intervals[stage - 1]))
    }
    expect(status(p, p.due - 1)).toBe('Засвоєне')
    expect(status(p, p.due)).toBe('На повторення')
    const reset = updateProgress(p, answer(false, p.due, 'wrong'))
    expect(reset.stage).toBe(0)
    expect(reset.due).toBe(plusDays(p.due, 1))
    expect(status(reset)).toBe('Помилка')
  })
  it('counts unique local days including a streak ending yesterday', () => {
    const a = [answer(true, now), answer(true, now), answer(false, plusDays(now, -1))]
    expect(streak(a, now)).toBe(2)
    expect(streak(a, plusDays(now, 1))).toBe(2)
    expect(streak(a, plusDays(now, 2))).toBe(0)
  })
})
