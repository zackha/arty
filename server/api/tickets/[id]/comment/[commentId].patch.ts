import { serverSupabaseClient } from "#supabase/server";
import { bad, body } from "~~/server/lib/app";
import { UpdateTicketCommentSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const b = await body(event, UpdateTicketCommentSchema);
  const supa = await serverSupabaseClient(event);

  const ticketId = event.context.params?.id as string;
  const commentId = event.context.params?.commentId as string;

  const { error } = await supa.rpc("update_ticket_comment", {
    p_ticket_id: ticketId,
    p_comment_id: commentId,
    p_body: b.body,
    p_mention_ids: b.mentionedUserIds ?? null,
  });
  if (error) {
    const statusCode = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : error.message.endsWith("not found") ? 404 : 400;
    throw bad(statusCode, error.message);
  }

  return { ok: true };
});
