// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { signSessionToken, ADMIN_COOKIE_NAME } from '@/lib/auth/session';
import { prisma } from '@/lib/db';
import { GET as portfolioGet } from '@/app/api/portfolio/route';
import { GET as publicProjectsGet } from '@/app/api/projects/route';
import { GET as publicProjectSlugGet } from '@/app/api/projects/[slug]/route';
import { POST as contactPost, resetContactRateLimiter } from '@/app/api/contact/route';
import {
  GET as adminProjectsGet,
  POST as adminProjectsPost,
} from '@/app/api/admin/projects/route';
import {
  PATCH as adminProjectPatch,
  DELETE as adminProjectDelete,
} from '@/app/api/admin/projects/[id]/route';
import {
  GET as adminSettingsGet,
  PATCH as adminSettingsPatch,
} from '@/app/api/admin/settings/route';
import { GET as adminMessagesGet } from '@/app/api/admin/messages/route';
import {
  PATCH as adminMessagePatch,
  DELETE as adminMessageDelete,
} from '@/app/api/admin/messages/[id]/route';

const ORIGINAL_ENV = { ...process.env };

async function authHeaders(): Promise<Record<string, string>> {
  const token = await signSessionToken('adamrizkypublik230205@gmail.com');
  return {
    'content-type': 'application/json',
    cookie: `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
  };
}

describe('public & admin API routes', () => {
  beforeEach(() => {
    process.env.ADMIN_SESSION_SECRET = 'test-secret-with-more-than-32-characters-0005';
    process.env.RESEND_API_KEY = '';
    process.env.TRUST_PROXY_HOPS = '1';
    resetContactRateLimiter();
  });

  afterEach(async () => {
    process.env = { ...ORIGINAL_ENV };
    await prisma.project.deleteMany({ where: { slug: { startsWith: 'api-test-' } } });
    await prisma.contactMessage.deleteMany({ where: { email: 'api-tester@example.org' } });
  });

  it('returns public portfolio data excluding draft projects', async () => {
    const res = await portfolioGet();
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: {
        settings: { displayName: string };
        projects: Array<{ published: boolean }>;
        capabilities: unknown[];
        experiences: unknown[];
      };
    };
    expect(json.success).toBe(true);
    expect(json.data.settings.displayName).toBe('Adam Rizky Febrian');
    expect(json.data.projects.every((p) => p.published)).toBe(true);
    expect(json.data.capabilities.length).toBeGreaterThanOrEqual(4);
    expect(json.data.experiences.length).toBeGreaterThanOrEqual(3);

    const filteredRes = await publicProjectsGet(
      new Request('http://localhost/api/projects?category=game')
    );
    expect(filteredRes.status).toBe(200);
  });

  it('handles contact submission, silent honeypot drop, validation, and rate limit', async () => {
    // Honeypot filled -> 200 without persisting
    const spamRes = await contactPost(
      new Request('http://localhost/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
        body: JSON.stringify({
          name: 'Bot',
          email: 'api-tester@example.org',
          inquiryType: 'Web',
          message: 'Automated spam message content here.',
          website: 'http://spam.example',
        }),
      })
    );
    expect(spamRes.status).toBe(200);
    expect(
      await prisma.contactMessage.count({ where: { email: 'api-tester@example.org' } })
    ).toBe(0);

    // Valid contact -> 201 and persisted
    const okRes = await contactPost(
      new Request('http://localhost/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
        body: JSON.stringify({
          name: 'Hiring Lead',
          email: 'api-tester@example.org',
          inquiryType: 'Full-Time / Freelance',
          message: 'We saw your 3D and AI work and would like to connect.',
          website: '',
        }),
      })
    );
    expect(okRes.status).toBe(201);

    // Rate limit on same IP after 5 requests
    for (let i = 0; i < 4; i++) {
      await contactPost(
        new Request('http://localhost/api/contact', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
          body: JSON.stringify({
            name: 'Hiring Lead',
            email: 'api-tester@example.org',
            inquiryType: 'Web',
            message: 'Follow-up note with sufficient length.',
            website: '',
          }),
        })
      );
    }
    const sixth = await contactPost(
      new Request('http://localhost/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
        body: JSON.stringify({
          name: 'Hiring Lead',
          email: 'api-tester@example.org',
          inquiryType: 'Web',
          message: 'This 6th request should be rate limited.',
          website: '',
        }),
      })
    );
    expect(sixth.status).toBe(429);
  });

  it('rejects unauthenticated requests to /api/admin/* with 401', async () => {
    expect((await adminProjectsGet(new Request('http://localhost/api/admin/projects'))).status).toBe(401);
    expect((await adminSettingsGet(new Request('http://localhost/api/admin/settings'))).status).toBe(401);
    expect((await adminMessagesGet(new Request('http://localhost/api/admin/messages'))).status).toBe(401);
  });

  it('allows authenticated admin full project & inbox CRUD and hides drafts publicly', async () => {
    const headers = await authHeaders();

    const createRes = await adminProjectsPost(
      new Request('http://localhost/api/admin/projects', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          slug: 'api-test-draft',
          title: 'API Test Draft',
          displayDate: '08 / 2026',
          category: 'ai-design',
          summary: 'Testing admin CRUD workflow end to end.',
          published: false,
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { data: { id: string; slug: string } };

    // Draft hidden on public slug endpoint
    const hiddenRes = await publicProjectSlugGet(
      new Request('http://localhost/api/projects/api-test-draft'),
      { params: Promise.resolve({ slug: 'api-test-draft' }) }
    );
    expect(hiddenRes.status).toBe(404);

    // Publish via PATCH
    const patchRes = await adminProjectPatch(
      new Request(`http://localhost/api/admin/projects/${created.data.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ published: true, title: 'API Test Published' }),
      }),
      { params: Promise.resolve({ id: created.data.id }) }
    );
    expect(patchRes.status).toBe(200);

    const visibleRes = await publicProjectSlugGet(
      new Request('http://localhost/api/projects/api-test-draft'),
      { params: Promise.resolve({ slug: 'api-test-draft' }) }
    );
    expect(visibleRes.status).toBe(200);

    // Delete project
    const delRes = await adminProjectDelete(
      new Request(`http://localhost/api/admin/projects/${created.data.id}`, {
        method: 'DELETE',
        headers,
      }),
      { params: Promise.resolve({ id: created.data.id }) }
    );
    expect(delRes.status).toBe(200);

    // Settings PATCH round-trip
    const settingsRes = await adminSettingsPatch(
      new Request('http://localhost/api/admin/settings', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ availabilityEnabled: true }),
      })
    );
    expect(settingsRes.status).toBe(200);

    // Contact inbox message status + delete
    const msg = await prisma.contactMessage.create({
      data: {
        name: 'Lead',
        email: 'api-tester@example.org',
        inquiryType: 'Game Dev',
        message: 'Testing inbox status update.',
        status: 'unread',
      },
    });
    const markRead = await adminMessagePatch(
      new Request(`http://localhost/api/admin/messages/${msg.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: 'read' }),
      }),
      { params: Promise.resolve({ id: msg.id }) }
    );
    expect(markRead.status).toBe(200);

    const delMsg = await adminMessageDelete(
      new Request(`http://localhost/api/admin/messages/${msg.id}`, {
        method: 'DELETE',
        headers,
      }),
      { params: Promise.resolve({ id: msg.id }) }
    );
    expect(delMsg.status).toBe(200);
  });
});
