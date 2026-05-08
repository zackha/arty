import { Resend } from "resend";
import { readRawBody } from "h3";
import { serverSupabaseServiceRole } from "#supabase/server";
import { bad } from "~~/server/lib/app";
import TurndownService from "turndown";

const extractEmail = (s: string) => s.match(/<([^>]+)>/)?.[1]?.trim() ?? s.trim();

const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });
td.remove(["style", "script", "head"]);

const htmlToMarkdown = (html: string) => td.turndown(html).trim();

const inboundAddress = (headers: Record<string, string>, domain: string) =>
  Object.values(headers).find((v) => typeof v === "string" && v.includes(`@${domain}`)) ?? "";

async function verifySvix(rawBody: string, headers: Record<string, string | undefined>, secret: string): Promise<boolean> {
  const msgId = headers["svix-id"];
  const msgTs = headers["svix-timestamp"];
  const msgSig = headers["svix-signature"];
  if (!msgId || !msgTs || !msgSig) return false;

  if (Math.abs(Date.now() / 1000 - Number(msgTs)) > 300) return false;

  const b64 = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const keyBytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${msgId}.${msgTs}.${rawBody}`));
  const computed = btoa(String.fromCharCode(...new Uint8Array(sig)));

  return msgSig.split(" ").some((s) => s.split(",")[1] === computed);
}

export default defineEventHandler(async (event) => {
  const { resendApiKey, resendWebhookSecret } = useRuntimeConfig();

  const rawBody = (await readRawBody(event)) ?? "";

  const valid = await verifySvix(rawBody, getRequestHeaders(event), resendWebhookSecret);
  if (!valid) throw bad(401, "Invalid signature");

  const payload = JSON.parse(rawBody);
  if (payload?.type !== "email.received") return { ok: true };

  const { email_id: emailId, from: rawFrom, to: toArr } = payload.data ?? {};
  if (!emailId || !rawFrom || !toArr?.[0]) return { ok: true };

  const resend = new Resend(resendApiKey);
  const { data: email, error } = await resend.emails.receiving.get(emailId);
  if (error || !email) return { ok: true };

  const { inboundMailDomain } = useRuntimeConfig().public;

  // Cloudflare Email Routing preserves original TO header — actual delivery address is in email headers
  const inboundAddr = extractEmail(inboundAddress(email.headers ?? {}, inboundMailDomain) || toArr[0]);
  const token = inboundAddr.split("@")[0];
  if (!token) return { ok: true };

  // Original recipient: first TO that is not our inbound domain, fallback to x-gm-original-to
  const fromEmail = extractEmail(rawFrom);
  const toEmail =
    extractEmail((toArr as string[]).find((a) => !a.endsWith(`@${inboundMailDomain}`)) ?? "") ||
    extractEmail(email.headers?.["x-gm-original-to"] ?? email.headers?.["x-original-to"] ?? "");
  const title = (email.subject ?? "").trim() || "(Konu yok)";
  const description = (email.html ? htmlToMarkdown(email.html) : (email.text ?? "")).trim() || "(İçerik yok)";

  const supa = serverSupabaseServiceRole(event);
  await supa.rpc("create_ticket_inbound", {
    p_token: token,
    p_from_email: fromEmail,
    p_to_email: toEmail,
    p_title: title,
    p_description: description,
  });

  return { ok: true };
});
