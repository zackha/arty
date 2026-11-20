import { bad } from "~~/server/lib/app";

export async function removeStoragePaths(storage: any, bucket: string, paths: Array<string | null | undefined>) {
  const list = [...new Set(paths.filter((path): path is string => Boolean(path)))];
  if (!list.length) return;

  for (let index = 0; index < list.length; index += 100) {
    const chunk = list.slice(index, index + 100);
    const { error } = await storage.from(bucket).remove(chunk);
    if (error) throw bad(400, error.message);
  }
}

export async function addSignedStorageUrls<T extends { path?: string | null }>(storage: any, bucket: string, attachments: T[] = [], expiresIn = SIGNED_URL_TTL) {
  const paths = attachments.map((attachment) => attachment.path).filter((path): path is string => Boolean(path));
  if (!paths.length) return attachments.map((attachment) => ({ ...attachment, url: null }));

  const { data, error } = await storage.from(bucket).createSignedUrls(paths, expiresIn);
  if (error) throw bad(400, error.message);

  const urlByPath: Record<string, string | null> = {};
  for (const row of (data ?? []) as Array<{ path: string; signedUrl?: string | null }>) {
    urlByPath[row.path] = row.signedUrl ?? null;
  }

  return attachments.map((attachment) => ({
    ...attachment,
    url: attachment.path ? (urlByPath[attachment.path] ?? null) : null,
  }));
}
