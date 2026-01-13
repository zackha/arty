import { z } from "zod";
import { serverSupabaseServiceRole, serverSupabaseUser, serverSupabaseClient } from "#supabase/server";

const Body = z.object({
  email: z.string().trim().email().max(255),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
});

export default defineEventHandler(async (event) => {
  const parsed = Body.safeParse(await readBody(event));
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: "Invalid request body" });
  }
  const body = parsed.data;

  const claims = await serverSupabaseUser(event);
  const uid = (claims as any)?.sub || (claims as any)?.id;
  if (!uid) throw createError({ statusCode: 401, statusMessage: "Unauthorized" });

  const supa = await serverSupabaseClient(event); // current user session
  const admin = serverSupabaseServiceRole(event); // secret key

  // 1) manager mı?
  const { data: me, error: meErr } = await supa.from("users").select("org_id, role").eq("auth_user_id", uid).single();

  if (meErr) throw createError({ statusCode: 400, statusMessage: meErr.message });

  // 3) Auth user oluştur (auth_user_id almak için)
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: body.email,
    email_confirm: true,
    user_metadata: {
      first_name: body.firstName,
      last_name: body.lastName,
    },
  });

  if (createErr || !created?.user?.id) {
    throw createError({
      statusCode: 400,
      statusMessage: createErr?.message ?? "Auth user create failed",
    });
  }

  const newAuthUserId = created.user.id;

  // 4) public.users kaydı (staff)
  const { error: userErr } = await admin.from("users").insert({
    auth_user_id: newAuthUserId,
    org_id: me.org_id,
    first_name: body.firstName,
    last_name: body.lastName,
    email: body.email,
    role: "staff",
  });

  if (userErr) {
    // cleanup
    await admin.auth.admin.deleteUser(newAuthUserId);
    throw createError({ statusCode: 400, statusMessage: userErr.message });
  }

  return { ok: true };
});
