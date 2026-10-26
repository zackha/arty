// Desktop build matching the visitor's OS ("" when none exists); isElectron is true inside the desktop shell.
// hasTitleStrip: the desktop app names itself in its user agent ("Arty/<version>") since it stopped drawing a title
// bar, so the page draws that strip itself (app/components/App.vue); older desktop apps keep their own title bar.
export const useDesktopPlatform = () => {
  const userAgent = import.meta.server ? (useRequestHeader("user-agent") ?? "") : navigator.userAgent;
  const platform: "mac" | "win" | "" = /Windows/i.test(userAgent) ? "win" : /Macintosh|MacIntel|MacPPC|Mac68K/i.test(userAgent) ? "mac" : "";
  const isElectron = /\bElectron\/\d+/i.test(userAgent);
  const hasTitleStrip = isElectron && /\bArty\/\d/.test(userAgent);
  const runtimeLabel = !isElectron ? "ArtyWeb" : platform === "mac" ? "Arty for Mac" : "Arty for Desktop";

  return { platform, isElectron, hasTitleStrip, runtimeLabel };
};
