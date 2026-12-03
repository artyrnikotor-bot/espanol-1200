import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  LogOut,
  Volume2,
  XCircle,
} from 'lucide-react'
import { byId, byTopic } from './bank'
import { conceptLabel } from './concepts'
import { moveCursor, setBookmark, finish, submit } from './db'
import { percent, grade, type Session, type Attempt } from './engine'
import { Back, Empty, Meter, PageTitle, navigate, start, type Data } from './ui'
function Breakdown({ attempts, concept = false }: { attempts: Attempt[]; concept?: boolean }) {
  const stats = new Map<string, [number, number]>()
  for (const a of attempts)
    for (const id of concept ? a.concepts : [byId.get(a.qid)!.topicId]) {
      const v = stats.get(id) ?? [0, 0]
      v[0] += Number(a.correct)
      v[1]++
      stats.set(id, v)
    }
  return (
    <details>
      <summary>
        Точність за {concept ? 'поняттями' : 'темами'}
        <ChevronDown size={16} />
      </summary>
      {[...stats].map(([id, [n, t]]) => (
        <p key={id}>
          {concept ? conceptLabel(id) : (byTopic.get(id)?.title ?? id)} · {n}/{t} ({percent(n, t)}%)
        </p>
      ))}
    </details>
  )
}
export function Result({ s, attempts }: { s: Session; attempts: Attempt[] }) {
  const ok = attempts.filter((a) => a.correct).length,
    wrong = attempts.filter((a) => !a.correct),
    pct = percent(ok, s.ids.length)
  return (
    <>
      <Back path="progress" label="Мій прогрес" />
      <PageTitle title="Результат сесії">{s.title}</PageTitle>
      <section className="panel">
        <div className="score">
          {ok} <small>/ {s.ids.length}</small>
        </div>
        <h2>{s.mode === 'exam' ? grade(ok) : 'Практику завершено'}</h2>
        <p>
          {pct}% точності · Правильних {ok} · Помилок {wrong.length}
        </p>
        <p>Час відповідей · {Math.ceil(attempts.reduce((n, a) => n + a.duration, 0) / 1000)} с</p>
        {s.mode === 'exam' && (
          <small>Навчальна оцінка курсу. Сертифікація CEFR потребує окремого іспиту.</small>
        )}
        <Breakdown attempts={attempts} />
        <Breakdown attempts={attempts} concept />
      </section>
      {wrong.length > 0 && (
        <section className="panel">
          <h2>Теми для повторення</h2>
          {[...new Set(wrong.map((a) => byId.get(a.qid)!.topicId))].map((id) => (
            <a className="row-link" key={id} href={'#/topic/' + id}>
              {byTopic.get(id)?.title}
              <ArrowRight size={16} />
            </a>
          ))}
          <button
            className="secondary"
            onClick={() =>
              start(
                wrong.map((a) => byId.get(a.qid)!),
                'review',
                'Повторення помилок',
              )
            }
          >
            Повторити помилки
          </button>
        </section>
      )}
      <a className="primary" href="#/exam">
        Новий іспит <ArrowRight size={17} />
      </a>
      <div className="section-title">
        <h2>Розбір відповідей</h2>
      </div>
      {s.ids.map((id, i) => {
        const a = attempts.find((a) => a.qid === id)!,
          q = byId.get(id)!
        return (
          <details key={id}>
            <summary>
              {i + 1}. {a?.correct ? 'Правильно' : 'Помилка'} · {q.id}
            </summary>
            <p>{q.prompt}</p>
            <p>Ваша відповідь · {q.options.find((o) => o.id === a?.option)?.text}</p>
            <strong>
              Правильна відповідь · {q.options.find((o) => o.id === q.correctOptionId)?.text}
            </strong>
            <p>{q.explanationUk}</p>
          </details>
        )
      })}
    </>
  )
}
function useElapsed(id: string) {
  const clock = useRef({ active: performance.now(), elapsed: 0 })
  useEffect(() => {
    const c = clock.current
    c.active = performance.now()
    c.elapsed = 0
    const pause = () => {
      if (c.active >= 0) c.elapsed += performance.now() - c.active
      c.active = -1
    }
    const visibility = () => {
      if (document.hidden) pause()
      else c.active = performance.now()
    }
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [id])
  return () =>
    clock.current.elapsed +
    (clock.current.active < 0 ? 0 : performance.now() - clock.current.active)
}
export function SessionPage({ id, d }: { id: string; d: Data }) {
  const s = d.sessions.find((s) => s.id === id),
    q = s && byId.get(s.ids[s.index])
  const [busy, setBusy] = useState(false),
    [voice, setVoice] = useState<SpeechSynthesisVoice>()
  const lock = useRef(false),
    elapsed = useElapsed(id + '/' + q?.id)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [q?.id])
  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    const syn = window.speechSynthesis
    const refresh = () =>
      setVoice(syn.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase() === 'es-es'))
    refresh()
    syn.addEventListener('voiceschanged', refresh)
    return () => {
      syn.removeEventListener('voiceschanged', refresh)
      syn.cancel()
    }
  }, [])
  if (!s || !q) return <Empty>Сесію не знайдено.</Empty>
  const attempts = d.attempts.filter((a) => a.session === id)
  if (s.finished) return <Result s={s} attempts={attempts} />
  const a = attempts.find((a) => a.qid === q.id),
    feedback = !!a && !s.delayed,
    marked = d.marks.has(q.id)
  const move = (index: number) => moveCursor(id, index)
  const answer = async (o: string) => {
    if (lock.current || a) return
    lock.current = true
    setBusy(true)
    try {
      await submit(id, q.id, o, elapsed())
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return (
    <>
      <div className="session-head">
        <button
          className="back"
          onClick={() => {
            if (confirm('Вийти із сесії? Відповіді збережено.')) navigate('')
          }}
        >
          <LogOut size={17} /> Вийти
        </button>
        <button
          className="iconbtn"
          aria-label="Зберегти запитання"
          aria-pressed={marked}
          onClick={() => setBookmark(q.id, !marked)}
        >
          <Bookmark fill={marked ? 'currentColor' : 'none'} />
        </button>
      </div>
      <p className="eyebrow">
        {q.topicId} · Складність {q.difficulty}/5
      </p>
      <div className="section-title">
        <h2>{s.title}</h2>
      </div>
      <details>
        <summary>
          Запитання {s.index + 1} із {s.ids.length}
          <ChevronDown size={16} />
        </summary>
        <div className="chips navigator">
          {s.ids.map((key, i) => (
            <button
              aria-label={
                'Запитання ' +
                (i + 1) +
                (attempts.some((a) => a.qid === key) ? ', відповідь збережено' : '')
              }
              disabled={busy}
              aria-pressed={i === s.index}
              key={key}
              onClick={() => move(i)}
            >
              {i + 1}
              {attempts.some((a) => a.qid === key) && ' ✓'}
            </button>
          ))}
        </div>
      </details>
      <Meter label="Надані відповіді" value={percent(attempts.length, s.ids.length)} />
      <section className="question panel">
        <h1>{q.prompt}</h1>
        <div className="answers">
          {s.orders[q.id].map((oid, i) => {
            const opt = q.options.find((o) => o.id === oid)!,
              good = feedback && oid === q.correctOptionId,
              bad = feedback && !a.correct && oid === a.option
            return (
              <button
                key={oid}
                disabled={!!a || busy}
                className={
                  'answer ' + (good ? 'right' : bad ? 'wrong' : a?.option === oid ? 'selected' : '')
                }
                onClick={() => answer(oid)}
              >
                <span className="letter">{String.fromCharCode(65 + i)}</span>
                <span>{opt.text}</span>
                {good ? (
                  <CheckCircle2 aria-label="Правильна відповідь" />
                ) : bad ? (
                  <XCircle aria-label="Помилка" />
                ) : null}
              </button>
            )
          })}
        </div>
        {feedback && (
          <aside className="feedback" aria-live="polite">
            <strong>{a.correct ? 'Правильно!' : 'Потрібно повторити'}</strong>
            <p>{q.explanationUk}</p>
            <blockquote lang="es">{q.exampleEs}</blockquote>
            <small>{q.exampleUk}</small>
            <button
              className="back"
              disabled={!voice}
              onClick={() => {
                const u = new SpeechSynthesisUtterance(q.exampleEs)
                u.lang = 'es-ES'
                u.voice = voice!
                speechSynthesis.speak(u)
              }}
            >
              <Volume2 size={17} />
              {voice ? 'Прослухати приклад' : 'Голос es-ES недоступний'}
            </button>
          </aside>
        )}
        {a && s.delayed && <p role="status">Відповідь збережено.</p>}
      </section>
      <div className="step-controls">
        <button className="secondary" disabled={busy || !s.index} onClick={() => move(s.index - 1)}>
          <ArrowLeft size={17} /> Назад
        </button>
        {s.index < s.ids.length - 1 ? (
          <button className="primary" disabled={busy} onClick={() => move(s.index + 1)}>
            Далі <ArrowRight size={17} />
          </button>
        ) : attempts.length === s.ids.length ? (
          <button className="primary" onClick={() => finish(s)}>
            Завершити
          </button>
        ) : (
          <button
            className="primary"
            disabled={busy}
            onClick={() => move(s.ids.findIndex((id) => !attempts.some((a) => a.qid === id)))}
          >
            До пропущеного
          </button>
        )}
      </div>
    </>
  )
}
