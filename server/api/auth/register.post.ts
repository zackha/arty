import { createError, readBody } from "h3";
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

  const admin = serverSupabaseServiceRole(event);
  const { firstName, lastName, companyName, email } = parsed.data;

  const { data: existing, error: existingError } = await admin
    .from("users")
    .select("auth_user_id")
    .eq("email", email)
    .maybeSingle();

  if (existingError) {
    throw createError({ statusCode: 400, statusMessage: existingError.message });
  }

  if (existing) {
    throw createError({ statusCode: 409, statusMessage: "Bu email ile zaten kayıt var. Giriş yapmayı deneyin." });
  }

  const { data: organization, error: orgError } = await admin
    .from("organizations")
    .insert({ name: companyName })
    .select("id")
    .single();

  if (orgError || !organization?.id) {
    throw createError({ statusCode: 400, statusMessage: orgError?.message ?? "Org create failed" });
  }

  const { data: created, error: authCreateError } = await admin.auth.admin.createUser({
    email,
    user_metadata: { first_name: firstName, last_name: lastName },
  });

  if (authCreateError || !created?.user?.id) {
    await admin.from("organizations").delete().eq("id", organization.id);
    throw createError({ statusCode: 400, statusMessage: authCreateError?.message ?? "Auth user create failed" });
  }

  const authUserId = created.user.id;
  const { error: userError } = await admin.from("users").insert({
    auth_user_id: authUserId,
    org_id: organization.id,
    first_name: firstName,
    last_name: lastName,
    email,
    role: "manager",
  });

  if (userError) {
    await admin.auth.admin.deleteUser(authUserId);
    await admin.from("organizations").delete().eq("id", organization.id);
    throw createError({ statusCode: 400, statusMessage: userError.message });
  }

  return { ok: true };
});
