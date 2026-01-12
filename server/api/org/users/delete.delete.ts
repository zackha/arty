import { z } from "zod";
import { serverSupabaseServiceRole, serverSupabaseUser, serverSupabaseClient } from "#supabase/server";

const Body = z.object({
  authUserId: z.string().uuid(),
});

export default defineEventHandler(async (event) => {
  const claims = await serverSupabaseUser(event);
  const uid = (claims as any)?.sub || (claims as any)?.id;
  if (!uid) throw createError({ statusCode: 401, statusMessage: "Unauthorized" });

  const parsed = Body.safeParse(await readBody(event));
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: "Invalid body" });
  const { authUserId } = parsed.data;

  if (authUserId === uid) {
    throw createError({ statusCode: 400, statusMessage: "Kendini silemezsin" });
  }

  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const { data: me, error: meErr } = await supa.from("users").select("org_id, role").eq("auth_user_id", uid).single();

  if (meErr) throw createError({ statusCode: 400, statusMessage: meErr.message });
  if (me.role !== "manager") throw createError({ statusCode: 403, statusMessage: "Only managers can delete users" });

  // Hedef kullanıcı aynı org’da mı?
  const { data: target, error: tErr } = await admin.from("users").select("auth_user_id, org_id").eq("auth_user_id", authUserId).maybeSingle();

  if (tErr) throw createError({ statusCode: 400, statusMessage: tErr.message });
  if (!target || target.org_id !== me.org_id) {
    throw createError({ statusCode: 404, statusMessage: "User not found in your org" });
  }

  // Önce Auth user sil (public.users FK cascade var ama biz yine de temiz tutacağız)
  await admin.auth.admin.deleteUser(authUserId);

  // Garanti temizlik (optional ama minimal ve güvenli)
  await admin.from("users").delete().eq("auth_user_id", authUserId).eq("org_id", me.org_id);

  return { ok: true };
});
