import { serverSupabaseClient } from "#supabase/server";
import { body, mapRpcError } from "~~/server/lib/app";
import { UpdateTicketCommentSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  const b = await body(event, UpdateTicketCommentSchema);
  const supa = await serverSupabaseClient(event);

  const ticketId = event.context.params?.id as string;
  const commentId = event.context.params?.commentId as string;

  const { error } = await supa.rpc("update_ticket_comment", {
    p_ticket_id: ticketId,
    p_comment_id: commentId,
    p_body: b.body,
  });
  if (error) mapRpcError(error);

  return { ok: true };
});
