import { admin, bad, body, mustManager } from "~~/server/utils/app";
import { CreateOrgUserSchema } from "~~/server/utils/schemas";
import { getOrgUserIds, invalidateWorkspaceCacheForUsers } from "~~/server/utils/workspace-cache";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const b = await body(event, CreateOrgUserSchema);
  const a = admin(event);

  const { data: created, error: createErr } = await a.auth.admin.createUser({
    email: b.email,
    user_metadata: { first_name: b.firstName, last_name: b.lastName },
  });

  if (createErr || !created?.user?.id) {
    throw bad(400, createErr?.message ?? "Auth user create failed");
  }

  const uid = created.user.id;

  const { error } = await a.from("users").insert({
    auth_user_id: uid,
    org_id: me.org_id,
    first_name: b.firstName,
    last_name: b.lastName,
    email: b.email,
    role: b.role ?? "staff",
    avatar_path: b.avatarPath ?? null,
    description: b.description ?? null,
  });

  if (error) {
    await a.auth.admin.deleteUser(uid);
    throw bad(400, error.message);
  }

  const userIds = await getOrgUserIds(a, me.org_id);
  await invalidateWorkspaceCacheForUsers(userIds);

  return { ok: true };
});
