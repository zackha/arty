import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const envFile = join(rootDir, ".env");
const packageJsonFile = join(rootDir, "package.json");
const distDir = join(rootDir, "dist-electron");
const publicDownloadsDir = join(rootDir, "public", "downloads");
const desktopBuilderArgs = ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never"];
const releaseTargets = [
  ["--mac", "dmg", "--arm64"],
  ["--win", "nsis", "--x64"],
];

if (existsSync(envFile)) process.loadEnvFile(envFile);
process.env.GH_TOKEN ||= process.env.GITHUB_TOKEN;

const run = (command, args, { allowFailure = false, capture = false } = {}) => {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    stdio: capture ? "pipe" : "inherit",
  });

  if (!allowFailure && result.status !== 0) process.exit(result.status ?? 1);
  return result.status === 0 && typeof result.stdout === "string" ? result.stdout.trim() : "";
};

const ensure = (value, message) => {
  if (!value) throw new Error(message);
  return value;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const resolveRepo = () => {
  if (process.env.GITHUB_REPO) return process.env.GITHUB_REPO;
  const remoteUrl = run("git", ["remote", "get-url", "origin"], { allowFailure: true, capture: true });
  return remoteUrl.match(/github\.com[:/](.+?)(?:\.git)?$/i)?.[1] ?? "";
};

const collectAssets = () =>
  existsSync(distDir)
    ? readdirSync(distDir)
        .filter((name) => [/\.dmg$/i, /\.exe$/i].some((pattern) => pattern.test(name)))
        .sort()
        .map((name) => join(distDir, name))
    : [];

const waitForRemoteTag = async (repo, tag) => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (run("gh", ["api", `repos/${repo}/git/ref/tags/${tag}`], { allowFailure: true, capture: true })) return;
    await sleep(1000);
  }

  throw new Error(`${tag} GitHub'da gorunmuyor.`);
};

const repo = ensure(resolveRepo(), "GitHub repo bulunamadi.");
const version = JSON.parse(readFileSync(packageJsonFile, "utf8")).version;
const tag = `v${version}`;
const previousTag = run("git", ["describe", "--tags", "--abbrev=0"], { allowFailure: true, capture: true });
const prerelease = version.includes("-");

ensure(process.env.GH_TOKEN, "GITHUB_TOKEN gerekli.");

rmSync(distDir, { recursive: true, force: true });

run("pnpm", ["build"]);
for (const targetArgs of releaseTargets) {
  run("pnpm", [...desktopBuilderArgs, ...targetArgs]);
}

const files = collectAssets();
ensure(files.length, "Release asset bulunamadi.");
rmSync(publicDownloadsDir, { recursive: true, force: true });
mkdirSync(publicDownloadsDir, { recursive: true });
for (const file of files) copyFileSync(file, join(publicDownloadsDir, basename(file)));

run("git", ["add", "-A"]);
run("git", ["commit", "-m", `release: ${tag}`]);
run("git", ["tag", "-a", tag, "-m", tag]);
run("git", ["push", "origin", "HEAD"]);
run("git", ["push", "origin", tag]);

await waitForRemoteTag(repo, tag);

const changelogArgs = ["dlx", "changelogithub", "--token", process.env.GH_TOKEN, "--github", repo, "--release-github", repo, "--to", tag, "--name", tag];

if (previousTag) changelogArgs.push("--from", previousTag);
if (prerelease) changelogArgs.push("--prerelease");

run("pnpm", changelogArgs);
run("gh", ["release", "upload", tag, "--repo", repo, "--clobber", ...files]);
run("git", ["fetch", "--tags", "origin"]);
