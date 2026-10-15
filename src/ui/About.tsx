import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { aboutContent as a, content } from '../engine';
import { Backdrop } from './Backdrop';
import { rankColor, rankInk } from './format';

const { ui } = content.tiers.labels;
const { config, characters } = content;
const L = a.labels;
const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/**
 * เอกสารกฎของระบบ (สูตร น้ำหนัก เกณฑ์ ตารางความหมาย) แสดงเฉพาะตอนพัฒนา
 * `import.meta.env.DEV` ถูกแทนด้วย false ตอน build ทำให้ dynamic import นี้ถูกตัดทิ้ง —
 * ข้อความอธิบายกฎจึง "ไม่ถูกบรรจุ" ในเว็บจริง (ข้อมูลที่ engine ต้องใช้ยังอยู่ ซึ่งเป็นเรื่องของการคำนวณฝั่งเบราว์เซอร์)
 */
const AboutInternal = import.meta.env.DEV ? lazy(() => import('./AboutInternal')) : null;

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

/** แผงตัวละคร 10 ตัว: ภาพย่อ + ชื่อ + คลาส (ไม่บอกว่าเลขไหนคือตัวไหน) */
function CastGrid() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5" data-testid="about-cast">
      {DIGITS.map((d) => {
        const c = characters[String(d)];
        if (!c) return null;
        return (
          <li key={d} className="text-center">
            <img
              src={assetUrl(c.thumb)}
              alt={`${c.name} ${c.class}`}
              width={240}
              height={321}
              loading="lazy"
              className="aspect-[3/4] w-full rounded-xl object-cover object-top shadow ring-2 ring-white"
            />
            <div className="mt-1.5 text-sm font-semibold leading-tight text-ink">{c.name}</div>
            <div className="text-[11px] leading-tight text-ink-soft">{c.class}</div>
          </li>
        );
      })}
    </ul>
  );
}

/** ความหมายของแรงค์ + สัดส่วนเบอร์ (ไม่เปิดคะแนนขั้นต่ำ) */
function RankTable() {
  return (
    <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
      <table className="w-full min-w-[20rem] text-left text-sm" data-testid="about-ranks">
        <thead className="bg-paper-2 text-ink-soft">
          <tr>
            {[L.table_rank, L.table_share, L.table_frame, L.table_meaning].map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(['S', 'A', 'B', 'C', 'D', 'E'] as const).map((r) => (
            <tr key={r} className="border-t border-line">
              <td className="px-3 py-2">
                <span className="inline-grid h-7 w-7 place-items-center rounded-lg font-black" style={{ background: rankColor(r), color: rankInk(r) }}>
                  {r}
                </span>
              </td>
              <td className="px-3 py-2">{config.rankTargets[r]}%</td>
              <td className="px-3 py-2">{L.rank_frames[r]}</td>
              <td className="px-3 py-2">{content.tiers.labels.rank_meanings[r]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Extras({ id }: { id: string }) {
  if (id === 'cast') return <CastGrid />;
  if (id === 'ranks') return <RankTable />;
  return null;
}

export function About({ onBack }: { onBack: () => void }) {
  useEffect(() => {
    const prev = document.title;
    document.title = `${a.title} — ${ui.app_name}`;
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
            ‹ {ui.about_back}
          </button>
        </header>

        <div className="frost rounded-3xl border border-line p-5">
          <h1 data-testid="about-title" className="text-3xl font-bold text-ink">
            {a.title}
          </h1>
          <p className="mt-2 leading-relaxed text-ink">{a.subtitle}</p>
          <p className="mt-2 text-sm text-ink-soft">{a.version_note}</p>
          <nav aria-label={a.toc_title} className="mt-4">
            <div className="mb-1.5 text-xs font-medium text-ink-soft">{a.toc_title}</div>
            <ul className="flex flex-wrap gap-1.5">
              {a.sections.map((s) => (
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

        {a.sections.map((s) => (
          <Card key={s.id} id={s.id} title={s.title}>
            {s.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
            {s.bullets && (
              <ul className="list-disc space-y-1.5 pl-5">
                {s.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
            {s.qa && (
              <dl className="space-y-3" data-testid="about-faq">
                {s.qa.map((x) => (
                  <div key={x.q} className="rounded-2xl bg-paper-2 p-3">
                    <dt className="font-semibold text-ink">{x.q}</dt>
                    <dd className="mt-1 text-sm text-ink-soft">{x.a}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Extras id={s.id} />
            {s.note && <p className="rounded-2xl bg-paper-2 p-3 text-sm text-ink-soft">{s.note}</p>}
          </Card>
        ))}

        {AboutInternal && (
          <Suspense fallback={null}>
            <AboutInternal />
          </Suspense>
        )}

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
