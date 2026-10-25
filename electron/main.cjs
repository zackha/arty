const { Menu, Notification, Tray, app, BrowserWindow, desktopCapturer, dialog, ipcMain, powerMonitor, session, shell } = require("electron");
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
// Windows starts Arty with this at sign-in, so it opens in the notification area without showing its window.
const OPENED_AT_LOGIN_ARG = "--opened-at-login";
// The installer relaunches Arty without OPENED_AT_LOGIN_ARG, so an update installed at sign-in leaves this behind instead.
const RELAUNCH_HIDDEN_FILE = path.join(app.getPath("userData"), "relaunch-hidden");
const UPDATE_CHECK_EVERY_MS = 4 * 60 * 60 * 1000;
// Previews in the screen picker; the page shows them at half this size.
const SCREEN_THUMBNAIL_SIZE = { width: 480, height: 300 };

const state = {
  window: null,
  tray: null,
  pendingProtocolUrl: findProtocolUrl(process.argv),
  openedAtLogin: process.argv.includes(OPENED_AT_LOGIN_ARG) || takeRelaunchHidden(),
  isQuitting: false,
  updateReady: false,
  // Latest notification per chat thread or ticket; a dropped reference is garbage collected and stops emitting "click".
  notifications: new Map(),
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

// Native notification unless the window is in front; clicking brings the window back and runs onClick.
function notify(key, { title, ...options }, onClick = () => {}) {
  if (!Notification.isSupported() || state.window?.isFocused()) return;

  const notification = new Notification({ ...options, title: title || PRODUCT_NAME });

  notification.once("click", () => {
    state.notifications.delete(key);
    focusWindow();
    onClick();
  });

  state.notifications.set(key, notification);
  notification.show();
}

ipcMain.on("chat:notify", (event, payload) => {
  if (!isFromApp(event) || !payload?.threadId) return;
  notify(`chat:${payload.threadId}`, { title: payload.title, body: payload.body || "Yeni mesaj" }, () =>
    state.window?.webContents.send("chat:open-thread", { threadId: payload.threadId }),
  );
});

ipcMain.on("ticket:notify", (event, payload) => {
  if (!isFromApp(event) || !payload?.number) return;
  notify(`ticket:${payload.number}`, { title: payload.title, body: payload.body }, () => state.window?.webContents.send("ticket:open", { number: payload.number }));
});

// A call request stays on screen (Windows) until it is answered, turned down or given up; clicking shows the window,
// where the request is waiting.
ipcMain.on("call:notify", (event, payload) => {
  if (!isFromApp(event)) return;
  notify("call", { title: payload?.title, body: payload?.body, timeoutType: "never" });
});

ipcMain.on("call:notify-end", (event) => {
  if (!isFromApp(event)) return;
  state.notifications.get("call")?.close();
  state.notifications.delete("call");
});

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
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, "preload.cjs"),
      sandbox: true,
    },
  });

  state.window = window;

  attachNavigationGuards(window);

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

function setTrayMenu() {
  state.tray?.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Arty'yi aç", click: () => void ensureWindow() },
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
    notify("update", { title: "Arty güncellemesi var", body: `${version} sürümünü indirmek için tıkla.` }, () => void shell.openExternal(`${APP_URL}/downloads/mac`));
  });

  autoUpdater.on("update-downloaded", ({ version }) => {
    if (state.openedAtLogin && !state.window?.isVisible()) {
      fs.writeFileSync(RELAUNCH_HIDDEN_FILE, "");
      return installUpdate();
    }
    state.updateReady = true;
    setTrayMenu();
    notify("update", { title: "Arty güncellemesi hazır", body: `${version} sürümünü yüklemek için tıkla.` }, installUpdate);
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

if (process.platform === "win32") {
  app.setAppUserModelId(APP_USER_MODEL_ID);
  app.setToastActivatorCLSID(TOAST_ACTIVATOR_CLSID);
  // Every click on an Arty notification brings the window back, even one Windows delivers without its Notification's
  // "click" (such as the first after an install rewrites the shortcut); that event still opens the chat or ticket.
  Notification.handleActivation(() => void app.whenReady().then(ensureWindow));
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
