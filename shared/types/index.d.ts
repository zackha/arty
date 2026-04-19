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
  last_seen_at?: string | null;
  created_at?: string;
};

export type WorkspaceTeam = {
  id: string;
  name: string;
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

export type ChatMessageRow = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  read_by: ChatMessageRead[];
};

export type ChatMessage = ChatMessageRow & {
  attachments: ChatAttachment[];
};

type ChatAttachment = AttachmentUpload & {
  id?: string;
  mime?: string | null;
  url?: string | null;
};

type ChatThreadRow = {
  id: string;
  org_id: string;
  created_by: string;
  title: string | null;
  icon_path: string | null;
  last_message_at: string | null;
  created_at: string;
};

type ChatThreadListRow = ChatThreadRow & {
  display_title: string;
  unread_count: number;
  last_message_body: string;
  participant_user_ids: string[];
};

export type ChatThreadsRpc = {
  rpc(fn: "list_threads"): Promise<{ data: ChatThreadListRow[] | null; error: { message: string } | null }>;
  rpc(
    fn: "create_chat_thread",
    args: { p_participant_ids: string[]; p_title?: string | null; p_icon_path?: string | null },
  ): Promise<{ data: { thread_id: string; reused: boolean }[] | null; error: { message: string } | null }>;
  rpc(
    fn: "send_chat_message",
    args: { p_thread_id: string; p_id?: string | null; p_body?: string; p_attachments?: ChatAttachmentUpload[] },
  ): Promise<{ data: ChatMessageRow[] | null; error: { message: string } | null }>;
  rpc(fn: "add_chat_participant", args: { p_thread_id: string; p_user_id: string }): Promise<{ data: null; error: { message: string } | null }>;
  rpc(
    fn: "remove_chat_participant",
    args: { p_thread_id: string; p_user_id: string },
  ): Promise<{ data: { thread_deleted: boolean; icon_path: string | null; attachment_paths: string[] | null }[] | null; error: { message: string } | null }>;
  rpc(
    fn: "delete_chat_thread",
    args: { p_thread_id: string },
  ): Promise<{ data: { icon_path: string | null; attachment_paths: string[] | null }[] | null; error: { message: string } | null }>;
  rpc(
    fn: "delete_chat_message",
    args: { p_thread_id: string; p_message_id: string },
  ): Promise<{ data: { attachment_paths: string[] | null }[] | null; error: { message: string } | null }>;
};

type CreateTicketArgs = {
  p_assigned_to: string;
  p_title: string;
  p_description: string;
  p_priority: string;
};

type CreateTicketRow = {
  id: string;
  number: number;
  title: string;
  priority: string;
  status: string;
  assigned_to: string;
  description: string;
};

export type CreateTicketRpc = {
  rpc(
    fn: "create_ticket",
    args: CreateTicketArgs,
  ): Promise<{
    data: CreateTicketRow[] | null;
    error: { message: string } | null;
  }>;
};

export type CanAccessTicketRpc = {
  rpc(fn: "can_access_ticket", args: { p_ticket_id: string }): Promise<{ data: boolean | null; error: { message: string } | null }>;
};

export type UpdateTicketCommentRpc = {
  rpc(fn: "update_ticket_comment", args: { p_ticket_id: string; p_comment_id: string; p_body: string }): Promise<{ data: null; error: { message: string } | null }>;
};

type UpdateTicketArgs = {
  p_ticket_id: string;
  p_title?: string | null;
  p_description?: string | null;
  p_priority?: string | null;
  p_status?: string | null;
  p_assigned_to?: string | null;
};

type UpdateTicketRow = {
  ticket_number: number;
  old_title: string;
  old_description: string;
  old_priority: string;
  old_status: string;
  old_assigned_to: string;
  created_by: string;
  event_types: string[];
};

export type UpdateTicketRpc = {
  rpc(fn: "update_ticket", args: UpdateTicketArgs): Promise<{ data: UpdateTicketRow[] | null; error: { message: string } | null }>;
};

export type CreateTicketCommentRpc = {
  rpc(fn: "create_ticket_comment", args: { p_ticket_id: string; p_body: string }): Promise<{ data: string | null; error: { message: string } | null }>;
};

export type DeleteTicketCommentRpc = {
  rpc(fn: "delete_ticket_comment", args: { p_ticket_id: string; p_comment_id: string }): Promise<{ data: { storage_path: string }[] | null; error: { message: string } | null }>;
};

export type DeleteTicketRpc = {
  rpc(fn: "delete_ticket", args: { p_ticket_id: string }): Promise<{ data: { storage_path: string }[] | null; error: { message: string } | null }>;
};

type AddTicketAttachmentsArgs = {
  p_ticket_id: string;
  p_attachments: Array<{ path: string; name: string; size: number; mime?: string | null }>;
};

type AddTicketAttachmentRow = {
  id: string;
  path: string;
  name: string;
  size: number;
  mime: string | null;
  created_at: string;
  uploader_id: string;
};

export type AddTicketAttachmentsRpc = {
  rpc(fn: "add_ticket_attachments", args: AddTicketAttachmentsArgs): Promise<{ data: AddTicketAttachmentRow[] | null; error: { message: string } | null }>;
};

export type DeleteTicketAttachmentRpc = {
  rpc(
    fn: "delete_ticket_attachment",
    args: { p_ticket_id: string; p_attachment_id: string },
  ): Promise<{ data: { storage_path: string }[] | null; error: { message: string } | null }>;
};

type AddTicketCommentAttachmentsArgs = {
  p_ticket_id: string;
  p_comment_id: string;
  p_attachments: Array<{ path: string; name: string; size: number; mime?: string | null }>;
};

type AddTicketCommentAttachmentRow = {
  id: string;
  path: string;
  name: string;
  size: number;
  mime: string | null;
};

export type AddTicketCommentAttachmentsRpc = {
  rpc(fn: "add_ticket_comment_attachments", args: AddTicketCommentAttachmentsArgs): Promise<{ data: AddTicketCommentAttachmentRow[] | null; error: { message: string } | null }>;
};

export type DeleteTicketCommentAttachmentRpc = {
  rpc(
    fn: "delete_ticket_comment_attachment",
    args: { p_ticket_id: string; p_comment_id: string; p_attachment_id: string },
  ): Promise<{ data: { storage_path: string }[] | null; error: { message: string } | null }>;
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

export type TeamRow = {
  id: string;
  name: string;
  created_at: string;
};

export type TeamAssignmentRow = {
  team_id: string;
  user_id: string;
  relation: TeamRole;
  created_at: string;
};

export type TeamUserRow = {
  auth_user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: AppRole;
  created_at: string;
  avatar_path: string | null;
  description: string | null;
};

export type StickyNote = {
  id: string;
  key?: string;
  body: string;
  color: string;
  updated_at: string;
};
