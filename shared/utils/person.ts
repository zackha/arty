import type { Person } from "../types";

// A person's display name, "Ad Soyad", wherever one is shown: the web app, the mobile app, the server and emails. ""
// for no one; callers that need a stand-in ("İsimsiz", an email) add it.
export const personName = (person?: Person | null) => `${person?.first_name ?? ""} ${person?.last_name ?? ""}`.trim();
