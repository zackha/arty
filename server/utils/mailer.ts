import { Resend } from "resend";

type TicketMailPayload = {
  to: string;
  firstName: string;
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

export const sendTicketAssignedEmail = (payload: TicketMailPayload) => {
  return resend.emails.send({
    from: process.env.MAIL_FROM!,
    to: payload.to,
    subject: `${payload.ticket.title}`,
    html: `
    <img src="${payload.avatarPath}" />
    <div>${payload.firstName}</div>
    <div>${payload.ticket.title}</div>
    <div>${payload.ticket.description}</div>
    <div>${payload.ticket.priority}</div>
    <div>${payload.ticket.status}</div>
    <a href="${process.env.APP_URL}/?ticket=${payload.ticket.id}"></a>`,
  });
};
