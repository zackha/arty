import { admin, bad, body, mustUid } from "~~/server/lib/app";
import { CompleteOnboardingSchema } from "~~/shared/utils/schemas";
import { getAuthRedirectUrl } from "~~/server/utils/auth-redirect";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const b = await body(event, CompleteOnboardingSchema);
  const a = admin(event);
  const redirectTo = getAuthRedirectUrl(event);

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

    return { ok: true, orgId, ownerUserId: uid, createdUsers: [] as OnboardingCreatedUser[] };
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

  const { data: defaultTeam, error: teamErr } = await a.from("teams").insert({ org_id: org.id, name: b.organizationName, is_default: true }).select("id").single();
  if (teamErr || !defaultTeam?.id) {
    await a.from("organizations").delete().eq("id", org.id);
    throw bad(400, teamErr?.message ?? "Default team create failed");
  }

  const { error: ownerTeamErr } = await a.from("team_assignments").insert({ org_id: org.id, team_id: defaultTeam.id, user_id: uid, relation: "member" });
  if (ownerTeamErr) {
    await a.from("organizations").delete().eq("id", org.id);
    throw bad(400, ownerTeamErr.message);
  }

  // Dedup before parallel invite — keeps owner email and first occurrence of each invite email.
  const seen = new Set([ownerEmail]);
  const uniqueRows = (b.users ?? []).flatMap((row) => {
    const email = row.email.trim().toLowerCase();
    if (seen.has(email)) return [];
    seen.add(email);
    return [{ ...row, email }];
  });

  const inviteResults = await Promise.all(
    uniqueRows.map(async (row): Promise<OnboardingCreatedUser | null> => {
      const { data: created, error: createErr } = await a.auth.admin.inviteUserByEmail(row.email, {
        redirectTo,
        data: { first_name: row.firstName, last_name: row.lastName, onboarding_done: true, onboarding_done_at: now },
      });
      const userId = created?.user?.id;
      if (createErr || !userId) return null;

      const role: AppRole = row.role ?? "staff";
      const description = row.description ?? null;

      const { error: insertErr } = await a.from("users").insert({
        auth_user_id: userId,
        org_id: org.id,
        first_name: row.firstName,
        last_name: row.lastName,
        email: row.email,
        role,
        description,
      });
      if (insertErr) {
        await a.auth.admin.deleteUser(userId);
        return null;
      }

      const { error: teamErr } = await a.from("team_assignments").insert({ org_id: org.id, team_id: defaultTeam.id, user_id: userId, relation: "member" });
      if (teamErr) {
        await a.auth.admin.deleteUser(userId);
        return null;
      }

      return { auth_user_id: userId, email: row.email, first_name: row.firstName, last_name: row.lastName, role, description };
    }),
  );
  const createdUsers = inviteResults.filter((r): r is OnboardingCreatedUser => r !== null);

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
