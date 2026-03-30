import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const distDir = join(rootDir, "dist-electron");
const packageJsonPath = join(rootDir, "package.json");
const envPath = join(rootDir, ".env");

if (existsSync(envPath)) process.loadEnvFile(envPath);
process.env.GH_TOKEN ||= process.env.GITHUB_TOKEN;

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    shell: process.platform === "win32",
    stdio: "inherit",
    ...options,
  });

  if (result.status !== 0) process.exit(result.status ?? 1);
  return result.stdout?.trim() ?? "";
};

const text = (command, args) =>
  run(command, args, {
    stdio: "pipe",
  });

const maybeText = (command, args) => {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    shell: process.platform === "win32",
    stdio: "pipe",
  });

  return result.status === 0 ? result.stdout.trim() : "";
};

const repo = process.env.GITHUB_REPO || text("git", ["remote", "get-url", "origin"]).match(/github\.com[:/](.+?)(?:\.git)?$/i)?.[1];
const version = JSON.parse(readFileSync(packageJsonPath, "utf8")).version;
const tag = `v${version}`;
const prerelease = version.includes("-");
const previousTag = maybeText("git", ["describe", "--tags", "--abbrev=0"]);
const assetFiles = () =>
  existsSync(distDir)
    ? readdirSync(distDir)
        .filter((name) => [/\.dmg$/i, /\.dmg\.blockmap$/i, /\.exe$/i, /\.exe\.blockmap$/i, /^latest.*\.yml$/i].some((pattern) => pattern.test(name)))
        .sort()
        .map((name) => join(distDir, name))
    : [];

if (!process.env.GH_TOKEN) throw new Error("GITHUB_TOKEN gerekli.");
if (!repo) throw new Error("GitHub repo bulunamadi.");

const releaseExists =
  spawnSync("gh", ["release", "view", tag, "--repo", repo], {
    cwd: rootDir,
    shell: process.platform === "win32",
    stdio: "ignore",
  }).status === 0;

if (releaseExists) {
  throw new Error(`${tag} zaten GitHub release olarak var.`);
}

rmSync(distDir, { recursive: true, force: true });

run("pnpm", ["build"]);
run("pnpm", ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never", "--mac", "dmg", "--arm64"]);
run("pnpm", ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never", "--win", "nsis", "--x64"]);

const files = assetFiles();
if (!files.length) throw new Error("Release asset bulunamadi.");

run("git", ["add", "-A"]);
run("git", ["commit", "-m", `release: ${tag}`]);

const target = text("git", ["rev-parse", "HEAD"]);

run("git", ["push", "origin", "HEAD"]);

const tempDir = mkdtempSync(join(tmpdir(), "skarp-release-"));
const notesFile = join(tempDir, "CHANGELOG.md");
try {
  const notesArgs = ["api", `repos/${repo}/releases/generate-notes`, "-f", `tag_name=${tag}`, "-f", `target_commitish=${target}`, "--jq", ".body"];

  if (previousTag) {
    notesArgs.push("-f", `previous_tag_name=${previousTag}`);
  }

  writeFileSync(notesFile, `${text("gh", notesArgs)}\n`);

  const releaseArgs = ["release", "create", tag, ...files, "--repo", repo, "--target", target, "--title", tag, "--notes-file", notesFile];

  if (prerelease) {
    releaseArgs.push("--prerelease");
  }

  run("gh", releaseArgs);
  run("git", ["fetch", "--tags", "origin"]);
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
