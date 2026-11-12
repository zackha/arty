// What every email looks like, the app's own and Supabase's (scripts/mail-templates.ts). Tables and inline styles,
// because that is all classic Outlook and Gmail reliably render; the <style> blocks only add dark mode, phone
// spacing and Inter where a client honours them. Only plain imports, so a local script can render these too.
import { Marked } from "marked";
import { AVATAR_COLORS, avatarHue, avatarInitials } from "../../shared/utils/avatar.ts";
import { briefHolder, briefWait } from "../../shared/utils/brief.ts";
import { MENTION_REGEX, TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS, textPreview } from "../../shared/utils/ticket.ts";
import type { TicketMailPayload, TicketPriority, TicketStatus } from "../../shared/types";
import type { BriefDay, BriefItem, DailyBrief } from "../../shared/types";

const FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = "#18181b";
const BODY = "#4f5055";
const MUTED = "#70717a";
const LINE = "#e8e6e1";
const BLUE = "#2b7fff";
const DUE = "#c2410c";

const STATUS_COLORS: Record<TicketStatus, string> = { open: "#16a34a", in_progress: "#f97316", resolved: BLUE, closed: "#9333ea" };
const PRIORITY_COLORS: Record<TicketPriority, string> = { low: "#a1a1aa", medium: "#71717a", high: "#f97316", urgent: "#dc2626" };

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const TABLE = `role="presentation" cellpadding="0" cellspacing="0" border="0"`;
const gap = (height: number) => `<div style="height:${height}px;font-size:0;line-height:${height}px;mso-line-height-rule:exactly;">&nbsp;</div>`;
const rule = `<div class="mail-rule" style="height:1px;background:${LINE};font-size:0;line-height:1px;mso-line-height-rule:exactly;">&nbsp;</div>`;
// A character, not a sized box: Outlook ignores width and height on inline elements
const mark = (color: string) => `<span style="color:${color};font-size:10px;">&#9632;</span>&nbsp;`;
const small = (html: string) => `<p class="mail-muted" style="margin:0;font-size:13px;line-height:20px;color:${MUTED};">${html}</p>`;
const smallLink = (text: string, href: string) => `<a class="mail-muted" href="${escapeHtml(href)}" style="color:${MUTED};text-decoration:underline;">${escapeHtml(text)}</a>`;

const title = (text: string) =>
  `<h1 class="mail-ink mail-title" style="margin:0;font-size:28px;line-height:36px;font-weight:400;letter-spacing:-0.024em;color:${INK};word-break:break-word;">${escapeHtml(text)}</h1>`;

// mso-padding-alt because Outlook ignores padding on the link
const button = (text: string, href: string) =>
  `<table ${TABLE}><tr><td bgcolor="${BLUE}" style="background:${BLUE};border-radius:999px;mso-padding-alt:12px 24px;"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 24px;font-size:15px;line-height:20px;font-weight:500;letter-spacing:-0.008em;color:#ffffff;text-decoration:none;">${escapeHtml(text)}</a></td></tr></table>`;

const STYLE = `<style>
  body { -webkit-font-smoothing: antialiased; }
  @media (max-width: 480px) {
    .mail-gutter { padding-left: 24px !important; padding-right: 24px !important; }
    .mail-title { font-size: 24px !important; line-height: 30px !important; }
  }
  @media (prefers-color-scheme: dark) {
    .mail-page { background: #0f1518 !important; }
    .mail-ink { color: #f4f5f6 !important; }
    .mail-body { color: #c2c9ce !important; }
    .mail-muted { color: #8f99a1 !important; }
    .mail-rule { background: #262f36 !important; }
    .mail-cell { border-color: #262f36 !important; }
    .mail-due { color: #ff8a5c !important; }
  }
</style>`;

// Classic Outlook ignores max-width (hence the fixed table in the page) and shows Times for a first font it doesn't have
const OUTLOOK_FONT = `<!--[if mso]><style>body, table, td, p, h1, a, span, div { font-family: 'Segoe UI', Arial, sans-serif !important; }</style><![endif]-->`;

// In its own block: some clients drop a whole <style> over a rule they don't accept
const fonts = (base: string) => `<!--[if !mso]><!--><style>
  @font-face { font-family: Inter; font-weight: 400 600; src: url(${base}/mail/inter-latin.woff2) format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2190-2193; }
  @font-face { font-family: Inter; font-weight: 400 600; src: url(${base}/mail/inter-latin-ext.woff2) format("woff2"); unicode-range: U+0100-0130, U+0132-02BA; }
</style><!--<![endif]-->`;

// Logo and label, the content, then why it came and where to ask. Every value here is already HTML.
const page = ({ base, preheader, label = "", main, reason }: { base: string; preheader: string; label?: string; main: string; reason: string }) => `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>Arty</title>
${fonts(base)}
${STYLE}
${OUTLOOK_FONT}
</head>
<body class="mail-page" style="margin:0;padding:0;background:#ffffff;font-family:${FONT};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</div>
<table ${TABLE} width="100%" class="mail-page" style="background:#ffffff;"><tr><td align="center">
<!--[if mso]><table ${TABLE} width="600" align="center"><tr><td><![endif]-->
<table ${TABLE} width="100%" style="max-width:600px;font-family:${FONT};">
<tr><td class="mail-gutter" style="padding:32px 40px 24px;">
  <table ${TABLE} width="100%"><tr>
    <td><table ${TABLE}><tr>
      <td style="padding-right:8px;vertical-align:middle;"><img src="${base}/mail/logo.png" width="24" height="24" alt="" style="display:block;border:0;"></td>
      <td class="mail-ink" style="font-size:18px;line-height:24px;font-weight:600;letter-spacing:-0.03em;color:${INK};vertical-align:middle;">Arty</td>
    </tr></table></td>
    <td class="mail-muted" align="right" style="font-size:13px;line-height:24px;color:${MUTED};white-space:nowrap;">${label}</td>
  </tr></table>
</td></tr>
<tr><td class="mail-gutter" style="padding:0 40px;">${rule}</td></tr>
<tr><td class="mail-gutter" style="padding:40px;">${main}</td></tr>
<tr><td class="mail-gutter" style="padding:0 40px;">${rule}</td></tr>
<tr><td class="mail-gutter" style="padding:24px 40px 36px;">
  ${small(reason)}
  ${gap(24)}
  <table ${TABLE} width="100%"><tr>
    <td class="mail-muted" style="font-size:13px;line-height:20px;letter-spacing:-0.004em;color:${MUTED};vertical-align:bottom;">Daha az araç.<br><span class="mail-ink" style="color:${INK};">Hepsi tek yerde.</span></td>
    <td class="mail-muted" align="right" style="font-size:13px;line-height:20px;color:${MUTED};vertical-align:bottom;">${smallLink("destek@arty.so", "mailto:destek@arty.so")}<br>${smallLink("arty.so", "https://arty.so")}</td>
  </tr></table>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>
`;

// What people write in tickets, inline-styled. Their raw HTML stays as text, and only web and mail links stay links,
// so nobody can put a form or a script link into a colleague's inbox. A web image shows in place and opens full size.
const SAFE_LINK = /^(https?:|mailto:)/i;
const bold = (html: string) => `<strong style="font-weight:600;">${html}</strong>`;
const writtenLink = (html: string, href: string) => `<a class="mail-ink" href="${escapeHtml(href)}" style="color:${INK};text-decoration:underline;">${html}</a>`;
const markdown = new Marked({
  breaks: true,
  gfm: true,
  renderer: {
    html: ({ text }) => escapeHtml(text),
    paragraph({ tokens }) {
      return `<p style="margin:0 0 12px;">${this.parser.parseInline(tokens)}</p>`;
    },
    heading({ tokens }) {
      return `<p style="margin:0 0 12px;font-weight:600;">${this.parser.parseInline(tokens)}</p>`;
    },
    strong({ tokens }) {
      return bold(this.parser.parseInline(tokens));
    },
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      return SAFE_LINK.test(href) ? writtenLink(text, href) : text;
    },
    image({ href, text }) {
      if (!/^https?:/i.test(href)) return escapeHtml(text);
      const src = escapeHtml(href);
      return `<a href="${src}"><img src="${src}" alt="${escapeHtml(text)}" style="display:block;max-width:100%;height:auto;border:0;border-radius:8px;"></a>`;
    },
    list(token) {
      const tag = token.ordered ? "ol" : "ul";
      return `<${tag} style="margin:0 0 12px;padding:0 0 0 20px;">${token.items.map((item) => this.listitem(item)).join("")}</${tag}>`;
    },
    listitem({ tokens }) {
      return `<li style="margin:0 0 4px;">${this.parser.parse(tokens)}</li>`;
    },
    checkbox: ({ checked }) => (checked ? "&#9745; " : "&#9744; "),
    hr: () => `${rule}${gap(12)}`,
    blockquote({ tokens }) {
      return `<div class="mail-body" style="margin:0 0 12px;padding-left:12px;color:${BODY};">${this.parser.parse(tokens)}</div>`;
    },
    code: ({ text }) => `<pre style="margin:0 0 12px;font-size:14px;line-height:20px;white-space:pre-wrap;word-break:break-word;">${escapeHtml(text)}</pre>`,
    codespan: ({ text }) => `<span style="font-family:Menlo,Consolas,monospace;font-size:14px;">${escapeHtml(text)}</span>`,
  },
});

const renderMarkdown = (value: string) => {
  const mentions: string[] = [];
  const text = value.replace(/^\s+/, "").replace(MENTION_REGEX, (_, __, label: string) => `\x00${mentions.push(label) - 1}\x00`);
  return (markdown.parse(text) as string).replace(/\x00(\d+)\x00/g, (_, i) => bold(`@${escapeHtml(mentions[Number(i)]!)}`));
};

const REASON_TICKET = "Bu bildirimi, talep size atandığı, sorumlusu olduğunuz takımın bir üyesine atandığı veya bu üyelerden biri tarafından oluşturulduğu için alıyorsunuz.";
export const REASON_MENTION = "Bu bildirimi, bu talep içinde sizden bahsedildiği için alıyorsunuz.";

// One side of a change: a person's name, or a status or priority with its colour
type MailChangeSide = { text: string; color?: string };
export const statusSide = (status: TicketStatus): MailChangeSide => ({ text: TICKET_STATUS_LABELS[status] ?? status, color: STATUS_COLORS[status] });
export const prioritySide = (priority: TicketPriority): MailChangeSide => ({ text: TICKET_PRIORITY_LABELS[priority] ?? priority, color: PRIORITY_COLORS[priority] });

const side = ({ text, color }: MailChangeSide) => `${color ? mark(color) : ""}${escapeHtml(text)}`;

export type TicketMail = {
  action: string;
  markdown?: string | null;
  change?: { label: string; from: MailChangeSide; to: MailChangeSide };
  reason?: string;
};

export const ticketMailHtml = (base: string, avatarUrl: string | null, payload: Pick<TicketMailPayload, "firstName" | "lastName" | "ticket">, mail: TicketMail) => {
  const name = `${payload.firstName} ${payload.lastName}`.trim();
  // Without a photo, the app's avatar: initials on the colour picked from the name. Flat, not the app's gradient: Gmail's
  // dark mode turns the letters light but leaves a gradient pale, which would hide them.
  const { bottom, text } = AVATAR_COLORS[avatarHue(name)];
  const avatar = avatarUrl
    ? `<td width="32" style="width:32px;min-width:32px;vertical-align:middle;"><img src="${escapeHtml(avatarUrl)}" width="32" height="32" alt="" style="display:block;width:32px;height:32px;border:0;border-radius:16px;"></td>`
    : `<td width="32" height="32" align="center" bgcolor="${bottom}" style="width:32px;min-width:32px;height:32px;background:${bottom};border-radius:16px;font-size:14px;font-weight:600;color:${text};vertical-align:middle;">${escapeHtml(avatarInitials(name))}</td>`;
  const actor = `<table ${TABLE}><tr>${avatar}<td width="10" style="width:10px;font-size:0;">&nbsp;</td><td class="mail-muted" style="font-size:15px;line-height:20px;letter-spacing:-0.006em;color:${MUTED};vertical-align:middle;"><span class="mail-ink" style="color:${INK};font-weight:500;">${escapeHtml(name)}</span> ${escapeHtml(mail.action)}</td></tr></table>`;

  // A change, a comment, or both (a comment sent with a status): the change above the comment
  const content = mail.markdown ? renderMarkdown(mail.markdown) : "";
  const change = mail.change
    ? `${gap(20)}<table ${TABLE} width="100%" style="font-size:15px;line-height:20px;letter-spacing:-0.006em;"><tr>
        <td class="mail-cell mail-muted" width="88" style="padding:14px 8px 14px 0;border-top:1px solid ${LINE};border-bottom:1px solid ${LINE};color:${MUTED};">${escapeHtml(mail.change.label)}</td>
        <td class="mail-cell mail-muted" style="padding:14px 0;border-top:1px solid ${LINE};border-bottom:1px solid ${LINE};color:${MUTED};">${side(mail.change.from)}&nbsp;&nbsp;&rarr;&nbsp;&nbsp;<span class="mail-ink" style="color:${INK};">${side(mail.change.to)}</span></td>
      </tr></table>`
    : "";
  const body = content
    ? `${change}${gap(20)}<div class="mail-ink" style="font-size:16px;line-height:26px;letter-spacing:-0.008em;color:${INK};word-break:break-word;">${content}</div>${gap(20)}`
    : `${change}${gap(32)}`;

  return page({
    base,
    preheader: escapeHtml(
      mail.change
        ? `${name} ${mail.change.label.toLocaleLowerCase("tr")} bilgisini ${mail.change.to.text} olarak güncelledi.`
        : `${name}: ${textPreview(mail.markdown) || mail.action}`,
    ),
    label: `#${payload.ticket.number}`,
    main: `${title(payload.ticket.title)}${gap(20)}${actor}${body}${button("Talebi aç", `${base}/ticket/${payload.ticket.number}`)}`,
    reason: escapeHtml(mail.reason ?? REASON_TICKET),
  });
};

// As in the brief itself: a group shows its first rows, and "more" isn't worth it for hiding a single one
const BRIEF_FIRST_ROWS = 4;

type BriefRow = { lead: string; text: string; end?: string; due?: boolean; href: string };

const briefGroup = (heading: string, rows: BriefRow[], lit: boolean) => {
  if (!rows.length) return "";
  const shown = rows.length > BRIEF_FIRST_ROWS + 1 ? rows.slice(0, BRIEF_FIRST_ROWS) : rows;
  const cell = `border-top:1px solid ${LINE};vertical-align:top;`;
  const row = ({ lead, text, end, due, href }: BriefRow) =>
    `<tr><td class="mail-cell mail-muted" width="72" style="padding:12px 8px 12px 0;${cell}font-size:14px;line-height:20px;color:${MUTED};white-space:nowrap;">${escapeHtml(lead)}</td><td class="mail-cell" style="padding:12px 0;${cell}font-size:15px;line-height:20px;letter-spacing:-0.006em;word-break:break-word;"><a class="mail-ink" href="${escapeHtml(href)}" style="color:${INK};text-decoration:none;">${escapeHtml(text)}</a></td><td class="mail-cell ${due ? "mail-due" : "mail-muted"}" align="right" style="padding:12px 0 12px 12px;${cell}font-size:14px;line-height:20px;color:${due ? DUE : MUTED};white-space:nowrap;">${end ? escapeHtml(end) : ""}</td></tr>`;
  const more =
    rows.length > shown.length
      ? `<tr><td class="mail-cell mail-muted" colspan="3" style="padding:12px 0;${cell}font-size:14px;line-height:20px;color:${MUTED};">ve ${rows.length - shown.length} tane daha</td></tr>`
      : "";
  return `<p class="mail-muted" style="margin:0 0 8px;font-size:12px;line-height:16px;letter-spacing:0.04em;color:${MUTED};">${mark(lit ? BLUE : "#c9c7c2")}${escapeHtml(heading.toLocaleUpperCase("tr"))}</p><table ${TABLE} width="100%">${shown.map(row).join("")}${more}</table>${gap(28)}`;
};

const noonUtc = (date: string) => new Date(`${date}T12:00:00Z`);

const briefDayLabel = (day: BriefDay, today: string) => {
  if (day.date === today) return "Bugün";
  const at = noonUtc(day.date ?? `${day.month}-01`);
  if (!day.date) return `${at.toLocaleDateString("tr-TR", { month: "long", timeZone: "UTC" })} içi`;
  return at.toLocaleDateString("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });
};

export const briefMailSubject = (brief: DailyBrief) => `Bugün sizden ${brief.expected.length} şey bekleniyor`;

export const briefMailHtml = (base: string, { today, brief, nameOf }: { today: string; brief: DailyBrief; nameOf: (id: string) => string }) => {
  const ticketUrl = (number: number) => `${base}/ticket/${number}`;
  const wait = (item: BriefItem) => briefWait(item, today).text;
  const heading = briefMailSubject(brief);
  const expected = brief.expected.map((item): BriefRow => ({ lead: `#${item.number}`, text: item.title, end: wait(item), due: item.due === today, href: ticketUrl(item.number) }));
  const stuck = brief.stuck.map((item): BriefRow => {
    const holder = briefHolder(item, nameOf);
    return { lead: `#${item.number}`, text: holder ? `${item.title} · ${holder}` : item.title, end: wait(item), href: ticketUrl(item.number) };
  });
  const calendar = brief.calendar.flatMap((day) =>
    day.items.map((item): BriefRow => ({
      lead: briefDayLabel(day, today),
      text: `${item.label}${item.amount ? `, ${item.amount}` : ""}${item.disputed ? " (belirsiz)" : ""}`,
      href: ticketUrl(item.number),
    })),
  );

  return page({
    base,
    preheader: escapeHtml(
      brief.expected[0] ? `${brief.expected[0].title}${brief.expected.length > 1 ? ` ve ${brief.expected.length - 1} iş daha sizi bekliyor.` : " sizi bekliyor."}` : heading,
    ),
    label: escapeHtml(noonUtc(today).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "UTC" })),
    main: `${title(`${heading}.`)}${gap(32)}${briefGroup("Sizden bekleniyor", expected, true)}${briefGroup("Takılan işler", stuck, false)}${briefGroup("Takvim", calendar, false)}${gap(4)}${button("Günlük özeti aç", `${base}/?brief`)}`,
    reason: escapeHtml("Bu e-postayı, hafta içi sizden bekleyen iş olduğunda alıyorsunuz. Ayarlar > Bildirimler’den kapatabilirsiniz."),
  });
};

// Supabase's own emails, pasted into its dashboard; href is one of its template variables
export const accountMailHtml = (base: string, mail: { heading: string; text: string; cta: string; href: string; preheader: string; reason: string }) =>
  page({
    base,
    preheader: escapeHtml(mail.preheader),
    main: `${title(`${mail.heading}.`)}${gap(12)}<p class="mail-body" style="margin:0;font-size:16px;line-height:26px;letter-spacing:-0.008em;color:${BODY};">${escapeHtml(mail.text)}</p>${gap(32)}${button(mail.cta, mail.href)}${gap(24)}${small(`Düğme çalışmıyorsa bu adresi tarayıcınıza yapıştırın:<br><a class="mail-muted" href="${mail.href}" style="color:${MUTED};text-decoration:underline;word-break:break-all;">${mail.href}</a>`)}`,
    reason: escapeHtml(mail.reason),
  });
