import { Injectable } from '@nestjs/common';
import type { Context } from 'telegraf';
import { AppealsService } from '../appeals/appeals.service';
import type { AppealCategory, Attachment, BotUser } from '../shared/types';
import { UsersService } from '../users/users.service';
import { HTML, safeEdit } from './helpers';
import { cancelKeyboard, categoryKeyboard, confirmKeyboard, mainKeyboard } from './keyboards';
import { NotifyService } from './notify.service';
import { TEXT_LIMIT, texts } from './texts';

/**
 * Murojaat bosqichlari: tur -> matn (+ fayl) -> tasdiqlash.
 * Holat `user.state` da saqlanadi, shuning uchun bot qayta ishga tushsa ham yo'qolmaydi.
 */
@Injectable()
export class AppealFlowService {
  constructor(
    private readonly users: UsersService,
    private readonly appeals: AppealsService,
    private readonly notify: NotifyService,
  ) {}

  /** "Murojaat yuborish" bosilganda */
  async start(ctx: Context, user: BotUser): Promise<void> {
    if (this.appeals.isRateLimited(user.id)) {
      await ctx.reply(texts.rateLimited(), mainKeyboard());
      return;
    }
    await this.users.setState(user, 'idle');
    await ctx.reply(texts.chooseCategory(), { ...HTML, ...categoryKeyboard() });
  }

  /** Tur tanlandi */
  async onCategory(ctx: Context, user: BotUser, category: AppealCategory): Promise<void> {
    await ctx.answerCbQuery();
    await this.users.setState(user, 'idle'); // eski qoralamani tozalaydi
    await this.users.setDraft(user, { category });
    await this.users.setState(user, 'appeal_text');
    await ctx.reply(texts.askText(category), { ...HTML, ...cancelKeyboard() });
  }

  /** Matn keldi (appeal_text yoki appeal_confirm holatida) */
  async onText(ctx: Context, user: BotUser, text: string): Promise<void> {
    const value = text.trim();
    if (value.startsWith('/')) {
      await ctx.reply(texts.unknown(), HTML);
      return;
    }
    if (value.length < TEXT_LIMIT.min || value.length > TEXT_LIMIT.max) {
      await ctx.reply(texts.badText());
      return;
    }
    await this.users.setDraft(user, { text: value });
    await this.showPreview(ctx, user);
  }

  /** Rasm yoki fayl keldi */
  async onAttachment(ctx: Context, user: BotUser, attachment: Attachment, caption?: string): Promise<void> {
    await this.users.setDraft(user, { attachment });
    const value = caption?.trim();
    if (value && value.length >= TEXT_LIMIT.min && value.length <= TEXT_LIMIT.max) {
      await this.users.setDraft(user, { text: value });
    }
    if (user.draft?.text) await this.showPreview(ctx, user);
    else await ctx.reply(texts.needTextForFile());
  }

  private async showPreview(ctx: Context, user: BotUser): Promise<void> {
    await this.users.setState(user, 'appeal_confirm');
    await ctx.reply(texts.preview(user.draft ?? {}), { ...HTML, ...confirmKeyboard() });
  }

  /** "Yuborish" bosilganda */
  async confirm(ctx: Context, user: BotUser): Promise<void> {
    if (user.state !== 'appeal_confirm' || !user.draft?.text || !user.draft.category) {
      await ctx.answerCbQuery('Murojaat topilmadi. Qaytadan boshlang.', { show_alert: true });
      return;
    }
    if (this.appeals.isRateLimited(user.id)) {
      await ctx.answerCbQuery();
      await this.users.setState(user, 'idle');
      await ctx.reply(texts.rateLimited(), mainKeyboard());
      return;
    }

    const appeal = await this.appeals.create(user, user.draft);
    await this.users.setState(user, 'idle');
    if (!appeal) {
      await ctx.answerCbQuery('Xatolik yuz berdi', { show_alert: true });
      return;
    }

    await ctx.answerCbQuery('Yuborildi ✅');
    await safeEdit(ctx, `✅ <b>Murojaat №${appeal.id} yuborildi</b>`, { reply_markup: { inline_keyboard: [] } });

    const delivered = await this.notify.appealToAdmins(appeal);
    await ctx.reply(texts.appealCreated(appeal) + (delivered > 0 ? '' : texts.noOperator()), { ...HTML, ...mainKeyboard() });
  }

  /** Bekor qilish (inline yoki reply tugma) */
  async cancel(ctx: Context, user: BotUser): Promise<void> {
    if (ctx.callbackQuery) await ctx.answerCbQuery();
    await this.users.setState(user, 'idle');
    await ctx.reply(texts.cancelled(), mainKeyboard());
  }
}
