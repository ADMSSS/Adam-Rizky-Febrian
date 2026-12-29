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

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!Array.isArray(segments) || segments.length === 0 || segments[0] === 'tmp') {
    return NextResponse.json({ success: false, error: 'Invalid media path.' }, { status: 400 });
  }

  const safePath = resolveSafeMediaPath(getLocalUploadsRoot(), segments);
  if (!safePath) {
    return NextResponse.json({ success: false, error: 'Invalid media path.' }, { status: 400 });
  }

  let stat: fs.Stats;
  try {
    stat = await fsp.stat(safePath);
    if (!stat.isFile()) {
      return NextResponse.json({ success: false, error: 'Not found.' }, { status: 404 });
    }
  } catch {
    return NextResponse.json({ success: false, error: 'Not found.' }, { status: 404 });
  }

  const ext = path.extname(safePath).toLowerCase();
  const contentType = EXT_TO_MIME[ext] ?? 'application/octet-stream';
  const fileSize = stat.size;
  const rangeHeader = request.headers.get('range');

  if (rangeHeader) {
    const match = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${fileSize}` },
      });
    }

    const start = match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(Number.parseInt(match[2], 10), fileSize - 1) : fileSize - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
      return new NextResponse(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${fileSize}` },
      });
    }

    const chunkLength = end - start + 1;
    const stream = fs.createReadStream(safePath, { start, end });
    const webStream = Readable.toWeb(stream) as ReadableStream<Uint8Array>;

    return new NextResponse(webStream, {
      status: 206,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(chunkLength),
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  const stream = fs.createReadStream(safePath);
  const webStream = Readable.toWeb(stream) as ReadableStream<Uint8Array>;
  return new NextResponse(webStream, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(fileSize),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
