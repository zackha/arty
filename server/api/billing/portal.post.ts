import { bad, meLite } from "~~/server/lib/app";
import { serverSupabaseServiceRole } from "#supabase/server";
import { getPaddleManagementUrls } from "~~/server/utils/paddle";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  if (me.role !== "manager") throw bad(403, "Forbidden");

  const a = serverSupabaseServiceRole(event);
  const { data: org, error } = await a.from("organizations").select("paddle_subscription_id").eq("id", me.org_id).maybeSingle();

  if (error) throw bad(400, error.message);
  if (!org?.paddle_subscription_id) throw bad(404, "No active subscription");

  const urls = await getPaddleManagementUrls(org.paddle_subscription_id);
  return urls;
});
