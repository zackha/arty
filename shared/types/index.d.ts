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
  inbound_email_token?: string | null;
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
  last_seen_at?: string | null;
  created_at?: string;
  assigned_ticket_notifications?: boolean;
  supervised_team_notifications?: Record<string, boolean>;
  mention_notifications?: boolean;
};

export type WorkspaceTeam = {
  id: string;
  name: string;
  is_default: boolean;
  created_at: string;
  members: WorkspaceUser[];
  supervisors: WorkspaceUser[];
};

export type WorkspaceMe = WorkspaceUser & {
  organization?: WorkspaceOrganization | null;
};

export type AppMeLite = {
  org_id: string;
  role: AppRole;
  avatar_path: string | null;
  first_name: string;
  last_name: string;
};

export type AppRequestCache = {
  uid?: string | null;
  meLite?: Record<string, Promise<AppMeLite>>;
};

export type UpdateMeInput = {
  firstName: string;
  lastName: string;
  avatarPath?: string;
  description?: string;
};

export type UpdateNotificationsInput = {
  assignedTicketNotifications: boolean;
  supervisedTeamNotifications: Record<string, boolean>;
  mentionNotifications: boolean;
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
  body: string | null;
  name: string | null;
  published_at: string | null;
  tag_name: string;
};

export type UpdateOrgUserInput = {
  firstName: string;
  lastName: string;
  email: string;
  role: AppRole;
  avatarPath?: string;
  description?: string;
  newPassword?: string;
};

export type AppProfileMode = "self" | "edit" | "create";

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

export type SidebarUser = {
  id: string;
  name: string;
  teams: string[];
  description?: string | null;
  online: boolean;
  avatar_path?: string | null;
  last_seen_at?: string | null;
};

export type TicketView = {
  user_id: string;
  viewed_at: string;
};

export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

export type TicketWorkspaceTab = "all" | TicketStatus;

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type AttachmentUpload = {
  path: string;
  name: string;
  size: number;
  mime?: string;
};

export type TicketAttachmentUpload = AttachmentUpload;
export type ChatAttachmentUpload = AttachmentUpload;

export type NewTicketPayload = {
  description: string;
  priority: TicketPriority;
  assignedTo: string;
};

export type NewTicket = {
  id: string;
  title: string;
  number: number;
};

export type ChatThread = {
  id: string;
  created_by?: string;
  display_title?: string | null;
  title?: string | null;
  icon_path?: string | null;
  unread_count?: number;
  last_message_at: string | null;
  last_message_body?: string;
  participant_user_ids?: string[];
  created_at: string;
};

export type ChatMessageRead = {
  user_id: string;
  read_at: string;
};

export type ChatMessage = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  edited_at?: string | null;
  read_by: ChatMessageRead[];
  attachments: ChatAttachment[];
};

type ChatAttachment = AttachmentUpload & {
  id?: string;
  mime?: string | null;
  url?: string | null;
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
    priority: TicketPriority;
    status: TicketStatus;
  };
};

export type TicketMailRecipients = Pick<TicketMailPayload, "to" | "cc" | "bcc">;

export type TicketCommentMailPayload = TicketMailPayload & {
  comment: string;
};

export type TicketStatusUpdatedMailPayload = TicketMailPayload & {
  statusFrom: TicketStatus;
  statusTo: TicketStatus;
};

export type TicketPriorityUpdatedMailPayload = TicketMailPayload & {
  priorityFrom: TicketPriority;
  priorityTo: TicketPriority;
};

type ElectronNotifyPayload = {
  threadId: string;
  title?: string;
  body?: string;
};

type ElectronOpenThreadPayload = {
  threadId: string;
};

export type PendingMessageThread = {
  title: string | null;
  display_title: string;
  participant_user_ids: string[];
  iconFile: File | null;
  icon_src: string | null;
  messages: ChatMessage[];
  created_at: string;
};

export type TeamRole = "member" | "supervisor";

export type TeamDraftUser = {
  userId: string;
  role: TeamRole;
};

export type StorageBucket = "user-avatars" | "org-logos" | "chat-thread-icons" | "ticket-attachments" | "chat-attachments";

declare global {
  interface Window {
    electron?: {
      notifyMessage?: (payload: ElectronNotifyPayload) => void;
      onOpenThread?: (handler: (payload: ElectronOpenThreadPayload) => void) => void;
    };
  }
}

export type TicketAssigneeUpdatedMailPayload = TicketMailPayload & {
  assigneeFromName?: string | null;
  assigneeToName?: string | null;
};

export type TeamRow = Pick<Tables<"teams">, "id" | "name" | "created_at">;

export type TeamAssignmentRow = Pick<Tables<"team_assignments">, "team_id" | "user_id" | "relation" | "created_at">;

export type TeamUserRow = Pick<Tables<"users">, "auth_user_id" | "first_name" | "last_name" | "email" | "role" | "created_at" | "avatar_path" | "description">;

export type StickyNote = Pick<Tables<"notes">, "id" | "body" | "color" | "updated_at"> & { key?: string };
