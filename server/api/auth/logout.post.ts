import { mustUid, meLite } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const me = await meLite(event);

  const esc = (s: string) => s.replace(/\W/g, "");
  const storage = useStorage();

  await Promise.all([
    storage.removeItem(`/cache:nitro/handlers:me:${esc(uid)}.json`),
    storage.removeItem(`/cache:nitro/handlers:notes:${esc(uid)}.json`),
    storage.removeItem(`/cache:nitro/handlers:org:${esc(me.org_id)}.json`),
    storage.removeItem(`/cache:nitro/handlers:org-teams:${esc(me.org_id)}.json`),
  ]);

  return { ok: true };
});
