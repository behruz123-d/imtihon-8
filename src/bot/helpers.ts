import type { Context } from 'telegraf';
import type { TgFrom } from '../shared/types';

/** Inline tugma bosilganda: Telegraf qo'shadigan `match` bilan */
export type ActionContext = Context & { match: RegExpExecArray };

export type EditExtra = Parameters<Context['editMessageText']>[1];

/** HTML formatlash: ctx.reply(text, { ...HTML, ...keyboard }) */
export const HTML = { parse_mode: 'HTML' as const };

export function fromOf(ctx: Context): TgFrom {
  if (!ctx.from) throw new Error('Foydalanuvchi aniqlanmadi');
  return ctx.from;
}

export function textOf(ctx: Context): string | undefined {
  const msg = ctx.message;
  return msg && 'text' in msg ? msg.text : undefined;
}

/**
 * Xabarni tahrirlaydi. Matn o'zgarmagan bo'lsa (Telegram xato beradi) e'tiborsiz qoldiradi,
 * xabarni tahrirlab bo'lmasa yangisini yuboradi.
 */
export async function safeEdit(ctx: Context, text: string, extra?: EditExtra): Promise<void> {
  try {
    await ctx.editMessageText(text, { ...HTML, ...extra });
  } catch (e) {
    const message = (e as Error).message ?? '';
    if (message.includes('message is not modified')) return;
    if (message.includes("can't be edited") || message.includes('message to edit not found')) {
      await ctx.reply(text, { ...HTML, ...extra });
      return;
    }
    throw e;
  }
}
