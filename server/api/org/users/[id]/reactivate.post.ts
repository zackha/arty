import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, mapRpcError, mustManager } from "~~/server/lib/app";
import { syncPaddleSeats } from "~~/server/utils/paddle";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing user id");

  const a = admin(event);
  const { error: authError } = await a.auth.admin.updateUserById(id, { ban_duration: "none" });
  if (authError) throw bad(500, authError.message);

  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("reactivate_org_user", { p_user_id: id });
  if (error) {
    await a.auth.admin.updateUserById(id, { ban_duration: "876000h" }).catch(() => null);
    mapRpcError(error);
  }

  const { data: org } = await a.from("organizations").select("paddle_subscription_id, paddle_price_id, paddle_seats").eq("id", me.org_id).maybeSingle();
  if (org?.paddle_subscription_id && org.paddle_price_id && org.paddle_seats) {
    await syncPaddleSeats(org.paddle_subscription_id, org.paddle_price_id, org.paddle_seats + 1).catch(() => null);
  }

  return { ok: true };
});
