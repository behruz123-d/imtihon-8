import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { TelegrafArgumentsHost } from 'nestjs-telegraf';
import type { Context } from 'telegraf';

/** Handler ichidagi har qanday xato botni yiqitmaydi: loglanadi va foydalanuvchiga xabar beriladi */
@Catch()
export class TelegrafExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Bot');

  async catch(exception: Error, host: ArgumentsHost): Promise<void> {
    this.logger.error(exception.message, exception.stack);
    const ctx = TelegrafArgumentsHost.create(host).getContext<Context>();
    try {
      if (ctx.callbackQuery) await ctx.answerCbQuery('⚠️ Xatolik yuz berdi');
      else await ctx.reply('⚠️ Kutilmagan xatolik yuz berdi. Birozdan keyin qayta urinib ko‘ring.');
    } catch {
      /* foydalanuvchi botni bloklagan bo'lishi mumkin */
    }
  }
}
