import { mustUid } from "~~/server/lib/app";

// Where the caller is, from Cloudflare's guess by IP: "Istanbul, Türkiye". The country is near certain; the city is
// often the nearest big one (the provider's hub, or a VPN's). Off Cloudflare, as in local development, there is none.
export default defineEventHandler(async (event) => {
  await mustUid(event);
  const cf = event.context.cloudflare?.request.cf;
  // T1 is Tor, XX unknown.
  const country = cf?.country && !["T1", "XX"].includes(cf.country) ? new Intl.DisplayNames(["tr"], { type: "region" }).of(cf.country) : undefined;
  return { location: [cf?.city, country].filter(Boolean).join(", ") || null };
});
