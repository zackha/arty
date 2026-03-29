import type { H3Event } from "h3";
import { getHeader, getRequestURL } from "h3";
import { DESKTOP_AUTH_REDIRECT, isDesktopAuthRedirect, withAuthMode } from "~~/shared/auth-redirect";

export const resolveAuthRedirectForEvent = (event: H3Event, mode?: string) => {
  const requested = getHeader(event, "x-auth-redirect-to");
  const fallback = new URL("/confirm", getRequestURL(event).origin).toString();
  const redirectBase = isDesktopAuthRedirect(requested) ? DESKTOP_AUTH_REDIRECT : fallback;
  return withAuthMode(redirectBase, mode);
};
