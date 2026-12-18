import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import type { Context, MiddlewareFn } from 'telegraf';
import { AppealsModule } from './appeals/appeals.module';
import { BotModule } from './bot/bot.module';
import { StorageModule } from './storage/storage.module';
import { UsersModule } from './users/users.module';

/** Bot faqat shaxsiy chatda ishlaydi (guruh va kanallarni e'tiborsiz qoldiradi) */
const privateChatsOnly: MiddlewareFn<Context> = (ctx, next) => (ctx.chat?.type === 'private' ? next() : Promise.resolve());

function readToken(config: ConfigService): string {
  const token = (config.get<string>('BOT_TOKEN') ?? '').trim();
  if (!/^\d+:[\w-]{30,}$/.test(token)) {
    throw new Error(
      'BOT_TOKEN topilmadi yoki noto‘g‘ri. Telegramda @BotFather ga /newbot yozing, tokenni olib .env faylidagi BOT_TOKEN= ga qo‘ying.',
    );
  }
  return token;
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TelegrafModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        token: readToken(config),
        middlewares: [privateChatsOnly],
      }),
    }),
    StorageModule,
    UsersModule,
    AppealsModule,
    BotModule,
  ],
})
export class AppModule {}
