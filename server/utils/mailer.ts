import { Resend } from "resend";
import { H3Event } from "h3";
import MarkdownIt from "markdown-it";
import { serverSupabaseServiceRole } from "#supabase/server";

const STATUS_LABEL_TR: Record<TicketStatus, string> = { open: "Açık", in_progress: "İşleniyor", resolved: "Tamamlandı", closed: "Kapandı" };
const PRIORITY_LABEL_TR: Record<TicketPriority, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const BASE_FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const BODY_STYLE = `${BASE_FONT}font-size:12px;line-height:1.5;color:#111;-webkit-text-size-adjust:100%;`;
const HEADER_STYLE = `${BASE_FONT}font-size:12px;line-height:1.5;color:#111;`;
const LINK_STYLE = `color:#111;font-weight:600;`;

const ticketLink = (number: number) => `<a href="${process.env.APP_URL}/ticket/${number}" style="${LINK_STYLE}">ticket#${number}</a>`;
const markdown = new MarkdownIt({ breaks: true, linkify: true });
let resend: Resend | null = null;

const getMailFrom = () => {
  if (!process.env.MAIL_FROM) throw new Error("MAIL_FROM is missing");
  return `Skarp <${process.env.MAIL_FROM}>`;
};

const getResend = () => {
  if (resend) return resend;
  if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is missing");

  resend = new Resend(process.env.RESEND_API_KEY);
  return resend;
};

const renderMarkdown = (value?: string | null) => markdown.render((value ?? "").replace(/^\s+/, ""));

const footerHtml = () => `<div style="margin-top:12px;font-size:12px;line-height:1.5;color:#666;">
        —<br>
  Bu bildirimi, talep size atandığı, sorumlusu olduğunuz takımın bir üyesine atandığı veya bu üyelerden biri tarafından oluşturulduğu için alıyorsunuz.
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
      ${footerHtml()}
    </div>`,
  });
};

export const sendTicketCommentEmail = (event: H3Event, payload: TicketCommentMailPayload) => {
  const fullName = `${payload.firstName} ${payload.lastName}`;
  const comment = renderMarkdown(payload.comment);
  const avatarUrl = payload.avatarPath ? serverSupabaseServiceRole(event).storage.from("user-avatars").getPublicUrl(payload.avatarPath).data.publicUrl : null;

  return getResend().emails.send({
    from: getMailFrom(),
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${payload.ticket.title} #${payload.ticket.number}`,
    html: `<div style="${BODY_STYLE}">
      ${headerHtml(avatarUrl, fullName, "bu talebe yorum yaptı", payload.ticket.number)}
      <div style="margin-top:12px;word-break:break-word;">${comment}</div>
      ${footerHtml()}
    </div>`,
  });
};

export const sendTicketStatusUpdatedEmail = (payload: TicketStatusUpdatedMailPayload) => {
  return getResend().emails.send({
    from: getMailFrom(),
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${payload.ticket.title} #${payload.ticket.number}`,
    html: `<div style="${BODY_STYLE}">
      ${ticketLink(payload.ticket.number)} Talep durumu <strong>${STATUS_LABEL_TR[payload.statusTo] ?? payload.statusTo}</strong> olarak güncellendi.
      ${footerHtml()}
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
      ${ticketLink(payload.ticket.number)} Talep önceliği <strong>${PRIORITY_LABEL_TR[payload.priorityTo] ?? payload.priorityTo}</strong> olarak güncellendi.
      ${footerHtml()}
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
      ${footerHtml()}
    </div>`,
  });
};
