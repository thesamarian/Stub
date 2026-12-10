import { Check, Lock, Plus, Printer, RotateCcw, Unlock, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { MISS_REASON_PRESETS } from '../constants/themes';
import type { ClaimItem, SideQuest } from '../types';

interface DailyTrackerProps {
  displayDate: string;
  locked: boolean;
  printed: boolean;
  torn: boolean;
  claims: ClaimItem[];
  sideQuests: SideQuest[];
  onAddClaim: (text: string) => void;
  onRemoveClaim: (id: string) => void;
  onLockClaims: () => void;
  onUnlockClaims: () => void;
  onToggleDone: (id: string) => void;
  onMarkMissed: (id: string, reason: string) => void;
  onAddSideQuest: (text: string) => void;
  onRemoveSideQuest: (id: string) => void;
  onPrintStub: () => void;
  onStartNewStub: () => void;
}

export function DailyTracker({
  displayDate,
  locked,
  printed,
  torn,
  claims,
  sideQuests,
  onAddClaim,
  onRemoveClaim,
  onLockClaims,
  onUnlockClaims,
  onToggleDone,
  onMarkMissed,
  onAddSideQuest,
  onRemoveSideQuest,
  onPrintStub,
  onStartNewStub,
}: DailyTrackerProps) {
  const [claimInput, setClaimInput] = useState('');
  const [questInput, setQuestInput] = useState('');
  const [missTargetId, setMissTargetId] = useState<string | null>(null);
  const [customMissInput, setCustomMissInput] = useState('');

  const handleClaimSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = claimInput.trim();
    if (!trimmed || claims.length >= 3) return;
    onAddClaim(trimmed);
    setClaimInput('');
  };

  const handleQuestSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = questInput.trim();
    if (!trimmed) return;
    onAddSideQuest(trimmed);
    setQuestInput('');
  };

  const handleCustomMissSubmit = (e: FormEvent, claimId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = customMissInput.trim();
    if (!trimmed) return;
    onMarkMissed(claimId, trimmed);
    setCustomMissInput('');
    setMissTargetId(null);
  };

  const doneCount = claims.filter((c) => c.status === 'done').length;
  const missedCount = claims.filter((c) => c.status === 'missed').length;

  return (
    <section
      aria-label="Today's Ledger"
      className="flex flex-col gap-5 rounded-2xl border p-4 sm:p-6"
      style={{
        backgroundColor: 'var(--stub-ui-surface)',
        borderColor: 'var(--stub-ui-border)',
      }}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p
            className="text-xs font-medium tracking-wide"
            style={{ color: 'var(--stub-ui-muted)' }}
          >
            {displayDate} · {claims.length}/3 Claims
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
            {!locked
              ? 'What do you claim today?'
              : torn
                ? 'Stub filed to history'
                : 'Reality Check'}
          </h1>
        </div>

        {locked && !printed && !torn && (
          <button
            type="button"
            onClick={onUnlockClaims}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-transform active:scale-95"
            style={{
              borderColor: 'var(--stub-ui-border)',
              color: 'var(--stub-ui-muted)',
            }}
          >
            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </button>
        )}

        {torn && (
          <button
            type="button"
            onClick={onStartNewStub}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95"
            style={{
              borderColor: 'var(--stub-ui-border)',
              backgroundColor: 'var(--stub-ui-surface-alt)',
              color: 'var(--stub-ui-text)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Stub</span>
          </button>
        )}
      </div>

      {/* Phase 1: Claim input when unlocked */}
      {!locked && (
        <div className="space-y-3">
          <form onSubmit={handleClaimSubmit} className="flex gap-2">
            <input
              type="text"
              value={claimInput}
              onChange={(e) => setClaimInput(e.target.value)}
              disabled={claims.length >= 3}
              maxLength={80}
              placeholder={
                claims.length >= 3
                  ? '3 claims locked max'
                  : `Claim ${claims.length + 1} of 3 (e.g. Finish draft)`
              }
              aria-label="New claim for today"
              className="min-h-[46px] flex-1 rounded-xl border px-3.5 text-sm outline-none transition-colors disabled:opacity-50"
              style={{
                backgroundColor: 'var(--stub-ui-surface-alt)',
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            />
            <button
              type="submit"
              disabled={!claimInput.trim() || claims.length >= 3}
              aria-label="Add claim"
              className="inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl px-4 text-sm font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95 disabled:opacity-40"
              style={{
                backgroundColor: 'var(--stub-accent)',
                color: '#FFFFFF',
              }}
            >
              <Plus className="h-4 w-4 sm:mr-1" aria-hidden="true" />
              <span className="hidden sm:inline">Add</span>
            </button>
          </form>

          {claims.length === 0 ? (
            <p
              className="py-3 text-sm"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Lock up to 3 clear commitments for today.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--stub-ui-border)' }}>
              {claims.map((claim, idx) => (
                <li
                  key={claim.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                  style={{ borderColor: 'var(--stub-ui-border)' }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="text-xs font-mono tabular-nums"
                      style={{ color: 'var(--stub-ui-muted)' }}
                    >
                      0{idx + 1}
                    </span>
                    <span className="truncate text-sm font-medium">
                      {claim.text}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveClaim(claim.id)}
                    aria-label={`Remove claim ${claim.text}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors"
                    style={{ color: 'var(--stub-ui-muted)' }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {claims.length > 0 && (
            <button
              type="button"
              onClick={onLockClaims}
              className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--stub-accent)',
                color: '#FFFFFF',
              }}
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>
                Lock In {claims.length} {claims.length === 1 ? 'Claim' : 'Claims'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Phase 2: Locked claims + Reality Check */}
      {locked && (
        <div className="space-y-4">
          <div
            className="flex items-center justify-between text-xs"
            style={{ color: 'var(--stub-ui-muted)' }}
          >
            <span>Tap item for DONE · or mark MISSED</span>
            <span className="font-mono tabular-nums">
              {doneCount} done · {missedCount} missed
            </span>
          </div>

          <ul className="space-y-2.5">
            {claims.map((claim) => {
              const isDone = claim.status === 'done';
              const isMissed = claim.status === 'missed';
              const showReasonPicker = missTargetId === claim.id;

              return (
                <li
                  key={claim.id}
                  className="rounded-xl border transition-colors"
                  style={{
                    backgroundColor: 'var(--stub-ui-surface-alt)',
                    borderColor: isDone
                      ? 'var(--stub-accent)'
                      : 'var(--stub-ui-border)',
                  }}
                >
                  <div className="flex items-center gap-2 p-2">
                    <button
                      type="button"
                      disabled={torn}
                      onClick={() => {
                        setMissTargetId(null);
                        onToggleDone(claim.id);
                      }}
                      className="flex min-h-[44px] flex-1 items-center gap-3 rounded-lg px-2 text-left transition-opacity disabled:cursor-default"
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition-colors"
                        style={{
                          backgroundColor: isDone
                            ? 'var(--stub-accent)'
                            : 'transparent',
                          borderColor: isDone
                            ? 'var(--stub-accent)'
                            : 'var(--stub-ui-border)',
                          color: isDone ? '#FFFFFF' : 'var(--stub-ui-muted)',
                        }}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        ) : isMissed ? (
                          <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                        ) : null}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium leading-snug ${
                            isMissed ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {claim.text}
                        </p>
                        {isDone && (
                          <p
                            className="mt-0.5 text-[11px] font-bold tracking-wider"
                            style={{ color: 'var(--stub-accent)' }}
                          >
                            DONE
                          </p>
                        )}
                        {isMissed && (
                          <p
                            className="mt-0.5 text-xs font-medium"
                            style={{ color: 'var(--stub-accent)' }}
                          >
                            MISSED
                            {claim.missReason ? ` · ${claim.missReason}` : ''}
                          </p>
                        )}
                      </div>
                    </button>

                    {!torn && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!isMissed) {
                            onMarkMissed(claim.id, claim.missReason ?? '');
                            setCustomMissInput(claim.missReason ?? '');
                            setMissTargetId(claim.id);
                          } else {
                            setCustomMissInput(claim.missReason ?? '');
                            setMissTargetId(showReasonPicker ? null : claim.id);
                          }
                        }}
                        className="min-h-[44px] shrink-0 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-transform active:scale-95"
                        style={{
                          borderColor:
                            isMissed || showReasonPicker
                              ? 'var(--stub-accent)'
                              : 'var(--stub-ui-border)',
                          color:
                            isMissed || showReasonPicker
                              ? 'var(--stub-accent)'
                              : 'var(--stub-ui-muted)',
                        }}
                      >
                        {isMissed ? 'Reason' : 'Missed'}
                      </button>
                    )}
                  </div>

                  {/* Miss Reason Chips + Custom Reason Input */}
                  {showReasonPicker && !torn && (
                    <div
                      className="space-y-2 border-t p-2.5"
                      style={{ borderColor: 'var(--stub-ui-border)' }}
                    >
                      <div className="grid grid-cols-2 gap-1.5">
                        {MISS_REASON_PRESETS.map((preset) => {
                          const active =
                            claim.status === 'missed' &&
                            claim.missReason === preset;
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                onMarkMissed(claim.id, preset);
                                setMissTargetId(null);
                              }}
                              className="min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-transform active:scale-95"
                              style={{
                                backgroundColor: active
                                  ? 'var(--stub-accent)'
                                  : 'var(--stub-ui-surface)',
                                borderColor: active
                                  ? 'var(--stub-accent)'
                                  : 'var(--stub-ui-border)',
                                color: active
                                  ? '#FFFFFF'
                                  : 'var(--stub-ui-text)',
                              }}
                            >
                              {preset}
                            </button>
                          );
                        })}
                      </div>

                      <form
                        onSubmit={(e) => handleCustomMissSubmit(e, claim.id)}
                        className="flex gap-1.5"
                      >
                        <input
                          type="text"
                          value={customMissInput}
                          onChange={(e) => setCustomMissInput(e.target.value)}
                          maxLength={48}
                          placeholder="Or type a custom reason..."
                          aria-label="Custom miss reason"
                          className="min-h-[42px] flex-1 rounded-lg border px-3 text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--stub-ui-surface)',
                            borderColor: 'var(--stub-ui-border)',
                            color: 'var(--stub-ui-text)',
                          }}
                        />
                        <button
                          type="submit"
                          disabled={!customMissInput.trim()}
                          className="min-h-[42px] rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap disabled:opacity-40"
                          style={{
                            backgroundColor: 'var(--stub-accent)',
                            color: '#FFFFFF',
                          }}
                        >
                          Save
                        </button>
                      </form>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Unplanned / Side Quests */}
          <div
            className="border-t pt-4"
            style={{ borderColor: 'var(--stub-ui-border)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Unplanned / Side Quests
              </h2>
              <span
                className="text-xs font-mono tabular-nums"
                style={{ color: 'var(--stub-ui-muted)' }}
              >
                {sideQuests.length} logged
              </span>
            </div>

            {!torn && (
              <form onSubmit={handleQuestSubmit} className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={questInput}
                  onChange={(e) => setQuestInput(e.target.value)}
                  maxLength={80}
                  placeholder="What did you actually do instead?"
                  aria-label="Log an unplanned activity"
                  className="min-h-[44px] flex-1 rounded-xl border px-3.5 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--stub-ui-surface-alt)',
                    borderColor: 'var(--stub-ui-border)',
                    color: 'var(--stub-ui-text)',
                  }}
                />
                <button
                  type="submit"
                  disabled={!questInput.trim()}
                  aria-label="Add unplanned item"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95 disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--stub-ui-surface-alt)',
                    borderColor: 'var(--stub-ui-border)',
                    color: 'var(--stub-ui-text)',
                  }}
                >
                  <Plus className="h-4 w-4 sm:mr-1" aria-hidden="true" />
                  <span className="hidden sm:inline">Log</span>
                </button>
              </form>
            )}

            {sideQuests.length > 0 && (
              <ul className="mt-2.5 space-y-1.5">
                {sideQuests.map((quest) => (
                  <li
                    key={quest.id}
                    className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm"
                    style={{ backgroundColor: 'var(--stub-ui-surface-alt)' }}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: 'var(--stub-accent)' }}
                      >
                        +
                      </span>
                      <span className="truncate">{quest.text}</span>
                    </div>
                    {!torn && (
                      <button
                        type="button"
                        onClick={() => onRemoveSideQuest(quest.id)}
                        aria-label={`Delete item ${quest.text}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
                        style={{ color: 'var(--stub-ui-muted)' }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Print Today's Stub CTA */}
          {!printed && !torn && (
            <button
              type="button"
              onClick={onPrintStub}
              className="mt-1 flex w-full min-h-[50px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold shadow-sm transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--stub-accent)',
                color: '#FFFFFF',
              }}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print Today’s Stub</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
