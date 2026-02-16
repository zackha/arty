import { Resend } from "resend";
import { H3Event } from "h3";
import { serverSupabaseServiceRole } from "#supabase/server";

type TicketMailPayload = {
  to: string[];
  cc: string[];
  bcc: string[];
  firstName: string;
  lastName: string;
  avatarPath: string | null;
  ticket: {
    id: string;
    number: number;
    title: string;
    description: string | null;
    priority: string;
    status: string;
  };
};

type TicketCommentMailPayload = TicketMailPayload & {
  comment: string;
};

type TicketStatusUpdatedMailPayload = TicketMailPayload & {
  statusFrom: string;
  statusTo: string;
};

type TicketPriorityUpdatedMailPayload = TicketMailPayload & {
  priorityFrom: string;
  priorityTo: string;
};

const resend = new Resend(process.env.RESEND_API_KEY!);

export const sendTicketAssignedEmail = (event: H3Event, payload: TicketMailPayload) => {
  const ticketUrl = `${process.env.APP_URL}/?ticket=${payload.ticket.id}`;
  const fullName = `${payload.firstName} ${payload.lastName}`;
  const title = `${payload.ticket.title} #${payload.ticket.number}`;
  const description = (payload.ticket.description ?? "").replace(/^\s+/, "");

  const avatarUrl = payload.avatarPath ? serverSupabaseServiceRole(event).storage.from("user-avatars").getPublicUrl(payload.avatarPath).data.publicUrl : null;

  const baseFont = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

  const headerStyle = `${baseFont}font-size:14px;line-height:1.5;color:#111;`;
  const bodyStyle = `${baseFont}font-size:14px;line-height:1.5;color:#111;-webkit-text-size-adjust:100%;`;

  const linkStyle = "color:#0969da;text-decoration:none;";

  const assignmentHeaderHtml = avatarUrl
    ? `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${headerStyle}">
        <tr>
          <td valign="middle" style="${headerStyle}">
            <img src="${avatarUrl}" width="20" height="20" alt="" style="display:block;border-radius:50%;border:0;" />
          </td>
          <td width="6"></td>
          <td valign="middle" style="${headerStyle}">
            <strong style="font-weight:600;">${fullName}</strong>
            size bir talep atadı
            <a href="${ticketUrl}" style="${linkStyle}">(ticket#${payload.ticket.number})</a>
          </td>
        </tr>
      </table>`
    : `<div style="${headerStyle}">
        <strong style="font-weight:600;">${fullName}</strong>
        size bir talep atadı
        <a href="${ticketUrl}" style="${linkStyle}">(ticket#${payload.ticket.number})</a>
      </div>`;

  return resend.emails.send({
    from: `${fullName} <${process.env.MAIL_FROM!}>`,
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: title,
    html: `<div style="${bodyStyle}">
      ${assignmentHeaderHtml}

      <div style="margin-top:12px;white-space:pre-line;word-break:break-word;">${description}</div>

      <div style="margin-top:12px;font-size:12px;line-height:1.5;color:#666;">
        —<br>
        Bu e-postayı <a href="${ticketUrl}" style="${linkStyle}">Raysdesk</a> üzerinden görüntüleyebilirsiniz.<br>
        Bu bildirimi, bu talebe atandığınız için alıyorsunuz.
      </div>
    </div>`,
  });
};

export const sendTicketCommentEmail = (event: H3Event, payload: TicketCommentMailPayload) => {
  const ticketUrl = `${process.env.APP_URL}/?ticket=${payload.ticket.id}`;
  const fullName = `${payload.firstName} ${payload.lastName}`;
  const title = `${payload.ticket.title} #${payload.ticket.number}`;
  const comment = payload.comment.replace(/^\s+/, "");

  const avatarUrl = payload.avatarPath ? serverSupabaseServiceRole(event).storage.from("user-avatars").getPublicUrl(payload.avatarPath).data.publicUrl : null;

  const baseFont = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

  const headerStyle = `${baseFont}font-size:14px;line-height:1.5;color:#111;`;
  const bodyStyle = `${baseFont}font-size:14px;line-height:1.5;color:#111;-webkit-text-size-adjust:100%;`;

  const linkStyle = "color:#0969da;text-decoration:none;";

  const commentHeaderHtml = avatarUrl
    ? `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${headerStyle}">
        <tr>
          <td valign="middle" style="${headerStyle}">
            <img src="${avatarUrl}" width="20" height="20" alt="" style="display:block;border-radius:50%;border:0;" />
          </td>
          <td width="6"></td>
          <td valign="middle" style="${headerStyle}">
            <strong style="font-weight:600;">${fullName}</strong>
            bu talebe yorum yaptı
            <a href="${ticketUrl}" style="${linkStyle}">(ticket#${payload.ticket.number})</a>
          </td>
        </tr>
      </table>`
    : `<div style="${headerStyle}">
        <strong style="font-weight:600;">${fullName}</strong>
        bu talebe yorum yaptı
        <a href="${ticketUrl}" style="${linkStyle}">(ticket#${payload.ticket.number})</a>
      </div>`;

  return resend.emails.send({
    from: `${fullName} <${process.env.MAIL_FROM!}>`,
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${title}`,
    html: `<div style="${bodyStyle}">
      ${commentHeaderHtml}

      <div style="margin-top:12px;white-space:pre-line;word-break:break-word;">${comment}</div>

      <div style="margin-top:12px;font-size:12px;line-height:1.5;color:#666;">
        —<br>
        Bu e-postayı <a href="${ticketUrl}" style="${linkStyle}">Raysdesk</a> üzerinden görüntüleyebilirsiniz.<br>
        Bu bildirimi, size atanmış bu talebe yorum yapıldığı için alıyorsunuz.
      </div>
    </div>`,
  });
};

export const sendTicketStatusUpdatedEmail = (event: H3Event, payload: TicketStatusUpdatedMailPayload) => {
  const ticketUrl = `${process.env.APP_URL}/?ticket=${payload.ticket.id}`;
  const fullName = `${payload.firstName} ${payload.lastName}`;
  const title = `${payload.ticket.title} #${payload.ticket.number}`;
  const update = `Durum: ${payload.statusFrom} -> ${payload.statusTo}`;

  const avatarUrl = payload.avatarPath ? serverSupabaseServiceRole(event).storage.from("user-avatars").getPublicUrl(payload.avatarPath).data.publicUrl : null;

  const baseFont = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  const headerStyle = `${baseFont}font-size:14px;line-height:1.5;color:#111;`;
  const bodyStyle = `${baseFont}font-size:14px;line-height:1.5;color:#111;-webkit-text-size-adjust:100%;`;
  const linkStyle = "color:#0969da;text-decoration:none;";

  const updateHeaderHtml = avatarUrl
    ? `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${headerStyle}">
        <tr>
          <td valign="middle" style="${headerStyle}">
            <img src="${avatarUrl}" width="20" height="20" alt="" style="display:block;border-radius:50%;border:0;" />
          </td>
          <td width="6"></td>
          <td valign="middle" style="${headerStyle}">
            <strong style="font-weight:600;">${fullName}</strong>
            bu talebi güncelledi
            <a href="${ticketUrl}" style="${linkStyle}">(ticket#${payload.ticket.number})</a>
          </td>
        </tr>
      </table>`
    : `<div style="${headerStyle}">
        <strong style="font-weight:600;">${fullName}</strong>
        bu talebi güncelledi
        <a href="${ticketUrl}" style="${linkStyle}">(ticket#${payload.ticket.number})</a>
      </div>`;

  return resend.emails.send({
    from: `${fullName} <${process.env.MAIL_FROM!}>`,
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${title}`,
    html: `<div style="${bodyStyle}">
      ${updateHeaderHtml}

      <div style="margin-top:12px;white-space:pre-line;word-break:break-word;">${update}</div>

      <div style="margin-top:12px;font-size:12px;line-height:1.5;color:#666;">
        —<br>
        Bu e-postayı <a href="${ticketUrl}" style="${linkStyle}">Raysdesk</a> üzerinden görüntüleyebilirsiniz.<br>
        Bu bildirimi, size atanmış bu talebin durumu veya önceliği güncellendiği için alıyorsunuz.
      </div>
    </div>`,
  });
};

export const sendTicketPriorityUpdatedEmail = (event: H3Event, payload: TicketPriorityUpdatedMailPayload) => {
  const ticketUrl = `${process.env.APP_URL}/?ticket=${payload.ticket.id}`;
  const fullName = `${payload.firstName} ${payload.lastName}`;
  const title = `${payload.ticket.title} #${payload.ticket.number}`;
  const update = `Öncelik: ${payload.priorityFrom} -> ${payload.priorityTo}`;

  const avatarUrl = payload.avatarPath ? serverSupabaseServiceRole(event).storage.from("user-avatars").getPublicUrl(payload.avatarPath).data.publicUrl : null;

  const baseFont = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  const headerStyle = `${baseFont}font-size:14px;line-height:1.5;color:#111;`;
  const bodyStyle = `${baseFont}font-size:14px;line-height:1.5;color:#111;-webkit-text-size-adjust:100%;`;
  const linkStyle = "color:#0969da;text-decoration:none;";

  const updateHeaderHtml = avatarUrl
    ? `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${headerStyle}">
        <tr>
          <td valign="middle" style="${headerStyle}">
            <img src="${avatarUrl}" width="20" height="20" alt="" style="display:block;border-radius:50%;border:0;" />
          </td>
          <td width="6"></td>
          <td valign="middle" style="${headerStyle}">
            <strong style="font-weight:600;">${fullName}</strong>
            bu talebi güncelledi
            <a href="${ticketUrl}" style="${linkStyle}">(ticket#${payload.ticket.number})</a>
          </td>
        </tr>
      </table>`
    : `<div style="${headerStyle}">
        <strong style="font-weight:600;">${fullName}</strong>
        bu talebi güncelledi
        <a href="${ticketUrl}" style="${linkStyle}">(ticket#${payload.ticket.number})</a>
      </div>`;

  return resend.emails.send({
    from: `${fullName} <${process.env.MAIL_FROM!}>`,
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: `Re: ${title}`,
    html: `<div style="${bodyStyle}">
      ${updateHeaderHtml}

      <div style="margin-top:12px;white-space:pre-line;word-break:break-word;">${update}</div>

      <div style="margin-top:12px;font-size:12px;line-height:1.5;color:#666;">
        —<br>
        Bu e-postayı <a href="${ticketUrl}" style="${linkStyle}">Raysdesk</a> üzerinden görüntüleyebilirsiniz.<br>
        Bu bildirimi, size atanmış bu talebin durumu veya önceliği güncellendiği için alıyorsunuz.
      </div>
    </div>`,
  });
};
