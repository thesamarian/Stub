import type { DayDraft, ReminderPrefs, SavedStub, ThemeConfig, UserProfile } from '../types';
import {
  getTodayISO,
  normaliseDraft,
  normaliseProfile,
  normaliseReminders,
  normaliseStub,
  normaliseTheme,
  type PreservedRecord,
} from './storage';
 
const BACKUP_FORMAT = 'stub-backup';
const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
 
export interface BackupData {
  stubs: SavedStub[];
  draft: DayDraft | null;
  theme: ThemeConfig | null;
  profile: UserProfile | null;
  reminders: ReminderPrefs | null;
}
 
export interface ParsedBackup {
  exportedAt: string;
  data: BackupData;
  /** Receipts in the file that were too damaged to read. */
  skipped: number;
}
 
export type ParseResult = { ok: true; backup: ParsedBackup } | { ok: false; error: string };
 
export interface MergeResult {
  merged: SavedStub[];
  added: number;
  duplicates: number;
}
 
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
 
export function parseBackup(source: string): ParseResult {
  let file: unknown;
  try {
    file = JSON.parse(source);
  } catch {
    return { ok: false, error: 'This file is not valid JSON. It may be incomplete.' };
  }
  if (!isRecord(file) || file.format !== BACKUP_FORMAT || !isRecord(file.data)) {
    return { ok: false, error: 'This is not a Stub backup file.' };
  }
  if (file.version !== BACKUP_VERSION) {
    return { ok: false, error: 'This backup needs a different version of Stub.' };
  }
  const { data } = file;
  if (!Array.isArray(data.stubs)) {
    return { ok: false, error: 'This backup has no receipt list.' };
  }
  const stubs = data.stubs
    .map(normaliseStub)
    .filter((stub): stub is SavedStub => stub !== null);
 
  return {
    ok: true,
    backup: {
      exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt : '',
      skipped: data.stubs.length - stubs.length,
      data: {
        stubs,
        draft: normaliseDraft(data.draft),
        theme: isRecord(data.theme) ? normaliseTheme(data.theme) : null,
        profile: normaliseProfile(data.profile),
        reminders: normaliseReminders(data.reminders),
      },
    },
  };
}
 
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (isRecord(value)) {
    const entries = Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}
 
function signature(stub: SavedStub): string {
  return stableStringify({ ...stub, id: '', themeSnapshot: normaliseTheme(stub.themeSnapshot) });
}
 
/** Only ever adds. A current receipt is never replaced or removed. */
export function mergeStubs(current: SavedStub[], incoming: SavedStub[]): MergeResult {
  const seen = new Set(current.map(signature));
  const ids = new Set(current.map((stub) => stub.id));
  const additions: SavedStub[] = [];
  let duplicates = 0;
 
  for (const stub of incoming) {
    const mark = signature(stub);
    if (seen.has(mark)) {
      duplicates += 1;
      continue;
    }
    let id = stub.id;
    while (ids.has(id)) id = `${id}-restored`;
    seen.add(mark);
    ids.add(id);
    additions.push({ ...stub, id });
  }
 
  const merged = [...current, ...additions].sort((a, b) => b.tornAt - a.tornAt);
  return { merged, added: additions.length, duplicates };
}
 
function downloadJson(filename: string, value: unknown): void {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
 
export function downloadBackup(data: BackupData): void {
  downloadJson(`stub-backup-${getTodayISO()}.json`, {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  });
}
 
export function downloadPreservedData(records: PreservedRecord[]): void {
  downloadJson(`stub-damaged-data-${getTodayISO()}.json`, records);
}
 
