const { app, BrowserWindow, dialog, shell, utilityProcess } = require("electron");
const net = require("node:net");
const path = require("node:path");

const HOST = "127.0.0.1";
const PROTOCOL_SCHEME = "skarp";
const DEV_URL = process.env.ELECTRON_START_URL;

let mainWindow = null;
let nitroProcess = null;
let nitroBaseUrl = null;
let isQuitting = false;
let pendingProtocolUrl = process.argv.find((value) => typeof value === "string" && value.startsWith(`${PROTOCOL_SCHEME}://`)) ?? null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function registerProtocolClient() {
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(PROTOCOL_SCHEME, process.execPath, [path.resolve(process.argv[1])]);
    }
    return;
  }

  app.setAsDefaultProtocolClient(PROTOCOL_SCHEME);
}

function findProtocolUrl(values = []) {
  return values.find((value) => typeof value === "string" && value.startsWith(`${PROTOCOL_SCHEME}://`)) ?? null;
}

function getAppRouteFromProtocolUrl(protocolUrl) {
  const parsed = new URL(protocolUrl);
  const hostPath = parsed.host ? `/${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}` : parsed.pathname || "/";
  const normalizedPath = hostPath.length > 1 ? hostPath.replace(/\/$/, "") : hostPath;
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

function getAvailablePort() {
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

async function waitForServer(url, timeoutMs = 30000) {
  const startedAt = Date.now();
  let lastError = null;

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url, { method: "GET", cache: "no-store" });
      if (response.ok || response.status < 500) return;
    } catch (error) {
      lastError = error;
    }

    await sleep(250);
  }

  throw lastError ?? new Error(`Timed out while waiting for ${url}`);
}

function logProcessStream(prefix, stream) {
  if (!stream) return;

  stream.on("data", (chunk) => {
    const text = Buffer.isBuffer(chunk) ? chunk.toString("utf8") : String(chunk);
    process[prefix === "stderr" ? "stderr" : "stdout"].write(`[nitro:${prefix}] ${text}`);
  });
}

async function startNitroServer() {
  if (DEV_URL) return DEV_URL;
  if (nitroBaseUrl) return nitroBaseUrl;

  const port = await getAvailablePort();
  const serverRoot = getServerRoot();
  const serverEntry = getServerEntry();

  nitroProcess = utilityProcess.fork(getLauncherEntry(), [], {
    cwd: serverRoot,
    env: {
      ...process.env,
      HOST,
      NITRO_HOST: HOST,
      PORT: String(port),
      NITRO_PORT: String(port),
      RAYSDESK_SERVER_ENTRY: serverEntry,
    },
    stdio: "pipe",
  });

  logProcessStream("stdout", nitroProcess.stdout);
  logProcessStream("stderr", nitroProcess.stderr);

  nitroProcess.on("exit", (code) => {
    nitroProcess = null;

    if (isQuitting) return;

    const detail = `Bundled Nuxt server exited unexpectedly${typeof code === "number" ? ` (code ${code})` : ""}.`;
    dialog.showErrorBox("Skarp server stopped", detail);
    app.quit();
  });

  nitroBaseUrl = `http://${HOST}:${port}`;

  await waitForServer(`${nitroBaseUrl}/login`).catch(() => waitForServer(nitroBaseUrl));
  return nitroBaseUrl;
}

async function openProtocolUrl(protocolUrl) {
  pendingProtocolUrl = protocolUrl;

  if (!mainWindow) {
    await createMainWindow();
    return;
  }

  const baseUrl = await startNitroServer();
  const targetUrl = new URL(getAppRouteFromProtocolUrl(protocolUrl), `${baseUrl}/`).toString();

  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  await mainWindow.loadURL(targetUrl);
  pendingProtocolUrl = null;
}

function attachNavigationGuards(window) {
  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, targetUrl) => {
    const currentUrl = window.webContents.getURL();
    if (!currentUrl) return;

    const currentOrigin = new URL(currentUrl).origin;
    const nextOrigin = new URL(targetUrl).origin;
    if (currentOrigin === nextOrigin) return;

    event.preventDefault();
    shell.openExternal(targetUrl);
  });
}

async function createMainWindow() {
  const startUrl = await startNitroServer();
  const initialUrl = pendingProtocolUrl ? new URL(getAppRouteFromProtocolUrl(pendingProtocolUrl), `${startUrl}/`).toString() : startUrl;
  pendingProtocolUrl = null;

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1180,
    minHeight: 760,
    show: false,
    backgroundColor: "#ffffff",
    title: "Skarp",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
    },
  });

  attachNavigationGuards(mainWindow);

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(initialUrl);
}

registerProtocolClient();

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", (_event, commandLine) => {
    const protocolUrl = findProtocolUrl(commandLine);
    if (protocolUrl) {
      void openProtocolUrl(protocolUrl);
      return;
    }

    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      mainWindow.show();
    }
  });
}

app.on("open-url", (event, url) => {
  event.preventDefault();
  void openProtocolUrl(url);
});

app.on("before-quit", () => {
  isQuitting = true;
  nitroProcess?.kill();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", async () => {
  if (BrowserWindow.getAllWindows().length) return;
  await createMainWindow();
});

app
  .whenReady()
  .then(async () => {
    await createMainWindow();
  })
  .catch((error) => {
    console.error(error);
    dialog.showErrorBox("Skarp could not start", error instanceof Error ? error.message : String(error));
    app.quit();
  });
