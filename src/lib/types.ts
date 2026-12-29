export const PROJECT_CATEGORIES = ['web', 'android', 'game', 'ai-design'] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_CATEGORY_LABELS: Readonly<Record<ProjectCategory, string>> = {
  web: 'Web',
  android: 'Android',
  game: 'Game Dev',
  'ai-design': 'AI & Design',
};

export const BG3D_TYPES = ['glb', 'preset', 'none'] as const;
export type Bg3dType = (typeof BG3D_TYPES)[number];

export const BG3D_PRESETS = [
  'gold-torus',
  'obsidian-monolith',
  'neural-lattice',
  'orbital-rings',
  'voxel-cluster',
  'crystal-polyhedron',
] as const;
export type Bg3dPreset = (typeof BG3D_PRESETS)[number];

export const CTA_BACKDROP_TYPES = ['image', 'glb', 'procedural'] as const;
export type CtaBackdropType = (typeof CTA_BACKDROP_TYPES)[number];

export const MESSAGE_STATUSES = ['unread', 'read', 'archived'] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export interface Bg3dConfig {
  readonly scale: number;
  readonly posX: number;
  readonly posY: number;
  readonly posZ: number;
  readonly rotSpeed: number;
  readonly lightIntensity: number;
}

export const DEFAULT_BG3D_CONFIG: Readonly<Bg3dConfig> = {
  scale: 1,
  posX: 0,
  posY: 0,
  posZ: 0,
  rotSpeed: 0.45,
  lightIntensity: 1.4,
};

export interface ProjectFragment {
  readonly url: string;
  readonly alt: string;
  readonly aspect?: 'landscape' | 'portrait' | 'square';
}

export interface ProjectMetric {
  readonly label: string;
  readonly value: string;
}

export interface ProjectDTO {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly displayDate: string;
  readonly sortOrder: number;
  readonly category: ProjectCategory;
  readonly summary: string;
  readonly caseStudyMd: string;
  readonly techStack: readonly string[];
  readonly metrics: readonly ProjectMetric[];
  readonly liveUrl: string;
  readonly repoUrl: string;
  readonly coverUrl: string;
  readonly coverType: 'image' | 'video';
  readonly fragments: readonly ProjectFragment[];
  readonly bg3dType: Bg3dType;
  readonly bg3dModelUrl: string;
  readonly bg3dPreset: Bg3dPreset;
  readonly bg3dConfig: Bg3dConfig;
  readonly featured: boolean;
  readonly published: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CapabilityDTO {
  readonly id: string;
  readonly indexLabel: string;
  readonly title: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly sortOrder: number;
}

export interface ExperienceDTO {
  readonly id: string;
  readonly period: string;
  readonly role: string;
  readonly organization: string;
  readonly summary: string;
  readonly sortOrder: number;
}

export interface SiteSettingsDTO {
  readonly id: string;
  readonly displayName: string;
  readonly footerWordmark: string;
  readonly availabilityEnabled: boolean;
  readonly availabilityText: string;
  readonly heroLine1: string;
  readonly heroLine2: string;
  readonly heroLine3: string;
  readonly aboutBio: string;
  readonly showreelUrl: string;
  readonly showreelPosterUrl: string;
  readonly ctaHeadline: string;
  readonly ctaSubcopy: string;
  readonly ctaBackdropType: CtaBackdropType;
  readonly ctaBackdropUrl: string;
  readonly ctaBackdrop3dConfig: Bg3dConfig;
  readonly email: string;
  readonly githubUrl: string;
  readonly linkedinUrl: string;
  readonly fiverrUrl: string;
  readonly upworkUrl: string;
  readonly updatedAt: string;
}

export interface ContactMessageDTO {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly inquiryType: string;
  readonly message: string;
  readonly status: MessageStatus;
  readonly createdAt: string;
}

export interface ApiResponse<T> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: string;
}
