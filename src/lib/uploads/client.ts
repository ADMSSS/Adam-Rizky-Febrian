import type { UploadFolder, UploadKind } from '@/lib/storage/types';

export interface UploadedAssetResult {
  readonly url: string;
  readonly storageKey: string;
  readonly sizeBytes: number;
  readonly mimeType: string;
}

export async function uploadAssetViaIntent(
  file: File,
  kind: UploadKind,
  folder: UploadFolder,
  onProgress?: (pct: number) => void
): Promise<UploadedAssetResult> {
  onProgress?.(10);

  const intentRes = await fetch('/api/admin/uploads/intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind,
      folder,
      filename: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
    }),
  });

  const intentJson = (await intentRes.json()) as {
    success: boolean;
    data?: {
      uploadToken: string;
      uploadUrl: string;
      method: 'PUT';
    };
    error?: string;
  };

  if (!intentRes.ok || !intentJson.success || !intentJson.data) {
    throw new Error(intentJson.error ?? 'Could not initialize upload.');
  }

  onProgress?.(45);

  const putRes = await fetch(intentJson.data.uploadUrl, {
    method: intentJson.data.method,
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });

  if (!putRes.ok) {
    let errMsg = 'Upload transfer failed.';
    try {
      const errJson = (await putRes.json()) as { error?: string };
      if (errJson.error) errMsg = errJson.error;
    } catch {
      // Non-JSON response
    }
    throw new Error(errMsg);
  }

  onProgress?.(80);

  const finalizeRes = await fetch('/api/admin/uploads/finalize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uploadToken: intentJson.data.uploadToken }),
  });

  const finalizeJson = (await finalizeRes.json()) as {
    success: boolean;
    data?: UploadedAssetResult;
    error?: string;
  };

  if (!finalizeRes.ok || !finalizeJson.success || !finalizeJson.data) {
    throw new Error(finalizeJson.error ?? 'Upload validation failed.');
  }

  onProgress?.(100);
  return finalizeJson.data;
}
