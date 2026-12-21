# 📨 Murojaat boti — NestJS + Telegram

Foydalanuvchi **shikoyat / taklif / savol** yuboradi (rasm yoki fayl biriktirishi mumkin), adminlarga bildirishnoma boradi,
admin xabarga **reply** qilib javob beradi — javob foydalanuvchiga avtomatik yetadi.
Stack: NestJS 11 + [nestjs-telegraf](https://github.com/nksmnf/nestjs-telegraf) (Telegraf 4) + TypeScript.

## 1. Sozlash
1. Telegramda **@BotFather** ga `/newbot` yozing → token oling.
2. **@userinfobot** dan o'z Telegram ID'ingizni bilib oling.
3. `.env.example` ni `.env` ga nusxalab to'ldiring:
   ```
   BOT_TOKEN=123456789:AAH...
   ADMIN_IDS=111111111,222222222
   ```

## 2. Ishga tushirish
```bash
npm install
npm run start:dev
```
Konsolda `🤖 Bot ulandi: @bot_username` chiqsa tayyor. Bot long polling bilan ishlaydi (domen/HTTPS kerak emas).
Bitta token bilan bir vaqtda faqat bitta nusxa ishlashi mumkin.

## Imkoniyatlar
| Kim | Nima qiladi |
|---|---|
| Foydalanuvchi | 📝 Murojaat yuborish: tur tanlash → matn (+ rasm/fayl) → tekshirib tasdiqlash |
| Foydalanuvchi | 📋 Murojaatlarim: so'nggi 5 ta, holati va admin javobi |
| Foydalanuvchi | Holat o'zgarsa yoki javob kelsa avtomatik xabar oladi |
| Admin | Yangi murojaat kartochkasi + tugmalar: ⏳ Ko'rib chiqish, ✅ Hal qilindi, ❌ Rad etish |
| Admin | Kartochkaga **reply** qilib yozsa — javob foydalanuvchiga ketadi |
| Himoya | 10 daqiqada 3 tadan ortiq murojaat yuborib bo'lmaydi (spamga qarshi) |

**Oddiy suhbat:** foydalanuvchi yozgan xabar adminlarga ismi, username va telefoni bilan boradi; admin unga **reply** qilsa, javob foydalanuvchiga ketadi. **📱 Kontakt ulashish** tugmasi raqamni saqlaydi.

**Admin buyruqlari:** `/open` — ochiq murojaatlar, `/appeal 12` — murojaatni ko'rish, `/stats` — statistika, `/broadcast Matn` — hammaga xabar.

**Holatlar:** 🕐 Yangi → ⏳ Ko'rib chiqilmoqda → 💬 Javob berilgan (reply qilinganda) → ✅ Hal qilindi / ❌ Rad etildi.

## Tuzilma
```
src/
├── main.ts, app.module.ts
├── appeals/            # murojaat mantig'i (yaratish, holat, javob, statistika, spam limiti)
├── bot/
│   ├── bot.update.ts        # /start, menyu, admin buyruqlari, matn "router"i (@On('text') eng oxirida)
│   ├── appeal.update.ts     # inline tugmalar, rasm/fayl, admin tugmalari
│   ├── appeal-flow.service.ts # tur → matn → tasdiqlash bosqichlari
│   ├── reply.service.ts     # admin reply → foydalanuvchiga javob
│   ├── notify.service.ts    # adminlarga / foydalanuvchilarga xabar
│   ├── admin.service.ts     # /stats, /open, /appeal, /broadcast
│   └── keyboards.ts, texts.ts (barcha matnlar shu yerda), helpers.ts, ...
├── users/, storage/    # foydalanuvchilar, data/db.json ga yozish
└── shared/             # tiplar, yordamchi funksiyalar
```

## Sozlash maslahatlari
- Murojaat turlari: `src/bot/keyboards.ts` (`CATEGORY_LABEL`) va `src/shared/types.ts` (`AppealCategory`).
- Matnlar: `src/bot/texts.ts`. Matn uzunligi: `TEXT_LIMIT`. Spam limiti: `src/appeals/appeals.service.ts` (`RATE_LIMIT`).
- Baza hozir `data/db.json`. PostgreSQL/MongoDB'ga o'tish uchun `storage/`, `users/`, `appeals/` servislarini almashtirish kifoya.

## Buyruqlar
| Buyruq | Tavsif |
|---|---|
| `npm run start:dev` | Rivojlantirish rejimi |
| `npm run build` va `npm run start:prod` | Production |
