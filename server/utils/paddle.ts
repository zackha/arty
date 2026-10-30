const PADDLE_API = (sandbox: boolean) => (sandbox ? "https://sandbox-api.paddle.com" : "https://api.paddle.com");

async function paddleFetch(path: string, options: RequestInit = {}) {
  const config = useRuntimeConfig();
  const base = PADDLE_API(!!config.public.paddleSandbox);
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${config.paddleApiKey}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw createError({ statusCode: res.status, statusMessage: `Paddle: ${text}` });
  }
  return res.json() as Promise<any>;
}

export async function verifyPaddleWebhook(rawBody: string, signatureHeader: string, secret: string): Promise<boolean> {
  const parts: Record<string, string> = Object.fromEntries(signatureHeader.split(";").map((p) => p.split("=")));
  const { ts, h1 } = parts;
  if (!ts || !h1) return false;

  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);

  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${ts}:${rawBody}`));
  const computed = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  if (computed.length !== h1.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) diff |= computed.charCodeAt(i) ^ h1.charCodeAt(i);
  return diff === 0;
}

// The subscription pays for everyone active right now, counted fresh so a missed or repeated change corrects itself.
export async function syncOrgSeats(a: any, orgId: string) {
  const [{ data: org }, { count }] = await Promise.all([
    a.from("organizations").select("paddle_subscription_id, paddle_price_id").eq("id", orgId).maybeSingle(),
    a.from("users").select("auth_user_id", { count: "exact", head: true }).eq("org_id", orgId).is("deactivated_at", null),
  ]);
  if (!org?.paddle_subscription_id || !org.paddle_price_id || !count) return;

  await paddleFetch(`/subscriptions/${org.paddle_subscription_id}`, {
    method: "PATCH",
    body: JSON.stringify({
      proration_billing_mode: "prorated_immediately",
      items: [{ price_id: org.paddle_price_id, quantity: count }],
    }),
  }).catch((error) => console.error("seat sync failed:", error));
}

export async function getPaddleManagementUrls(subscriptionId: string): Promise<{ update_payment_method: string | null; cancel: string | null }> {
  const { data } = await paddleFetch(`/subscriptions/${subscriptionId}`);
  return {
    update_payment_method: data.management_urls?.update_payment_method ?? null,
    cancel: data.management_urls?.cancel ?? null,
  };
}
