import type { Database } from "@shared/types/database.types";

import { apiGet } from "@/lib/api";

export type Me = Database["public"]["Functions"]["get_me"]["Returns"][number];

export const getMe = () => apiGet<Me>("/api/me");
