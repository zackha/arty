import { serverSupabaseClient } from "#supabase/server";
import { admin, mapRpcError, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const a = admin(event);
  const [supa] = await Promise.all([serverSupabaseClient(event), mustUid(event)]);

  const ticketId = event.context.params?.id as string;
  const commentId = event.context.params?.commentId as string;

  const { data, error } = await supa.rpc("delete_ticket_comment", {
    p_ticket_id: ticketId,
    p_comment_id: commentId,
  });

  if (error) mapRpcError(error);

  const paths = ((data ?? []) as Array<{ storage_path: string | null }>).map((r) => r.storage_path).filter(Boolean);
  if (paths.length) await removeStoragePaths(a.storage, "ticket-attachments", paths);

  return { ok: true };
});
