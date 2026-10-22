import { admin, bad, body, mustUid } from "~~/server/lib/app";
import { RemoveDeviceSchema } from "~~/shared/utils/schemas";

// Forgets this device on sign-out, so it stops receiving notifications. Only the caller's own device can be removed.
export default defineEventHandler(async (event) => {
  const [uid, b] = await Promise.all([mustUid(event), body(event, RemoveDeviceSchema)]);
  const { error } = await admin(event).from("user_devices").delete().eq("push_token", b.pushToken).eq("user_id", uid);
  if (error) throw bad(400, error.message);
  return { ok: true };
});
