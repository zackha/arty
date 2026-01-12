import { serverSupabaseServiceRole, serverSupabaseUser, serverSupabaseClient } from "#supabase/server";

export default defineEventHandler(async (event) => {
  const supa = await serverSupabaseClient(event);
  const claims = await serverSupabaseUser(event);

  const uid = (claims as any)?.sub || (claims as any)?.id;
  if (!uid) throw createError({ statusCode: 401, statusMessage: "Unauthorized" });

  // Bu user hangi org'da?
  const { data: me, error: meErr } = await supa.from("users").select("org_id").eq("auth_user_id", uid).single();

  if (meErr) throw createError({ statusCode: 400, statusMessage: meErr.message });

  // Server-side güvenli şekilde listelemek için service role kullanalım (RLS yokken de stabil)
  const admin = serverSupabaseServiceRole(event);

  const { data: org, error: orgErr } = await admin.from("organizations").select("id, name, logo_path, created_at").eq("id", me.org_id).single();

  if (orgErr) throw createError({ statusCode: 400, statusMessage: orgErr.message });

  const { data: users, error: usersErr } = await admin
    .from("users")
    .select("auth_user_id, first_name, last_name, email, role, created_at")
    .eq("org_id", me.org_id)
    .order("created_at", { ascending: true });

  if (usersErr) throw createError({ statusCode: 400, statusMessage: usersErr.message });

  return { organization: org, users: users ?? [] };
});
