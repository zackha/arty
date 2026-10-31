import { createError, getHeader, readBody } from "h3";
import type { H3Event } from "h3";
import type { ZodSchema } from "zod";
import { createClient } from "@supabase/supabase-js";
import { serverSupabaseClient, serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";
import type { Database } from "~~/shared/types/database.types";

const requestCache = (event: H3Event) => (event.context._app ??= {}) as AppRequestCache;

export const bad = (statusCode: number, statusMessage: string) => createError({ statusCode, statusMessage });

export const mapRpcError = (error: { message: string }): never => {
  if (error.message === "Unauthorized") throw bad(401, error.message);
  if (error.message === "Forbidden") throw bad(403, error.message);
  if (error.message?.endsWith("not found")) throw bad(404, error.message);
  throw bad(400, error.message);
};

export async function body<T>(event: H3Event, schema: ZodSchema<T>) {
  const parsed = schema.safeParse(await readBody(event));
  if (!parsed.success) throw bad(400, "Invalid request body");
  return parsed.data;
}
// Native apps authenticate with their access token instead of the web's session cookies (see middleware/bearer-auth.ts).
export const bearerToken = (event: H3Event) => getHeader(event, "authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];

async function uid(event: H3Event) {
  const cache = requestCache(event);
  if (cache.uid !== undefined) return cache.uid;
  // A bearer request has no session for getClaims() to read, so the token is verified directly.
  const token = bearerToken(event);
  const c: any = token ? (await (await serverSupabaseClient(event)).auth.getClaims(token)).data?.claims : await serverSupabaseUser(event);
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
    return { ...data, auth_user_id: resolvedId } as AppMeLite;
  })();
  return await cache.meLite[resolvedId]!;
}
export async function mustManager(event: H3Event) {
  const me = await meLite(event);
  if (me.role !== "manager") throw bad(403, "Forbidden");
  return me;
}
export const admin = (event: H3Event) => serverSupabaseServiceRole(event);

// The same, for scheduled tasks, which have no request
export const taskAdmin = () => {
  const config = useRuntimeConfig();
  return createClient<Database>(config.public.supabase.url, config.supabase.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
};
