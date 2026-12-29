import type { UploadKind } from './types';

export const ALLOWED_EXTENSIONS: Readonly<Record<UploadKind, readonly string[]>> = {
  image: ['.png', '.jpg', '.jpeg', '.webp'],
  model3d: ['.glb', '.gltf'],
  video: ['.mp4', '.webm'],
};

export const EXT_TO_MIME: Readonly<Record<string, string>> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

export function extractAllowedExtension(
  kind: UploadKind,
  filename: string
): string | null {
  const lower = filename.trim().toLowerCase();
  const match = lower.match(/\.[a-z0-9]+$/);
  if (!match) return null;
  const ext = match[0];
  return ALLOWED_EXTENSIONS[kind].includes(ext) ? ext : null;
}

function isPng(buf: Buffer): boolean {
  return (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  );
}

function isJpeg(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isWebp(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  );
}

function isMp4(buf: Buffer): boolean {
  return buf.length >= 12 && buf.toString('ascii', 4, 8) === 'ftyp';
}

function isWebm(buf: Buffer): boolean {
  return (
    buf.length >= 4 &&
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  );
}

function isBinaryGlb(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const magic = buf.toString('ascii', 0, 4);
  const version = buf.readUInt32LE(4);
  return magic === 'glTF' && (version === 1 || version === 2);
}

function validateEmbeddedGltf(
  buf: Buffer
): { ok: true; mimeType: string } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(buf.toString('utf8'));
  } catch {
    return {
      ok: false,
      error: 'Invalid .gltf JSON file. Export from Blender as single-file .glb instead.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Invalid .gltf root object.' };
  }

  const doc = parsed as Record<string, unknown>;
  const asset = doc.asset as Record<string, unknown> | undefined;
  if (!asset || typeof asset.version !== 'string') {
    return { ok: false, error: 'Missing required glTF asset.version field.' };
  }

  const checkUriList = (entries: unknown, label: string): string | null => {
    if (!Array.isArray(entries)) return null;
    for (const entry of entries) {
      if (entry && typeof entry === 'object' && 'uri' in entry) {
        const uri = (entry as Record<string, unknown>).uri;
        if (typeof uri === 'string' && uri.trim().length > 0 && !uri.startsWith('data:')) {
          return `External ${label} URI "${uri}" is not supported. Please export a single-file .glb or embedded data-URI .gltf.`;
        }
      }
    }
    return null;
  };

  const bufferErr = checkUriList(doc.buffers, 'buffer');
  if (bufferErr) return { ok: false, error: bufferErr };

  const imageErr = checkUriList(doc.images, 'image');
  if (imageErr) return { ok: false, error: imageErr };

  return { ok: true, mimeType: 'model/gltf+json' };
}

export function validateUploadedBuffer(
  kind: UploadKind,
  ext: string,
  buffer: Buffer
): { ok: true; mimeType: string } | { ok: false; error: string } {
  const normalizedExt = ext.toLowerCase();
  if (!ALLOWED_EXTENSIONS[kind].includes(normalizedExt)) {
    return { ok: false, error: `Unsupported extension "${ext}" for ${kind}.` };
  }
  if (buffer.length === 0) {
    return { ok: false, error: 'Uploaded file is empty.' };
  }

  if (kind === 'image') {
    if (normalizedExt === '.png' && isPng(buffer)) {
      return { ok: true, mimeType: 'image/png' };
    }
    if ((normalizedExt === '.jpg' || normalizedExt === '.jpeg') && isJpeg(buffer)) {
      return { ok: true, mimeType: 'image/jpeg' };
    }
    if (normalizedExt === '.webp' && isWebp(buffer)) {
      return { ok: true, mimeType: 'image/webp' };
    }
    return { ok: false, error: `File signature does not match ${normalizedExt} image format.` };
  }

  if (kind === 'model3d') {
    if (normalizedExt === '.glb') {
      return isBinaryGlb(buffer)
        ? { ok: true, mimeType: 'model/gltf-binary' }
        : {
            ok: false,
            error:
              'Invalid .glb binary header (expected glTF magic bytes). Please export as binary .glb.',
          };
    }
    return validateEmbeddedGltf(buffer);
  }

  if (kind === 'video') {
    if (normalizedExt === '.mp4' && isMp4(buffer)) {
      return { ok: true, mimeType: 'video/mp4' };
    }
    if (normalizedExt === '.webm' && isWebm(buffer)) {
      return { ok: true, mimeType: 'video/webm' };
    }
    return { ok: false, error: `File signature does not match ${normalizedExt} video format.` };
  }

  return { ok: false, error: 'Unsupported upload kind.' };
}
