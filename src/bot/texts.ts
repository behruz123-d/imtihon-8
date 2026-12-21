import type { Appeal, AppealDraft, AppealStatus, BotUser } from '../shared/types';
import { escapeHtml, formatDate, truncate } from '../shared/utils';
import { CATEGORY_LABEL } from './keyboards';

export const TEXT_LIMIT = { min: 10, max: 2000 };

export const STATUS_LABEL: Record<AppealStatus, string> = {
  new: '🕐 Yangi',
  in_progress: '⏳ Ko‘rib chiqilmoqda',
  answered: '💬 Javob berilgan',
  resolved: '✅ Hal qilindi',
  rejected: '❌ Rad etildi',
};

const fullName = (u: { firstName: string; lastName?: string }) => escapeHtml([u.firstName, u.lastName].filter(Boolean).join(' '));

/** Kim yozgani: ism, username, telefon */
const userCard = (u: BotUser) =>
  [
    `👤 <a href="tg://user?id=${u.id}">${fullName(u)}</a>${u.username ? ` (@${escapeHtml(u.username)})` : ''}`,
    `📱 ${u.phone ? escapeHtml(u.phone) : 'kontakt ulashilmagan'}`,
    `🆔 <code>${u.id}</code>`,
  ].join('\n');

export const texts = {
  welcome: (name: string) =>
    [
      `👋 Assalomu alaykum, <b>${escapeHtml(name)}</b>!`,
      '',
      'Bu — <b>Murojaat boti</b>. Shikoyat, taklif yoki savolingizni shu yerda yozing, operatorlarimiz ko‘rib chiqib, javob beradi.',
      '',
      'Boshlash uchun “📝 Murojaat yuborish” tugmasini bosing 👇',
    ].join('\n'),

  help: (isAdmin: boolean) =>
    [
      '❓ <b>Yordam</b>',
      '',
      '/start — botni qayta boshlash',
      '/new — yangi murojaat yuborish',
      '/my — murojaatlarim va ularning holati',
      '/profile — profil',
      '/help — shu yordam',
      '',
      '💬 Oddiy xabar yozsangiz ham operatorga yetib boradi.',
      '📱 Kontakt ulashish — telefon raqamingizni yuborish',
      'Murojaatga rasm yoki fayl ham biriktirishingiz mumkin 📎',
      ...(isAdmin
        ? [
            '',
            '🛡 <b>Admin buyruqlari</b>',
            '/open — ochiq murojaatlar',
            '/appeal <i>raqam</i> — murojaatni ko‘rish',
            '/stats — statistika',
            '/broadcast <i>matn</i> — hammaga xabar yuborish',
            '',
            'Murojaatga javob berish uchun uning xabariga <b>reply</b> qiling.',
          ]
        : []),
    ].join('\n'),

  unknown: () => '🤔 Tushunmadim. Murojaat yuborish uchun pastdagi “📝 Murojaat yuborish” tugmasini bosing yoki /help ni bosing.',

  /** Adminga: oddiy xabar va uni kim yozgani. Birinchi qatordagi #u... orqali reply egasiga qaytadi */
  chatToAdmin: (user: BotUser, messageId: number, text: string) =>
    [
      `💬 #u${user.id}_${messageId}`,
      userCard(user),
      '',
      escapeHtml(text),
      '',
      '↩️ Javob berish uchun shu xabarga <b>reply</b> qiling.',
    ].join('\n'),

  contactToAdmin: (user: BotUser) => ['📱 <b>Kontakt ulashildi</b>', userCard(user)].join('\n'),

  chooseCategory: () => '📝 <b>Murojaat turini tanlang:</b>',

  askText: (category: AppealDraft['category']) =>
    [
      `${category ? CATEGORY_LABEL[category] : '📝 Murojaat'} tanlandi.`,
      '',
      `✍️ <b>Murojaatingizni yozing</b> (${TEXT_LIMIT.min}–${TEXT_LIMIT.max} belgi).`,
      'Rasm yoki fayl biriktirmoqchi bo‘lsangiz, uni izoh (caption) bilan yuboring.',
    ].join('\n'),

  badText: () => `⚠️ Matn ${TEXT_LIMIT.min} dan ${TEXT_LIMIT.max} tagacha belgidan iborat bo‘lishi kerak. Iltimos, qayta yozing.`,

  needTextForFile: () => '📎 Fayl qabul qilindi. Endi murojaat matnini yozing.',

  preview: (draft: AppealDraft) =>
    [
      '🧾 <b>Murojaatni tekshiring</b>',
      '',
      `Turi: <b>${draft.category ? CATEGORY_LABEL[draft.category] : '—'}</b>`,
      '',
      escapeHtml(draft.text ?? ''),
      ...(draft.attachment ? ['', `📎 Biriktirilgan: ${draft.attachment.type === 'photo' ? 'rasm' : escapeHtml(draft.attachment.fileName ?? 'fayl')}`] : []),
      '',
      'Yuborasizmi? Matnni o‘zgartirish uchun yangi matn yozing.',
    ].join('\n'),

  rateLimited: () => '⏳ Siz juda ko‘p murojaat yubordingiz. Iltimos, bir necha daqiqadan keyin qayta urinib ko‘ring.',

  cancelled: () => '❌ Bekor qilindi.',

  appealCreated: (a: Appeal) =>
    [
      `🎉 <b>Murojaatingiz qabul qilindi!</b>`,
      '',
      `Raqami: <b>№${a.id}</b>`,
      `Holati: ${STATUS_LABEL[a.status]}`,
      '',
      'Javob kelishi bilan sizga shu yerda xabar beramiz. Holatni “📋 Murojaatlarim” bo‘limida ko‘rishingiz mumkin.',
    ].join('\n'),

  noOperator: () => '\n\n⚠️ Hozircha operator ulanmagan, lekin murojaatingiz saqlandi va ko‘rib chiqiladi.',

  myAppeals: (list: Appeal[]) =>
    list.length === 0
      ? '📋 Hali murojaatlaringiz yo‘q. “📝 Murojaat yuborish” orqali birinchisini yuboring!'
      : [
          '📋 <b>So‘nggi murojaatlaringiz</b>',
          '',
          ...list.map((a) => {
            const last = a.replies[a.replies.length - 1];
            return [
              `<b>№${a.id}</b> · ${CATEGORY_LABEL[a.category]} · ${formatDate(a.createdAt)}`,
              escapeHtml(truncate(a.text, 80)),
              `Holati: ${STATUS_LABEL[a.status]}`,
              ...(last ? [`💬 Javob: ${escapeHtml(truncate(last.text, 300))}`] : []),
              '',
            ].join('\n');
          }),
        ].join('\n'),

  profile: (user: BotUser, appealsCount: number) =>
    [
      '👤 <b>Profil</b>',
      '',
      `Ism: <b>${fullName(user)}</b>`,
      user.username ? `Username: @${escapeHtml(user.username)}` : null,
      user.phone ? `Telefon: ${escapeHtml(user.phone)}` : null,
      `ID: <code>${user.id}</code>`,
      `Ro'yxatdan o'tgan: ${formatDate(user.joinedAt)}`,
      '',
      `📋 Murojaatlar: <b>${appealsCount}</b> ta`,
    ]
      .filter((line): line is string => line !== null)
      .join('\n'),

  /** Adminga ko'rinadigan murojaat kartochkasi */
  adminAppeal: (a: Appeal) =>
    [
      `📨 <b>Murojaat №${a.id}</b> · ${CATEGORY_LABEL[a.category]}`,
      `👤 <a href="tg://user?id=${a.userId}">${escapeHtml(a.userName)}</a>${a.username ? ` (@${escapeHtml(a.username)})` : ''}`,
      ...(a.phone ? [`📱 ${escapeHtml(a.phone)}`] : []),
      `🕐 ${formatDate(a.createdAt)}`,
      `📊 Holati: <b>${STATUS_LABEL[a.status]}</b>${a.replies.length ? ` · javoblar: ${a.replies.length}` : ''}`,
      `#m${a.id}`,
      '',
      escapeHtml(a.text),
      ...(a.attachment ? ['', '📎 Fayl alohida xabarda yuborilgan.'] : []),
      '',
      '↩️ Javob berish uchun shu xabarga <b>reply</b> qiling.',
    ].join('\n'),

  attachmentCaption: (a: Appeal) => `📎 Murojaat №${a.id}\n#m${a.id}`,

  replyToUser: (a: Appeal, text: string) =>
    [`💬 <b>Murojaat №${a.id} bo‘yicha javob:</b>`, '', escapeHtml(text)].join('\n'),

  statusToUser: (a: Appeal) => {
    const base = `<b>Murojaat №${a.id}</b>: ${STATUS_LABEL[a.status]}`;
    if (a.status === 'in_progress') return `${base}\nMurojaatingiz ko‘rib chiqilmoqda.`;
    if (a.status === 'resolved') return `${base}\nMurojaatingiz bo‘yicha masala hal qilindi. Rahmat!`;
    if (a.status === 'rejected') return `${base}\nAfsuski, murojaatingiz rad etildi. Savol bo‘lsa, yangi murojaat yuboring.`;
    return base;
  },
};
