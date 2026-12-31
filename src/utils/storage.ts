import { computeHonestyRate, DEFAULT_THEME, themeFromPreset, VIBE_PRESETS } from '../constants/themes';
import type {
  ClaimItem,
  ClaimStatus,
  DayDraft,
  ReminderPrefs,
  SavedStub,
  SideQuest,
  ThemeConfig,
  UserProfile,
} from '../types';
 
const DRAFT_KEY = 'stub_draft_v2';
const THEME_KEY = 'stub_theme_v2';
const DRAWER_KEY = 'stub_drawer_v1';
const PROFILE_KEY = 'stub_profile_v1';
const REMINDER_KEY = 'stub_daily_reminders_v1';
const DAMAGED_MARKER = '__damaged_';
 
export interface StorageProblem {
  label: string;
  /** True when an untouched copy of the unreadable data was kept. */
  preserved: boolean;
}
 
export interface PreservedRecord {
  key: string;
  raw: string;
}
 
const problems = new Map<string, StorageProblem>();
/** Keys that must not be written, because doing so would destroy the only copy. */
const writeLocked = new Set<string>();
 
export function getStorageProblems(): StorageProblem[] {
  return Array.from(problems.values());
}
 
export function listPreservedRecords(): PreservedRecord[] {
  const records: PreservedRecord[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.includes(DAMAGED_MARKER)) continue;
      records.push({ key, raw: localStorage.getItem(key) ?? '' });
    }
  } catch {
    return records;
  }
  return records;
}
 
function quarantine(key: string, label: string, raw: string): void {
  let preserved = listPreservedRecords().some(
    (record) => record.key.startsWith(`${key}${DAMAGED_MARKER}`) && record.raw === raw
  );
  if (!preserved) {
    try {
      localStorage.setItem(`${key}${DAMAGED_MARKER}${Date.now()}`, raw);
      preserved = true;
    } catch {
      writeLocked.add(key);
    }
  }
  problems.set(key, { label, preserved });
}
 
interface StoredValue {
  raw: string;
  value: unknown;
}
 
/** Returns null when there is nothing usable. Unreadable data is preserved first. */
function readStored(key: string, label: string): StoredValue | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    writeLocked.add(key);
    problems.set(key, { label, preserved: false });
    return null;
  }
  if (raw === null) return null;
  try {
    return { raw, value: JSON.parse(raw) as unknown };
  } catch {
    quarantine(key, label, raw);
    return null;
  }
}
 
function writeStored(key: string, value: unknown): boolean {
  if (writeLocked.has(key)) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
 
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
 
function text(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}
 
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
 
function isClaimStatus(value: unknown): value is ClaimStatus {
  return value === 'pending' || value === 'done' || value === 'missed';
}
 
function normaliseClaim(value: unknown): ClaimItem | null {
  if (!isRecord(value)) return null;
  const { id, status, missReason } = value;
  if (typeof id !== 'string' || typeof value.text !== 'string' || !isClaimStatus(status)) {
    return null;
  }
  const claim: ClaimItem = { id, text: value.text, status };
  if (typeof missReason === 'string') claim.missReason = missReason;
  return claim;
}
 
function normaliseSideQuest(value: unknown): SideQuest | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.text !== 'string') return null;
  return { id: value.id, text: value.text, createdAt: finite(value.createdAt, 0) };
}
 
/** Null if the value is not a list or if any entry in it is invalid. */
function normaliseList<T>(value: unknown, normalise: (item: unknown) => T | null): T[] | null {
  if (!Array.isArray(value)) return null;
  const result: T[] = [];
  for (const item of value) {
    const normalised = normalise(item);
    if (normalised === null) return null;
    result.push(normalised);
  }
  return result;
}
 
export function normaliseTheme(value: unknown): ThemeConfig {
  if (!isRecord(value)) return DEFAULT_THEME;
  const parsed = value as Partial<ThemeConfig>;
  const vibe = parsed.vibe && VIBE_PRESETS[parsed.vibe] ? parsed.vibe : 'classic';
  const base = themeFromPreset(vibe);
  return {
    ...base,
    ...parsed,
    vibe,
    glassBlur: Math.max(0, Math.min(16, finite(parsed.glassBlur, base.glassBlur))),
    glassOpacity: Math.max(0.35, Math.min(1, finite(parsed.glassOpacity, base.glassOpacity))),
    backdropAngle: finite(parsed.backdropAngle, base.backdropAngle),
  };
}
 
export function normaliseStub(value: unknown): SavedStub | null {
  if (!isRecord(value)) return null;
  const { id, dateISO, serial } = value;
  if (typeof id !== 'string' || !id) return null;
  if (typeof dateISO !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return null;
  if (typeof serial !== 'string') return null;
 
  const claims = normaliseList(value.claims, normaliseClaim);
  const sideQuests = normaliseList(value.sideQuests ?? [], normaliseSideQuest);
  if (!claims || !sideQuests) return null;
 
  return {
    id,
    dateISO,
    serial,
    claims,
    sideQuests,
    displayDate: text(value.displayDate, formatDisplayDate(dateISO)),
    moniker: text(value.moniker, 'LOCAL USER'),
    honestyRate: finite(value.honestyRate, computeHonestyRate(claims)),
    stamp: text(value.stamp, ''),
    note: text(value.note, ''),
    themeSnapshot: normaliseTheme(value.themeSnapshot),
    tornAt: finite(value.tornAt, 0),
  };
}
 
export function normaliseDraft(value: unknown): DayDraft | null {
  if (!isRecord(value)) return null;
  const claims = normaliseList(value.claims ?? [], normaliseClaim);
  const sideQuests = normaliseList(value.sideQuests ?? [], normaliseSideQuest);
  if (!claims || !sideQuests) return null;
 
  const draft: DayDraft = {
    dateISO: text(value.dateISO, getTodayISO()),
    locked: Boolean(value.locked),
    claims,
    sideQuests,
    printed: Boolean(value.printed),
    torn: Boolean(value.torn),
    tornStub: normaliseStub(value.tornStub),
    soundMuted: Boolean(value.soundMuted),
  };
  if (typeof value.chosenStamp === 'string') draft.chosenStamp = value.chosenStamp;
  if (typeof value.customNote === 'string') draft.customNote = value.customNote;
  return draft;
}
 
export function normaliseProfile(value: unknown): UserProfile | null {
  if (!isRecord(value)) return null;
  const moniker = text(value.moniker, '').trim();
  return { onboarded: Boolean(value.onboarded), moniker: moniker || 'LOCAL USER' };
}
 
const DEFAULT_REMINDERS: ReminderPrefs = {
  enabled: false,
  morningTime: '08:30',
  eveningTime: '21:00',
};
 
export function normaliseReminders(value: unknown): ReminderPrefs | null {
  if (!isRecord(value)) return null;
  const prefs: ReminderPrefs = {
    enabled: Boolean(value.enabled),
    morningTime: text(value.morningTime, '') || DEFAULT_REMINDERS.morningTime,
    eveningTime: text(value.eveningTime, '') || DEFAULT_REMINDERS.eveningTime,
  };
  if (typeof value.lastFiredSlot === 'string') prefs.lastFiredSlot = value.lastFiredSlot;
  return prefs;
}
 
export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
 
export function formatDisplayDate(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
 
export function createEmptyDraft(soundMuted = false): DayDraft {
  return {
    dateISO: getTodayISO(),
    locked: false,
    claims: [],
    sideQuests: [],
    printed: false,
    torn: false,
    tornStub: null,
    soundMuted,
  };
}
 
/** A day that has claims or side quests but was never torn off. */
export function hasUnfinishedWork(draft: DayDraft): boolean {
  return !draft.torn && (draft.claims.length > 0 || draft.sideQuests.length > 0);
}
 
export function loadProfile(): UserProfile {
  const fallback: UserProfile = { onboarded: false, moniker: 'LOCAL USER' };
  const stored = readStored(PROFILE_KEY, 'your profile name');
  if (!stored) return fallback;
  const profile = normaliseProfile(stored.value);
  if (!profile) quarantine(PROFILE_KEY, 'your profile name', stored.raw);
  return profile ?? fallback;
}
 
export function saveProfile(profile: UserProfile): boolean {
  return writeStored(PROFILE_KEY, profile);
}
 
export function loadDraft(): DayDraft {
  const stored = readStored(DRAFT_KEY, "today's draft");
  if (!stored) return createEmptyDraft();
  const restored = normaliseDraft(stored.value);
  if (!restored) {
    quarantine(DRAFT_KEY, "today's draft", stored.raw);
    return createEmptyDraft();
  }
  // An older day is only dropped once there is nothing left to lose.
  if (restored.dateISO !== getTodayISO() && !hasUnfinishedWork(restored)) {
    return createEmptyDraft(restored.soundMuted);
  }
  return restored;
}
 
export function saveDraft(draft: DayDraft): boolean {
  return writeStored(DRAFT_KEY, draft);
}
 
export function loadTheme(): ThemeConfig {
  const stored = readStored(THEME_KEY, 'your theme');
  return stored ? normaliseTheme(stored.value) : DEFAULT_THEME;
}
 
export function saveTheme(theme: ThemeConfig): boolean {
  return writeStored(THEME_KEY, theme);
}
 
export function loadReminderPrefs(): ReminderPrefs {
  const stored = readStored(REMINDER_KEY, 'reminder settings');
  return (stored && normaliseReminders(stored.value)) || DEFAULT_REMINDERS;
}
 
export function saveReminderPrefs(prefs: ReminderPrefs): boolean {
  return writeStored(REMINDER_KEY, prefs);
}
 
/** Keeps every readable receipt. If any is not, the original list is preserved first. */
export function loadStubDrawer(): SavedStub[] {
  const label = 'saved receipts';
  const stored = readStored(DRAWER_KEY, label);
  if (!stored) return [];
  if (!Array.isArray(stored.value)) {
    quarantine(DRAWER_KEY, label, stored.raw);
    return [];
  }
  const stubs = stored.value
    .map(normaliseStub)
    .filter((stub): stub is SavedStub => stub !== null);
  if (stubs.length !== stored.value.length) quarantine(DRAWER_KEY, label, stored.raw);
  return stubs;
}
 
export function saveStubDrawer(stubs: SavedStub[]): boolean {
  return writeStored(DRAWER_KEY, stubs);
}
 
export function nextSerialNumber(existingCount: number): string {
  return `#${String(existingCount + 1).padStart(4, '0')}`;
}
export function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `stub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
