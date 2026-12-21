import { Injectable } from '@nestjs/common';
import { StorageService } from '../storage/storage.service';
import type { AppealDraft, BotUser, TgFrom, UserState } from '../shared/types';

@Injectable()
export class UsersService {
  constructor(private readonly storage: StorageService) {}

  /** Foydalanuvchini topadi yoki yaratadi; ism/username o'zgargan bo'lsa yangilaydi */
  async touch(from: TgFrom): Promise<BotUser> {
    const key = String(from.id);
    const now = new Date().toISOString();
    let user = this.storage.db.users[key];
    let dirty = false;

    if (!user) {
      user = {
        id: from.id,
        firstName: from.first_name,
        lastName: from.last_name,
        username: from.username,
        state: 'idle',
        blocked: false,
        joinedAt: now,
        lastSeenAt: now,
      };
      this.storage.db.users[key] = user;
      dirty = true;
    } else {
      if (user.firstName !== from.first_name || user.lastName !== from.last_name || user.username !== from.username || user.blocked) {
        user.firstName = from.first_name;
        user.lastName = from.last_name;
        user.username = from.username;
        user.blocked = false; // yozgan bo'lsa, botni blokdan chiqargan
        dirty = true;
      }
      if (Date.now() - Date.parse(user.lastSeenAt) > 60_000) {
        user.lastSeenAt = now;
        dirty = true;
      }
    }

    if (dirty) await this.storage.save();
    return user;
  }

  find(id: number): BotUser | undefined {
    return this.storage.db.users[String(id)];
  }

  all(): BotUser[] {
    return Object.values(this.storage.db.users);
  }

  async setState(user: BotUser, state: UserState): Promise<void> {
    user.state = state;
    if (state === 'idle') delete user.draft;
    await this.storage.save();
  }

  async setDraft(user: BotUser, patch: AppealDraft): Promise<void> {
    user.draft = { ...user.draft, ...patch };
    await this.storage.save();
  }

  async setPhone(user: BotUser, phone: string): Promise<void> {
    user.phone = phone.startsWith('+') ? phone : `+${phone}`;
    await this.storage.save();
  }

  async setBlocked(userId: number, blocked: boolean): Promise<void> {
    const user = this.find(userId);
    if (!user || user.blocked === blocked) return;
    user.blocked = blocked;
    await this.storage.save();
  }
}
