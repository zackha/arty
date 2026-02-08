import type { H3Event } from "h3";
import { bad, uid } from "~~/server/utils/app";

const CACHE_BASE = "workspace-cache";
const CACHE_GROUP = "workspace";
const CACHE_NAMES = ["me", "org", "orgUsers"] as const;

const escapeKey = (key: string) => String(key).replace(/\W/g, "");

const cacheKey = (name: (typeof CACHE_NAMES)[number], key: string) => {
  return [CACHE_BASE, CACHE_GROUP, name, `${escapeKey(key)}.json`].join(":");
};

const getUserId = async (event: H3Event) => {
  const ctx = event.context as { workspaceUid?: string | null };
  if (ctx.workspaceUid !== undefined) return ctx.workspaceUid;
  const id = await uid(event);
  ctx.workspaceUid = id;
  return id;
};

export const workspaceCacheOptions = (name: (typeof CACHE_NAMES)[number]) => ({
  base: CACHE_BASE,
  group: CACHE_GROUP,
  name,
  maxAge: 60,
  swr: true,
  varies: ["cookie", "authorization"],
  getKey: async (event: H3Event) => (await getUserId(event)) || "guest",
  shouldBypassCache: async (event: H3Event) => !(await getUserId(event)),
});

export const invalidateWorkspaceCacheForUsers = async (userIds: Array<string | null | undefined>) => {
  const ids = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  if (!ids.length) return;

  const storage = useStorage();
  await Promise.all(
    ids.flatMap((id) => CACHE_NAMES.map((name) => storage.removeItem(cacheKey(name, id)))),
  );
};

export const getOrgUserIds = async (adminClient: any, orgId: string) => {
  const { data, error } = await adminClient.from("users").select("auth_user_id").eq("org_id", orgId);
  if (error) throw bad(400, error.message);
  return (data ?? []).map((row: any) => row.auth_user_id).filter(Boolean) as string[];
};
