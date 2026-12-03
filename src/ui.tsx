import type { ReactNode } from 'react'
import { ArrowRight, ChevronLeft } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { db, begin } from './db'
import type { Session } from './engine'
import type { Question } from './schema'
export const navigate = (path: string) => {
  location.hash = '/' + path
}
export async function start(qs: Question[], mode: Session['mode'], title: string, delayed = false) {
  navigate('session/' + (await begin(qs, mode, title, delayed)))
}
export async function snapshot() {
  const store = db
  const [attempts, progress, concepts, sessions, bookmarks, settings] = await store.transaction(
    'r',
    store.tables,
    () =>
      Promise.all([
        store.attempts.toArray(),
        store.progress.toArray(),
        store.concepts.toArray(),
        store.sessions.orderBy('started').reverse().toArray(),
        store.bookmarks.toArray(),
        store.settings.toArray(),
      ]),
  )
  return {
    attempts,
    ps: new Map(progress.map((p) => [p.id, p])),
    cs: new Map(concepts.map((c) => [c.id, c])),
    sessions,
    marks: new Set(bookmarks.map((b) => b.id)),
    settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) as Record<string, string>,
  }
}
export type Data = Awaited<ReturnType<typeof snapshot>>
export function Back({ path, label }: { path: string; label: string }) {
  return (
    <a className="back" href={'#/' + path}>
      <ChevronLeft size={17} />
      {label}
    </a>
  )
}
export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-title">
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  )
}
export function Tile({
  icon: Icon,
  title,
  detail,
  path,
  tone = 'mint',
}: {
  icon: LucideIcon
  title: string
  detail: string
  path: string
  tone?: string
}) {
  return (
    <a className="tile" href={'#/' + path}>
      <span className={'iconbox ' + tone}>
        <Icon />
      </span>
      <div>
        <strong>{title}</strong>
        <small>{detail}</small>
      </div>
      <ArrowRight className="tail" size={19} />
    </a>
  )
}
export function Meter({ value, label }: { value: number; label: string }) {
  return <progress aria-label={label} max="100" value={value} />
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>
}
