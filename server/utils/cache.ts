import type { H3Event } from "h3";
import { getRequestHeader } from "h3";
import { mustUid } from "~~/server/lib/app";

/**
 * Returns a clean cache key for a user.
 * UUID dashes are removed so the key is consistent regardless of
 * whether the underlying cache driver escapes special characters.
 */
export const uidCacheKey = async (event: H3Event): Promise<string> => (await mustUid(event)).replace(/-/g, "");

/**
 * Nitro cache option — returns true when the client sends X-Invalidate-Cache: 1.
 * Nitro skips reading from KV, calls the handler, and writes the fresh result back to KV.
 */
export const shouldInvalidateCache = (event: H3Event): boolean => getRequestHeader(event, "X-Invalidate-Cache") === "1";
