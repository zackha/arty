import { createError, readBody } from "h3";
import type { H3Event } from "h3";
import type { ZodSchema } from "zod";
import { serverSupabaseClient, serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";

/* ---------- error ---------- */
export const bad = (statusCode: number, statusMessage: string) => createError({ statusCode, statusMessage });

/* ---------- body ---------- */
export async function body<T>(event: H3Event, schema: ZodSchema<T>) {
  const parsed = schema.safeParse(await readBody(event));
  if (!parsed.success) throw bad(400, "Invalid request body");
  return parsed.data;
}

/* ---------- auth ---------- */
export async function uid(event: H3Event) {
  const c: any = await serverSupabaseUser(event);
  return c?.sub || c?.id || null;
}

export async function mustUid(event: H3Event) {
  const id = await uid(event);
  if (!id) throw bad(401, "Unauthorized");
  return id as string;
}

/* ---------- me ---------- */
export async function meLite(event: H3Event) {
  const id = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const { data, error } = await supa.from("users").select("org_id, role, avatar_path, first_name, last_name").eq("auth_user_id", id).maybeSingle();

  if (error) throw bad(400, error.message);
  if (!data) throw bad(404, "User not found");

  return data as { org_id: string; role: "manager" | "staff"; avatar_path: string | null; first_name: string; last_name: string };
}

/* ---------- role ---------- */
export async function mustManager(event: H3Event) {
  const me = await meLite(event);
  if (me.role !== "manager") throw bad(403, "Forbidden");
  return me;
}

/* ---------- admin ---------- */
export const admin = (event: H3Event) => serverSupabaseServiceRole(event);
