const { Notification, app, BrowserWindow, dialog, ipcMain, shell, utilityProcess } = require("electron");
const net = require("node:net");
const path = require("node:path");

const HOST = "127.0.0.1";
const PRODUCT_NAME = "Arty";
const PROTOCOL_SCHEME = "arty";
const DEV_URL = process.env.ELECTRON_START_URL || null;
const WINDOW_ICON_PATH = app.isPackaged ? path.join(process.resourcesPath, "icon.png") : path.join(app.getAppPath(), "build", "icon.png");

function loadRuntimeEnv() {
  const envPath = app.isPackaged ? path.join(process.resourcesPath, ".env") : path.join(app.getAppPath(), ".env");

  try {
    process.loadEnvFile(envPath);
  } catch (error) {
    if (error?.code !== "ENOENT") console.error(`Could not load ${envPath}`, error);
  }
}

const state = {
  window: null,
  serverBaseUrl: null,
  serverProcess: null,
  isQuitting: false,
  pendingProtocolUrl: findProtocolUrl(process.argv),
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

ipcMain.on("chat:notify", (_event, payload) => {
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

function getServerRoot() {
  return app.isPackaged ? path.join(process.resourcesPath, "nuxt") : path.join(app.getAppPath(), ".output");
}

function getServerEntry() {
  return path.join(getServerRoot(), "server", "index.mjs");
}

function getLauncherEntry() {
  return path.join(__dirname, "nitro-launcher.cjs");
}

function pipeProcessOutput(name, stream) {
  if (!stream) return;

  stream.on("data", (chunk) => {
    const text = Buffer.isBuffer(chunk) ? chunk.toString("utf8") : String(chunk);
    process[name === "stderr" ? "stderr" : "stdout"].write(`[nitro:${name}] ${text}`);
  });
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();

    server.unref();
    server.on("error", reject);
    server.listen(0, HOST, () => {
      const address = server.address();

      if (!address || typeof address === "string") {
        server.close(() => reject(new Error("A free localhost port could not be resolved.")));
        return;
      }

      server.close((error) => {
        if (error) reject(error);
        else resolve(address.port);
      });
    });
  });
}

async function waitForServer(baseUrl, timeoutMs = 30000) {
  const startedAt = Date.now();
  const probes = [new URL("/login", `${baseUrl}/`).toString(), baseUrl];
  let lastError = null;

  while (Date.now() - startedAt < timeoutMs) {
    for (const url of probes) {
      try {
        const response = await fetch(url, { method: "GET", cache: "no-store" });
        if (response.ok || response.status < 500) return;
      } catch (error) {
        lastError = error;
      }
    }

    await wait(250);
  }

  throw lastError ?? new Error(`Timed out while waiting for ${baseUrl}`);
}

async function startServer() {
  if (DEV_URL) return DEV_URL;
  if (state.serverBaseUrl) return state.serverBaseUrl;

  const port = await getFreePort();
  const baseUrl = `http://${HOST}:${port}`;
  let expectedExit = false;
  const child = utilityProcess.fork(getLauncherEntry(), [], {
    cwd: getServerRoot(),
    env: {
      ...process.env,
      HOST,
      NITRO_HOST: HOST,
      PORT: String(port),
      NITRO_PORT: String(port),
      ARTY_SERVER_ENTRY: getServerEntry(),
    },
    stdio: "pipe",
  });

  state.serverBaseUrl = baseUrl;
  state.serverProcess = child;

  pipeProcessOutput("stdout", child.stdout);
  pipeProcessOutput("stderr", child.stderr);

  child.once("exit", (code) => {
    state.serverBaseUrl = null;
    state.serverProcess = null;

    if (state.isQuitting || expectedExit) return;

    const detail = `Bundled Nuxt server exited unexpectedly${typeof code === "number" ? ` (code ${code})` : ""}.`;
    showError(`${PRODUCT_NAME} server stopped`, detail);
    app.quit();
  });

  try {
    await waitForServer(baseUrl);
    return baseUrl;
  } catch (error) {
    expectedExit = true;
    child.kill();
    state.serverBaseUrl = null;
    state.serverProcess = null;
    throw error;
  }
}

async function getAppUrl(protocolUrl = null) {
  const baseUrl = await startServer();
  const route = protocolUrl ? protocolUrlToRoute(protocolUrl) : "/login";
  return new URL(route, `${baseUrl}/`).toString();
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
  await window.loadURL(await getAppUrl(pendingProtocolUrl));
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
  await state.window.loadURL(await getAppUrl(protocolUrl));
  if (state.pendingProtocolUrl === protocolUrl) state.pendingProtocolUrl = null;
}

registerProtocolClient();
loadRuntimeEnv();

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
    state.serverProcess?.kill();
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
