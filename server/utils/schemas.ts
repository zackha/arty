import { z } from "zod";

/* ---------- Auth ---------- */
export const RegisterSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  companyName: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(255),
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
  authUserId: z.string().uuid(),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  role: z.enum(["manager", "staff"]),
  avatarPath: z.string().trim().max(500).optional(),
  description: z.string().trim().max(500).optional(),
});

/* ---------- Tickets ---------- */
export const CreateTicketSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  attachmentPath: z.string().trim().max(1000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignedTo: z.string().uuid(),
});

export const UpdateTicketSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  attachmentPath: z.string().trim().max(1000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignedTo: z.string().uuid().optional(),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
});

export const CreateTicketCommentSchema = z.object({
  body: z.string().trim().min(1).max(5000),
});

export const UpdateTicketCommentSchema = z.object({
  body: z.string().trim().min(1).max(5000),
});
