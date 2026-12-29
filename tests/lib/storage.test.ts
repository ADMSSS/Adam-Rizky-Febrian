// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validateUploadedBuffer } from '@/lib/storage/validators';
import { resolveSafeMediaPath } from '@/lib/storage/local-driver';
import { signSessionToken, ADMIN_COOKIE_NAME } from '@/lib/auth/session';
import { POST as intentPost } from '@/app/api/admin/uploads/intent/route';
import { PUT as localPut } from '@/app/api/admin/uploads/local/[token]/route';
import { POST as finalizePost } from '@/app/api/admin/uploads/finalize/route';
import { GET as mediaGet } from '@/app/api/media/[...path]/route';

const ORIGINAL_ENV = { ...process.env };
const TEST_UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'test-uploads-task4');

function makeValidGlbBuffer(): Buffer {
  const rawJson = Buffer.from(JSON.stringify({ asset: { version: '2.0' } }), 'utf8');
  const padLen = (4 - (rawJson.length % 4)) % 4;
  const jsonData = Buffer.concat([rawJson, Buffer.alloc(padLen, 0x20)]);
  const chunkHeader = Buffer.alloc(8);
  chunkHeader.writeUInt32LE(jsonData.length, 0);
  chunkHeader.writeUInt32LE(0x4e4f534a, 4);
  const totalLen = 12 + 8 + jsonData.length;
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);
  return Buffer.concat([header, chunkHeader, jsonData]);
}

describe('storage validators & two-step local upload flow', () => {
  beforeEach(() => {
    fs.rmSync(TEST_UPLOADS_DIR, { recursive: true, force: true });
    fs.mkdirSync(TEST_UPLOADS_DIR, { recursive: true });
    process.env.LOCAL_UPLOADS_DIR = TEST_UPLOADS_DIR;
    process.env.STORAGE_DRIVER = 'local';
    process.env.ADMIN_SESSION_SECRET = 'test-secret-with-more-than-32-characters-0002';
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    fs.rmSync(TEST_UPLOADS_DIR, { recursive: true, force: true });
  });

  it('validates binary GLB magic bytes and rejects spoofed GLB payloads', () => {
    const valid = validateUploadedBuffer('model3d', '.glb', makeValidGlbBuffer());
    expect(valid.ok).toBe(true);

    const spoofed = validateUploadedBuffer(
      'model3d',
      '.glb',
      Buffer.from('<html><script>alert(1)</script></html>', 'utf8')
    );
    expect(spoofed.ok).toBe(false);
  });

  it('accepts self-contained data-URI gltf and rejects external URI gltf references', () => {
    const embeddedGltf = Buffer.from(
      JSON.stringify({
        asset: { version: '2.0' },
        buffers: [{ byteLength: 4, uri: 'data:application/octet-stream;base64,AAAAAA==' }],
        images: [{ uri: 'data:image/png;base64,iVBORw0KGgo=' }],
      }),
      'utf8'
    );
    expect(validateUploadedBuffer('model3d', '.gltf', embeddedGltf).ok).toBe(true);

    const externalGltf = Buffer.from(
      JSON.stringify({
        asset: { version: '2.0' },
        buffers: [{ byteLength: 1024, uri: 'scene.bin' }],
      }),
      'utf8'
    );
    const rejected = validateUploadedBuffer('model3d', '.gltf', externalGltf);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.error.toLowerCase()).toContain('.glb');
    }
  });

  it('blocks path traversal attempts in resolveSafeMediaPath', () => {
    expect(resolveSafeMediaPath(TEST_UPLOADS_DIR, ['..', '.env'])).toBeNull();
    expect(resolveSafeMediaPath(TEST_UPLOADS_DIR, ['models', '../../secret.txt'])).toBeNull();
    expect(resolveSafeMediaPath(TEST_UPLOADS_DIR, ['C:\\Windows\\win.ini'])).toBeNull();

    const safe = resolveSafeMediaPath(TEST_UPLOADS_DIR, ['models', '1234.glb']);
    expect(safe).not.toBeNull();
    expect(safe?.startsWith(TEST_UPLOADS_DIR)).toBe(true);
  });

  it('completes intent -> PUT -> finalize for GLB and streams via /api/media with Range support', async () => {
    const token = await signSessionToken('adamrizkypublik230205@gmail.com');
    const authCookie = `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`;
    const glb = makeValidGlbBuffer();

    const intentRes = await intentPost(
      new Request('http://localhost/api/admin/uploads/intent', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: authCookie },
        body: JSON.stringify({
          kind: 'model3d',
          folder: 'models',
          filename: 'hero-artifact.glb',
          mimeType: 'model/gltf-binary',
          sizeBytes: glb.length,
        }),
      })
    );
    expect(intentRes.status).toBe(200);
    const intentJson = (await intentRes.json()) as {
      success: boolean;
      data: { uploadToken: string; uploadUrl: string };
    };
    expect(intentJson.success).toBe(true);

    const putRes = await localPut(
      new Request(`http://localhost${intentJson.data.uploadUrl}`, {
        method: 'PUT',
        headers: { cookie: authCookie, 'content-type': 'model/gltf-binary' },
        body: new Uint8Array(glb),
      }),
      { params: Promise.resolve({ token: intentJson.data.uploadToken }) }
    );
    expect(putRes.status).toBe(200);

    const finalizeRes = await finalizePost(
      new Request('http://localhost/api/admin/uploads/finalize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: authCookie },
        body: JSON.stringify({ uploadToken: intentJson.data.uploadToken }),
      })
    );
    expect(finalizeRes.status).toBe(200);
    const finalizeJson = (await finalizeRes.json()) as {
      success: boolean;
      data: { url: string; storageKey: string };
    };
    expect(finalizeJson.data.url).toMatch(/^\/api\/media\/models\/[a-f0-9-]+\.glb$/);

    const segments = finalizeJson.data.storageKey.split('/');
    const fullRes = await mediaGet(
      new Request(`http://localhost${finalizeJson.data.url}`),
      { params: Promise.resolve({ path: segments }) }
    );
    expect(fullRes.status).toBe(200);
    expect(fullRes.headers.get('content-type')).toBe('model/gltf-binary');

    const rangeRes = await mediaGet(
      new Request(`http://localhost${finalizeJson.data.url}`, {
        headers: { range: 'bytes=0-15' },
      }),
      { params: Promise.resolve({ path: segments }) }
    );
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get('content-range')).toBe(`bytes 0-15/${glb.length}`);
    expect(rangeRes.headers.get('accept-ranges')).toBe('bytes');

    // Traversal over HTTP must return 400
    const badMedia = await mediaGet(
      new Request('http://localhost/api/media/../.env'),
      { params: Promise.resolve({ path: ['..', '.env'] }) }
    );
    expect(badMedia.status).toBe(400);
  });

  it('cleans up temp file and returns 400 when finalizing a spoofed GLB', async () => {
    const token = await signSessionToken('adamrizkypublik230205@gmail.com');
    const authCookie = `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`;
    const badBytes = Buffer.from('not-a-valid-glb-file-at-all', 'utf8');

    const intentRes = await intentPost(
      new Request('http://localhost/api/admin/uploads/intent', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: authCookie },
        body: JSON.stringify({
          kind: 'model3d',
          folder: 'models',
          filename: 'fake.glb',
          mimeType: 'model/gltf-binary',
          sizeBytes: badBytes.length,
        }),
      })
    );
    const { data } = (await intentRes.json()) as {
      data: { uploadToken: string; uploadUrl: string };
    };

    await localPut(
      new Request(`http://localhost${data.uploadUrl}`, {
        method: 'PUT',
        headers: { cookie: authCookie },
        body: new Uint8Array(badBytes),
      }),
      { params: Promise.resolve({ token: data.uploadToken }) }
    );

    const finalizeRes = await finalizePost(
      new Request('http://localhost/api/admin/uploads/finalize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: authCookie },
        body: JSON.stringify({ uploadToken: data.uploadToken }),
      })
    );
    expect(finalizeRes.status).toBe(400);

    const tmpFiles = fs.existsSync(path.join(TEST_UPLOADS_DIR, 'tmp'))
      ? fs.readdirSync(path.join(TEST_UPLOADS_DIR, 'tmp'))
      : [];
    expect(tmpFiles).toHaveLength(0);
  });
});
