import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../../prisma/seed';
import {
  createProjectRepo,
  DuplicateSlugError,
} from '@/lib/repositories/projects';
import { createContentRepo } from '@/lib/repositories/content';
import { createSiteSettingsRepo } from '@/lib/repositories/site-settings';
import { createMessagesRepo } from '@/lib/repositories/messages';

const tmpDir = path.resolve(process.cwd(), 'data', 'test-repos');
const dbFile = path.join(tmpDir, 'repos.db');
const dbUrl = `file:${dbFile.replace(/\\/g, '/')}`;

let testPrisma: PrismaClient;

describe('repositories', () => {
  beforeAll(async () => {
    fs.mkdirSync(tmpDir, { recursive: true });
    if (fs.existsSync(dbFile)) {
      fs.unlinkSync(dbFile);
    }
    execSync('npx prisma db push --skip-generate', {
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });
    testPrisma = new PrismaClient({
      datasources: { db: { url: dbUrl } },
    });
    await seedDatabase(testPrisma);
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('hides draft projects from public queries and rejects duplicate slugs', async () => {
    const repo = createProjectRepo(testPrisma);

    const draft = await repo.createProject({
      slug: 'secret-prototype',
      title: 'Secret Prototype',
      displayDate: '06 / 2026',
      category: 'game',
      summary: 'Unpublished prototype',
      published: false,
    });

    expect(draft.published).toBe(false);
    expect(await repo.getProjectBySlug('secret-prototype', false)).toBeNull();
    expect(await repo.getProjectBySlug('secret-prototype', true)).not.toBeNull();

    const publicList = await repo.listPublicProjects();
    expect(publicList.some((p) => p.slug === 'secret-prototype')).toBe(false);

    const aiList = await repo.listPublicProjects('ai-design');
    expect(aiList.every((p) => p.category === 'ai-design')).toBe(true);

    await expect(
      repo.createProject({
        slug: 'secret-prototype',
        title: 'Duplicate',
        displayDate: '06 / 2026',
        category: 'web',
        summary: 'Should fail on unique slug',
      })
    ).rejects.toBeInstanceOf(DuplicateSlugError);

    await repo.deleteProject(draft.id);
  });

  it('handles malformed JSON gracefully in stored rows without throwing', async () => {
    const repo = createProjectRepo(testPrisma);
    const raw = await testPrisma.project.create({
      data: {
        slug: 'corrupt-json-row',
        title: 'Corrupt Json Row',
        displayDate: '07 / 2026',
        category: 'web',
        summary: 'Row with broken JSON',
        techStackJson: '{invalid-json',
        metricsJson: 'bad',
        fragmentsJson: 'bad',
        bg3dConfigJson: 'bad',
        published: true,
      },
    });

    const dto = await repo.getProjectById(raw.id);
    expect(dto?.techStack).toEqual([]);
    expect(dto?.metrics).toEqual([]);
    expect(dto?.fragments).toEqual([]);
    expect(dto?.bg3dConfig.scale).toBe(1);

    await repo.deleteProject(raw.id);
  });

  it('supports capabilities, experiences, site settings, and contact messages CRUD', async () => {
    const content = createContentRepo(testPrisma);
    const settingsRepo = createSiteSettingsRepo(testPrisma);
    const messagesRepo = createMessagesRepo(testPrisma);

    const caps = await content.listCapabilities();
    expect(caps).toHaveLength(4);

    const exps = await content.listExperiences();
    expect(exps).toHaveLength(3);

    const updated = await settingsRepo.updateSiteSettings({
      fiverrUrl: 'https://www.fiverr.com/adamrizky',
    });
    expect(updated.fiverrUrl).toBe('https://www.fiverr.com/adamrizky');

    const msg = await messagesRepo.createMessage({
      name: 'Client A',
      email: 'client@example.org',
      inquiryType: 'AI & Design',
      message: 'Interested in collaborating on a generative tool.',
    });
    expect(msg.status).toBe('unread');

    const marked = await messagesRepo.updateMessageStatus(msg.id, 'read');
    expect(marked.status).toBe('read');

    await messagesRepo.deleteMessage(msg.id);
    expect((await messagesRepo.listMessages()).some((m) => m.id === msg.id)).toBe(false);
  });
});
