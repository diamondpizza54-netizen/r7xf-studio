import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  HardDrive,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { R7XFDataStore } from '../../types';
import {
  estimateStorageBytes,
  formatBytes,
  validateBackupPayload,
} from '../../utils/storage';
import {
  ConfirmDialog,
  PRIMARY_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from '../ui/Shared';

interface BackupViewProps {
  data: R7XFDataStore;
  onExportJson: () => void;
  onExportCsv: () => void;
  onRestoreBackup: (data: R7XFDataStore) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function BackupView({
  data,
  onExportJson,
  onExportCsv,
  onRestoreBackup,
  onLoadSampleData,
  onClearAllData,
  onNotify,
}: BackupViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<R7XFDataStore | null>(null);
  const [restoreFilename, setRestoreFilename] = useState('');
  const [confirmMode, setConfirmMode] = useState<'sample' | 'clear' | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const bytesUsed = estimateStorageBytes();
  const approxLimitBytes = 5 * 1024 * 1024;
  const usagePct = Math.min(100, Math.round((bytesUsed / approxLimitBytes) * 100));

  const processBackupFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const result = validateBackupPayload(parsed);
        if (!result.valid || !result.data) {
          onNotify(result.error || 'Invalid backup file.', 'error');
          return;
        }
        setPendingRestore(result.data);
        setRestoreFilename(file.name);
      } catch {
        onNotify('Could not read JSON. Make sure this is an R7XF backup file.', 'error');
      }
    };
    reader.onerror = () => onNotify('Failed to read the selected file.', 'error');
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processBackupFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processBackupFile(file);
  };

  const lastSaved = data.lastSavedAt
    ? new Date(data.lastSavedAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Just now';

  const summaryRows = [
    { label: 'Skills', count: data.skills.length },
    { label: 'Portfolio Projects', count: data.portfolio.length },
    { label: 'Gear Items', count: data.gear.length },
    { label: 'Scheduled Shoots', count: data.projects.length },
    { label: 'Scripts', count: data.scripts.length },
    { label: 'Finance Entries', count: data.finances.length },
    { label: 'Client Fee Records', count: data.clientPayments.length },
    { label: 'Clients', count: data.clients.length },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#26262c]">
        <h1 className="font-display text-4xl font-bold tracking-tight text-white">
          Backup & Data Safety
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          All R7XF data is stored safely on your computer. Download a full backup file anytime and restore it whenever you switch browsers or devices.
        </p>
      </div>

      {/* Primary Export / Import Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export */}
        <section className="bg-[#111114] border border-[#26262c] rounded-xl p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="h-11 w-11 rounded-lg bg-[#DC2626]/15 border border-[#DC2626]/35 flex items-center justify-center text-[#EF4444] mb-4">
              <Download className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Export Full Backup
            </h2>
            <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
              Downloads a complete JSON archive including your studio profile, custom logo, skills, portfolio items, gear checklists, calendar, scripts, shot lists, finances, and client directory.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#26262c]">
            <button type="button" onClick={onExportJson} className={PRIMARY_BTN_CLASS}>
              <Download className="h-4 w-4" />
              <span>Download JSON Backup</span>
            </button>
            <button type="button" onClick={onExportCsv} className={SECONDARY_BTN_CLASS}>
              <FileSpreadsheet className="h-4 w-4" />
              <span>Export Finance CSV</span>
            </button>
          </div>
        </section>

        {/* Import */}
        <section className="bg-[#111114] border border-[#26262c] rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="h-11 w-11 rounded-lg bg-[#17171b] border border-[#2c2c34] flex items-center justify-center text-zinc-200 mb-4">
              <Upload className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Import & Restore Backup
            </h2>
            <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
              Restore an exported <span className="font-mono text-zinc-200">r7xf-backup-*.json</span> file. You will see a summary before anything is replaced.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-[#DC2626] bg-[#DC2626]/10'
                : 'border-[#3a3a43] bg-[#0c0c0f] hover:border-[#DC2626]'
            }`}
          >
            <DatabaseBackup className="h-6 w-6 text-zinc-400 mx-auto mb-2" />
            <div className="text-sm font-medium text-zinc-200">
              Click to select backup file or drop it here
            </div>
            <div className="text-xs text-zinc-500 mt-1">Accepts .json files</div>
          </div>

          {pendingRestore && (
            <div className="p-4 rounded-xl bg-[#0d0d10] border border-[#DC2626]/60 space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <div className="min-w-0 text-sm">
                  <div className="font-medium text-white truncate">{restoreFilename}</div>
                  <div className="text-xs text-zinc-400 mt-1 font-mono tabular-nums">
                    {pendingRestore.portfolio.length} portfolio · {pendingRestore.gear.length} gear ·{' '}
                    {pendingRestore.projects.length} shoots · {pendingRestore.scripts.length} scripts ·{' '}
                    {pendingRestore.finances.length} finance · {pendingRestore.clients.length} clients
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className={SECONDARY_BTN_CLASS}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRestoreBackup(pendingRestore);
                    setPendingRestore(null);
                    onNotify('Backup restored successfully.');
                  }}
                  className={PRIMARY_BTN_CLASS}
                >
                  Restore Backup
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Local Storage Summary */}
      <section className="bg-[#111114] border border-[#26262c] rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <HardDrive className="h-5 w-5 text-[#EF4444]" />
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Local Storage Status</h2>
              <p className="text-xs text-zinc-400">
                Auto-saved locally · Last saved {lastSaved}
              </p>
            </div>
          </div>
          <div className="text-sm font-mono tabular-nums text-zinc-200">
            {formatBytes(bytesUsed)} / ~5 MB
          </div>
        </div>

        <div className="h-2 w-full bg-[#1e1e23] rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              usagePct > 80 ? 'bg-amber-500' : 'bg-[#DC2626]'
            }`}
            style={{ width: `${Math.max(2, usagePct)}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="px-4 py-3 rounded-lg bg-[#0d0d10] border border-[#26262c]"
            >
              <div className="text-xs text-zinc-500">{row.label}</div>
              <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                {row.count}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#26262c]">
          <p className="text-xs text-zinc-500">
            Download a backup regularly before clearing browser data.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmMode('sample')}
              className={SECONDARY_BTN_CLASS}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restore Sample Data</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmMode('clear')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#EF4444] bg-[#17171b] border border-[#26262c] hover:border-[#DC2626] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear All Data</span>
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmMode === 'sample'}
        onClose={() => setConfirmMode(null)}
        title="Restore Sample Studio Data?"
        description="Your current local records will be replaced with the default R7XF sample workspace. Export a backup first if you want to keep your changes."
        confirmLabel="Restore Sample"
        destructive={false}
        onConfirm={() => {
          onLoadSampleData();
          onNotify('Sample studio data restored.');
        }}
      />

      <ConfirmDialog
        open={confirmMode === 'clear'}
        onClose={() => setConfirmMode(null)}
        title="Clear All Local Data?"
        description="This permanently erases your profile, portfolio, gear checklists, calendar, scripts, finances, and client directory from this browser. Export a backup first if needed."
        confirmLabel="Clear Everything"
        destructive
        onConfirm={() => {
          onClearAllData();
          onNotify('Workspace cleared.');
        }}
      />
    </div>
  );
}
