import { useEffect, useSyncExternalStore } from 'react'
import { db, guestDb, selectDatabase } from '../db'
import { DriveError, DriveSync } from './drive'
import { googleAccess, googleIdentity } from './google'
import { profileKey, savedProfile, type Profile } from './profile'
import { applyReplicas, readReplica } from './replica'

type Status =
  'guest' | 'reconnect' | 'signing' | 'pending' | 'syncing' | 'synced' | 'offline' | 'error'
type State = { profile?: Profile; status: Status; message?: string; lastSync?: number }
const initial = savedProfile()
let state: State = { profile: initial, status: initial ? 'reconnect' : 'guest' }
const subscribers = new Set<() => void>()
const subscribe = (fn: () => void) => {
  subscribers.add(fn)
  return () => {
    subscribers.delete(fn)
  }
}
const getState = () => state
export const useAccount = () => useSyncExternalStore(subscribe, getState)
function publish(change: Partial<State>) {
  state = { ...state, ...change }
  for (const fn of subscribers) fn()
}

let operation = new AbortController()
let driver: DriveSync | undefined
let active: Promise<void> | undefined
let rerun = false
let timer: ReturnType<typeof setTimeout> | undefined
let expiry: ReturnType<typeof setTimeout> | undefined
function stop() {
  operation.abort()
  operation = new AbortController()
  driver = undefined
  active = undefined
  rerun = false
  clearTimeout(timer)
  clearTimeout(expiry)
}

function queue(delay: number) {
  clearTimeout(timer)
  if (driver) timer = setTimeout(() => void syncNow(), delay)
}

export function syncNow() {
  if (!driver) return
  if (!navigator.onLine) {
    publish({ status: 'offline' })
    return
  }
  if (active) {
    rerun = true
    return active
  }
  const current = driver
  publish({ status: 'syncing', message: undefined })
  active = current
    .sync()
    .then(() => {
      if (current === driver) publish({ status: 'synced', lastSync: Date.now() })
    })
    .catch((e: unknown) => {
      if (current !== driver) return
      if (e instanceof DriveError && e.status === 401) {
        stop()
        publish({ status: 'reconnect' })
        return
      }
      publish({
        status: navigator.onLine ? 'error' : 'offline',
        message:
          e instanceof DriveError
            ? e.message
            : 'Синхронізація не завершилася. Локальні відповіді збережено. Перевірте мережу або хмарну копію.',
      })
    })
    .finally(() => {
      if (current !== driver) return
      active = undefined
      if (rerun) {
        rerun = false
        queue(1200)
      }
    })
  return active
}

export function useAutoSync(data: unknown) {
  useEffect(() => {
    if (!driver || !data) return
    if (state.status !== 'syncing') publish({ status: navigator.onLine ? 'pending' : 'offline' })
    queue(1200)
  }, [data])
  useEffect(() => {
    const refresh = () => {
      if (driver && !document.hidden) queue(150)
    }
    const offline = () => {
      if (driver) publish({ status: 'offline' })
    }
    const updateAccount = (event: StorageEvent) => {
      if (event.key !== profileKey && event.key !== null) return
      const next = savedProfile()
      if (next?.sub === state.profile?.sub) return
      stop()
      selectDatabase(next)
      publish({
        profile: next,
        status: next ? 'reconnect' : 'guest',
        lastSync: undefined,
        message: undefined,
      })
      location.hash = '/cloud'
    }
    const interval = setInterval(refresh, 60000)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', offline)
    window.addEventListener('storage', updateAccount)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(interval)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', offline)
      window.removeEventListener('storage', updateAccount)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
}

export async function signIn(clientId: string) {
  const previous = state.profile
  stop()
  const signal = operation.signal
  publish({ status: 'signing', message: undefined })
  try {
    // Start the popup synchronously within the user's tap (required by Safari).
    const { token, expires } = await googleAccess(clientId, previous?.email)
    signal.throwIfAborted()
    const profile = await googleIdentity(token, signal)
    signal.throwIfAborted()
    let guest
    if (!previous) {
      const local = await readReplica(guestDb, profile.sub)
      signal.throwIfAborted()
      if (
        (local.data.sessions.length ||
          local.data.bookmarks.length ||
          local.data.attempts.length ||
          local.data.settings.some((s) => s.key === 'theme')) &&
        confirm(
          'Додати гостьовий прогрес із цього пристрою до ' +
            profile.email +
            '? Скасування залишить його в гостьовому профілі.',
        )
      )
        guest = local
    }
    localStorage.setItem(profileKey, JSON.stringify(profile))
    selectDatabase(profile)
    publish({ profile, status: 'pending', lastSync: undefined })
    if (guest) await applyReplicas(db, profile.sub, [guest])
    signal.throwIfAborted()
    driver = new DriveSync(db, profile.sub, token, signal)
    expiry = setTimeout(
      () => {
        stop()
        publish({ status: 'reconnect' })
      },
      Math.max(1, expires - Date.now() - 5000),
    )
    await syncNow()
  } catch (e) {
    if (signal.aborted) return
    publish({
      status: state.profile ? 'reconnect' : 'guest',
      message: e instanceof Error ? e.message : 'Не вдалося виконати вхід.',
    })
  }
}

export function signOut() {
  localStorage.removeItem(profileKey)
  stop()
  selectDatabase()
  publish({ profile: undefined, status: 'guest', lastSync: undefined, message: undefined })
}
