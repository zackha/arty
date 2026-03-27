import { z } from "zod";

/* ---------- Onboarding ---------- */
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

/* ---------- Me ---------- */
export const UpdateMeSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  avatarPath: z.string().trim().max(500).optional(),
  description: z.string().trim().max(500).optional(),
});

/* ---------- Org ---------- */
export const UpdateOrgSchema = z.object({
  name: z.string().trim().min(1).max(200),
  logoPath: z.string().trim().max(500).optional(),
});

/* ---------- Org Users ---------- */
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
});

/* ---------- Teams ---------- */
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

/* ---------- Tickets ---------- */
const AttachmentSchema = z.object({
  path: z.string().min(1),
  name: z.string().min(1),
  size: z.number().int().positive().max(1048576), // 1MB
  mime: z.string().optional(),
});

export const CreateTicketSchema = z.object({
  assignedTo: z.string().uuid(),
  description: z.string().min(1),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  attachments: z.array(AttachmentSchema).optional(),
});

export const UpdateTicketSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignedTo: z.string().uuid().optional(),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
});

const CommentAttachmentSchema = z.object({
  path: z.string().min(1),
  name: z.string().min(1),
  size: z.number().int().positive().max(1048576),
  mime: z.string().optional(),
});

export const CreateTicketCommentSchema = z.object({
  body: z.string().min(1),
  attachments: z.array(CommentAttachmentSchema).optional(),
});

export const UpdateTicketCommentSchema = z.object({
  body: z.string().trim().min(1).max(5000),
});

/* ---------- Notes ---------- */
export const CreateNoteSchema = z.object({
  body: z.string().max(5000).optional(),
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
