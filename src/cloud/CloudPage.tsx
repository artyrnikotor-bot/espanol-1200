import { useEffect, useState } from 'react'
import { Cloud, RefreshCw } from 'lucide-react'
import { PageTitle, Back } from '../ui'
import { signIn, signOut, syncNow, useAccount } from './account'
import { prepareGoogle } from './google'

const descriptions = {
  guest:
    'Відповіді зберігаються на цьому пристрої. Увійдіть через Google, щоб продовжувати навчання на інших пристроях.',
  signing: 'Очікуємо підтвердження у вікні Google.',
  pending: 'Зміни збережено на пристрої. Очікуємо синхронізації.',
  syncing: 'Синхронізуємо прогрес із Google Drive…',
  synced: 'Прогрес синхронізовано з Google Drive.',
  offline: 'Ви офлайн. Прогрес зберігається на пристрої.',
  reconnect: 'Поновіть доступ до Google Drive, щоб синхронізувати локальний прогрес.',
  error: 'Не вдалося синхронізувати прогрес.',
}
export function CloudPage() {
  const { profile, status, message, lastSync } = useAccount()
  const [id, setId] = useState(''),
    [error, setError] = useState(''),
    [retry, setRetry] = useState(0)
  useEffect(() => {
    let current = true
    setError('')
    setId('')
    prepareGoogle()
      .then((value) => {
        if (current) setId(value)
      })
      .catch((e) => {
        if (current)
          setError(e instanceof Error ? e.message : 'Перевірте інтернет і повторіть спробу.')
      })
    return () => {
      current = false
    }
  }, [retry])
  return (
    <>
      <Back path="settings" label="Налаштування" />
      <PageTitle title="Хмарний прогрес" />
      <section className="panel">
        <h2>
          <Cloud /> Google Drive
        </h2>
        {profile && <strong>{profile.email}</strong>}
        <p role="status">{descriptions[status]}</p>
        {lastSync && (
          <p>Остання синхронізація · {new Date(lastSync).toLocaleTimeString('uk-UA')}</p>
        )}
        {message && <p role="alert">{message}</p>}
        {status === 'guest' || status === 'reconnect' || status === 'signing' ? (
          <>
            <button
              className="primary"
              disabled={!id || status === 'signing'}
              onClick={() => void signIn(id)}
              lang="en"
            >
              Continue with Google
            </button>
            {error && (
              <>
                <p>{error}</p>
                <button className="secondary" onClick={() => setRetry((n) => n + 1)}>
                  Перевірити ще раз
                </button>
              </>
            )}
          </>
        ) : (
          <button
            className="primary"
            disabled={status === 'syncing'}
            onClick={() => void syncNow()}
          >
            <RefreshCw size={17} /> Синхронізувати зараз
          </button>
        )}
        {profile && (
          <button
            className="secondary"
            onClick={() => {
              if (
                confirm(
                  'Вийти з акаунта на цьому пристрої? Локальні відповіді цього профілю будуть доступні після повторного входу.',
                )
              )
                signOut()
            }}
          >
            Вийти з акаунта
          </button>
        )}
      </section>
      <p>
        Копія курсового прогресу зберігається у приватних даних Español 1200 на вашому Google Drive.
        Під час навчання офлайн відповіді чекають наступного підключення.
      </p>
    </>
  )
}
