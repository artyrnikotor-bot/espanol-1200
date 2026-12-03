import { BookMarked, History, RotateCcw } from 'lucide-react'
import { conceptLabel } from './concepts'
import { byId, questions, topics } from './bank'
import { levels } from './schema'
import { dayKey, percent, plusDays, streak } from './engine'
import { Empty, Meter, PageTitle, Tile, type Data } from './ui'
export function ProgressPage({ d }: { d: Data }) {
  const done = d.sessions.filter((s) => s.mode === 'exam' && s.finished),
    mastered = [...d.ps.values()].filter((p) => p.stage === 5).length,
    acc = percent(d.attempts.filter((a) => a.correct).length, d.attempts.length)
  const weak = [...d.cs.values()].sort(
    (a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total,
  )
  function group(id: string) {
    const attempts = d.attempts.filter((a) => byId.get(a.qid)?.topicId.startsWith(id))
    return attempts.length
      ? percent(attempts.filter((a) => a.correct).length, attempts.length)
      : null
  }
  const row = (id: string, label: string) => {
    const n = group(id)
    return (
      <div className="bar-row" key={id}>
        <span>{label}</span>
        <b>{n === null ? '—' : n + '%'}</b>
        <Meter label={label} value={n ?? 0} />
      </div>
    )
  }
  return (
    <>
      <PageTitle title="Мій прогрес" />
      <div className="metrics">
        {[
          ['Опрацьовано', d.ps.size],
          ['Хоч раз правильно', [...d.ps.values()].filter((p) => p.correct).length],
          ['Засвоєно', mastered],
          ['Без відповіді', questions.length - d.ps.size],
          ['Точність', d.attempts.length ? acc + '%' : '—'],
          ['Серія днів', streak(d.attempts)],
        ].map(([l, v]) => (
          <div key={l}>
            <strong>{v}</strong>
            <small>{l}</small>
          </div>
        ))}
      </div>
      <div className="section-title">
        <h2>Повторення</h2>
      </div>
      <div className="tile-grid">
        <Tile
          icon={History}
          title="На повторення"
          detail={[...d.ps.values()].filter((p) => p.due <= Date.now()).length + ' запитань'}
          path="due"
        />
        <Tile
          icon={RotateCcw}
          title="Робота над помилками"
          detail={[...d.ps.values()].filter((p) => !p.lastCorrect).length + ' запитань'}
          path="mistakes"
          tone="peach"
        />
        <Tile
          icon={BookMarked}
          title="Збережені запитання"
          detail={d.marks.size + ' закладок'}
          path="saved"
          tone="sand"
        />
      </div>
      <section className="panel">
        <h2>Точність за рівнями</h2>
        {levels.map((l) => row(l, l))}
        <details>
          <summary>Усі теми</summary>
          {topics.map((t) => row(t.id, t.title))}
        </details>
      </section>
      <section className="panel">
        <h2>Поняття для практики</h2>
        {weak.length ? (
          <>
            {weak.slice(0, 5).map((c) => (
              <p key={c.id}>
                {conceptLabel(c.id)} · {percent(c.correct, c.total)}%
              </p>
            ))}
            <details>
              <summary>Точність за всіма поняттями</summary>
              {weak.map((c) => (
                <p key={c.id}>
                  {conceptLabel(c.id)} · {c.correct}/{c.total}
                </p>
              ))}
            </details>
          </>
        ) : (
          <Empty>Після першої відповіді тут з’явиться статистика.</Empty>
        )}
      </section>
      <section className="panel">
        <h2>Час навчання</h2>
        {Array.from({ length: 7 }, (_, i) => {
          const day = dayKey(plusDays(Date.now(), i - 6)),
            seconds = Math.round(
              d.attempts.filter((a) => dayKey(a.at) === day).reduce((n, a) => n + a.duration, 0) /
                1000,
            )
          return (
            <div key={day} className="line">
              <span>{day}</span>
              <b>
                {Math.floor(seconds / 60)} хв {seconds % 60} с
              </b>
            </div>
          )
        })}
      </section>
      <section className="panel">
        <h2>Завершені іспити · {done.length}</h2>
        {done.length ? (
          done.map((s) => (
            <a className="row-link" key={s.id} href={'#/session/' + s.id}>
              {new Date(s.finished).toLocaleDateString('uk-UA')} · {s.title}
              <b>{d.attempts.filter((a) => a.session === s.id && a.correct).length}/20</b>
            </a>
          ))
        ) : (
          <Empty>Історія результатів з’явиться після першого іспиту.</Empty>
        )}
      </section>
    </>
  )
}
