/** Foydalanuvchi qaysi bosqichda ekanini bildiradi (matnli xabarni qanday tushunishimiz uchun) */
export type UserState = 'idle' | 'appeal_text' | 'appeal_confirm';

export type AppealCategory = 'complaint' | 'suggestion' | 'question' | 'other';

export type AppealStatus = 'new' | 'in_progress' | 'answered' | 'resolved' | 'rejected';

export interface Attachment {
  type: 'photo' | 'document';
  fileId: string;
  fileName?: string;
}

/** Murojaat yozilayotganda vaqtincha saqlanadigan ma'lumot */
export interface AppealDraft {
  category?: AppealCategory;
  text?: string;
  attachment?: Attachment;
}

export interface BotUser {
  id: number; // Telegram ID
  firstName: string;
  lastName?: string;
  username?: string;
  phone?: string; // kontakt ulashgan bo'lsa
  state: UserState;
  draft?: AppealDraft;
  blocked: boolean; // bot bloklagan bo'lsa true (xabar yuborilmaydi)
  joinedAt: string;
  lastSeenAt: string;
}

export interface AppealReply {
  text: string;
  adminId: number;
  at: string;
}

export interface Appeal {
  id: number;
  userId: number;
  userName: string;
  username?: string;
  phone?: string;
  category: AppealCategory;
  text: string;
  attachment?: Attachment;
  status: AppealStatus;
  replies: AppealReply[];
  createdAt: string;
  updatedAt: string;
}

export interface Db {
  users: Record<string, BotUser>;
  appeals: Appeal[];
  lastAppealId: number;
}

/** ctx.from ning bizga kerakli qismi */
export interface TgFrom {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
}
