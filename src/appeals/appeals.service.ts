import { Injectable } from '@nestjs/common';
import { StorageService } from '../storage/storage.service';
import type { Appeal, AppealDraft, AppealStatus, BotUser } from '../shared/types';

/** Spamdan himoya: 10 daqiqada ko'pi bilan shuncha murojaat */
export const RATE_LIMIT = { count: 3, windowMs: 10 * 60 * 1000 };

export interface AppealStats {
  users: number;
  activeWeek: number;
  blocked: number;
  total: number;
  byStatus: Record<AppealStatus, number>;
  byCategory: Record<string, number>;
}

@Injectable()
export class AppealsService {
  constructor(private readonly storage: StorageService) {}

  get(id: number): Appeal | undefined {
    return this.storage.db.appeals.find((a) => a.id === id);
  }

  /** Foydalanuvchining so'nggi murojaatlari (yangisi birinchi) */
  byUser(userId: number, limit = 5): Appeal[] {
    return this.storage.db.appeals
      .filter((a) => a.userId === userId)
      .slice(-limit)
      .reverse();
  }

  countByUser(userId: number): number {
    return this.storage.db.appeals.filter((a) => a.userId === userId).length;
  }

  /** Ochiq (hali yopilmagan) murojaatlar, eskisi birinchi */
  open(limit = 10): Appeal[] {
    return this.storage.db.appeals.filter((a) => a.status === 'new' || a.status === 'in_progress').slice(0, limit);
  }

  /** Foydalanuvchi limitga yetdimi? */
  isRateLimited(userId: number): boolean {
    const since = Date.now() - RATE_LIMIT.windowMs;
    const recent = this.storage.db.appeals.filter((a) => a.userId === userId && Date.parse(a.createdAt) >= since);
    return recent.length >= RATE_LIMIT.count;
  }

  /** Qoralamadan murojaat yaratadi. Qoralama to'liq bo'lmasa null. */
  async create(user: BotUser, draft: AppealDraft | undefined): Promise<Appeal | null> {
    if (!draft?.category || !draft.text) return null;
    const now = new Date().toISOString();
    const db = this.storage.db;
    const appeal: Appeal = {
      id: ++db.lastAppealId,
      userId: user.id,
      userName: [user.firstName, user.lastName].filter(Boolean).join(' '),
      username: user.username,
      phone: user.phone,
      category: draft.category,
      text: draft.text,
      attachment: draft.attachment,
      status: 'new',
      replies: [],
      createdAt: now,
      updatedAt: now,
    };
    db.appeals.push(appeal);
    await this.storage.save();
    return appeal;
  }

  async setStatus(id: number, status: AppealStatus): Promise<Appeal | null> {
    const appeal = this.get(id);
    if (!appeal) return null;
    appeal.status = status;
    appeal.updatedAt = new Date().toISOString();
    await this.storage.save();
    return appeal;
  }

  /** Admin javobini saqlaydi va murojaatni "javob berildi" qiladi (agar hali hal qilinmagan/rad etilmagan bo'lsa) */
  async addReply(id: number, adminId: number, text: string): Promise<Appeal | null> {
    const appeal = this.get(id);
    if (!appeal) return null;
    const now = new Date().toISOString();
    appeal.replies.push({ text, adminId, at: now });
    if (appeal.status === 'new' || appeal.status === 'in_progress') appeal.status = 'answered';
    appeal.updatedAt = now;
    await this.storage.save();
    return appeal;
  }

  stats(): AppealStats {
    const { users, appeals } = this.storage.db;
    const list = Object.values(users);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const byStatus: Record<AppealStatus, number> = { new: 0, in_progress: 0, answered: 0, resolved: 0, rejected: 0 };
    const byCategory: Record<string, number> = {};
    for (const a of appeals) {
      byStatus[a.status]++;
      byCategory[a.category] = (byCategory[a.category] ?? 0) + 1;
    }
    return {
      users: list.length,
      activeWeek: list.filter((u) => Date.parse(u.lastSeenAt) >= weekAgo).length,
      blocked: list.filter((u) => u.blocked).length,
      total: appeals.length,
      byStatus,
      byCategory,
    };
  }
}
