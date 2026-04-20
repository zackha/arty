import { serverSupabaseClient } from "#supabase/server";
import { bad, body, mustManager } from "~~/server/lib/app";
import { CreateTeamSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  await mustManager(event);
  const b = await body(event, CreateTeamSchema);
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("create_team", {
    p_name: b.name,
    p_supervisor_ids: b.supervisorIds,
    p_member_ids: b.memberIds,
  });
  if (error) throw bad(400, error.message);
  return { id: data };
});
