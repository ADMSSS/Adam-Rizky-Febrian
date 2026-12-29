import type { PrismaClient, SiteSettings } from '@prisma/client';
import { prisma as defaultPrisma } from '@/lib/db';
import {
  CTA_BACKDROP_TYPES,
  DEFAULT_BG3D_CONFIG,
  type Bg3dConfig,
  type CtaBackdropType,
  type SiteSettingsDTO,
} from '@/lib/types';
import {
  bg3dConfigSchema,
  siteSettingsUpdateSchema,
  type SiteSettingsUpdateInput,
} from '@/lib/validation/schemas';

const FALLBACK_SETTINGS: Omit<SiteSettingsDTO, 'updatedAt'> = {
  id: 'default',
  displayName: 'Adam Rizky Febrian',
  footerWordmark: 'adamrizky.',
  availabilityEnabled: true,
  availabilityText: 'Available for Work & Freelance',
  heroLine1: 'Crafting Code,',
  heroLine2: 'Interactive Worlds',
  heroLine3: '& Applied AI',
  aboutBio:
    'I build across web platforms, native Android apps, real-time 3D games, and generative AI visual tools.',
  showreelUrl: '',
  showreelPosterUrl: '',
  ctaHeadline: "LET'S GET TO WORK.",
  ctaSubcopy:
    'Have a product, mobile app, game, or AI visual workflow in mind? Send a brief and let us build it cleanly.',
  ctaBackdropType: 'procedural',
  ctaBackdropUrl: '',
  ctaBackdrop3dConfig: { ...DEFAULT_BG3D_CONFIG },
  email: 'adamrizkypublik230205@gmail.com',
  githubUrl: 'https://github.com/ADMSSS',
  linkedinUrl: 'https://www.linkedin.com/in/adam-rizky',
  fiverrUrl: '',
  upworkUrl: '',
};

function parseConfig(raw: string): Bg3dConfig {
  try {
    const parsed = bg3dConfigSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : { ...DEFAULT_BG3D_CONFIG };
  } catch {
    return { ...DEFAULT_BG3D_CONFIG };
  }
}

function toBackdropType(value: string): CtaBackdropType {
  return (CTA_BACKDROP_TYPES as readonly string[]).includes(value)
    ? (value as CtaBackdropType)
    : 'procedural';
}

function mapSettings(row: SiteSettings): SiteSettingsDTO {
  return {
    id: row.id,
    displayName: row.displayName,
    footerWordmark: row.footerWordmark,
    availabilityEnabled: row.availabilityEnabled,
    availabilityText: row.availabilityText,
    heroLine1: row.heroLine1,
    heroLine2: row.heroLine2,
    heroLine3: row.heroLine3,
    aboutBio: row.aboutBio,
    showreelUrl: row.showreelUrl,
    showreelPosterUrl: row.showreelPosterUrl,
    ctaHeadline: row.ctaHeadline,
    ctaSubcopy: row.ctaSubcopy,
    ctaBackdropType: toBackdropType(row.ctaBackdropType),
    ctaBackdropUrl: row.ctaBackdropUrl,
    ctaBackdrop3dConfig: parseConfig(row.ctaBackdrop3dConfigJson),
    email: row.email,
    githubUrl: row.githubUrl,
    linkedinUrl: row.linkedinUrl,
    fiverrUrl: row.fiverrUrl,
    upworkUrl: row.upworkUrl,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function createSiteSettingsRepo(client: PrismaClient = defaultPrisma) {
  return {
    async getSiteSettings(): Promise<SiteSettingsDTO> {
      const row = await client.siteSettings.findUnique({ where: { id: 'default' } });
      if (!row) {
        return {
          ...FALLBACK_SETTINGS,
          updatedAt: new Date(0).toISOString(),
        };
      }
      return mapSettings(row);
    },

    async updateSiteSettings(
      input: SiteSettingsUpdateInput
    ): Promise<SiteSettingsDTO> {
      const data = siteSettingsUpdateSchema.parse(input);
      const { ctaBackdrop3dConfig, ...rest } = data;
      const patch = {
        ...rest,
        ...(ctaBackdrop3dConfig !== undefined
          ? { ctaBackdrop3dConfigJson: JSON.stringify(ctaBackdrop3dConfig) }
          : {}),
      };

      const existing = await client.siteSettings.findUnique({
        where: { id: 'default' },
      });

      const { ctaBackdrop3dConfig: fallbackConfig, ...fallbackColumns } =
        FALLBACK_SETTINGS;

      const saved = existing
        ? await client.siteSettings.update({
            where: { id: 'default' },
            data: patch,
          })
        : await client.siteSettings.create({
            data: {
              ...fallbackColumns,
              ctaBackdrop3dConfigJson: JSON.stringify(
                ctaBackdrop3dConfig ?? fallbackConfig
              ),
              ...patch,
            },
          });

      return mapSettings(saved);
    },
  };
}

const defaultRepo = createSiteSettingsRepo();

export const getSiteSettings = defaultRepo.getSiteSettings;
export const updateSiteSettings = defaultRepo.updateSiteSettings;
