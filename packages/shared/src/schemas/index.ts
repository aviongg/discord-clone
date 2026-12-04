import { z } from 'zod';

export const RegisterSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_.-]+$/, 'Username can only contain alphanumeric characters, dots, underscores and dashes'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  displayName: z.string().min(1).max(40).optional(),
});

export const LoginSchema = z.object({
  emailOrUsername: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const UpdateProfileSchema = z.object({
  displayName: z.string().min(1).max(40).optional(),
  avatar: z.string().url().nullable().optional(),
  status: z.enum(['online', 'idle', 'dnd', 'offline']).optional(),
  customStatus: z.string().max(128).nullable().optional(),
  bannerColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  bio: z.string().max(300).nullable().optional(),
});

export const CreateServerSchema = z.object({
  name: z.string().min(2, 'Server name must be at least 2 characters').max(100),
  description: z.string().max(250).optional(),
  icon: z.string().url().nullable().optional(),
});

export const CreateChannelSchema = z.object({
  name: z.string().min(2).max(100).transform(val => val.toLowerCase().replace(/\s+/g, '-')),
  type: z.enum(['TEXT', 'VOICE', 'FOCUS']).default('TEXT'),
  topic: z.string().max(1024).optional(),
  categoryId: z.string().uuid().nullable().optional(),
});

export const SendMessageSchema = z.object({
  content: z.string().max(4000).default(''),
  replyToId: z.string().uuid().nullable().optional(),
  attachmentIds: z.array(z.string().uuid()).optional(),
}).refine(data => (data.content && data.content.trim().length > 0) || (data.attachmentIds && data.attachmentIds.length > 0), {
  message: 'Message must have content or at least one attachment',
});

export const EditMessageSchema = z.object({
  content: z.string().min(1).max(4000),
});

export const AddReactionSchema = z.object({
  emoji: z.string().min(1).max(10),
});

export const CreatePollSchema = z.object({
  question: z.string().min(5).max(300),
  options: z.array(z.string().min(1).max(100)).min(2, 'At least 2 options required').max(6, 'Maximum 6 options allowed'),
  durationHours: z.number().int().min(1).max(168).optional(), // up to 7 days
});

export const VotePollSchema = z.object({
  optionId: z.string().uuid(),
});

export const CreateFocusRoomSchema = z.object({
  name: z.string().min(3).max(60),
  description: z.string().max(200).optional(),
});

export const FocusRoomActionSchema = z.object({
  action: z.enum(['START', 'PAUSE', 'RESUME', 'SKIP', 'RESET']),
  phase: z.enum(['FOCUS', 'SHORT_BREAK', 'LONG_BREAK']).optional(),
  durationMinutes: z.number().int().min(1).max(120).optional(),
});

export const CreateSuggestionSchema = z.object({
  title: z.string().min(5).max(120),
  description: z.string().min(10).max(2000),
});

export const UpdateSuggestionStatusSchema = z.object({
  status: z.enum(['OPEN', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'IMPLEMENTED']),
});

export const AISummarySchema = z.object({
  channelId: z.string().uuid(),
  messageCount: z.number().int().min(5).max(100).default(30),
});

export const TranslateMessageSchema = z.object({
  messageId: z.string().uuid(),
  targetLanguage: z.enum(['en', 'ur', 'ar', 'fr', 'es']),
  sourceLanguage: z.enum(['auto', 'en', 'ur', 'ar', 'fr', 'es']).optional(),
});

export const SendFriendRequestSchema = z.object({
  username: z.string().min(1),
});

export const CreateDMSchema = z.object({
  recipientId: z.string().uuid().optional(),
  participantIds: z.array(z.string().uuid()).min(2).max(10).optional(),
  name: z.string().min(1).max(60).optional(),
}).refine(data => Boolean(data.recipientId) || (Array.isArray(data.participantIds) && data.participantIds.length >= 2), {
  message: 'Either recipientId or at least 2 participantIds is required',
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
export type CreateServerInput = z.infer<typeof CreateServerSchema>;
export type CreateChannelInput = z.infer<typeof CreateChannelSchema>;
export type SendMessageInput = z.infer<typeof SendMessageSchema>;
export type EditMessageInput = z.infer<typeof EditMessageSchema>;
export type CreatePollInput = z.infer<typeof CreatePollSchema>;
export type CreateFocusRoomInput = z.infer<typeof CreateFocusRoomSchema>;
export type FocusRoomActionInput = z.infer<typeof FocusRoomActionSchema>;
export type CreateSuggestionInput = z.infer<typeof CreateSuggestionSchema>;
export type AISummaryInput = z.infer<typeof AISummarySchema>;
export type TranslateMessageInput = z.infer<typeof TranslateMessageSchema>;
