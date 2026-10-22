import { admin, bad, body, meLite } from "~~/server/lib/app";
import { RegisterDeviceSchema } from "~~/shared/utils/schemas";

// The mobile app registers its device each time it opens: new devices are added, known ones refreshed,
// and a device someone else last used moves to the current user.
export default defineEventHandler(async (event) => {
  const [me, b] = await Promise.all([meLite(event), body(event, RegisterDeviceSchema)]);
  const { error } = await admin(event)
    .from("user_devices")
    .upsert(
      {
        push_token: b.pushToken,
        org_id: me.org_id,
        user_id: me.auth_user_id,
        platform: b.platform,
        brand: b.brand ?? null,
        model: b.model ?? null,
        os_version: b.osVersion ?? null,
        app_version: b.appVersion ?? null,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: "push_token" },
    );
  if (error) throw bad(400, error.message);
  return { ok: true };
});
