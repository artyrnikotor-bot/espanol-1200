import { useState } from 'react'
import { ArrowRight, Timer } from 'lucide-react'
import { topics, questions } from './bank'
import { levels } from './schema'
import { eligible, sample, type Pool } from './engine'
import { PageTitle, start, type Data } from './ui'
export function Exam({ d }: { d: Data }) {
  const [ls, setLs] = useState<string[]>(['A1']),
    [ts, setTs] = useState<string[]>([]),
    [pool, setPool] = useState<Pool>('all'),
    [delayed, setDelayed] = useState(false)
  const qs = eligible(questions, ls, ts, pool, d.ps)
  const changeLevel = (v: string[]) => {
    setLs(v)
    setTs(ts.filter((id) => !v.length || v.includes(id.slice(0, 2))))
  }
  const toggle = (xs: string[], v: string) =>
    xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]
  return (
    <>
      <PageTitle title="Тести">Перевірте знання у випадковому іспиті.</PageTitle>
      <section className="panel exam">
        <h2>
          <Timer /> Налаштувати іспит
        </h2>
        <fieldset>
          <legend>Рівні</legend>
          <div className="chips">
            <button aria-pressed={!ls.length} onClick={() => changeLevel([])}>
              Усі рівні
            </button>
            {levels.map((l) => (
              <button
                key={l}
                aria-pressed={ls.includes(l)}
                onClick={() => changeLevel(toggle(ls, l))}
              >
                {l}
              </button>
            ))}
          </div>
        </fieldset>
        <details>
          <summary>Обрати окремі теми · {ts.length || 'усі'}</summary>
          {topics
            .filter((t) => !ls.length || ls.includes(t.id.slice(0, 2)))
            .map((t) => (
              <label className="check" key={t.id}>
                <input
                  type="checkbox"
                  checked={ts.includes(t.id)}
                  onChange={() => setTs(toggle(ts, t.id))}
                />
                {t.id} · {t.title}
              </label>
            ))}
        </details>
        <label>
          Джерело запитань
          <select value={pool} onChange={(e) => setPool(e.target.value as Pool)}>
            <option value="all">Усі запитання вибраних рівнів і тем</option>
            <option value="studied">Раніше вивчені теми</option>
            <option value="mistakes">Попередні помилки</option>
            <option value="adaptive">Адаптивно за слабкими поняттями</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={delayed} onChange={(e) => setDelayed(e.target.checked)} />
          Показати відповіді лише після завершення
        </label>
        <p className="hint">
          {qs.length < 20
            ? 'Для повного іспиту потрібно 20 різних запитань. Розширте добірку або розпочніть коротке повторення.'
            : 'Буде вибрано 20 різних запитань.'}{' '}
          Доступно {qs.length}.
        </p>
        <button
          className="primary"
          disabled={!qs.length}
          onClick={() =>
            start(
              sample(qs, pool === 'adaptive', d.ps, d.cs),
              qs.length < 20 ? 'review' : 'exam',
              qs.length < 20 ? 'Коротке повторення' : 'Випадковий іспит',
              delayed,
            )
          }
        >
          {qs.length < 20 ? 'Почати коротке повторення' : 'Почати іспит'} <ArrowRight size={18} />
        </button>
      </section>
    </>
  )
}
