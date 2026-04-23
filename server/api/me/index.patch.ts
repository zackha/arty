import { serverSupabaseClient } from "#supabase/server";
import { bad, body, mustUid } from "~~/server/lib/app";
import { UpdateMeSchema } from "~~/server/utils/schemas";
import { invalidateUserCaches } from "~~/server/utils/cache";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const b = await body(event, UpdateMeSchema);
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("update_me", {
    p_first_name: b.firstName,
    p_last_name: b.lastName,
    p_avatar_path: b.avatarPath,
    p_description: b.description,
  });
  if (error) throw bad(400, error.message);
  await invalidateUserCaches(uid, "me");
  return { ok: true };
});
