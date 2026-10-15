import type { Rank } from '../engine';

/**
 * จัดรูปแบบเบอร์ขณะพิมพ์เป็น 08X-XXX-XXXX
 * ถ้ามีตัวอักษรที่ไม่ใช่ตัวเลข/ขีด/ช่องว่าง (เช่นวาง +66...) จะไม่แตะ ปล่อยให้ตัวตรวจแจ้ง error ตามจริง
 * ไม่แปลงเบอร์ให้เงียบๆ เพราะอาจทำให้เบอร์ผิดโดยผู้ใช้ไม่รู้ตัว
 */
export function formatPhoneInput(raw: string): string {
  if (/[^\d\s-]/.test(raw)) return raw;
  const d = raw.replace(/\D/g, '').slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}

export const rankColor = (rank: Rank): string => `var(--color-rank-${rank.toLowerCase()})`;

/** สีตัวอักษรบนพื้นสีแรงค์ให้คอนทราสต์พอ: ม่วง/ฟ้า/สนิม (A/B/E) ใช้ขาว ที่เหลือใช้น้ำตาลเข้ม */
export const rankInk = (rank: Rank): string => (rank === 'A' || rank === 'B' || rank === 'E' ? '#ffffff' : '#3a2a05');

/** สีแถบสถานะตามระดับ 1–5 (ต่ำ = สนิม, สูง = ทอง) */
export const levelColor = (level: number): string =>
  (['var(--color-rank-e)', 'var(--color-rank-d)', 'var(--color-rank-c)', 'var(--color-rank-b)', 'var(--color-rank-s)'][level - 1] as string);

export const pairColor = (polarity: number): string =>
  polarity > 0 ? 'var(--color-pair-good)' : polarity < 0 ? 'var(--color-pair-bad)' : 'var(--color-pair-mid)';
