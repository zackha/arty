import { Resend } from "resend";
import { briefMailHtml, briefMailSubject, prioritySide, REASON_MENTION, statusSide, ticketMailHtml, type TicketMail } from "~~/server/lib/mail";
import type { DailyBrief } from "~~/shared/types";

let resend: Resend | null = null;

const getResend = () => {
  if (resend) return resend;
  const { resendApiKey } = useRuntimeConfig();
  resend = new Resend(resendApiKey);
  return resend;
};

const getMailFrom = () => `Arty <${useRuntimeConfig().mailFrom}>`;

// One conversation per ticket: every email, the first too, refers to the same id. The mail provider replaces any
// Message-ID we set, so the first email can't carry it itself.
const threadHeaders = (ticketId: string): Record<string, string> => {
  const id = `<ticket-${ticketId}@${useRuntimeConfig().mailFrom.split("@")[1]}>`;
  return { "In-Reply-To": id, References: id };
};

// Resend reports a refused email in its result rather than by throwing
const sendTicketMail = async (payload: TicketMailPayload, mail: TicketMail) => {
  const { error } = await getResend().emails.send({
    from: getMailFrom(),
    to: payload.to,
    cc: payload.cc,
    subject: `${payload.ticket.title} #${payload.ticket.number}`,
    html: ticketMailHtml(useRuntimeConfig().appUrl, payload.avatarPath ? avatarUrl(useRuntimeConfig().public.supabase.url, payload.avatarPath) : null, payload, mail),
    headers: threadHeaders(payload.ticket.id),
  });
  if (error) console.error("ticket email failed:", payload.ticket.number, error.message);
};

export const sendTicketAssignedEmail = (payload: TicketMailPayload) => sendTicketMail(payload, { action: "bir talep oluşturdu", markdown: payload.ticket.description });

const statusChange = (from: TicketStatus, to: TicketStatus) => ({ label: "Durum", from: statusSide(from), to: statusSide(to) });

// A comment sent with a status ("Yorumla ve kapat") is one email: the change above the comment
export const sendTicketCommentEmail = (payload: TicketCommentMailPayload) =>
  sendTicketMail(payload, {
    action: payload.status ? "yorum yaptı ve durumu güncelledi" : "yorum yaptı",
    markdown: payload.comment,
    change: payload.status && statusChange(payload.status.from, payload.status.to),
  });

export const sendTicketMentionEmail = (payload: TicketCommentMailPayload) =>
  sendTicketMail(payload, {
    action: "sizden bahsetti",
    markdown: payload.comment,
    change: payload.status && statusChange(payload.status.from, payload.status.to),
    reason: REASON_MENTION,
  });

export const sendTicketStatusUpdatedEmail = (payload: TicketStatusUpdatedMailPayload) =>
  sendTicketMail(payload, { action: "durumu güncelledi", change: statusChange(payload.statusFrom, payload.statusTo) });

export const sendTicketPriorityUpdatedEmail = (payload: TicketPriorityUpdatedMailPayload) =>
  sendTicketMail(payload, { action: "önceliği güncelledi", change: { label: "Öncelik", from: prioritySide(payload.priorityFrom), to: prioritySide(payload.priorityTo) } });

export const sendTicketAssigneeUpdatedEmail = (payload: TicketAssigneeUpdatedMailPayload) =>
  sendTicketMail(payload, {
    action: "sorumluyu değiştirdi",
    change: { label: "Sorumlu", from: { text: payload.assigneeFromName ?? "Atanmamış" }, to: { text: payload.assigneeToName ?? "Atanmamış" } },
  });

// The daily brief's morning email (server/tasks/brief/email.ts). Its links only open Arty.
export const sendDailyBriefEmail = ({ to, today, brief, nameOf }: { to: string; today: string; brief: DailyBrief; nameOf: (id: string) => string }) =>
  getResend().emails.send({
    from: getMailFrom(),
    to: [to],
    subject: briefMailSubject(brief),
    html: briefMailHtml(useRuntimeConfig().appUrl, { today, brief, nameOf }),
  });
