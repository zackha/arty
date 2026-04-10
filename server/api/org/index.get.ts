import { serverSupabaseClient } from "#supabase/server";
import { bad, meLite } from "~~/server/lib/app";

export default defineCachedEventHandler(
  async (event) => {
    const me = await meLite(event);
    const supa = await serverSupabaseClient(event);
    const { data: organization, error: orgErr } = await supa.from("organizations").select("id, name, logo_path, created_at").eq("id", me.org_id).maybeSingle();
    if (orgErr) throw bad(400, orgErr.message);
    const { data: users, error: usersErr } = await supa
      .from("users")
      .select("auth_user_id, first_name, last_name, email, role, created_at, avatar_path, description, last_seen_at")
      .eq("org_id", me.org_id)
      .order("created_at", { ascending: true });
    if (usersErr) throw bad(400, usersErr.message);
    return { organization, users: users ?? [] };
  },
  { maxAge: 15, swr: true, getKey: async (event) => (await meLite(event)).org_id, name: "org" },
);
