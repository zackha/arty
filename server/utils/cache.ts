import type { H3Event } from "h3";
import { mustUid } from "~~/server/lib/app";

/**
 * Returns a clean cache key for a user.
 * UUID dashes are removed so the key is consistent regardless of
 * whether the underlying cache driver escapes special characters.
 */
export const uidCacheKey = async (event: H3Event): Promise<string> => (await mustUid(event)).replace(/-/g, "");

/**
 * Invalidates one or more user-scoped cached handler entries.
 *
 * Key format used by Nitro for defineCachedEventHandler:
 *   nitro/handlers:<name>:<getKey()>.json
 *
 * @param uid  The user's auth UID (UUID with or without dashes).
 * @param names  One or more cache entry names (the `name` passed to defineCachedEventHandler).
 */
export async function invalidateUserCaches(uid: string, ...names: string[]): Promise<void> {
  const storage = useStorage("cache");
  const key = uid.replace(/-/g, "");
  await Promise.all(names.map((name) => storage.removeItem(`nitro/handlers:${name}:${key}.json`)));
}
