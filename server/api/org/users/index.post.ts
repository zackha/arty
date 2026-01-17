// server/api/org/users/index.post.ts
import { z } from "zod";
import { serverSupabaseServiceRole, serverSupabaseUser, serverSupabaseClient } from "#supabase/server";

const Body = z.object({
  email: z.string().trim().email().max(255),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  avatarPath: z.string().trim().max(500).optional(),
  description: z.string().trim().max(500).optional(),
  role: z.enum(["staff", "manager"]).optional(),
});

export default defineEventHandler(async (event) => {
  const parsed = Body.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: "Invalid request body" });
  }
  const body = parsed.data;

  const claims = await serverSupabaseUser(event);
  const uid = (claims as any)?.sub || (claims as any)?.id;

  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const { data: me, error: meErr } = await supa.from("users").select("org_id, role").eq("auth_user_id", uid).single();

  if (meErr || !me) {
    throw createError({
      statusCode: 403,
      statusMessage: "User not found or not authorized",
    });
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: body.email,
    user_metadata: {
      first_name: body.firstName,
      last_name: body.lastName,
    },
  });

  if (createErr || !created?.user?.id) {
    throw createError({
      statusCode: 400,
      statusMessage: createErr?.message ?? "Auth user create failed",
    });
  }

  await admin.from("users").insert({
    auth_user_id: created.user.id,
    org_id: me.org_id,
    first_name: body.firstName,
    last_name: body.lastName,
    email: body.email,
    role: body.role ?? "staff",
    avatar_path: body.avatarPath ?? null,
    description: body.description ?? null,
  });

  return { ok: true };
});
