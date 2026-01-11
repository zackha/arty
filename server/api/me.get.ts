import { serverSupabaseClient, serverSupabaseUser } from "#supabase/server";

export default defineEventHandler(async (event) => {
  const supa = await serverSupabaseClient(event);
  const claims = await serverSupabaseUser(event);

  const uid = (claims as any)?.sub || (claims as any)?.id;
  if (!uid) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  // single() yerine maybeSingle(): 0 kayıt varsa patlamasın
  const { data: me, error: meErr } = await supa.from("users").select("auth_user_id, first_name, last_name, email, role, org_id").eq("auth_user_id", uid).maybeSingle();

  if (meErr) {
    throw createError({ statusCode: 400, statusMessage: meErr.message });
  }

  // Profil yoksa: kullanıcı auth var ama public.users yok
  if (!me) {
    throw createError({
      statusCode: 404,
      statusMessage: "Profile not found. Please register first.",
    });
  }

  const { data: org, error: orgErr } = await supa.from("organizations").select("id, name, logo_path, created_at").eq("id", me.org_id).single();

  if (orgErr) {
    throw createError({ statusCode: 400, statusMessage: orgErr.message });
  }

  return { ...me, organization: org };
});
