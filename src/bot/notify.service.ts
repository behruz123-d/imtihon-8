import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectBot } from 'nestjs-telegraf';
import type { Context, Telegraf, Telegram } from 'telegraf';
import type { Appeal } from '../shared/types';
import { UsersService } from '../users/users.service';
import { HTML } from './helpers';
import { adminKeyboard } from './keyboards';
import { texts } from './texts';

type SendExtra = Parameters<Telegram['sendMessage']>[2];

/** Adminlarga va foydalanuvchilarga xabar yuborish */
@Injectable()
export class NotifyService {
  private readonly logger = new Logger(NotifyService.name);
  readonly adminIds: number[];

  constructor(
    config: ConfigService,
    private readonly users: UsersService,
    @InjectBot() private readonly bot: Telegraf<Context>,
  ) {
    this.adminIds = (config.get<string>('ADMIN_IDS') ?? '')
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);
    if (this.adminIds.length === 0) {
      this.logger.warn('ADMIN_IDS bo‘sh: murojaatlar hech kimga yuborilmaydi. .env ni to‘ldiring.');
    }
  }

  isAdmin(userId: number): boolean {
    return this.adminIds.includes(userId);
  }

  /** Foydalanuvchiga xabar. Bot bloklangan bo'lsa false qaytaradi va belgilab qo'yadi. */
  async toUser(userId: number, text: string, extra?: SendExtra): Promise<boolean> {
    try {
      await this.bot.telegram.sendMessage(userId, text, { ...HTML, ...extra });
      return true;
    } catch (e) {
      const code = (e as { response?: { error_code?: number } }).response?.error_code;
      if (code === 403) await this.users.setBlocked(userId, true);
      else this.logger.warn(`Xabar yuborilmadi (${userId}): ${(e as Error).message}`);
      return false;
    }
  }

  /** Matnni barcha adminlarga yuboradi; nechtasiga yetganini qaytaradi */
  async toAdmins(text: string): Promise<number> {
    let delivered = 0;
    for (const adminId of this.adminIds) {
      if (await this.toUser(adminId, text)) delivered++;
    }
    return delivered;
  }

  /** Yangi murojaatni barcha adminlarga yuboradi (biriktirilgan fayl bilan); nechtasiga yetganini qaytaradi */
  async appealToAdmins(appeal: Appeal): Promise<number> {
    let delivered = 0;
    for (const adminId of this.adminIds) {
      const ok = await this.toUser(adminId, texts.adminAppeal(appeal), adminKeyboard(appeal));
      if (!ok) continue;
      delivered++;
      await this.sendAttachment(adminId, appeal);
    }
    return delivered;
  }

  private async sendAttachment(adminId: number, appeal: Appeal): Promise<void> {
    const file = appeal.attachment;
    if (!file) return;
    const extra = { caption: texts.attachmentCaption(appeal) };
    try {
      if (file.type === 'photo') await this.bot.telegram.sendPhoto(adminId, file.fileId, extra);
      else await this.bot.telegram.sendDocument(adminId, file.fileId, extra);
    } catch (e) {
      this.logger.warn(`Fayl adminga yuborilmadi (${adminId}): ${(e as Error).message}`);
    }
  }
}
