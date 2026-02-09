// server/api/onboarding/complete.post.ts
import { admin, bad, body, mustUid } from "~~/server/utils/app";
import { CompleteOnboardingSchema } from "~~/server/utils/schemas";

type CreatedUser = {
  auth_user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "staff" | "manager";
  description: string | null;
};

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const b = await body(event, CompleteOnboardingSchema);
  const a = admin(event);

  const onboardingDoneAt = new Date().toISOString();

  // auth user
  const { data: authData, error: authErr } = await a.auth.admin.getUserById(uid);
  if (authErr) throw bad(400, authErr.message);

  // already onboarded in DB? -> ensure auth metadata also correct
  const { data: existing, error: existingErr } = await a.from("users").select("org_id").eq("auth_user_id", uid).maybeSingle();
  if (existingErr) throw bad(400, existingErr.message);

  if (existing?.org_id) {
    const { error: metaErr } = await a.auth.admin.updateUserById(uid, {
      user_metadata: {
        ...(authData.user?.user_metadata ?? {}),
        first_name: b.firstName,
        last_name: b.lastName,
        onboarding_done: true,
        onboarding_done_at: authData.user?.user_metadata?.onboarding_done_at ?? onboardingDoneAt,
      },
    });
    if (metaErr) throw bad(400, metaErr.message);

    return { ok: true, orgId: existing.org_id, ownerUserId: uid, createdUsers: [] as CreatedUser[] };
  }

  const ownerEmail = authData.user?.email?.trim().toLowerCase();
  if (!ownerEmail) throw bad(400, "Email not found");

  // org
  const { data: org, error: orgErr } = await a.from("organizations").insert({ name: b.organizationName }).select("id").single();
  if (orgErr || !org?.id) throw bad(400, orgErr?.message ?? "Org create failed");

  // owner (db)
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

  // invite users
  const createdUsers: CreatedUser[] = [];
  const seen = new Set<string>([ownerEmail]);

  for (const row of b.users ?? []) {
    const email = row.email.trim().toLowerCase();
    if (seen.has(email)) continue;
    seen.add(email);

    const { data: created, error: createErr } = await a.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: {
        first_name: row.firstName,
        last_name: row.lastName,
        onboarding_done: true,
        onboarding_done_at: onboardingDoneAt,
      },
    });
    if (createErr || !created?.user?.id) continue;

    const userId = created.user.id;
    const role = row.role ?? "staff";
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

    createdUsers.push({
      auth_user_id: userId,
      email,
      first_name: row.firstName,
      last_name: row.lastName,
      role,
      description,
    });
  }

  // owner auth metadata
  const { error: metadataErr } = await a.auth.admin.updateUserById(uid, {
    user_metadata: {
      ...(authData.user?.user_metadata ?? {}),
      first_name: b.firstName,
      last_name: b.lastName,
      onboarding_done: true,
      onboarding_done_at: onboardingDoneAt,
    },
  });
  if (metadataErr) throw bad(400, metadataErr.message);

  return { ok: true, orgId: org.id, ownerUserId: uid, createdUsers };
});
