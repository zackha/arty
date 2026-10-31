import { Resend } from "resend";
import { H3Event } from "h3";
import { marked } from "marked";
import { serverSupabaseServiceRole } from "#supabase/server";
import type { BriefDay, BriefItem, DailyBrief } from "~~/server/lib/brief";

const BASE_FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const BODY_STYLE = `${BASE_FONT}font-size:12px;line-height:1.5;color:#111;-webkit-text-size-adjust:100%;`;
const HEADER_STYLE = `${BASE_FONT}font-size:12px;line-height:1.5;color:#111;`;
const LINK_STYLE = `color:#111;font-weight:600;`;

const ticketLink = (number: number) => {
  const { appUrl } = useRuntimeConfig();
  return `<a href="${appUrl}/ticket/${number}" style="${LINK_STYLE}">ticket#${number}</a>`;
};
let resend: Resend | null = null;

const getMailFrom = () => {
  const { mailFrom } = useRuntimeConfig();
  return `Arty <${mailFrom}>`;
};

const getResend = () => {
  if (resend) return resend;
  const { resendApiKey } = useRuntimeConfig();
  resend = new Resend(resendApiKey);
  return resend;
};

const renderMarkdown = (value?: string | null) => {
  const text = (value ?? "").replace(/^\s+/, "").replace(MENTION_REGEX, "@$2");
  return marked.parse(text, { breaks: true, gfm: true }) as string;
};

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const recipientInfoHtml = (payload: TicketMailRecipients) => {
  const visibleRecipients = [...new Set([...payload.to, ...payload.cc])];
  if (!visibleRecipients.length) return "";
  return `<br>Arty bu e-postayı şu adrese gönderdi: ${visibleRecipients.map(escapeHtml).join(", ")}.`;
};

const noteHtml = (text: string) => `<div style="margin-top:12px;font-size:12px;line-height:1.5;color:#666;">
        —<br>
  ${text}
      </div>`;

const footerHtml = (payload: TicketMailRecipients) =>
  noteHtml(`Bu bildirimi, talep size atandığı, sorumlusu olduğunuz takımın bir üyesine atandığı veya bu üyelerden biri tarafından oluşturulduğu için alıyorsunuz.
  ${recipientInfoHtml(payload)}`);

const mentionFooterHtml = (payload: TicketMailRecipients) =>
  noteHtml(`Bu bildirimi, bu talep içinde sizden bahsedildiği için alıyorsunuz.
  ${recipientInfoHtml(payload)}`);

const headerHtml = (avatarUrl: string | null, fullName: string, action: string, number: number) =>
  avatarUrl
    ? `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${HEADER_STYLE}">
        <tr>
          <td valign="middle" style="${HEADER_STYLE}">
            <img src="${avatarUrl}" width="20" height="20" alt="" style="display:block;border-radius:50%;border:0;" />
          </td>
          <td width="6"></td>
          <td valign="middle" style="${HEADER_STYLE}">
            <strong style="font-weight:600;">${fullName}</strong>
            ${action}
            ${ticketLink(number)}
          </td>
        </tr>
      </table>`
    : `<div style="${HEADER_STYLE}">
        <strong style="font-weight:600;">${fullName}</strong>
        ${action}
        ${ticketLink(number)}
      </div>`;

export const sendTicketAssignedEmail = (event: H3Event, payload: TicketMailPayload) => {
  const fullName = `${payload.firstName} ${payload.lastName}`;
  const description = renderMarkdown(payload.ticket.description);
  const avatarUrl = payload.avatarPath ? serverSupabaseServiceRole(event).storage.from("user-avatars").getPublicUrl(payload.avatarPath).data.publicUrl : null;

  return getResend().emails.send({
    from: getMailFrom(),
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `${payload.ticket.title} #${payload.ticket.number}`,
    html: `<div style="${BODY_STYLE}">
      ${headerHtml(avatarUrl, fullName, "bir talep oluşturdu", payload.ticket.number)}
      <div style="margin-top:12px;word-break:break-word;">${description}</div>
      ${footerHtml(payload)}
    </div>`,
  });
};

const sendWithComment = (event: H3Event, payload: TicketCommentMailPayload, action: string, footer = footerHtml(payload)) => {
  const fullName = `${payload.firstName} ${payload.lastName}`;
  const content = renderMarkdown(payload.comment);
  const avatarUrl = payload.avatarPath ? serverSupabaseServiceRole(event).storage.from("user-avatars").getPublicUrl(payload.avatarPath).data.publicUrl : null;
  return getResend().emails.send({
    from: getMailFrom(),
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${payload.ticket.title} #${payload.ticket.number}`,
    html: `<div style="${BODY_STYLE}">
      ${headerHtml(avatarUrl, fullName, action, payload.ticket.number)}
      <div style="margin-top:12px;word-break:break-word;">${content}</div>
      ${footer}
    </div>`,
  });
};

export const sendTicketCommentEmail = (event: H3Event, payload: TicketCommentMailPayload) => sendWithComment(event, payload, "bu talebe yorum yaptı");

export const sendTicketMentionEmail = (event: H3Event, payload: TicketCommentMailPayload) => sendWithComment(event, payload, "seni mention etti", mentionFooterHtml(payload));

export const sendTicketStatusUpdatedEmail = (payload: TicketStatusUpdatedMailPayload) => {
  return getResend().emails.send({
    from: getMailFrom(),
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${payload.ticket.title} #${payload.ticket.number}`,
    html: `<div style="${BODY_STYLE}">
      ${ticketLink(payload.ticket.number)} Talep durumu <strong>${TICKET_STATUS_LABELS[payload.statusTo] ?? payload.statusTo}</strong> olarak güncellendi.
      ${footerHtml(payload)}
    </div>`,
  });
};

export const sendTicketPriorityUpdatedEmail = (payload: TicketPriorityUpdatedMailPayload) => {
  return getResend().emails.send({
    from: getMailFrom(),
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${payload.ticket.title} #${payload.ticket.number}`,
    html: `<div style="${BODY_STYLE}">
      ${ticketLink(payload.ticket.number)} Talep önceliği <strong>${TICKET_PRIORITY_LABELS[payload.priorityTo] ?? payload.priorityTo}</strong> olarak güncellendi.
      ${footerHtml(payload)}
    </div>`,
  });
};

export const sendTicketAssigneeUpdatedEmail = (payload: TicketAssigneeUpdatedMailPayload) => {
  const assigneeFrom = payload.assigneeFromName ? `<strong>${payload.assigneeFromName}</strong>` : "atanmamış bir kullanıcı";
  const assigneeTo = payload.assigneeToName ? `<strong>${payload.assigneeToName}</strong>` : "başka bir kullanıcı";

  return getResend().emails.send({
    from: getMailFrom(),
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${payload.ticket.title} #${payload.ticket.number}`,
    html: `<div style="${BODY_STYLE}">
      ${ticketLink(payload.ticket.number)} Talep sorumlusu ${assigneeFrom} kullanıcısından ${assigneeTo} kullanıcısına güncellendi.
      ${footerHtml(payload)}
    </div>`,
  });
};

// As in the brief itself: a group shows its first rows, and "more" isn't worth it for hiding a single one
const BRIEF_FIRST_ROWS = 4;
const BRIEF_MUTED = "color:#666;";

const briefGroup = (title: string, rows: string[]) => {
  if (!rows.length) return "";
  const shown = rows.length > BRIEF_FIRST_ROWS + 1 ? rows.slice(0, BRIEF_FIRST_ROWS) : rows;
  const items = shown.map((row) => `<li style="margin:3px 0;">${row}</li>`).join("");
  const more = rows.length > shown.length ? `<li style="margin:3px 0;${BRIEF_MUTED}">ve ${rows.length - shown.length} tane daha</li>` : "";
  return `<div style="margin-top:12px;font-weight:600;">${title}</div>
      <ul style="margin:4px 0 0;padding:0 0 0 16px;">${items}${more}</ul>`;
};

const briefWait = (item: BriefItem, today: string) => (item.due === today ? "Bugün" : briefDuration(daysSince(item.waiting_since, today)));

const briefDay = (day: BriefDay, today: string) => {
  if (day.date === today) return "Bugün";
  const at = new Date(`${day.date ?? `${day.month}-01`}T12:00:00Z`);
  if (!day.date) return `${at.toLocaleDateString("tr-TR", { month: "long", timeZone: "UTC" })} içi`;
  return at.toLocaleDateString("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });
};

// The daily brief's morning email (server/tasks/brief/email.ts). Its links only open Arty.
export const sendDailyBriefEmail = ({ to, today, brief, nameOf }: { to: string; today: string; brief: DailyBrief; nameOf: (id: string) => string }) => {
  const { appUrl } = useRuntimeConfig();
  const heading = `Bugün sizden ${brief.expected.length} şey bekleniyor`;
  const row = (item: BriefItem, holder?: string | null) =>
    `${ticketLink(item.number)} ${escapeHtml(item.title)}${holder ? ` · ${escapeHtml(holder)}` : ""} <span style="${BRIEF_MUTED}">(${briefWait(item, today)})</span>`;

  return getResend().emails.send({
    from: getMailFrom(),
    to: [to],
    subject: heading,
    html: `<div style="${BODY_STYLE}">
      <strong style="font-weight:600;">${heading}.</strong>
      ${briefGroup(
        "Sizden bekleniyor",
        brief.expected.map((item) => row(item)),
      )}
      ${briefGroup(
        "Takılan işler",
        brief.stuck.map((item) => row(item, item.holder.user_id ? nameOf(item.holder.user_id) : item.holder.outsider)),
      )}
      ${briefGroup(
        "Takvim",
        brief.calendar.flatMap((day) =>
          day.items.map(
            (item) =>
              `${briefDay(day, today)}: ${ticketLink(item.number)} ${escapeHtml(item.label)}${item.amount ? `, ${escapeHtml(item.amount)}` : ""}${item.disputed ? ` <span style="${BRIEF_MUTED}">(belirsiz)</span>` : ""}`,
          ),
        ),
      )}
      <div style="margin-top:12px;"><a href="${appUrl}/?brief" style="${LINK_STYLE}">Günlük özeti Arty'de aç</a></div>
      ${noteHtml("Bu e-postayı, hafta içi sizden bekleyen iş olduğunda alıyorsunuz. Ayarlar &gt; Bildirimler'den kapatabilirsiniz.")}
    </div>`,
  });
};
