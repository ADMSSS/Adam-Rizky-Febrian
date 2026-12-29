import { describe, it, expect } from 'vitest';
import {
  bg3dConfigSchema,
  projectCreateSchema,
  contactMessageSchema,
  siteSettingsUpdateSchema,
  uploadIntentSchema,
} from '@/lib/validation/schemas';

describe('validation schemas', () => {
  it('validates bg3dConfig bounds and rejects out-of-range values', () => {
    expect(
      bg3dConfigSchema.safeParse({
        scale: 1.5,
        posX: 0.5,
        posY: -1,
        posZ: 2,
        rotSpeed: 1.2,
        lightIntensity: 2.0,
      }).success
    ).toBe(true);

    expect(
      bg3dConfigSchema.safeParse({
        scale: 10,
        posX: 0,
        posY: 0,
        posZ: 0,
        rotSpeed: 0.5,
        lightIntensity: 1,
      }).success
    ).toBe(false);

    expect(
      bg3dConfigSchema.safeParse({
        scale: 1,
        posX: -4,
        posY: 0,
        posZ: 0,
        rotSpeed: 0.5,
        lightIntensity: 1,
      }).success
    ).toBe(false);
  });

  it('validates projectCreateSchema slug, category, and rejects invalid category', () => {
    const valid = projectCreateSchema.safeParse({
      slug: 'my-ai-project',
      title: 'My AI Project',
      displayDate: '05 / 2026',
      category: 'ai-design',
      summary: 'A concise summary of the AI workflow.',
    });
    expect(valid.success).toBe(true);

    const badSlug = projectCreateSchema.safeParse({
      slug: 'Invalid Slug With Spaces!',
      title: 'Test',
      displayDate: '2026',
      category: 'web',
      summary: 'Summary text here.',
    });
    expect(badSlug.success).toBe(false);

    const badCategory = projectCreateSchema.safeParse({
      slug: 'valid-slug',
      title: 'Test',
      displayDate: '2026',
      category: 'blockchain',
      summary: 'Summary text here.',
    });
    expect(badCategory.success).toBe(false);
  });

  it('validates contactMessageSchema and optional honeypot field', () => {
    expect(
      contactMessageSchema.safeParse({
        name: 'Sarah',
        email: 'sarah@company.com',
        inquiryType: 'Web & Software',
        message: 'Looking to collaborate on a web platform launch.',
        website: '',
      }).success
    ).toBe(true);

    expect(
      contactMessageSchema.safeParse({
        name: 'A',
        email: 'not-an-email',
        inquiryType: 'Web',
        message: 'Hi',
      }).success
    ).toBe(false);
  });

  it('allows empty strings for optional freelance URLs in siteSettingsUpdateSchema', () => {
    const parsed = siteSettingsUpdateSchema.safeParse({
      fiverrUrl: '',
      upworkUrl: 'https://www.upwork.com/freelancers/adam',
    });
    expect(parsed.success).toBe(true);

    const invalid = siteSettingsUpdateSchema.safeParse({
      fiverrUrl: 'javascript:alert(1)',
    });
    expect(invalid.success).toBe(false);
  });

  it('enforces uploadIntentSchema size limits per upload kind', () => {
    expect(
      uploadIntentSchema.safeParse({
        kind: 'model3d',
        folder: 'models',
        filename: 'robot.glb',
        mimeType: 'model/gltf-binary',
        sizeBytes: 24 * 1024 * 1024,
      }).success
    ).toBe(true);

    expect(
      uploadIntentSchema.safeParse({
        kind: 'model3d',
        folder: 'models',
        filename: 'huge.glb',
        mimeType: 'model/gltf-binary',
        sizeBytes: 30 * 1024 * 1024,
      }).success
    ).toBe(false);
  });
});
