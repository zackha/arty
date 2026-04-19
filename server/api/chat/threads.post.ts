import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const { participantIds, title, iconPath } = await readBody<{ participantIds?: string[]; title?: string; iconPath?: string | null }>(event);
  if (!participantIds?.length) throw bad(400, "En az 1 kullanıcı seç");

  const supa = await serverSupabaseClient(event);
  const { data, error } = await (supa as typeof supa & ChatThreadsRpc).rpc("create_chat_thread", {
    p_participant_ids: participantIds,
    p_title: title ?? null,
    p_icon_path: iconPath ?? null,
  });
  if (error) throw bad(400, error.message);

  const row = data![0]!;
  return { id: row.thread_id, reused: row.reused };
});
