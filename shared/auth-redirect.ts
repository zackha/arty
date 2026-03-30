export const DESKTOP_PROTOCOL_SCHEME = "skarp";
export const DESKTOP_AUTH_REDIRECT = `${DESKTOP_PROTOCOL_SCHEME}://confirm`;

export const isElectronUserAgent = (userAgent = "") => /\bElectron\/\d+/i.test(userAgent);

export const getAuthRedirectBase = (origin: string, userAgent = "") => (isElectronUserAgent(userAgent) ? DESKTOP_AUTH_REDIRECT : new URL("/confirm", origin).toString());

export const withAuthMode = (url: string, mode?: string) => {
  if (!mode) return url;
  return `${url}${url.includes("?") ? "&" : "?"}mode=${encodeURIComponent(mode)}`;
};

export const isDesktopAuthRedirect = (url?: string | null) => url === DESKTOP_AUTH_REDIRECT;
