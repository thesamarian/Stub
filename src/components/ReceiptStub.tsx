import { Check, Copy, Download, RotateCcw, Scissors } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
} from 'react';
import { STAMP_PRESETS } from '../constants/themes';
import type { SavedStub, ThemeConfig } from '../types';
import {
  playPaperRip,
  playStampThud,
  playTapClick,
  playTearDragTick,
  triggerHaptic,
} from '../utils/audio';

interface ReceiptStubProps {
  stub: SavedStub;
  theme: ThemeConfig;
  isPreview?: boolean;
  isPrinted: boolean;
  isTorn: boolean;
  soundMuted: boolean;
  onSelectStamp?: (stamp: string) => void;
  onChangeNote?: (note: string) => void;
  onTearComplete?: () => void;
  onExportPng: (stub: SavedStub) => void;
  onCopyText: (stub: SavedStub) => void;
  onStartNewStub?: () => void;
  copied?: boolean;
}

export function ReceiptStub({
  stub,
  theme,
  isPreview = false,
  isPrinted,
  isTorn,
  soundMuted,
  onSelectStamp,
  onChangeNote,
  onTearComplete,
  onExportPng,
  onCopyText,
  onStartNewStub,
  copied = false,
}: ReceiptStubProps) {
  const [tearProgress, setTearProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [stampAnimKey, setStampAnimKey] = useState(0);
  const [customStampInput, setCustomStampInput] = useState('');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [scrollSheenY, setScrollSheenY] = useState<number | null>(null);
  const [pulseSheen, setPulseSheen] = useState(false);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const startXRef = useRef<number>(0);
  const directionRef = useRef<1 | -1>(1);
  const lastFeedbackStepRef = useRef<number>(0);
  const scrollTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPrinted && !isTorn) {
      setTearProgress(0);
      setDragging(false);
      lastFeedbackStepRef.current = 0;
    }
  }, [isPrinted, isTorn]);

  const tiltEnabled = theme.tiltEnabled ?? true;

  useEffect(() => {
    if (!tiltEnabled) {
      setScrollSheenY(null);
      return;
    }

    const handleScroll = () => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const centerRatio = (rect.top + rect.height / 2) / vh;
      const clamped = Math.max(0, Math.min(1, centerRatio));
      setScrollSheenY(Math.round(clamped * 100));

      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = window.setTimeout(() => {
        setScrollSheenY(null);
      }, 260);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    };
  }, [tiltEnabled]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const updateCardTiltFromPoint = (clientX: number, clientY: number) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const ry = (px - 0.5) * 10;
    const rx = (0.5 - py) * 10;
    setTilt({
      rx,
      ry,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  };

  const triggerTapSheenPulse = (clientX?: number, clientY?: number) => {
    if (!tiltEnabled) return;
    if (typeof clientX === 'number' && typeof clientY === 'number') {
      updateCardTiltFromPoint(clientX, clientY);
    }
    setPulseSheen(true);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setPulseSheen(false);
      setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
    }, 340);
  };

  const handleCardPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || dragging) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'BUTTON') return;
    updateCardTiltFromPoint(e.clientX, e.clientY);
  };

  const handleCardPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || dragging) return;
    if (e.pointerType === 'mouse' || e.buttons > 0 || tilt.active) {
      updateCardTiltFromPoint(e.clientX, e.clientY);
    }
  };

  const handleCardPointerUpOrLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!isPrinted || isTorn || isPreview) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
    startXRef.current = e.clientX;
    lastFeedbackStepRef.current = 0;
    const relX = e.clientX - rect.left;
    directionRef.current = relX > rect.width * 0.55 ? -1 : 1;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const usableWidth = Math.max(rect.width * 0.72, 120);
    const delta = (e.clientX - startXRef.current) * directionRef.current;
    const progress = Math.max(0, Math.min(1, delta / usableWidth));
    setTearProgress(progress);

    const step = Math.floor(progress * 8);
    if (step > lastFeedbackStepRef.current && progress < 0.82) {
      lastFeedbackStepRef.current = step;
      playTearDragTick(soundMuted, progress);
      triggerHaptic(8);
    }

    if (progress >= 0.82) {
      setDragging(false);
      setTearProgress(1);
      playPaperRip(soundMuted);
      triggerHaptic([30, 20, 45]);
      onTearComplete?.();
    }
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (tearProgress < 0.82) {
      setTearProgress(0);
      lastFeedbackStepRef.current = 0;
    }
  };

  const handleCustomStampSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = customStampInput.trim().toUpperCase().slice(0, 16);
    if (!cleaned || !onSelectStamp) return;
    setStampAnimKey((k) => k + 1);
    playStampThud(soundMuted);
    triggerHaptic(18);
    triggerTapSheenPulse();
    onSelectStamp(cleaned);
    setCustomStampInput('');
  };

  const handleStampBadgeTap = (e: PointerEvent<HTMLButtonElement>) => {
    setStampAnimKey((k) => k + 1);
    playStampThud(soundMuted);
    triggerHaptic(14);
    triggerTapSheenPulse(e.clientX, e.clientY);
  };

  const renderTopEdge = () => {
    if (theme.edge === 'serrated') return <div className="edge-serrated-top" />;
    if (theme.edge === 'perforated') return <div className="edge-perforated-top" />;
    return (
      <div
        className="h-2 w-full rounded-t-md"
        style={{ backgroundColor: 'var(--stub-paper)' }}
      />
    );
  };

  const renderBottomEdge = () => {
    if (theme.edge === 'serrated') return <div className="edge-serrated-bottom" />;
    if (theme.edge === 'perforated') return <div className="edge-perforated-bottom" />;
    return (
      <div
        className="h-2 w-full rounded-b-md"
        style={{ backgroundColor: 'var(--stub-paper)' }}
      />
    );
  };

  const stampInkColor = (() => {
    switch (theme.stampInk) {
      case 'auto':
        return 'var(--stub-stamp-ink)';
      case 'red':
        return '#DC2626';
      case 'black':
        return '#111113';
      case 'accent':
      default:
        return 'var(--stub-accent)';
    }
  })();

  const wearStyle = (() => {
    switch (theme.paperWear) {
      case 'faded':
        return { opacity: 0.94, filter: 'contrast(0.95) saturate(0.88)' };
      case 'aged':
        return { opacity: 0.96, filter: 'sepia(0.18) contrast(0.97)' };
      case 'fresh':
      default:
        return undefined;
    }
  })();

  const verdictLine = (() => {
    const doneCount = stub.claims.filter((c) => c.status === 'done').length;
    const total = stub.claims.length;
    if (total === 0 && stub.sideQuests.length === 0) return 'Blank tape. Zero alibis.';
    if (total > 0 && doneCount === total) return 'Called the shot. Collected in full.';
    if (stub.sideQuests.length > doneCount) return 'Off-script side quest run.';
    if (doneCount === 0) return 'Rough pass. Roll the leftovers.';
    return 'Partial hit. Reality still counts.';
  })();

  const detachedOffset = isTorn ? 10 : tearProgress * 14;
  const detachedRotate = isTorn ? 0 : tearProgress * -1.8 * directionRef.current;

  const glassClass = theme.glassEnabled ? 'stub-glass-surface' : '';

  const showSheen =
    tiltEnabled && (tilt.active || pulseSheen || scrollSheenY !== null);
  const sheenX = tilt.active || pulseSheen ? tilt.gx : 50;
  const sheenY =
    tilt.active || pulseSheen ? tilt.gy : (scrollSheenY ?? 50);

  return (
    <div className="w-full overflow-x-clip" style={{ perspective: '1000px' }}>
      <div
        ref={cardRef}
        onPointerDown={handleCardPointerDown}
        onPointerMove={handleCardPointerMove}
        onPointerUp={handleCardPointerUpOrLeave}
        onPointerCancel={handleCardPointerUpOrLeave}
        onPointerLeave={handleCardPointerUpOrLeave}
        className={`receipt-card-elevated relative mx-auto w-full max-w-[400px] select-none ${
          isPrinted && !isPreview && !isTorn ? 'animate-stub-print' : ''
        }`}
        style={{
          touchAction: 'pan-y',
          transform:
            tiltEnabled && !isTorn
              ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
              : undefined,
          transition: tilt.active
            ? 'transform 80ms ease-out'
            : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          transformStyle: 'preserve-3d',
          ...wearStyle,
        }}
      >
        {showSheen && (
          <div
            className="pointer-events-none absolute inset-0 z-20 rounded-lg transition-opacity duration-200"
            style={{
              background: `radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(255,255,255,0.20), transparent 64%)`,
            }}
          />
        )}

        {renderTopEdge()}

        <div
          className={`receipt-font relative px-5 pt-4 pb-5 shadow-xl ${glassClass} ${
            theme.grain ? 'paper-grain' : ''
          }`}
          style={{
            backgroundColor: 'var(--stub-paper)',
            color: 'var(--stub-ink)',
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold tracking-tight">STUB</span>
            <span
              className="text-xs font-medium tabular-nums"
              style={{ color: 'var(--stub-ink-muted)' }}
            >
              {stub.serial} · {stub.displayDate}
            </span>
          </div>
          <p
            className="mt-0.5 text-[11px] font-semibold tracking-wider uppercase"
            style={{ color: 'var(--stub-ink-muted)' }}
          >
            ISSUED TO: {stub.moniker}
          </p>

          <div
            className="my-3.5 border-b"
            style={{ borderColor: 'var(--stub-paper-border)' }}
          />

          <div>
            <p
              className="text-[11px] font-bold tracking-wider"
              style={{ color: 'var(--stub-ink-muted)' }}
            >
              CLAIMED FOR TODAY
            </p>
            {stub.claims.length === 0 ? (
              <p
                className="mt-2 text-xs italic"
                style={{ color: 'var(--stub-ink-muted)' }}
              >
                {isPreview
                  ? 'Add up to 3 claims to preview your stub...'
                  : 'No claims locked.'}
              </p>
            ) : (
              <ul className="mt-2 space-y-2.5">
                {stub.claims.map((c, idx) => {
                  const isDone = c.status === 'done';
                  const isMissed = c.status === 'missed';
                  return (
                    <li
                      key={c.id}
                      className="animate-item-in flex items-start gap-2.5 text-sm"
                      style={{ animationDelay: `${idx * 45}ms` }}
                    >
                      <span
                        className="mt-0.5 shrink-0 text-[11px] font-bold tracking-wider"
                        style={{
                          color: isDone
                            ? 'var(--stub-accent)'
                            : 'var(--stub-ink-muted)',
                        }}
                      >
                        {isDone ? '[DONE]' : isMissed ? '[MISSED]' : '[OPEN]'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`stub-strike leading-snug ${
                            isMissed ? 'stub-strike-active opacity-60' : ''
                          }`}
                        >
                          {c.text}
                        </p>
                        {isMissed && c.missReason && (
                          <p
                            className="mt-0.5 text-[11px] font-semibold"
                            style={{ color: 'var(--stub-accent)' }}
                          >
                            Reason: {c.missReason}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {stub.sideQuests.length > 0 && (
            <div className="mt-4">
              <p
                className="text-[11px] font-bold tracking-wider"
                style={{ color: 'var(--stub-ink-muted)' }}
              >
                *SIDE QUESTS*
              </p>
              <ul className="mt-2 space-y-1.5">
                {stub.sideQuests.map((q, idx) => (
                  <li
                    key={q.id}
                    className="animate-item-in flex items-start gap-2 text-xs"
                    style={{ animationDelay: `${idx * 35}ms` }}
                  >
                    <span
                      className="font-bold"
                      style={{ color: 'var(--stub-accent)' }}
                    >
                      +
                    </span>
                    <span className="leading-snug">{q.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isPrinted && !isTorn && !isPreview && onSelectStamp && (
            <div
              className="mt-4 border-t pt-3"
              style={{ borderColor: 'var(--stub-paper-border)' }}
            >
              <p
                className="text-[11px] font-bold tracking-wider"
                style={{ color: 'var(--stub-ink-muted)' }}
              >
                STAMP
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STAMP_PRESETS.map((option) => {
                  const active = stub.stamp === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={(e) => {
                        setStampAnimKey((k) => k + 1);
                        playTapClick(soundMuted, active);
                        triggerTapSheenPulse(e.clientX, e.clientY);
                        onSelectStamp(option);
                      }}
                      className="stub-press min-h-[36px] rounded border px-2.5 py-1 text-[11px] font-bold tracking-wider whitespace-nowrap"
                      style={{
                        borderColor: active
                          ? 'var(--stub-accent)'
                          : 'var(--stub-paper-border)',
                        backgroundColor: active
                          ? 'var(--stub-accent)'
                          : 'transparent',
                        color: active ? '#FFFFFF' : 'var(--stub-ink)',
                      }}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleCustomStampSubmit}
                className="mt-2 flex gap-1.5"
              >
                <input
                  type="text"
                  value={customStampInput}
                  onChange={(e) => setCustomStampInput(e.target.value)}
                  maxLength={16}
                  placeholder="+ Custom Stamp... (max 16)"
                  aria-label="Custom stamp text"
                  className="min-h-[38px] flex-1 rounded border bg-transparent px-2.5 text-xs uppercase outline-none"
                  style={{
                    borderColor: 'var(--stub-paper-border)',
                    color: 'var(--stub-ink)',
                  }}
                />
                <button
                  type="submit"
                  disabled={!customStampInput.trim()}
                  className="stub-press min-h-[38px] rounded px-3 text-[11px] font-bold uppercase whitespace-nowrap disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--stub-accent)',
                    color: '#FFFFFF',
                  }}
                >
                  Apply
                </button>
              </form>
            </div>
          )}
        </div>

        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative flex h-12 items-center justify-center overflow-hidden ${glassClass} ${
            isPrinted && !isTorn && !isPreview
              ? 'cursor-grab active:cursor-grabbing'
              : ''
          }`}
          style={{
            backgroundColor: 'var(--stub-paper)',
            touchAction: isPrinted && !isTorn && !isPreview ? 'none' : 'auto',
          }}
          aria-label={
            isPrinted && !isTorn
              ? 'Swipe across perforation line to tear off stub'
              : undefined
          }
        >
          <span
            className="pointer-events-none absolute -left-2.5 h-5 w-5 rounded-full"
            style={{ background: 'var(--stub-backdrop-base)' }}
          />
          <span
            className="pointer-events-none absolute -right-2.5 h-5 w-5 rounded-full"
            style={{ background: 'var(--stub-backdrop-base)' }}
          />

          <div
            className="mx-4 w-full border-t-2 border-dashed"
            style={{
              borderColor:
                tearProgress > 0.15 ? 'var(--stub-accent)' : 'var(--stub-paper-border)',
            }}
          />

          {tearProgress > 0 && !isTorn && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 opacity-25"
              style={{
                width: `${tearProgress * 100}%`,
                backgroundColor: 'var(--stub-accent)',
              }}
            />
          )}

          {isPrinted && !isTorn && !isPreview && (
            <div
              className="pointer-events-none absolute flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase"
              style={{
                backgroundColor: 'var(--stub-paper-solid)',
                color: 'var(--stub-accent)',
              }}
            >
              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {tearProgress > 0.08
                  ? `Tearing ${Math.round(tearProgress * 100)}%`
                  : 'Swipe across to tear'}
              </span>
            </div>
          )}
        </div>

        <div
          className="transition-transform duration-200 ease-out"
          style={{
            transform: `translate3d(0, ${detachedOffset}px, 0) rotate(${detachedRotate}deg)`,
            willChange: 'transform',
          }}
        >
          <div
            className={`receipt-font relative px-5 pt-3 pb-5 shadow-xl ${glassClass} ${
              theme.grain ? 'paper-grain' : ''
            }`}
            style={{
              backgroundColor: 'var(--stub-paper)',
              color: 'var(--stub-ink)',
            }}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p
                  className="text-[11px] font-bold tracking-wider"
                  style={{ color: 'var(--stub-ink-muted)' }}
                >
                  COMPLETION
                </p>
                <p className="mt-0.5 text-4xl font-bold tabular-nums leading-none">
                  {stub.honestyRate}%
                </p>
              </div>

              <button
                type="button"
                key={stampAnimKey}
                onPointerDown={handleStampBadgeTap}
                title="Tap to thud stamp"
                className="animate-stamp-thud stub-press shrink-0 border-[3px] px-3 py-1.5 text-center text-xs font-bold tracking-widest uppercase"
                style={{
                  borderColor: stampInkColor,
                  color: stampInkColor,
                  backgroundColor: 'transparent',
                }}
              >
                {stub.stamp}
              </button>
            </div>

            <p
              className="mt-2.5 text-[10px] font-bold tracking-wider uppercase"
              style={{ color: 'var(--stub-accent)' }}
            >
              {verdictLine}
            </p>

            <div className="mt-3">
              {isPrinted && !isTorn && !isPreview && onChangeNote ? (
                <div>
                  <label
                    htmlFor="stub-personal-note"
                    className="block text-[10px] font-bold tracking-wider uppercase"
                    style={{ color: 'var(--stub-ink-muted)' }}
                  >
                    PERSONAL NOTE / REFLECTION
                  </label>
                  <input
                    id="stub-personal-note"
                    type="text"
                    maxLength={110}
                    value={stub.note}
                    onChange={(e) => onChangeNote(e.target.value)}
                    placeholder="Add a brief note for today..."
                    className="mt-1 min-h-[38px] w-full rounded border bg-transparent px-2.5 text-xs font-medium outline-none"
                    style={{
                      borderColor: 'var(--stub-paper-border)',
                      color: 'var(--stub-ink)',
                    }}
                  />
                </div>
              ) : (
                <p className="text-xs font-medium leading-relaxed">
                  {stub.note}
                </p>
              )}
            </div>
          </div>
          {renderBottomEdge()}
        </div>
      </div>

      {isPrinted && !isTorn && !isPreview && (
        <div className="mx-auto mt-3 flex max-w-[400px] justify-center">
          <button
            type="button"
            onClick={() => {
              playPaperRip(soundMuted);
              triggerHaptic([30, 20, 45]);
              onTearComplete?.();
            }}
            className="stub-press inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium underline underline-offset-4 opacity-75 hover:opacity-100"
            style={{ color: 'var(--stub-ui-text)' }}
          >
            <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Or tap here to tear stub</span>
          </button>
        </div>
      )}

      {isTorn && (
        <div className="mx-auto mt-6 flex max-w-[400px] flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onExportPng(stub)}
              className="stub-press flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--stub-accent)',
                color: '#FFFFFF',
              }}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Save PNG</span>
            </button>

            <button
              type="button"
              onClick={() => onCopyText(stub)}
              className="stub-press flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--stub-ui-surface)',
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Text</span>
                </>
              )}
            </button>
          </div>

          {onStartNewStub && (
            <button
              type="button"
              onClick={onStartNewStub}
              className="stub-press flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-bold"
              style={{
                backgroundColor: 'var(--stub-ui-surface)',
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Stub</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
