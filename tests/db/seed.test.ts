import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../../prisma/seed';

const tmpDir = path.resolve(process.cwd(), 'data', 'test-seed');
const dbFile = path.join(tmpDir, 'seed.db');
const dbUrl = `file:${dbFile.replace(/\\/g, '/')}`;

let testPrisma: PrismaClient;

describe('seedDatabase', () => {
  beforeAll(() => {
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
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('seeds Adam identity, 4 disciplines, 4 capabilities, and 3 experiences idempotently', async () => {
    await seedDatabase(testPrisma);
    await seedDatabase(testPrisma);

    const settings = await testPrisma.siteSettings.findUnique({
      where: { id: 'default' },
    });

    expect(settings).not.toBeNull();
    expect(settings?.displayName).toBe('Adam Rizky Febrian');
    expect(settings?.footerWordmark).toBe('adamrizky.');
    expect(settings?.email).toBe('adamrizkypublik230205@gmail.com');
    expect(settings?.githubUrl).toBe('https://github.com/ADMSSS');
    expect(settings?.linkedinUrl).toBe('https://www.linkedin.com/in/adam-rizky');
    expect(settings?.fiverrUrl).toBe('');
    expect(settings?.upworkUrl).toBe('');

    const projects = await testPrisma.project.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    expect(projects).toHaveLength(4);
    expect(new Set(projects.map((p) => p.category))).toEqual(
      new Set(['web', 'android', 'game', 'ai-design'])
    );

    const capabilities = await testPrisma.capability.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    expect(capabilities).toHaveLength(4);
    expect(capabilities.map((c) => c.indexLabel)).toEqual([
      '01/04',
      '02/04',
      '03/04',
      '04/04',
    ]);

    const experiences = await testPrisma.experience.findMany();
    expect(experiences).toHaveLength(3);
  });
});
