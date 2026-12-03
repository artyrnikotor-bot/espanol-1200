import type { CourseDB } from '../db'
import { profileDatabase } from './profile'
import { applyReplicas, mergeReplicas, parseReplica, type Replica } from './replica'

const files = 'https://www.googleapis.com/drive/v3/files'
const uploads = 'https://www.googleapis.com/upload/drive/v3/files'
const filename = 'espanol-1200-progress-v1.json'
type Entry = { id: string; version: string; appProperties?: { writer?: string } }
export class DriveError extends Error {
  constructor(public status: number) {
    super(
      status === 401
        ? 'Поновіть вхід через Google.'
        : status === 403
          ? 'Google відхилив запит. Перевірте дозвіл на дані застосунку й увімкнення Drive API.'
          : 'Не вдалося синхронізуватися з Google Drive. Спробуйте ще раз.',
    )
  }
}
export class DriveSync {
  private cache = new Map<string, { version: string; replica: Replica }>()
  private fallbackWriter = crypto.randomUUID()
  constructor(
    private store: CourseDB,
    private subject: string,
    private token: string,
    private signal: AbortSignal,
  ) {
    if (store.name !== profileDatabase(subject)) throw Error('Невідповідний локальний профіль.')
  }
  private async request(url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers)
    headers.set('Authorization', 'Bearer ' + this.token)
    const response = await fetch(url, {
      ...init,
      headers,
      signal: this.signal,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw new DriveError(response.status)
    return response
  }
  private async list() {
    const entries: Entry[] = []
    const params = new URLSearchParams({
      spaces: 'appDataFolder',
      q: "trashed = false and name = '" + filename + "'",
      fields: 'nextPageToken,files(id,version,appProperties)',
      pageSize: '100',
    })
    do {
      const data = await (await this.request(files + '?' + params)).json()
      entries.push(...(data.files ?? []))
      if (!data.nextPageToken) break
      params.set('pageToken', data.nextPageToken)
    } while (true)
    return entries
  }
  private async run(writer: string) {
    const entries = await this.list()
    const remote: Replica[] = []
    for (const e of entries) {
      const cached = this.cache.get(e.id)
      if (cached?.version === e.version && cached) {
        remote.push(cached.replica)
        continue
      }
      const raw = await (
        await this.request(files + '/' + encodeURIComponent(e.id) + '?alt=media')
      ).json()
      const replica = parseReplica(raw, this.subject)
      this.cache.set(e.id, { version: e.version, replica })
      remote.push(replica)
    }
    this.signal.throwIfAborted()
    const merged = await applyReplicas(this.store, this.subject, remote)
    const body = JSON.stringify(merged)
    // If the union is already durable on Drive, a download needs no echo upload.
    if (remote.length && JSON.stringify(mergeReplicas(remote)) === body) return
    const own = entries.find((e) => e.appProperties?.writer === writer)
    if (own) {
      await this.request(uploads + '/' + encodeURIComponent(own.id) + '?uploadType=media', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      this.cache.delete(own.id)
    } else {
      const boundary = 'espanol_' + crypto.randomUUID()
      const meta = {
        name: filename,
        mimeType: 'application/json',
        parents: ['appDataFolder'],
        appProperties: { writer },
      }
      const multipart = [
        '--' + boundary,
        'Content-Type: application/json; charset=UTF-8',
        '',
        JSON.stringify(meta),
        '--' + boundary,
        'Content-Type: application/json; charset=UTF-8',
        '',
        body,
        '--' + boundary + '--',
        '',
      ].join('\r\n')
      await this.request(uploads + '?uploadType=multipart', {
        method: 'POST',
        headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
        body: multipart,
      })
    }
  }
  async sync() {
    if (!navigator.locks) return this.run(this.fallbackWriter)
    await navigator.locks.request(this.store.name + '.drive', { signal: this.signal }, async () => {
      const writer = await this.store.transaction('rw', this.store.cloudMeta, async () => {
        const record = await this.store.cloudMeta.get('writer')
        if (record) return record.value
        const value = crypto.randomUUID()
        await this.store.cloudMeta.put({ key: 'writer', value })
        return value
      })
      return this.run(writer)
    })
  }
}
