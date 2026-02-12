// server/api/onboarding/complete.post.ts
import { admin, bad, body, mustUid } from "~~/server/lib/app";
import { CompleteOnboardingSchema } from "~~/server/utils/schemas";

type Role = "staff" | "manager";
type CreatedUser = {
  auth_user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  description: string | null;
};

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const b = await body(event, CompleteOnboardingSchema);
  const a = admin(event);
  const redirectTo = `${getRequestURL(event).origin}/confirm`;

  const now = new Date().toISOString();

  const { data: authData, error: authErr } = await a.auth.admin.getUserById(uid);
  if (authErr) throw bad(400, authErr.message);

  const ownerEmail = authData.user?.email?.trim().toLowerCase();
  if (!ownerEmail) throw bad(400, "Email not found");

  const setOwnerMeta = async (orgId: string) => {
    const { error } = await a.auth.admin.updateUserById(uid, {
      user_metadata: {
        ...(authData.user?.user_metadata ?? {}),
        first_name: b.firstName,
        last_name: b.lastName,
        onboarding_done: true,
        onboarding_done_at: authData.user?.user_metadata?.onboarding_done_at ?? now,
      },
    });
    if (error) throw bad(400, error.message);

    return { ok: true, orgId, ownerUserId: uid, createdUsers: [] as CreatedUser[] };
  };

  const { data: existing, error: existingErr } = await a.from("users").select("org_id").eq("auth_user_id", uid).maybeSingle();
  if (existingErr) throw bad(400, existingErr.message);
  if (existing?.org_id) return setOwnerMeta(existing.org_id);

  const { data: org, error: orgErr } = await a.from("organizations").insert({ name: b.organizationName }).select("id").single();
  if (orgErr || !org?.id) throw bad(400, orgErr?.message ?? "Org create failed");

  const { error: ownerErr } = await a.from("users").insert({
    auth_user_id: uid,
    org_id: org.id,
    first_name: b.firstName,
    last_name: b.lastName,
    email: ownerEmail,
    role: "manager",
    description: b.description ?? null,
  });
  if (ownerErr) {
    await a.from("organizations").delete().eq("id", org.id);
    throw bad(400, ownerErr.message);
  }

  const createdUsers: CreatedUser[] = [];
  const seen = new Set([ownerEmail]);

  for (const row of b.users ?? []) {
    const email = row.email.trim().toLowerCase();
    if (seen.has(email)) continue;
    seen.add(email);

    const { data: created, error: createErr } = await a.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: { first_name: row.firstName, last_name: row.lastName, onboarding_done: true, onboarding_done_at: now },
    });
    const userId = created?.user?.id;
    if (createErr || !userId) continue;

    const role: Role = row.role ?? "staff";
    const description = row.description ?? null;

    const { error: insertErr } = await a.from("users").insert({
      auth_user_id: userId,
      org_id: org.id,
      first_name: row.firstName,
      last_name: row.lastName,
      email,
      role,
      description,
    });
    if (insertErr) {
      await a.auth.admin.deleteUser(userId);
      continue;
    }

    createdUsers.push({ auth_user_id: userId, email, first_name: row.firstName, last_name: row.lastName, role, description });
  }

  const { error: metaErr } = await a.auth.admin.updateUserById(uid, {
    user_metadata: {
      ...(authData.user?.user_metadata ?? {}),
      first_name: b.firstName,
      last_name: b.lastName,
      onboarding_done: true,
      onboarding_done_at: now,
    },
  });
  if (metaErr) throw bad(400, metaErr.message);

  return { ok: true, orgId: org.id, ownerUserId: uid, createdUsers };
});
