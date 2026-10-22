import type { WorkspaceUser } from "@shared/types";
import { useQuery } from "@tanstack/react-query";

import { getWorkspaceUsers } from "./workspace.api";

// A stable function, so the map is built once per fetch rather than on every render that reads it.
const byId = (users: WorkspaceUser[]) => new Map(users.map((user) => [user.auth_user_id, user]));

// The organization's people by id, to name the authors of comments and events.
export const useUsers = () => useQuery({ queryKey: ["workspace", "users"], queryFn: getWorkspaceUsers, select: byId });
