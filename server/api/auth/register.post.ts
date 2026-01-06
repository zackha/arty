// server/api/auth/register.post.ts
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'

const BodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(200),
})

export default eventHandler(async (event) => {
  const body = await readValidatedBody(event, BodySchema.parse)

  const name = body.name
  const email = body.email.toLowerCase()
  const passwordHash = await hashPassword(body.password)

  const existing = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1)

  if (existing.length > 0) {
    throw createError({ statusCode: 409, statusMessage: 'Email already registered.' })
  }

  const [user] = await db
    .insert(schema.users)
    .values({
      name,
      email,
      passwordHash,
    })
    .returning({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      createdAt: schema.users.createdAt,
    })

  await setUserSession(event, {
    user: { id: String(user.id), email: user.email, name: user.name },
  })

  return user
})
