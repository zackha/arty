import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

if (existsSync(join(root, ".env"))) process.loadEnvFile(join(root, ".env"));
process.env.GH_TOKEN ||= process.env.GITHUB_TOKEN;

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

const repo = process.env.GITHUB_REPO ?? run("git", ["remote", "get-url", "origin"], { capture: true, ok: true }).match(/github\.com[:/](.+?)(?:\.git)?$/i)?.[1];

if (!repo) throw new Error("Could not resolve GitHub repository.");
if (!process.env.GH_TOKEN) throw new Error("GH_TOKEN or GITHUB_TOKEN is required.");

const previousTag = run("git", ["describe", "--tags", "--abbrev=0"], { capture: true, ok: true });

// Build
const distDir = join(root, "dist-electron");
const builderArgs = ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never"];

rmSync(distDir, { recursive: true, force: true });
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

// Wait for tag to propagate to GitHub API
for (let i = 0; i < 30; i++) {
  if (run("gh", ["api", `repos/${repo}/git/ref/tags/${tag}`], { capture: true, ok: true })) break;
  await new Promise((r) => setTimeout(r, 3_000));
  if (i === 29) throw new Error(`Tag ${tag} not found on GitHub after waiting.`);
}

// Create release with changelog and upload assets
const changelogArgs = ["dlx", "changelogithub", "--token", process.env.GH_TOKEN, "--github", repo, "--to", tag, "--name", tag];

if (previousTag) changelogArgs.push("--from", previousTag);
if (prerelease) changelogArgs.push("--prerelease");
changelogArgs.push("--assets", ...assets);

run("pnpm", changelogArgs);
run("git", ["fetch", "--tags", "origin"]);
