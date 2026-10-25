import { serverSupabaseClient } from "#supabase/server";
import { body, mapRpcError } from "~~/server/lib/app";
import { RegisterDeviceSchema } from "~~/shared/utils/schemas";

// The mobile and desktop apps register their device each time they open (see register_device).
export default defineEventHandler(async (event) => {
  const b = await body(event, RegisterDeviceSchema);
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("register_device", {
    p_install_id: b.installId,
    p_platform: b.platform,
    p_push_token: b.pushToken ?? undefined,
    p_brand: b.brand ?? undefined,
    p_model: b.model ?? undefined,
    p_os_version: b.osVersion ?? undefined,
    p_app_version: b.appVersion ?? undefined,
  });
  if (error) mapRpcError(error);
  return { ok: true };
});
