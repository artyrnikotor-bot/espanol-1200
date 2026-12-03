import type { Topic } from './schema'
const modules = import.meta.glob<Topic>('./content/*/*.json', { eager: true, import: 'default' })
export const topics = Object.values(modules).sort((a, b) => a.id.localeCompare(b.id))
export const questions = topics.flatMap((t) => t.questions)
export const byId = new Map(questions.map((q) => [q.id, q]))
export const byTopic = new Map(topics.map((t) => [t.id, t]))
