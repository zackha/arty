import { z } from "zod";
import { serverSupabaseServiceRole, serverSupabaseUser, serverSupabaseClient } from "#supabase/server";

const Body = z.object({
  name: z.string().trim().min(1).max(200),
  logoPath: z.string().trim().max(500).optional(),
});

export default defineEventHandler(async (event) => {
  const claims = await serverSupabaseUser(event);
  const uid = (claims as any)?.sub || (claims as any)?.id;
  if (!uid) throw createError({ statusCode: 401, statusMessage: "Unauthorized" });

  const parsed = Body.safeParse(await readBody(event));
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: "Invalid body" });
  const body = parsed.data;

  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const { data: me, error: meErr } = await supa.from("users").select("org_id, role").eq("auth_user_id", uid).single();

  if (meErr) throw createError({ statusCode: 400, statusMessage: meErr.message });
  if (me.role !== "manager") throw createError({ statusCode: 403, statusMessage: "Only managers can update org" });

  const { error: updErr } = await admin
    .from("organizations")
    .update({ name: body.name, logo_path: body.logoPath ?? null })
    .eq("id", me.org_id);

  if (updErr) throw createError({ statusCode: 400, statusMessage: updErr.message });

  return { ok: true };
});
