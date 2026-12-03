import { z } from 'zod'
export const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export const categories = [
  'fill-in-the-blank',
  'uk-es',
  'es-uk',
  'grammar',
  'dialogue',
  'reading',
] as const
const nonempty = z.string().trim().min(1)
export const questionSchema = z.object({
  id: z.string().regex(/^[ABC][12]-\d\d-Q\d\d$/),
  topicId: nonempty,
  level: z.enum(levels),
  conceptIds: z.array(nonempty).min(1),
  difficulty: z.number().int().min(1).max(5),
  type: z.enum(categories),
  prompt: nonempty,
  options: z.array(z.object({ id: z.enum(['a', 'b', 'c', 'd']), text: nonempty })).length(4),
  correctOptionId: z.enum(['a', 'b', 'c', 'd']),
  explanationUk: nonempty,
  exampleEs: nonempty,
  exampleUk: nonempty,
  curriculumReference: nonempty,
})
export const topicSchema = z.object({
  id: nonempty,
  title: nonempty,
  objectives: z.array(nonempty).min(1),
  theory: nonempty,
  questions: z.array(questionSchema).length(20),
})
export type Question = z.infer<typeof questionSchema>
export type Topic = z.infer<typeof topicSchema>
export type Level = (typeof levels)[number]
