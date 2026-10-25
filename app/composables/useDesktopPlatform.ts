// Desktop build matching the visitor's OS ("" when none exists); isElectron is true inside the desktop shell.
export const useDesktopPlatform = () => {
  const userAgent = import.meta.server ? (useRequestHeader("user-agent") ?? "") : navigator.userAgent;
  const platform: "mac" | "win" | "" = /Windows/i.test(userAgent) ? "win" : /Macintosh|MacIntel|MacPPC|Mac68K/i.test(userAgent) ? "mac" : "";
  const isElectron = /\bElectron\/\d+/i.test(userAgent);
  const runtimeLabel = !isElectron ? "ArtyWeb" : platform === "mac" ? "Arty for Mac" : "Arty for Desktop";

  return { platform, isElectron, runtimeLabel };
};
