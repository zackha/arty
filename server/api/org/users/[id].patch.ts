import { admin, bad, body, mustManager } from "~~/server/utils/app";
import { UpdateOrgUserSchema } from "~~/server/utils/schemas";
import { getOrgUserIds, invalidateWorkspaceCacheForUsers } from "~~/server/utils/workspace-cache";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);

  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing user id");

  const b = await body(event, UpdateOrgUserSchema);
  const a = admin(event);

  const { error } = await a
    .from("users")
    .update({
      first_name: b.firstName,
      last_name: b.lastName,
      role: b.role,
      avatar_path: b.avatarPath ?? null,
      description: b.description ?? null,
    })
    .eq("org_id", me.org_id)
    .eq("auth_user_id", id);

  if (error) throw bad(400, error.message);

  const userIds = await getOrgUserIds(a, me.org_id);
  await invalidateWorkspaceCacheForUsers([...userIds, id]);

  return { ok: true };
});
