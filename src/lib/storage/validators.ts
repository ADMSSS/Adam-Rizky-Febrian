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

const GLB_CHUNK_JSON = 0x4e4f534a;
const GLB_CHUNK_BIN = 0x004e4942;

const BUFFER_DATA_URI_RE =
  /^data:application\/octet-stream;base64,[A-Za-z0-9+/=\s]+$/;
const IMAGE_DATA_URI_RE =
  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/;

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
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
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

function walkGltfUris(
  node: unknown,
  pathStack: readonly string[],
  depth: number
): string | null {
  if (depth > 20) {
    return 'glTF JSON nesting depth exceeds safe limit.';
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      const err = walkGltfUris(node[i], pathStack, depth + 1);
      if (err) return err;
    }
    return null;
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      if (key === 'uri' && typeof value === 'string' && value.trim().length > 0) {
        const trimmed = value.trim();
        const isBufferUri = pathStack.length === 1 && pathStack[0] === 'buffers';
        const isImageUri = pathStack.length === 1 && pathStack[0] === 'images';

        if (isBufferUri && BUFFER_DATA_URI_RE.test(trimmed)) {
          continue;
        }
        if (isImageUri && IMAGE_DATA_URI_RE.test(trimmed)) {
          continue;
        }

        return `External or disallowed URI "${trimmed.slice(0, 80)}" is not supported. Please export a self-contained single-file .glb.`;
      }

      const err = walkGltfUris(value, [...pathStack, key], depth + 1);
      if (err) return err;
    }
  }
  return null;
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

  const uriErr = walkGltfUris(doc, [], 0);
  if (uriErr) {
    return { ok: false, error: uriErr };
  }

  return { ok: true, mimeType: 'model/gltf+json' };
}

function validateBinaryGlb(
  buf: Buffer
): { ok: true; mimeType: string } | { ok: false; error: string } {
  if (buf.length < 20) {
    return {
      ok: false,
      error: 'Invalid .glb binary header (expected glTF v2 container). Please export as binary .glb.',
    };
  }

  const magic = buf.toString('ascii', 0, 4);
  const version = buf.readUInt32LE(4);
  const totalLength = buf.readUInt32LE(8);

  if (magic !== 'glTF' || version !== 2) {
    return {
      ok: false,
      error: 'Invalid .glb binary header (expected glTF v2 magic bytes). Please export as binary .glb.',
    };
  }

  if (totalLength !== buf.length) {
    return {
      ok: false,
      error: 'Corrupted .glb container length mismatch or trailing bytes detected.',
    };
  }

  // Chunk 0 MUST be JSON
  const jsonChunkLen = buf.readUInt32LE(12);
  const jsonChunkType = buf.readUInt32LE(16);
  const jsonStart = 20;
  const jsonEnd = jsonStart + jsonChunkLen;

  if (jsonChunkType !== GLB_CHUNK_JSON || jsonChunkLen === 0 || jsonEnd > buf.length) {
    return {
      ok: false,
      error: 'Invalid .glb JSON chunk structure.',
    };
  }

  const jsonValidation = validateEmbeddedGltf(buf.subarray(jsonStart, jsonEnd));
  if (!jsonValidation.ok) {
    return jsonValidation;
  }

  // Optional Chunk 1 MUST be BIN and align cleanly to end of file
  if (jsonEnd < buf.length) {
    if (jsonEnd + 8 > buf.length) {
      return { ok: false, error: 'Truncated secondary chunk in .glb file.' };
    }
    const binChunkLen = buf.readUInt32LE(jsonEnd);
    const binChunkType = buf.readUInt32LE(jsonEnd + 4);
    const binEnd = jsonEnd + 8 + binChunkLen;
    if (binChunkType !== GLB_CHUNK_BIN || binEnd !== buf.length) {
      return {
        ok: false,
        error: 'Invalid secondary chunk or trailing bytes in .glb container.',
      };
    }
  }

  return { ok: true, mimeType: 'model/gltf-binary' };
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
      return validateBinaryGlb(buffer);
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
