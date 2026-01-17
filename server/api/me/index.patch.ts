import { createError, readBody } from "h3";
import { z } from "zod";
import { serverSupabaseClient, serverSupabaseUser } from "#supabase/server";

const Body = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  avatarPath: z.string().trim().max(500).optional(),
  description: z.string().trim().max(500).optional(),
});

const getUserId = (claims: unknown) => (claims as { sub?: string; id?: string } | null)?.sub ?? (claims as { id?: string } | null)?.id;

export default defineEventHandler(async (event) => {
  const uid = getUserId(await serverSupabaseUser(event));
  if (!uid) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const parsed = Body.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: "Invalid body" });
  }

  const supa = await serverSupabaseClient(event);
  const { firstName, lastName, avatarPath, description } = parsed.data;

  const { error } = await supa
    .from("users")
    .update({
      first_name: firstName,
      last_name: lastName,
      avatar_path: avatarPath ?? null,
      description: description ?? null,
    })
    .eq("auth_user_id", uid);

  if (error) {
    throw createError({ statusCode: 400, statusMessage: error.message });
  }

  return { ok: true };
});
