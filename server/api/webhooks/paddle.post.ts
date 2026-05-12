import { readRawBody } from "h3";
import { serverSupabaseServiceRole } from "#supabase/server";
import { bad } from "~~/server/lib/app";
import { verifyPaddleWebhook } from "~~/server/utils/paddle";

type PaddleSubscriptionData = {
  id: string;
  customer_id: string;
  status: string;
  next_billed_at: string | null;
  custom_data: { org_id?: string } | null;
  items: Array<{
    price: { id: string; billing_cycle: { interval: string } };
    quantity: number;
  }>;
};

export default defineEventHandler(async (event) => {
  const rawBody = await readRawBody(event);
  if (!rawBody) throw bad(400, "Empty body");

  const signature = getHeader(event, "paddle-signature") ?? "";
  const config = useRuntimeConfig(event);

  const valid = await verifyPaddleWebhook(rawBody, signature, config.paddleWebhookSecret);
  if (!valid) throw bad(401, "Invalid signature");

  const payload = JSON.parse(rawBody) as { event_type: string; data: PaddleSubscriptionData };
  const { event_type, data } = payload;

  const subscriptionEvents = ["subscription.created", "subscription.updated", "subscription.canceled", "subscription.past_due", "subscription.paused"];
  if (!subscriptionEvents.includes(event_type)) return { ok: true };

  const orgId = data.custom_data?.org_id;
  if (!orgId) return { ok: true };

  const a = serverSupabaseServiceRole(event);

  const item = data.items?.[0];
  const interval = item?.price?.billing_cycle?.interval;

  const { error } = await a
    .from("organizations")
    .update({
      paddle_customer_id: data.customer_id,
      paddle_subscription_id: data.id,
      paddle_subscription_status: data.status,
      paddle_next_billed_at: data.next_billed_at ?? null,
      ...(item && {
        paddle_price_id: item.price.id,
        paddle_seats: item.quantity,
        paddle_plan: interval === "year" ? "yearly" : "monthly",
      }),
    })
    .eq("id", orgId);
  if (error) throw bad(500, error.message);

  return { ok: true };
});
