import { readFileSync } from 'node:fs'
const config = JSON.parse(readFileSync('public/google-config.json', 'utf8'))
const client = process.env.VITE_GOOGLE_CLIENT_ID?.trim() || config.clientId
if (!/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(client)) {
  throw Error('Для публікації налаштуйте VITE_GOOGLE_CLIENT_ID. Інструкція у GOOGLE_DRIVE.md.')
}
