import { useState, type FormEvent } from 'react';
import { content, normalizePhone, type Status } from '../engine';
import { formatPhoneInput } from './format';

const { ui, errors, status_names, disclaimer_general } = content.tiers.labels;

interface Props {
  onSubmit: (phone: string, status: Status) => void;
}

export function Home({ onSubmit }: Props) {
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
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <header className="mb-8 text-center">
        <div aria-hidden className="mx-auto mb-2 text-5xl text-gold drop-shadow-[0_2px_8px_rgba(226,174,47,0.55)]">
          ✦
        </div>
        <h1 className="bg-gradient-to-b from-[#e8b83a] to-[#8a6212] bg-clip-text text-5xl font-bold tracking-[0.3em] text-transparent">
          {ui.app_name}
        </h1>
        <p className="mt-3 text-lg text-ink-soft">{ui.tagline}</p>
      </header>

      <form
        onSubmit={submit}
        noValidate
        className="rounded-3xl border border-line bg-card/85 p-5 shadow-[0_10px_40px_-12px_rgba(201,150,43,0.45)]"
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
          className="mt-6 min-h-14 w-full rounded-2xl px-4 py-4 text-lg font-bold text-[#3a2a05] shadow-[0_6px_18px_-6px_rgba(201,150,43,0.8)] transition-transform active:scale-[0.98]"
          style={{ background: 'linear-gradient(135deg, #f8e19a 0%, #e2ae2f 100%)' }}
        >
          {ui.submit}
        </button>

        <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-ink-soft">
          <span aria-hidden>🔒</span>
          {ui.privacy_line}
        </p>
      </form>

      <p className="mt-6 text-center text-xs leading-relaxed text-ink-soft/80">{disclaimer_general}</p>
    </main>
  );
}
