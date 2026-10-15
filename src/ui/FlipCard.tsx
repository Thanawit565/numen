import { useState } from 'react';
import { AXES, content, type Analysis, type CharacterPick } from '../engine';
import { levelColor, rankColor, rankInk } from './format';
import { RankFrame } from './RankFrame';

const { labels } = content.tiers;
const { ui } = labels;
const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

function Portrait({ pick }: { pick: CharacterPick }) {
  return (
    <img
      src={assetUrl(pick.image)}
      alt={`${pick.name} ${pick.class}`}
      width={896}
      height={1200}
      decoding="async"
      className="absolute inset-0 h-full w-full object-cover object-top"
    />
  );
}

/** แผงข้อความสีขาวทึบเล็กน้อยบนภาพตัวละคร — ไม่ใช้ backdrop-filter เพราะทำงานผิดเพี้ยนในองค์ประกอบ 3 มิติบางเบราว์เซอร์ */
const PANEL = 'rgba(246,251,255,0.93)';

function Front({ a }: { a: Analysis }) {
  const { front, badge } = a.character;
  const color = rankColor(a.rank);
  return (
    <>
      <Portrait pick={front} />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1/4"
        style={{ background: 'linear-gradient(180deg, rgba(20,38,77,0.35), rgba(20,38,77,0))' }}
      />
      <RankFrame rank={a.rank} />

      <div className="absolute left-[9%] top-[6.5%] flex items-center gap-2">
        <div
          aria-hidden
          className="grid h-[3.1rem] w-[3.1rem] place-items-center rounded-xl text-3xl font-black shadow-md"
          style={{ background: color, color: rankInk(a.rank) }}
        >
          {a.rank}
        </div>
        <div className="rounded-xl px-2.5 py-1 text-ink shadow-md" style={{ background: PANEL }}>
          <div className="text-[10px] leading-none text-ink-soft">{ui.score_label}</div>
          <div className="text-xl font-bold leading-tight">{a.score}</div>
        </div>
      </div>

      <div
        className="absolute right-[9%] top-[6.5%] flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm text-ink shadow-md"
        style={{ background: PANEL }}
      >
        <span aria-hidden className="text-lg leading-none text-gold">
          {badge.symbol}
        </span>
        <span>{badge.planet}</span>
      </div>

      <div className="absolute inset-x-[8%] bottom-[6.5%] rounded-2xl p-3 shadow-lg" style={{ background: PANEL }}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold leading-tight text-ink">{front.name}</h2>
          <span className="text-xs font-medium text-gold-deep">{ui.front_label}</span>
        </div>
        <p className="text-sm leading-tight text-ink-soft">
          {front.class} · {labels.rank_meanings[a.rank]}
        </p>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
          {AXES.map((axis) => (
            <li key={axis}>
              <div className="flex justify-between text-[11px] leading-none">
                <span className="text-ink-soft">{labels.axis_names[axis]}</span>
                <span className="font-semibold text-ink">{Math.round(a.axes[axis])}</span>
              </div>
              <div
                role="progressbar"
                aria-label={labels.axis_names[axis]}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(a.axes[axis])}
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-track"
              >
                <div className="h-full rounded-full" style={{ width: `${a.axes[axis]}%`, background: levelColor(a.axisLevels[axis]) }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function Back({ a }: { a: Analysis }) {
  const { back } = a.character;
  const text = content.characters[String(back.digit)]?.inner_text ?? '';
  return (
    <>
      <Portrait pick={back} />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1/4"
        style={{ background: 'linear-gradient(180deg, rgba(20,38,77,0.35), rgba(20,38,77,0))' }}
      />
      <RankFrame rank={a.rank} />
      <div
        className="absolute left-[9%] top-[6.5%] rounded-full px-3 py-1 text-sm font-medium text-gold-deep shadow-md"
        style={{ background: PANEL }}
      >
        {ui.back_label}
      </div>
      <div className="absolute inset-x-[8%] bottom-[6.5%] rounded-2xl p-3 shadow-lg" style={{ background: PANEL }}>
        <h2 className="text-xl font-bold leading-tight text-ink">{back.name}</h2>
        <p className="text-sm leading-tight text-ink-soft">{back.class}</p>
        <p className="mt-2 text-[13px] leading-snug text-ink">{text}</p>
        {a.character.sameMessage && <p className="mt-1.5 text-[13px] font-medium leading-snug text-gold-deep">{a.character.sameMessage}</p>}
      </div>
    </>
  );
}

/** สถานะการแสดงการ์ดตอนเข้าหน้า: รอฉากเปิด / เล่นแอนิเมชันพลิกเปิด / แสดงทันที */
export type CardEntrance = 'waiting' | 'reveal' | 'static';

export function FlipCard({ a, entrance }: { a: Analysis; entrance: CardEntrance }) {
  const [flipped, setFlipped] = useState(false);
  const color = rankColor(a.rank);
  const entranceClass = entrance === 'waiting' ? 'card-wait' : entrance === 'reveal' ? 'card-reveal' : '';
  return (
    <section aria-label={`${ui.rank_label} ${a.rank}`} className={entranceClass}>
      <div className="flip-scene">
        <div
          data-testid="flip-card"
          data-flipped={flipped}
          onClick={() => setFlipped((f) => !f)}
          className={`flip-inner relative aspect-[3/4] w-full cursor-pointer ${a.rank === 'S' ? 'aura-s' : ''}`}
          style={{ ['--aura' as string]: color }}
        >
          <div className="flip-face absolute inset-0 overflow-hidden rounded-[8%/6%]" aria-hidden={flipped}>
            <Front a={a} />
          </div>
          <div className="flip-face flip-back absolute inset-0 overflow-hidden rounded-[8%/6%]" aria-hidden={!flipped}>
            <Back a={a} />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col items-center gap-1">
        <button
          type="button"
          aria-pressed={flipped}
          onClick={() => setFlipped((f) => !f)}
          className="frost min-h-11 rounded-full border border-line px-5 text-sm font-semibold text-ink"
        >
          <span aria-hidden>⟲ </span>
          {flipped ? ui.flip_to_front : ui.flip_to_back}
        </button>
        <span className="frost rounded-full px-3 py-0.5 text-[11px] text-ink-soft">{ui.flip_hint}</span>
      </div>
    </section>
  );
}
