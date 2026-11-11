import { serverSupabaseClient } from "#supabase/server";
import { body, mapRpcError } from "~~/server/lib/app";
import { SetTicketReactionSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  const b = await body(event, SetTicketReactionSchema);
  const supa = await serverSupabaseClient(event);

  const { error } = await supa.rpc("set_ticket_reaction", {
    p_ticket_id: event.context.params?.id as string,
    p_reaction: b.reaction,
    p_on: b.on,
    p_comment_id: b.commentId ?? undefined,
  });
  if (error) mapRpcError(error);

  return { ok: true };
});
