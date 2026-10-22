const DAY = 24 * 60 * 60 * 1000;
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
const daysAgo = (date: Date, now: Date) => Math.round((startOfDay(now) - startOfDay(date)) / DAY);

// Formatters are built once: creating one is the costly part, and list rows format a date on every render.
const time = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });
const weekday = new Intl.DateTimeFormat("tr-TR", { weekday: "long" });
const numeric = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "2-digit" });
const dayMonth = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" });
const dayMonthYear = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric" });

// As Mail lists messages: a time today, "Dün" yesterday, the weekday within a week, otherwise the date.
export function listDate(iso: string, now = new Date()) {
  const date = new Date(iso);
  const days = daysAgo(date, now);
  if (days === 0) return time.format(date);
  if (days === 1) return "Dün";
  if (days < 7) return weekday.format(date);
  return numeric.format(date);
}

// As Messages stamps a message: "Bugün 13:28", "Dün 13:28", "21 Nis 13:28", and the year only when it isn't this one.
export function dateTime(iso: string, now = new Date()) {
  const date = new Date(iso);
  const days = daysAgo(date, now);
  const day = days === 0 ? "Bugün" : days === 1 ? "Dün" : (date.getFullYear() === now.getFullYear() ? dayMonth : dayMonthYear).format(date);
  return `${day} ${time.format(date)}`;
}

// "21 Nis"
export const shortDate = (iso: string) => dayMonth.format(new Date(iso));
