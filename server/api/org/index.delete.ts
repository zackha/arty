import { admin, bad, mustManager } from "~~/server/lib/app";

async function removeStoragePaths(storage: ReturnType<typeof admin>["storage"], bucket: string, paths: string[]) {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  if (!uniquePaths.length) return;

  for (let index = 0; index < uniquePaths.length; index += 100) {
    const chunk = uniquePaths.slice(index, index + 100);
    const { error } = await storage.from(bucket).remove(chunk);
    if (error) throw bad(400, error.message);
  }
}

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const a = admin(event);

  const { data: organization, error: organizationErr } = await a.from("organizations").select("id, logo_path").eq("id", me.org_id).maybeSingle();
  if (organizationErr) throw bad(400, organizationErr.message);
  if (!organization) throw bad(404, "Organization not found");

  const { data: users, error: usersErr } = await a.from("users").select("auth_user_id, avatar_path").eq("org_id", me.org_id);
  if (usersErr) throw bad(400, usersErr.message);

  const { data: ticketAttachments, error: ticketAttachmentsErr } = await a.from("ticket_attachments").select("path").eq("org_id", me.org_id);
  if (ticketAttachmentsErr) throw bad(400, ticketAttachmentsErr.message);

  const { data: commentAttachments, error: commentAttachmentsErr } = await a.from("ticket_comment_attachments").select("path").eq("org_id", me.org_id);
  if (commentAttachmentsErr) throw bad(400, commentAttachmentsErr.message);

  await Promise.all([
    removeStoragePaths(a.storage, "org-logos", organization.logo_path ? [organization.logo_path] : []),
    removeStoragePaths(
      a.storage,
      "user-avatars",
      (users ?? []).map((user) => user.avatar_path).filter((path): path is string => Boolean(path)),
    ),
    removeStoragePaths(a.storage, "ticket-attachments", [
      ...(ticketAttachments ?? []).map((attachment) => attachment.path).filter((path): path is string => Boolean(path)),
      ...(commentAttachments ?? []).map((attachment) => attachment.path).filter((path): path is string => Boolean(path)),
    ]),
  ]);

  const { error: deleteOrgErr } = await a.from("organizations").delete().eq("id", me.org_id);
  if (deleteOrgErr) throw bad(400, deleteOrgErr.message);

  const authUserIds = [...new Set((users ?? []).map((user) => user.auth_user_id).filter(Boolean))];
  const failedAuthDeletes: string[] = [];

  for (const authUserId of authUserIds) {
    const { error } = await a.auth.admin.deleteUser(authUserId);
    if (error) failedAuthDeletes.push(authUserId);
  }

  if (failedAuthDeletes.length) {
    throw bad(500, `Organization deleted but some auth users could not be removed: ${failedAuthDeletes.join(", ")}`);
  }

  return { ok: true };
});
