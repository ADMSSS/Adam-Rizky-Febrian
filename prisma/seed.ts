import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';
import { DEFAULT_BG3D_CONFIG } from '../src/lib/types';

const SEED_SETTINGS = {
  id: 'default',
  displayName: 'Adam Rizky Febrian',
  footerWordmark: 'adamrizky.',
  availabilityEnabled: true,
  availabilityText: 'Available for Work & Freelance',
  heroLine1: 'Crafting Code,',
  heroLine2: 'Interactive Worlds',
  heroLine3: '& Applied AI',
  aboutBio:
    'I build across web platforms, native Android apps, real-time 3D games, and generative AI visual tools. Every project pairs clean engineering with deliberate visual craft.',
  showreelUrl: '',
  showreelPosterUrl: '',
  ctaHeadline: "LET'S GET TO WORK.",
  ctaSubcopy:
    'Have a product, mobile app, game, or AI visual workflow in mind? Send a brief and let us build it cleanly.',
  ctaBackdropType: 'procedural',
  ctaBackdropUrl: '',
  ctaBackdrop3dConfigJson: JSON.stringify(DEFAULT_BG3D_CONFIG),
  email: 'adamrizkypublik230205@gmail.com',
  githubUrl: 'https://github.com/ADMSSS',
  linkedinUrl: 'https://www.linkedin.com/in/adam-rizky',
  fiverrUrl: '',
  upworkUrl: '',
};

const SEED_PROJECTS = [
  {
    slug: 'aether-commerce-engine',
    title: 'Aether Commerce',
    displayDate: '01 / 2026',
    sortOrder: 1,
    category: 'web',
    summary:
      'Sample full-stack web storefront and real-time inventory dashboard engineered for low-latency checkout flows.',
    caseStudyMd: [
      '## Overview',
      'Sample case study ready to edit in `/admin`. Built to demonstrate structured full-stack engineering across storefront UX, transactional APIs, and responsive state synchronization.',
      '',
      '## Architecture',
      '- Server-rendered catalog with optimistic cart updates and strict schema validation.',
      '- Modular repository abstraction isolating storage and database layers.',
      '- Accessible keyboard navigation and responsive mobile ergonomics.',
      '',
      '## Replace With Your Work',
      'Open `/admin/projects` to swap this sample entry with your live web engineering case study, cover media, fragmented archive gallery, and custom `.glb` 3D background model.',
    ].join('\n'),
    techStackJson: JSON.stringify(['Next.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS']),
    metricsJson: JSON.stringify([
      { label: 'Scope', value: 'Full-Stack Web' },
      { label: 'Status', value: 'Sample Entry' },
    ]),
    liveUrl: '',
    repoUrl: 'https://github.com/ADMSSS',
    coverUrl: '/seed/web-cover.svg',
    coverType: 'image',
    fragmentsJson: JSON.stringify([
      { url: '/seed/web-cover.svg', alt: 'Aether Commerce overview artwork', aspect: 'landscape' },
      { url: '/seed/web-frag-1.svg', alt: 'Aether Commerce telemetry panel', aspect: 'landscape' },
      { url: '/seed/web-frag-2.svg', alt: 'Aether Commerce edge architecture', aspect: 'portrait' },
    ]),
    bg3dType: 'preset',
    bg3dModelUrl: '',
    bg3dPreset: 'neural-lattice',
    bg3dConfigJson: JSON.stringify({ ...DEFAULT_BG3D_CONFIG, scale: 1.05, rotSpeed: 0.4 }),
    featured: true,
    published: true,
  },
  {
    slug: 'kinetic-pulse-android',
    title: 'Kinetic Pulse',
    displayDate: '02 / 2026',
    sortOrder: 2,
    category: 'android',
    summary:
      'Sample native Android application focused on offline-first synchronization, fluid Compose motion, and crisp ergonomics.',
    caseStudyMd: [
      '## Overview',
      'Sample Android case study ready to replace in `/admin`. Demonstrates structured mobile architecture with local persistence and gesture-driven UI.',
      '',
      '## Technical Focus',
      '- Kotlin + Jetpack Compose with unidirectional state management.',
      '- Offline-first Room database caching with deterministic background sync.',
      '- Built for smooth frame pacing across mid-range Android devices.',
    ].join('\n'),
    techStackJson: JSON.stringify(['Kotlin', 'Jetpack Compose', 'Room', 'Coroutines']),
    metricsJson: JSON.stringify([
      { label: 'Platform', value: 'Android' },
      { label: 'Status', value: 'Sample Entry' },
    ]),
    liveUrl: '',
    repoUrl: 'https://github.com/ADMSSS',
    coverUrl: '/seed/android-cover.svg',
    coverType: 'image',
    fragmentsJson: JSON.stringify([
      { url: '/seed/android-cover.svg', alt: 'Kinetic Pulse Android showcase', aspect: 'landscape' },
      { url: '/seed/android-frag-1.svg', alt: 'Kinetic Pulse mobile interface cards', aspect: 'portrait' },
      { url: '/seed/android-frag-2.svg', alt: 'Kinetic Pulse gesture curve study', aspect: 'landscape' },
    ]),
    bg3dType: 'preset',
    bg3dModelUrl: '',
    bg3dPreset: 'obsidian-monolith',
    bg3dConfigJson: JSON.stringify({ ...DEFAULT_BG3D_CONFIG, scale: 1.0, rotSpeed: 0.35 }),
    featured: true,
    published: true,
  },
  {
    slug: 'obsidian-drift-3d',
    title: 'Obsidian Drift',
    displayDate: '03 / 2026',
    sortOrder: 3,
    category: 'game',
    summary:
      'Sample real-time 3D interactive arena exploring custom shaders, responsive physics, and atmospheric lighting.',
    caseStudyMd: [
      '## Overview',
      'Sample Game Dev & 3D showcase ready for your real builds in `/admin`. Highlights real-time rendering pipelines, gameplay loops, and interactive camera work.',
      '',
      '## Highlights',
      '- Custom metallic rim shaders calibrated for obsidian-and-gold contrast.',
      '- Deterministic physics stepping with responsive gamepad and keyboard controls.',
      '- Designed to pair with uploaded `.glb` hero assets inside the Admin 3D Studio.',
    ].join('\n'),
    techStackJson: JSON.stringify(['Unity / WebGL', 'C#', 'GLSL', 'Three.js']),
    metricsJson: JSON.stringify([
      { label: 'Medium', value: '3D Interactive' },
      { label: 'Status', value: 'Sample Entry' },
    ]),
    liveUrl: '',
    repoUrl: 'https://github.com/ADMSSS',
    coverUrl: '/seed/game-cover.svg',
    coverType: 'image',
    fragmentsJson: JSON.stringify([
      { url: '/seed/game-cover.svg', alt: 'Obsidian Drift arena visual', aspect: 'landscape' },
      { url: '/seed/game-frag-1.svg', alt: 'Obsidian Drift orbital geometry', aspect: 'landscape' },
      { url: '/seed/game-frag-2.svg', alt: 'Obsidian Drift shader study', aspect: 'portrait' },
    ]),
    bg3dType: 'preset',
    bg3dModelUrl: '',
    bg3dPreset: 'crystal-polyhedron',
    bg3dConfigJson: JSON.stringify({ ...DEFAULT_BG3D_CONFIG, scale: 1.15, rotSpeed: 0.5 }),
    featured: true,
    published: true,
  },
  {
    slug: 'lumen-ai-synthesis',
    title: 'Lumen Synthesis',
    displayDate: '04 / 2026',
    sortOrder: 4,
    category: 'ai-design',
    summary:
      'Sample applied AI and generative visual direction workflow combining reproducible image pipelines with production UI.',
    caseStudyMd: [
      '## Overview',
      'Sample AI & Visual Design case study ready to update in `/admin`. Covers custom generative image workflows, style consistency, and model integration.',
      '',
      '## Workflow Architecture',
      '- Structured prompt and ControlNet pipeline for cohesive art direction.',
      '- Python inference API wrapped in a clean TypeScript web studio.',
      '- Batch evaluation tools for visual consistency and asset export.',
    ].join('\n'),
    techStackJson: JSON.stringify(['Python', 'PyTorch', 'Diffusion', 'TypeScript']),
    metricsJson: JSON.stringify([
      { label: 'Focus', value: 'AI & Visuals' },
      { label: 'Status', value: 'Sample Entry' },
    ]),
    liveUrl: '',
    repoUrl: 'https://github.com/ADMSSS',
    coverUrl: '/seed/ai-cover.svg',
    coverType: 'image',
    fragmentsJson: JSON.stringify([
      { url: '/seed/ai-cover.svg', alt: 'Lumen Synthesis neural visual graph', aspect: 'landscape' },
      { url: '/seed/ai-frag-1.svg', alt: 'Lumen Synthesis diffusion stage', aspect: 'landscape' },
      { url: '/seed/ai-frag-2.svg', alt: 'Lumen Synthesis style pipeline card', aspect: 'portrait' },
    ]),
    bg3dType: 'preset',
    bg3dModelUrl: '',
    bg3dPreset: 'gold-torus',
    bg3dConfigJson: JSON.stringify({ ...DEFAULT_BG3D_CONFIG, scale: 1.1, rotSpeed: 0.55 }),
    featured: true,
    published: true,
  },
];

const SEED_CAPABILITIES = [
  {
    id: 'cap-web',
    indexLabel: '01/04',
    title: 'WEB & SOFTWARE',
    description:
      'Full-stack web platforms, responsive interfaces, custom APIs, and production databases built for speed and clarity.',
    tagsJson: JSON.stringify(['Next.js', 'TypeScript', 'Node.js', 'SQL / APIs']),
    sortOrder: 1,
  },
  {
    id: 'cap-android',
    indexLabel: '02/04',
    title: 'ANDROID & MOBILE',
    description:
      'Native and cross-platform Android applications engineered for smooth motion, offline resilience, and clean architecture.',
    tagsJson: JSON.stringify(['Kotlin', 'Jetpack Compose', 'Mobile UX', 'Sync']),
    sortOrder: 2,
  },
  {
    id: 'cap-game',
    indexLabel: '03/04',
    title: 'GAME DEV & 3D',
    description:
      'Interactive games, real-time WebGL scenes, shaders, and playable prototypes that turn concepts into tactile worlds.',
    tagsJson: JSON.stringify(['Unity', 'Three.js', 'Shaders', '3D Assets']),
    sortOrder: 3,
  },
  {
    id: 'cap-ai',
    indexLabel: '04/04',
    title: 'AI & VISUAL DESIGN',
    description:
      'Applied machine learning apps, custom automation tools, and art-directed generative AI image pipelines.',
    tagsJson: JSON.stringify(['Python', 'ML Systems', 'AI Image Design', 'Tooling']),
    sortOrder: 4,
  },
];

const SEED_EXPERIENCES = [
  {
    id: 'exp-1',
    period: '2025 - PRESENT',
    role: 'Independent Multidisciplinary Builder (Sample)',
    organization: 'Freelance & Studio Collaborations',
    summary:
      'Delivering full-stack web products, Android builds, interactive 3D experiments, and custom AI visual workflows for clients. Edit this entry in /admin/content.',
    sortOrder: 1,
  },
  {
    id: 'exp-2',
    period: '2024 - 2025',
    role: 'Web & Mobile Engineer (Sample)',
    organization: 'Selected Client Engagements',
    summary:
      'Shipped production web dashboards and companion Android apps with clean API contracts and responsive UI architecture. Edit this entry in /admin/content.',
    sortOrder: 2,
  },
  {
    id: 'exp-3',
    period: '2023 - 2024',
    role: 'Game Dev & Generative AI Creator (Sample)',
    organization: 'Interactive & Creative R&D',
    summary:
      'Prototyped 3D game mechanics, real-time shaders, and custom generative AI image pipelines for digital media concepts. Edit this entry in /admin/content.',
    sortOrder: 3,
  },
];

export async function seedDatabase(client: PrismaClient): Promise<void> {
  await client.siteSettings.upsert({
    where: { id: SEED_SETTINGS.id },
    update: {},
    create: SEED_SETTINGS,
  });

  for (const project of SEED_PROJECTS) {
    await client.project.upsert({
      where: { slug: project.slug },
      update: {},
      create: project,
    });
  }

  for (const cap of SEED_CAPABILITIES) {
    await client.capability.upsert({
      where: { id: cap.id },
      update: {},
      create: cap,
    });
  }

  for (const exp of SEED_EXPERIENCES) {
    await client.experience.upsert({
      where: { id: exp.id },
      update: {},
      create: exp,
    });
  }
}

async function runCli(): Promise<void> {
  const client = new PrismaClient();
  try {
    await seedDatabase(client);
  } finally {
    await client.$disconnect();
  }
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  runCli().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
