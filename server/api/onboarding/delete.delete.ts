import { admin, bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const a = admin(event);

  const { error } = await a.auth.admin.deleteUser(uid);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
