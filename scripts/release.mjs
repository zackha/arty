import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const distDir = join(rootDir, "dist-electron");

if (existsSync(join(rootDir, ".env"))) process.loadEnvFile(join(rootDir, ".env"));
process.env.GH_TOKEN ||= process.env.GITHUB_TOKEN;

const exec = (command, args, { pipe = false, allowFailure = false } = {}) => {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    shell: process.platform === "win32",
    stdio: pipe ? "pipe" : "inherit",
  });

  if (!allowFailure && result.status !== 0) process.exit(result.status ?? 1);
  return result.status === 0 ? result.stdout.trim() : "";
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const repo = process.env.GITHUB_REPO || exec("git", ["remote", "get-url", "origin"], { pipe: true }).match(/github\.com[:/](.+?)(?:\.git)?$/i)?.[1];
const version = JSON.parse(readFileSync(join(rootDir, "package.json"), "utf8")).version;
const tag = `v${version}`;
const previousTag = exec("git", ["describe", "--tags", "--abbrev=0"], { pipe: true, allowFailure: true });
const prerelease = version.includes("-");
const assets = () =>
  existsSync(distDir)
    ? readdirSync(distDir)
        .filter((name) => [/\.dmg$/i, /\.dmg\.blockmap$/i, /\.exe$/i, /\.exe\.blockmap$/i, /^latest.*\.yml$/i].some((pattern) => pattern.test(name)))
        .sort()
        .map((name) => join(distDir, name))
    : [];

if (!process.env.GH_TOKEN) throw new Error("GITHUB_TOKEN gerekli.");
if (!repo) throw new Error("GitHub repo bulunamadi.");

rmSync(distDir, { recursive: true, force: true });

exec("pnpm", ["build"]);
exec("pnpm", ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never", "--mac", "dmg", "--arm64"]);
exec("pnpm", ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never", "--win", "nsis", "--x64"]);

const files = assets();
if (!files.length) throw new Error("Release asset bulunamadi.");

exec("git", ["add", "-A"]);
exec("git", ["commit", "-m", `release: ${tag}`]);
exec("git", ["tag", "-a", tag, "-m", tag]);
exec("git", ["push", "origin", "HEAD"]);
exec("git", ["push", "origin", tag]);

let tagReady = false;
for (let attempt = 0; attempt < 10; attempt += 1) {
  if (exec("gh", ["api", `repos/${repo}/git/ref/tags/${tag}`], { pipe: true, allowFailure: true })) {
    tagReady = true;
    break;
  }
  await sleep(1000);
}

if (!tagReady) throw new Error(`${tag} GitHub'da gorunmuyor.`);

const changelogArgs = ["dlx", "changelogithub", "--token", process.env.GH_TOKEN, "--github", repo, "--release-github", repo, "--to", tag, "--name", tag];

if (previousTag) changelogArgs.push("--from", previousTag);
if (prerelease) changelogArgs.push("--prerelease");
if (files.length) changelogArgs.push("--assets", ...files);

exec("pnpm", changelogArgs);
exec("git", ["fetch", "--tags", "origin"]);
