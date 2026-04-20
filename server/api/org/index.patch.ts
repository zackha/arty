import { serverSupabaseClient } from "#supabase/server";
import { bad, body } from "~~/server/lib/app";
import { UpdateOrgSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const b = await body(event, UpdateOrgSchema);
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("update_organization", {
    p_name: b.name,
    p_logo_path: b.logoPath,
  });
  if (error) throw bad(error.code === "42501" ? 403 : 400, error.message);
  return { ok: true };
});
