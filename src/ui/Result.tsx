import { AXES, content, type Analysis, type CharacterPick, type Topic } from '../engine';
import { formatPhoneInput, levelColor, pairColor, rankColor } from './format';
import { useMediaQuery, WIDE_QUERY } from './useMediaQuery';

const { labels } = content.tiers;
const { ui } = labels;
const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

function Chevron() {
  return (
    <svg className="chev h-5 w-5 shrink-0 text-gold-deep transition-transform" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Portrait({ pick, className, eager }: { pick: CharacterPick; className?: string; eager?: boolean }) {
  return (
    <img
      src={assetUrl(pick.image)}
      alt={`${pick.name} ${pick.class}`}
      width={896}
      height={1200}
      loading={eager ? 'eager' : 'lazy'}
      className={`aspect-[3/4] rounded-2xl object-cover object-top ${className ?? ''}`}
    />
  );
}

/** ฉากเต็มหน้าจอของตัวละครหน้า (ติดจอขณะเลื่อน) — ครอบด้วยม่านทองบางๆ ให้เข้ากับธีมสว่าง ข้อความทั้งหมดต้องอยู่บนการ์ด .frost เสมอ ห้ามวางบนฉากตรงๆ */
function PageScene({ pick }: { pick: CharacterPick }) {
  return (
    <div aria-hidden className="fixed inset-0 -z-10">
      <img src={assetUrl(pick.background)} alt="" width={960} height={717} decoding="async" className="h-full w-full object-cover" />
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(255,240,191,0.30) 0%, rgba(255,250,240,0.12) 55%, rgba(255,240,191,0.22) 100%)' }}
      />
    </div>
  );
}

/** ภาพฉากหลังของตัวละคร (ตกแต่งอย่างเดียว ไม่มีความหมายสำหรับโปรแกรมอ่านหน้าจอ) */
function Scene({ pick }: { pick: CharacterPick }) {
  return (
    <img
      src={assetUrl(pick.background)}
      alt=""
      aria-hidden
      width={960}
      height={717}
      decoding="async"
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

/** เบอร์เต็มให้ผู้ใช้ดูระหว่างอ่านผล — แสดงบนหน้าจอของผู้ใช้เองเท่านั้น (ไม่มีปุ่มแชร์) */
function PhoneBanner({ a }: { a: Analysis }) {
  return (
    <section
      aria-label={ui.phone_label}
      className="frost mb-4 flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3"
    >
      <div className="min-w-0">
        <div className="text-xs text-ink-soft">{ui.phone_label}</div>
        <div data-testid="phone-full" className="text-2xl font-bold leading-tight tracking-wider text-ink">
          {formatPhoneInput(a.phone)}
        </div>
      </div>
      <span className="shrink-0 rounded-full bg-paper-2 px-3 py-1 text-sm font-medium text-gold-deep ring-1 ring-line">
        {labels.status_names[a.status]}
      </span>
    </section>
  );
}

function Hero({ a }: { a: Analysis }) {
  const color = rankColor(a.rank);
  const { front, back, badge } = a.character;
  return (
    <section
      aria-label={`${ui.rank_label} ${a.rank}`}
      className="frost relative overflow-hidden rounded-3xl border-[3px]"
      style={{ borderColor: color, boxShadow: a.rank === 'S' ? `0 0 34px -4px ${color}` : '0 8px 24px -12px rgba(58,46,20,0.5)' }}
    >
      <div className="relative p-3.5">
        <div className="flex gap-3">
          <div className="w-[46%] shrink-0">
            <Portrait pick={front} eager className="w-full shadow-lg ring-2 ring-white/80" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col rounded-2xl bg-paper-2/70 p-3 shadow-sm ring-1 ring-line">
            <div className="text-[11px] font-medium text-gold-deep">{ui.front_label}</div>
            <div className="mt-1 flex items-center gap-2.5">
              <div
                aria-hidden
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-4xl font-black text-[#3a2a05] shadow"
                style={{ background: color }}
              >
                {a.rank}
              </div>
              <div>
                <div className="text-xs text-ink-soft">{ui.score_label}</div>
                <div className="text-3xl font-bold leading-none text-ink">{a.score}</div>
              </div>
            </div>
            <p className="mt-2 text-sm font-medium text-ink">{labels.rank_meanings[a.rank]}</p>

            <div className="mt-3">
              <h2 className="text-xl font-bold leading-tight text-ink">{front.name}</h2>
              <p className="text-sm text-ink-soft">{front.class}</p>
            </div>

            <div className="mt-auto flex items-center gap-2 pt-2 text-sm text-ink-soft">
              <span aria-hidden className="text-2xl text-gold">
                {badge.symbol}
              </span>
              <span>
                {ui.badge_label} {badge.planet}
              </span>
            </div>
          </div>
        </div>

        {/* ร่างที่ซ่อนอยู่: ใช้ฉากหลังของตัวละครตัวหลังเป็นพื้น */}
        <div className="relative mt-3 overflow-hidden rounded-2xl shadow-md ring-1 ring-white/70">
          <Scene pick={back} />
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: 'linear-gradient(90deg, rgba(255,250,240,0.05) 0px, rgba(255,250,240,0.93) 88px)' }}
          />
          <div className="relative flex items-center gap-3 p-3">
            <Portrait pick={back} className="w-16 shrink-0 shadow-md ring-2 ring-white/80" />
            <div className="min-w-0 flex-1 pl-1 text-sm">
              <div className="text-[11px] font-medium text-gold-deep">{ui.back_label}</div>
              <div className="font-semibold text-ink">
                {back.name} <span className="font-normal text-ink-soft">· {back.class}</span>
              </div>
              {a.character.sameMessage && <div className="mt-0.5 text-ink-soft">{a.character.sameMessage}</div>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Axes({ a }: { a: Analysis }) {
  return (
    <section className="frost mt-5 rounded-3xl border border-line p-4" aria-labelledby="axes-title">
      <h2 id="axes-title" className="mb-3 text-base font-semibold text-ink">
        {ui.axes_title}
      </h2>
      <ul className="space-y-3">
        {AXES.map((axis) => (
          <li key={axis}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="text-ink-soft">{labels.axis_names[axis]}</span>
              <span className="font-semibold text-ink">{Math.round(a.axes[axis])}</span>
            </div>
            <div
              role="progressbar"
              aria-label={labels.axis_names[axis]}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(a.axes[axis])}
              className="h-2.5 overflow-hidden rounded-full bg-track"
            >
              <div className="h-full rounded-full" style={{ width: `${a.axes[axis]}%`, background: levelColor(a.axisLevels[axis]) }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Summary({ a }: { a: Analysis }) {
  return (
    <details open className="frost mt-5 rounded-3xl border border-line lg:mt-0">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 p-4">
        <span className="text-base font-semibold text-ink">{ui.summary_title}</span>
        <Chevron />
      </summary>
      <div className="px-4 pb-4">
        <p className="mb-2 text-xs text-ink-soft">{ui.summary_pairs}</p>
        <ul className="grid grid-cols-3 gap-2 lg:grid-cols-6">
          {a.pairs.map((p) => (
            <li key={p.index} className="rounded-2xl border-2 bg-paper px-2 py-2.5 text-center" style={{ borderColor: pairColor(p.polarity) }}>
              <div className="text-xl font-bold text-ink">{p.digits}</div>
              <div className="text-[11px] leading-tight text-ink-soft">{p.keyword}</div>
              <div className="mt-1 text-[10px] text-ink-soft/70">{p.positions}</div>
            </li>
          ))}
        </ul>
        <div className="mt-3 rounded-2xl bg-paper-2 p-3 text-sm">
          <span className="text-ink-soft">{ui.summary_sum} </span>
          <span className="font-bold text-ink">{a.sum}</span>
          <p className="mt-1 leading-relaxed text-ink-soft">{a.sumMeaning}</p>
        </div>
      </div>
    </details>
  );
}

function TopicCard({ topic, defaultOpen }: { topic: Topic; defaultOpen: boolean }) {
  return (
    <details open={defaultOpen} className="frost rounded-3xl border border-line">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 p-4">
        <h3 className="text-base font-semibold text-ink">{topic.title}</h3>
        <Chevron />
      </summary>
      <div className="space-y-4 px-4 pb-4">
        {topic.paragraphs.map((p, i) => (
          <div key={i}>
            {p.heading && <div className="mb-1 text-sm font-semibold text-gold-deep">{p.heading}</div>}
            <p className="leading-relaxed text-ink">{p.text}</p>
            {p.remedy && (
              <p className="mt-2 rounded-xl bg-paper-2 p-3 text-sm leading-relaxed text-ink">
                <span className="font-semibold text-pair-good">{labels.remedy_label}: </span>
                {p.remedy}
              </p>
            )}
          </div>
        ))}

        {topic.closing && (
          <p className="rounded-xl border border-line bg-paper-2 p-3 text-sm font-medium text-ink">{topic.closing}</p>
        )}

        <div className="border-t border-line pt-3">
          <div className="mb-1.5 text-xs text-ink-soft">{labels.influence_prefix}</div>
          <ul className="flex flex-wrap gap-1.5">
            {topic.influence.map((inf) => (
              <li key={inf.label} className="rounded-full bg-paper-2 px-3 py-1 text-xs text-ink-soft ring-1 ring-line">
                {inf.label}
              </li>
            ))}
          </ul>
        </div>

        {topic.disclaimer && <p className="text-xs italic text-ink-soft">* {topic.disclaimer}</p>}
      </div>
    </details>
  );
}

interface Props {
  analysis: Analysis;
  onBack: () => void;
}

export function Result({ analysis: a, onBack }: Props) {
  // จอใหญ่มีที่พอ: เปิดคำทำนายทุกหัวข้อให้อ่านต่อเนื่อง · มือถือเปิดแค่หัวข้อแรก
  const wide = useMediaQuery(WIDE_QUERY);
  return (
    <div className="isolate min-h-dvh">
    <PageScene pick={a.character.front} />
    <main className="mx-auto w-full max-w-md px-4 pb-12 pt-4 lg:max-w-6xl lg:px-8 lg:pt-6">
      <header className="frost mb-3 flex items-center justify-between rounded-2xl border border-line py-1.5 pl-4 pr-1.5">
        <span className="bg-gradient-to-b from-[#e8b83a] to-[#8a6212] bg-clip-text text-xl font-bold tracking-[0.3em] text-transparent">
          {ui.app_name}
        </span>
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
        >
          {ui.back_button}
        </button>
      </header>

      {/* มือถือ: คอลัมน์เดียวเรียงตามลำดับ · จอใหญ่ (lg+): ซ้าย = เบอร์ + การ์ดตัวละคร (ลอยติดจอ) ขวา = แถบ/สรุป/คำทำนาย */}
      <div className="lg:grid lg:grid-cols-[minmax(380px,460px)_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="tall-sticky">
          <PhoneBanner a={a} />
          <Hero a={a} />
          <Axes a={a} />
        </div>

        <div>
          <Summary a={a} />

          <h2 className="frost mb-3 mt-8 inline-block rounded-full border border-line px-4 py-1.5 text-lg font-bold text-ink">{ui.predictions_title}</h2>
          <div className="space-y-3">
            {a.topics.map((t, i) => (
              <TopicCard key={t.id} topic={t} defaultOpen={wide || i === 0} />
            ))}
          </div>
        </div>
      </div>

      <footer className="frost mt-8 space-y-1 rounded-2xl border border-line p-3 text-center text-xs leading-relaxed text-ink-soft">
        <p>{ui.footer_note}</p>
        <p>{a.disclaimer}</p>
      </footer>
    </main>
    </div>
  );
}
