import { useEffect, useState } from 'react'

const offlineReady = 'Готово до офлайн-навчання. Увесь курс збережено на пристрої.'
const offlineIncomplete = 'Кешування не завершено. Відкрийте застосунок онлайн ще раз.'

async function hasCourseCache() {
  const elements = document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>(
    'script[type="module"][src], link[rel="modulepreload"], link[rel="stylesheet"], link[rel="manifest"], link[rel="icon"], link[rel="apple-touch-icon"]',
  )
  const assets = Array.from(elements, (node) =>
    node instanceof HTMLScriptElement ? node.src : node.href,
  )
  const base = new URL(import.meta.env.BASE_URL, location.origin)
  const required = [new URL('index.html', base).href, new URL('patio.png', base).href, ...assets]
  const available = await Promise.all(
    required.map((url) => caches.match(url, { ignoreSearch: true })),
  )
  return available.every(Boolean)
}

export function useOffline() {
  const [ready, setReady] = useState('Очікуємо завершення кешування.')
  const [waiting, setWaiting] = useState<ServiceWorker>()

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
      setReady('Офлайн-режим доступний у виробничій збірці за HTTPS.')
      return
    }

    const workers = navigator.serviceWorker
    let disposed = false
    let registration: ServiceWorkerRegistration | undefined
    let installing: ServiceWorker | null = null

    async function checkCache() {
      const complete = await hasCourseCache().catch(() => false)
      if (!disposed) setReady(complete ? offlineReady : offlineIncomplete)
    }

    function onState() {
      if (registration?.waiting) setWaiting(registration.waiting)
      if (installing?.state === 'redundant' && !registration?.active) setReady(offlineIncomplete)
    }

    function onUpdate() {
      installing?.removeEventListener('statechange', onState)
      installing = registration?.installing ?? null
      installing?.addEventListener('statechange', onState)
      onState()
    }

    function onController() {
      setWaiting(undefined)
      void checkCache()
    }

    workers.addEventListener('controllerchange', onController)
    workers
      .register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL })
      .then((reg) => {
        if (disposed) return
        registration = reg
        reg.addEventListener('updatefound', onUpdate)
        onUpdate()
        if (reg.active) void checkCache()
      })
      .catch(() => {
        if (!disposed) setReady(offlineIncomplete)
      })

    return () => {
      disposed = true
      installing?.removeEventListener('statechange', onState)
      registration?.removeEventListener('updatefound', onUpdate)
      workers.removeEventListener('controllerchange', onController)
    }
  }, [])

  const [applying, setApplying] = useState(false)
  const update =
    waiting && !applying
      ? () => {
          setApplying(true)
          const workers = navigator.serviceWorker
          const reload = () => {
            clearTimeout(timeout)
            location.reload()
          }
          const timeout = setTimeout(() => {
            workers.removeEventListener('controllerchange', reload)
            setApplying(false)
            setReady('Не вдалося застосувати оновлення. Спробуйте ще раз.')
          }, 10000)
          workers.addEventListener('controllerchange', reload, { once: true })
          waiting.postMessage({ type: 'SKIP_WAITING' })
        }
      : undefined

  return { ready, update }
}
