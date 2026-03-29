const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");

const cwd = path.resolve(__dirname, "..");
const devUrl = process.env.ELECTRON_START_URL || "http://127.0.0.1:3000";
const pnpmBin = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const electronBin = require("electron");

let nuxtProcess = null;
let electronProcess = null;
let shuttingDown = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function requestStatus(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, (response) => {
      response.resume();
      resolve(response.statusCode ?? 500);
    });

    request.on("error", reject);
  });
}

async function waitForUrl(url, timeoutMs = 30000) {
  const startedAt = Date.now();
  let lastError = null;

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const statusCode = await requestStatus(url);
      if (statusCode < 500) return;
    } catch (error) {
      lastError = error;
    }

    await sleep(250);
  }

  throw lastError ?? new Error(`Timed out while waiting for ${url}`);
}

function stopProcess(child) {
  if (!child || child.killed) return;
  child.kill();
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  stopProcess(electronProcess);
  stopProcess(nuxtProcess);
  process.exit(code);
}

async function run() {
  nuxtProcess = spawn(pnpmBin, ["exec", "nuxt", "dev", "--host", "127.0.0.1", "--port", "3000"], {
    cwd,
    env: process.env,
    stdio: "inherit",
  });

  nuxtProcess.on("exit", (code) => {
    if (shuttingDown) return;
    shutdown(code ?? 1);
  });

  await waitForUrl(`${devUrl}/login`);

  electronProcess = spawn(electronBin, ["."], {
    cwd,
    env: {
      ...process.env,
      ELECTRON_START_URL: devUrl,
    },
    stdio: "inherit",
  });

  electronProcess.on("exit", (code) => shutdown(code ?? 0));
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

run().catch((error) => {
  console.error(error);
  shutdown(1);
});
