import { createError, readBody } from "h3";
import type { H3Event } from "h3";
import type { ZodSchema } from "zod";
import { serverSupabaseClient, serverSupabaseServiceRole, serverSupabaseUser } from "#supabase/server";

export const bad = (statusCode: number, statusMessage: string) => createError({ statusCode, statusMessage });

export async function body<T>(event: H3Event, schema: ZodSchema<T>) {
  const parsed = schema.safeParse(await readBody(event));
  if (!parsed.success) throw bad(400, "Invalid request body");
  return parsed.data;
}

const uid = async (event: H3Event) => {
  const user = await serverSupabaseUser(event);
  return user?.id ?? (user as { sub?: string } | null)?.sub ?? null;
};

export async function mustUid(event: H3Event) {
  const id = await uid(event);
  if (!id) throw bad(401, "Unauthorized");
  return id;
}

export async function meLite(event: H3Event) {
  const id = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const { data, error } = await supa.from("users").select("org_id, role").eq("auth_user_id", id).maybeSingle();

  if (error) throw bad(400, error.message);
  if (!data) throw bad(404, "User not found");

  return data as { org_id: string; role: "manager" | "staff" };
}

export async function mustManager(event: H3Event) {
  const me = await meLite(event);
  if (me.role !== "manager") throw bad(403, "Forbidden");
  return me;
}

export const admin = (event: H3Event) => serverSupabaseServiceRole(event);

export const param = (event: H3Event, name: string) => {
  const value = event.context.params?.[name];
  if (!value) throw bad(400, `Missing ${name}`);
  return value as string;
};

export const nowIso = () => new Date().toISOString();
