import { z } from 'zod';
import {
  BG3D_PRESETS,
  BG3D_TYPES,
  CTA_BACKDROP_TYPES,
  MESSAGE_STATUSES,
  PROJECT_CATEGORIES,
} from '@/lib/types';

export const UPLOAD_LIMITS = {
  image: 10 * 1024 * 1024,
  model3d: 25 * 1024 * 1024,
  video: 80 * 1024 * 1024,
} as const;

const safeOptionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (val === '') return true;
      if (/[\r\n\t\0]/.test(val)) return false;
      if (val.startsWith('/')) {
        return !val.startsWith('//') && !val.startsWith('/\\');
      }
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Must be an http(s) URL, relative / path, or empty' }
  );

export const bg3dConfigSchema = z.object({
  scale: z.number().min(0.1).max(5.0),
  posX: z.number().min(-3).max(3),
  posY: z.number().min(-3).max(3),
  posZ: z.number().min(-3).max(3),
  rotSpeed: z.number().min(0).max(3),
  lightIntensity: z.number().min(0).max(3),
});

export const projectFragmentSchema = z.object({
  url: safeOptionalUrl.refine((v) => v.length > 0, 'Fragment URL required'),
  alt: z.string().trim().max(200).default('Project visual fragment'),
  aspect: z.enum(['landscape', 'portrait', 'square']).optional(),
});

export const projectMetricSchema = z.object({
  label: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1).max(60),
});

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens');

export const projectCreateSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(2).max(120),
  displayDate: z.string().trim().min(2).max(32),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  category: z.enum(PROJECT_CATEGORIES),
  summary: z.string().trim().min(4).max(500),
  caseStudyMd: z.string().max(40000).default(''),
  techStack: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  metrics: z.array(projectMetricSchema).max(8).default([]),
  liveUrl: safeOptionalUrl.default(''),
  repoUrl: safeOptionalUrl.default(''),
  coverUrl: safeOptionalUrl.default(''),
  coverType: z.enum(['image', 'video']).default('image'),
  fragments: z.array(projectFragmentSchema).max(12).default([]),
  bg3dType: z.enum(BG3D_TYPES).default('preset'),
  bg3dModelUrl: safeOptionalUrl.default(''),
  bg3dPreset: z.enum(BG3D_PRESETS).default('gold-torus'),
  bg3dConfig: bg3dConfigSchema.default({
    scale: 1,
    posX: 0,
    posY: 0,
    posZ: 0,
    rotSpeed: 0.45,
    lightIntensity: 1.4,
  }),
  featured: z.boolean().default(true),
  published: z.boolean().default(true),
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const capabilitySchema = z.object({
  indexLabel: z.string().trim().min(2).max(16),
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(400),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const capabilityUpdateSchema = capabilitySchema.partial();

export const experienceSchema = z.object({
  period: z.string().trim().min(2).max(48),
  role: z.string().trim().min(2).max(120),
  organization: z.string().trim().min(2).max(120),
  summary: z.string().trim().min(4).max(600),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const experienceUpdateSchema = experienceSchema.partial();

export const siteSettingsUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(100).optional(),
  footerWordmark: z.string().trim().min(2).max(48).optional(),
  availabilityEnabled: z.boolean().optional(),
  availabilityText: z.string().trim().min(2).max(100).optional(),
  heroLine1: z.string().trim().min(1).max(48).optional(),
  heroLine2: z.string().trim().min(1).max(48).optional(),
  heroLine3: z.string().trim().min(1).max(48).optional(),
  aboutBio: z.string().trim().min(10).max(1000).optional(),
  showreelUrl: safeOptionalUrl.optional(),
  showreelPosterUrl: safeOptionalUrl.optional(),
  ctaHeadline: z.string().trim().min(2).max(80).optional(),
  ctaSubcopy: z.string().trim().min(4).max(400).optional(),
  ctaBackdropType: z.enum(CTA_BACKDROP_TYPES).optional(),
  ctaBackdropUrl: safeOptionalUrl.optional(),
  ctaBackdrop3dConfig: bg3dConfigSchema.optional(),
  email: z.string().trim().email().max(160).optional(),
  githubUrl: safeOptionalUrl.optional(),
  linkedinUrl: safeOptionalUrl.optional(),
  fiverrUrl: safeOptionalUrl.optional(),
  upworkUrl: safeOptionalUrl.optional(),
});

export const contactMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name')
    .max(100)
    .refine((v) => !/[\r\n]/.test(v), 'Name cannot contain line breaks'),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  inquiryType: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .refine((v) => !/[\r\n]/.test(v), 'Inquiry type cannot contain line breaks'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(4000),
  website: z.string().max(200).optional().default(''),
});

export const messageStatusUpdateSchema = z.object({
  status: z.enum(MESSAGE_STATUSES),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(200),
});

export const uploadIntentSchema = z
  .object({
    kind: z.enum(['image', 'model3d', 'video']),
    folder: z.enum(['covers', 'fragments', 'models', 'showreel', 'profile']),
    filename: z.string().trim().min(1).max(200),
    mimeType: z.string().trim().min(1).max(120),
    sizeBytes: z.number().int().positive(),
  })
  .superRefine((data, ctx) => {
    const maxAllowed = UPLOAD_LIMITS[data.kind];
    if (data.sizeBytes > maxAllowed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sizeBytes'],
        message: `File exceeds maximum size of ${Math.round(maxAllowed / (1024 * 1024))} MB for ${data.kind}`,
      });
    }
  });

export const uploadFinalizeSchema = z.object({
  uploadToken: z.string().trim().min(16).max(2048),
});

export type ProjectCreateInput = z.input<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.input<typeof projectUpdateSchema>;
export type CapabilityInput = z.input<typeof capabilitySchema>;
export type CapabilityUpdateInput = z.input<typeof capabilityUpdateSchema>;
export type ExperienceInput = z.input<typeof experienceSchema>;
export type ExperienceUpdateInput = z.input<typeof experienceUpdateSchema>;
export type SiteSettingsUpdateInput = z.input<typeof siteSettingsUpdateSchema>;
export type ContactMessageInput = z.input<typeof contactMessageSchema>;
export type UploadIntentInput = z.infer<typeof uploadIntentSchema>;
