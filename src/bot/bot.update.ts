import { UseFilters } from '@nestjs/common';
import { Command, Ctx, Hears, Help, On, Start, Update } from 'nestjs-telegraf';
import type { Context } from 'telegraf';
import { AppealsService } from '../appeals/appeals.service';
import { UsersService } from '../users/users.service';
import { AdminService } from './admin.service';
import { AppealFlowService } from './appeal-flow.service';
import { TelegrafExceptionFilter } from './bot.filter';
import { fromOf, HTML, textOf } from './helpers';
import { mainKeyboard, MENU } from './keyboards';
import { NotifyService } from './notify.service';
import { ReplyService } from './reply.service';
import { texts } from './texts';

/**
 * Asosiy "router": /buyruqlar, menyu tugmalari va matnli xabarlar.
 * Eslatma: `@On('text')` ENG OXIRIDA turishi shart (handlerlar yozilgan tartibda tekshiriladi).
 */
@Update()
@UseFilters(TelegrafExceptionFilter)
export class BotUpdate {
  constructor(
    private readonly users: UsersService,
    private readonly appeals: AppealsService,
    private readonly flow: AppealFlowService,
    private readonly reply: ReplyService,
    private readonly admin: AdminService,
    private readonly notify: NotifyService,
  ) {}

  /** Menyu bosilganda jarayon (murojaat yozish) bekor qilinadi */
  private async enter(ctx: Context) {
    const user = await this.users.touch(fromOf(ctx));
    if (user.state !== 'idle') await this.users.setState(user, 'idle');
    return user;
  }

  // ------------------------------------------------------------ /start, /help
  @Start()
  async onStart(@Ctx() ctx: Context) {
    const user = await this.enter(ctx);
    await ctx.reply(texts.welcome(user.firstName), { ...HTML, ...mainKeyboard() });
  }

  @Help()
  async onHelp(@Ctx() ctx: Context) {
    const user = await this.enter(ctx);
    await ctx.reply(texts.help(this.notify.isAdmin(user.id)), { ...HTML, ...mainKeyboard() });
  }

  @Hears(MENU.help)
  async onHelpButton(@Ctx() ctx: Context) {
    await this.onHelp(ctx);
  }

  // ------------------------------------------------------------ yangi murojaat
  @Command('new')
  async onNewCommand(@Ctx() ctx: Context) {
    await this.startAppeal(ctx);
  }

  @Hears(MENU.send)
  async onNewButton(@Ctx() ctx: Context) {
    await this.startAppeal(ctx);
  }

  private async startAppeal(ctx: Context) {
    const user = await this.enter(ctx);
    await this.flow.start(ctx, user);
  }

  // ------------------------------------------------------------ murojaatlarim, profil
  @Command('my')
  async onMyCommand(@Ctx() ctx: Context) {
    await this.showMine(ctx);
  }

  @Hears(MENU.mine)
  async onMyButton(@Ctx() ctx: Context) {
    await this.showMine(ctx);
  }

  private async showMine(ctx: Context) {
    const user = await this.enter(ctx);
    await ctx.reply(texts.myAppeals(this.appeals.byUser(user.id)), { ...HTML, ...mainKeyboard() });
  }

  @Command('profile')
  async onProfileCommand(@Ctx() ctx: Context) {
    await this.showProfile(ctx);
  }

  @Hears(MENU.profile)
  async onProfileButton(@Ctx() ctx: Context) {
    await this.showProfile(ctx);
  }

  private async showProfile(ctx: Context) {
    const user = await this.enter(ctx);
    await ctx.reply(texts.profile(user, this.appeals.countByUser(user.id)), { ...HTML, ...mainKeyboard() });
  }

  /** "❌ Bekor qilish" (reply tugma) */
  @Hears(MENU.cancel)
  async onCancelButton(@Ctx() ctx: Context) {
    const user = await this.users.touch(fromOf(ctx));
    await this.flow.cancel(ctx, user);
  }

  // ------------------------------------------------------------ admin buyruqlari
  @Command('stats')
  async onStats(@Ctx() ctx: Context) {
    if (!this.notify.isAdmin(fromOf(ctx).id)) return;
    await this.admin.stats(ctx);
  }

  @Command('open')
  async onOpen(@Ctx() ctx: Context) {
    if (!this.notify.isAdmin(fromOf(ctx).id)) return;
    await this.admin.open(ctx);
  }

  @Command('appeal')
  async onAppeal(@Ctx() ctx: Context) {
    if (!this.notify.isAdmin(fromOf(ctx).id)) return;
    const arg = (textOf(ctx) ?? '').replace(/^\/appeal(@\w+)?\s*/i, '').trim();
    await this.admin.show(ctx, arg);
  }

  @Command('broadcast')
  async onBroadcast(@Ctx() ctx: Context) {
    if (!this.notify.isAdmin(fromOf(ctx).id)) return;
    const text = (textOf(ctx) ?? '').replace(/^\/broadcast(@\w+)?\s*/i, '').trim();
    if (!text) {
      await ctx.reply('Foydalanish: <code>/broadcast Matn</code>', HTML);
      return;
    }
    await this.admin.broadcast(ctx, text);
  }

  // ------------------------------------------------------------ kontakt
  @On('contact')
  async onContact(@Ctx() ctx: Context) {
    const msg = ctx.message;
    if (!msg || !('contact' in msg)) return;
    const user = await this.users.touch(fromOf(ctx));
    // boshqa odamning kontaktini o'ziniki qilib yubora olmasin
    if (msg.contact.user_id !== user.id) {
      await ctx.reply('⚠️ Iltimos, pastdagi “📱 Kontakt ulashish” tugmasi orqali o‘z raqamingizni yuboring.', mainKeyboard());
      return;
    }
    await this.users.setPhone(user, msg.contact.phone_number);
    await ctx.reply('✅ Rahmat! Raqamingiz saqlandi.', mainKeyboard());
    if (!this.notify.isAdmin(user.id)) await this.notify.toAdmins(texts.contactToAdmin(user));
  }

  // ------------------------------------------------------------ boshqa matnlar (ENG OXIRIDA!)
  @On('text')
  async onText(@Ctx() ctx: Context) {
    const text = textOf(ctx);
    if (!text) return;
    const user = await this.users.touch(fromOf(ctx));

    // 1) admin murojaat xabariga reply qildi
    if (this.notify.isAdmin(user.id) && (await this.reply.onAdminReply(ctx, user.id, text))) return;

    // 2) foydalanuvchi murojaat yozmoqda
    if (user.state === 'appeal_text' || user.state === 'appeal_confirm') {
      await this.flow.onText(ctx, user, text);
      return;
    }

    // 3) noma'lum buyruq yoki adminning reply'siz xabari
    if (text.startsWith('/') || this.notify.isAdmin(user.id)) {
      await ctx.reply(texts.unknown(), mainKeyboard());
      return;
    }

    // 4) oddiy xabar: adminlarga kim yozgani bilan yuboriladi
    if (text.length > 3500) {
      await ctx.reply('⚠️ Xabar juda uzun (3500 belgigacha).');
      return;
    }
    const delivered = await this.notify.toAdmins(texts.chatToAdmin(user, ctx.message!.message_id, text));
    await ctx.reply(delivered > 0 ? '✅ Yuborildi, javobni shu yerda olasiz.' : '⚠️ Hozircha operator ulanmagan.', mainKeyboard());
  }
}
