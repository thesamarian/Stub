import { ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface WelcomeScreenProps {
  initialMoniker: string;
  onStart: (moniker: string) => void;
}

export function WelcomeScreen({ initialMoniker, onStart }: WelcomeScreenProps) {
 const [moniker, setMoniker] = useState(
    initialMoniker === 'LOCAL USER' || initialMoniker === 'Stranger'
      ? ''
      : initialMoniker
  );
  const [exiting, setExiting] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (exiting) return;
    setExiting(true);
    const cleaned = moniker.trim() || 'Stranger';
    setTimeout(() => {
      onStart(cleaned);
    }, 240);
  };
  return (
    <div
      className={`app-shell flex min-h-[100dvh] items-center justify-center px-5 py-8 transition-all duration-200 ease-out ${
        exiting ? 'scale-[0.97] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      <div
        className="w-full max-w-sm rounded-2xl border p-6 sm:p-7"
        style={{
          backgroundColor: 'var(--stub-ui-surface)',
          borderColor: 'var(--stub-ui-border)',
          color: 'var(--stub-ui-text)',
        }}
      >
        <div className="receipt-font text-2xl font-bold tracking-tight">
          STUB
        </div>

        <p
          className="mt-2 text-xs leading-relaxed"
          style={{ color: 'var(--stub-ui-muted)' }}
        >
          Stub is a receipt-style day tracker, where you predict 3 things that you think will happen to you, and then at the end you see whether your day got like that. Then just get your Stub containing a summary !. Please consider{' '}
          <a
            href="https://github.com/thesamarian/Stub"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
            style={{ color: 'var(--stub-ui-text)' }}
          >
            starring the repo
          </a>{' '}
          if you like it!
          And share with whoever need this
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <label
            htmlFor="welcome-moniker"
            className="block text-[11px] font-semibold tracking-wider uppercase"
            style={{ color: 'var(--stub-ui-muted)' }}
          >
            Write your name you want on your stub
          </label>

          <input
            id="welcome-moniker"
            type="text"
            maxLength={24}
            value={moniker}
            onChange={(e) => setMoniker(e.target.value)}
            placeholder="Your name"
            className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm outline-none"
            style={{
              backgroundColor: 'var(--stub-ui-surface-alt)',
              borderColor: 'var(--stub-ui-border)',
              color: 'var(--stub-ui-text)',
            }}
          />

          <button
            type="submit"
            disabled={exiting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-transform active:scale-[0.98] disabled:opacity-80"
            style={{
              backgroundColor: 'var(--stub-accent)',
              color: '#FFFFFF',
            }}
          >
            <span>Go</span>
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
