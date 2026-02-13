import { Resend } from "resend";
import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import { CreateTicketSchema } from "~~/server/utils/schemas";
import { makeTicketTitle } from "~~/server/utils/ai";

const resend = new Resend(process.env.RESEND_API_KEY);

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, CreateTicketSchema);
  const a = admin(event);

  const { data: assignee, error: assErr } = await a.from("users").select("auth_user_id, email, first_name").eq("org_id", me.org_id).eq("auth_user_id", b.assignedTo).maybeSingle();

  if (assErr) throw bad(400, assErr.message);
  if (!assignee) throw bad(400, "Assigned user not in your organization");

  const title = await makeTicketTitle(b.description);
  const now = new Date().toISOString();

  const { data: ticket, error: tErr } = await a
    .from("tickets")
    .insert({
      org_id: me.org_id,
      created_by: uid,
      assigned_to: b.assignedTo,
      title,
      description: b.description,
      priority: b.priority ?? "medium",
      status: "open",
      created_at: now,
      updated_at: now,
    })
    .select("id, title, priority, status, assigned_to, description")
    .single();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket?.id) throw bad(400, "Ticket create failed");

  // attachments
  if (b.attachments?.length) {
    const rows = b.attachments.map((f) => ({
      org_id: me.org_id,
      ticket_id: ticket.id,
      uploader_id: uid,
      path: f.path,
      name: f.name,
      size: f.size,
      mime: f.mime ?? null,
    }));

    const { error: attErr } = await a.from("ticket_attachments").insert(rows);
    if (attErr) throw bad(400, attErr.message);
  }

  await a.from("ticket_events").insert({
    org_id: me.org_id,
    ticket_id: ticket.id,
    actor_id: uid,
    type: "created",
    payload: {
      title: ticket.title,
      priority: ticket.priority,
      assignee: ticket.assigned_to,
      statusTo: ticket.status,
      description: ticket.description,
    },
  });

  // ----------------------
  // 📩 RESEND MAIL LOGIC
  // ----------------------

  try {
    if (assignee.email) {
      await resend.emails.send({
        from: process.env.MAIL_FROM as string,
        to: assignee.email,
        subject: `Yeni Talep: ${ticket.title}`,
        html: `
          <div style="margin:0; padding:0; background:#f6f7fb;">
            <div style="max-width:560px; margin:0 auto; padding:28px 16px;">
              
              <!-- Card -->
              <div style="background:#ffffff; border:1px solid #e9ecf2; border-radius:16px; overflow:hidden; box-shadow:0 8px 24px rgba(16,24,40,.08);">
                
                <!-- Header -->
                <div style="padding:20px; border-bottom:1px solid #eef1f6;">
                  <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif; font-size:18px; font-weight:700; color:#111827;">
                    Yeni Talep
                  </div>
                  <div style="margin-top:6px; font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif; font-size:13px; color:#6b7280;">
                    Raysdesk Bildirimi
                  </div>
                </div>          

                <!-- Body -->
                <div style="padding:20px;">
                  
                  <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif; font-size:14px; color:#374151; line-height:1.6;">
                    Merhaba <span style="font-weight:600; color:#111827;">${assignee.first_name ?? ""}</span>,
                    aşağıdaki talep size atandı:
                  </div>          

                  <!-- Ticket Box -->
                  <div style="margin-top:16px; padding:16px; border:1px solid #eef1f6; border-radius:14px; background:#fafbff;">
                    
                    <!-- Title -->
                    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif; font-size:16px; font-weight:700; color:#111827;">
                      ${ticket.title}
                    </div>          

                    <!-- Pills -->
                    <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
                      <span style="display:inline-block; padding:6px 10px; border-radius:999px; background:#111827; color:#ffffff; font-size:12px; font-weight:600;">
                        Öncelik: ${ticket.priority}
                      </span>
                      <span style="display:inline-block; padding:6px 10px; border-radius:999px; background:#eef1f6; color:#111827; font-size:12px; font-weight:600; border:1px solid #e5e7eb;">
                        Durum: ${ticket.status}
                      </span>
                    </div>          

                    <!-- Description -->
                    <div style="margin-top:14px; padding:12px; border-radius:10px; background:#ffffff; border:1px solid #eef1f6;">
                      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif; font-size:13px; color:#4b5563; line-height:1.6;">
                        ${ticket.description}
                      </div>
                    </div>          

                  </div>          

                  <!-- CTA -->
                  <div style="margin-top:20px;">
                    <a href="${process.env.APP_URL}/?ticket=${ticket.id}"
                       style="display:inline-block; background:#111827; color:#ffffff; padding:12px 18px; border-radius:12px; text-decoration:none; font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif; font-size:14px; font-weight:600;">
                      Talebi Görüntüle →
                    </a>
                  </div>          

                  <div style="margin-top:14px; font-size:12px; color:#9ca3af; font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
                    Bu e-posta otomatik olarak gönderildi.
                  </div>          

                </div>
              </div>          

            </div>
          </div>
        `,
      });
    }
  } catch (mailErr) {
    console.error("Mail gönderilemedi:", mailErr);
    // Mail hatası ticket oluşturmayı bozmaz
  }

  return { ok: true, id: ticket.id, title: ticket.title };
});
