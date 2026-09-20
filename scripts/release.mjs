import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

if (existsSync(join(root, ".env"))) process.loadEnvFile(join(root, ".env"));

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const tag = `v${pkg.version}`;
const prerelease = pkg.version.includes("-");

const run = (cmd, args, { capture = false, ok = false } = {}) => {
  const { status, stdout } = spawnSync(cmd, args, {
    cwd: root,
    encoding: "utf8",
    stdio: capture ? "pipe" : "inherit",
  });
  if (!ok && status !== 0) process.exit(status ?? 1);
  return capture && status === 0 ? stdout.trim() : "";
};

const repo = process.env.NUXT_GITHUB_REPO;
const token = process.env.NUXT_GITHUB_TOKEN;

if (!repo) throw new Error("NUXT_GITHUB_REPO is required.");
if (!token) throw new Error("NUXT_GITHUB_TOKEN is required.");

const previousTag = run("git", ["describe", "--tags", "--abbrev=0"], { capture: true, ok: true });

// Build
const distDir = join(root, "dist-electron");
const builderArgs = ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never"];

rmSync(distDir, { recursive: true, force: true });
process.env.NITRO_PRESET = "node-server";
run("pnpm", ["build"]);
run("pnpm", [...builderArgs, "--mac", "dmg", "--arm64"]);
run("pnpm", [...builderArgs, "--win", "nsis", "--x64"]);

const assets = readdirSync(distDir)
  .filter((f) => /\.(dmg|exe)$/i.test(f))
  .sort()
  .map((f) => join(distDir, f));

if (!assets.length) throw new Error("No release assets found.");

// Publish
run("git", ["add", "-A"]);
run("git", ["commit", "-m", `release: ${tag}`]);
run("git", ["tag", "-a", tag, "-m", tag]);
run("git", ["push", "origin", "HEAD"]);
run("git", ["push", "origin", tag]);

// Create release with changelog and upload assets
const changelogArgs = ["dlx", "changelogithub", "--token", token, "--github", repo, "--to", tag, "--name", tag];

if (previousTag) changelogArgs.push("--from", previousTag);
if (prerelease) changelogArgs.push("--prerelease");
changelogArgs.push("--assets", assets.join(","));

run("pnpm", changelogArgs);
run("git", ["fetch", "--tags", "origin"]);
