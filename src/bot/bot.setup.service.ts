import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectBot } from 'nestjs-telegraf';
import type { Context, Telegraf } from 'telegraf';
import { NotifyService } from './notify.service';

const USER_COMMANDS = [
  { command: 'start', description: 'Botni boshlash' },
  { command: 'new', description: 'Yangi murojaat' },
  { command: 'my', description: 'Murojaatlarim' },
  { command: 'profile', description: 'Profil' },
  { command: 'help', description: 'Yordam' },
];

const ADMIN_COMMANDS = [
  ...USER_COMMANDS,
  { command: 'open', description: 'Ochiq murojaatlar' },
  { command: 'appeal', description: 'Murojaatni ko‘rish: /appeal 12' },
  { command: 'stats', description: 'Statistika' },
  { command: 'broadcast', description: 'Hammaga xabar' },
];

/** Bot ishga tushganda: tokenni tekshiradi va "/" menyusini o'rnatadi */
@Injectable()
export class BotSetupService implements OnApplicationBootstrap {
  private readonly logger = new Logger('BotSetup');

  constructor(
    @InjectBot() private readonly bot: Telegraf<Context>,
    private readonly notify: NotifyService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const me = await this.bot.telegram.getMe();
      this.logger.log(`🤖 Bot ulandi: @${me.username}  →  https://t.me/${me.username}`);
      await this.bot.telegram.setMyCommands(USER_COMMANDS);
    } catch (e) {
      this.logger.error(`Botga ulanib bo‘lmadi: ${(e as Error).message}. BOT_TOKEN to‘g‘riligini tekshiring.`);
      return;
    }

    // adminlarga kengaytirilgan menyu (admin botga hali /start bosmagan bo'lsa, Telegram rad etadi — muhim emas)
    for (const id of this.notify.adminIds) {
      await this.bot.telegram.setMyCommands(ADMIN_COMMANDS, { scope: { type: 'chat', chat_id: id } }).catch(() => undefined);
    }
  }
}
