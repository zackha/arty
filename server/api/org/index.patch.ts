import { createError, readBody } from "h3";
import { z } from "zod";
import { serverSupabaseClient, serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";

const Body = z.object({
  name: z.string().trim().min(1).max(200),
  logoPath: z.string().trim().max(500).optional(),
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
  const admin = serverSupabaseServiceRole(event);

  const { data: me, error: meError } = await supa
    .from("users")
    .select("org_id")
    .eq("auth_user_id", uid)
    .maybeSingle();

  if (meError) {
    throw createError({ statusCode: 400, statusMessage: meError.message });
  }

  if (!me?.org_id) {
    throw createError({ statusCode: 404, statusMessage: "User record not found" });
  }

  const { error } = await admin
    .from("organizations")
    .update({ name: parsed.data.name, logo_path: parsed.data.logoPath ?? null })
    .eq("id", me.org_id);

  if (error) {
    throw createError({ statusCode: 400, statusMessage: error.message });
  }

  return { ok: true };
});
