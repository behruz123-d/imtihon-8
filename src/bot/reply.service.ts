import { Injectable } from '@nestjs/common';
import type { Context } from 'telegraf';
import { AppealsService } from '../appeals/appeals.service';
import { NotifyService } from './notify.service';
import { texts } from './texts';

/** Admin javobi: murojaat xabariga "reply" qilsa, javob o'sha foydalanuvchiga ketadi */
@Injectable()
export class ReplyService {
  constructor(
    private readonly appeals: AppealsService,
    private readonly notify: NotifyService,
  ) {}

  /** Xabar shu mantiqda ishlangan bo'lsa true qaytaradi */
  async onAdminReply(ctx: Context, adminId: number, text: string): Promise<boolean> {
    const msg = ctx.message;
    if (!msg || !('reply_to_message' in msg) || !msg.reply_to_message) return false;

    // murojaat kartochkasi (matn) yoki biriktirilgan fayl (caption) — ikkalasida ham #m<raqam> bor
    const replied = msg.reply_to_message;
    const source = 'text' in replied ? replied.text : 'caption' in replied ? replied.caption : undefined;
    const match = source ? /#m(\d+)/.exec(source) : null;
    if (!match) return false;

    const appeal = this.appeals.get(Number(match[1]));
    if (!appeal) {
      await ctx.reply('⚠️ Murojaat topilmadi.');
      return true;
    }
    if (text.length > 3500) {
      await ctx.reply('⚠️ Javob juda uzun (3500 belgigacha). Qisqartirib qayta yuboring.');
      return true;
    }

    const delivered = await this.notify.toUser(appeal.userId, texts.replyToUser(appeal, text));
    if (!delivered) {
      await ctx.reply('⚠️ Foydalanuvchiga yuborib bo‘lmadi (bot bloklangan bo‘lishi mumkin).');
      return true;
    }
    await this.appeals.addReply(appeal.id, adminId, text);
    await ctx.reply(`✅ Javob yuborildi (№${appeal.id}).`);
    return true;
  }
}
