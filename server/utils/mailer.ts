import { Resend } from "resend";
import { H3Event } from "h3";
import { marked } from "marked";
import { serverSupabaseServiceRole } from "#supabase/server";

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

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const recipientInfoHtml = (payload: TicketMailRecipients) => {
  const visibleRecipients = [...new Set([...payload.to, ...payload.cc])];
  if (!visibleRecipients.length) return "";
  return `<br>Arty bu e-postayı şu adrese gönderdi: ${visibleRecipients.map(escapeHtml).join(", ")}.`;
};

const footerHtml = (payload: TicketMailRecipients) => `<div style="margin-top:12px;font-size:12px;line-height:1.5;color:#666;">
        —<br>
  Bu bildirimi, talep size atandığı, sorumlusu olduğunuz takımın bir üyesine atandığı veya bu üyelerden biri tarafından oluşturulduğu için alıyorsunuz.
  ${recipientInfoHtml(payload)}
      </div>`;

const mentionFooterHtml = (payload: TicketMailRecipients) => `<div style="margin-top:12px;font-size:12px;line-height:1.5;color:#666;">
        —<br>
  Bu bildirimi, bu talep içinde sizden bahsedildiği için alıyorsunuz.
  ${recipientInfoHtml(payload)}
      </div>`;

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
