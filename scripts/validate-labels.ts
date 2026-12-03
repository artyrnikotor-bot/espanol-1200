import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { levels, topicSchema } from '../src/schema'

const labels: Record<string, unknown> = JSON.parse(readFileSync('src/concept-labels.json', 'utf8'))
const concepts = new Set<string>()

for (const level of levels) {
  const directory = 'src/content/' + level
  for (const file of readdirSync(directory).filter((name) => name.endsWith('.json'))) {
    const topic = topicSchema.parse(JSON.parse(readFileSync(directory + '/' + file, 'utf8')))
    for (const question of topic.questions) {
      for (const id of question.conceptIds) {
        concepts.add(id)
        const label = labels[id]
        assert(
          typeof label === 'string' && /[а-яіїєґ]/iu.test(label),
          `${question.id}: відсутня українська назва поняття ${id}`,
        )
      }
    }
  }
}

console.log(`Українські назви понять перевірено: ${concepts.size}.`)
