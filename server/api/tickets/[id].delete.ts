import { serverSupabaseClient } from "#supabase/server";
import { admin, mapRpcError, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const a = admin(event);
  const [supa] = await Promise.all([serverSupabaseClient(event), mustUid(event)]);

  const id = event.context.params?.id as string;

  const { data, error } = await supa.rpc("delete_ticket", { p_ticket_id: id });

  if (error) mapRpcError(error);

  const paths = ((data ?? []) as Array<{ storage_path: string | null }>).map((r) => r.storage_path).filter(Boolean);
  if (paths.length) await removeStoragePaths(a.storage, "ticket-attachments", paths);

  return { ok: true };
});
