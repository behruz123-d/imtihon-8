import { Markup } from 'telegraf';
import type { Appeal, AppealCategory } from '../shared/types';

/** Asosiy menyu tugmalari (Hears shu matnlarga javob beradi) */
export const MENU = {
  send: '📝 Murojaat yuborish',
  mine: '📋 Murojaatlarim',
  profile: '👤 Profil',
  help: '❓ Yordam',
  contact: '📱 Kontakt ulashish',
  cancel: '❌ Bekor qilish',
} as const;

export const CATEGORY_LABEL: Record<AppealCategory, string> = {
  complaint: '😠 Shikoyat',
  suggestion: '💡 Taklif',
  question: '❓ Savol',
  other: '📌 Boshqa',
};

export const mainKeyboard = () => Markup.keyboard([[MENU.send], [MENU.mine, MENU.profile], [Markup.button.contactRequest(MENU.contact), MENU.help]]).resize();

export const cancelKeyboard = () => Markup.keyboard([[MENU.cancel]]).resize();

export const categoryKeyboard = () =>
  Markup.inlineKeyboard([
    [Markup.button.callback(CATEGORY_LABEL.complaint, 'ap:cat:complaint'), Markup.button.callback(CATEGORY_LABEL.suggestion, 'ap:cat:suggestion')],
    [Markup.button.callback(CATEGORY_LABEL.question, 'ap:cat:question'), Markup.button.callback(CATEGORY_LABEL.other, 'ap:cat:other')],
    [Markup.button.callback('❌ Bekor qilish', 'ap:cancel')],
  ]);

export const confirmKeyboard = () =>
  Markup.inlineKeyboard([[Markup.button.callback('✅ Yuborish', 'ap:confirm'), Markup.button.callback('❌ Bekor qilish', 'ap:cancel')]]);

/** Admin tugmalari: faqat hali mumkin bo'lgan amallar ko'rsatiladi */
export const adminKeyboard = (appeal: Appeal) => {
  if (appeal.status === 'resolved' || appeal.status === 'rejected') return Markup.inlineKeyboard([]);
  const row = [];
  if (appeal.status === 'new') row.push(Markup.button.callback('⏳ Ko‘rib chiqish', `adm:in_progress:${appeal.id}`));
  row.push(Markup.button.callback('✅ Hal qilindi', `adm:resolved:${appeal.id}`));
  row.push(Markup.button.callback('❌ Rad etish', `adm:rejected:${appeal.id}`));
  return Markup.inlineKeyboard([row]);
};
