import { serverSupabaseClient } from "#supabase/server";
import { body, mapRpcError } from "~~/server/lib/app";
import { SignOutDeviceSchema } from "~~/shared/utils/schemas";

// Signing out on a device stops its push notifications; the device itself stays known (see sign_out_device).
export default defineEventHandler(async (event) => {
  const b = await body(event, SignOutDeviceSchema);
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("sign_out_device", { p_install_id: b.installId });
  if (error) mapRpcError(error);
  return { ok: true };
});
