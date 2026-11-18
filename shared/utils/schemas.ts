import { z } from "zod";

import type { ReactionKey } from "../types";
import { MAX_ATTACHMENT_SIZE, REACTIONS } from "./ticket";

const TicketPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
const TicketStatusSchema = z.enum(["open", "in_progress", "resolved", "closed"]);
const OnboardingUserSchema = z.object({
  email: z.string().trim().email().max(255),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional(),
  role: z.enum(["staff", "manager"]).optional(),
});

export const CompleteOnboardingSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional(),
  organizationName: z.string().trim().min(1).max(200),
  users: z.array(OnboardingUserSchema).optional(),
});
export const UpdateMeSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  avatarPath: z.string().trim().max(500).optional(),
  description: z.string().trim().max(500).optional(),
});
export const UpdateNotificationsSchema = z.object({
  assignedTicketNotifications: z.boolean(),
  supervisedTeamNotifications: z.record(z.string().uuid(), z.boolean()),
  mentionNotifications: z.boolean(),
  briefEmailNotifications: z.boolean(),
});
export const UpdateOrgSchema = z.object({
  name: z.string().trim().min(1).max(200),
  logoPath: z.string().trim().max(500).optional(),
});
export const CreateOrgUserSchema = z.object({
  email: z.string().trim().email().max(255),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  avatarPath: z.string().trim().max(500).optional(),
  description: z.string().trim().max(500).optional(),
  role: z.enum(["staff", "manager"]).optional(),
});

export const UpdateOrgUserSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  role: z.enum(["manager", "staff"]),
  avatarPath: z.string().trim().max(500).optional(),
  description: z.string().trim().max(500).optional(),
  newPassword: z.string().trim().min(8).max(72).optional(),
});
export const DeactivateOrgUserSchema = z.object({
  reassignTo: z.string().uuid(),
});
export const CreateTeamSchema = z.object({
  name: z.string().trim().min(1).max(200),
  supervisorIds: z.array(z.string().uuid()).default([]),
  memberIds: z.array(z.string().uuid()).default([]),
});

export const UpdateTeamSchema = z.object({
  name: z.string().trim().min(1).max(200),
});

export const AddTeamAssignmentSchema = z.object({
  userId: z.string().uuid(),
  relation: z.enum(["member", "supervisor"]),
});
export const AttachmentSchema = z.object({
  path: z.string().min(1),
  name: z.string().min(1),
  size: z.number().int().positive().max(MAX_ATTACHMENT_SIZE),
  mime: z.string().optional(),
});

export const AttachmentListSchema = z.object({
  attachments: z.array(AttachmentSchema).min(1),
});

export const CreateTicketSchema = z.object({
  assignedTo: z.string().uuid(),
  description: z.string().trim().min(1).max(5000),
  priority: TicketPrioritySchema.optional(),
  attachments: z.array(AttachmentSchema).optional(),
});

export const UpdateTicketSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  priority: TicketPrioritySchema.optional(),
  assignedTo: z.string().uuid().optional(),
  status: TicketStatusSchema.optional(),
});

// status: the step the comment is sent with ("Yorumla ve kapat"). A blank body is refused here, before the status is
// recorded, not later by the database.
export const CreateTicketCommentSchema = z.object({
  body: z.string().trim().min(1),
  attachments: z.array(AttachmentSchema).optional(),
  status: TicketStatusSchema.optional(),
});

export const UpdateTicketCommentSchema = z.object({
  body: z.string().trim().min(1).max(5000),
});

const ReactionSchema = z.enum(Object.keys(REACTIONS) as [ReactionKey, ...ReactionKey[]]);

// commentId null: the ticket's description
export const SetTicketReactionSchema = z.object({
  commentId: z.string().uuid().nullable(),
  reaction: ReactionSchema,
  on: z.boolean(),
});

export const CreateChatMessageSchema = z.object({
  id: z.string().uuid().optional(),
  body: z.string().optional(),
  attachments: z.array(AttachmentSchema).optional(),
  replyToId: z.string().uuid().optional(),
});

// reaction null: take one's reaction back
export const SetChatReactionSchema = z.object({
  reaction: ReactionSchema.nullable(),
});

export const UpdateChatMessageSchema = z.object({
  body: z.string().trim().min(1).max(10000),
});
export const EditTextSchema = z.object({
  text: z.string().min(1).max(5000),
  instruction: z.string().min(1).max(500),
});

export const CreateNoteSchema = z.object({
  body: z.string().trim().min(1).max(5000),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
});

export const UpdateNoteSchema = z.object({
  body: z.string().max(5000),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
});

// An Expo push token, e.g. ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx].
const ExpoPushTokenSchema = z.string().regex(/^Expo(nent)?PushToken\[[^\]]+\]$/);
const deviceText = z.string().trim().max(100).nullish();

// Every device is known by its installation id; only phones that allowed notifications have a push token.
export const RegisterDeviceSchema = z.object({
  installId: z.string().uuid(),
  platform: z.enum(["ios", "android", "macos", "windows"]),
  pushToken: ExpoPushTokenSchema.nullish(),
  brand: deviceText,
  model: deviceText,
  osVersion: deviceText,
  appVersion: deviceText,
});

export const SignOutDeviceSchema = z.object({
  installId: z.string().uuid(),
});
