import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { categories, levels, topicSchema } from '../src/schema'
const counts = [16, 14, 12, 8, 6, 4]
const expected = [5, 4, 3, 4, 2, 2]
const totals = Object.fromEntries(categories.map((c) => [c, 0]))
const normalize = (s: string) => s.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ' ').trim()
const prompts = new Set<string>()
const ids = new Set<string>()
const coverage = []
const positions: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 }
for (const [i, level] of levels.entries()) {
  const files = readdirSync('src/content/' + level)
    .filter((f) => f.endsWith('.json'))
    .sort()
  assert.equal(files.length, counts[i], level + ' topic count')
  for (const [j, file] of files.entries()) {
    const id = level + '-' + String(j + 1).padStart(2, '0')
    assert.equal(file, id + '.json')
    const t = topicSchema.parse(
      JSON.parse(readFileSync('src/content/' + level + '/' + file, 'utf8')),
    )
    assert.equal(t.id, id)
    assert.match(t.theory, /[а-яіїєґ]/iu)
    const topicPositions = { a: 0, b: 0, c: 0, d: 0 }
    for (const [k, q] of t.questions.entries()) {
      assert.equal(q.id, id + '-Q' + String(k + 1).padStart(2, '0'))
      assert.equal(q.level, level)
      assert.equal(q.topicId, id)
      assert(!ids.has(q.id))
      ids.add(q.id)
      const sig = normalize(q.prompt)
      assert(!prompts.has(sig), 'Duplicate question ' + q.id)
      prompts.add(sig)
      assert.equal(new Set(q.options.map((o) => normalize(o.text))).size, 4, q.id)
      assert.equal(new Set(q.options.map((o) => o.id)).size, 4, q.id)
      assert(
        q.options.some((o) => o.id === q.correctOptionId),
        q.id,
      )
      for (const field of [q.explanationUk, q.exampleUk]) assert.match(field, /[а-яіїєґ]/iu, q.id)
      assert.match(q.exampleEs, /[a-záéíóúñ]/i)
      assert.doesNotMatch(q.exampleEs, /[а-яіїєґ]/iu, q.id)
      for (const field of [q.prompt, q.explanationUk, q.exampleUk])
        assert.doesNotMatch(field, /[ыэёъ]/iu, q.id)
      assert.equal(new Set(q.conceptIds).size, q.conceptIds.length, q.id)
      q.conceptIds.forEach((concept) => assert.match(concept, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, q.id))
      positions[q.correctOptionId]++
      topicPositions[q.correctOptionId]++
      totals[q.type]++
    }
    categories.forEach((c, n) =>
      assert.equal(t.questions.filter((q) => q.type === c).length, expected[n], id + ' ' + c),
    )
    for (const n of Object.values(topicPositions))
      assert(n >= 3 && n <= 7, id + ' answer distribution')
    coverage.push({ id, title: t.title, questions: t.questions.length })
  }
}
for (const count of Object.values(positions))
  assert(count >= 200 && count <= 400, 'Suspicious answer distribution')
assert.equal(ids.size, 1200)
const report = {
  topics: coverage.length,
  questions: ids.size,
  options: ids.size * 4,
  explanations: ids.size,
  theory: coverage.length,
  categories: totals,
  positions,
  coverage,
}
if (process.argv.includes('--write'))
  writeFileSync('CONTENT_COVERAGE.json', JSON.stringify(report, null, 2) + '\n')
else
  assert.deepEqual(
    JSON.parse(readFileSync('CONTENT_COVERAGE.json', 'utf8')),
    report,
    'Coverage is stale',
  )
console.log(JSON.stringify({ ...report, coverage: undefined }, null, 2))
