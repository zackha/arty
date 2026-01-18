import { admin, bad, body } from "~~/server/utils/app";
import { RegisterSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const b = await body(event, RegisterSchema);
  const a = admin(event);

  const { data: ex, error: exErr } = await a.from("users").select("auth_user_id").eq("email", b.email).maybeSingle();

  if (exErr) throw bad(400, exErr.message);
  if (ex) throw bad(409, "Bu email ile zaten kayıt var. Giriş yapmayı deneyin.");

  const { data: org, error: orgErr } = await a.from("organizations").insert({ name: b.companyName }).select("id").single();

  if (orgErr || !org?.id) throw bad(400, orgErr?.message ?? "Org create failed");

  const { data: created, error: authErr } = await a.auth.admin.createUser({
    email: b.email,
    user_metadata: { first_name: b.firstName, last_name: b.lastName },
  });

  if (authErr || !created?.user?.id) {
    await a.from("organizations").delete().eq("id", org.id);
    throw bad(400, authErr?.message ?? "Auth user create failed");
  }

  const uid = created.user.id;

  const { error: uErr } = await a.from("users").insert({
    auth_user_id: uid,
    org_id: org.id,
    first_name: b.firstName,
    last_name: b.lastName,
    email: b.email,
    role: "manager",
  });

  if (uErr) {
    await a.auth.admin.deleteUser(uid);
    await a.from("organizations").delete().eq("id", org.id);
    throw bad(400, uErr.message);
  }

  return { ok: true };
});
