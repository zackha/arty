// server/api/chat/threads/[id].patch.ts
import { serverSupabaseClient } from "#supabase/server";
import { mustUid, bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const body = await readBody<{ title: string }>(event);
  const title = (body?.title ?? "").trim().slice(0, 120);
  if (!title) throw bad(400, "Title required");

  const { data, error } = await supa.from("chat_threads").update({ title }).eq("id", threadId).select("id, title, type").single();

  if (error) throw bad(400, error.message);
  return data;
});
