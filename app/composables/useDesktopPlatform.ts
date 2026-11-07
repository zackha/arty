// Desktop build matching the visitor's OS ("" when none exists); isElectron is true inside the desktop shell.
// hasTitleStrip: the desktop app names itself in its user agent ("Arty/<version>") since it stopped drawing a title
// bar, so the page draws that strip itself (app/components/App.vue); older desktop apps keep their own title bar.
// titleStrip is its height in px (0 without one), the same heights electron/main.cjs uses.
// isQuickTicket: this is the desktop app's quick ticket window (pages/quick-ticket.vue, the path electron/main.cjs opens),
// which holds only the new ticket form; what the main window does for whoever is signed in stays out of it.
// quickTicketShortcut: the shortcut that opens it (QUICK_TICKET_SHORTCUT) as this OS writes it; "" in a browser
// and in desktop apps older than the window. Only the page knows, not the server, so it is for what shows once the page
// is up (a tooltip, a modal).
export const useDesktopPlatform = () => {
  const userAgent = import.meta.server ? (useRequestHeader("user-agent") ?? "") : navigator.userAgent;
  const platform: "mac" | "win" | "" = /Windows/i.test(userAgent) ? "win" : /Macintosh|MacIntel|MacPPC|Mac68K/i.test(userAgent) ? "mac" : "";
  const isElectron = /\bElectron\/\d+/i.test(userAgent);
  const hasTitleStrip = isElectron && /\bArty\/\d/.test(userAgent);
  const runtimeLabel = !isElectron ? "ArtyWeb" : platform === "mac" ? "Arty for Mac" : "Arty for Desktop";
  const titleStrip = hasTitleStrip ? (({ mac: 28, win: 32 } as Record<string, number>)[platform] ?? 0) : 0;
  const isQuickTicket = isElectron && useRequestURL().pathname === "/quick-ticket";
  const quickTicketShortcut = import.meta.client && window.electron?.showQuickTicket ? QUICK_TICKET_SHORTCUT[platform === "mac" ? "mac" : "win"] : "";

  return { platform, isElectron, hasTitleStrip, titleStrip, runtimeLabel, isQuickTicket, quickTicketShortcut };
};
