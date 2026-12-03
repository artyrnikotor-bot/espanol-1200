import { useState } from 'react'
import { CloudDownload, Download, HardDrive, Share, Upload } from 'lucide-react'
import { useAccount } from './cloud/account'
import { applyReplicas } from './cloud/replica'
import { db, setTheme } from './db'
import { exportBackup, validateBackup, restore } from './backup'
import { Back, PageTitle, Tile, type Data } from './ui'
export function Backup() {
  const { profile } = useAccount()
  const [message, setMessage] = useState(''),
    [file, setFile] = useState<File>()
  async function prepare() {
    const content = JSON.stringify(await exportBackup())
    setFile(
      new File([content], 'espanol-1200-' + new Date().toISOString().slice(0, 10) + '.json', {
        type: 'application/json',
      }),
    )
  }
  async function save() {
    if (!file) return
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
      } catch (e) {
        if ((e as Error).name !== 'AbortError') throw e
      }
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  }
  return (
    <>
      <Back path="settings" label="Налаштування" />
      <PageTitle title="Резервне копіювання" />
      <section className="panel">
        <h2>
          <HardDrive /> Копія прогресу
        </h2>
        <p>
          iOS може очистити локальні дані. Збережіть JSON-файл у «Файли» або iCloud Drive. Дані
          потрапляють в iCloud лише тоді, коли ви самі обираєте це місце.
        </p>
        <button className="primary" onClick={prepare}>
          <Download size={18} />
          Підготувати копію
        </button>
        {file && (
          <button className="secondary" onClick={save}>
            <Share size={18} />
            Зберегти файл
          </button>
        )}
      </section>
      <section className="panel">
        <h2>
          <Upload /> Відновити прогрес
        </h2>
        <label>
          Оберіть резервну копію
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const store = db
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                const b = validateBackup(JSON.parse(await f.text()))
                if (store !== db) return
                if (profile) {
                  if (!confirm('Додати відповіді з копії до профілю ' + profile.email + '?')) return
                  await applyReplicas(store, profile.sub, [
                    {
                      format: 'espanol-1200-drive',
                      version: 1,
                      subject: profile.sub,
                      data: b,
                      marks: [],
                    },
                  ])
                } else {
                  if (
                    !confirm(
                      'Замінити весь поточний прогрес? У копії відповідей: ' +
                        b.attempts.length +
                        '.',
                    )
                  )
                    return
                  await restore(b, store)
                }
                setFile(undefined)
                setMessage('Прогрес відновлено.')
              } catch {
                setMessage(
                  'Не вдалося відновити копію. Перевірте формат, версію та доступний простір. Поточний прогрес збережено.',
                )
              }
            }}
          />
        </label>
        <p role="status">{message}</p>
      </section>
    </>
  )
}
export function Settings({ d, ready, update }: { d: Data; ready: string; update?: () => void }) {
  const [storage, setStorage] = useState('')
  return (
    <>
      <PageTitle title="Налаштування" />
      <Tile
        icon={CloudDownload}
        title="Хмарний прогрес"
        detail="Вхід через Google і синхронізація"
        path="cloud"
      />
      <section className="panel">
        <label>
          Оформлення
          <select value={d.settings.theme ?? 'system'} onChange={(e) => setTheme(e.target.value)}>
            <option value="system">Системне</option>
            <option value="light">Світле</option>
            <option value="dark">Темне</option>
          </select>
        </label>
      </section>
      <Tile
        icon={HardDrive}
        title="Резервне копіювання"
        detail="Експорт або відновлення прогресу"
        path="backup"
      />
      <section className="panel">
        <h2>
          <CloudDownload /> Офлайн-доступ
        </h2>
        <p role="status">{ready}</p>
        {update && (
          <button className="primary" onClick={update}>
            Застосувати оновлення
          </button>
        )}
        <button
          className="secondary"
          onClick={async () =>
            setStorage(
              (await navigator.storage?.persist?.())
                ? 'Постійне сховище дозволено.'
                : 'Браузер поки не надав постійне сховище. Зберігайте резервні копії.',
            )
          }
        >
          Запросити постійне сховище
        </button>
        <p role="status">{storage}</p>
      </section>
      <section className="panel">
        <h2>Встановлення на iPhone</h2>
        <ol>
          <li>
            Відкрийте в Safari{' '}
            <a href="https://artyrnikotor-bot.github.io/espanol-1200/">Español 1200</a>.
          </li>
          <li>Відкрийте меню «Поділитися».</li>
          <li>Виберіть «На початковий екран».</li>
          <li>Увімкніть «Відкривати як вебзастосунок», якщо доступно.</li>
          <li>Натисніть «Додати».</li>
          <li>Запустіть Español 1200 з початкового екрана.</li>
          <li>Залишайтесь онлайн до повідомлення про готовність до офлайн-навчання.</li>
        </ol>
      </section>
    </>
  )
}
