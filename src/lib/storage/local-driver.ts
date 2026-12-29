import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOAD_LIMITS } from '@/lib/validation/schemas';
import { extractAllowedExtension, validateUploadedBuffer } from './validators';
import type {
  FinalizedUpload,
  StorageProvider,
  UploadFolder,
  UploadIntentRequest,
  UploadIntentResponse,
  UploadKind,
} from './types';

interface UploadTokenPayload {
  readonly uploadId: string;
  readonly kind: UploadKind;
  readonly ext: string;
  readonly folder: UploadFolder;
  readonly maxBytes: number;
  readonly exp: number;
}

export class StorageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageValidationError';
  }
}

export function getLocalUploadsRoot(): string {
  const configured = process.env.LOCAL_UPLOADS_DIR?.trim() || './data/uploads';
  return path.resolve(process.cwd(), configured);
}

function getSigningSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be set (>= 32 chars) for upload signing');
  }
  return secret;
}

function signUploadToken(payload: UploadTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyUploadToken(token: string): UploadTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as UploadTokenPayload;
    if (Date.now() > parsed.exp) return null;
    if (!/^[a-f0-9-]{36}$/.test(parsed.uploadId)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function resolveSafeMediaPath(
  rootDir: string,
  segments: readonly string[]
): string | null {
  if (segments.length === 0 || segments.length > 4) return null;

  for (const seg of segments) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      return null;
    }
    if (
      !decoded ||
      decoded === '.' ||
      decoded === '..' ||
      decoded.includes('..') ||
      decoded.includes('/') ||
      decoded.includes('\\') ||
      decoded.includes(':') ||
      decoded.includes('\0')
    ) {
      return null;
    }
  }

  const canonicalRoot = path.resolve(rootDir);
  const candidate = path.resolve(canonicalRoot, ...segments);
  const relative = path.relative(canonicalRoot, candidate);

  if (
    relative.startsWith('..') ||
    path.isAbsolute(relative) ||
    candidate === canonicalRoot
  ) {
    return null;
  }

  return candidate;
}

export async function writeLocalUploadPart(
  uploadToken: string,
  bodyBytes: Uint8Array
): Promise<void> {
  const payload = verifyUploadToken(uploadToken);
  if (!payload) {
    throw new StorageValidationError('Upload token is invalid or expired.');
  }
  if (bodyBytes.byteLength === 0) {
    throw new StorageValidationError('Uploaded body is empty.');
  }
  if (bodyBytes.byteLength > payload.maxBytes) {
    throw new StorageValidationError(
      `File exceeds max allowed size (${Math.round(payload.maxBytes / (1024 * 1024))} MB).`
    );
  }

  const tmpDir = path.join(getLocalUploadsRoot(), 'tmp');
  await fs.mkdir(tmpDir, { recursive: true });
  const partPath = path.join(tmpDir, `${payload.uploadId}.part`);
  await fs.writeFile(partPath, bodyBytes);
}

export function createLocalStorageProvider(): StorageProvider {
  return {
    async createUploadIntent(
      req: UploadIntentRequest
    ): Promise<UploadIntentResponse> {
      const ext = extractAllowedExtension(req.kind, req.filename);
      if (!ext) {
        throw new StorageValidationError(
          `File extension not allowed for ${req.kind}.`
        );
      }

      const maxBytes = UPLOAD_LIMITS[req.kind];
      if (req.sizeBytes <= 0 || req.sizeBytes > maxBytes) {
        throw new StorageValidationError(
          `File size exceeds limit (${Math.round(maxBytes / (1024 * 1024))} MB).`
        );
      }

      const uploadId = crypto.randomUUID();
      const expiresAtMs = Date.now() + 10 * 60 * 1000;
      const uploadToken = signUploadToken({
        uploadId,
        kind: req.kind,
        ext,
        folder: req.folder,
        maxBytes,
        exp: expiresAtMs,
      });

      const storageKey = `${req.folder}/${uploadId}${ext}`;

      return {
        uploadToken,
        uploadUrl: `/api/admin/uploads/local/${encodeURIComponent(uploadToken)}`,
        method: 'PUT',
        storageKey,
        expiresAt: new Date(expiresAtMs).toISOString(),
      };
    },

    async finalizeUpload(uploadToken: string): Promise<FinalizedUpload> {
      const payload = verifyUploadToken(uploadToken);
      if (!payload) {
        throw new StorageValidationError('Upload token is invalid or expired.');
      }

      const root = getLocalUploadsRoot();
      const partPath = path.join(root, 'tmp', `${payload.uploadId}.part`);

      let buffer: Buffer;
      try {
        buffer = await fs.readFile(partPath);
      } catch {
        throw new StorageValidationError('Uploaded file part not found.');
      }

      if (buffer.length > payload.maxBytes) {
        await fs.unlink(partPath).catch(() => {});
        throw new StorageValidationError('Uploaded file exceeds declared limit.');
      }

      const validation = validateUploadedBuffer(payload.kind, payload.ext, buffer);
      if (!validation.ok) {
        await fs.unlink(partPath).catch(() => {});
        throw new StorageValidationError(validation.error);
      }

      const targetDir = path.join(root, payload.folder);
      await fs.mkdir(targetDir, { recursive: true });
      const finalFilename = `${payload.uploadId}${payload.ext}`;
      const finalPath = path.join(targetDir, finalFilename);
      await fs.rename(partPath, finalPath);

      const storageKey = `${payload.folder}/${finalFilename}`;
      return {
        url: `/api/media/${storageKey}`,
        storageKey,
        sizeBytes: buffer.length,
        mimeType: validation.mimeType,
      };
    },

    async deleteAsset(storageKey: string): Promise<void> {
      const segments = storageKey.split('/').filter(Boolean);
      const safePath = resolveSafeMediaPath(getLocalUploadsRoot(), segments);
      if (!safePath) return;
      await fs.unlink(safePath).catch(() => {});
    },
  };
}
