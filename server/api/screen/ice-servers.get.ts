import { mustUid } from "~~/server/lib/app";

// Short-lived Cloudflare TURN credentials for screen share, so peers behind strict NATs can still connect.
export default defineEventHandler(async (event) => {
  await mustUid(event);
  const { turnKeyId, turnKeyApiToken } = useRuntimeConfig(event);
  if (!turnKeyId || !turnKeyApiToken) return [{ urls: "stun:stun.cloudflare.com:3478" }];

  // Passed through as is: the browser reads them as RTCIceServer[] (a DOM type the server has no definitions for).
  const { iceServers } = await $fetch<{ iceServers: unknown[] }>(`https://rtc.live.cloudflare.com/v1/turn/keys/${turnKeyId}/credentials/generate-ice-servers`, {
    method: "POST",
    headers: { Authorization: `Bearer ${turnKeyApiToken}` },
    body: { ttl: 4 * 60 * 60 },
  });
  return iceServers;
});
