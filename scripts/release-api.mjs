import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const distDir = join(rootDir, "dist-electron");
const envPath = join(rootDir, ".env");

const setEnvIfMissing = (key, value) => {
  if (!value || process.env[key]) return;
  process.env[key] = value;
};

export const loadDotEnv = () => {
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

    setEnvIfMissing(key, value);
  }
};

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

export const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
    ...options,
  });

  if (result.status !== 0) process.exit(result.status ?? 1);
};

const parseGitHubRepoFromRemote = () => {
  const remote = spawnSync("git", ["remote", "get-url", "origin"], {
    cwd: rootDir,
    encoding: "utf8",
  });

  if (remote.status !== 0) return null;

  const value = remote.stdout.trim();
  const httpsMatch = value.match(/github\.com[:/](.+?)(?:\.git)?$/i);
  return httpsMatch?.[1] ?? null;
};

export const getGitHubConfig = () => {
  loadDotEnv();

  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO || parseGitHubRepoFromRemote();

  if (!token) fail("GITHUB_TOKEN bulunamadi. .env veya ortam degiskeni gerekli.");
  if (!repo) fail("GITHUB_REPO bulunamadi ve origin remote'dan da cozulmedi.");

  return { token, repo };
};

const githubRequest = async (url, token, init = {}) => {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "skarp-release-script",
      "X-GitHub-Api-Version": "2022-11-28",
      ...init.headers,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub API hatasi (${response.status}): ${text}`);
  }

  return response;
};

export const ensureRelease = async ({ tag, name, prerelease }) => {
  const { token, repo } = getGitHubConfig();

  try {
    const response = await githubRequest(`https://api.github.com/repos/${repo}/releases/tags/${tag}`, token);
    return { release: await response.json(), repo, token };
  } catch {}

  const response = await githubRequest(`https://api.github.com/repos/${repo}/releases`, token, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tag_name: tag,
      name,
      prerelease,
      generate_release_notes: true,
    }),
  });

  return { release: await response.json(), repo, token };
};

export const getReleaseAssets = () => {
  if (!existsSync(distDir)) fail("dist-electron klasoru bulunamadi. Once desktop build al.");

  return readdirSync(distDir)
    .filter((name) => [/\.dmg$/i, /\.dmg\.blockmap$/i, /\.exe$/i, /\.exe\.blockmap$/i, /^latest.*\.yml$/i].some((pattern) => pattern.test(name)))
    .map((name) => join(distDir, name));
};

export const uploadReleaseAssets = async ({ tag, name, prerelease }) => {
  const files = getReleaseAssets();
  if (!files.length) fail("Yuklenecek release asset'i bulunamadi.");

  const { release, repo, token } = await ensureRelease({ tag, name, prerelease });
  const uploadUrlBase = String(release.upload_url).replace(/\{.*$/, "");

  for (const existing of release.assets ?? []) {
    const file = files.find((asset) => basename(asset) === existing.name);
    if (!file) continue;

    await githubRequest(`https://api.github.com/repos/${repo}/releases/assets/${existing.id}`, token, {
      method: "DELETE",
    });
  }

  for (const file of files) {
    const binary = readFileSync(file);
    const uploadUrl = `${uploadUrlBase}?name=${encodeURIComponent(basename(file))}`;

    await githubRequest(uploadUrl, token, {
      method: "POST",
      headers: {
        "Content-Length": String(binary.length),
        "Content-Type": "application/octet-stream",
      },
      body: binary,
    });

    console.log(`Uploaded ${basename(file)}`);
  }
};
