import { Resend } from "resend";
import { readRawBody } from "h3";
import { serverSupabaseServiceRole } from "#supabase/server";
import { bad } from "~~/server/lib/app";
import TurndownService from "turndown";

const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });
td.remove(["style", "script", "head"]);

const parseEmail = (s: string) => s.match(/<([^>]+)>/)?.[1]?.trim() ?? s.trim();

// Length check leaks size, but Svix signatures are fixed-length base64 so this is safe.
const timingSafeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
};

let cachedKey: CryptoKey | null = null;
let cachedSecret = "";
const getSvixKey = async (secret: string) => {
  if (cachedKey && cachedSecret === secret) return cachedKey;
  const raw = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  cachedKey = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  cachedSecret = secret;
  return cachedKey;
};

async function verifySvix(body: string, headers: Record<string, string | undefined>, secret: string) {
  const id = headers["svix-id"];
  const ts = headers["svix-timestamp"];
  const sig = headers["svix-signature"];
  if (!id || !ts || !sig || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = await getSvixKey(secret);
  const computed = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${body}`)))));
  return sig.split(" ").some((s) => timingSafeEqual(s.split(",")[1] ?? "", computed));
}

export default defineEventHandler(async (event) => {
  const { resendApiKey, resendWebhookSecret } = useRuntimeConfig();
  const { inboundMailDomain } = useRuntimeConfig().public;

  const rawBody = (await readRawBody(event)) ?? "";
  if (!(await verifySvix(rawBody, getRequestHeaders(event), resendWebhookSecret))) throw bad(401, "Invalid signature");

  const payload = JSON.parse(rawBody);
  if (payload?.type !== "email.received") return { ok: true };

  const { email_id: emailId, from: rawFrom, to: toArr } = payload.data ?? {};
  if (!emailId || !rawFrom || !toArr?.[0]) return { ok: true };

  // Resend reports a failed read in its result rather than by throwing, and since 6.35 no longer logs it itself.
  // Nothing is created yet, so failing the webhook is safe: Resend sends it again and the email isn't lost.
  const { data: email, error } = await new Resend(resendApiKey).emails.receiving.get(emailId);
  if (error) {
    console.error("inbound email read failed:", emailId, error.message);
    throw bad(502, error.message);
  }
  if (!email) return { ok: true };

  const hdrs = email.headers ?? {};
  const token = parseEmail(Object.values(hdrs).find((v) => v.includes(`@${inboundMailDomain}`)) ?? toArr[0]).split("@")[0];
  if (!token) return { ok: true };

  const toEmail = parseEmail((toArr as string[]).find((a) => !a.endsWith(`@${inboundMailDomain}`)) ?? "") || parseEmail(hdrs["x-gm-original-to"] ?? hdrs["x-original-to"] ?? "");

  await serverSupabaseServiceRole(event).rpc("create_ticket_inbound", {
    p_token: token,
    p_from_email: parseEmail(rawFrom),
    p_to_email: toEmail,
    p_title: (email.subject ?? "").trim() || "(Konu yok)",
    p_description: (email.html ? td.turndown(email.html).trim() : (email.text ?? "").trim()) || "(İçerik yok)",
  });

  return { ok: true };
});
