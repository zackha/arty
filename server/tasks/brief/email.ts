import { taskAdmin } from "~~/server/lib/app";
import { buildDailyBrief, type BriefReading, type BriefTicket } from "~~/server/lib/brief";
import { sendDailyBriefEmail } from "~~/server/utils/mailer";

// People handled per run (every minute); with brief:refresh in the same run this stays within Workers Free's 50
// subrequests: the claim, then the input and the email for each.
const BATCH = 8;
// Everyone is in Turkey for now, which is UTC+3 all year
const UTC_OFFSET_MS = 3 * 3_600_000;
const FROM_MINUTE = 8 * 60 + 30;
// A morning email is of no use later; if sending was down until then, that day's is skipped
const UNTIL_MINUTE = 12 * 60;

export default defineTask({
  meta: { name: "brief:email", description: "Send the daily brief's morning email" },
  async run() {
    if (!useRuntimeConfig().resendApiKey) return { result: "skipped: no Resend key" };

    const local = new Date(Date.now() + UTC_OFFSET_MS);
    const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
    if (local.getUTCDay() === 0 || local.getUTCDay() === 6 || minute < FROM_MINUTE || minute >= UNTIL_MINUTE) return { result: "skipped: outside the morning" };
    const today = local.toISOString().slice(0, 10);

    const a = taskAdmin();
    const { data: people, error } = await a.rpc("claim_brief_emails", { p_today: today, p_limit: BATCH });
    if (error) throw error;

    let sent = 0;
    // One at a time: Resend takes a few sends a second
    for (const person of people ?? []) {
      try {
        const { data, error: inputError } = await a.rpc("brief_email_input", { p_user: person.auth_user_id });
        if (inputError) throw inputError;
        const input = data as unknown as { tickets: BriefTicket[]; readings: BriefReading[]; people: Record<string, string> };
        const brief = buildDailyBrief({ me: person.auth_user_id, today, tickets: input.tickets, readings: input.readings });
        if (!brief.expected.length) continue;
        const { error: sendError } = await sendDailyBriefEmail({ to: person.email, today, brief, nameOf: (id) => input.people[id] ?? "" });
        if (sendError) throw new Error(sendError.message);
        sent++;
      } catch (e) {
        console.error("brief email failed:", person.auth_user_id, e);
        // Back in line for the next run
        await a.from("users").update({ brief_email_sent_on: null }).eq("auth_user_id", person.auth_user_id);
      }
    }
    return { result: `${people?.length ?? 0} people checked, ${sent} emails sent` };
  },
});
