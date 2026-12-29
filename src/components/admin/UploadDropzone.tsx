'use client';

import { useId, useState } from 'react';
import { Upload } from 'lucide-react';
import { uploadAssetViaIntent } from '@/lib/uploads/client';
import type { UploadFolder, UploadKind } from '@/lib/storage/types';

interface UploadDropzoneProps {
  readonly label: string;
  readonly hint: string;
  readonly kind: UploadKind;
  readonly folder: UploadFolder;
  readonly accept: string;
  readonly onUploaded: (url: string) => void;
}

export function UploadDropzone({
  label,
  hint,
  kind,
  folder,
  accept,
  onUploaded,
}: UploadDropzoneProps) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setBusy(true);
    setProgress(5);
    try {
      const result = await uploadAssetViaIntent(file, kind, folder, setProgress);
      onUploaded(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-xl border border-dashed border-slate-border bg-obsidian px-4 py-3 transition-colors hover:border-gold"
      >
        <div className="flex items-center gap-3">
          <Upload className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-pure">{label}</p>
            <p className="font-mono text-[11px] text-slate-muted">{hint}</p>
          </div>
        </div>
        <span className="rounded-md border border-slate-border bg-slate-surface px-3 py-1.5 font-mono text-[11px] text-crisp">
          {busy ? `${progress}%` : 'Choose File'}
        </span>
        <input
          id={inputId}
          type="file"
          accept={accept}
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            void handleFile(file);
            e.target.value = '';
          }}
          className="sr-only"
        />
      </label>

      {error ? (
        <p role="alert" className="font-mono text-xs text-gold-bright">
          {error}
        </p>
      ) : null}
    </div>
  );
}
