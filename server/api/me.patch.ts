import { z } from "zod";
import { serverSupabaseClient, serverSupabaseUser } from "#supabase/server";

const Body = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
});

export default defineEventHandler(async (event) => {
  const supa = await serverSupabaseClient(event);
  const claims = await serverSupabaseUser(event);

  const uid = (claims as any)?.sub || (claims as any)?.id;

  const parsed = Body.safeParse(await readBody(event));
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: "Invalid body" });

  const { firstName, lastName } = parsed.data;

  await supa.from("users").update({ first_name: firstName, last_name: lastName }).eq("auth_user_id", uid);

  return { ok: true };
});
