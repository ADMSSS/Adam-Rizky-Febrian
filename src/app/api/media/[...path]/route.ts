import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { NextResponse } from 'next/server';
import {
  getLocalUploadsRoot,
  resolveSafeMediaPath,
} from '@/lib/storage/local-driver';
import { EXT_TO_MIME } from '@/lib/storage/validators';

const ALLOWED_MEDIA_FOLDERS = new Set([
  'covers',
  'fragments',
  'models',
  'showreel',
  'profile',
]);

const STRICT_MEDIA_FILENAME_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|jpeg|webp|glb|gltf|mp4|webm)$/;

const BASE_SECURITY_HEADERS = {
  'Accept-Ranges': 'bytes',
  'Cache-Control': 'public, max-age=31536000, immutable',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; sandbox",
} as const;

function parseByteRange(
  rangeHeader: string,
  fileSize: number
): { start: number; end: number } | null {
  const match = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return null;

  const [, startStr, endStr] = match;
  if (!startStr && !endStr) return null;

  let start: number;
  let end: number;

  if (!startStr && endStr) {
    // Suffix byte-range: last N bytes
    const suffixLength = Number.parseInt(endStr, 10);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return null;
    start = Math.max(0, fileSize - suffixLength);
    end = fileSize - 1;
  } else {
    start = Number.parseInt(startStr, 10);
    end = endStr ? Math.min(Number.parseInt(endStr, 10), fileSize - 1) : fileSize - 1;
  }

  if (
    Number.isNaN(start) ||
    Number.isNaN(end) ||
    start < 0 ||
    start > end ||
    start >= fileSize
  ) {
    return null;
  }

  return { start, end };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!Array.isArray(segments) || segments.length !== 2) {
    return NextResponse.json({ success: false, error: 'Invalid media path.' }, { status: 400 });
  }

  const [folder, filename] = segments;
  if (
    !folder ||
    !filename ||
    !ALLOWED_MEDIA_FOLDERS.has(folder) ||
    !STRICT_MEDIA_FILENAME_RE.test(filename)
  ) {
    return NextResponse.json({ success: false, error: 'Invalid media path.' }, { status: 400 });
  }

  const uploadsRoot = getLocalUploadsRoot();
  const safePath = resolveSafeMediaPath(uploadsRoot, [folder, filename]);
  if (!safePath) {
    return NextResponse.json({ success: false, error: 'Invalid media path.' }, { status: 400 });
  }

  let stat: fs.Stats;
  let realTarget: string;
  try {
    const lstat = await fsp.lstat(safePath);
    if (lstat.isSymbolicLink() || !lstat.isFile()) {
      return NextResponse.json({ success: false, error: 'Not found.' }, { status: 404 });
    }
    const realRoot = await fsp.realpath(uploadsRoot);
    realTarget = await fsp.realpath(safePath);
    const relative = path.relative(realRoot, realTarget);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      return NextResponse.json({ success: false, error: 'Invalid media path.' }, { status: 403 });
    }
    stat = lstat;
  } catch {
    return NextResponse.json({ success: false, error: 'Not found.' }, { status: 404 });
  }

  const ext = path.extname(realTarget).toLowerCase();
  const contentType = EXT_TO_MIME[ext];
  if (!contentType) {
    return NextResponse.json({ success: false, error: 'Unsupported media type.' }, { status: 400 });
  }

  const fileSize = stat.size;
  const rangeHeader = request.headers.get('range');

  if (rangeHeader) {
    const range = parseByteRange(rangeHeader, fileSize);
    if (!range) {
      return new NextResponse(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${fileSize}` },
      });
    }

    const chunkLength = range.end - range.start + 1;
    const stream = fs.createReadStream(realTarget, { start: range.start, end: range.end });
    const webStream = Readable.toWeb(stream) as ReadableStream<Uint8Array>;

    return new NextResponse(webStream, {
      status: 206,
      headers: {
        ...BASE_SECURITY_HEADERS,
        'Content-Type': contentType,
        'Content-Length': String(chunkLength),
        'Content-Range': `bytes ${range.start}-${range.end}/${fileSize}`,
      },
    });
  }

  const stream = fs.createReadStream(realTarget);
  const webStream = Readable.toWeb(stream) as ReadableStream<Uint8Array>;
  return new NextResponse(webStream, {
    status: 200,
    headers: {
      ...BASE_SECURITY_HEADERS,
      'Content-Type': contentType,
      'Content-Length': String(fileSize),
    },
  });
}
