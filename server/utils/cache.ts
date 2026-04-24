import type { H3Event } from "h3";
import { mustUid } from "~~/server/lib/app";

/**
 * Returns a clean cache key for a user.
 * UUID dashes are removed so the key is consistent regardless of
 * whether the underlying cache driver escapes special characters.
 */
export const uidCacheKey = async (event: H3Event): Promise<string> => (await mustUid(event)).replace(/-/g, "");
