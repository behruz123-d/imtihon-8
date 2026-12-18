import { UseFilters } from '@nestjs/common';
import { Action, Ctx, On, Update } from 'nestjs-telegraf';
import type { Context } from 'telegraf';
import { AppealsService } from '../appeals/appeals.service';
import type { AppealCategory, AppealStatus } from '../shared/types';
import { UsersService } from '../users/users.service';
import { AppealFlowService } from './appeal-flow.service';
import { TelegrafExceptionFilter } from './bot.filter';
import { fromOf, safeEdit, type ActionContext } from './helpers';
import { adminKeyboard, mainKeyboard } from './keyboards';
import { NotifyService } from './notify.service';
import { STATUS_LABEL, texts } from './texts';

/** Murojaat tugmalari (tur, tasdiqlash), fayllar va admin tugmalari */
@Update()
@UseFilters(TelegrafExceptionFilter)
export class AppealUpdate {
  constructor(
    private readonly users: UsersService,
    private readonly appeals: AppealsService,
    private readonly flow: AppealFlowService,
    private readonly notify: NotifyService,
  ) {}

  @Action(/^ap:cat:(complaint|suggestion|question|other)$/)
  async onCategory(@Ctx() ctx: ActionContext) {
    const user = await this.users.touch(fromOf(ctx));
    await this.flow.onCategory(ctx, user, ctx.match[1] as AppealCategory);
  }

  @Action('ap:confirm')
  async onConfirm(@Ctx() ctx: Context) {
    const user = await this.users.touch(fromOf(ctx));
    await this.flow.confirm(ctx, user);
  }

  @Action('ap:cancel')
  async onCancel(@Ctx() ctx: Context) {
    const user = await this.users.touch(fromOf(ctx));
    await this.flow.cancel(ctx, user);
  }

  // ------------------------------------------------------------ biriktirilgan fayllar
  @On('photo')
  async onPhoto(@Ctx() ctx: Context) {
    const msg = ctx.message;
    if (!msg || !('photo' in msg)) return;
    const user = await this.users.touch(fromOf(ctx));
    const best = msg.photo[msg.photo.length - 1]; // eng katta o'lcham
    await this.onFile(ctx, user, { type: 'photo', fileId: best.file_id }, 'caption' in msg ? msg.caption : undefined);
  }

  @On('document')
  async onDocument(@Ctx() ctx: Context) {
    const msg = ctx.message;
    if (!msg || !('document' in msg)) return;
    const user = await this.users.touch(fromOf(ctx));
    await this.onFile(ctx, user, { type: 'document', fileId: msg.document.file_id, fileName: msg.document.file_name }, 'caption' in msg ? msg.caption : undefined);
  }

  private async onFile(ctx: Context, user: Awaited<ReturnType<UsersService['touch']>>, attachment: Parameters<AppealFlowService['onAttachment']>[2], caption?: string) {
    if (user.state !== 'appeal_text' && user.state !== 'appeal_confirm') {
      await ctx.reply(texts.unknown(), mainKeyboard());
      return;
    }
    await this.flow.onAttachment(ctx, user, attachment, caption);
  }

  // ------------------------------------------------------------ admin tugmalari
  @Action(/^adm:(in_progress|resolved|rejected):(\d+)$/)
  async onAdminStatus(@Ctx() ctx: ActionContext) {
    if (!this.notify.isAdmin(fromOf(ctx).id)) {
      await ctx.answerCbQuery('⛔ Ruxsat yo‘q', { show_alert: true });
      return;
    }

    const [, status, idText] = ctx.match;
    const appeal = this.appeals.get(Number(idText));
    if (!appeal) {
      await ctx.answerCbQuery('Murojaat topilmadi', { show_alert: true });
      return;
    }

    // boshqa admin allaqachon yopgan bo'lsa, joriy holatni ko'rsatamiz
    if (appeal.status === 'resolved' || appeal.status === 'rejected') {
      await ctx.answerCbQuery(`Allaqachon: ${STATUS_LABEL[appeal.status]}`, { show_alert: true });
      await safeEdit(ctx, texts.adminAppeal(appeal), adminKeyboard(appeal));
      return;
    }

    const updated = await this.appeals.setStatus(appeal.id, status as AppealStatus);
    if (!updated) return;

    await ctx.answerCbQuery('Yangilandi ✅');
    await safeEdit(ctx, texts.adminAppeal(updated), adminKeyboard(updated));
    await this.notify.toUser(updated.userId, texts.statusToUser(updated));
  }
}
