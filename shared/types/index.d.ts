export type AvatarUi = {
  root?: string;
  fallback?: string;
  image?: string;
  icon?: string;
};

export type AppRole = "staff" | "manager";

export type AuthResult = { ok: true; message?: string } | { ok: false; message: string };

export type WorkspaceOrganization = {
  id?: string;
  name?: string;
  logo_path?: string | null;
  created_at?: string;
};

export type WorkspaceUser = {
  auth_user_id: string;
  id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  role?: AppRole;
  org_id?: string;
  avatar_path?: string | null;
  description?: string | null;
  created_at?: string;
};

export type WorkspaceTeamMember = WorkspaceUser;
export type WorkspaceTeamSupervisor = WorkspaceUser;

export type WorkspaceTeam = {
  id: string;
  name: string;
  created_at: string;
  members: WorkspaceTeamMember[];
  supervisors: WorkspaceTeamSupervisor[];
};

export type WorkspaceMe = WorkspaceUser & {
  organization?: WorkspaceOrganization | null;
};

export type UpdateMeInput = {
  firstName: string;
  lastName: string;
  avatarPath?: string;
  description?: string;
};

export type UpdateOrganizationInput = {
  name: string;
  logoPath?: string;
};

export type CreateOrgUserInput = {
  firstName: string;
  lastName: string;
  email: string;
  description?: string;
  role?: AppRole;
};

export type CreateOrgUserResult = {
  ok: boolean;
  userId: string;
};

export type CreateTeamInput = {
  name: string;
  supervisorIds: string[];
  memberIds: string[];
};

export type UpdateTeamInput = {
  name: string;
};

export type AddTeamMemberInput = {
  userId: string;
};

export type AddTeamSupervisorInput = {
  userId: string;
};

export type GitHubRelease = {
  id: number;
  name: string | null;
  tag_name: string;
  body: string | null;
  published_at: string | null;
  html_url: string;
};

export type UpdateOrgUserInput = {
  firstName: string;
  lastName: string;
  email: string;
  role: AppRole;
  avatarPath?: string;
  description?: string;
};

export type AppProfileMode = "self" | "edit" | "create";

export type AppProfileModalUser = {
  auth_user_id: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  role?: AppRole;
  org_id?: string;
  avatar_path?: string | null;
  description?: string | null;
};

export type OnboardingCreatedUser = {
  auth_user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: AppRole;
  description: string | null;
};

export type OnboardingInvite = {
  firstName: string;
  lastName: string;
  email: string;
  description: string;
  role: AppRole;
  avatarFile: File | null;
  avatarPreview: string;
};

export type SidebarDepartmentUser = {
  id: string;
  name: string;
  title: string;
  online: boolean;
  role: AppRole;
  openedTickets: number;
  closedTickets: number;
};

export type SidebarUser = SidebarDepartmentUser & {
  departmentName: string;
};

export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

export type TicketWorkspaceTab = "all" | TicketStatus;

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type TicketAttachmentUpload = {
  path: string;
  name: string;
  size: number;
  mime?: string;
};

export type NewTicketPayload = {
  description: string;
  priority: string;
  assignedTo: string;
};

export type NewTicket = {
  id: string;
  title: string;
  number: number;
};

export type ChatThreadType = "dm" | "group";

export type ChatPerson = {
  auth_user_id: string;
  first_name: string;
  last_name: string;
  description: string;
  avatar_path: string | null;
};

export type ChatThread = {
  id: string;
  type: ChatThreadType;
  title: string | null;
  display_title?: string | null;
  last_message_at: string | null;
  last_message_body?: string;
  created_at: string;
  unread?: number;
};

export type ChatMessage = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  pending?: boolean;
};

export type ChatParticipant = ChatPerson;

export type ChatDraftUser = Pick<ChatPerson, "auth_user_id" | "first_name" | "last_name" | "description" | "avatar_path">;

export type ChatDraft = {
  type: ChatThreadType;
  title: string;
  participantIds: string[];
  users: ChatDraftUser[];
};

export type ChatThreadMeta = {
  type: ChatThreadType;
  title?: string | null;
  display_title?: string | null;
};

export type ChatTimelineItem = { kind: "day"; key: string; label: string } | { kind: "msg"; key: string; msg: ChatMessage };

export type ChatThreadRow = {
  id: string;
  org_id: string;
  type: ChatThreadType;
  title: string | null;
  last_message_at: string | null;
  created_at: string;
};

export type CreateChatThreadBody = {
  type?: ChatThreadType;
  title?: string;
  participantIds: string[];
};

export type TicketMailPayload = {
  to: string[];
  cc: string[];
  bcc: string[];
  firstName: string;
  lastName: string;
  avatarPath: string | null;
  ticket: {
    id: string;
    number: number;
    title: string;
    description: string | null;
    priority: string;
    status: string;
  };
};

export type TicketMailRecipients = Pick<TicketMailPayload, "to" | "cc" | "bcc">;

export type TicketCommentMailPayload = TicketMailPayload & {
  comment: string;
};

export type TicketStatusUpdatedMailPayload = TicketMailPayload & {
  statusFrom: string;
  statusTo: string;
};

export type TicketPriorityUpdatedMailPayload = TicketMailPayload & {
  priorityFrom: string;
  priorityTo: string;
};

export type TicketAssigneeUpdatedMailPayload = TicketMailPayload & {
  assigneeFromName?: string | null;
  assigneeToName?: string | null;
};

export type TeamRow = {
  id: string;
  name: string;
  created_at: string;
};

export type TeamAssignmentRow = {
  team_id: string;
  user_id: string;
  relation: "member" | "supervisor";
  created_at: string;
};

export type TeamUserRow = {
  auth_user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: "manager" | "staff";
  created_at: string;
  avatar_path: string | null;
  description: string | null;
};

export type TicketAccessRow = {
  created_by: string | null;
  assigned_to: string | null;
};
