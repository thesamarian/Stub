import type { StorageProblem } from '../utils/storage';
 
interface StorageAlertsProps {
  problems: StorageProblem[];
  saveFailed: boolean;
  onDownloadPreserved: () => void;
  onDownloadBackup: () => void;
  onRetrySave: () => void;
}
 
const BOX_STYLE = {
  backgroundColor: 'var(--stub-ui-surface)',
  borderColor: 'var(--stub-accent)',
};
 
const ACTION_CLASS = 'stub-press min-h-[44px] text-xs font-semibold underline underline-offset-4';
 
export function StorageAlerts({
  problems,
  saveFailed,
  onDownloadPreserved,
  onDownloadBackup,
  onRetrySave,
}: StorageAlertsProps) {
  const labels = problems.map((problem) => problem.label).join(', ');
  const allPreserved = problems.every((problem) => problem.preserved);
 
  return (
    <>
      {problems.length > 0 && (
        <div role="alert" className="mb-3 rounded-xl border px-3.5 py-2 text-xs" style={BOX_STYLE}>
          <p className="font-semibold">
            Stub could not read {labels}.{' '}
            {allPreserved
              ? 'An untouched copy has been kept on this device.'
              : 'The original has not been overwritten. New changes to it will not be saved.'}
          </p>
          {allPreserved && (
            <button type="button" onClick={onDownloadPreserved} className={ACTION_CLASS}>
              Download damaged data
            </button>
          )}
        </div>
      )}
      {saveFailed && (
        <div role="alert" className="mb-3 rounded-xl border px-3.5 py-2 text-xs" style={BOX_STYLE}>
          <p className="font-semibold">
            Your latest changes are not saved. Storage may be full or blocked. Keep Stub open and
            download a backup.
          </p>
          <div className="flex gap-4">
            <button type="button" onClick={onDownloadBackup} className={ACTION_CLASS}>
              Download backup
            </button>
            <button type="button" onClick={onRetrySave} className={ACTION_CLASS}>
              Retry
            </button>
          </div>
        </div>
      )}
    </>
  );
}
 
