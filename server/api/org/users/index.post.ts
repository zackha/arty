import { admin, bad, body, mustManager } from "~~/server/lib/app";
import { CreateOrgUserSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const b = await body(event, CreateOrgUserSchema);
  const a = admin(event);
  const avatarPath = b.avatarPath?.trim() || null;

  const redirectTo = `${getRequestURL(event).origin}/confirm`;

  const { data: created, error: createErr } = await a.auth.admin.inviteUserByEmail(b.email, {
    redirectTo,
    data: { first_name: b.firstName, last_name: b.lastName, onboarding_done: true, onboarding_done_at: new Date().toISOString() },
  });

  if (createErr || !created?.user?.id) {
    throw bad(400, createErr?.message ?? "Auth user create failed");
  }

  const uid = created.user.id;

  const { error } = await a.from("users").insert({
    auth_user_id: uid,
    org_id: me.org_id,
    first_name: b.firstName,
    last_name: b.lastName,
    email: b.email,
    role: b.role ?? "staff",
    avatar_path: avatarPath,
    description: b.description ?? null,
  });

  if (error) {
    await a.auth.admin.deleteUser(uid);
    throw bad(400, error.message);
  }

  return { ok: true, userId: uid };
});
