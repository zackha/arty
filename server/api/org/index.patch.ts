import { admin, bad, body, mustManager } from "~~/server/utils/app";
import { UpdateOrgSchema } from "~~/server/utils/schemas";
import { getOrgUserIds, invalidateWorkspaceCacheForUsers } from "~~/server/utils/workspace-cache";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const b = await body(event, UpdateOrgSchema);
  const a = admin(event);

  const { error } = await a
    .from("organizations")
    .update({ name: b.name, logo_path: b.logoPath ?? null })
    .eq("id", me.org_id);

  if (error) throw bad(400, error.message);
  const userIds = await getOrgUserIds(a, me.org_id);
  await invalidateWorkspaceCacheForUsers(userIds);
  return { ok: true };
});
