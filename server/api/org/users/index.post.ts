import { admin, bad, body, mustManager } from "~~/server/lib/app";
import { CreateOrgUserSchema } from "~~/shared/utils/schemas";
import { syncPaddleSeats } from "~~/server/utils/paddle";
import { getAuthRedirectUrl } from "~~/server/utils/auth-redirect";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const b = await body(event, CreateOrgUserSchema);
  const a = admin(event);
  const avatarPath = b.avatarPath?.trim() || null;
  const email = b.email.trim().toLowerCase();

  const redirectTo = getAuthRedirectUrl(event);

  const { data: created, error: createErr } = await a.auth.admin.inviteUserByEmail(email, {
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
    email,
    role: b.role ?? "staff",
    avatar_path: avatarPath,
    description: b.description ?? null,
  });

  if (error) {
    await a.auth.admin.deleteUser(uid);
    throw bad(400, error.message);
  }

  const { data: defaultTeam } = await a.from("teams").select("id").eq("org_id", me.org_id).eq("is_default", true).maybeSingle();
  if (defaultTeam?.id) {
    await a.from("team_assignments").insert({ org_id: me.org_id, team_id: defaultTeam.id, user_id: uid, relation: "member" });
  }

  const { data: org } = await a.from("organizations").select("paddle_subscription_id, paddle_price_id, paddle_seats").eq("id", me.org_id).maybeSingle();

  if (org?.paddle_subscription_id && org.paddle_price_id && org.paddle_seats) {
    await syncPaddleSeats(org.paddle_subscription_id, org.paddle_price_id, org.paddle_seats + 1).catch(() => null);
  }

  return { ok: true, userId: uid };
});
