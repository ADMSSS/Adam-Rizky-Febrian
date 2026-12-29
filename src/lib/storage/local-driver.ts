import crypto from 'node:crypto';
import fsSync from 'node:fs';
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

export class UploadConflictError extends Error {
  constructor(message = 'Upload part has already been written.') {
    super(message);
    this.name = 'UploadConflictError';
  }
}

const STALE_PART_MAX_AGE_MS = 15 * 60 * 1000;

export function getLocalUploadsRoot(): string {
  const configured = process.env.LOCAL_UPLOADS_DIR?.trim() || './data/uploads';
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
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

  const decodedSegments: string[] = [];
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
    decodedSegments.push(decoded);
  }

  const canonicalRoot = path.resolve(rootDir);
  const candidate = path.resolve(canonicalRoot, ...decodedSegments);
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

async function sweepStaleTempParts(tmpDir: string): Promise<void> {
  try {
    const entries = await fs.readdir(tmpDir);
    const cutoff = Date.now() - STALE_PART_MAX_AGE_MS;
    await Promise.all(
      entries.map(async (name) => {
        if (!name.endsWith('.part') && !name.endsWith('.validating')) return;
        const full = path.join(/*turbopackIgnore: true*/ tmpDir, name);
        const stat = await fs.lstat(full).catch(() => null);
        if (stat && stat.isFile() && stat.mtimeMs < cutoff) {
          await fs.unlink(full).catch(() => {});
        }
      })
    );
  } catch {
    // Non-fatal cleanup sweep
  }
}

export async function writeLocalUploadStream(
  uploadToken: string,
  request: Request
): Promise<void> {
  const payload = verifyUploadToken(uploadToken);
  if (!payload) {
    throw new StorageValidationError('Upload token is invalid or expired.');
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength) {
    const declared = Number.parseInt(contentLength, 10);
    if (Number.isFinite(declared) && declared > payload.maxBytes) {
      throw new StorageValidationError(
        `File exceeds max allowed size (${Math.round(payload.maxBytes / (1024 * 1024))} MB).`
      );
    }
  }

  const tmpDir = path.join(/*turbopackIgnore: true*/ getLocalUploadsRoot(), 'tmp');
  await fs.mkdir(tmpDir, { recursive: true });
  const partPath = path.join(/*turbopackIgnore: true*/ tmpDir, `${payload.uploadId}.part`);

  let handle: fs.FileHandle;
  try {
    handle = await fs.open(partPath, 'wx');
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'EEXIST') {
      throw new UploadConflictError('This upload token has already been used.');
    }
    throw err;
  }

  let written = 0;
  try {
    const body = request.body;
    if (body) {
      const reader = body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        written += value.byteLength;
        if (written > payload.maxBytes) {
          await reader.cancel().catch(() => {});
          throw new StorageValidationError(
            `File exceeds max allowed size (${Math.round(payload.maxBytes / (1024 * 1024))} MB).`
          );
        }
        await handle.write(value);
      }
    } else {
      const bytes = new Uint8Array(await request.arrayBuffer());
      written = bytes.byteLength;
      if (written > payload.maxBytes) {
        throw new StorageValidationError(
          `File exceeds max allowed size (${Math.round(payload.maxBytes / (1024 * 1024))} MB).`
        );
      }
      if (written > 0) {
        await handle.write(bytes);
      }
    }

    if (written === 0) {
      throw new StorageValidationError('Uploaded body is empty.');
    }
  } catch (err) {
    await handle.close().catch(() => {});
    await fs.unlink(partPath).catch(() => {});
    throw err;
  }

  await handle.close();
}

async function readHeadBytes(filePath: string, maxBytes: number): Promise<Buffer> {
  const handle = await fs.open(filePath, 'r');
  try {
    const buf = Buffer.alloc(maxBytes);
    const { bytesRead } = await handle.read(buf, 0, maxBytes, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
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

      const tmpDir = path.join(/*turbopackIgnore: true*/ getLocalUploadsRoot(), 'tmp');
      void sweepStaleTempParts(tmpDir);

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
      const partPath = path.join(/*turbopackIgnore: true*/ root, 'tmp', `${payload.uploadId}.part`);
      const validatingPath = path.join(
        /*turbopackIgnore: true*/ root,
        'tmp',
        `${payload.uploadId}.validating`
      );

      // Atomically claim part file before reading/validating (eliminates TOCTOU)
      try {
        await fs.rename(partPath, validatingPath);
      } catch {
        throw new StorageValidationError('Uploaded file part not found.');
      }

      try {
        const stat = await fs.lstat(validatingPath);
        if (!stat.isFile() || stat.size === 0 || stat.size > payload.maxBytes) {
          throw new StorageValidationError('Uploaded file exceeds declared limit or is empty.');
        }

        // For video/images only read magic header bytes; for 3D models read full container to verify chunks & URIs
        const validationBuffer =
          payload.kind === 'model3d'
            ? await fs.readFile(validatingPath)
            : await readHeadBytes(validatingPath, 64);

        const validation = validateUploadedBuffer(
          payload.kind,
          payload.ext,
          validationBuffer
        );
        if (!validation.ok) {
          throw new StorageValidationError(validation.error);
        }

        const targetDir = path.join(/*turbopackIgnore: true*/ root, payload.folder);
        await fs.mkdir(targetDir, { recursive: true });
        const finalFilename = `${payload.uploadId}${payload.ext}`;
        const finalPath = path.join(/*turbopackIgnore: true*/ targetDir, finalFilename);

        if (fsSync.existsSync(finalPath)) {
          throw new UploadConflictError('Finalized upload target already exists.');
        }

        await fs.rename(validatingPath, finalPath);

        const storageKey = `${payload.folder}/${finalFilename}`;
        return {
          url: `/api/media/${storageKey}`,
          storageKey,
          sizeBytes: stat.size,
          mimeType: validation.mimeType,
        };
      } catch (err) {
        await fs.unlink(validatingPath).catch(() => {});
        throw err;
      }
    },

    async deleteAsset(storageKey: string): Promise<void> {
      const segments = storageKey.split('/').filter(Boolean);
      const safePath = resolveSafeMediaPath(getLocalUploadsRoot(), segments);
      if (!safePath) return;
      await fs.unlink(safePath).catch(() => {});
    },
  };
}
