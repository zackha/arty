import type { DailyBriefResponse } from "@shared/types";

import { apiGet } from "@/lib/api";

// The signed-in person's daily brief, counted from this phone's date. The server applies the rules (server/lib/brief.ts)
// and reading it doesn't mark any ticket read.
export const getBrief = (today: string) => apiGet<DailyBriefResponse>(`/api/brief?today=${today}`);
