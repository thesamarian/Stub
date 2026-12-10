import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95"
        style={{
          backgroundColor: 'var(--stub-ui-surface-alt)',
          borderColor: 'var(--stub-ui-border)',
          color: 'var(--stub-ui-text)',
        }}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--stub-ui-surface-alt)',
            borderColor: 'var(--stub-ui-border)',
            color: 'var(--stub-ui-text)',
          }}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div
              className="w-full max-w-sm rounded-2xl border p-5 shadow-2xl"
              style={{
                backgroundColor: 'var(--stub-ui-surface)',
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <h3 id="ios-install-title" className="text-base font-bold">
                  Install Stub on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{ color: 'var(--stub-ui-muted)' }}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol
                className="mt-3 space-y-2 text-sm leading-relaxed"
                style={{ color: 'var(--stub-ui-muted)' }}
              >
                <li className="flex items-center gap-2">
                  <span>1. Tap the</span>
                  <Share className="inline h-4 w-4 shrink-0" aria-hidden="true" />
                  <strong style={{ color: 'var(--stub-ui-text)' }}>Share</strong>
                  <span>button in Safari.</span>
                </li>
                <li>
                  2. Scroll down and tap{' '}
                  <strong style={{ color: 'var(--stub-ui-text)' }}>
                    Add to Home Screen
                  </strong>
                  .
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--stub-accent)',
                  color: '#FFFFFF',
                }}
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
