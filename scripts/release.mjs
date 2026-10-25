import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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

// electron/package.json is what ships (electron-builder's app directory), so it takes the version bumpp just set.
const appPkgPath = join(root, "electron", "package.json");
const appPkg = JSON.parse(readFileSync(appPkgPath, "utf8"));
writeFileSync(appPkgPath, `${JSON.stringify({ ...appPkg, version: pkg.version }, null, 2)}\n`);

// Build: targets come from electron-builder.config.cjs (dmg + zip on macOS, nsis on Windows)
const distDir = join(root, "dist-electron");
const builderArgs = ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never"];

rmSync(distDir, { recursive: true, force: true });
run("pnpm", [...builderArgs, "--mac", "--arm64"]);
run("pnpm", [...builderArgs, "--win", "--x64"]);

const artifacts = readdirSync(distDir).filter((f) => /\.(dmg|zip|exe|blockmap)$/i.test(f));
const manifests = ["latest.yml", "latest-mac.yml"];
if (!artifacts.length || manifests.some((f) => !existsSync(join(distDir, f)))) throw new Error("No release artifacts found.");

// Publish
run("git", ["add", "-A"]);
run("git", ["commit", "-m", `release: ${tag}`]);
run("git", ["tag", "-a", tag, "-m", tag]);
run("git", ["push", "origin", "HEAD"]);
run("git", ["push", "origin", tag]);

// Upload to R2 (downloads.arty.so): installers first, the latest*.yml that apps and /downloads read last,
// so nothing ever points at a file that isn't there yet. Versioned files never change; the manifests must not be cached.
const R2_BUCKET = "arty-downloads";
const upload = (file, cacheControl) =>
  run("pnpm", ["exec", "wrangler", "r2", "object", "put", `${R2_BUCKET}/${file}`, "--file", join(distDir, file), "--cache-control", cacheControl, "--remote"]);

for (const file of artifacts) upload(file, "public, max-age=31536000, immutable");
for (const file of manifests) upload(file, "no-cache");

// Release notes on GitHub, for the changelog page
const changelogArgs = ["dlx", "changelogithub", "--token", token, "--github", repo, "--to", tag, "--name", tag];

if (previousTag) changelogArgs.push("--from", previousTag);
if (prerelease) changelogArgs.push("--prerelease");

run("pnpm", changelogArgs);
run("git", ["fetch", "--tags", "origin"]);
