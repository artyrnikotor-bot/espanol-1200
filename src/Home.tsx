import {
  Cloud,
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  CheckCheck,
  ChevronRight,
  ClipboardList,
  Flame,
  Goal,
  History,
  Layers3,
  RotateCcw,
} from 'lucide-react'
import { useAccount } from './cloud/account'
import { questions, topics } from './bank'
import { percent, streak } from './engine'
import { Meter, Tile, type Data } from './ui'
function recommended(d: Data) {
  const now = Date.now()
  const ranked = topics.map((topic) => {
    const priority = topic.questions.reduce((total, question) => {
      const progress = d.ps.get(question.id)
      if (!progress) return total + 1
      const due = progress.due <= now ? 6 : 0
      const misses = progress.lastCorrect ? 0 : Math.min(3, progress.total - progress.correct) + 2
      return total + due + misses
    }, 0)
    return { topic, priority }
  })
  return ranked.sort((a, b) => b.priority - a.priority || a.topic.id.localeCompare(b.topic.id))[0]
    ?.topic
}
export function Home({ d }: { d: Data }) {
  const { profile, status } = useAccount()
  const mastered = [...d.ps.values()].filter((p) => p.stage === 5).length,
    acc = percent(d.attempts.filter((a) => a.correct).length, d.attempts.length)
  const due = [...d.ps.values()].filter((p) => p.due <= Date.now()).length
  const current = d.sessions.find((s) => !s.finished),
    topic = recommended(d)
  return (
    <>
      <header className="welcome">
        <div>
          <p className="eyebrow">Мій навчальний простір</p>
          <h1 lang="es">¡Hola!</h1>
        </div>
        <span className="streak">
          <Flame size={18} />
          {streak(d.attempts)} дн.
        </span>
      </header>
      <section className="hero">
        <div className="herocopy">
          <span className="hero-label">
            <BookOpen size={16} /> {current ? 'Поточна сесія' : 'Рекомендована тема'}
          </span>
          <small>{current ? 'Продовжити навчання' : topic?.id.replace('-', ' · Тема ')}</small>
          <h2>{current?.title ?? topic?.title ?? 'Курс іспанської'}</h2>
          <a
            className="primary light"
            href={current ? '#/session/' + current.id : '#/topic/' + topic?.id}
          >
            {current ? 'Продовжити' : 'Відкрити тему'}
            <ChevronRight size={17} />
          </a>
        </div>
        <img className="patio" src={import.meta.env.BASE_URL + 'patio.png'} alt="" />
      </section>
      {current && topic && (
        <a className="row-link" href={'#/topic/' + topic.id}>
          Рекомендована тема · {topic.title} <ChevronRight size={17} />
        </a>
      )}
      <div className="section-title">
        <h2>Мій прогрес</h2>
        <a href="#/progress">
          Докладніше <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="stats-strip">
        {[
          [Layers3, 'Опрацьовано', d.ps.size],
          [Goal, 'Точність', d.attempts.length ? acc + '%' : '—'],
          [CalendarCheck, 'На повторення', due],
        ].map(([Icon, label, val]) => {
          const I = Icon as typeof Goal
          return (
            <div key={String(label)}>
              <I size={18} />
              <strong>{String(val)}</strong>
              <small>{String(label)}</small>
            </div>
          )
        })}
      </div>
      <div className="mastery">
        <div>
          <span>
            <CheckCheck size={17} /> Засвоєно {mastered} із {questions.length}
          </span>
          <b>{percent(mastered, questions.length)}%</b>
        </div>
        <Meter label="Засвоєння курсу" value={percent(mastered, questions.length)} />
      </div>
      <a className="row-link" href="#/cloud">
        <span>
          <Cloud size={18} className="inline" />{' '}
          {profile
            ? status === 'reconnect'
              ? 'Поновити доступ до Google Drive'
              : 'Хмарний прогрес'
            : 'Зберігати прогрес у Google Drive'}
        </span>
        <ChevronRight size={17} />
      </a>
      <div className="section-title">
        <h2>Практика</h2>
      </div>
      <div className="tile-grid">
        <Tile
          icon={BookOpen}
          title="Навчання за темами"
          detail={topics.length + ' тем · від A1 до C2'}
          path="topics"
        />
        <Tile
          icon={ClipboardList}
          title="Випадковий іспит"
          detail="20 запитань на перевірку знань"
          path="exam"
          tone="peach"
        />
        <Tile
          icon={RotateCcw}
          title="Робота над помилками"
          detail="Розібрати складні запитання"
          path="mistakes"
          tone="sand"
        />
        <Tile
          icon={History}
          title="Повторення матеріалу"
          detail={'Заплановано на сьогодні · ' + due}
          path="due"
          tone="blue"
        />
      </div>
    </>
  )
}
