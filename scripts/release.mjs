import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const packageJsonPath = join(rootDir, "package.json");
const distDir = join(rootDir, "dist-electron");
const envPath = join(rootDir, ".env");

const readVersion = () => JSON.parse(readFileSync(packageJsonPath, "utf8")).version;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
    ...options,
  });

  if (result.status !== 0) process.exit(result.status ?? 1);
};

const loadDotEnv = () => {
  if (!existsSync(envPath)) return;

  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;

    let [, key, value] = match;
    value = value.trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (!process.env[key] && value) process.env[key] = value;
  }
};

const git = (args) =>
  spawnSync("git", args, {
    cwd: rootDir,
    encoding: "utf8",
  });

const getPreviousTag = () => {
  const result = git(["describe", "--tags", "--abbrev=0"]);
  return result.status === 0 ? result.stdout.trim() || null : null;
};

const getGitHubRepo = () => {
  if (process.env.GITHUB_REPO) return process.env.GITHUB_REPO;

  const remote = git(["remote", "get-url", "origin"]);
  if (remote.status !== 0) return null;

  const match = remote.stdout.trim().match(/github\.com[:/](.+?)(?:\.git)?$/i);
  return match?.[1] ?? null;
};

const getAssets = () => {
  if (!existsSync(distDir)) return [];

  return readdirSync(distDir)
    .filter((name) => [/\.dmg$/i, /\.dmg\.blockmap$/i, /\.exe$/i, /\.exe\.blockmap$/i, /^latest.*\.yml$/i].some((pattern) => pattern.test(name)))
    .map((name) => join(distDir, name));
};

const waitForGitHubTag = async (repo, token, tag) => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const response = await fetch(`https://api.github.com/repos/${repo}/git/ref/tags/${tag}`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "skarp-release-script",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });

    if (response.ok) return;
    await sleep(1000);
  }

  console.error(`GitHub tag gorunur olmadi: ${tag}`);
  process.exit(1);
};

loadDotEnv();

const version = readVersion();
const tag = `v${version}`;
const previousTag = getPreviousTag();
const githubRepo = getGitHubRepo();
const githubToken = process.env.GITHUB_TOKEN;

if (!githubToken) {
  console.error("GITHUB_TOKEN bulunamadi. .env veya ortam degiskeni gerekli.");
  process.exit(1);
}

if (!githubRepo) {
  console.error("GITHUB_REPO bulunamadi ve origin remote'dan da cozulmedi.");
  process.exit(1);
}

rmSync(distDir, { recursive: true, force: true });

run("pnpm", ["build"]);
run("pnpm", ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never", "--mac", "dmg", "--arm64"]);
run("pnpm", ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never", "--win", "nsis", "--x64"]);

run("git", ["add", "-A"]);
run("git", ["commit", "-m", `release: ${tag}`]);
run("git", ["tag", "-a", tag, "-m", tag]);
run("git", ["push", "origin", "HEAD"]);
run("git", ["push", "origin", tag]);
await waitForGitHubTag(githubRepo, githubToken, tag);

const changelogArgs = ["dlx", "changelogithub", "--token", githubToken, "--github", githubRepo, "--release-github", githubRepo, "--to", tag, "--name", tag];

if (previousTag) changelogArgs.push("--from", previousTag);
if (version.includes("-")) changelogArgs.push("--prerelease");

const assets = getAssets();
if (assets.length) changelogArgs.push("--assets", ...assets);

run("pnpm", changelogArgs);
