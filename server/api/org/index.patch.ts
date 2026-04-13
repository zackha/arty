import { admin, bad, body, mustManager } from "~~/server/lib/app";
import { UpdateOrgSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const b = await body(event, UpdateOrgSchema);
  const a = admin(event);
  const logoPath = b.logoPath?.trim() || null;

  const { error } = await a.from("organizations").update({ name: b.name, logo_path: logoPath }).eq("id", me.org_id);

  if (error) throw bad(400, error.message);
  return { ok: true };
});
