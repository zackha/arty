// server/api/org/users/index.patch.ts
import { z } from "zod";
import { serverSupabaseServiceRole, serverSupabaseUser, serverSupabaseClient } from "#supabase/server";

const Body = z.object({
  authUserId: z.string().uuid(),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  role: z.enum(["manager", "staff"]),
  avatarPath: z.string().trim().max(500).optional(),
  description: z.string().trim().max(500).optional(),
});

export default defineEventHandler(async (event) => {
  const claims = await serverSupabaseUser(event);
  const uid = (claims as any)?.sub || (claims as any)?.id;

  const parsed = Body.safeParse(await readBody(event));
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: "Invalid body" });
  const body = parsed.data;

  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const { data: me, error: meError } = await supa.from("users").select("org_id, role").eq("auth_user_id", uid).single();

  if (meError || !me) throw createError({ statusCode: 403, statusMessage: "User not found in org" });

  await admin
    .from("users")
    .update({
      first_name: body.firstName,
      last_name: body.lastName,
      role: body.role,
      avatar_path: body.avatarPath ?? null,
      description: body.description ?? null,
    })
    .eq("auth_user_id", body.authUserId)
    .eq("org_id", me.org_id);

  return { ok: true };
});
