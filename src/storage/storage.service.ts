import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { promises as fs } from 'fs';
import { dirname, join } from 'path';
import type { Db } from '../shared/types';

const FILE = join(process.cwd(), 'data', 'db.json');

/**
 * Nol sozlamali "baza": ma'lumotlar xotirada turadi va `data/db.json` fayliga yoziladi.
 * Bot bitta jarayonda ishlagani uchun bu yetarli. Kerak bo'lsa PostgreSQL/MongoDB ga almashtirish
 * uchun faqat shu servis (va UsersService/AppealsService) o'zgaradi.
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private data: Db = { users: {}, appeals: [], lastAppealId: 0 };
  private writing: Promise<void> = Promise.resolve();

  async onModuleInit() {
    let raw: string;
    try {
      raw = await fs.readFile(FILE, 'utf8');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') this.logger.error(`db.json o'qilmadi: ${(e as Error).message}`);
      return; // fayl yo'q: bo'sh bazadan boshlaymiz
    }

    try {
      const parsed = JSON.parse(raw) as Partial<Db>;
      this.data = { users: parsed.users ?? {}, appeals: parsed.appeals ?? [], lastAppealId: parsed.lastAppealId ?? 0 };
      this.logger.log(`Baza yuklandi: ${Object.keys(this.data.users).length} foydalanuvchi, ${this.data.appeals.length} murojaat`);
    } catch {
      // buzilgan fayl ustiga yozib yubormaymiz: zaxira nusxa qilib qo'yamiz
      const backup = join(dirname(FILE), `db.corrupt-${Date.now()}.json`);
      await fs.rename(FILE, backup).catch(() => undefined);
      this.logger.error(`db.json buzilgan. Zaxira: ${backup}. Bo'sh baza bilan boshlandi.`);
    }
  }

  get db(): Db {
    return this.data;
  }

  /** Xotiradagi o'zgarishlarni faylga yozadi (yozuvlar ketma-ket va atomik) */
  save(): Promise<void> {
    const snapshot = JSON.stringify(this.data, null, 2);
    this.writing = this.writing
      .catch(() => undefined)
      .then(async () => {
        await fs.mkdir(dirname(FILE), { recursive: true });
        const tmp = `${FILE}.tmp`;
        await fs.writeFile(tmp, snapshot, 'utf8');
        await fs.rename(tmp, FILE);
      })
      .catch((e: Error) => this.logger.error(`db.json yozilmadi: ${e.message}`));
    return this.writing;
  }
}
