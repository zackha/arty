// Whole calendar days from a timestamp's date to today, as "3 gün" reads; the daily brief counts every wait with it,
// on the server (server/lib/brief.ts) and in the app (components/brief)
export const daysSince = (at: string, today: string) => Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${at.slice(0, 10)}T00:00:00Z`)) / 86_400_000);
