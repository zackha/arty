import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, mapRpcError, mustManager } from "~~/server/lib/app";
import { syncOrgSeats } from "~~/server/utils/paddle";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing user id");

  // Confirms the person is in this organization, so it comes before anything the service role does. Safe to repeat if a later step fails.
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("reactivate_org_user", { p_user_id: id });
  if (error) mapRpcError(error);

  const a = admin(event);
  const { error: authError } = await a.auth.admin.updateUserById(id, { ban_duration: "none" });
  if (authError) throw bad(500, authError.message);

  await syncOrgSeats(a, me.org_id);

  return { ok: true };
});
