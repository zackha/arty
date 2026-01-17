import { createError } from "h3";
import { serverSupabaseClient, serverSupabaseUser } from "#supabase/server";

const getUserId = (claims: unknown) => (claims as { sub?: string; id?: string } | null)?.sub ?? (claims as { id?: string } | null)?.id;

export default defineEventHandler(async (event) => {
  const supa = await serverSupabaseClient(event);
  const uid = getUserId(await serverSupabaseUser(event));

  if (!uid) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const { data: me, error: meError } = await supa
    .from("users")
    .select("auth_user_id, first_name, last_name, email, role, org_id, avatar_path, description")
    .eq("auth_user_id", uid)
    .maybeSingle();

  if (meError) {
    throw createError({ statusCode: 400, statusMessage: meError.message });
  }

  if (!me) {
    throw createError({ statusCode: 404, statusMessage: "User not found" });
  }

  const { data: organization, error: orgError } = await supa
    .from("organizations")
    .select("id, name, logo_path, created_at")
    .eq("id", me.org_id)
    .maybeSingle();

  if (orgError) {
    throw createError({ statusCode: 400, statusMessage: orgError.message });
  }

  return { ...me, organization };
});
