import type { z } from "zod";
import type { Tables } from "./database.types";
import type {
  AddTeamAssignmentSchema,
  CreateOrgUserSchema,
  CreateTeamSchema,
  UpdateMeSchema,
  UpdateNotificationsSchema,
  UpdateOrgSchema,
  UpdateOrgUserSchema,
  UpdateTeamSchema,
} from "../utils/schemas";

export type AppRole = "staff" | "manager";

export type AuthSentKind = "login" | "signup" | "reset";
export type AuthResult = { ok: true; message?: string; sent?: AuthSentKind } | { ok: false; message: string };

export type PaddleSubscriptionStatus = "active" | "trialing" | "past_due" | "paused" | "canceled";

export type WorkspaceOrganization = {
  id?: string;
  name?: string;
  logo_path?: string | null;
  created_at?: string;
  inbound_email_token?: string | null;
  paddle_customer_id?: string | null;
  paddle_subscription_id?: string | null;
  paddle_subscription_status?: PaddleSubscriptionStatus | null;
  paddle_plan?: "monthly" | "yearly" | null;
  paddle_seats?: number | null;
  paddle_next_billed_at?: string | null;
};

export type PresenceStatus = "active" | "idle" | "call";

export type PresencePlatform = "macos" | "windows" | "web" | "ios" | "android";

// One kind of client someone is signed in on, with its own status; system is "macOS 26.6", "Windows 11" or, from a
// browser that doesn't tell its version, just "macOS"; location is "Istanbul, Türkiye", guessed from the IP.
export type PresencePlace = { platform: PresencePlatform; system?: string; location?: string; status: PresenceStatus; activeAt: string };

// activeAt is when they last did something: how long an idle person has been away.
// callWith is who they're on a call with, while status is "call".
export type Presence = { status: PresenceStatus; activeAt: string; callWith?: string; places: PresencePlace[] };

// Any row that names a person, with their photo when it has one: workspace users, a ticket's user map, a chat sender
export type Person = { first_name?: string | null; last_name?: string | null; avatar_path?: string | null };

export type WorkspaceUser = {
  auth_user_id: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  role?: AppRole;
  org_id?: string;
  deactivated_at?: string | null;
  avatar_path?: string | null;
  description?: string | null;
  last_seen_at?: string | null;
  created_at?: string;
  assigned_ticket_notifications?: boolean;
  supervised_team_notifications?: Record<string, boolean>;
  mention_notifications?: boolean;
  brief_email_notifications?: boolean;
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
  auth_user_id: string;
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

export type UpdateMeInput = z.infer<typeof UpdateMeSchema>;
export type UpdateNotificationsInput = z.infer<typeof UpdateNotificationsSchema>;
export type UpdateOrganizationInput = z.infer<typeof UpdateOrgSchema>;
export type CreateOrgUserInput = z.infer<typeof CreateOrgUserSchema>;
export type UpdateOrgUserInput = z.infer<typeof UpdateOrgUserSchema>;
export type CreateTeamInput = z.infer<typeof CreateTeamSchema>;
export type UpdateTeamInput = z.infer<typeof UpdateTeamSchema>;
export type TeamAssignmentInput = Pick<z.infer<typeof AddTeamAssignmentSchema>, "userId">;

export type CreateOrgUserResult = {
  ok: boolean;
  userId: string;
};

export type GitHubRelease = {
  body: string | null;
  name: string | null;
  published_at: string | null;
  tag_name: string;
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
  role: AppRole;
  avatarFile: File | null;
  avatarPreview: string;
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

export type NewTicketPayload = {
  description: string;
  priority: TicketPriority;
  assignedTo: string;
};

// What the new ticket form holds until it is sent: priority and assignee stay empty until chosen.
export type NewTicketDraft = {
  description: string;
  priority: TicketPriority | "";
  assignedTo: string;
  files: File[];
};

export type NewTicket = {
  id: string;
  title: string;
  number: number;
};

export type ChatThread = {
  id: string;
  created_by: string;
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
  attachments: Attachment[];
};

// A stored ticket or chat file; an empty path means it is still uploading and its url only works on this device.
// An image written into text, which Arty doesn't store, has its web address as its path.
export type Attachment = AttachmentUpload & {
  id?: string;
  mime?: string | null;
  url?: string | null;
  uploader_id?: string;
  created_at?: string;
};

export type TicketMailPayload = {
  to: string[];
  cc: string[];
  firstName: string;
  lastName: string;
  avatarPath: string | null;
  ticket: {
    id: string;
    number: number;
    title: string;
    description: string | null;
  };
};

export type TicketMailRecipients = Pick<TicketMailPayload, "to" | "cc">;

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

// icon: the sender's avatar URL, shown beside the notification on Windows.
type ElectronNotifyPayload = {
  threadId: string;
  title?: string;
  body?: string;
  icon?: string;
};

type ElectronOpenThreadPayload = {
  threadId: string;
};

// What the server broadcasts on notify:<user id> (server/lib/notify.ts), plus the actor's avatar the page adds.
type ElectronTicketPayload = {
  ticketId: string;
  number: number;
  title: string;
  body: string;
  actorId?: string;
  icon?: string;
};

// Text typed into a notification's reply box: a message to send, or a comment for the ticket.
type ElectronReplyPayload<Target> = Target & { body: string };

type ElectronCallPayload = {
  title: string;
  body: string;
  icon?: string;
};

// A screen or window the desktop app can share; thumbnail and icon are data URLs.
export type ElectronScreenSource = {
  id: string;
  kind: "screen" | "window";
  name: string;
  thumbnail: string;
  icon: string | null;
};

type ElectronAppInfo = {
  installId: string;
  platform: "macos" | "windows";
  osVersion: string;
  appVersion: string;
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
      notifyTicket?: (payload: ElectronTicketPayload) => void;
      onOpenTicket?: (handler: (payload: Pick<ElectronTicketPayload, "number">) => void) => void;
      onReplyMessage?: (handler: (payload: ElectronReplyPayload<{ threadId: string }>) => void) => void;
      onReplyTicket?: (handler: (payload: ElectronReplyPayload<{ ticketId: string }>) => void) => void;
      notifyBrief?: (payload: { count: number }) => void;
      setTitleBarDimmed?: (dimmed: boolean) => void;
      onOpenBrief?: (handler: () => void) => void;
      notifyCall?: (payload: ElectronCallPayload) => void;
      endCallNotification?: () => void;
      onCallAnswer?: (handler: (accept: boolean) => void) => void;
      onPickScreen?: (handler: (sources: ElectronScreenSource[]) => Promise<string | null>) => void;
      appInfo?: () => Promise<ElectronAppInfo | null>;
      systemInput?: () => Promise<{ idleSeconds: number; locked: boolean } | null>;
      setUnreadCount?: (count: number) => void;
      showQuickTicket?: () => void;
      hideQuickTicket?: () => void;
      holdQuickTicket?: (held: boolean) => void;
      quickTicketCreated?: (payload: Pick<ElectronTicketPayload, "ticketId" | "number" | "title" | "body">) => void;
      announceQuickTicket?: (payload: Pick<ElectronTicketPayload, "title" | "body">) => void;
    };
  }
}

export type TicketAssigneeUpdatedMailPayload = TicketMailPayload & {
  assigneeFromName?: string | null;
  assigneeToName?: string | null;
};

export type StickyNote = Pick<Tables<"notes">, "id" | "body" | "color" | "updated_at"> & { key?: string };
