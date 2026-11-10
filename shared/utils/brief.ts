// Everyone is in Turkey for now, which is UTC+3 all year: the time there, read through the UTC getters, for the
// brief's server tasks (the app counts from the person's own clock)
export const turkeyNow = () => new Date(Date.now() + 3 * 3_600_000);

// Whole calendar days from a timestamp's date to today, as "3 gün" reads; the daily brief counts every wait with it,
// on the server (server/lib/brief.ts) and in the app (components/brief)
export const daysSince = (at: string, today: string) => Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${at.slice(0, 10)}T00:00:00Z`)) / 86_400_000);

// How long something has waited: "Yeni", "Dün", "3 gün", "7 hafta", "2,5 ay" ("Bugün" is kept for what is due today)
export function briefDuration(days: number) {
  if (days <= 0) return "Yeni";
  if (days === 1) return "Dün";
  if (days < 7) return `${days} gün`;
  if (days < 56) return `${Math.floor(days / 7)} hafta`;
  return `${String(Math.round(days / 15) / 2).replace(".", ",")} ay`;
}
