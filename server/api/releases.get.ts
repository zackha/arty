export default defineEventHandler(() => {
  const { githubRepo, githubToken } = useRuntimeConfig();

  return $fetch<GitHubRelease[]>(`https://api.github.com/repos/${githubRepo}/releases`, {
    headers: {
      Authorization: `Bearer ${githubToken}`,
      Accept: "application/vnd.github+json",
    },
    query: {
      per_page: 20,
    },
  }).catch(() => []);
});
