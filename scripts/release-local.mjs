import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run, uploadReleaseAssets } from "./release-api.mjs";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const packageJsonPath = join(rootDir, "package.json");

const readVersion = () => JSON.parse(readFileSync(packageJsonPath, "utf8")).version;
const version = readVersion();
const tag = `v${version}`;

rmSync(join(rootDir, "dist-electron"), { recursive: true, force: true });

run("pnpm", ["build"]);
run("pnpm", ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never", "--mac", "dmg", "--arm64"]);
run("pnpm", ["exec", "electron-builder", "--config", "electron-builder.config.cjs", "--publish", "never", "--win", "nsis", "--x64"]);

run("git", ["add", "-A"]);
run("git", ["commit", "-m", `release: ${tag}`]);
run("git", ["tag", tag]);
run("git", ["push", "--follow-tags"]);

await uploadReleaseAssets({
  tag,
  name: tag,
  prerelease: version.includes("-"),
});
