import { Download, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import type { SavedStub } from '../types';
import { MAX_BACKUP_BYTES, mergeStubs, parseBackup, type ParsedBackup } from '../utils/backup';
 
interface BackupPanelProps {
  stubs: SavedStub[];
  hasPreservedData: boolean;
  onDownload: () => void;
  onDownloadPreserved: () => void;
  onRestore: (backup: ParsedBackup, includeSettings: boolean) => boolean;
}
 
const BUTTON_CLASS =
  'stub-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold';
 
const BUTTON_STYLE = {
  borderColor: 'var(--stub-ui-border)',
  color: 'var(--stub-ui-text)',
};
 
export function BackupPanel({
  stubs,
  hasPreservedData,
  onDownload,
  onDownloadPreserved,
  onRestore,
}: BackupPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [includeSettings, setIncludeSettings] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
 
  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPending(null);
    setIncludeSettings(false);
    if (file.size > MAX_BACKUP_BYTES) {
      setMessage('That file is too large to be a Stub backup.');
      return;
    }
    try {
      const result = parseBackup(await file.text());
      if (result.ok) {
        setPending(result.backup);
        setMessage(null);
      } else {
        setMessage(result.error);
      }
    } catch {
      setMessage('Could not read that file.');
    }
  };
 
  const preview = pending ? mergeStubs(stubs, pending.data.stubs) : null;
 
  const handleConfirm = () => {
    if (!pending || !preview) return;
    const restored = onRestore(pending, includeSettings);
    setMessage(
      restored
        ? `Restore complete. ${preview.added} added.`
        : 'Restore failed: storage is full or blocked. Nothing was changed.'
    );
    setPending(null);
  };
 
  return (
    <section
      aria-label="Backup and restore"
      className="mt-6 border-t pt-4"
      style={{ borderColor: 'var(--stub-ui-border)' }}
    >
      <h3 className="text-sm font-semibold">Backup &amp; Restore</h3>
      <p className="mt-1 text-xs" style={{ color: 'var(--stub-ui-muted)' }}>
        The backup file is not encrypted. Keep it somewhere private.
      </p>
 
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onDownload} className={BUTTON_CLASS} style={BUTTON_STYLE}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back up</span>
        </button>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={BUTTON_CLASS}
          style={BUTTON_STYLE}
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Restore</span>
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFile}
        className="hidden"
        data-testid="backup-file"
      />
 
      {pending && preview && (
        <div
          className="animate-item-in mt-3 rounded-xl border p-3 text-xs"
          style={{
            backgroundColor: 'var(--stub-ui-surface-alt)',
            borderColor: 'var(--stub-ui-border)',
          }}
        >
          <p className="font-semibold">
            {preview.added} to add · {preview.duplicates} already here
            {pending.skipped > 0 ? ` · ${pending.skipped} unreadable` : ''}
          </p>
          <p className="mt-1" style={{ color: 'var(--stub-ui-muted)' }}>
            Your current receipts stay as they are.
          </p>
          <label className="mt-2 flex min-h-[40px] items-center gap-2">
            <input
              type="checkbox"
              checked={includeSettings}
              onChange={(e) => setIncludeSettings(e.target.checked)}
            />
            <span>Also replace theme, name and reminder settings</span>
          </label>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPending(null)}
              className={BUTTON_CLASS}
              style={BUTTON_STYLE}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="stub-press min-h-[44px] rounded-lg px-4 text-xs font-semibold"
              style={{ backgroundColor: 'var(--stub-accent)', color: '#FFFFFF' }}
            >
              Restore
            </button>
          </div>
        </div>
      )}
 
      {message && (
        <p role="status" className="mt-3 text-xs font-medium">
          {message}
        </p>
      )}
 
      {hasPreservedData && (
        <button
          type="button"
          onClick={onDownloadPreserved}
          className="stub-press mt-3 min-h-[44px] text-xs font-medium underline underline-offset-4"
          style={{ color: 'var(--stub-ui-muted)' }}
        >
          Download preserved damaged data
        </button>
      )}
    </section>
  );
}
 
