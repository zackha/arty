import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineCachedEventHandler(
  async (event) => {
    const id = await mustUid(event);
    const supa = await serverSupabaseClient(event);

    const { data: me, error: meErr } = await supa
      .from("users")
      .select("auth_user_id, first_name, last_name, email, role, org_id, avatar_path, description, last_seen_at, assigned_ticket_notifications, supervised_team_notifications")
      .eq("auth_user_id", id)
      .maybeSingle();

    if (meErr) throw bad(400, meErr.message);
    if (!me) throw bad(404, "User not found");

    const { data: organization, error: orgErr } = await supa.from("organizations").select("id, name, logo_path, created_at").eq("id", me.org_id).maybeSingle();

    if (orgErr) throw bad(400, orgErr.message);

    return { ...me, organization };
  },
  { maxAge: 5, swr: false, getKey: mustUid, name: "me" },
);
