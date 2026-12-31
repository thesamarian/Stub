import {
  Archive,
  ArrowLeft,
  Bell,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackupPanel } from './components/BackupPanel';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { DailyTracker } from './components/DailyTracker';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReceiptStub } from './components/ReceiptStub';
import { StorageAlerts } from './components/StorageAlerts';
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
  ReminderPrefs,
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
import {
  downloadBackup,
  downloadPreservedData,
  mergeStubs,
  type ParsedBackup,
} from './utils/backup';
import { exportStubPng, formatStubText } from './utils/exportStub';
import {
  createEmptyDraft,
  formatDisplayDate,
  getStorageProblems,
  getTodayISO,
  hasUnfinishedWork,
  listPreservedRecords,
  loadDraft,
  loadProfile,
  loadReminderPrefs,
  loadStubDrawer,
  loadTheme,
  nextSerialNumber,
  saveDraft,
  saveProfile,
  saveReminderPrefs,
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
 
function getReceiptMood(
  draft: DayDraft,
  isEveningPhase: boolean
): { tag: string; line: string } {
  if (draft.torn) {
    return { tag: 'DONE !', line: 'Saved in your drawer. Come back again!' };
  }
  if (draft.printed) {
    return { tag: 'Woah', line: 'Put a stamp and rip your Stub' };
  }
  if (draft.locked) {
    return { tag: 'Locked It', line: 'Locked. Let’s see what happens' };
  }
  if (isEveningPhase) {
    return { tag: 'Closing Time', line: 'See before light goes out !!' };
  }
  return { tag: 'Write them', line: '3 claims. Lock them for today' };
}
 
async function showStubNotification(title: string, body: string, tag?: string) {
  if (
    typeof Notification === 'undefined' ||
    Notification.permission !== 'granted'
  ) {
    return;
  }
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, { body, tag });
      return;
    }
  } catch {}
  try {
    const notification = new Notification(title, { body, tag });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {}
}
 
export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [draft, setDraft] = useState<DayDraft>(() => loadDraft());
  const [theme, setTheme] = useState<ThemeConfig>(() => loadTheme());
  const [stubs, setStubs] = useState<SavedStub[]>(() => loadStubDrawer());
  const [reminders, setReminders] = useState<ReminderPrefs>(() =>
    loadReminderPrefs()
  );
 
  const [showSplash, setShowSplash] = useState<boolean>(() => profile.onboarded);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const tearLockRef = useRef(false);
  const [soundNotice, setSoundNotice] = useState<'on' | 'off' | null>(null);
  const [nowHour, setNowHour] = useState<number>(() => new Date().getHours());
 
  useEffect(() => {
    const id = window.setInterval(
      () => setNowHour(new Date().getHours()),
      60_000
    );
    return () => window.clearInterval(id);
  }, []);
 
  const [todayISO, setTodayISO] = useState<string>(() => getTodayISO());
  const lastDayRef = useRef<string>(todayISO);
 
  // Notice the date changing while the app stays open or returns from background.
  useEffect(() => {
    const checkDay = () => {
      const today = getTodayISO();
      if (today === lastDayRef.current) return;
      lastDayRef.current = today;
      setTodayISO(today);
      tearLockRef.current = false;
      setDraft((prev) =>
        hasUnfinishedWork(prev) ? prev : createEmptyDraft(prev.soundMuted)
      );
    };
    const id = window.setInterval(checkDay, 30_000);
    document.addEventListener('visibilitychange', checkDay);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', checkDay);
    };
  }, []);
 
  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => setShowSplash(false), 500);
    return () => window.clearTimeout(timer);
  }, [showSplash]);
 
  const [storageProblems] = useState(getStorageProblems);
  const [failedSaves, setFailedSaves] = useState<ReadonlySet<string>>(new Set());
  const loadedStubsRef = useRef(stubs);
 
  const reportSave = useCallback((key: string, ok: boolean) => {
    setFailedSaves((prev) => {
      if (prev.has(key) !== ok) return prev;
      const next = new Set(prev);
      if (ok) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);
 
  useEffect(() => {
    applyThemeCssVars(theme);
    reportSave('theme', saveTheme(theme));
  }, [theme, reportSave]);
 
  useEffect(() => {
    reportSave('profile', saveProfile(profile));
  }, [profile, reportSave]);
 
  useEffect(() => {
    reportSave('draft', saveDraft(draft));
  }, [draft, reportSave]);
 
  useEffect(() => {
    if (stubs === loadedStubsRef.current) return;
    reportSave('drawer', saveStubDrawer(stubs));
  }, [stubs, reportSave]);
 
  useEffect(() => {
    reportSave('reminders', saveReminderPrefs(reminders));
  }, [reminders, reportSave]);
 
  useEffect(() => {
    if (!reminders.enabled) return;
    if (
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    ) {
      return;
    }
 
    const checkSlot = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
      const dayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
 
      let slot: 'AM' | 'PM' | null = null;
      if (hhmm >= reminders.morningTime && now.getHours() < 13) slot = 'AM';
      if (hhmm >= reminders.eveningTime) slot = 'PM';
      if (!slot) return;
 
      const slotId = `${dayKey}-${slot}`;
      if (reminders.lastFiredSlot === slotId) return;
 
      void showStubNotification(
        slot === 'AM' ? 'Stub · Register Open' : 'Stub · Last Call',
        slot === 'AM'
          ? 'Put 3 claims on the tape before the day hijacks you.'
          : 'Did reality match the receipt? Stamp it and tear.',
        slotId
      );
 
      setReminders((prev) => ({ ...prev, lastFiredSlot: slotId }));
    };
 
    checkSlot();
    const interval = window.setInterval(checkSlot, 30_000);
    return () => window.clearInterval(interval);
  }, [reminders]);
 
  useEffect(() => {
    if (!soundNotice) return;
    const timer = window.setTimeout(() => setSoundNotice(null), 1400);
    return () => window.clearTimeout(timer);
  }, [soundNotice]);
 
  const isEveningPhase = nowHour >= 19 || nowHour < 5;
  const mood = useMemo(
    () => getReceiptMood(draft, isEveningPhase),
    [draft, isEveningPhase]
  );
 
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
      note: draft.printed
        ? activeNote
        : activeNote.trim() ||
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
    draft.printed,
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
 
  const carryOverCount = useMemo(
    () => draft.claims.filter((c) => c.status === 'missed').length,
    [draft.claims]
  );
 
  const handleCompleteOnboarding = (moniker: string) => {
    playPrinterSequence(draft.soundMuted);
    triggerHaptic([15, 20]);
    setProfile({ onboarded: true, moniker });
  };
 
  const handleAddClaim = (text: string) => {
    playTapClick(draft.soundMuted);
    triggerHaptic(12);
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
    triggerHaptic([15, 25]);
    setDraft((prev) => ({ ...prev, locked: true }));
  };
 
  const handleUnlockClaims = () => {
    playTapClick(draft.soundMuted);
    setDraft((prev) => ({ ...prev, locked: false }));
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
    triggerHaptic(12);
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
    setDraft((prev) => ({ ...prev, printed: true }));
  };
 
  const handleSelectStamp = (stamp: string) => {
    playStampThud(draft.soundMuted);
    triggerHaptic([20, 15]);
    setDraft((prev) => ({ ...prev, chosenStamp: stamp }));
  };
 
  const handleChangeNote = (note: string) => {
    setDraft((prev) => ({ ...prev, customNote: note }));
  };
 
  const handleTearComplete = (): boolean => {
    if (draft.torn || tearLockRef.current) return true;
    tearLockRef.current = true;
 
    const finalized: SavedStub = {
      ...currentStub,
      id: makeId(),
      note:
        currentStub.note.trim() ||
        defaultPersonalNote(
          honestyRate,
          draft.sideQuests.length,
          draft.claims.length
        ),
      tornAt: Date.now(),
    };
    const nextStubs = [finalized, ...stubs];
    const saved = saveStubDrawer(nextStubs);
    reportSave('drawer', saved);
    if (!saved) {
      tearLockRef.current = false;
      return false;
    }
 
    playPrinterSequence(draft.soundMuted);
    triggerHaptic([25, 20, 35]);
    setStubs(nextStubs);
    setDraft((prev) => ({
      ...prev,
      torn: true,
      tornStub: finalized,
    }));
    return true;
  };
 
  const handleStartNewStub = (carryMissed = false) => {
    tearLockRef.current = false;
    playPrinterSequence(draft.soundMuted);
    triggerHaptic(15);
    setDraft((prev) => {
      const fresh = createEmptyDraft(prev.soundMuted);
      if (!carryMissed) return fresh;
      const carried: ClaimItem[] = prev.claims
        .filter((c) => c.status === 'missed')
        .slice(0, 3)
        .map((c) => ({
          id: makeId(),
          text: c.text,
          status: 'pending',
        }));
      return { ...fresh, claims: carried };
    });
  };
 
  const isOverdue = draft.dateISO !== todayISO && hasUnfinishedWork(draft);
 
  const handleDiscardOldDay = () => {
    if (!window.confirm(`Discard the unfinished stub from ${displayDate}?`)) {
      return;
    }
    handleStartNewStub(false);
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
    } catch {}
  };
 
  const handleDownloadBackup = () => {
    downloadBackup({ stubs, draft, theme, profile, reminders });
  };
 
  const handleDownloadPreserved = () => {
    downloadPreservedData(listPreservedRecords());
  };
 
  const handleRetrySave = () => {
    reportSave('theme', saveTheme(theme));
    reportSave('profile', saveProfile(profile));
    reportSave('draft', saveDraft(draft));
    reportSave('drawer', saveStubDrawer(stubs));
    reportSave('reminders', saveReminderPrefs(reminders));
  };
 
  const handleRestoreBackup = (backup: ParsedBackup, includeSettings: boolean): boolean => {
    const { data } = backup;
    const { merged, added } = mergeStubs(stubs, data.stubs);
    if (added > 0) {
      const saved = saveStubDrawer(merged);
      reportSave('drawer', saved);
      if (!saved) return false;
      setStubs(merged);
    }
    // An unfinished day is only brought back onto a blank one.
    const isBlankDay = !draft.torn && !hasUnfinishedWork(draft);
    if (isBlankDay && data.draft && hasUnfinishedWork(data.draft)) {
      setDraft(data.draft);
    }
    if (includeSettings) {
      if (data.theme) setTheme(data.theme);
      if (data.profile) setProfile({ ...data.profile, onboarded: true });
      if (data.reminders) setReminders(data.reminders);
    }
    return true;
  };
 
  const toggleSound = () => {
    setDraft((prev) => {
      const nextMuted = !prev.soundMuted;
      if (!nextMuted) playTapClick(false);
      setSoundNotice(nextMuted ? 'off' : 'on');
      return { ...prev, soundMuted: nextMuted };
    });
  };
 
  const handleEnableReminders = async () => {
    if (typeof Notification === 'undefined') {
      setReminderOpen(true);
      return;
    }
    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setReminderOpen(true);
        return;
      }
    }
    setReminders((prev) => ({ ...prev, enabled: true }));
    setReminderOpen(true);
  };
 
  const handleTestPing = () => {
    playStampThud(draft.soundMuted);
    triggerHaptic(20);
    void showStubNotification(
      'Stub · Test Ping',
      isEveningPhase
        ? 'Evening check: did you actually do what you claimed?'
        : 'Morning check: 3 claims, zero excuses.'
    );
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
<header
        className="stub-glass-surface sticky top-0 z-30 border-b px-2.5 py-2 sm:px-6 sm:py-2.5"
        style={{
          backgroundColor: 'var(--stub-ui-surface)',
          borderColor: 'var(--stub-ui-border)',
        }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <span className="receipt-font shrink-0 text-sm font-bold tracking-tight whitespace-nowrap sm:text-lg">
              Stub
            </span>
            <span
              className="receipt-font inline-flex shrink-0 rounded-full border px-1.5 py-0.5 text-[11px] font-semibold tracking-wider uppercase whitespace-nowrap sm:px-2"
              style={{
                borderColor: 'var(--stub-accent)',
                color: 'var(--stub-accent)',
              }}
            >
              {mood.tag}
            </span>
          </div>
 
          <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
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
              onClick={handleEnableReminders}
              aria-label="Daily reminder settings"
              title="Morning & evening pings"
              className="stub-press flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border min-[360px]:h-10 min-[360px]:w-10"
              style={{
                borderColor: reminders.enabled
                  ? 'var(--stub-accent)'
                  : 'var(--stub-ui-border)',
                backgroundColor: reminders.enabled
                  ? 'var(--stub-ui-surface-alt)'
                  : 'transparent',
                color: reminders.enabled
                  ? 'var(--stub-accent)'
                  : 'var(--stub-ui-text)',
              }}
            >
              <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
 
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
              className="stub-press flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border min-[360px]:h-10 min-[360px]:w-10"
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
                <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
            </button>
 
            <button
              type="button"
              onClick={() => {
                playTapClick(draft.soundMuted);
                setDrawerOpen(true);
              }}
              aria-label={`Drawer (${stubs.length})`}
              className="stub-press inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold whitespace-nowrap min-[360px]:h-10 sm:gap-1.5 sm:px-3 sm:text-xs"
              style={{
                borderColor: 'var(--stub-ui-border)',
                color: 'var(--stub-ui-text)',
              }}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">Drawer</span>
              <span
                className="font-mono tabular-nums"
                style={{ color: 'var(--stub-ui-muted)' }}
              >
                {stubs.length}
              </span>
            </button>
 
            <button
              type="button"
              onClick={() => {
                playTapClick(draft.soundMuted);
                setCustomizeOpen(true);
              }}
              aria-label="Customize"
              className="stub-press inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold whitespace-nowrap min-[360px]:h-10 min-[360px]:min-w-10 sm:px-3 sm:text-xs"
              style={{
                backgroundColor: 'var(--stub-accent)',
                color: '#FFFFFF',
              }}
            >
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Customize</span>
            </button>
          </div>
        </div>
      </header>
 
      <main className="mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col px-4 py-4 sm:px-6 sm:py-7">
        <StorageAlerts
          problems={storageProblems}
          saveFailed={failedSaves.size > 0}
          onDownloadPreserved={handleDownloadPreserved}
          onDownloadBackup={handleDownloadBackup}
          onRetrySave={handleRetrySave}
        />
 
        {isOverdue && (
          <div
            role="status"
            className="mb-3 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-1.5 text-xs"
            style={{
              backgroundColor: 'var(--stub-ui-surface)',
              borderColor: 'var(--stub-accent)',
            }}
          >
            <span className="min-w-0 flex-1 font-semibold">
              {displayDate} is still open. Tear it to start today.
            </span>
            <button
              type="button"
              onClick={handleDiscardOldDay}
              className="stub-press min-h-[40px] shrink-0 rounded-md px-2 text-[11px] font-semibold underline"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Discard
            </button>
          </div>
        )}
 
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--stub-ui-surface)',
            borderColor: 'var(--stub-ui-border)',
          }}
        >
          <div className="flex items-center gap-2">
            {isEveningPhase ? (
              <Moon
                className="h-3.5 w-3.5"
                style={{ color: 'var(--stub-accent)' }}
              />
            ) : (
              <Sun
                className="h-3.5 w-3.5"
                style={{ color: 'var(--stub-accent)' }}
              />
            )}
            <span className="font-semibold">{mood.line}</span>
            <span
              className="receipt-font hidden sm:inline"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              · {nextSerial}
            </span>
          </div>
 
          <div className="flex items-center gap-2">
            {draft.torn && carryOverCount > 0 && (
              <button
                type="button"
                onClick={() => handleStartNewStub(true)}
                className="stub-press inline-flex min-h-[44px] items-center gap-1 rounded-md px-3 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--stub-accent)',
                  color: '#FFFFFF',
                }}
              >
                <RotateCcw className="h-3 w-3" />
                Roll {carryOverCount} missed over
              </button>
            )}
            {!draft.printed && draft.claims.length > 0 && (
              <button
                type="button"
                onClick={handlePrintStub}
                className="stub-press inline-flex min-h-[44px] items-center gap-1 rounded-md px-3 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--stub-ui-surface-alt)',
                  color: 'var(--stub-ui-text)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                Print Stub
              </button>
            )}
          </div>
        </div>
 
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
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
              onStartNewStub={() => handleStartNewStub(false)}
            />
          </div>
 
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
                  className="stub-press inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold"
                  style={{ color: 'var(--stub-ui-text)' }}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Ledger</span>
                </button>
                <span
                  className="text-xs font-medium"
                  style={{ color: 'var(--stub-ui-muted)' }}
                >
                  Stamp &amp; rip to archive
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
              onStartNewStub={() => handleStartNewStub(false)}
              copied={copiedId === currentStub.id}
            />
          </div>
        </div>
      </main>
 
      {reminderOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setReminderOpen(false)}
        >
          <div
            className="stub-glass-surface w-full max-w-sm rounded-2xl border p-5"
            style={{
              backgroundColor: 'var(--stub-ui-surface)',
              borderColor: 'var(--stub-ui-border)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="receipt-font text-sm font-bold uppercase">
              Shift Pings
            </h2>
            <p
              className="mt-1 text-xs"
              style={{ color: 'var(--stub-ui-muted)' }}
            >
              Opening call in the morning, reality check at night. (Browsers
              only fire these when Stub is active—mirror them on your phone
              clock for lock-screen alarms.)
            </p>
 
            <div className="mt-4 space-y-3 text-xs">
              <label className="flex items-center justify-between">
                <span>Opening Call</span>
                <input
                  type="time"
                  value={reminders.morningTime}
                  onChange={(e) =>
                    setReminders((prev) => ({
                      ...prev,
                      morningTime: e.target.value,
                    }))
                  }
                  className="rounded-lg border px-2.5 py-1.5 font-mono"
                  style={{
                    backgroundColor: 'var(--stub-ui-surface-alt)',
                    borderColor: 'var(--stub-ui-border)',
                  }}
                />
              </label>
 
              <label className="flex items-center justify-between">
                <span>Last Call</span>
                <input
                  type="time"
                  value={reminders.eveningTime}
                  onChange={(e) =>
                    setReminders((prev) => ({
                      ...prev,
                      eveningTime: e.target.value,
                    }))
                  }
                  className="rounded-lg border px-2.5 py-1.5 font-mono"
                  style={{
                    backgroundColor: 'var(--stub-ui-surface-alt)',
                    borderColor: 'var(--stub-ui-border)',
                  }}
                />
              </label>
 
              <label className="flex items-center justify-between pt-1">
                <span>Arm pings</span>
                <input
                  type="checkbox"
                  checked={reminders.enabled}
                  onChange={(e) =>
                    setReminders((prev) => ({
                      ...prev,
                      enabled: e.target.checked,
                    }))
                  }
                />
              </label>
            </div>
 
            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleTestPing}
                className="stub-press rounded-lg border px-3 py-2 text-xs font-semibold"
                style={{
                  borderColor: 'var(--stub-ui-border)',
                  color: 'var(--stub-ui-text)',
                }}
              >
                Test Ping
              </button>
              <button
                type="button"
                onClick={() => setReminderOpen(false)}
                className="stub-press rounded-lg px-3.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--stub-accent)',
                  color: '#FFFFFF',
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
 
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
        footer={
          <BackupPanel
            stubs={stubs}
            hasPreservedData={storageProblems.some((problem) => problem.preserved)}
            onDownload={handleDownloadBackup}
            onDownloadPreserved={handleDownloadPreserved}
            onRestore={handleRestoreBackup}
          />
        }
      />
 
      <OfflineIndicator />
    </div>
  );
}


 
 
