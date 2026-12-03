import { profileSchema } from './profile'

export const driveScope = 'https://www.googleapis.com/auth/drive.appdata'
type TokenResponse = {
  access_token?: string
  expires_in?: number | string
  scope?: string
  error?: string
}
type GoogleOAuth = {
  initTokenClient(config: {
    client_id: string
    scope: string
    include_granted_scopes: boolean
    callback: (r: TokenResponse) => void
    error_callback: () => void
  }): {
    requestAccessToken(config: { prompt: string; hint?: string }): void
  }
}
declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth } }
  }
}

async function loadGoogle() {
  if (window.google?.accounts.oauth2) return
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      clearTimeout(timer)
      script.remove()
      reject(Error('Не вдалося завантажити вхід Google. Перевірте інтернет і спробуйте ще раз.'))
    }
    const timer = setTimeout(fail, 15000)
    script.async = true
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = () => {
      clearTimeout(timer)
      if (window.google?.accounts.oauth2) resolve()
      else fail()
    }
    script.onerror = fail
    document.head.appendChild(script)
  })
}

export async function prepareGoogle() {
  let id = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()
  if (!id) {
    const res = await fetch(import.meta.env.BASE_URL + 'google-config.json', { cache: 'no-cache' })
    if (!res.ok) throw Error('Не вдалося завантажити налаштування Google.')
    id = (await res.json()).clientId
  }
  if (typeof id !== 'string' || !/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id))
    throw Error(
      'Власник сайту ще налаштовує вхід через Google. Навчання доступне на цьому пристрої.',
    )
  await loadGoogle()
  return id
}

export function googleAccess(clientId: string, hint?: string) {
  return new Promise<{ token: string; expires: number }>((resolve, reject) => {
    const oauth = window.google?.accounts.oauth2
    if (!oauth) {
      reject(Error('Сервіс входу Google недоступний.'))
      return
    }
    const client = oauth.initTokenClient({
      client_id: clientId,
      scope: 'openid email ' + driveScope,
      include_granted_scopes: false,
      callback: (r) => {
        if (!r.access_token || r.error || !r.scope?.split(' ').includes(driveScope)) {
          reject(
            Error('Щоб зберігати прогрес, надайте доступ до даних Español 1200 у Google Drive.'),
          )
          return
        }
        const lifetime = Number(r.expires_in)
        if (!Number.isFinite(lifetime) || lifetime <= 0) {
          reject(Error('Google повернув недійсний строк доступу.'))
          return
        }
        resolve({ token: r.access_token, expires: Date.now() + lifetime * 1000 })
      },
      error_callback: () =>
        reject(
          Error('Вікно входу закрито або заблоковано. Відкрийте сайт у Safari й повторіть вхід.'),
        ),
    })
    client.requestAccessToken({ prompt: hint ? '' : 'select_account', hint })
  })
}

export async function googleIdentity(token: string, signal: AbortSignal) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: 'Bearer ' + token },
    cache: 'no-store',
    credentials: 'omit',
    signal,
  })
  if (!res.ok) throw Error('Не вдалося підтвердити акаунт Google. Повторіть вхід.')
  return profileSchema.parse(await res.json())
}
