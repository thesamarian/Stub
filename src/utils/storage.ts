import { DEFAULT_THEME, themeFromPreset, VIBE_PRESETS } from '../constants/themes';
import type { DayDraft, SavedStub, ThemeConfig, UserProfile } from '../types';

const DRAFT_KEY = 'stub_draft_v2';
const THEME_KEY = 'stub_theme_v2';
const DRAWER_KEY = 'stub_drawer_v1';
const PROFILE_KEY = 'stub_profile_v1';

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
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { onboarded: false, moniker: 'LOCAL USER' };
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      onboarded: Boolean(parsed.onboarded),
      moniker:
        typeof parsed.moniker === 'string' && parsed.moniker.trim()
          ? parsed.moniker.trim()
          : 'LOCAL USER',
    };
  } catch {
    return { onboarded: false, moniker: 'LOCAL USER' };
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDraft(): DayDraft {
  const today = getTodayISO();
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return createEmptyDraft();
    const parsed = JSON.parse(raw) as DayDraft;
    const restored: DayDraft = {
      ...createEmptyDraft(),
      ...parsed,
      claims: Array.isArray(parsed.claims) ? parsed.claims : [],
      sideQuests: Array.isArray(parsed.sideQuests) ? parsed.sideQuests : [],
      tornStub: parsed.tornStub ?? null,
    };
    // An older day is only dropped once there is nothing left to lose.
    if (restored.dateISO !== today && !hasUnfinishedWork(restored)) {
      return createEmptyDraft(Boolean(parsed.soundMuted));
    }
    return restored;
  } catch {
    return createEmptyDraft();
  }
}

export function saveDraft(draft: DayDraft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeConfig {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (!raw) return DEFAULT_THEME;
    const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
    const vibe = parsed.vibe && VIBE_PRESETS[parsed.vibe] ? parsed.vibe : 'classic';
    const base = themeFromPreset(vibe);
    return {
      ...base,
      ...parsed,
      vibe,
      glassBlur:
        typeof parsed.glassBlur === 'number'
          ? Math.max(0, Math.min(16, parsed.glassBlur))
          : base.glassBlur,
      glassOpacity:
        typeof parsed.glassOpacity === 'number'
          ? Math.max(0.35, Math.min(1, parsed.glassOpacity))
          : base.glassOpacity,
      backdropAngle:
        typeof parsed.backdropAngle === 'number'
          ? parsed.backdropAngle
          : base.backdropAngle,
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(theme: ThemeConfig): void {
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify(theme));
  } catch {
    // Ignore
  }
}

export function loadStubDrawer(): SavedStub[] {
  try {
    const raw = localStorage.getItem(DRAWER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStubDrawer(stubs: SavedStub[]): void {
  try {
    localStorage.setItem(DRAWER_KEY, JSON.stringify(stubs));
  } catch {
    // Ignore
  }
}

export function nextSerialNumber(existingCount: number): string {
  return `#${String(existingCount + 1).padStart(4, '0')}`;
}
