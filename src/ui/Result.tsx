import { useState } from 'react';
import { content, type Analysis, type Topic } from '../engine';
import { formatPhoneInput, pairColor } from './format';
import { Backdrop } from './Backdrop';
import { FlipCard } from './FlipCard';
import { GachaIntro } from './GachaIntro';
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
  onOpenMethod: () => void;
}

export function Result({ analysis: a, onBack, onOpenMethod }: Props) {
  // จอใหญ่มีที่พอ: เปิดคำทำนายทุกหัวข้อให้อ่านต่อเนื่อง · มือถือเปิดแค่หัวข้อแรก
  const wide = useMediaQuery(WIDE_QUERY);
  // ฉากเปิดการ์ด: ผู้ใช้ที่ตั้งค่า "ลดการเคลื่อนไหว" ข้ามทั้งหมด (เห็นการ์ดทันที ไม่มีแอนิเมชัน)
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [introDone, setIntroDone] = useState(false);
  const showIntro = !introDone && !reduceMotion;
  const entrance = reduceMotion ? 'static' : introDone ? 'reveal' : 'waiting';
  return (
    <div className="isolate min-h-dvh">
      {showIntro && <GachaIntro a={a} onDone={() => setIntroDone(true)} />}
    <Backdrop src={assetUrl(a.character.front.background)} />
    <main className="mx-auto w-full max-w-md px-4 pb-12 pt-4 lg:max-w-6xl lg:px-8 lg:pt-6">
      <header className="frost mb-3 flex items-center justify-between rounded-2xl border border-line py-1.5 pl-4 pr-1.5">
        <span className="brand-text text-xl font-bold tracking-[0.3em]">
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
          <FlipCard a={a} entrance={entrance} />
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
        <p>
          <a
            href="#/method"
            onClick={(e) => {
              e.preventDefault();
              onOpenMethod();
            }}
            className="inline-flex min-h-11 items-center px-3 font-medium text-gold-deep underline underline-offset-2"
          >
            {ui.method_link}
          </a>
        </p>
      </footer>
    </main>
    </div>
  );
}
