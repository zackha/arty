import { admin, bad, body, mustManager } from "~~/server/lib/app";
import { UpdateOrgUserSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const redirectTo = `${getRequestURL(event).origin}/confirm`;

  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing user id");

  const b = await body(event, UpdateOrgUserSchema);
  const a = admin(event);
  const nextEmail = b.email.trim().toLowerCase();
  const avatarPath = b.avatarPath?.trim() || null;

  const { data: existing, error: existingErr } = await a.from("users").select("email").eq("org_id", me.org_id).eq("auth_user_id", id).maybeSingle();

  if (existingErr) throw bad(400, existingErr.message);
  if (!existing) throw bad(404, "User not found");

  const isEmailChanged = (existing.email || "").trim().toLowerCase() !== nextEmail;

  if (isEmailChanged) {
    const { error: authErr } = await a.auth.admin.updateUserById(id, { email: nextEmail });
    if (authErr) throw bad(400, authErr.message);
  }

  if (b.newPassword) {
    const { error: authErr } = await a.auth.admin.updateUserById(id, { password: b.newPassword });
    if (authErr) throw bad(400, authErr.message);
  }

  const { error } = await a
    .from("users")
    .update({
      first_name: b.firstName,
      last_name: b.lastName,
      email: nextEmail,
      role: b.role,
      avatar_path: avatarPath,
      description: b.description ?? null,
    })
    .eq("org_id", me.org_id)
    .eq("auth_user_id", id);

  if (error) throw bad(400, error.message);

  if (isEmailChanged) {
    const { error: mailErr } = await a.auth.signInWithOtp({
      email: nextEmail,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: redirectTo,
      },
    });

    if (mailErr) throw bad(400, mailErr.message);
  }

  return { ok: true };
});
