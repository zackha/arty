import { readBody } from "h3";
import { admin, bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const email = String((await readBody(event))?.email ?? "")
    .trim()
    .toLowerCase();
  if (!email) throw bad(400, "Email required");

  const { data, error } = await admin(event).from("users").select("auth_user_id").eq("email", email).limit(1).maybeSingle();
  if (error) throw bad(400, error.message);
  return { exists: Boolean(data) };
});
