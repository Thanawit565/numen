import { useId, type ReactNode } from 'react';
import type { Rank } from '../engine';
import { rankColor } from './format';

/**
 * กรอบการ์ดตามแรงค์ 6 แบบ (PRD ส่วน 8): S ทอง+ออร่า · A ม่วง · B ฟ้า · C เขียว · D เทา · E สนิม/ร้าว
 * วาดเองเป็น SVG ในโค้ด (ห้ามใช้ลายเส้นที่ลอกจากอนิเมะ/เกมที่มีลิขสิทธิ์) ขนาดอ้างอิง 300×400 = สัดส่วนการ์ด 3:4
 */
const W = 300;
const H = 400;

/** เพชรเล็กๆ ประดับมุม */
const diamond = (x: number, y: number, r: number, fill: string, stroke: string) => (
  <path d={`M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y} Z`} fill={fill} stroke={stroke} strokeWidth={1.5} />
);

/** ประกายสี่แฉก */
const sparkle = (x: number, y: number, r: number, key: string) => (
  <path
    key={key}
    d={`M${x} ${y - r} Q${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y} Q${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r} Q${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y} Q${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r} Z`}
    fill="#fffbe8"
    opacity={0.95}
  />
);

function frames(rank: Rank, c: string, gold: string): ReactNode {
  switch (rank) {
    case 'S':
      return (
        <>
          <rect x="3.5" y="3.5" width={W - 7} height={H - 7} rx="24" stroke={gold} strokeWidth="7" />
          <rect x="13" y="13" width={W - 26} height={H - 26} rx="17" stroke="#fff3c4" strokeWidth="1.8" opacity="0.95" />
          {/* มงกุฎเล็กกลางขอบบน */}
          <path d="M126 14 L137 0 L150 11 L163 0 L174 14 Z" fill={gold} stroke="#fff3c4" strokeWidth="1.2" />
          {/* ลวดลายมุม */}
          {[
            [26, 26, 1, 1],
            [W - 26, 26, -1, 1],
            [26, H - 26, 1, -1],
            [W - 26, H - 26, -1, -1],
          ].map(([x, y, sx, sy], i) => (
            <g key={i}>
              {diamond(x as number, y as number, 11, gold, '#fff3c4')}
              <path
                d={`M${(x as number) + (sx as number) * 14} ${y} Q${(x as number) + (sx as number) * 34} ${(y as number) - (sy as number) * 10} ${(x as number) + (sx as number) * 58} ${y}`}
                stroke="#fff3c4"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d={`M${x} ${(y as number) + (sy as number) * 14} Q${(x as number) - (sx as number) * 10} ${(y as number) + (sy as number) * 34} ${x} ${(y as number) + (sy as number) * 58}`}
                stroke="#fff3c4"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          ))}
          {sparkle(40, 80, 9, 's1')}
          {sparkle(262, 130, 7, 's2')}
          {sparkle(34, 300, 6, 's3')}
          {sparkle(268, 340, 9, 's4')}
        </>
      );
    case 'A':
      return (
        <>
          <rect x="3" y="3" width={W - 6} height={H - 6} rx="24" stroke={c} strokeWidth="6" />
          <rect x="12" y="12" width={W - 24} height={H - 24} rx="17" stroke="#dcc8ff" strokeWidth="2" />
          {[[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="8" fill="#c9a6ff" stroke={c} strokeWidth="2.5" />
          ))}
          {[[W / 2, 7], [W / 2, H - 7], [7, H / 2], [W - 7, H / 2]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="5" fill="#e6d6ff" stroke={c} strokeWidth="2" />
          ))}
        </>
      );
    case 'B':
      return (
        <>
          <rect x="3" y="3" width={W - 6} height={H - 6} rx="22" stroke={c} strokeWidth="6" />
          <rect x="12" y="12" width={W - 24} height={H - 24} rx="15" stroke="#bcd9ff" strokeWidth="1.8" />
          {[
            'M16 44 V16 H44',
            `M${W - 16} 44 V16 H${W - 44}`,
            `M16 ${H - 44} V${H - 16} H44`,
            `M${W - 16} ${H - 44} V${H - 16} H${W - 44}`,
          ].map((d) => (
            <path key={d} d={d} stroke="#eaf3ff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </>
      );
    case 'C':
      return (
        <>
          <rect x="3" y="3" width={W - 6} height={H - 6} rx="22" stroke={c} strokeWidth="5" />
          <rect x="12" y="12" width={W - 24} height={H - 24} rx="15" stroke="#bfeed6" strokeWidth="1.8" strokeDasharray="7 6" />
          {[
            [18, 18, 0],
            [W - 18, 18, 90],
            [W - 18, H - 18, 180],
            [18, H - 18, 270],
          ].map(([x, y, rot]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rot})`}>
              <path d="M0 0 Q26 4 34 30" stroke={c} strokeWidth="3.5" strokeLinecap="round" />
              <ellipse cx="22" cy="10" rx="9" ry="4.5" fill="#8fdcb5" stroke={c} strokeWidth="1.6" transform="rotate(20 22 10)" />
              <ellipse cx="31" cy="21" rx="8" ry="4" fill="#8fdcb5" stroke={c} strokeWidth="1.6" transform="rotate(62 31 21)" />
            </g>
          ))}
        </>
      );
    case 'D':
      return (
        <>
          <rect x="2.5" y="2.5" width={W - 5} height={H - 5} rx="22" stroke={c} strokeWidth="4" />
          <rect x="9" y="9" width={W - 18} height={H - 18} rx="16" stroke="#d3d8de" strokeWidth="1.2" />
        </>
      );
    case 'E':
    default:
      return (
        <>
          <rect x="3" y="3" width={W - 6} height={H - 6} rx="22" stroke={c} strokeWidth="5" strokeDasharray="30 7 12 7" />
          <rect x="11" y="11" width={W - 22} height={H - 22} rx="15" stroke="#7a3416" strokeWidth="1.6" strokeDasharray="4 9" opacity="0.8" />
          {/* รอยร้าวจากมุม */}
          <g stroke="#6a2c10" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d={`M4 4 L30 34 L20 58 L46 88 L40 110`} />
            <path d={`M30 34 L58 30`} />
            <path d={`M${W - 4} 4 L${W - 34} 30 L${W - 24} 56 L${W - 52} 82`} />
            <path d={`M${W - 4} ${H - 4} L${W - 32} ${H - 36} L${W - 22} ${H - 62} L${W - 50} ${H - 92} L${W - 44} ${H - 118}`} />
            <path d={`M${W - 32} ${H - 36} L${W - 62} ${H - 30}`} />
            <path d={`M4 ${H - 4} L28 ${H - 30} L18 ${H - 56} L42 ${H - 84}`} />
          </g>
        </>
      );
  }
}

export function RankFrame({ rank }: { rank: Rank }) {
  const id = useId().replace(/:/g, '');
  const c = rankColor(rank);
  const gold = `url(#gold-${id})`;
  return (
    <svg
      data-rank={rank}
      aria-hidden
      viewBox={`0 0 ${W} ${H}`}
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={rank === 'S' ? { filter: 'drop-shadow(0 0 5px rgba(255,214,102,0.9))' } : undefined}
    >
      <defs>
        <linearGradient id={`gold-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0a8" />
          <stop offset="0.45" stopColor="#e2ae2f" />
          <stop offset="1" stopColor="#a8741a" />
        </linearGradient>
      </defs>
      {frames(rank, c, gold)}
    </svg>
  );
}
