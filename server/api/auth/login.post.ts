import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'

const BodySchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(200),
})

export default eventHandler(async (event) => {
  const body = await readValidatedBody(event, BodySchema.parse)
  const email = body.email.toLowerCase()

  const [user] = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      passwordHash: schema.users.passwordHash,
    })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1)

  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Bad credentials.' })
  }

  const ok = await verifyPassword(user.passwordHash, body.password)
  if (!ok) {
    throw createError({ statusCode: 401, statusMessage: 'Bad credentials.' })
  }

  await setUserSession(event, {
    user: { id: String(user.id), email: user.email, name: user.name },
  })

  return { id: user.id, name: user.name, email: user.email }
})
