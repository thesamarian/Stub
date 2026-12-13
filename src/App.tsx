import { Archive, ArrowLeft, Palette, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { DailyTracker } from './components/DailyTracker';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReceiptStub } from './components/ReceiptStub';
import { StubDrawer } from './components/StubDrawer';
import { SplashOverlay, WelcomeScreen } from './components/WelcomeScreen';
import {
  applyThemeCssVars,
  computeHonestyRate,
  defaultPersonalNote,
  suggestStamp,
} from './constants/themes';
import type {
  ClaimItem,
  DayDraft,
  SavedStub,
  ThemeConfig,
  UserProfile,
} from './types';
import {
  playPrinterSequence,
  playStampThud,
  playTapClick,
  triggerHaptic,
} from './utils/audio';
import { exportStubPng, formatStubText } from './utils/exportStub';
import {
  createEmptyDraft,
  formatDisplayDate,
  loadDraft,
  loadProfile,
  loadStubDrawer,
  loadTheme,
  nextSerialNumber,
  saveDraft,
  saveProfile,
  saveStubDrawer,
  saveTheme,
} from './utils/storage';

function makeId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [draft, setDraft] = useState<DayDraft>(() => loadDraft());
  const [theme, setTheme] = useState<ThemeConfig>(() => loadTheme());
  const [stubs, setStubs] = useState<SavedStub[]>(() => loadStubDrawer());

  const [showSplash, setShowSplash] = useState<boolean>(() => profile.onboarded);

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const tearLockRef = useRef(false);
  const [soundNotice, setSoundNotice] = useState<'on' | 'off' | null>(null);

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => setShowSplash(false), 500);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  useEffect(() => {
    applyThemeCssVars(theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  useEffect(() => {
    saveStubDrawer(stubs);
  }, [stubs]);

  useEffect(() => {
    if (!soundNotice) return;
    const timer = window.setTimeout(() => setSoundNotice(null), 1400);
    return () => window.clearTimeout(timer);
  }, [soundNotice]);

  const displayDate = useMemo(
    () => formatDisplayDate(draft.dateISO),
    [draft.dateISO]
  );

  const honestyRate = useMemo(
    () => computeHonestyRate(draft.claims),
    [draft.claims]
  );

  const activeStamp = useMemo(
    () =>
      draft.chosenStamp ??
      suggestStamp(honestyRate, draft.sideQuests.length, draft.claims.length),
    [draft.chosenStamp, honestyRate, draft.sideQuests.length, draft.claims.length]
  );

  const activeNote = useMemo(() => {
    if (typeof draft.customNote === 'string') return draft.customNote;
    return defaultPersonalNote(
      honestyRate,
      draft.sideQuests.length,
      draft.claims.length
    );
  }, [
    draft.customNote,
    honestyRate,
    draft.sideQuests.length,
    draft.claims.length,
  ]);

  const nextSerial = useMemo(() => {
    const maxExisting = stubs.reduce((max, s) => {
      const num = Number.parseInt(s.serial.replace(/\D/g, ''), 10);
      return Number.isFinite(num) && num > max ? num : max;
    }, 0);
    return nextSerialNumber(maxExisting);
  }, [stubs]);

  const currentStub: SavedStub = useMemo(() => {
    if (draft.torn && draft.tornStub) {
      return draft.tornStub;
    }
    return {
      id: `today-${draft.dateISO}`,
      dateISO: draft.dateISO,
      displayDate,
      serial: nextSerial,
      moniker: profile.moniker || 'LOCAL USER',
      claims: draft.claims,
      sideQuests: draft.sideQuests,
      honestyRate,
      stamp: activeStamp,
      note:
        activeNote.trim() ||
        defaultPersonalNote(
          honestyRate,
          draft.sideQuests.length,
          draft.claims.length
        ),
      themeSnapshot: theme,
      tornAt: Date.now(),
    };
  }, [
    draft.torn,
    draft.tornStub,
    draft.dateISO,
    displayDate,
    nextSerial,
    profile.moniker,
    draft.claims,
    draft.sideQuests,
    honestyRate,
    activeStamp,
    activeNote,
    theme,
  ]);

  const handleCompleteOnboarding = (moniker: string) => {
    playTapClick(draft.soundMuted);
    triggerHaptic(15);
    setProfile({ onboarded: true, moniker });
  };

  const handleAddClaim = (text: string) => {
    playTapClick(draft.soundMuted);
    triggerHaptic(15);
    const newClaim: ClaimItem = { id: makeId(), text, status: 'pending' };
    setDraft((prev) => ({
      ...prev,
      claims: [...prev.claims, newClaim].slice(0, 3),
    }));
  };

  const handleRemoveClaim = (id: string) => {
    playTapClick(draft.soundMuted);
    setDraft((prev) => ({
      ...prev,
      claims: prev.claims.filter((c) => c.id !== id),
    }));
  };

  const handleLockClaims = () => {
    playStampThud(draft.soundMuted);
    triggerHaptic(15);
    setDraft((prev) => ({
      ...prev,
      locked: true,
    }));
  };

  const handleUnlockClaims = () => {
    playTapClick(draft.soundMuted);
    setDraft((prev) => ({
      ...prev,
      locked: false,
    }));
  };

  const handleToggleDone = (id: string) => {
    playTapClick(draft.soundMuted);
    triggerHaptic(15);
    setDraft((prev) => ({
      ...prev,
      claims: prev.claims.map((c) => {
        if (c.id !== id) return c;
        return {
          ...c,
          status: c.status === 'done' ? 'pending' : 'done',
          missReason: undefined,
        };
      }),
    }));
  };

  const handleMarkMissed = (id: string, reason: string) => {
    playTapClick(draft.soundMuted);
    triggerHaptic(15);
    setDraft((prev) => ({
      ...prev,
      claims: prev.claims.map((c) =>
        c.id === id ? { ...c, status: 'missed', missReason: reason } : c
      ),
    }));
  };

  const handleAddSideQuest = (text: string) => {
    playTapClick(draft.soundMuted);
    triggerHaptic(15);
    setDraft((prev) => ({
      ...prev,
      sideQuests: [
        ...prev.sideQuests,
        { id: makeId(), text, createdAt: Date.now() },
      ],
    }));
  };

  const handleRemoveSideQuest = (id: string) => {
    playTapClick(draft.soundMuted);
    setDraft((prev) => ({
      ...prev,
      sideQuests: prev.sideQuests.filter((q) => q.id !== id),
    }));
  };

  const handlePrintStub = () => {
    playPrinterSequence(draft.soundMuted);
    triggerHaptic([15, 25, 15]);
    setDraft((prev) => ({
      ...prev,
      printed: true,
    }));
  };

  const handleSelectStamp = (stamp: string) => {
    playStampThud(draft.soundMuted);
    triggerHaptic(15);
    setDraft((prev) => ({
      ...prev,
      chosenStamp: stamp,
    }));
  };

  const handleChangeNote = (note: string) => {
    setDraft((prev) => ({
      ...prev,
      customNote: note,
    }));
  };

  const handleTearComplete = () => {
    if (draft.torn || tearLockRef.current) return;
    tearLockRef.current = true;

    const finalized: SavedStub = {
      ...currentStub,
      id: makeId(),
      tornAt: Date.now(),
    };
    setStubs((prev) => [finalized, ...prev]);
    setDraft((prev) => ({
      ...prev,
      torn: true,
      tornStub: finalized,
    }));
  };

  const handleStartNewStub = () => {
    tearLockRef.current = false;
    playTapClick(draft.soundMuted);
    triggerHaptic(15);
    setDraft((prev) => createEmptyDraft(prev.soundMuted));
  };

  const handleExportPng = (stubToExport: SavedStub) => {
    playTapClick(draft.soundMuted);
    exportStubPng(stubToExport, theme);
  };

  const handleCopyText = async (stubToCopy: SavedStub) => {
    playTapClick(draft.soundMuted);
    const text = formatStubText(stubToCopy);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(stubToCopy.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const toggleSound = () => {
    setDraft((prev) => {
      const nextMuted = !prev.soundMuted;
      if (!nextMuted) playTapClick(false);
      setSoundNotice(nextMuted ? 'off' : 'on');
      return { ...prev, soundMuted: nextMuted };
    });
  };

  if (!profile.onboarded) {
    return (
      <WelcomeScreen
        initialMoniker={profile.moniker}
        onStart={handleCompleteOnboarding}
      />
    );
  }

  return (
    <div className="app-shell flex min-w-0 flex-col overflow-x-clip">
      <SplashOverlay visible={showSplash} />

      {/* Compact Top Bar */}
      <header
        className="sticky top-0 z-30 border-b px-3 py-2.5 sm:px-6"
        style={{
          backgroundColor: 'var(--stub-ui-surface)',
          borderColor: 'var(--stub-ui-border)',
        }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <span className="shrink-0 text-base font-bold tracking-tight whitespace-nowrap sm:text-lg">
            Stub
          </span>

          <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            <PWAInstallButton />

            {soundNotice && (
              <span
                className="hidden items-center rounded-md border px-2 py-1 text-[11px] font-semibold sm:inline-flex"
                style={{
                  borderColor: 'var(--stub-ui-border)',
                  backgroundColor: 'var(--stub-ui-surface-alt)',
                  color:
                    soundNotice === 'off'
                      ? 'var(--stub-ui-muted)'
                      : 'var(--stub-ui-text)',
                }}
              >
                {soundNotice === 'off' ? 'Muted' : 'Sound On'}
              </span>
            )}

            <button
              type="button"
              onClick={toggleSound}
              aria-label={draft.soundMuted ? 'Unmute sounds' : 'Mute sounds'}
              aria-pressed={draft.soundMuted}
              title={
                draft.soundMuted
                  ? 'Sound muted — click to unmute'
                  : 'Sound on — click to mute'
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-transform active:scale-95 sm:h-10 sm:w-10"
              style={{
                borderColor: draft.soundMuted
                  ? 'var(--stub-accent)'
                  : 'var(--stub-ui-border)',
                backgroundColor: draft.soundMuted
                  ? 'var(--stub-ui-surface-alt)'
                  : 'transparent',
                color: draft.soundMuted
                  ? 'var(--stub-accent)'
                  : 'var(--stub-ui-text)',
              }}
            >
              {draft.soundMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-transform active:scale-95 sm:min-h-[40px] sm:gap-1.5 sm:px-3 sm:text-xs"
              style={{
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Drawer</span>
              <span
                className="font-mono tabular-nums"
                style={{ color: 'var(--stub-ui-muted)' }}
              >
                {stubs.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-transform active:scale-95 sm:min-h-[40px] sm:gap-1.5 sm:px-3 sm:text-xs"
              style={{
                backgroundColor: 'var(--stub-accent)',
                color: '#FFFFFF',
              }}
            >
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Customize</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Daily Ledger */}
          <div
            className={`min-w-0 lg:col-span-6 ${
              draft.printed ? 'hidden lg:block' : 'block'
            }`}
          >
            <DailyTracker
              displayDate={displayDate}
              locked={draft.locked}
              printed={draft.printed}
              torn={draft.torn}
              claims={draft.claims}
              sideQuests={draft.sideQuests}
              onAddClaim={handleAddClaim}
              onRemoveClaim={handleRemoveClaim}
              onLockClaims={handleLockClaims}
              onUnlockClaims={handleUnlockClaims}
              onToggleDone={handleToggleDone}
              onMarkMissed={handleMarkMissed}
              onAddSideQuest={handleAddSideQuest}
              onRemoveSideQuest={handleRemoveSideQuest}
              onPrintStub={handlePrintStub}
              onStartNewStub={handleStartNewStub}
            />
          </div>

          {/* Right Column: Live Preview (Desktop) / Printed Receipt (Mobile & Desktop) */}
          <div
            className={`min-w-0 lg:col-span-6 ${
              draft.printed ? 'block' : 'hidden lg:block'
            }`}
          >
            {draft.printed && !draft.torn && (
              <div className="mb-3 flex items-center justify-between lg:hidden">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, printed: false }))
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold"
                  style={{ color: 'var(--stub-ui-text)' }}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Ledger</span>
                </button>
                <span
                  className="text-xs font-medium"
                  style={{ color: 'var(--stub-ui-muted)' }}
                >
                  Stamp &amp; tear to save
                </span>
              </div>
            )}

            <ReceiptStub
              stub={currentStub}
              theme={theme}
              isPreview={!draft.printed}
              isPrinted={draft.printed}
              isTorn={draft.torn}
              soundMuted={draft.soundMuted}
              onSelectStamp={handleSelectStamp}
              onChangeNote={handleChangeNote}
              onTearComplete={handleTearComplete}
              onExportPng={handleExportPng}
              onCopyText={handleCopyText}
              onStartNewStub={handleStartNewStub}
              copied={copiedId === currentStub.id}
            />
          </div>
        </div>
      </main>

      <CustomizeDrawer
        open={customizeOpen}
        theme={theme}
        moniker={profile.moniker}
        onChangeTheme={setTheme}
        onChangeMoniker={(m) => setProfile((prev) => ({ ...prev, moniker: m }))}
        onClose={() => setCustomizeOpen(false)}
      />

      <StubDrawer
        open={drawerOpen}
        stubs={stubs}
        currentTheme={theme}
        soundMuted={draft.soundMuted}
        onClose={() => setDrawerOpen(false)}
        onDeleteStub={(id) =>
          setStubs((prev) => prev.filter((s) => s.id !== id))
        }
        onClearAll={() => {
          playTapClick(draft.soundMuted);
          setStubs([]);
        }}
        onExportPng={handleExportPng}
        onCopyText={handleCopyText}
        copiedStubId={copiedId}
      />

      <OfflineIndicator />
    </div>
  );
}
