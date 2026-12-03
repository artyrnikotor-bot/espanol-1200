import { z } from 'zod'

export const profileSchema = z.object({
  sub: z.string().regex(/^[A-Za-z0-9_-]{1,255}$/),
  email: z.string().email(),
})
export type Profile = z.infer<typeof profileSchema>
export const profileKey = 'espanol-1200.google-profile'

export function savedProfile(): Profile | undefined {
  try {
    return profileSchema.parse(JSON.parse(localStorage.getItem(profileKey) ?? 'null'))
  } catch {
    return undefined
  }
}

export function profileDatabase(sub: string) {
  return 'espanol-1200.google.' + sub
}
