import { createError, readBody } from "h3";
import type { H3Event } from "h3";
import type { ZodSchema } from "zod";
import { serverSupabaseClient, serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";

const requestCache = (event: H3Event) => (event.context._app ??= {}) as AppRequestCache;

export const bad = (statusCode: number, statusMessage: string) => createError({ statusCode, statusMessage });
export async function body<T>(event: H3Event, schema: ZodSchema<T>) {
  const parsed = schema.safeParse(await readBody(event));
  if (!parsed.success) throw bad(400, "Invalid request body");
  return parsed.data;
}
export async function uid(event: H3Event) {
  const cache = requestCache(event);
  if (cache.uid !== undefined) return cache.uid;
  const c: any = await serverSupabaseUser(event);
  cache.uid = c?.sub || c?.id || null;
  return cache.uid;
}

export async function mustUid(event: H3Event) {
  const id = await uid(event);
  if (!id) throw bad(401, "Unauthorized");
  return id as string;
}
export async function meLite(event: H3Event, id = "") {
  const resolvedId = id || (await mustUid(event));
  const cache = requestCache(event);
  cache.meLite ??= {};
  cache.meLite[resolvedId] ??= (async () => {
    const supa = await serverSupabaseClient(event);
    const { data, error } = await supa.from("users").select("org_id, role, avatar_path, first_name, last_name").eq("auth_user_id", resolvedId).maybeSingle();
    if (error) throw bad(400, error.message);
    if (!data) throw bad(404, "User not found");
    return data as AppMeLite;
  })();
  return await cache.meLite[resolvedId]!;
}
export async function mustManager(event: H3Event) {
  const me = await meLite(event);
  if (me.role !== "manager") throw bad(403, "Forbidden");
  return me;
}
export const admin = (event: H3Event) => serverSupabaseServiceRole(event);

export async function markTicketSeen(a: ReturnType<typeof admin>, orgId: string, ticketId: string, actorId: string) {
  const now = new Date().toISOString();
  const { data } = await a.from("ticket_events").update({ created_at: now }).eq("org_id", orgId).eq("ticket_id", ticketId).eq("actor_id", actorId).eq("type", "seen").select("id");
  if (!data?.length) await a.from("ticket_events").insert({ org_id: orgId, ticket_id: ticketId, actor_id: actorId, type: "seen", payload: null, created_at: now });
}
