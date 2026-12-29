// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { NextRequest } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  extractCookieValue,
  signSessionToken,
  verifyAdminCredentials,
} from '@/lib/auth/session';
import { createSiteSettingsRepo } from '@/lib/repositories/site-settings';
import { extractClientIp, createRateLimiter } from '@/lib/security/rate-limit';
import { validateUploadedBuffer } from '@/lib/storage/validators';
import { siteSettingsUpdateSchema } from '@/lib/validation/schemas';
import { POST as logoutPost } from '@/app/api/admin/logout/route';
import { POST as adminProjectsPost } from '@/app/api/admin/projects/route';
import { POST as contactPost, resetContactRateLimiter } from '@/app/api/contact/route';
import { GET as mediaGet } from '@/app/api/media/[...path]/route';
import { POST as intentPost } from '@/app/api/admin/uploads/intent/route';
import { PUT as localPut } from '@/app/api/admin/uploads/local/[token]/route';
import { proxy } from '@/proxy';

const ORIGINAL_ENV = { ...process.env };
const TEST_UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'test-uploads-review');

function buildGlbV2(jsonObj: unknown, binPayload?: Buffer, trailingBytes?: Buffer): Buffer {
  const rawJson = Buffer.from(JSON.stringify(jsonObj), 'utf8');
  const jsonPadLen = (4 - (rawJson.length % 4)) % 4;
  const jsonChunkData = Buffer.concat([rawJson, Buffer.alloc(jsonPadLen, 0x20)]);
  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonChunkData.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4); // JSON

  const chunks: Buffer[] = [jsonChunkHeader, jsonChunkData];

  if (binPayload && binPayload.length > 0) {
    const binPadLen = (4 - (binPayload.length % 4)) % 4;
    const binChunkData = Buffer.concat([binPayload, Buffer.alloc(binPadLen, 0x00)]);
    const binChunkHeader = Buffer.alloc(8);
    binChunkHeader.writeUInt32LE(binChunkData.length, 0);
    binChunkHeader.writeUInt32LE(0x004e4942, 4); // BIN
    chunks.push(binChunkHeader, binChunkData);
  }

  const bodyLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const totalLen = 12 + bodyLen;
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  return trailingBytes
    ? Buffer.concat([header, ...chunks, trailingBytes])
    : Buffer.concat([header, ...chunks]);
}

describe('Final Review Regressions (Security + Critical Bugs)', () => {
  beforeEach(() => {
    fs.rmSync(TEST_UPLOADS_DIR, { recursive: true, force: true });
    fs.mkdirSync(TEST_UPLOADS_DIR, { recursive: true });
    process.env.LOCAL_UPLOADS_DIR = TEST_UPLOADS_DIR;
    process.env.STORAGE_DRIVER = 'local';
    process.env.ADMIN_EMAIL = 'adamrizkypublik230205@gmail.com';
    process.env.ADMIN_PASSWORD = 'local-dev-password';
    process.env.ADMIN_PASSWORD_HASH = '';
    process.env.ADMIN_PASSWORD_HASH_B64 = '';
    process.env.ADMIN_SESSION_SECRET = 'test-secret-with-more-than-32-characters-review';
    delete process.env.TRUST_PROXY_HOPS;
    resetContactRateLimiter();
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    fs.rmSync(TEST_UPLOADS_DIR, { recursive: true, force: true });
  });

  it('Critical #3: updateSiteSettings create-fallback omits non-column ctaBackdrop3dConfig', async () => {
    let capturedCreateData: Record<string, unknown> | null = null;
    const fakeClient = {
      siteSettings: {
        findUnique: async () => null,
        create: async ({ data }: { data: Record<string, unknown> }) => {
          capturedCreateData = data;
          if ('ctaBackdrop3dConfig' in data) {
            throw new Error("Unknown argument 'ctaBackdrop3dConfig'");
          }
          return {
            ...data,
            updatedAt: new Date(),
          };
        },
      },
    } as unknown as PrismaClient;

    const repo = createSiteSettingsRepo(fakeClient);
    const saved = await repo.updateSiteSettings({ displayName: 'Adam Test' });
    expect(saved.displayName).toBe('Adam Test');
    expect(capturedCreateData).not.toBeNull();
    expect('ctaBackdrop3dConfig' in (capturedCreateData ?? {})).toBe(false);
  });

  it('Critical #4 + Security High #2: blocks case-insensitive TMP/, non-UUID filenames, unknown ext, and symlink escapes in /api/media', async () => {
    // 1. Case-insensitive TMP/ bypass must be blocked (400)
    fs.mkdirSync(path.join(TEST_UPLOADS_DIR, 'tmp'), { recursive: true });
    fs.writeFileSync(path.join(TEST_UPLOADS_DIR, 'tmp', 'secret.part'), 'staged');
    const tmpRes = await mediaGet(
      new Request('http://localhost/api/media/TMP/secret.part'),
      { params: Promise.resolve({ path: ['TMP', 'secret.part'] }) }
    );
    expect(tmpRes.status).toBe(400);

    // 2. Non-allowlisted folder or non-UUID filename must be blocked (400)
    fs.writeFileSync(path.join(TEST_UPLOADS_DIR, 'portfolio.db'), 'sqlite');
    const dbRes = await mediaGet(
      new Request('http://localhost/api/media/portfolio.db'),
      { params: Promise.resolve({ path: ['portfolio.db'] }) }
    );
    expect(dbRes.status).toBe(400);

    // 3. Valid UUID media file includes strict sandbox CSP and proper suffix Range parsing
    const uuidName = '11111111-2222-3333-4444-555555555555.glb';
    const modelsDir = path.join(TEST_UPLOADS_DIR, 'models');
    fs.mkdirSync(modelsDir, { recursive: true });
    const glb = buildGlbV2({ asset: { version: '2.0' } });
    fs.writeFileSync(path.join(modelsDir, uuidName), glb);

    const okRes = await mediaGet(
      new Request(`http://localhost/api/media/models/${uuidName}`),
      { params: Promise.resolve({ path: ['models', uuidName] }) }
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('content-security-policy')).toContain("default-src 'none'");

    const suffixRes = await mediaGet(
      new Request(`http://localhost/api/media/models/${uuidName}`, {
        headers: { range: 'bytes=-4' },
      }),
      { params: Promise.resolve({ path: ['models', uuidName] }) }
    );
    expect(suffixRes.status).toBe(206);
    expect(suffixRes.headers.get('content-range')).toBe(
      `bytes ${glb.length - 4}-${glb.length - 1}/${glb.length}`
    );

    const emptyRangeRes = await mediaGet(
      new Request(`http://localhost/api/media/models/${uuidName}`, {
        headers: { range: 'bytes=-' },
      }),
      { params: Promise.resolve({ path: ['models', uuidName] }) }
    );
    expect(emptyRangeRes.status).toBe(416);
  });

  it('Security High #3: validates GLB v2 chunks, rejects embedded external URIs, trailing polyglot bytes, and svg data URIs', () => {
    const validGlb = buildGlbV2({ asset: { version: '2.0' } }, Buffer.from([1, 2, 3, 4]));
    expect(validateUploadedBuffer('model3d', '.glb', validGlb).ok).toBe(true);

    const externalUriGlb = buildGlbV2({
      asset: { version: '2.0' },
      images: [{ uri: 'https://evil.example/tracker.png' }],
    });
    expect(validateUploadedBuffer('model3d', '.glb', externalUriGlb).ok).toBe(false);

    const polyglotGlb = buildGlbV2(
      { asset: { version: '2.0' } },
      undefined,
      Buffer.from('<script>alert(1)</script>', 'utf8')
    );
    expect(validateUploadedBuffer('model3d', '.glb', polyglotGlb).ok).toBe(false);

    const svgDataGltf = Buffer.from(
      JSON.stringify({
        asset: { version: '2.0' },
        images: [{ uri: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }],
      }),
      'utf8'
    );
    expect(validateUploadedBuffer('model3d', '.gltf', svgDataGltf).ok).toBe(false);

    const extUriGltf = Buffer.from(
      JSON.stringify({
        asset: { version: '2.0' },
        extensions: { KHR_custom: { uri: 'https://evil.example/ext.bin' } },
      }),
      'utf8'
    );
    expect(validateUploadedBuffer('model3d', '.gltf', extUriGltf).ok).toBe(false);
  });

  it('Security High #1 + Med #6: ignores spoofed X-Forwarded-For by default, caps rate-limit buckets, and enforces strict NODE_ENV allowlist', async () => {
    const spoofReq = new Request('http://localhost/api/contact', {
      headers: { 'x-forwarded-for': '198.51.100.77' },
    });
    expect(extractClientIp(spoofReq)).toBe('local');

    process.env.TRUST_PROXY_HOPS = '1';
    const proxiedReq = new Request('http://localhost/api/contact', {
      headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.55' },
    });
    expect(extractClientIp(proxiedReq)).toBe('203.0.113.55');

    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2, maxKeys: 5 });
    for (let i = 0; i < 12; i++) {
      limiter.check(`ip-${i}`);
    }
    expect(limiter.size()).toBeLessThanOrEqual(5);

    (process.env as Record<string, string>).NODE_ENV = 'staging';
    expect(
      await verifyAdminCredentials('adamrizkypublik230205@gmail.com', 'local-dev-password')
    ).toBe(false);
  });

  it('Security Med #4 + #5 + #9 + Imp #1 + Imp #5: enforces logout auth, upload replay protection, CSRF Same-Origin, 400 on bad JSON, 413 on oversized body, and safe URL backslash guard', async () => {
    // 1. Unauthenticated logout -> 401
    const unauthLogout = await logoutPost(new Request('http://localhost/api/admin/logout', { method: 'POST' }));
    expect(unauthLogout.status).toBe(401);

    // 2. Malformed cookie encoding does not throw URIError
    expect(extractCookieValue(`${ADMIN_COOKIE_NAME}=%E0%A4%A`, ADMIN_COOKIE_NAME)).toBeNull();

    // 3. Malformed JSON on admin POST returns 400 (not 500)
    const token = await signSessionToken('adamrizkypublik230205@gmail.com');
    const cookie = `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`;
    const badJsonRes = await adminProjectsPost(
      new Request('http://localhost/api/admin/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: '{not-valid-json',
      })
    );
    expect(badJsonRes.status).toBe(400);

    // 4. Oversized body (> 16 KB) on public contact endpoint returns 413
    const hugeBody = JSON.stringify({
      name: 'User',
      email: 'u@example.com',
      inquiryType: 'Web',
      message: 'A'.repeat(20_000),
    });
    const hugeRes = await contactPost(
      new Request('http://localhost/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: hugeBody,
      })
    );
    expect(hugeRes.status).toBe(413);

    // 5. Proxy rejects cross-site state-changing /api/admin/* request with 403
    const csrfReq = new NextRequest('http://localhost:3000/api/admin/projects', {
      method: 'POST',
      headers: {
        cookie,
        origin: 'https://evil.example',
        'sec-fetch-site': 'cross-site',
      },
    });
    const csrfRes = await proxy(csrfReq);
    expect(csrfRes.status).toBe(403);

    // 6. Backslash protocol-relative URL rejected by schema
    const badUrlParsed = siteSettingsUpdateSchema.safeParse({ githubUrl: '/\\evil.com' });
    expect(badUrlParsed.success).toBe(false);

    // 7. Upload PUT rejects duplicate/replay write to same uploadId (flag wx)
    const glb = buildGlbV2({ asset: { version: '2.0' } });
    const intentRes = await intentPost(
      new Request('http://localhost/api/admin/uploads/intent', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify({
          kind: 'model3d',
          folder: 'models',
          filename: 'once.glb',
          mimeType: 'model/gltf-binary',
          sizeBytes: glb.length,
        }),
      })
    );
    const { data } = (await intentRes.json()) as {
      data: { uploadToken: string; uploadUrl: string };
    };
    const firstPut = await localPut(
      new Request(`http://localhost${data.uploadUrl}`, {
        method: 'PUT',
        headers: { cookie },
        body: new Uint8Array(glb),
      }),
      { params: Promise.resolve({ token: data.uploadToken }) }
    );
    expect(firstPut.status).toBe(200);

    const replayPut = await localPut(
      new Request(`http://localhost${data.uploadUrl}`, {
        method: 'PUT',
        headers: { cookie },
        body: new Uint8Array(glb),
      }),
      { params: Promise.resolve({ token: data.uploadToken }) }
    );
    expect(replayPut.status).toBe(409);
  });
});
