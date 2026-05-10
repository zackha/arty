import { admin, bad, mustManager } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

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

  const { data: chatAttachments, error: chatAttachmentsErr } = await a.from("chat_message_attachments").select("path").eq("org_id", me.org_id);
  if (chatAttachmentsErr) throw bad(400, chatAttachmentsErr.message);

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
    removeStoragePaths(
      a.storage,
      "chat-attachments",
      (chatAttachments ?? []).map((attachment) => attachment.path).filter((path): path is string => Boolean(path)),
    ),
  ]);

  const { error: deleteOrgErr } = await a.from("organizations").delete().eq("id", me.org_id);
  if (deleteOrgErr) throw bad(400, deleteOrgErr.message);

  const authUserIds = [...new Set((users ?? []).map((user) => user.auth_user_id).filter(Boolean))];
  const results = await Promise.all(authUserIds.map((id) => a.auth.admin.deleteUser(id).then((r) => ({ id, error: r.error }))));
  const failedAuthDeletes = results.filter((r) => r.error).map((r) => r.id);

  if (failedAuthDeletes.length) {
    throw bad(500, `Organization deleted but some auth users could not be removed: ${failedAuthDeletes.join(", ")}`);
  }

  return { ok: true };
});
