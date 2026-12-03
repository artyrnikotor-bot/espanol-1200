import { Component, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { useLiveQuery } from 'dexie-react-hooks'
import { CloudPage } from './cloud/CloudPage'
import { useAccount, useAutoSync } from './cloud/account'
import { useOffline } from './pwa'
import {
  BookMarked,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  House,
  Settings2,
} from 'lucide-react'
import { snapshot, Empty } from './ui'
import { Home } from './Home'
import { Catalog, TopicPage, Collection } from './Catalog'
import { Exam } from './Exam'
import { SessionPage } from './Session'
import { ProgressPage } from './Progress'
import { Backup, Settings } from './Settings'
import './style.css'
function App() {
  const getPath = () => location.hash.replace(/^#\/?/, '')
  const [path, setPath] = useState(getPath),
    [error, setError] = useState('')
  const { ready, update } = useOffline()
  const d = useLiveQuery(snapshot, [])
  useAutoSync(d)
  useEffect(() => {
    const onHash = () => {
      setPath(getPath())
      window.scrollTo(0, 0)
    }
    const fail = (e: PromiseRejectionEvent) => {
      e.preventDefault()
      setError(
        'Не вдалося виконати дію. Перевірте вільне місце й доступ до сховища та спробуйте ще раз.',
      )
    }
    addEventListener('hashchange', onHash)
    addEventListener('unhandledrejection', fail)
    return () => {
      removeEventListener('hashchange', onHash)
      removeEventListener('unhandledrejection', fail)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = d?.settings.theme ?? 'system'
  }, [d?.settings.theme])
  const [page, id] = path.split('/')
  const nav = [
    { id: '', name: 'Головна', Icon: House },
    { id: 'topics', name: 'Теми', Icon: BookOpen },
    { id: 'exam', name: 'Тести', Icon: ClipboardList },
    { id: 'progress', name: 'Прогрес', Icon: ChartNoAxesColumnIncreasing },
  ]
  const links = nav.map(({ id, name, Icon }) => (
    <a
      key={id}
      href={'#/' + id}
      aria-current={page === id || (page === 'topic' && id === 'topics') ? 'page' : undefined}
    >
      <Icon size={21} />
      {name}
    </a>
  ))
  return (
    <div className="layout" data-session={page === 'session' || undefined}>
      <aside className="rail">
        <a className="brand" href="#/">
          <img src={import.meta.env.BASE_URL + 'icon-192.png'} alt="" />
          Español <b>1200</b>
        </a>
        <nav>{links}</nav>
        <div className="rail-extra">
          <a href="#/saved">
            <BookMarked /> Збережені
          </a>
          <a href="#/settings">
            <Settings2 /> Налаштування
          </a>
        </div>
      </aside>
      <div className="mobile-head">
        <a className="brand" href="#/">
          <img src={import.meta.env.BASE_URL + 'icon-192.png'} alt="" />
          Español <b>1200</b>
        </a>
        <a className="iconbtn" href="#/settings" aria-label="Налаштування">
          <Settings2 size={21} />
        </a>
      </div>
      <main key={path}>
        {error && (
          <div role="alert" className="notice">
            {error}
            <button onClick={() => setError('')}>Закрити</button>
          </div>
        )}
        {!d ? (
          <Empty>{error ? 'Навчання потребує локального сховища.' : 'Завантаження курсу…'}</Empty>
        ) : page === '' ? (
          <Home d={d} />
        ) : page === 'topics' ? (
          <Catalog d={d} />
        ) : page === 'topic' ? (
          <TopicPage id={id} d={d} />
        ) : page === 'exam' ? (
          <Exam d={d} />
        ) : page === 'session' ? (
          <SessionPage id={id} d={d} />
        ) : page === 'progress' ? (
          <ProgressPage d={d} />
        ) : page === 'settings' ? (
          <Settings d={d} ready={ready} update={update} />
        ) : page === 'cloud' ? (
          <CloudPage />
        ) : page === 'backup' ? (
          <Backup />
        ) : ['due', 'mistakes', 'saved'].includes(page) ? (
          <Collection kind={page} d={d} />
        ) : (
          <Empty>
            Сторінку не знайдено. <a href="#/">На головну</a>
          </Empty>
        )}
      </main>
      <nav className="bottom">{links}</nav>
    </div>
  )
}
class Boundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  render() {
    return this.state.error ? (
      <main>
        <h1>Не вдалося відкрити курс</h1>
        <p>Перевірте доступ браузера до локального сховища й вільне місце на пристрої.</p>
        <button onClick={() => location.reload()}>Спробувати ще раз</button>
      </main>
    ) : (
      this.props.children
    )
  }
}
function ProfileApp() {
  const { profile } = useAccount()
  return <App key={profile?.sub ?? 'guest'} />
}
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <ProfileApp />
  </Boundary>,
)
