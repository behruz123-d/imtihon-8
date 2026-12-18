import { Injectable, Logger } from '@nestjs/common';
import type { Context } from 'telegraf';
import { AppealsService } from '../appeals/appeals.service';
import type { AppealCategory } from '../shared/types';
import { escapeHtml, sleep } from '../shared/utils';
import { UsersService } from '../users/users.service';
import { HTML } from './helpers';
import { adminKeyboard, CATEGORY_LABEL } from './keyboards';
import { NotifyService } from './notify.service';
import { texts } from './texts';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly users: UsersService,
    private readonly appeals: AppealsService,
    private readonly notify: NotifyService,
  ) {}

  async stats(ctx: Context): Promise<void> {
    const s = this.appeals.stats();
    const cats = (Object.keys(CATEGORY_LABEL) as AppealCategory[]).map((c) => `${CATEGORY_LABEL[c]}: ${s.byCategory[c] ?? 0}`);
    await ctx.reply(
      [
        '📊 <b>Statistika</b>',
        '',
        `👥 Foydalanuvchilar: <b>${s.users}</b> (7 kunda faol: ${s.activeWeek}, bloklagan: ${s.blocked})`,
        '',
        `📨 Murojaatlar: <b>${s.total}</b>`,
        `🕐 Yangi: ${s.byStatus.new}`,
        `⏳ Ko‘rib chiqilmoqda: ${s.byStatus.in_progress}`,
        `💬 Javob berilgan: ${s.byStatus.answered}`,
        `✅ Hal qilingan: ${s.byStatus.resolved}`,
        `❌ Rad etilgan: ${s.byStatus.rejected}`,
        '',
        ...cats,
      ].join('\n'),
      HTML,
    );
  }

  /** /open — hali yopilmagan murojaatlar */
  async open(ctx: Context): Promise<void> {
    const list = this.appeals.open(10);
    if (list.length === 0) {
      await ctx.reply('🎉 Ochiq murojaatlar yo‘q.');
      return;
    }
    await ctx.reply(`📂 Ochiq murojaatlar: <b>${list.length}</b> ta (eng eskilari)`, HTML);
    for (const a of list) {
      await ctx.reply(texts.adminAppeal(a), { ...HTML, ...adminKeyboard(a) });
      await sleep(50);
    }
  }

  /** /appeal 12 */
  async show(ctx: Context, idText: string): Promise<void> {
    const id = Number(idText);
    const appeal = Number.isInteger(id) ? this.appeals.get(id) : undefined;
    if (!appeal) {
      await ctx.reply('Foydalanish: <code>/appeal 12</code> (murojaat topilmadi yoki raqam noto‘g‘ri)', HTML);
      return;
    }
    await ctx.reply(texts.adminAppeal(appeal), { ...HTML, ...adminKeyboard(appeal) });
  }

  /** Barcha (bloklamagan) foydalanuvchilarga xabar. Telegram limiti (~30 xabar/soniya) uchun sekinlatiladi. */
  async broadcast(ctx: Context, text: string): Promise<void> {
    const recipients = this.users.all().filter((u) => !u.blocked);
    await ctx.reply(`📣 ${recipients.length} ta foydalanuvchiga yuborilmoqda...`);

    let sent = 0;
    let failed = 0;
    for (const user of recipients) {
      const ok = await this.notify.toUser(user.id, `📣 ${escapeHtml(text)}`);
      if (ok) sent++;
      else failed++;
      await sleep(50);
    }

    this.logger.log(`Broadcast: ${sent} yuborildi, ${failed} xato`);
    await ctx.reply(`✅ Tugadi.\nYuborildi: <b>${sent}</b>\nYetib bormadi: <b>${failed}</b>`, HTML);
  }
}
