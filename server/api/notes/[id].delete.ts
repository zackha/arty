import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { invalidateUserCaches } from "~~/server/utils/cache";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const id = event.context.params?.id as string;
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("delete_note", { p_id: id });
  if (error) throw bad(error.code === "42704" ? 404 : 400, error.message);
  await invalidateUserCaches(uid, "notes");
  return { ok: true };
});
