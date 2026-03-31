const { spawn } = require("node:child_process");
const path = require("node:path");

const cwd = path.resolve(__dirname, "..");
const devUrl = process.env.ELECTRON_START_URL || "http://127.0.0.1:3000";
const electronBinary = require("electron");
const pnpmBinary = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

let electronProcess = null;
let nuxtProcess = null;
let shuttingDown = false;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForUrl(baseUrl, timeoutMs = 30000) {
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
  nuxtProcess = spawn(pnpmBinary, ["exec", "nuxt", "dev", "--host", "127.0.0.1", "--port", "3000"], {
    cwd,
    env: process.env,
    stdio: "inherit",
  });

  nuxtProcess.once("exit", (code) => {
    if (!shuttingDown) shutdown(code ?? 1);
  });

  await waitForUrl(devUrl);

  electronProcess = spawn(electronBinary, ["."], {
    cwd,
    env: {
      ...process.env,
      ELECTRON_START_URL: devUrl,
    },
    stdio: "inherit",
  });

  electronProcess.once("exit", (code) => shutdown(code ?? 0));
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

run().catch((error) => {
  console.error(error);
  shutdown(1);
});
