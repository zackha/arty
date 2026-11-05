const {
  Menu,
  Notification,
  Tray,
  app,
  BrowserWindow,
  desktopCapturer,
  dialog,
  globalShortcut,
  ipcMain,
  nativeImage,
  net,
  powerMonitor,
  screen,
  session,
  shell,
} = require("electron");
const { autoUpdater } = require("electron-updater");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const PRODUCT_NAME = "Arty";
// Matches electron-builder's appId, which the NSIS installer stamps on the Start Menu shortcut.
const APP_USER_MODEL_ID = "so.arty.desktop";
// Windows routes notification clicks (notably from Notification Center) to this COM class. Left unset, Electron makes up
// a new one every run and rewrites the shortcut with it, so clicks can go to a stale one; build/installer.nsh removes it.
const TOAST_ACTIVATOR_CLSID = "{0719FBCD-A2B7-4D83-AAA2-4EC84DB572A1}";
const PROTOCOL_SCHEME = "arty";
// The desktop app is a shell around the hosted web app, so no server secrets ship with it.
const APP_URL = process.env.ELECTRON_START_URL || "https://arty.so";
const APP_ORIGIN = new URL(APP_URL).origin;
const WINDOW_ICON_PATH = app.isPackaged ? path.join(process.resourcesPath, "icon.png") : path.join(app.getAppPath(), "build", "icon.png");
// The pixel-aligned favicon reads best at the notification area's 16px.
const TRAY_ICON_PATH = app.isPackaged ? path.join(process.resourcesPath, "tray.ico") : path.join(app.getAppPath(), "public", "favicon.ico");
// The same icon with a red dot in its corner, while there are unread messages.
const TRAY_UNREAD_ICON_PATH = app.isPackaged ? path.join(process.resourcesPath, "tray-unread.ico") : path.join(app.getAppPath(), "build", "tray-unread.ico");
// Windows starts Arty with this at sign-in, so it opens in the notification area without showing its window.
const OPENED_AT_LOGIN_ARG = "--opened-at-login";
// The installer relaunches Arty without OPENED_AT_LOGIN_ARG, so an update installed at sign-in leaves this behind instead.
const RELAUNCH_HIDDEN_FILE = path.join(app.getPath("userData"), "relaunch-hidden");
const UPDATE_CHECK_EVERY_MS = 4 * 60 * 60 * 1000;
// Previews in the screen picker; the page shows them at half this size.
const SCREEN_THUMBNAIL_SIZE = { width: 480, height: 300 };
// Opens the quick ticket window from any app, with the same keys everywhere (⌃⌥Space on macOS). Office and Windows leave
// them free, and Space types nothing with AltGr, which Windows reports as Ctrl+Alt: a Ctrl+Alt letter would also catch
// AltGr's character, such as @ on a Turkish keyboard.
const QUICK_TICKET_SHORTCUT = "Control+Alt+Space";
// Its page, which leaves out what the main window does (useDesktopPlatform's isQuickTicket).
const QUICK_TICKET_PATH = "/quick-ticket";
const QUICK_TICKET_SIZE = { width: 600, height: 280 };

const state = {
  window: null,
  tray: null,
  pendingProtocolUrl: findProtocolUrl(process.argv),
  openedAtLogin: process.argv.includes(OPENED_AT_LOGIN_ARG) || takeRelaunchHidden(),
  // What the Dock badge adds up (macOS): unread messages, and the brief's count until Arty is next in front
  dockUnread: 0,
  dockBrief: 0,
  isQuitting: false,
  updateReady: false,
  // What the page last said about unread messages, and the taskbar overlay it drew for that count (Windows).
  unread: { count: 0, overlay: null },
  // Whether the taskbar button should be flashing: from a notification until the window is next focused.
  flashing: false,
  // The Dock's bounce for a ringing call (macOS), stopped when the call is answered, turned down or given up.
  ringBounce: null,
  // Latest notification per chat thread, ticket or call (null while its avatar loads); a dropped reference is garbage
  // collected and stops emitting "click".
  notifications: new Map(),
  // The quick ticket window once first opened, and whether its file picker is open, which keeps it from hiding.
  quickTicket: null,
  quickTicketHeld: false,
};

function takeRelaunchHidden() {
  try {
    fs.rmSync(RELAUNCH_HIDDEN_FILE);
    return true;
  } catch {
    return false;
  }
}

function findProtocolUrl(values = []) {
  return values.find((value) => typeof value === "string" && value.startsWith(`${PROTOCOL_SCHEME}://`)) ?? null;
}

function showError(title, error) {
  console.error(error);
  dialog.showErrorBox(title, error instanceof Error ? error.message : String(error));
}

function focusWindow() {
  if (!state.window) return;
  if (state.window.isMinimized()) state.window.restore();
  state.window.show();
  state.window.focus();
}

const isFromApp = (event) => event.senderFrame?.url.startsWith(`${APP_ORIGIN}/`);

const escapeXml = (text = "") => text.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`);

// Arty's own Windows toast, for a round avatar and Turkish buttons: a reply box with "Gönder", or buttons, or (for a
// call) Windows' ringing layout, silent as the page rings. Its arguments are Electron's own (type=reply or
// type=action&action=<i>, tag=<key>), so Notification.handleActivation hands back what was done, and to which.
const toastXml = ({ key, title, body, icon, reply, buttons = [], scenario = "default" }) =>
  `<toast scenario="${scenario}" useButtonStyle="true" launch="type=click&amp;tag=${escapeXml(key)}"><visual><binding template="ToastGeneric">` +
  (icon ? `<image placement="appLogoOverride" hint-crop="circle" src="${escapeXml(icon)}"/>` : "") +
  `<text>${escapeXml(title)}</text><text>${escapeXml(body)}</text></binding></visual><actions>` +
  (reply
    ? `<input id="reply" type="text" placeHolderContent="${escapeXml(reply)}"/>` +
      `<action content="Gönder" arguments="type=reply&amp;tag=${escapeXml(key)}" hint-inputId="reply" activationType="foreground"/>`
    : "") +
  buttons
    .map(
      ({ text, style }, i) =>
        `<action content="${escapeXml(text)}" hint-buttonStyle="${style}" arguments="type=action&amp;action=${i}&amp;tag=${escapeXml(key)}" activationType="foreground"/>`,
    )
    .join("") +
  `</actions>${scenario === "incomingCall" ? `<audio silent="true"/>` : ""}</toast>`;

// Windows toasts only take images from files: each avatar is saved as a PNG once per run (null for formats
// nativeImage can't read, such as WebP, which leaves Arty's icon).
const avatarFiles = new Map();
function avatarFile(url) {
  if (!url?.startsWith("https://")) return null;
  if (!avatarFiles.has(url)) {
    avatarFiles.set(
      url,
      net
        .fetch(url)
        .then((response) => response.arrayBuffer())
        .then((data) => {
          const image = nativeImage.createFromBuffer(Buffer.from(data));
          if (image.isEmpty()) return null;
          const file = path.join(app.getPath("temp"), "arty-avatars", `${crypto.createHash("sha1").update(url).digest("hex")}.png`);
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, image.toPNG());
          return file;
        })
        .catch(() => null),
    );
  }
  return avatarFiles.get(url);
}

// A reply typed into a notification goes to the page, which sends it: a message for "chat:<thread id>", a comment
// for "ticket:<ticket id>".
function sendReply(key, text) {
  const [kind, id] = key?.split(":") ?? [];
  const body = text?.trim();
  if (!id || !body) return;
  if (kind === "chat") state.window?.webContents.send("chat:reply", { threadId: id, body });
  if (kind === "ticket") state.window?.webContents.send("ticket:reply", { ticketId: id, body });
}

// Native notification unless the window is in front (or whileFocused); clicking brings the window back and runs onClick.
// With flash, the taskbar button also flashes until Arty is brought to the front (Windows), or the Dock icon bounces
// once (macOS). With reply (its placeholder) it takes a typed answer; buttons and scenario are for Windows, where icon
// is the sender's avatar beside it.
async function notify(key, { title, flash = false, whileFocused = false, reply, icon, buttons, scenario, ...options }, onClick = () => {}) {
  if (!Notification.isSupported() || (!whileFocused && state.window?.isFocused())) return;

  title ||= PRODUCT_NAME;
  const isToast = (reply || buttons) && process.platform === "win32";
  // Held while the avatar loads: one closed meanwhile (a call given up) is not shown at all.
  state.notifications.set(key, null);
  const xml = isToast && toastXml({ key, title, body: options.body, icon: await avatarFile(icon), reply, buttons, scenario });
  if (state.notifications.get(key) !== null) return;

  const notification = new Notification(isToast ? { toastXml: xml } : { ...options, title, hasReply: Boolean(reply), replyPlaceholder: reply });
  // Windows replies arrive through Notification.handleActivation instead, also for notifications no longer in memory.
  if (reply && process.platform === "darwin") notification.on("reply", (details) => sendReply(key, details.reply));

  notification.once("click", () => {
    state.notifications.delete(key);
    focusWindow();
    onClick();
  });

  state.notifications.set(key, notification);
  notification.show();
  if (!flash) return;
  state.flashing = true;
  state.window?.flashFrame(true);
}

ipcMain.on("chat:notify", (event, payload) => {
  if (!isFromApp(event) || !payload?.threadId) return;
  const options = { title: payload.title, body: payload.body || "Yeni mesaj", flash: true, reply: "Yanıt yaz", icon: payload.icon };
  void notify(`chat:${payload.threadId}`, options, () => state.window?.webContents.send("chat:open-thread", { threadId: payload.threadId }));
});

ipcMain.on("ticket:notify", (event, payload) => {
  if (!isFromApp(event) || !payload?.number || !payload.ticketId) return;
  const options = { title: payload.title, body: payload.body, flash: true, reply: "Yorum yaz", icon: payload.icon };
  void notify(`ticket:${payload.ticketId}`, options, () => state.window?.webContents.send("ticket:open", { number: payload.number }));
});

// The daily brief's morning notification; it shows even with Arty in front, since it comes only once a day. Clicking
// opens the brief. On macOS the count also joins the Dock badge until Arty is next in front, because a build without
// a signature gets no notifications at all and has only the Dock to say it with.
// No buttons, but Arty's own Windows toast all the same: only that one still reports its click from Notification Center.
ipcMain.on("brief:notify", (event, payload) => {
  if (!isFromApp(event) || !Number.isInteger(payload?.count) || payload.count <= 0) return;
  const focused = Boolean(state.window?.isFocused());
  void notify("brief", { title: "Günlük özet", body: `Bugün sizden ${payload.count} şey bekleniyor`, flash: !focused, whileFocused: true, buttons: [] }, () =>
    state.window?.webContents.send("brief:open"),
  );
  if (process.platform !== "darwin" || focused) return;
  state.dockBrief = payload.count;
  showDockBadge();
});

function showDockBadge() {
  app.setBadgeCount(state.dockUnread + state.dockBrief);
}

app.on("browser-window-focus", () => {
  if (process.platform !== "darwin" || !state.dockBrief) return;
  state.dockBrief = 0;
  showDockBadge();
});

// A call request stays on screen until it is answered, turned down or given up; clicking shows the window, where the
// request is waiting. On Windows it rings in Windows' own call layout, answered from there with its two buttons.
ipcMain.on("call:notify", (event, payload) => {
  if (!isFromApp(event)) return;
  const options = { title: payload?.title, body: payload?.body, timeoutType: "never", flash: true, icon: payload?.icon };
  const buttons = [
    { text: "Kabul et", style: "Success" },
    { text: "Reddet", style: "Critical" },
  ];
  void notify("call", { ...options, buttons, scenario: "incomingCall" });
  // macOS: the Dock icon keeps bouncing while it rings; a single bounce doesn't show on a hidden Dock.
  if (process.platform === "darwin" && !state.window?.isFocused()) state.ringBounce = app.dock.bounce("critical");
});

// "Kabul et" brings the window up for the call; "Reddet" turns it down without showing it.
function answerCall(accept) {
  if (accept) focusWindow();
  state.window?.webContents.send("call:answer", accept);
}

ipcMain.on("call:notify-end", (event) => {
  if (!isFromApp(event)) return;
  state.notifications.get("call")?.close();
  state.notifications.delete("call");
  if (state.ringBounce !== null) app.dock.cancelBounce(state.ringBounce);
  state.ringBounce = null;
});

// Unread messages on Arty's icon: a badge on the Dock (macOS); on Windows, which has no badges for desktop apps, the
// count drawn by preload.cjs over the taskbar button, and a dotted tray icon for while the window is hidden there.
ipcMain.on("app:unread", (event, count, badge) => {
  if (!isFromApp(event) || !Number.isInteger(count)) return;
  if (process.platform === "darwin") {
    state.dockUnread = count;
    showDockBadge();
  }
  if (process.platform !== "win32") return;

  state.unread = { count, overlay: count > 0 && typeof badge === "string" && badge.startsWith("data:image/png;base64,") ? nativeImage.createFromDataURL(badge) : null };
  showUnreadOverlay();
  state.tray?.setImage(count > 0 ? TRAY_UNREAD_ICON_PATH : TRAY_ICON_PATH);
  state.tray?.setToolTip(count > 0 ? `${PRODUCT_NAME} · ${count} okunmamış mesaj` : PRODUCT_NAME);
});

// While the page dims itself behind a sheet (the daily brief), Windows' title bar buttons take the same dimmed colour:
// the page's strip under its 25% black. A new page starts undimmed, whatever the last one left.
function setTitleBarDimmed(dimmed) {
  if (process.platform === "win32") state.window?.setTitleBarOverlay({ color: dimmed ? "#b9b8b6" : "#f7f5f3" });
}

ipcMain.on("app:title-bar-dimmed", (event, dimmed) => {
  if (isFromApp(event)) setTitleBarDimmed(dimmed === true);
});

// Hiding the window takes its taskbar button away, overlay included, so showing it again puts the overlay back.
function showUnreadOverlay() {
  const { count, overlay } = state.unread;
  state.window?.setOverlayIcon(overlay, overlay ? `${count} okunmamış mesaj` : "");
}

// The page shows its picker of these and answers with the chosen id, or null for "never mind".
function pickScreen(sources) {
  return new Promise((resolve) => {
    ipcMain.once("screen:picked", (event, id) => resolve(isFromApp(event) ? id : null));
    state.window.webContents.send("screen:pick", sources);
  });
}

// getDisplayMedia: macOS 15+ opens its own picker (the handler isn't called then); elsewhere the page shows Arty's.
function handleScreenSharing() {
  session.defaultSession.setDisplayMediaRequestHandler(
    async (_request, callback) => {
      try {
        const sources = await desktopCapturer.getSources({ types: ["screen", "window"], thumbnailSize: SCREEN_THUMBNAIL_SIZE, fetchWindowIcons: true });
        // A minimized window has no preview and would share as black.
        const id = await pickScreen(
          sources
            .filter((source) => !source.thumbnail.isEmpty())
            .map((source) => ({
              id: source.id,
              kind: source.id.startsWith("screen:") ? "screen" : "window",
              name: source.name,
              thumbnail: source.thumbnail.toDataURL(),
              icon: source.appIcon?.toDataURL() ?? null,
            })),
        );
        const source = sources.find((candidate) => candidate.id === id);
        callback(source ? { video: source } : null);
      } catch (error) {
        console.error("screen sharing failed:", error);
        callback(null);
      }
    },
    { useSystemPicker: true },
  );
}

// One id per installation, kept with its user data so it survives updates; user_devices knows this desktop app by it.
function getInstallId() {
  const file = path.join(app.getPath("userData"), "install-id");
  try {
    return fs.readFileSync(file, "utf8").trim();
  } catch {
    const id = crypto.randomUUID();
    fs.writeFileSync(file, id);
    return id;
  }
}

ipcMain.handle("app:info", (event) => {
  if (!isFromApp(event)) return null;
  return {
    installId: getInstallId(),
    platform: { darwin: "macos", win32: "windows" }[process.platform],
    osVersion: process.getSystemVersion(),
    appVersion: app.getVersion(),
  };
});

// How long the computer has gone without keyboard or mouse input, and whether its screen is locked: presence counts
// any use of the computer, not only of this window (app/plugins/presence.client.ts).
ipcMain.handle("app:system-input", (event) => {
  if (!isFromApp(event)) return null;
  return { idleSeconds: powerMonitor.getSystemIdleTime(), locked: powerMonitor.getSystemIdleState(1) === "locked" };
});

function registerProtocolClient() {
  if (process.defaultApp && process.argv.length >= 2) {
    app.setAsDefaultProtocolClient(PROTOCOL_SCHEME, process.execPath, [path.resolve(process.argv[1])]);
    return;
  }

  app.setAsDefaultProtocolClient(PROTOCOL_SCHEME);
}

function protocolUrlToRoute(protocolUrl) {
  const parsed = new URL(protocolUrl);
  const routePath = parsed.host ? `/${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}` : parsed.pathname || "/";
  const normalizedPath = routePath.length > 1 ? routePath.replace(/\/$/, "") : routePath;
  return `${normalizedPath || "/"}${parsed.search}${parsed.hash}`;
}

function getAppUrl(protocolUrl = null) {
  const route = protocolUrl ? protocolUrlToRoute(protocolUrl) : "/login";
  return new URL(route, `${APP_URL}/`).toString();
}

function attachNavigationGuards(window) {
  window.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, targetUrl) => {
    const currentUrl = window.webContents.getURL();
    if (!currentUrl) return;

    try {
      if (new URL(currentUrl).origin === new URL(targetUrl).origin) return;
    } catch {
      // Treat invalid or non-standard URLs as external navigations.
    }

    event.preventDefault();
    void shell.openExternal(targetUrl);
  });
}

async function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1180,
    minHeight: 760,
    show: false,
    backgroundColor: "#ffffff",
    title: PRODUCT_NAME,
    ...(process.platform === "win32" ? { icon: WINDOW_ICON_PATH } : {}),
    // No title bar: the window's own controls sit in the page's strip (app/components/App.vue), 28px on macOS with the
    // traffic lights centred in it, 32px on Windows with its buttons in the page's colours.
    titleBarStyle: "hidden",
    ...(process.platform === "darwin" ? { trafficLightPosition: { x: 14, y: 8 } } : {}),
    ...(process.platform === "win32" ? { titleBarOverlay: { color: "#f7f5f3", symbolColor: "#18181b", height: 32 } } : {}),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, "preload.cjs"),
      sandbox: true,
    },
  });

  state.window = window;

  attachNavigationGuards(window);
  window.webContents.on("did-navigate", () => setTitleBarDimmed(false));

  window.once("ready-to-show", () => {
    if (!state.openedAtLogin) window.show();
  });

  // Closing the window only hides it (Arty stays in the macOS Dock or the Windows notification area),
  // so the page keeps receiving messages; quitting goes through Cmd+Q or the tray's "Çıkış".
  window.on("close", (event) => {
    if (state.isQuitting) return;
    event.preventDefault();

    // Hiding a full-screen window leaves an empty black Space behind, so leave full screen first.
    if (window.isFullScreen()) {
      window.once("leave-full-screen", () => window.hide());
      window.setFullScreen(false);
      return;
    }

    window.hide();
  });

  if (process.platform === "win32") {
    window.on("show", showUnreadOverlay);
    // Windows ends a flash whenever the window's title changes (the page's unread count, its "📞 … arıyor" blink while a
    // call rings), so until Arty is brought to the front each new title, set right after this event, flashes it again.
    window.on("page-title-updated", () => state.flashing && setImmediate(() => window.flashFrame(true)));
    window.on("focus", () => (state.flashing = false));
  }

  window.on("closed", () => {
    if (state.window === window) state.window = null;
  });

  const pendingProtocolUrl = state.pendingProtocolUrl;
  await window.loadURL(getAppUrl(pendingProtocolUrl));
  if (state.pendingProtocolUrl === pendingProtocolUrl) state.pendingProtocolUrl = null;

  return window;
}

async function ensureWindow() {
  if (state.window) {
    focusWindow();
    return state.window;
  }

  return createWindow();
}

async function openProtocolUrl(protocolUrl) {
  state.pendingProtocolUrl = protocolUrl;

  if (!state.window) {
    await createWindow();
    return;
  }

  focusWindow();
  await state.window.loadURL(getAppUrl(protocolUrl));
  if (state.pendingProtocolUrl === protocolUrl) state.pendingProtocolUrl = null;
}

// Arty's new ticket form in a window of its own, over whatever is in front. Made at the first press and from then on
// only hidden, so it opens at once and a ticket being sent keeps uploading its files; the first time, its page shows it
// once its text can be typed into. It hides when it loses focus, other than to its own file picker.
function createQuickTicketWindow() {
  const window = new BrowserWindow({
    ...QUICK_TICKET_SIZE,
    show: false,
    frame: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    // macOS: a panel also floats over apps in full screen.
    ...(process.platform === "darwin" ? { type: "panel" } : {}),
    backgroundColor: "#ffffff",
    title: PRODUCT_NAME,
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, "preload.cjs"),
      sandbox: true,
    },
  });

  attachNavigationGuards(window);
  window.on("blur", () => !state.quickTicketHeld && hideQuickTicket());
  // Closing it (Alt+F4) only hides it, as with the main window.
  window.on("close", (event) => {
    if (state.isQuitting) return;
    event.preventDefault();
    hideQuickTicket();
  });
  window.on("closed", () => {
    if (state.quickTicket === window) state.quickTicket = null;
  });

  // Offline at the first press, say: the next press makes it again rather than showing a page that never loaded.
  void window.loadURL(new URL(QUICK_TICKET_PATH, `${APP_URL}/`).toString()).catch((error) => {
    console.error("quick ticket failed to load:", error);
    if (!window.isDestroyed()) window.destroy();
  });
  return window;
}

// Centred near the top of the screen the pointer is on.
function showQuickTicket() {
  const window = state.quickTicket;
  if (!window) return;
  const { workArea } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const x = Math.round(workArea.x + (workArea.width - QUICK_TICKET_SIZE.width) / 2);
  window.setBounds({ ...QUICK_TICKET_SIZE, x, y: Math.round(workArea.y + workArea.height / 5) });
  window.show();
  window.focus();
}

// Hiding it alone leaves Windows' focus on the hidden window; stepping back first hands it to the next window down,
// which over all others would be the taskbar, so it steps down from them first and the app it opened over gets it.
// A macOS panel never took the focus from that app.
function hideQuickTicket() {
  const window = state.quickTicket;
  state.quickTicketHeld = false;
  if (!window?.isVisible()) return;
  const handBack = process.platform === "win32" && window.isFocused();
  if (handBack) {
    window.setAlwaysOnTop(false);
    window.blur();
  }
  window.hide();
  if (handBack) window.setAlwaysOnTop(true);
}

// The shortcut, or the tray's menu: opens the window, or closes it while it is in front.
function toggleQuickTicket() {
  if (!state.quickTicket) state.quickTicket = createQuickTicketWindow();
  else if (state.quickTicket.isFocused()) hideQuickTicket();
  else showQuickTicket();
}

const isFromQuickTicket = (event) => event.sender === state.quickTicket?.webContents;

ipcMain.on("quick-ticket:show", (event) => isFromQuickTicket(event) && showQuickTicket());
ipcMain.on("quick-ticket:hide", (event) => isFromQuickTicket(event) && hideQuickTicket());
ipcMain.on("quick-ticket:hold", (event, held) => {
  if (isFromQuickTicket(event)) state.quickTicketHeld = held === true;
});

// The ticket the window made, with Arty's title for it; clicking opens it in the main window. Arty's own Windows toast,
// as with the brief, so a click from Notification Center still opens it.
ipcMain.on("quick-ticket:created", (event, payload) => {
  if (!isFromQuickTicket(event) || !payload?.ticketId || !payload.number) return;
  const options = { title: payload.title, body: payload.body, whileFocused: true, buttons: [] };
  void notify(`ticket:${payload.ticketId}`, options, () => state.window?.webContents.send("ticket:open", { number: payload.number }));
});

// What the shortcut does, asked for once on each device by the main window, so it shows even with Arty in front. Arty's
// own Windows toast too, so a click from Notification Center still brings Arty.
ipcMain.on("quick-ticket:announce", (event, payload) => {
  if (!isFromApp(event) || !payload?.title) return;
  void notify("quick-ticket", { title: payload.title, body: payload.body, whileFocused: true, buttons: [] });
});

function setTrayMenu() {
  state.tray?.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Arty'yi aç", click: () => void ensureWindow() },
      { label: "Hızlı talep", accelerator: QUICK_TICKET_SHORTCUT, registerAccelerator: false, click: toggleQuickTicket },
      ...(state.updateReady ? [{ label: "Güncellemeyi yükle ve yeniden başlat", click: installUpdate }] : []),
      { type: "separator" },
      { label: "Çıkış", click: () => app.quit() },
    ]),
  );
}

function createTray() {
  state.tray = new Tray(TRAY_ICON_PATH);
  state.tray.setToolTip(PRODUCT_NAME);
  state.tray.on("click", () => void ensureWindow());
  setTrayMenu();
}

const installUpdate = () => autoUpdater.quitAndInstall(true, true);

// Windows downloads updates in the background and installs one when asked (its notification or the tray menu), or at the
// next sign-in while Arty still starts hidden. Installing on quit stays off: a tray app mostly quits as Windows shuts down,
// which can cut the installer short. macOS can't install unsigned updates, so it only says one is out.
function startUpdates() {
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.autoDownload = process.platform === "win32";

  autoUpdater.on("update-available", ({ version }) => {
    if (process.platform !== "darwin") return;
    notify(
      "update",
      { title: "Arty güncellemesi var", body: `${version} sürümünü indirmek için tıkla.`, whileFocused: true },
      () => void shell.openExternal(`${APP_URL}/downloads/mac`),
    );
  });

  autoUpdater.on("update-downloaded", ({ version }) => {
    if (state.openedAtLogin && !state.window?.isVisible()) {
      fs.writeFileSync(RELAUNCH_HIDDEN_FILE, "");
      return installUpdate();
    }
    state.updateReady = true;
    setTrayMenu();
    notify("update", { title: "Arty güncellemesi hazır", body: `${version} sürümünü yüklemek için tıkla.`, whileFocused: true }, installUpdate);
  });

  autoUpdater.on("error", (error) => console.error("update check failed:", error));

  const check = () => void autoUpdater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, UPDATE_CHECK_EVERY_MS);
}

// On by default. The entry is only added when missing, so turning Arty off in Windows' startup apps sticks;
// the uninstaller removes it (build/installer.nsh).
function startAtLogin() {
  const settings = { args: [OPENED_AT_LOGIN_ARG] };
  if (!app.getLoginItemSettings(settings).openAtLogin) app.setLoginItemSettings({ ...settings, openAtLogin: true });
}

registerProtocolClient();

// Arty can start hidden at sign-in, so its page may never get the click browsers wait for before playing sound;
// an incoming call would then ring silently.
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

// "Arty/<version>" tells the page which desktop app it runs in, already when rendered on the server: from this one on
// the window has no title bar, so the page draws its own strip (useDesktopPlatform's hasTitleStrip).
app.userAgentFallback = `${app.userAgentFallback} Arty/${app.getVersion()}`;

if (process.platform === "win32") {
  app.setAppUserModelId(APP_USER_MODEL_ID);
  app.setToastActivatorCLSID(TOAST_ACTIVATOR_CLSID);
  // Every click on an Arty notification brings the window back, even one Windows delivers without its Notification's
  // "click" (such as the first after an install rewrites the shortcut); that event still opens the chat or ticket. The
  // brief opens from here too, also when the click is what starts Arty; getting its signal twice changes nothing.
  // Replies and buttons are handled here alone; Windows hands each over twice, a moment apart, so a repeat is dropped.
  let last = { id: "", at: 0 };
  Notification.handleActivation((details) => {
    const tag = new URLSearchParams(details.arguments).get("tag");
    if (details.type === "click")
      return void app.whenReady().then(async () => {
        await ensureWindow();
        if (tag === "brief") state.window?.webContents.send("brief:open");
      });
    const current = { id: `${details.arguments}\n${details.reply ?? ""}`, at: Date.now() };
    if (current.id === last.id && current.at - last.at < 5000) return;
    last = current;
    if (details.type === "reply") sendReply(tag, details.reply);
    if (details.type === "action" && tag === "call") answerCall(details.actionIndex === 0);
  });
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", (_event, commandLine) => {
    const protocolUrl = findProtocolUrl(commandLine);

    if (protocolUrl) {
      void openProtocolUrl(protocolUrl).catch((error) => showError(`${PRODUCT_NAME} could not open link`, error));
      return;
    }

    void ensureWindow().catch((error) => showError(`${PRODUCT_NAME} could not start`, error));
  });

  app.on("open-url", (event, protocolUrl) => {
    event.preventDefault();

    if (!app.isReady()) {
      state.pendingProtocolUrl = protocolUrl;
      return;
    }

    void openProtocolUrl(protocolUrl).catch((error) => showError(`${PRODUCT_NAME} could not open link`, error));
  });

  app.on("before-quit", () => {
    state.isQuitting = true;
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.on("activate", () => {
    void ensureWindow().catch((error) => showError(`${PRODUCT_NAME} could not start`, error));
  });

  app
    .whenReady()
    .then(() => {
      // macOS asks for notification permission once Electron sets up notifications; doing that now puts the prompt at
      // first launch instead of at the first message. macOS asks only once and the choice is the user's.
      if (process.platform === "darwin") Notification.isSupported();
      handleScreenSharing();
      // Another app may hold these keys already; on Windows the tray's menu still opens the window.
      if (!globalShortcut.register(QUICK_TICKET_SHORTCUT, toggleQuickTicket)) console.error(`${QUICK_TICKET_SHORTCUT} is taken by another app`);
      if (process.platform === "win32") {
        createTray();
        if (app.isPackaged) startAtLogin();
      }
      if (app.isPackaged) startUpdates();
      return ensureWindow();
    })
    .catch((error) => {
      showError(`${PRODUCT_NAME} could not start`, error);
      app.quit();
    });
}
