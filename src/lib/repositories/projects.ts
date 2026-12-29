import { Prisma, type PrismaClient, type Project } from '@prisma/client';
import { prisma as defaultPrisma } from '@/lib/db';
import {
  BG3D_PRESETS,
  BG3D_TYPES,
  DEFAULT_BG3D_CONFIG,
  PROJECT_CATEGORIES,
  type Bg3dConfig,
  type Bg3dPreset,
  type Bg3dType,
  type ProjectCategory,
  type ProjectDTO,
  type ProjectFragment,
  type ProjectMetric,
} from '@/lib/types';
import {
  bg3dConfigSchema,
  projectCreateSchema,
  projectFragmentSchema,
  projectMetricSchema,
  projectUpdateSchema,
  type ProjectCreateInput,
  type ProjectUpdateInput,
} from '@/lib/validation/schemas';

export class DuplicateSlugError extends Error {
  constructor(slug: string) {
    super(`A project with slug "${slug}" already exists.`);
    this.name = 'DuplicateSlugError';
  }
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseBg3dConfig(raw: string): Bg3dConfig {
  const parsed = safeJsonParse<unknown>(raw, null);
  const result = bg3dConfigSchema.safeParse(parsed);
  return result.success ? result.data : { ...DEFAULT_BG3D_CONFIG };
}

function parseFragments(raw: string): readonly ProjectFragment[] {
  const parsed = safeJsonParse<unknown>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => projectFragmentSchema.safeParse(item))
    .filter((res): res is { success: true; data: ProjectFragment } => res.success)
    .map((res) => res.data);
}

function parseMetrics(raw: string): readonly ProjectMetric[] {
  const parsed = safeJsonParse<unknown>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => projectMetricSchema.safeParse(item))
    .filter((res): res is { success: true; data: ProjectMetric } => res.success)
    .map((res) => res.data);
}

function parseTechStack(raw: string): readonly string[] {
  const parsed = safeJsonParse<unknown>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function toCategory(value: string): ProjectCategory {
  return (PROJECT_CATEGORIES as readonly string[]).includes(value)
    ? (value as ProjectCategory)
    : 'web';
}

function toBg3dType(value: string): Bg3dType {
  return (BG3D_TYPES as readonly string[]).includes(value)
    ? (value as Bg3dType)
    : 'preset';
}

function toBg3dPreset(value: string): Bg3dPreset {
  return (BG3D_PRESETS as readonly string[]).includes(value)
    ? (value as Bg3dPreset)
    : 'gold-torus';
}

export function mapProjectToDTO(row: Project): ProjectDTO {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    displayDate: row.displayDate,
    sortOrder: row.sortOrder,
    category: toCategory(row.category),
    summary: row.summary,
    caseStudyMd: row.caseStudyMd,
    techStack: parseTechStack(row.techStackJson),
    metrics: parseMetrics(row.metricsJson),
    liveUrl: row.liveUrl,
    repoUrl: row.repoUrl,
    coverUrl: row.coverUrl,
    coverType: row.coverType === 'video' ? 'video' : 'image',
    fragments: parseFragments(row.fragmentsJson),
    bg3dType: toBg3dType(row.bg3dType),
    bg3dModelUrl: row.bg3dModelUrl,
    bg3dPreset: toBg3dPreset(row.bg3dPreset),
    bg3dConfig: parseBg3dConfig(row.bg3dConfigJson),
    featured: row.featured,
    published: row.published,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function createProjectRepo(client: PrismaClient = defaultPrisma) {
  return {
    async listPublicProjects(category?: ProjectCategory): Promise<ProjectDTO[]> {
      const rows = await client.project.findMany({
        where: {
          published: true,
          ...(category ? { category } : {}),
        },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      });
      return rows.map(mapProjectToDTO);
    },

    async listAllProjects(): Promise<ProjectDTO[]> {
      const rows = await client.project.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      });
      return rows.map(mapProjectToDTO);
    },

    async getProjectById(id: string): Promise<ProjectDTO | null> {
      const row = await client.project.findUnique({ where: { id } });
      return row ? mapProjectToDTO(row) : null;
    },

    async getProjectBySlug(
      slug: string,
      includeDrafts = false
    ): Promise<ProjectDTO | null> {
      const row = await client.project.findUnique({ where: { slug } });
      if (!row) return null;
      if (!includeDrafts && !row.published) return null;
      return mapProjectToDTO(row);
    },

    async createProject(input: ProjectCreateInput): Promise<ProjectDTO> {
      const data = projectCreateSchema.parse(input);
      try {
        const created = await client.project.create({
          data: {
            slug: data.slug,
            title: data.title,
            displayDate: data.displayDate,
            sortOrder: data.sortOrder,
            category: data.category,
            summary: data.summary,
            caseStudyMd: data.caseStudyMd,
            techStackJson: JSON.stringify(data.techStack),
            metricsJson: JSON.stringify(data.metrics),
            liveUrl: data.liveUrl,
            repoUrl: data.repoUrl,
            coverUrl: data.coverUrl,
            coverType: data.coverType,
            fragmentsJson: JSON.stringify(data.fragments),
            bg3dType: data.bg3dType,
            bg3dModelUrl: data.bg3dModelUrl,
            bg3dPreset: data.bg3dPreset,
            bg3dConfigJson: JSON.stringify(data.bg3dConfig),
            featured: data.featured,
            published: data.published,
          },
        });
        return mapProjectToDTO(created);
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002'
        ) {
          throw new DuplicateSlugError(data.slug);
        }
        throw err;
      }
    },

    async updateProject(id: string, input: ProjectUpdateInput): Promise<ProjectDTO> {
      const data = projectUpdateSchema.parse(input);
      const patch: Prisma.ProjectUpdateInput = {
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.displayDate !== undefined ? { displayDate: data.displayDate } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.summary !== undefined ? { summary: data.summary } : {}),
        ...(data.caseStudyMd !== undefined ? { caseStudyMd: data.caseStudyMd } : {}),
        ...(data.techStack !== undefined ? { techStackJson: JSON.stringify(data.techStack) } : {}),
        ...(data.metrics !== undefined ? { metricsJson: JSON.stringify(data.metrics) } : {}),
        ...(data.liveUrl !== undefined ? { liveUrl: data.liveUrl } : {}),
        ...(data.repoUrl !== undefined ? { repoUrl: data.repoUrl } : {}),
        ...(data.coverUrl !== undefined ? { coverUrl: data.coverUrl } : {}),
        ...(data.coverType !== undefined ? { coverType: data.coverType } : {}),
        ...(data.fragments !== undefined ? { fragmentsJson: JSON.stringify(data.fragments) } : {}),
        ...(data.bg3dType !== undefined ? { bg3dType: data.bg3dType } : {}),
        ...(data.bg3dModelUrl !== undefined ? { bg3dModelUrl: data.bg3dModelUrl } : {}),
        ...(data.bg3dPreset !== undefined ? { bg3dPreset: data.bg3dPreset } : {}),
        ...(data.bg3dConfig !== undefined ? { bg3dConfigJson: JSON.stringify(data.bg3dConfig) } : {}),
        ...(data.featured !== undefined ? { featured: data.featured } : {}),
        ...(data.published !== undefined ? { published: data.published } : {}),
      };

      try {
        const updated = await client.project.update({
          where: { id },
          data: patch,
        });
        return mapProjectToDTO(updated);
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002' &&
          data.slug
        ) {
          throw new DuplicateSlugError(data.slug);
        }
        throw err;
      }
    },

    async deleteProject(id: string): Promise<void> {
      await client.project.delete({ where: { id } });
    },
  };
}

const defaultRepo = createProjectRepo();

export const listPublicProjects = defaultRepo.listPublicProjects;
export const listAllProjects = defaultRepo.listAllProjects;
export const getProjectById = defaultRepo.getProjectById;
export const getProjectBySlug = defaultRepo.getProjectBySlug;
export const createProject = defaultRepo.createProject;
export const updateProject = defaultRepo.updateProject;
export const deleteProject = defaultRepo.deleteProject;
