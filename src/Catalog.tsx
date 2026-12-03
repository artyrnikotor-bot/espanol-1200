import { useState } from 'react'
import { ArrowRight, BookOpen, Check, ChevronDown, Search, Shuffle } from 'lucide-react'
import { topics, byTopic, questions } from './bank'
import { levels } from './schema'
import type { Question } from './schema'
import { percent, shuffle, status } from './engine'
import { Back, Empty, Meter, PageTitle, start, type Data } from './ui'
function stats(qs: Question[], d: Data) {
  const ps = qs.flatMap((q) => d.ps.get(q.id) ?? [])
  return {
    attempted: ps.length,
    mastered: ps.filter((p) => p.stage === 5).length,
    acc: percent(
      ps.reduce((n, p) => n + p.correct, 0),
      ps.reduce((n, p) => n + p.total, 0),
    ),
  }
}
export function Catalog({ d }: { d: Data }) {
  const [search, setSearch] = useState(''),
    [level, setLevel] = useState('')
  const ts = topics.filter(
    (t) =>
      (!level || t.id.startsWith(level)) &&
      (t.id + ' ' + t.title).toLocaleLowerCase().includes(search.toLocaleLowerCase().trim()),
  )
  return (
    <>
      <PageTitle title="Теми">Обирайте тему й навчайтеся у своєму темпі.</PageTitle>
      <label className="search">
        <Search size={20} />
        <input
          aria-label="Пошук теми"
          placeholder="Знайти тему…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="chips">
        {['', ...levels].map((l) => (
          <button key={l} aria-pressed={l === level} onClick={() => setLevel(l)}>
            {l || 'Усі'}
          </button>
        ))}
      </div>
      {levels
        .filter((l) => ts.some((t) => t.id.startsWith(l)))
        .map((l) => (
          <section key={l}>
            <div className="section-title">
              <h2>Рівень {l}</h2>
            </div>
            <div className="topic-grid">
              {ts
                .filter((t) => t.id.startsWith(l))
                .map((t) => {
                  const s = stats(t.questions, d)
                  return (
                    <a className="topic-card" key={t.id} href={'#/topic/' + t.id}>
                      <small>
                        {t.id} · {t.questions.length} запитань
                      </small>
                      <h3>{t.title}</h3>
                      <Meter label="Засвоєно" value={percent(s.mastered, t.questions.length)} />
                      <small>
                        Опрацьовано {s.attempted} · Нових {t.questions.length - s.attempted}
                        <br />
                        Засвоєно {s.mastered} · Точність {s.attempted ? s.acc + '%' : '—'}
                      </small>
                    </a>
                  )
                })}
            </div>
          </section>
        ))}
      {!ts.length && <Empty>За цим запитом тем не знайдено.</Empty>}
    </>
  )
}
export function TopicPage({ id, d }: { id: string; d: Data }) {
  const [filter, setFilter] = useState('all'),
    [mix, setMix] = useState(false)
  const t = byTopic.get(id)
  if (!t) return <Empty>Тему не знайдено.</Empty>
  const current = d.sessions.find(
    (s) => !s.finished && s.mode === 'study' && s.ids.every((q) => q.startsWith(id + '-')),
  )
  const qs = t.questions.filter(
    (q) =>
      filter === 'all' ||
      (filter === 'new'
        ? !d.ps.has(q.id)
        : filter === 'mistake'
          ? d.ps.get(q.id)?.lastCorrect === false
          : (d.ps.get(q.id)?.due ?? Infinity) <= Date.now()),
  )
  return (
    <>
      <Back path="topics" label="Усі теми" />
      <p className="eyebrow">{id} · 20 запитань</p>
      <PageTitle title={t.title} />
      <section className="panel">
        <h2>
          <BookOpen /> Теорія
        </h2>
        <ul>
          {t.objectives.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
        <p className="theory">{t.theory}</p>
      </section>
      <section className="panel">
        <h2>Практика теми</h2>
        {current && (
          <a className="row-link" href={'#/session/' + current.id}>
            Продовжити сесію <ArrowRight />
          </a>
        )}
        <label>
          Добірка
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Усі запитання</option>
            <option value="new">Без відповіді</option>
            <option value="mistake">Помилки</option>
            <option value="due">На повторення</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={mix} onChange={(e) => setMix(e.target.checked)} />
          <Shuffle size={17} />
          Перемішати запитання
        </label>
        <button
          className="primary"
          disabled={!qs.length}
          onClick={() => start(mix ? shuffle(qs) : qs, 'study', t.title)}
        >
          Почати спочатку · {qs.length}
          <ArrowRight size={18} />
        </button>
      </section>
    </>
  )
}
export function Collection({ kind, d }: { kind: string; d: Data }) {
  const title =
    kind === 'due'
      ? 'Повторення матеріалу'
      : kind === 'saved'
        ? 'Збережені запитання'
        : 'Робота над помилками'
  const list = questions.filter((q) =>
    kind === 'due'
      ? (d.ps.get(q.id)?.due ?? Infinity) <= Date.now()
      : kind === 'saved'
        ? d.marks.has(q.id)
        : d.ps.get(q.id)?.lastCorrect === false,
  )
  return (
    <>
      <Back path="" label="Головна" />
      <PageTitle title={title} />
      {list.length ? (
        <>
          <button className="primary" onClick={() => start(shuffle(list), 'review', title)}>
            Почати повторення · {list.length}
          </button>
          <div className="list">
            {list.map((q) => (
              <details key={q.id}>
                <summary>
                  {q.id} · {status(d.ps.get(q.id))}
                  <ChevronDown size={16} />
                </summary>
                <p>{q.prompt}</p>
              </details>
            ))}
          </div>
        </>
      ) : (
        <Empty>
          <Check /> Тут поки немає запитань.
        </Empty>
      )}
    </>
  )
}
