import { AXES, content, type Analysis, type CharacterPick, type Topic } from '../engine';
import { levelColor, pairColor, rankColor } from './format';

const { labels } = content.tiers;
const { ui } = labels;
const imageUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

function Chevron() {
  return (
    <svg className="chev h-5 w-5 shrink-0 text-mist transition-transform" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Portrait({ pick, className }: { pick: CharacterPick; className?: string }) {
  return (
    <img
      src={imageUrl(pick.image)}
      alt={`${pick.name} ${pick.class}`}
      width={896}
      height={1200}
      className={`aspect-[3/4] rounded-2xl object-cover object-top ${className ?? ''}`}
    />
  );
}

function Hero({ a }: { a: Analysis }) {
  const color = rankColor(a.rank);
  const { front, back, badge } = a.character;
  return (
    <section
      aria-label={`${ui.rank_label} ${a.rank}`}
      className="rounded-3xl border-2 bg-panel p-4"
      style={{ borderColor: color, boxShadow: a.rank === 'S' ? `0 0 32px -6px ${color}` : undefined }}
    >
      <div className="flex gap-4">
        <div className="w-[46%] shrink-0">
          <div className="mb-1.5 text-xs text-mist">{ui.front_label}</div>
          <Portrait pick={front} className="w-full ring-1 ring-line" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3">
            <div
              aria-hidden
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-4xl font-black text-night"
              style={{ background: color }}
            >
              {a.rank}
            </div>
            <div>
              <div className="text-xs text-mist">{ui.score_label}</div>
              <div className="text-3xl font-bold leading-none text-white">{a.score}</div>
            </div>
          </div>
          <p className="mt-2 text-sm" style={{ color }}>
            {labels.rank_meanings[a.rank]}
          </p>

          <div className="mt-4">
            <h2 className="text-xl font-bold leading-tight text-white">{front.name}</h2>
            <p className="text-sm text-mist">{front.class}</p>
          </div>

          <div className="mt-auto flex items-center gap-2 pt-3 text-sm text-mist">
            <span aria-hidden className="text-2xl" style={{ color: 'var(--color-rank-s)' }}>
              {badge.symbol}
            </span>
            <span>
              {ui.badge_label} {badge.planet}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-night/60 p-3">
        <Portrait pick={back} className="w-14 shrink-0 opacity-90 ring-1 ring-line" />
        <div className="min-w-0 text-sm">
          <div className="text-xs text-mist">{ui.back_label}</div>
          <div className="font-semibold text-white">
            {back.name} <span className="font-normal text-mist">· {back.class}</span>
          </div>
          {a.character.sameMessage && <div className="mt-0.5 text-mist">{a.character.sameMessage}</div>}
        </div>
      </div>
    </section>
  );
}

function Axes({ a }: { a: Analysis }) {
  return (
    <section className="mt-5 rounded-3xl border border-line bg-panel p-4" aria-labelledby="axes-title">
      <h2 id="axes-title" className="mb-3 text-base font-semibold text-white">
        {ui.axes_title}
      </h2>
      <ul className="space-y-3">
        {AXES.map((axis) => (
          <li key={axis}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="text-mist">{labels.axis_names[axis]}</span>
              <span className="font-semibold text-white">{Math.round(a.axes[axis])}</span>
            </div>
            <div
              role="progressbar"
              aria-label={labels.axis_names[axis]}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(a.axes[axis])}
              className="h-2.5 overflow-hidden rounded-full bg-night"
            >
              <div
                className="h-full rounded-full"
                style={{ width: `${a.axes[axis]}%`, background: levelColor(a.axisLevels[axis]) }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Summary({ a }: { a: Analysis }) {
  return (
    <details open className="mt-5 rounded-3xl border border-line bg-panel">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 p-4">
        <span className="text-base font-semibold text-white">{ui.summary_title}</span>
        <Chevron />
      </summary>
      <div className="px-4 pb-4">
        <p className="mb-2 text-xs text-mist">{ui.summary_pairs}</p>
        <ul className="grid grid-cols-3 gap-2">
          {a.pairs.map((p) => (
            <li
              key={p.index}
              className="rounded-2xl border-2 bg-night px-2 py-2.5 text-center"
              style={{ borderColor: pairColor(p.polarity) }}
            >
              <div className="text-xl font-bold text-white">{p.digits}</div>
              <div className="text-[11px] leading-tight text-mist">{p.keyword}</div>
              <div className="mt-1 text-[10px] text-mist/70">{p.positions}</div>
            </li>
          ))}
        </ul>
        <div className="mt-3 rounded-2xl bg-night p-3 text-sm">
          <span className="text-mist">{ui.summary_sum} </span>
          <span className="font-bold text-white">{a.sum}</span>
          <p className="mt-1 leading-relaxed text-mist">{a.sumMeaning}</p>
        </div>
      </div>
    </details>
  );
}

function TopicCard({ topic, defaultOpen }: { topic: Topic; defaultOpen: boolean }) {
  return (
    <details open={defaultOpen} className="rounded-3xl border border-line bg-panel">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 p-4">
        <h3 className="text-base font-semibold text-white">{topic.title}</h3>
        <Chevron />
      </summary>
      <div className="space-y-4 px-4 pb-4">
        {topic.paragraphs.map((p, i) => (
          <div key={i}>
            {p.heading && (
              <div className="mb-1 text-sm font-semibold" style={{ color: 'var(--color-rank-s)' }}>
                {p.heading}
              </div>
            )}
            <p className="leading-relaxed text-[#dcdaf0]">{p.text}</p>
            {p.remedy && (
              <p className="mt-2 rounded-xl bg-night p-3 text-sm leading-relaxed text-[#dcdaf0]">
                <span className="font-semibold" style={{ color: 'var(--color-pair-good)' }}>
                  {labels.remedy_label}:{' '}
                </span>
                {p.remedy}
              </p>
            )}
          </div>
        ))}

        {topic.closing && (
          <p className="rounded-xl border border-line bg-panel-2 p-3 text-sm font-medium text-white">{topic.closing}</p>
        )}

        <div className="border-t border-line pt-3">
          <div className="mb-1.5 text-xs text-mist">{labels.influence_prefix}</div>
          <ul className="flex flex-wrap gap-1.5">
            {topic.influence.map((inf) => (
              <li key={inf.label} className="rounded-full bg-night px-3 py-1 text-xs text-mist ring-1 ring-line">
                {inf.label}
              </li>
            ))}
          </ul>
        </div>

        {topic.disclaimer && <p className="text-xs italic text-mist">* {topic.disclaimer}</p>}
      </div>
    </details>
  );
}

interface Props {
  analysis: Analysis;
  onBack: () => void;
}

export function Result({ analysis: a, onBack }: Props) {
  return (
    <main className="mx-auto w-full max-w-md px-4 pb-12 pt-4">
      <header className="mb-4 flex items-center justify-between">
        <span className="text-lg font-bold tracking-[0.3em] text-white">{ui.app_name}</span>
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 rounded-full border border-line bg-panel px-4 text-sm text-white"
        >
          {ui.back_button}
        </button>
      </header>

      <Hero a={a} />
      <Axes a={a} />
      <Summary a={a} />

      <h2 className="mb-3 mt-8 text-lg font-bold text-white">{ui.predictions_title}</h2>
      <div className="space-y-3">
        {a.topics.map((t, i) => (
          <TopicCard key={t.id} topic={t} defaultOpen={i === 0} />
        ))}
      </div>

      <footer className="mt-8 space-y-1 text-center text-xs leading-relaxed text-mist/80">
        <p>{ui.footer_note}</p>
        <p>{a.disclaimer}</p>
      </footer>
    </main>
  );
}
