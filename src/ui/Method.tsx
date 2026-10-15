import { useEffect, type ReactNode } from 'react';
import { content, methodContent as m, type Rank, type SumLevel } from '../engine';
import { Backdrop } from './Backdrop';
import { pairColor, rankColor, rankInk } from './format';

const { ui } = content.tiers.labels;
const { config, planets, characters, pairs, sums } = content;
const L = m.labels;
const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

const fill = (tpl: string, vars: Record<string, string | number>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));

const templateVars = {
  repeat: config.repeatThreshold,
  min: config.caution.min,
  max: config.caution.max,
};

function Card({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={`m-${id}`} aria-labelledby={`h-${id}`} className="frost scroll-mt-4 rounded-3xl border border-line p-5">
      <h2 id={`h-${id}`} className="mb-3 text-xl font-bold text-ink">
        {title}
      </h2>
      <div className="space-y-3 leading-relaxed text-ink">{children}</div>
    </section>
  );
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
      <table className="w-full min-w-[20rem] text-left text-sm">
        <thead className="bg-paper-2 text-ink-soft">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-2 align-top">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Chip = ({ children, color }: { children: ReactNode; color: string }) => (
  <li className="rounded-full border-2 bg-paper px-2.5 py-0.5 text-sm font-semibold tabular-nums text-ink" style={{ borderColor: color }}>
    {children}
  </li>
);

/** รายการคู่เลขจัดกลุ่มตาม polarity — อ่านจาก pairs.json โดยตรง (ตรงกับที่ engine ใช้เสมอ) */
function PairLists() {
  const groups: Record<string, string[]> = { '2': [], '1': [], '-1': [], '-2': [] };
  for (const [key, e] of Object.entries(pairs)) groups[String(e.polarity)]?.push(key);
  return (
    <div className="space-y-3">
      {(['2', '1', '-1', '-2'] as const).map((p) => (
        <div key={p}>
          <h3 className="mb-1.5 text-sm font-semibold text-ink-soft">
            {L.pair_levels[p]} ({Number(p) > 0 ? '+' : ''}
            {p}) · {groups[p]?.length ?? 0}
          </h3>
          <ul className="flex flex-wrap gap-1.5" data-testid={`pairs-${p}`}>
            {(groups[p] ?? []).sort().map((k) => (
              <Chip key={k} color={pairColor(Number(p))}>
                {k}
              </Chip>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function SumLists() {
  const groups: Record<SumLevel, number[]> = { excellent: [], good: [], neutral: [], caution: [] };
  for (const [s, e] of Object.entries(sums)) groups[e.level].push(Number(s));
  const color: Record<SumLevel, string> = {
    excellent: 'var(--color-pair-good)',
    good: 'var(--color-rank-c)',
    neutral: 'var(--color-pair-mid)',
    caution: 'var(--color-pair-bad)',
  };
  return (
    <div className="space-y-3">
      {(['excellent', 'good', 'neutral', 'caution'] as const).map((lv) => (
        <div key={lv}>
          <h3 className="mb-1.5 text-sm font-semibold text-ink-soft">
            {L.sum_levels[lv]} · {config.sumScores[lv]} {L.points} ({groups[lv].length} {L.values})
          </h3>
          <ul className="flex flex-wrap gap-1.5" data-testid={`sums-${lv}`}>
            {groups[lv]
              .sort((a, b) => a - b)
              .map((n) => (
                <Chip key={n} color={color[lv]}>
                  {n}
                </Chip>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const ZONES = ['outer', 'work', 'inner'] as const;

function WeightTable() {
  const zoneName = content.tiers.labels.zone_names;
  const axisName = content.tiers.labels.axis_names;
  return (
    <Table
      head={[L.table_axis, ...ZONES.map((z) => zoneName[z])]}
      rows={(['finance', 'health', 'work', 'love'] as const).map((axis) => [
        axisName[axis],
        ...ZONES.map((z) => `× ${config.zoneWeights[axis][z]}`),
      ])}
    />
  );
}

function RankTable() {
  const order: Rank[] = ['S', 'A', 'B', 'C', 'D', 'E'];
  return (
    <Table
      head={[L.table_rank, L.table_cutoff, L.table_target, L.table_frame, L.table_meaning]}
      rows={order.map((r) => [
        <span key="r" className="inline-grid h-7 w-7 place-items-center rounded-lg font-black" style={{ background: rankColor(r), color: rankInk(r) }}>
          {r}
        </span>,
        r === 'E' ? `${L.below} ${config.rankCutoffs.D}` : `≥ ${config.rankCutoffs[r]}`,
        `${config.rankTargets[r]}%`,
        L.rank_frames[r],
        content.tiers.labels.rank_meanings[r],
      ])}
    />
  );
}

/** ตารางประกอบของแต่ละหัวข้อ — ผูกกับ id ใน method.json */
function Extras({ id }: { id: string }) {
  switch (id) {
    case 'planets':
      return (
        <Table
          head={[L.table_digit, L.table_star, L.table_meaning]}
          rows={DIGITS.map((d) => {
            const p = planets[String(d)];
            return [
              <b key="d">{d}</b>,
              <span key="s">
                <span aria-hidden className="mr-1 text-gold">
                  {p?.symbol}
                </span>
                {p?.name}
              </span>,
              p?.essence ?? '',
            ];
          })}
        />
      );
    case 'pairs':
      return <PairLists />;
    case 'sums':
      return <SumLists />;
    case 'axes':
      return <WeightTable />;
    case 'rank':
      return (
        <>
          <div className="rounded-2xl bg-paper-2 p-3 text-sm">
            <div className="mb-1 font-semibold text-gold-deep">{L.formula_title}</div>
            <div data-testid="formula" className="font-medium">
              {fill(L.formula, { axis: Math.round(config.axisWeight * 100), sum: Math.round(config.sumWeight * 100) })}
            </div>
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-ink-soft">
              <li>{fill(L.penalty_zero, { limit: config.penalties.zeroLimit, points: config.penalties.zerosOverLimit })}</li>
              <li>{fill(L.penalty_last, { points: config.penalties.lastPairWorst })}</li>
              <li>
                {L.sum_scores_title}:{' '}
                {(['excellent', 'good', 'neutral', 'caution'] as const).map((lv) => `${L.sum_levels[lv]} ${config.sumScores[lv]}`).join(' · ')}
              </li>
            </ul>
          </div>
          <RankTable />
        </>
      );
    case 'characters':
      return (
        <Table
          head={[L.table_digit, L.table_star, L.table_character, L.table_traits]}
          rows={DIGITS.map((d) => {
            const c = characters[String(d)];
            const p = planets[String(d)];
            return [
              <b key="d">{d}</b>,
              `${p?.symbol ?? ''} ${p?.name ?? ''}`,
              <span key="c" className="flex items-center gap-2">
                <img src={assetUrl(c?.thumb ?? '')} alt="" width={32} height={43} loading="lazy" className="h-10 w-[30px] rounded-md object-cover object-top ring-1 ring-line" />
                <span>
                  <b>{c?.name}</b> · {c?.class}
                </span>
              </span>,
              c?.traits ?? '',
            ];
          })}
        />
      );
    case 'sources':
      return (
        <ul className="space-y-2">
          {m.sources.map((s) => (
            <li key={s.url} className="rounded-2xl bg-paper-2 p-3 text-sm">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-gold-deep underline underline-offset-2">
                {s.name} ↗
              </a>
              <div className="text-ink-soft">{s.note}</div>
            </li>
          ))}
        </ul>
      );
    default:
      return null;
  }
}

export function Method({ onBack }: { onBack: () => void }) {
  useEffect(() => {
    const prev = document.title;
    document.title = `${m.title} — ${ui.app_name}`;
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="isolate min-h-dvh">
      <Backdrop src={assetUrl('bg/home.jpg')} width={1600} height={1195} />
      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-14 pt-4 lg:pt-6">
        <header className="frost flex items-center justify-between rounded-2xl border border-line py-1.5 pl-4 pr-1.5">
          <span className="brand-text text-xl font-bold tracking-[0.3em]">{ui.app_name}</span>
          <button type="button" onClick={onBack} className="min-h-11 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink">
            ‹ {ui.method_back}
          </button>
        </header>

        <div className="frost rounded-3xl border border-line p-5">
          <h1 data-testid="method-title" className="text-3xl font-bold text-ink">
            {m.title}
          </h1>
          <p className="mt-2 leading-relaxed text-ink">{m.subtitle}</p>
          <p className="mt-2 text-sm text-ink-soft">{m.version_note}</p>
          <nav aria-label={m.toc_title} className="mt-4">
            <div className="mb-1.5 text-xs font-medium text-ink-soft">{m.toc_title}</div>
            <ul className="flex flex-wrap gap-1.5">
              {m.sections.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => document.getElementById(`m-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                    className="min-h-9 rounded-full bg-paper-2 px-3 text-sm text-ink ring-1 ring-line"
                  >
                    {s.title}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {m.sections.map((s) => (
          <Card key={s.id} id={s.id} title={s.title}>
            {s.paragraphs?.map((p, i) => <p key={i}>{fill(p, templateVars)}</p>)}
            {s.bullets && (
              <ul className="list-disc space-y-1.5 pl-5">
                {s.bullets.map((b, i) => (
                  <li key={i}>{fill(b, templateVars)}</li>
                ))}
              </ul>
            )}
            {s.zones_table && <Table head={[L.table_zone, L.table_positions, L.table_meaning, L.table_topic]} rows={s.zones_table} />}
            <Extras id={s.id} />
            {s.note && <p className="rounded-2xl bg-paper-2 p-3 text-sm text-ink-soft">{s.note}</p>}
          </Card>
        ))}

        <div className="text-center">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="frost min-h-11 rounded-full border border-line px-5 text-sm font-medium text-ink"
          >
            ↑ {L.back_to_top}
          </button>
          <p className="frost mx-auto mt-4 max-w-md rounded-2xl border border-line px-4 py-2.5 text-xs leading-relaxed text-ink-soft">
            {content.tiers.labels.disclaimer_general}
          </p>
        </div>
      </main>
    </div>
  );
}
