import { z } from "zod";
import { serverSupabaseServiceRole } from "#supabase/server";

const Body = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  companyName: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(255),
});

export default defineEventHandler(async (event) => {
  const parsed = Body.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: "Invalid request body" });
  }
  const body = parsed.data;

  const origin = getRequestURL(event).origin;
  const admin = serverSupabaseServiceRole(event); // uses SUPABASE_SECRET_KEY

  // Email zaten kayıtlı mı?
  const { data: existing, error: existingErr } = await admin.from("users").select("auth_user_id").eq("email", body.email).maybeSingle();

  if (existingErr) {
    throw createError({ statusCode: 400, statusMessage: existingErr.message });
  }
  if (existing) {
    throw createError({
      statusCode: 409,
      statusMessage: "Bu email ile zaten kayıt var. Giriş yapmayı deneyin.",
    });
  }

  // 1) organization
  const { data: org, error: orgErr } = await admin.from("organizations").insert({ name: body.companyName }).select("id").single();

  if (orgErr || !org?.id) {
    throw createError({ statusCode: 400, statusMessage: orgErr?.message ?? "Org create failed" });
  }

  // 2) invite (magic link)
  const { data: invited, error: inviteErr } = await admin.auth.admin.inviteUserByEmail(body.email, {
    redirectTo: `${origin}/confirm`,
  });

  if (inviteErr || !invited?.user?.id) {
    await admin.from("organizations").delete().eq("id", org.id);
    throw createError({
      statusCode: 400,
      statusMessage: inviteErr?.message ?? "Invite failed",
    });
  }

  const authUserId = invited.user.id;

  // 3) public.users
  const { error: userErr } = await admin.from("users").insert({
    auth_user_id: authUserId,
    org_id: org.id,
    first_name: body.firstName,
    last_name: body.lastName,
    email: body.email,
    role: "manager",
  });

  if (userErr) {
    await admin.auth.admin.deleteUser(authUserId);
    await admin.from("organizations").delete().eq("id", org.id);
    throw createError({ statusCode: 400, statusMessage: userErr.message });
  }

  return { ok: true };
});
