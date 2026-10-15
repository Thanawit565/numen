import { useSyncExternalStore } from 'react';

/** true เมื่อหน้าจอตรงเงื่อนไข เช่น '(min-width: 1024px)' — อัปเดตเองเมื่อย่อ/ขยายหน้าต่าง */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** จอใหญ่ (แท็บเล็ตแนวนอน/คอมพิวเตอร์) — ตรงกับ breakpoint `lg` ของ Tailwind */
export const WIDE_QUERY = '(min-width: 1024px)';
