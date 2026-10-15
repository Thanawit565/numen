import { useState, type FormEvent } from 'react';
import { content, normalizePhone, type Status } from '../engine';
import { Backdrop } from './Backdrop';
import { formatPhoneInput } from './format';

const { ui, errors, status_names, disclaimer_general } = content.tiers.labels;
const CAST_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

/** แผงตัวละครทั้ง 10 — แสดงเฉพาะจอใหญ่ (lg+) เพื่อใช้พื้นที่ข้างฟอร์ม; ใช้ภาพย่อเบาๆ */
function Cast() {
  return (
    <aside aria-label={ui.cast_title} className="frost hidden rounded-3xl border border-line p-6 lg:block">
      <h2 className="text-lg font-bold text-ink">{ui.cast_title}</h2>
      <p className="mt-1 text-sm text-ink-soft">{ui.cast_note}</p>
      <ul className="mt-5 grid grid-cols-5 gap-3">
        {CAST_ORDER.map((d) => {
          const c = content.characters[String(d)];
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
    </aside>
  );
}

interface Props {
  onSubmit: (phone: string, status: Status) => void;
  onOpenMethod: () => void;
}

export function Home({ onSubmit, onOpenMethod }: Props) {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<Status>('single');
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = normalizePhone(value);
    if (!result.ok) {
      setError(errors[result.code]);
      return;
    }
    setError(null);
    onSubmit(result.digits, status);
  }

  return (
    <div className="isolate min-h-dvh">
    <Backdrop src={assetUrl('bg/home.jpg')} width={1600} height={1195} />
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10 lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:items-center lg:gap-14 lg:px-8">
      <div>
      <header className="frost mb-6 rounded-3xl border border-line px-5 py-6 text-center">
        <div aria-hidden className="mx-auto mb-2 text-5xl text-gold drop-shadow-[0_2px_8px_rgba(226,174,47,0.55)]">
          ✦
        </div>
        <h1 className="brand-text text-5xl font-bold tracking-[0.3em]">
          {ui.app_name}
        </h1>
        <p className="mt-3 text-lg text-ink-soft">{ui.tagline}</p>
      </header>

      <form
        onSubmit={submit}
        noValidate
        className="frost rounded-3xl border border-line p-5 shadow-[0_10px_40px_-12px_rgba(58,46,20,0.55)]"
      >
        <label htmlFor="phone" className="mb-2 block text-sm font-medium text-ink-soft">
          {ui.input_label}
        </label>
        <input
          id="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={16}
          placeholder={ui.input_placeholder}
          value={value}
          onChange={(e) => {
            setValue(formatPhoneInput(e.target.value));
            if (error) setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'phone-error' : undefined}
          className="w-full rounded-2xl border-2 border-line bg-paper px-4 py-4 text-center text-2xl tracking-widest text-ink placeholder:text-ink-soft/40 focus:border-gold"
        />
        {error && (
          <p id="phone-error" role="alert" className="mt-2 text-center text-sm font-medium text-pair-bad">
            {error}
          </p>
        )}

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-medium text-ink-soft">{ui.status_label}</legend>
          <div role="radiogroup" aria-label={ui.status_label} className="grid grid-cols-2 gap-2 rounded-2xl bg-paper-2 p-1">
            {(['single', 'couple'] as const).map((s) => {
              const active = status === s;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setStatus(s)}
                  className={`min-h-12 rounded-xl px-3 py-3 text-base font-medium transition-colors ${
                    active ? 'bg-card text-ink shadow ring-2 ring-gold' : 'text-ink-soft'
                  }`}
                >
                  {status_names[s]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <button
          type="submit"
          className="cta mt-6 min-h-14 w-full rounded-2xl px-4 py-4 text-lg font-bold shadow-[0_6px_18px_-6px_rgba(201,150,43,0.8)] transition-transform active:scale-[0.98]"
        >
          {ui.submit}
        </button>

        <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-ink-soft">
          <span aria-hidden>🔒</span>
          {ui.privacy_line}
        </p>
      </form>

      <p className="frost mt-4 rounded-2xl border border-line px-4 py-2.5 text-center text-xs leading-relaxed text-ink-soft">{disclaimer_general}</p>
      <a
        href="#/method"
        onClick={(e) => {
          e.preventDefault();
          onOpenMethod();
        }}
        className="frost mx-auto mt-3 flex min-h-11 w-fit items-center rounded-full border border-line px-5 text-sm font-medium text-gold-deep underline underline-offset-2"
      >
        {ui.method_link}
      </a>
      </div>
      <Cast />
    </main>
    </div>
  );
}
