const { Notification, app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const path = require("node:path");

const PRODUCT_NAME = "Arty";
const PROTOCOL_SCHEME = "arty";
// The desktop app is a shell around the hosted web app, so no server secrets ship with it.
const APP_URL = process.env.ELECTRON_START_URL || "https://arty.so";
const APP_ORIGIN = new URL(APP_URL).origin;
const WINDOW_ICON_PATH = app.isPackaged ? path.join(process.resourcesPath, "icon.png") : path.join(app.getAppPath(), "build", "icon.png");

const state = {
  window: null,
  pendingProtocolUrl: findProtocolUrl(process.argv),
};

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

ipcMain.on("chat:notify", (event, payload) => {
  if (!event.senderFrame?.url.startsWith(`${APP_ORIGIN}/`)) return;
  if (!Notification.isSupported() || !payload?.threadId) return;
  if (state.window?.isFocused()) return;

  const notification = new Notification({
    title: payload.title || PRODUCT_NAME,
    body: payload.body || "Yeni mesaj",
  });

  notification.once("click", () => {
    focusWindow();
    state.window?.webContents.send("chat:open-thread", { threadId: payload.threadId });
  });

  notification.show();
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
    window.show();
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

registerProtocolClient();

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

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.on("activate", () => {
    void ensureWindow().catch((error) => showError(`${PRODUCT_NAME} could not start`, error));
  });

  app
    .whenReady()
    .then(() => {
      return ensureWindow();
    })
    .catch((error) => {
      showError(`${PRODUCT_NAME} could not start`, error);
      app.quit();
    });
}
