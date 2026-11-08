import type { WorkspaceUser } from "@shared/types";

import { apiGet } from "@/lib/api";

export const getWorkspaceUsers = () => apiGet<{ users: WorkspaceUser[] }>("/api/org").then((body) => body.users);
