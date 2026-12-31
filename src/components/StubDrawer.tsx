import { Archive, ArrowLeft, Trash2, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { SavedStub, ThemeConfig } from '../types';
import { ReceiptStub } from './ReceiptStub';
 
interface StubDrawerProps {
  open: boolean;
  stubs: SavedStub[];
  currentTheme: ThemeConfig;
  soundMuted: boolean;
  onClose: () => void;
  onDeleteStub: (id: string) => void;
  onClearAll: () => void;
  onExportPng: (stub: SavedStub) => void;
  onCopyText: (stub: SavedStub) => void;
  copiedStubId: string | null;
  /** Shown under the receipt list. */
  footer: ReactNode;
}
 
export function StubDrawer({
  open,
  stubs,
  currentTheme,
  soundMuted,
  onClose,
  onDeleteStub,
  onClearAll,
  onExportPng,
  onCopyText,
  copiedStubId,
  footer,
}: StubDrawerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [confirmingRemoveId, setConfirmingRemoveId] = useState<string | null>(
    null
  );
 
  if (!open) return null;
 
  const totalStubs = stubs.length;
  const avgCompletion =
    totalStubs === 0
      ? 0
      : Math.round(
          stubs.reduce((acc, s) => acc + s.honestyRate, 0) / totalStubs
        );
 
  const selectedStub = stubs.find((s) => s.id === selectedId) ?? null;
 
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px] transition-opacity duration-300"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedId(null);
          setConfirmingClear(false);
          setConfirmingRemoveId(null);
          onClose();
        }
      }}
    >
      <div
        className="drawer-scroll stub-glass-surface overscroll-contain flex h-full w-full max-w-md flex-col overflow-y-auto border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--stub-ui-surface)',
          borderColor: 'var(--stub-ui-border)',
          color: 'var(--stub-ui-text)',
        }}
      >
        <div
          className="sticky top-0 z-10 border-b px-5 py-4"
          style={{
            backgroundColor: 'var(--stub-ui-surface)',
            borderColor: 'var(--stub-ui-border)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              {selectedStub && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setConfirmingRemoveId(null);
                  }}
                  aria-label="Back to stub drawer list"
                  className="stub-press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{ borderColor: 'var(--stub-ui-border)' }}
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <div className="min-w-0">
                <h2 id="drawer-title" className="truncate text-base font-bold">
                  {selectedStub ? `Stub ${selectedStub.serial}` : 'Stub Drawer'}
                </h2>
                <p
                  className="font-mono text-xs tabular-nums"
                  style={{ color: 'var(--stub-ui-muted)' }}
                >
                  {totalStubs} {totalStubs === 1 ? 'stub' : 'stubs'} saved ·{' '}
                  {avgCompletion}% avg completion
                </p>
              </div>
            </div>
 
            <div className="flex shrink-0 items-center gap-1.5">
              {!selectedStub && totalStubs > 0 && !confirmingClear && (
                <button
                  type="button"
                  onClick={() => setConfirmingClear(true)}
                  className="stub-press min-h-[38px] rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap opacity-80 hover:opacity-100"
                  style={{
                    borderColor: 'var(--stub-ui-border)',
                    color: 'var(--stub-ui-muted)',
                  }}
                >
                  Clear All
                </button>
              )}
 
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setConfirmingClear(false);
                  setConfirmingRemoveId(null);
                  onClose();
                }}
                aria-label="Close stub drawer"
                className="stub-press flex h-11 w-11 items-center justify-center rounded-xl border"
                style={{
                  borderColor: 'var(--stub-ui-border)',
                  color: 'var(--stub-ui-text)',
                }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
 
          {confirmingClear && !selectedStub && totalStubs > 0 && (
            <div
              className="animate-item-in mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
              style={{
                backgroundColor: 'var(--stub-ui-surface-alt)',
                borderColor: 'var(--stub-ui-border)',
              }}
            >
              <span className="text-xs font-medium">
                Clear all saved stubs?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="stub-press min-h-[36px] rounded-lg border px-2.5 text-xs font-medium"
                  style={{
                    borderColor: 'var(--stub-ui-border)',
                    color: 'var(--stub-ui-muted)',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmingClear(false);
                  }}
                  className="stub-press min-h-[36px] rounded-lg px-3 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--stub-accent)',
                    color: '#FFFFFF',
                  }}
                >
                  Confirm
                </button>
              </div>
            </div>
          )}
        </div>
 
        <div className="flex-1 p-5">
          {selectedStub ? (
            <div className="animate-item-in space-y-4">
              <ReceiptStub
                stub={selectedStub}
                theme={currentTheme}
                isPreview={false}
                isPrinted={true}
                isTorn={true}
                soundMuted={soundMuted}
                onExportPng={onExportPng}
                onCopyText={onCopyText}
                copied={copiedStubId === selectedStub.id}
              />
              {confirmingRemoveId === selectedStub.id ? (
                <div className="flex items-center justify-center gap-2">
                  <span className="text-xs font-medium">Remove this stub?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmingRemoveId(null)}
                    className="stub-press min-h-[44px] rounded-lg border px-3 text-xs font-medium"
                    style={{
                      borderColor: 'var(--stub-ui-border)',
                      color: 'var(--stub-ui-muted)',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteStub(selectedStub.id);
                      setConfirmingRemoveId(null);
                      setSelectedId(null);
                    }}
                    className="stub-press min-h-[44px] rounded-lg px-3 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--stub-accent)',
                      color: '#FFFFFF',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingRemoveId(selectedStub.id)}
                  className="stub-press mx-auto flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-medium opacity-70 hover:opacity-100"
                  style={{ color: 'var(--stub-ui-muted)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove from drawer</span>
                </button>
              )}
            </div>
          ) : stubs.length === 0 ? (
            <div className="animate-item-in flex flex-col items-center justify-center py-16 text-center">
              <Archive
                className="h-8 w-8 opacity-40"
                style={{ color: 'var(--stub-ui-muted)' }}
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold">
                Your Stub Drawer is empty
              </p>
              <p
                className="mt-1 max-w-xs text-xs leading-relaxed"
                style={{ color: 'var(--stub-ui-muted)' }}
              >
                Lock up to 3 claims, record what happened, print your receipt,
                and swipe across the tear line to save it here.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {stubs.map((item, idx) => (
                <li
                  key={item.id}
                  className="animate-item-in"
                  style={{ animationDelay: `${idx * 45}ms` }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="stub-press flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors duration-300"
                    style={{
                      backgroundColor: 'var(--stub-ui-surface-alt)',
                      borderColor: 'var(--stub-ui-border)',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline gap-2">
                        <span className="text-sm font-bold">
                          {item.displayDate}
                        </span>
                        <span
                          className="font-mono text-[11px] tabular-nums"
                          style={{ color: 'var(--stub-ui-muted)' }}
                        >
                          {item.serial}
                        </span>
                      </p>
                      <p
                        className="mt-1 truncate text-xs"
                        style={{ color: 'var(--stub-ui-muted)' }}
                      >
                        {item.note}
                      </p>
                      <p
                        className="mt-1.5 text-[11px] font-medium"
                        style={{ color: 'var(--stub-ui-muted)' }}
                      >
                        <span
                          className="font-bold"
                          style={{ color: 'var(--stub-accent)' }}
                        >
                          {item.stamp}
                        </span>{' '}
                        · {item.claims.length}{' '}
                        {item.claims.length === 1 ? 'claim' : 'claims'} ·{' '}
                        {item.sideQuests.length} unplanned
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="font-mono text-xl font-bold tabular-nums">
                        {item.honestyRate}%
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!selectedStub && footer}
        </div>
      </div>
    </div>
  );
}
 
 
