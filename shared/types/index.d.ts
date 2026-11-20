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

// Any row that names a person, with their photo when it has one: workspace users, a ticket's user map, a chat sender.
// deactivated_at, when the row has it, marks someone who has left the organization.
export type Person = { first_name?: string | null; last_name?: string | null; avatar_path?: string | null; deactivated_at?: string | null };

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

// A reaction a ticket's description or comment, or a chat message, can get.
export type ReactionKey = "thumbs_up" | "heart" | "smile" | "party" | "eyes" | "pray";

// A person's reaction to a ticket's description (comment_id null) or to one of its comments.
export type TicketReaction = {
  id: string;
  comment_id: string | null;
  user_id: string;
  reaction: ReactionKey;
};

export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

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

// How far one's own message has got: on its way, saved, read by some of a group, read by everyone it was written to.
export type ChatReceipt = "sending" | "sent" | "seen" | "read";

// A message gets one reaction from each person.
export type ChatReaction = {
  user_id: string;
  reaction: ReactionKey;
};

// reply_to_id is the message this one answers. A deleted message stays where it was, emptied: deleted_at is set and
// its body, attachments and reactions are gone.
export type ChatMessage = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  edited_at?: string | null;
  reply_to_id?: string | null;
  deleted_at?: string | null;
  read_by: ChatMessageRead[];
  reactions: ChatReaction[];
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

// status: the change the comment was sent with ("Yorumla ve kapat"), shown above it
export type TicketCommentMailPayload = TicketMailPayload & {
  comment: string;
  status?: { from: TicketStatus; to: TicketStatus };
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

// Screen control (app/utils/call.ts): who asks, as the desktop app's own strip shows them outside the page, and the
// input the viewer sends once allowed. x and y run from 0 to 1 across the shared screen; wheel deltas are in pixels.
export type ElectronControlPerson = { name: string; photo: string; initials: string; colors: [top: string, bottom: string, text: string] };
export type ElectronControlInput =
  | { type: "move"; x: number; y: number }
  | { type: "button"; button: "left" | "middle" | "right"; down: boolean }
  | { type: "wheel"; dx: number; dy: number }
  | { type: "key"; key: string; down: boolean; mods: ("control" | "shift" | "alt")[] }
  | { type: "text"; text: string }
  | { type: "release" };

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
      onOpenBrief?: (handler: () => void) => void;
      notifyCall?: (payload: ElectronCallPayload) => void;
      endCallNotification?: () => void;
      onCallAnswer?: (handler: (accept: boolean) => void) => void;
      onPickScreen?: (handler: (sources: ElectronScreenSource[]) => Promise<string | null>) => void;
      appInfo?: () => Promise<ElectronAppInfo | null>;
      systemInput?: () => Promise<{ idleSeconds: number; locked: boolean } | null>;
      onSuspend?: (handler: () => void) => () => void;
      setUnreadCount?: (count: number) => void;
      showQuickTicket?: () => void;
      hideQuickTicket?: () => void;
      holdQuickTicket?: (held: boolean) => void;
      quickTicketCreated?: (payload: Pick<ElectronTicketPayload, "ticketId" | "number" | "title" | "body">) => void;
      announceQuickTicket?: (payload: Pick<ElectronTicketPayload, "title" | "body">) => void;
      ignoreMenuShortcuts?: (ignore: boolean) => void;
      control?: {
        available: () => Promise<boolean>;
        ask: (person: ElectronControlPerson) => Promise<boolean>;
        input: (input: ElectronControlInput) => void;
        end: () => void;
        onEnd: (handler: () => void) => () => void;
      };
    };
  }
}

export type TicketAssigneeUpdatedMailPayload = TicketMailPayload & {
  assigneeFromName?: string | null;
  assigneeToName?: string | null;
};

export type StickyNote = Pick<Tables<"notes">, "id" | "body" | "color" | "updated_at"> & { key?: string };

// The daily brief: built per person by server/lib/brief.ts from the AI's reading of each ticket (server/lib/ticket-brief.ts),
// sent by /api/brief, shown by the web app, the mobile app and the morning email.

// An exact excerpt of a ticket's description ("description") or of one of its comments, by id
export type BriefQuote = { id: string; text: string };

export type BriefItem = {
  ticket_id: string;
  number: number;
  title: string;
  summary: string;
  action: string | null;
  object: string | null;
  holder: { user_id: string | null; outsider: string | null };
  // The comment that passed the move to its holder, and when; durations are counted from here
  since_id: string | null;
  waiting_since: string;
  impact: string | null;
  // Set when the item comes from an issue the person can settle rather than from the next move
  issue: { kind: string; text: string } | null;
  // For a finished ticket still in someone's list: the status that closes it out
  status_to: "resolved" | "closed" | null;
  // What a done button posts for the person, when the reading has words for it
  done: { label: string; note: string } | null;
  // The nearest dated item within a week, when the ticket has one
  due: string | null;
  issues: { kind: string; text: string; resolver_id: string | null; blocks?: boolean; quotes: BriefQuote[] }[];
  quotes: BriefQuote[];
};
export type BriefDayItem = { ticket_id: string; number: number; label: string; amount: string | null; value: number | null; kind: string; official: boolean; disputed: boolean };
// total: what the day's payments add up to (cheques and deadlines aren't counted)
export type BriefDay = { date: string | null; month: string | null; items: BriefDayItem[]; total: number | null };
export type DailyBrief = {
  expected: BriefItem[];
  done: BriefItem[];
  stuck: BriefItem[];
  calendar: BriefDay[];
  // Tickets that ask nothing of the person right now
  info: number;
  // Tickets the AI hasn't read yet
  unread: number;
};

// An item as /api/brief sends it: who passed the move on, and who wrote each quote and when
export type DailyBriefItem = Omit<BriefItem, "quotes"> & { since_by: string | null; quotes: (BriefQuote & { by?: string; at?: string })[] };
// The brief as /api/brief sends it when the organization has it on, counted from the client's `today`
export type DailyBriefData = Omit<DailyBrief, "expected" | "done" | "stuck"> & {
  enabled: true;
  today: string;
  expected: DailyBriefItem[];
  done: DailyBriefItem[];
  stuck: DailyBriefItem[];
};
export type DailyBriefResponse = { enabled: false } | DailyBriefData;
