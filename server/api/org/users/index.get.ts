import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/utils/app";
import { workspaceCacheOptions } from "~~/server/utils/workspace-cache";

export default defineCachedEventHandler(
  async (event) => {
    const uid = await mustUid(event);
    const supa = await serverSupabaseClient(event);

    // me -> org_id
    const { data: me, error: meErr } = await supa.from("users").select("org_id").eq("auth_user_id", uid).maybeSingle();
    if (meErr) throw bad(400, meErr.message);
    if (!me?.org_id) throw bad(404, "User not found");

    const { data, error } = await supa
      .from("users")
      .select("auth_user_id, first_name, last_name, email, role, created_at, avatar_path, description")
      .eq("org_id", me.org_id)
      .order("first_name", { ascending: true });

    if (error) throw bad(400, error.message);

    return data ?? [];
  },
  workspaceCacheOptions("orgUsers"),
);
