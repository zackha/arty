import { admin, bad, meLite } from "~~/server/utils/app";
import { workspaceCacheOptions } from "~~/server/utils/workspace-cache";

export default defineCachedEventHandler(
  async (event) => {
    const me = await meLite(event);
    const a = admin(event);

    const { data: organization, error: orgErr } = await a.from("organizations").select("id, name, logo_path, created_at").eq("id", me.org_id).maybeSingle();

    if (orgErr) throw bad(400, orgErr.message);

    const { data: users, error: usersErr } = await a
      .from("users")
      .select("auth_user_id, first_name, last_name, email, role, created_at, avatar_path, description")
      .eq("org_id", me.org_id)
      .order("created_at", { ascending: true });

    if (usersErr) throw bad(400, usersErr.message);

    return { organization, users: users ?? [] };
  },
  workspaceCacheOptions("org"),
);
