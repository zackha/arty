export const useRuntimeLabel = () => {
  const userAgent = import.meta.server ? (useRequestHeader("user-agent") ?? "") : navigator.userAgent;

  return !/\bElectron\/\d+/i.test(userAgent) ? "ArtyWeb" : /\bMacintosh\b|\bMac OS X\b/i.test(userAgent) ? "Arty for Mac" : "Arty for Desktop";
};
