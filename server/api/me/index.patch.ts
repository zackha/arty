import { serverSupabaseClient } from "#supabase/server";
import { bad, body, mustUid } from "~~/server/utils/app";
import { UpdateMeSchema } from "~~/server/utils/schemas";
import { invalidateWorkspaceCacheForUsers } from "~~/server/utils/workspace-cache";

export default defineEventHandler(async (event) => {
  const id = await mustUid(event);
  const b = await body(event, UpdateMeSchema);
  const supa = await serverSupabaseClient(event);

  const { error } = await supa
    .from("users")
    .update({
      first_name: b.firstName,
      last_name: b.lastName,
      avatar_path: b.avatarPath ?? null,
      description: b.description ?? null,
    })
    .eq("auth_user_id", id);

  if (error) throw bad(400, error.message);
  await invalidateWorkspaceCacheForUsers([id]);
  return { ok: true };
});
