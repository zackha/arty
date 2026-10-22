import type { H3Event } from "h3";
import { serverSupabaseClient } from "#supabase/server";
import { bad } from "~~/server/lib/app";
import { addSignedStorageUrls } from "~~/server/lib/storage";

export async function assertTicketAccess(event: H3Event, ticketId: string) {
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("can_access_ticket", { p_ticket_id: ticketId });

  if (error) throw bad(400, error.message);
  if (!data) throw bad(403, "Forbidden");
}

export function assertTicketAttachmentPaths(orgId: string, ticketId: string, attachments: AttachmentUpload[] = [], commentId?: string) {
  if (
    attachments.some((attachment) => {
      const parts = attachment.path?.split("/") ?? [];
      return commentId
        ? parts.length !== 5 || parts[0] !== orgId || parts[1] !== ticketId || parts[2] !== "comments" || parts[3] !== commentId || !parts[4]
        : parts.length !== 3 || parts[0] !== orgId || parts[1] !== ticketId || !parts[2];
    })
  ) {
    throw bad(400, "Invalid ticket attachment path");
  }
}

export async function addSignedTicketAttachmentUrls<T extends { path?: string | null }>(supa: any, attachments: T[] = []): Promise<Array<T & { url: string | null }>> {
  return addSignedStorageUrls(supa.storage, "ticket-attachments", attachments);
}

export function parseMentionIds(text: string | null | undefined): string[] {
  if (!text) return [];
  const matches = [...text.matchAll(MENTION_REGEX)];
  return [...new Set(matches.map((m) => m[1]!))];
}

export async function syncDescriptionMentions(supaService: any, orgId: string, ticketId: string, description: string | null | undefined): Promise<string[]> {
  const mentionIds = parseMentionIds(description);

  const { error: delErr } = await supaService.from("ticket_mentions").delete().eq("ticket_id", ticketId).is("comment_id", null);
  if (delErr) throw bad(400, delErr.message);

  if (!mentionIds.length) return [];

  const { error: insErr } = await supaService.from("ticket_mentions").insert(mentionIds.map((userId) => ({ org_id: orgId, ticket_id: ticketId, user_id: userId })));
  if (insErr) throw bad(400, insErr.message);

  return mentionIds;
}

export async function insertCommentMentions(supaService: any, orgId: string, ticketId: string, commentId: string, body: string): Promise<string[]> {
  const mentionIds = parseMentionIds(body);
  if (!mentionIds.length) return [];

  const { error } = await supaService.from("ticket_mentions").insert(mentionIds.map((userId) => ({ org_id: orgId, ticket_id: ticketId, user_id: userId, comment_id: commentId })));
  if (error) throw bad(400, error.message);

  return mentionIds;
}
