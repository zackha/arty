export const DESKTOP_AUTH_REDIRECT = "skarp://confirm";

const isElectronUserAgent = (userAgent = "") => /\bElectron\/\d+/i.test(userAgent);

const withAuthMode = (url: string, mode?: string) => {
  if (!mode) return url;
  return `${url}${url.includes("?") ? "&" : "?"}mode=${encodeURIComponent(mode)}`;
};

export const resolveClientAuthRedirect = (origin: string, userAgent = "", mode?: string) => {
  const baseUrl = isElectronUserAgent(userAgent) ? DESKTOP_AUTH_REDIRECT : new URL("/confirm", origin).toString();
  return withAuthMode(baseUrl, mode);
};

export const resolveServerAuthRedirect = (origin: string, requested?: string | null, mode?: string) => {
  const baseUrl = requested === DESKTOP_AUTH_REDIRECT ? DESKTOP_AUTH_REDIRECT : new URL("/confirm", origin).toString();
  return withAuthMode(baseUrl, mode);
};

export const getDesktopAuthRedirectHeaders = (userAgent = "") => (isElectronUserAgent(userAgent) ? { "x-auth-redirect-to": DESKTOP_AUTH_REDIRECT } : undefined);
