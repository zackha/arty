import { readBody } from "h3";
import { admin, bad, mustUid } from "~~/server/lib/app";

const emailExists = defineCachedFunction(
  async (event, email: string) => {
    const a = admin(event);
    let page = 1;

    while (true) {
      const { data, error } = await a.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw bad(400, error.message);

      const users = data?.users ?? [];
      if (users.some((user) => user.email?.trim().toLowerCase() === email)) return true;
      if (users.length < 1000) return false;

      page += 1;
    }
  },
  {
    maxAge: 30,
    swr: true,
    name: "email-exists",
    getKey: (_event, email) => email,
  },
);

export default defineEventHandler(async (event) => {
  await mustUid(event);

  const email = `${(await readBody(event))?.email ?? ""}`.trim().toLowerCase();
  if (!email) throw bad(400, "Email required");

  return { exists: await emailExists(event, email) };
});
