import { useEffect, useRef } from 'react';
import { content, type Analysis } from '../engine';
import { rankColor, rankInk } from './format';

const { ui } = content.tiers.labels;

/** ความยาวทั้งหมดของฉากเปิดการ์ด (มิลลิวินาที) — ต้องตรงกับ keyframes ใน index.css (PRD: 2–3 วินาที กดข้ามได้) */
export const INTRO_MS = 2800;

/**
 * ฉากเปิดการ์ดแบบกาชา: เลข 7 ตัวท้ายลอยขึ้น → แปลงเป็นสัญลักษณ์ดาว → รวมเข้ากลาง → แรงค์ระเบิดเป็นสีของแรงค์ → เปิดการ์ด
 * กดที่ไหนก็ได้ / ปุ่มข้าม / Esc เพื่อข้าม · ผู้ใช้ที่ตั้งค่า "ลดการเคลื่อนไหว" จะไม่เห็นฉากนี้ (Result ตัดสินใจ)
 */
export function GachaIntro({ a, onDone }: { a: Analysis; onDone: () => void }) {
  const skipRef = useRef<HTMLButtonElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const timer = window.setTimeout(() => done.current(), INTRO_MS);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && done.current();
    window.addEventListener('keydown', onKey);
    skipRef.current?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const color = rankColor(a.rank);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ui.intro_title}
      data-testid="gacha-intro"
      onClick={() => done.current()}
      className="gacha-overlay fixed inset-0 z-50 grid cursor-pointer place-items-center overflow-hidden"
    >
      {[
        ['12%', '22%', '0s'], ['84%', '18%', '0.3s'], ['20%', '74%', '0.6s'], ['78%', '70%', '0.15s'], ['50%', '10%', '0.45s'], ['8%', '48%', '0.75s'], ['92%', '46%', '0.9s'],
      ].map(([x, y, delay], i) => (
        <span key={i} aria-hidden className="gacha-spark" style={{ left: x, top: y, animationDelay: delay }} />
      ))}

      <button
        ref={skipRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          done.current();
        }}
        className="absolute right-4 top-4 min-h-11 rounded-full border border-white/70 bg-white/25 px-5 text-sm font-semibold text-white backdrop-blur-sm"
      >
        {ui.skip_intro} ›
      </button>

      <div className="relative flex flex-col items-center">
        <div className="relative flex gap-1.5 sm:gap-3" aria-hidden>
          {a.last7.map((d, i) => (
            <div key={i} className="gacha-cell relative grid h-16 w-9 place-items-center sm:h-20 sm:w-12" style={{ ['--i' as string]: i }}>
              <span className="gacha-digit absolute text-4xl font-bold sm:text-5xl" style={{ color: '#14264d', textShadow: '0 0 14px rgba(255,255,255,0.9)' }}>
                {d}
              </span>
              <span className="gacha-symbol absolute text-4xl sm:text-5xl" style={{ color: '#a86f00' }}>
                {content.planets[String(d)]?.symbol}
              </span>
            </div>
          ))}
        </div>

        <div
          aria-hidden
          className="gacha-burst absolute grid h-36 w-36 place-items-center rounded-full text-8xl font-black"
          style={{ background: color, color: rankInk(a.rank), boxShadow: `0 0 70px 20px ${color}` }}
        >
          {a.rank}
        </div>

        <p className="gacha-title mt-10 text-center text-lg font-semibold" style={{ color: '#14264d' }}>{ui.intro_title}</p>
      </div>
    </div>
  );
}
