/** Telegram HTML parse_mode uchun: foydalanuvchi matnini xavfsiz qiladi */
export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Uzun matnni qisqartiradi: "Salom dunyo..." */
export function truncate(value: string, max: number): string {
  const s = value.replace(/\s+/g, ' ').trim();
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
}

/** "17.12.2026 16:02" (Toshkent vaqti, UTC+5) */
export function formatDate(iso: string): string {
  const d = new Date(Date.parse(iso) + 5 * 60 * 60 * 1000);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
