import { ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface WelcomeScreenProps {
  initialMoniker: string;
  onStart: (moniker: string) => void;
}

export function WelcomeScreen({ initialMoniker, onStart }: WelcomeScreenProps) {
  const [moniker, setMoniker] = useState(
    initialMoniker === 'LOCAL USER' ? '' : initialMoniker
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = moniker.trim() || 'LOCAL USER';
    onStart(cleaned);
  };

  return (
    <div className="app-shell flex min-h-[100dvh] items-center justify-center px-5 py-8">
      <div
        className="w-full max-w-md rounded-2xl border p-6 shadow-2xl sm:p-8"
        style={{
          backgroundColor: 'var(--stub-ui-surface)',
          borderColor: 'var(--stub-ui-border)',
          color: 'var(--stub-ui-text)',
        }}
      >
        <div className="flex items-baseline justify-between">
          <span className="receipt-font text-2xl font-bold tracking-tight">
            STUB
          </span>
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--stub-ui-muted)' }}
          >
            Local Only · No Account
          </span>
        </div>

        <h1 className="mt-5 text-2xl font-bold tracking-tight leading-snug">
          Log what you claim. Print what happened.
        </h1>
        <p
          className="mt-2.5 text-sm leading-relaxed"
          style={{ color: 'var(--stub-ui-muted)' }}
        >
          Lock up to three commitments for the day, record what actually
          happened, and tear off your receipt stub at night.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="welcome-moniker"
              className="block text-xs font-semibold tracking-wider uppercase"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Your Name / Moniker (Optional)
            </label>
            <input
              id="welcome-moniker"
              type="text"
              maxLength={24}
              value={moniker}
              onChange={(e) => setMoniker(e.target.value)}
              placeholder="LOCAL USER"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border px-3.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--stub-ui-surface-alt)',
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            />
            <p
              className="mt-1.5 text-xs"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Printed on your receipt header. Defaults to LOCAL USER.
            </p>
          </div>

          <button
            type="submit"
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--stub-accent)',
              color: '#FFFFFF',
            }}
          >
            <span>Start Today’s Stub</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

export function SplashOverlay({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="animate-splash-fade pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
      style={{
        background: 'var(--stub-backdrop)',
        color: 'var(--stub-ui-text)',
      }}
    >
      <span className="receipt-font text-2xl font-bold tracking-[0.22em]">
        STUB
      </span>
    </div>
  );
}
