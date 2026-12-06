// Shared Zod schemas used across the server.

import { z } from 'zod';

// ── Web-app auth (phase 1) ───────────────────────────────────────────────────

export const UserRoleSchema = z.enum(['admin', 'editor', 'viewer']);
export type UserRole = z.infer<typeof UserRoleSchema>;

/** 3–32 chars, letters/digits/hyphen/underscore. Case-insensitive; stored
 *  COLLATE NOCASE in SQLite. */
const UsernameSchema = z
  .string()
  .regex(/^[a-z0-9_-]{3,32}$/i, 'usernames are 3–32 chars of letters, digits, _ or -');

const PasswordSchema = z
  .string()
  .min(8, 'password must be at least 8 characters')
  .max(256, 'password too long');

export const LoginRequestSchema = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(256),
});

export const CreateUserRequestSchema = z.object({
  username: UsernameSchema,
  displayName: z.string().min(1).max(64),
  password: PasswordSchema,
  role: UserRoleSchema,
  email: z.string().email().max(256).optional(),
});

export const SignupRequestSchema = z.object({
  username: UsernameSchema,
  email: z.string().email().max(256),
  password: PasswordSchema,
});

export const PasswordResetRequestSchema = z.object({
  email: z.string().email().max(256),
});

export const PasswordResetConsumeSchema = z.object({
  token: z.string().length(64).regex(/^[a-f0-9]+$/),
  newPassword: PasswordSchema,
});

export const EmailVerifyConsumeSchema = z.object({
  token: z.string().length(64).regex(/^[a-f0-9]+$/),
});
