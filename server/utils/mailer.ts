import { Resend } from "resend";
import { H3Event } from "h3";
import { serverSupabaseServiceRole } from "#supabase/server";

type TicketMailPayload = {
  to: string;
  firstName: string;
  lastName: string;
  avatarPath: string | null;
  ticket: {
    id: string;
    title: string;
    description: string | null;
    priority: string;
    status: string;
  };
};

const resend = new Resend(process.env.RESEND_API_KEY!);

export const sendTicketAssignedEmail = (event: H3Event, payload: TicketMailPayload) => {
  const ticketUrl = `${process.env.APP_URL}/?ticket=${payload.ticket.id}`;
  const fullName = `${payload.firstName} ${payload.lastName}`;
  const description = (payload.ticket.description ?? "").replace(/^\s+/, "");
  const avatarUrl = payload.avatarPath ? serverSupabaseServiceRole(event).storage.from("user-avatars").getPublicUrl(payload.avatarPath).data.publicUrl : null;

  const assignmentHeaderHtml = avatarUrl
    ? `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
        <tr>
          <td valign="middle"><img src="${avatarUrl}" width="20" height="20" alt="" style="display:block;border-radius:50%;border:0;" /></td>
          <td width="6"></td>
          <td valign="middle"><strong>${fullName}</strong> size bir talep atadı <a href="${ticketUrl}" style="color:#0969da;text-decoration:none;">${payload.ticket.title}</a></td>
        </tr>
      </table>`
    : `<div><strong>${fullName}</strong> size bir talep atadı <a href="${ticketUrl}" style="color:#0969da;text-decoration:none;">${payload.ticket.title}</a></div>`;

  return resend.emails.send({
    from: process.env.MAIL_FROM!,
    to: payload.to,
    subject: `${payload.ticket.title}`,
    html: `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111;font-size:14px;line-height:1.5;">
        ${assignmentHeaderHtml}
        <div style="margin-top:12px;white-space:pre-line;word-break:break-word;">${description}</div>
        <div style="margin-top:12px;font-size:12px;color:#666;">
        —<br>
        Bu e-postayı
        <a href="${ticketUrl}" style="color:#0969da;text-decoration:none;">Raysdesk</a>
        üzerinden görüntüleyebilirsiniz.<br>
        Bu bildirimi, bu talebe atandığınız için alıyorsunuz.
        </div>
    </div>

    `,
  });
};
