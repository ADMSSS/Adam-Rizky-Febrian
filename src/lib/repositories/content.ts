import type { Capability, Experience, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '@/lib/db';
import type { CapabilityDTO, ExperienceDTO } from '@/lib/types';
import {
  capabilitySchema,
  capabilityUpdateSchema,
  experienceSchema,
  experienceUpdateSchema,
  type CapabilityInput,
  type CapabilityUpdateInput,
  type ExperienceInput,
  type ExperienceUpdateInput,
} from '@/lib/validation/schemas';

function parseTags(raw: string): readonly string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

function mapCapability(row: Capability): CapabilityDTO {
  return {
    id: row.id,
    indexLabel: row.indexLabel,
    title: row.title,
    description: row.description,
    tags: parseTags(row.tagsJson),
    sortOrder: row.sortOrder,
  };
}

function mapExperience(row: Experience): ExperienceDTO {
  return {
    id: row.id,
    period: row.period,
    role: row.role,
    organization: row.organization,
    summary: row.summary,
    sortOrder: row.sortOrder,
  };
}

export function createContentRepo(client: PrismaClient = defaultPrisma) {
  return {
    async listCapabilities(): Promise<CapabilityDTO[]> {
      const rows = await client.capability.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      return rows.map(mapCapability);
    },

    async createCapability(input: CapabilityInput): Promise<CapabilityDTO> {
      const data = capabilitySchema.parse(input);
      const created = await client.capability.create({
        data: {
          indexLabel: data.indexLabel,
          title: data.title,
          description: data.description,
          tagsJson: JSON.stringify(data.tags),
          sortOrder: data.sortOrder,
        },
      });
      return mapCapability(created);
    },

    async updateCapability(
      id: string,
      input: CapabilityUpdateInput
    ): Promise<CapabilityDTO> {
      const data = capabilityUpdateSchema.parse(input);
      const updated = await client.capability.update({
        where: { id },
        data: {
          ...(data.indexLabel !== undefined ? { indexLabel: data.indexLabel } : {}),
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.tags !== undefined ? { tagsJson: JSON.stringify(data.tags) } : {}),
          ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        },
      });
      return mapCapability(updated);
    },

    async deleteCapability(id: string): Promise<void> {
      await client.capability.delete({ where: { id } });
    },

    async listExperiences(): Promise<ExperienceDTO[]> {
      const rows = await client.experience.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      return rows.map(mapExperience);
    },

    async createExperience(input: ExperienceInput): Promise<ExperienceDTO> {
      const data = experienceSchema.parse(input);
      const created = await client.experience.create({ data });
      return mapExperience(created);
    },

    async updateExperience(
      id: string,
      input: ExperienceUpdateInput
    ): Promise<ExperienceDTO> {
      const data = experienceUpdateSchema.parse(input);
      const updated = await client.experience.update({
        where: { id },
        data,
      });
      return mapExperience(updated);
    },

    async deleteExperience(id: string): Promise<void> {
      await client.experience.delete({ where: { id } });
    },
  };
}

const defaultRepo = createContentRepo();

export const listCapabilities = defaultRepo.listCapabilities;
export const createCapability = defaultRepo.createCapability;
export const updateCapability = defaultRepo.updateCapability;
export const deleteCapability = defaultRepo.deleteCapability;
export const listExperiences = defaultRepo.listExperiences;
export const createExperience = defaultRepo.createExperience;
export const updateExperience = defaultRepo.updateExperience;
export const deleteExperience = defaultRepo.deleteExperience;
