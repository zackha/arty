// server/api/me/index.get.ts
import { serverSupabaseClient, serverSupabaseUser } from "#supabase/server";

export default defineEventHandler(async (event) => {
  const supa = await serverSupabaseClient(event);
  const claims = await serverSupabaseUser(event);

  const uid = (claims as any)?.sub || (claims as any)?.id;

  const { data: me } = await supa.from("users").select("auth_user_id, first_name, last_name, email, role, org_id, avatar_path, description").eq("auth_user_id", uid).maybeSingle();

  if (!me) {
    throw createError({
      statusCode: 404,
      statusMessage: "User not found",
    });
  }

  const { data: org } = await supa.from("organizations").select("id, name, logo_path, created_at").eq("id", me.org_id).maybeSingle();

  return { ...me, organization: org };
});
