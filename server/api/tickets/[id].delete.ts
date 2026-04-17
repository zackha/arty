import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const a = admin(event);

  const id = event.context.params?.id as string;

  const { data, error } = await (supa as typeof supa & DeleteTicketRpc).rpc("delete_ticket", { p_ticket_id: id });

  if (error) {
    const sc = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : error.message.endsWith("not found") ? 404 : 400;
    throw bad(sc, error.message);
  }

  const paths = (data ?? []).map((r) => r.storage_path).filter(Boolean);
  if (paths.length) await removeStoragePaths(a.storage, "ticket-attachments", paths);

  return { ok: true };
});
