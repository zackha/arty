import { useQuery } from "@tanstack/react-query";

import { getWorkspaceUsers } from "./workspace.api";

// The organization's people by id, to name the authors of comments and events.
export const useUsers = () =>
  useQuery({
    queryKey: ["workspace", "users"],
    queryFn: getWorkspaceUsers,
    select: (users) => new Map(users.map((user) => [user.auth_user_id, user])),
  });
