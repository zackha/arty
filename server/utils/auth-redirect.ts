import type { H3Event } from "h3";

export const getAuthRedirectUrl = (event: H3Event) => {
  const userAgent = getRequestHeader(event, "user-agent") ?? "";
  return userAgent.includes("Electron/") ? "arty://confirm" : `${getRequestURL(event).origin}/confirm`;
};
