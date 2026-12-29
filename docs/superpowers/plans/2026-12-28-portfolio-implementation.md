# Adam Rizky Febrian — Multidisciplinary 3D Portfolio & Admin CMS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Adam Rizky Febrian's full-stack multidisciplinary 3D portfolio website and integrated `/admin` CMS unifying the 5 approved references (`jdn`, `patrick`, `nzn`, `dock9`, `adam`) under a strict 4-color obsidian-gold-white-slate design system.

**Architecture:** Single Next.js App Router (TypeScript, Tailwind CSS v4) full-stack application with one persistent `@react-three/fiber` WebGL galaxy stage (`CosmicStage`) across public routes (plus at most one lazy IntersectionObserver-gated inline `<Canvas>` for 3D character CTA / project orbit inspection, capping concurrent contexts at `<= 2`). Data is stored in SQLite via Prisma 6 behind modular repository modules (`src/lib/repositories/*`), and media uploads use a two-step direct-upload contract (`intent → PUT → finalize`) backed by `./data/uploads/` locally and swappable to Supabase Storage / Cloudflare R2 via `STORAGE_DRIVER`.

**Tech Stack:** Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4, Three.js + `@react-three/fiber` v9 + `@react-three/drei` v10, Framer Motion, Lenis, Prisma 6 + SQLite, Zod v3, `jose` (JWT), `bcryptjs`, `react-markdown` + `rehype-sanitize`, Vitest + Testing Library, Playwright.

**Spec:** [2026-12-28-portfolio-design.md](file:///c:/Users/MyBook%20Hype%20AMD/Documents/Latihan/Portofolio/docs/superpowers/specs/2026-12-28-portfolio-design.md)

## Global Constraints

- **Node / OS:** Node `v24.15.0`, npm `11.12.1`, Windows PowerShell 5.1 (use PowerShell-compatible commands; avoid POSIX-only syntax in scripts).
- **Language:** Strictly English (`EN`) across all public UI copy and seeded content.
- **Strict 4-Color Palette:** Obsidian Black (`#050507`, `#0A0A0D`), Champagne Gold (`#C5A059`, specular `#E0BF7A`), Crisp White (`#F5F5F7`, `#FFFFFF`), Cosmic Slate (`#14141A`, `#26262F`, `#8A8A93`). Zero white-page background leaks from reference sites.
- **Identity & Copy Rules:** Display Name `Adam Rizky Febrian`; Footer wordmark `adamrizky.` (gold dot); Email `adamrizkypublik230205@gmail.com`; GitHub `https://github.com/ADMSSS`; LinkedIn `https://www.linkedin.com/in/adam-rizky`; optional `Fiverr`/`Upwork` hidden when empty; **no single narrow job title in Hero**; **no CV PDF download, no Education timeline, no Blog/Writing section, no Testimonials section**.
- **Logo 2 Exact Geometry (`viewBox="0 0 828 900"`, no underline/text):**
  - Right bold leg: `M 414 0 L 828 900 L 704 900 L 354 128 Z`
  - Left slender leg: `M 336 170 L 358 222 L 48 900 L 0 900 Z`
  - Center floating diamond: `M 376 546 L 496 614 L 376 680 L 256 614 Z`
- **Disciplines (4 equal pillars):** `web` (`Web`), `android` (`Android`), `game` (`Game Dev`), `ai-design` (`AI & Design`).
- **WebGL Context Cap:** `<= 2` concurrent contexts (1 persistent `CosmicStage` + at most 1 lazy-mounted inline `<Canvas>` when in viewport); on `/projects/[slug]`, `CosmicStage` stays pure galaxy while the project model renders only in the inspectable showcase.
- **Upload Security & Limits:** Two-step `intent → PUT → finalize`; UUID filenames only; Images `<= 10 MB`, 3D models `<= 25 MB` (single-file `.glb` or embedded-URI-only `.gltf`), Video `<= 80 MB`; stored outside `public/` in `./data/uploads/` and served via `/api/media/[...path]`.
- **Code Hygiene:** Immutable data patterns, focused files (`< 400` lines typical), zero `console.log` in production code, zero hardcoded secrets.

## Review Focus

1. **External-URI `.gltf` or spoofed binary `.glb` uploaded via Admin:** `finalizeUpload` must reject non-`glTF` binary headers and reject `.gltf` JSON referencing external relative `.bin`/texture URIs, deleting temporary files and returning HTTP `400` with guidance to export single-file `.glb`. *(Pinned in Task 4)*
2. **Corrupted or unreachable `.glb` model URL rendered on public pages:** `GlbModelViewer` must catch load/parse failures inside an ErrorBoundary and render a clean procedural obsidian-gold fallback mesh without crashing the canvas or route. *(Pinned in Task 7)*
3. **Path-traversal on `/api/media/[...path]` and unauthenticated `/api/admin/*` access:** Encoded or literal `..` segments must return `400`/`403`, and every admin endpoint must enforce `requireAdminSession()` returning `401` even if proxy/middleware is bypassed. *(Pinned in Tasks 3, 4, 5)*
4. **Malicious HTML/XSS in Case Study Markdown or Contact Form inputs:** `rehype-sanitize` must strip `<script>` / event-handler tags when rendering `caseStudyMd`, and Contact submissions must validate/reject oversized or honeypot-filled payloads cleanly. *(Pinned in Tasks 5, 9)*
5. **Deep-link arrival (`/work`, `/projects/[slug]`), low-power `graphicsQuality === 'off'`, and `prefers-reduced-motion`:** Direct navigation to `/work` or `/projects/[slug]` must never block visitors behind the JDN intro; `graphicsQuality === 'off'` must unmount WebGL cleanly to CSS fallback; reduced motion must disable Lenis and scroll-tilted transforms. *(Pinned in Tasks 6, 7, 11)*

---

## File Structure Map

```text
c:\Users\MyBook Hype AMD\Documents\Latihan\Portofolio\
├── prisma/
│   ├── schema.prisma               # Project, Capability, Experience, SiteSettings, ContactMessage
│   └── seed.ts                     # Idempotent seed for Adam's identity + 4 disciplines
├── public/seed/                    # Clean local SVG cover & fragment artworks for 4 seeded projects
├── data/                           # Gitignored runtime SQLite DB & ./data/uploads/
├── src/
│   ├── proxy.ts                    # Route guard for /admin/* and /api/admin/*
│   ├── app/
│   │   ├── layout.tsx              # Root HTML, fonts (Syne, Plus Jakarta Sans, JetBrains Mono), tokens
│   │   ├── globals.css             # Tailwind v4 + strict 4-color CSS variables
│   │   ├── (public)/
│   │   │   ├── layout.tsx          # PublicShell (SmoothScroll + CosmicStage + AdamSettingsBar + Intro)
│   │   │   ├── page.tsx            # Home Server Component
│   │   │   ├── work/page.tsx       # Fragmented Work Archive Server Component
│   │   │   └── projects/[slug]/page.tsx  # Case Study Server Component
│   │   ├── admin/
│   │   │   ├── login/page.tsx      # Admin Login
│   │   │   ├── layout.tsx          # Auth-guarded Admin shell & sidebar
│   │   │   ├── page.tsx            # Overview & quick metrics
│   │   │   ├── projects/page.tsx   # Projects CRUD + Live 3D Studio
│   │   │   ├── profile/page.tsx    # SiteSettings, Showreel, CTA Portrait/3D, Socials
│   │   │   ├── content/page.tsx    # Capabilities & Experience CRUD
│   │   │   └── messages/page.tsx   # Contact Inbox
│   │   └── api/
│   │       ├── portfolio/route.ts
│   │       ├── projects/route.ts
│   │       ├── projects/[slug]/route.ts
│   │       ├── contact/route.ts
│   │       ├── media/[...path]/route.ts
│   │       └── admin/
│   │           ├── login/route.ts, logout/route.ts, me/route.ts
│   │           ├── projects/route.ts, projects/[id]/route.ts
│   │           ├── settings/route.ts
│   │           ├── capabilities/route.ts, capabilities/[id]/route.ts
│   │           ├── experiences/route.ts, experiences/[id]/route.ts
│   │           ├── messages/route.ts, messages/[id]/route.ts
│   │           └── uploads/{intent,finalize}/route.ts & uploads/local/[token]/route.ts
│   ├── lib/
│   │   ├── db.ts                   # PrismaClient singleton
│   │   ├── types.ts                # Shared domain DTOs & parsed JSON shapes
│   │   ├── validation/schemas.ts   # Zod v3 schemas for all inputs
│   │   ├── security/rate-limit.ts  # Sliding-window rate limiter
│   │   ├── auth/session.ts         # Credentials check + jose JWT cookie helpers
│   │   ├── mail/notify.ts          # Optional Resend/SMTP contact notification
│   │   ├── storage/                # types.ts, validators.ts, local-driver.ts, index.ts
│   │   ├── repositories/           # projects.ts, content.ts, site-settings.ts, messages.ts
│   │   ├── store/portfolio-store.ts # Client UI, audio, 3D quality & hover state
│   │   ├── audio/synth.ts          # Procedural Web Audio synthesizer
│   │   └── three/logo-geometry.ts  # Exact Logo 2 SVG paths & THREE.Shape builder
│   └── components/
│       ├── brand/BrandMark.tsx     # Reusable 2D SVG Logo 2 mark
│       ├── providers/SmoothScrollProvider.tsx
│       ├── three/                  # CosmicStage, GalaxyField, ProceduralBackdrop, GlbModelViewer, Inline3DCanvas
│       ├── intro/JdnIntroPortal.tsx
│       ├── nav/AdamSettingsBar.tsx
│       ├── home/                   # HeroSection, ShowreelSection, ProjectsListSection, CapabilitiesSection, ExperienceSection, LetsGetToWorkSection
│       ├── layout/PatrickFooter.tsx
│       ├── work/WorkArchiveClient.tsx
│       ├── projects/ProjectDetailClient.tsx
│       └── admin/                  # AdminSidebar, UploadDropzone, Live3DStudio, ProjectFormModal
└── tests/                          # Vitest unit/integration tests + Playwright E2E
```

---

### Task 1: Project Scaffolding, Strict 4-Color Tokens, Prisma SQLite Schema & Seed

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.gitignore`, `.env.example`, `.env.local`
- Create: `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/db.ts`, `src/lib/types.ts`
- Create: `src/app/globals.css`, `src/app/layout.tsx`, `public/seed/*.svg` (4 project covers + 8 fragment artworks)
- Test: `tests/db/seed.test.ts`

**Interfaces:**
- Consumes: Design spec Sections 3, 7, 8.
- Produces:
  - `prisma` singleton in `src/lib/db.ts`
  - Shared immutable domain types in `src/lib/types.ts`: `ProjectCategory` (`'web' | 'android' | 'game' | 'ai-design'`), `Bg3dType` (`'glb' | 'preset' | 'none'`), `Bg3dPreset` (`'gold-torus' | 'obsidian-monolith' | 'neural-lattice' | 'orbital-rings' | 'voxel-cluster' | 'crystal-polyhedron'`), `Bg3dConfig`, `ProjectFragment`, `ProjectMetric`, `ProjectDTO`, `CapabilityDTO`, `ExperienceDTO`, `SiteSettingsDTO`, `ContactMessageDTO`
  - `seedDatabase(client: PrismaClient): Promise<void>` in `prisma/seed.ts`

- [ ] **Step 1: Initialize Git repository and scaffold Next.js 16 + TypeScript + Tailwind v4 + Prisma 6 + Three/R3F + Vitest**

Run `git init` and create `package.json` pinning compatible versions: `next@^16.5.3`, `react@^19.3.1`, `react-dom@^19.3.1`, `three@^0.188.0`, `@types/three`, `@react-three/fiber@^9.8.2`, `@react-three/drei@^10.7.9`, `framer-motion@^15.0.3`, `lenis@^1.3.32`, `lucide-react`, `prisma@^6.19.3`, `@prisma/client@^6.19.3`, `zod@^3.24.4`, `jose@^6.3.1`, `bcryptjs@^3.0.2`, `@types/bcryptjs`, `react-markdown`, `rehype-sanitize`, `tailwindcss@^4`, `@tailwindcss/postcss@^4`, `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `tsx`. Configure `next.config.ts` with `images: { unoptimized: true }` so local `/seed/*.svg` and dynamic `/api/media/*` assets render identically in dev and production. Configure scripts: `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `db:push`, `db:seed`. Add `.gitignore` (ignoring `node_modules`, `.next`, `.env.local`, `data/`, `*.db*`, `playwright-report`, `test-results`). Create `.env.example` and `.env.local` with local SQLite `DATABASE_URL="file:../data/portfolio.db"`, `STORAGE_DRIVER="local"`, `ADMIN_EMAIL="adamrizkypublik230205@gmail.com"`, `ADMIN_PASSWORD` (dev default clearly documented), `ADMIN_SESSION_SECRET`, and commented optional `RESEND_API_KEY` / Supabase/R2 vars.

- [ ] **Step 2: Write `prisma/schema.prisma`, `src/lib/db.ts`, `src/lib/types.ts`, and `src/app/globals.css` + `src/app/layout.tsx`**

Define the exact 5 models from Spec Section 7 (`Project`, `Capability`, `Experience`, `SiteSettings`, `ContactMessage`) in `prisma/schema.prisma`. Configure strict 4-color CSS variables in `src/app/globals.css` (`--color-obsidian: #050507`, `--color-obsidian-base: #0A0A0D`, `--color-gold: #C5A059`, `--color-gold-bright: #E0BF7A`, `--color-white: #F5F5F7`, `--color-white-pure: #FFFFFF`, `--color-slate-surface: #14141A`, `--color-slate-border: #26262F`, `--color-slate-muted: #8A8A93`) and load `Syne`, `Plus_Jakarta_Sans`, and `JetBrains_Mono` via `next/font/google` in `src/app/layout.tsx`.

- [ ] **Step 3: Write the failing test `tests/db/seed.test.ts`**

```ts
describe('seedDatabase', () => {
  it('seeds Adam identity, 4 disciplines, 4 capabilities, 3 experiences idempotently', async () => {
    await seedDatabase(testPrisma);
    await seedDatabase(testPrisma); // idempotent re-run
    const settings = await testPrisma.siteSettings.findUnique({ where: { id: 'default' } });
    expect(settings?.displayName).toBe('Adam Rizky Febrian');
    expect(settings?.footerWordmark).toBe('adamrizky.');
    expect(settings?.email).toBe('adamrizkypublik230205@gmail.com');
    expect(settings?.githubUrl).toBe('https://github.com/ADMSSS');
    expect(settings?.linkedinUrl).toBe('https://www.linkedin.com/in/adam-rizky');
    expect(settings?.fiverrUrl).toBe('');
    expect(settings?.upworkUrl).toBe('');

    const projects = await testPrisma.project.findMany();
    expect(projects).toHaveLength(4);
    expect(new Set(projects.map((p) => p.category))).toEqual(
      new Set(['web', 'android', 'game', 'ai-design'])
    );
    expect(await testPrisma.capability.count()).toBe(4);
    expect(await testPrisma.experience.count()).toBe(3);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npx vitest run tests/db/seed.test.ts`
Expected: FAIL (`seedDatabase` not yet implemented).

- [ ] **Step 5: Create bespoke dark-gold SVG seed artworks (`public/seed/*.svg`) and implement `seedDatabase` in `prisma/seed.ts`**

Create crisp obsidian-gold-white architectural SVG covers and fragment thumbnails under `public/seed/` for the 4 seeded projects (one each for `web`, `android`, `game`, `ai-design`), each assigned a distinct procedural 3D preset (`neural-lattice`, `obsidian-monolith`, `crystal-polyhedron`, `gold-torus`), realistic tech stacks, metrics, and Markdown case studies. Implement `seedDatabase(client)` using `upsert` so repeated runs are idempotent. Run `npx prisma db push` and `npm run db:seed`.

- [ ] **Step 6: Run test and typecheck to verify pass**

Run: `npx vitest run tests/db/seed.test.ts; npm run typecheck`
Expected: PASS (all assertions green, zero TS errors).

- [ ] **Step 7: Commit**

```powershell
git add -A; git commit -m "chore: scaffold Next.js app, 4-color tokens, Prisma SQLite schema, and seed data"
```

---

### Task 2: Zod Validation Schemas, Modular Repositories & Rate Limiter

**Files:**
- Create: `src/lib/validation/schemas.ts`
- Create: `src/lib/security/rate-limit.ts`
- Create: `src/lib/repositories/projects.ts`
- Create: `src/lib/repositories/content.ts`
- Create: `src/lib/repositories/site-settings.ts`
- Create: `src/lib/repositories/messages.ts`
- Test: `tests/lib/validation.test.ts`, `tests/lib/rate-limit.test.ts`, `tests/lib/repositories.test.ts`

**Interfaces:**
- Consumes: `src/lib/db.ts`, `src/lib/types.ts`.
- Produces:
  - Schemas in `src/lib/validation/schemas.ts`: `bg3dConfigSchema`, `projectCreateSchema`, `projectUpdateSchema`, `capabilitySchema`, `experienceSchema`, `siteSettingsUpdateSchema`, `contactMessageSchema`, `uploadIntentSchema`, `uploadFinalizeSchema`
  - `createRateLimiter(opts: { windowMs: number; maxRequests: number }): { check(key: string): { allowed: boolean; remaining: number; resetAt: number } }` in `src/lib/security/rate-limit.ts`
  - Repository factories/functions returning clean immutable DTOs (never raw JSON strings):
    - `listPublicProjects(category?: ProjectCategory): Promise<ProjectDTO[]>`
    - `listAllProjects(): Promise<ProjectDTO[]>`
    - `getProjectById(id: string): Promise<ProjectDTO | null>`
    - `getProjectBySlug(slug: string, includeDrafts?: boolean): Promise<ProjectDTO | null>`
    - `DuplicateSlugError` error class in `src/lib/repositories/projects.ts`
    - `createProject(input: ProjectCreateInput): Promise<ProjectDTO>`
    - `updateProject(id: string, input: ProjectUpdateInput): Promise<ProjectDTO>`
    - `deleteProject(id: string): Promise<void>`
    - `getSiteSettings(): Promise<SiteSettingsDTO>`, `updateSiteSettings(input: SiteSettingsUpdateInput): Promise<SiteSettingsDTO>`
    - `listCapabilities()`, `createCapability()`, `updateCapability()`, `deleteCapability()`
    - `listExperiences()`, `createExperience()`, `updateExperience()`, `deleteExperience()`
    - `listMessages(status?)`, `createMessage()`, `updateMessageStatus(id, status)`, `deleteMessage(id)`

- [ ] **Step 1: Write failing unit & repository tests**

Write `tests/lib/validation.test.ts` asserting: valid/invalid slugs, category enum enforcement (`web | android | game | ai-design`), `bg3dConfig` bounds (`scale` 0.1–5.0, `posX/Y/Z` -3..3, `rotSpeed` 0..3, `lightIntensity` 0..3), and contact message length/email checks. Write `tests/lib/rate-limit.test.ts` asserting sliding-window allow/block/reset. Write `tests/lib/repositories.test.ts` against a temp SQLite DB asserting: draft projects are hidden from `listPublicProjects` and `getProjectBySlug(slug, false)`, duplicate slug raises a clean typed conflict error (`DuplicateSlugError`), and JSON fields serialize/deserialize cleanly as immutable arrays/objects.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/lib/validation.test.ts tests/lib/rate-limit.test.ts tests/lib/repositories.test.ts`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement validation schemas, rate limiter, and repositories**

Implement all schemas in `src/lib/validation/schemas.ts`, in-memory sliding-window limiter in `src/lib/security/rate-limit.ts`, and pure Prisma repository functions in `src/lib/repositories/*.ts` with safe JSON parsers that return defaults on malformed rows instead of crashing.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/lib/validation.test.ts tests/lib/rate-limit.test.ts tests/lib/repositories.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/validation src/lib/security src/lib/repositories tests/lib
git commit -m "feat: add Zod schemas, sliding-window rate limiter, and modular repositories"
```

---

### Task 3: Admin Authentication (Signed JWT Cookie + Bcrypt) & Route Guards

**Files:**
- Create: `src/lib/auth/session.ts`
- Create: `src/proxy.ts`
- Create: `src/app/api/admin/login/route.ts`
- Create: `src/app/api/admin/logout/route.ts`
- Create: `src/app/api/admin/me/route.ts`
- Test: `tests/lib/auth.test.ts`

**Interfaces:**
- Consumes: `src/lib/security/rate-limit.ts`, `src/lib/validation/schemas.ts`, env vars (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, optional dev `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`).
- Produces:
  - `ADMIN_COOKIE_NAME` (`'portfolio_admin_session'`)
  - `verifyAdminCredentials(email: string, password: string): Promise<boolean>`
  - `signSessionToken(email: string): Promise<string>`
  - `verifySessionToken(token: string): Promise<{ email: string } | null>`
  - `getAdminSession(): Promise<{ email: string } | null>`
  - `requireAdminSession(): Promise<{ email: string }>` & `UnauthorizedError` class (thrown when unauthenticated)

- [ ] **Step 1: Write failing auth & guard tests (`tests/lib/auth.test.ts`)**

Test assertions:
1. `verifyAdminCredentials` validates against bcrypt `ADMIN_PASSWORD_HASH` (and dev `ADMIN_PASSWORD` fallback only when hash unset in non-production), rejecting wrong email/password with constant-time behavior.
2. `signSessionToken` → `verifySessionToken` round-trips valid email; tampered signature or expired token returns `null`.
3. `POST /api/admin/login` returns `200` with `HttpOnly; SameSite=Lax` cookie on valid credentials, `401` on bad credentials, and `429` after exceeding 10 attempts in 15 minutes.
4. `GET /api/admin/me` returns `401` when unauthenticated.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/lib/auth.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/auth/session.ts`, `src/proxy.ts`, and auth API routes**

Use `jose` (`HS256`, 7-day expiry) and `bcryptjs`. In `src/proxy.ts`, intercept `/admin/:path*` (excluding `/admin/login`) to redirect unauthenticated requests to `/admin/login`, and intercept `/api/admin/:path*` (excluding `/api/admin/login`) to return `401 JSON`. Always enforce `requireAdminSession()` inside server routes too (defense-in-depth).

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/lib/auth.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/auth src/proxy.ts src/app/api/admin/login src/app/api/admin/logout src/app/api/admin/me tests/lib/auth.test.ts
git commit -m "feat: add signed JWT admin authentication, login rate limiting, and route proxy guard"
```

---

### Task 4: Two-Step Storage Provider (`intent → PUT → finalize`), 3D/Media Validation & Safe Streaming Route

**Files:**
- Create: `src/lib/storage/types.ts`
- Create: `src/lib/storage/validators.ts`
- Create: `src/lib/storage/local-driver.ts`
- Create: `src/lib/storage/index.ts`
- Create: `src/app/api/admin/uploads/intent/route.ts`
- Create: `src/app/api/admin/uploads/local/[token]/route.ts`
- Create: `src/app/api/admin/uploads/finalize/route.ts`
- Create: `src/app/api/media/[...path]/route.ts`
- Test: `tests/lib/storage.test.ts`

**Interfaces:**
- Consumes: `src/lib/auth/session.ts`, `src/lib/validation/schemas.ts`.
- Produces:
  - `UploadKind = 'image' | 'model3d' | 'video'`
  - `StorageProvider` interface: `createUploadIntent(req)`, `finalizeUpload(uploadId)`, `deleteAsset(storageKey)`
  - `getStorageProvider(): StorageProvider` in `src/lib/storage/index.ts`
  - `validateUploadedBuffer(kind: UploadKind, ext: string, buffer: Buffer): { ok: true; mimeType: string } | { ok: false; error: string }` in `src/lib/storage/validators.ts`
  - `resolveSafeMediaPath(rootDir: string, segments: string[]): string | null` in `src/lib/storage/local-driver.ts`

- [ ] **Step 1: Write failing tests covering Review Focus #1 & #3 (`tests/lib/storage.test.ts`)**

Test assertions:
1. Valid binary `.glb` starting with magic bytes `0x67 0x6C 0x54 0x46` (`glTF`) passes `validateUploadedBuffer('model3d', '.glb', buf)`.
2. Spoofed `.glb` with random/HTML bytes fails with clear error.
3. Self-contained `.gltf` JSON with `data:application/octet-stream;base64,...` buffer URI passes; `.gltf` referencing external relative URI (`"uri": "scene.bin"` or `"../secret.png"`) is rejected with HTTP `400` guidance to export single-file `.glb`.
4. Oversized declarations (`> 10 MB` image, `> 25 MB` 3D, `> 80 MB` video) rejected at intent step.
5. `resolveSafeMediaPath` rejects `['..', '.env']`, `['projects', '..%2F..%2Fsecret']`, and absolute Windows paths (`C:\Windows`), returning `null`; valid `['models', '<uuid>.glb']` resolves cleanly inside `./data/uploads`.
6. Full two-step local flow (`intent → PUT → finalize`) writes UUID-named file, cleans temp file on failure, and `GET /api/media/[...path]` serves full file (`200`) and byte-range video requests (`206 Partial Content` with `Content-Range` & `Accept-Ranges: bytes`).

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/lib/storage.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement storage validators, local driver, factory, upload endpoints, and streaming media handler**

Use HMAC-signed short-lived upload tokens (`jose` or `node:crypto` HMAC using `ADMIN_SESSION_SECRET`) encoding `{ uploadId, kind, ext, folder, maxBytes, exp }` so `PUT /api/admin/uploads/local/[token]` streams directly to `./data/uploads/tmp/<uploadId>.part` enforcing byte cap, and `POST /api/admin/uploads/finalize` verifies signatures/magic bytes, atomically moves to `./data/uploads/<folder>/<uuid><ext>`, and returns `{ url: '/api/media/<folder>/<uuid><ext>', storageKey }`. Delete temp file on any validation error. Document `STORAGE_DRIVER=s3|supabase` adapter interface clearly in `src/lib/storage/index.ts`.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/lib/storage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/storage src/app/api/admin/uploads src/app/api/media tests/lib/storage.test.ts
git commit -m "feat: add two-step StorageProvider, GLB/GLTF validator, and safe Range-enabled media route"
```

---

### Task 5: Public & Admin REST API Routes + Contact Inbox & Optional Email Forwarding

**Files:**
- Create: `src/lib/mail/notify.ts`
- Create: `src/app/api/portfolio/route.ts`, `src/app/api/projects/route.ts`, `src/app/api/projects/[slug]/route.ts`, `src/app/api/contact/route.ts`
- Create: `src/app/api/admin/projects/route.ts`, `src/app/api/admin/projects/[id]/route.ts`
- Create: `src/app/api/admin/settings/route.ts`
- Create: `src/app/api/admin/capabilities/route.ts`, `src/app/api/admin/capabilities/[id]/route.ts`
- Create: `src/app/api/admin/experiences/route.ts`, `src/app/api/admin/experiences/[id]/route.ts`
- Create: `src/app/api/admin/messages/route.ts`, `src/app/api/admin/messages/[id]/route.ts`
- Test: `tests/api/routes.test.ts`

**Interfaces:**
- Consumes: `src/lib/repositories/*`, `src/lib/auth/session.ts`, `src/lib/security/rate-limit.ts`, `src/lib/validation/schemas.ts`.
- Produces: Standard `{ success: boolean; data?: T; error?: string }` JSON responses across all public and `/api/admin/*` endpoints.

- [ ] **Step 1: Write failing API integration tests (`tests/api/routes.test.ts`)**

Test assertions:
1. `GET /api/portfolio` returns `{ settings, projects, capabilities, experiences }` excluding draft projects.
2. `POST /api/contact` saves valid submission into `ContactMessage` (`201`), silently accepts without storing when honeypot `website` field is filled (`200`), returns `400` on invalid email/empty message, and returns `429` after 5 requests per 15 min per IP.
3. Every `/api/admin/*` mutation and read route returns `401` without valid session cookie.
4. Authenticated admin can create, update, publish/unpublish, and delete a project, update `SiteSettings` (including `fiverrUrl`/`upworkUrl`), CRUD capabilities & experiences, and mark/archive/delete contact messages.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/api/routes.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/mail/notify.ts` and all public + admin API routes**

In `src/lib/mail/notify.ts`, send optional notification via Resend REST API (`fetch('https://api.resend.com/emails', ...)`) ONLY when `RESEND_API_KEY` and `CONTACT_NOTIFY_TO` are set; fail softly (never block saving to SQLite Inbox if email provider errors). Wrap all routes with Zod parsing, `requireAdminSession()`, and clean HTTP status mapping (`400`, `401`, `404`, `409`, `429`, `500`).

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/api/routes.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/mail src/app/api tests/api/routes.test.ts
git commit -m "feat: add public portfolio, contact, and authenticated admin CRUD API routes"
```

---

### Task 6: Global Client Store, Web Audio Synthesizer, Exact Logo 2 Geometry & Smooth Scroll Provider

**Files:**
- Create: `src/lib/store/portfolio-store.ts`
- Create: `src/lib/audio/synth.ts`
- Create: `src/lib/three/logo-geometry.ts`
- Create: `src/components/brand/BrandMark.tsx`
- Create: `src/components/providers/SmoothScrollProvider.tsx`
- Test: `tests/lib/logo-and-store.test.ts`

**Interfaces:**
- Consumes: `src/lib/types.ts`, Logo 2 exact coordinates from Global Constraints.
- Produces:
  - `PortfolioProvider` & `usePortfolioStore()` in `src/lib/store/portfolio-store.ts` exposing `{ portalEntered, enterPortal, replayIntro, settingsOpen, setSettingsOpen, audioEnabled, toggleAudio, graphicsQuality, setGraphicsQuality, motionMode, setMotionMode, effectiveReducedMotion, hoveredProject, setHoveredProject, shouldShowIntro(pathname) }`
  - `soundEngine` in `src/lib/audio/synth.ts`: `{ setEnabled(on: boolean), playHover(), playClick(), playPortalEnter() }`
  - `LOGO_A_VIEWBOX`, `LOGO_A_PATHS` (`{ rightLeg, leftLeg, diamond }`), `createLogoAThreeShapes(): { rightLeg: THREE.Shape; leftLeg: THREE.Shape; diamond: THREE.Shape }` in `src/lib/three/logo-geometry.ts`
  - `<BrandMark className?: string />` in `src/components/brand/BrandMark.tsx`
  - `<SmoothScrollProvider>{children}</SmoothScrollProvider>` in `src/components/providers/SmoothScrollProvider.tsx`

- [ ] **Step 1: Write failing tests (`tests/lib/logo-and-store.test.ts`)**

Test assertions:
1. `createLogoAThreeShapes()` returns 3 distinct closed `THREE.Shape` polygons (`rightLeg`, `leftLeg`, `diamond`) centered around `(0, 0)` with symmetric outer apex `x = 0` and non-zero area matching Logo 2's proportions.
2. `shouldShowIntro('/')` is `true` before entering (when `sessionStorage` unset) and `false` after `enterPortal()`; `shouldShowIntro('/work')` and `shouldShowIntro('/projects/demo')` ALWAYS return `false` (Review Focus #5).
3. `replayIntro()` resets `portalEntered` to `false`.
4. `graphicsQuality` and `motionMode` persist cleanly to `localStorage` and default `audioEnabled` to `false`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/lib/logo-and-store.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `logo-geometry.ts`, `BrandMark.tsx`, `synth.ts`, `portfolio-store.ts`, and `SmoothScrollProvider.tsx`**

Convert Logo 2's `viewBox="0 0 828 900"` vertices into centered Y-up Three.js coordinates (`nx = (x - 414) / 450`, `ny = (450 - y) / 450`). Implement `soundEngine` using Web Audio API (`OscillatorNode` + `GainNode` gentle envelopes; silent no-op if SSR or `AudioContext` unsupported). In `SmoothScrollProvider`, initialize `Lenis` on public routes only when `!effectiveReducedMotion`.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/lib/logo-and-store.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/store src/lib/audio src/lib/three src/components/brand src/components/providers tests/lib/logo-and-store.test.ts
git commit -m "feat: add Logo 2 3D geometry, Web Audio synth, smooth scroll, and portfolio client store"
```

---

### Task 7: Persistent 3D Cosmic Canvas (`CosmicStage`), JDN 3D `A` Intro Portal & Adam Settings Bar

**Files:**
- Create: `src/components/three/GalaxyField.tsx`
- Create: `src/components/three/ProceduralBackdrop.tsx`
- Create: `src/components/three/GlbModelViewer.tsx`
- Create: `src/components/three/LogoA3D.tsx`
- Create: `src/components/three/CosmicStage.tsx`
- Create: `src/components/three/Inline3DCanvas.tsx`
- Create: `src/components/intro/JdnIntroPortal.tsx`
- Create: `src/components/nav/AdamSettingsBar.tsx`
- Test: `tests/components/intro-and-nav.test.tsx`

**Interfaces:**
- Consumes: `src/lib/store/portfolio-store.ts`, `src/lib/audio/synth.ts`, `src/lib/three/logo-geometry.ts`, `SiteSettingsDTO`, `ProjectDTO`.
- Produces:
  - `<CosmicStage pathname={string} />` (1 persistent WebGL canvas; renders pure obsidian-gold galaxy on `/projects/[slug]`, JDN 3D `A` logo when intro active, and hovered project's 3D backdrop on `/` and `/work`; unmounts WebGL cleanly when `graphicsQuality === 'off'`)
  - `<Inline3DCanvas modelUrl={string | null} preset={Bg3dPreset} config={Bg3dConfig} orbitEnabled?: boolean />` (IntersectionObserver-gated single inline `<Canvas>` with ErrorBoundary fallback for Review Focus #2)
  - `<JdnIntroPortal settings={SiteSettingsDTO} />`
  - `<AdamSettingsBar />`

- [ ] **Step 1: Write failing component tests (`tests/components/intro-and-nav.test.tsx`)**

Test assertions (with `@react-three/fiber` mocked cleanly in jsdom):
1. `JdnIntroPortal` renders on `/` when `!portalEntered`, reveals Email/GitHub/LinkedIn links (and hides empty Fiverr/Upwork; shows them when present) when hover state activates, and calls `enterPortal()` on click or pressing `Enter` on the accessible portal trigger.
2. `JdnIntroPortal` renders `null` on `/work` and `/projects/sample` (deep-link bypass, Review Focus #5).
3. `AdamSettingsBar` opens numbered navigation (`01 Home`, `02 Work`, `03 Capabilities`, `04 Experience`, `05 Contact`), toggles Audio, cycles 3D Graphics (`high`/`balanced`/`off`), toggles Reduce Motion, and triggers `replayIntro()`.
4. `CosmicStage` renders CSS cosmic fallback container (`data-testid="cosmic-css-fallback"`) with zero `<Canvas>` mounted when `graphicsQuality === 'off'`.
5. `GlbModelViewer` inside its ErrorBoundary catches a thrown loader error and renders the procedural fallback node instead of throwing (Review Focus #2).

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/components/intro-and-nav.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement 3D stage modules, JDN Intro Portal, and Adam Settings Bar**

Build:
- `LogoA3D.tsx`: Extrudes `createLogoAThreeShapes()` (`depth: 0.16`, crisp bevels) in brushed champagne-gold PBR material (`color: '#C5A059'`, `metalness: 0.85`, `roughness: 0.24`), animates floating central diamond and intensifies emissive rim on hover; fires `onHoverChange` and `onEnter` on pointer interactions.
- `GalaxyField.tsx`: Deep `#050507` starfield, drifting low-poly obsidian shards, fine gold-tinted constellation lines, pointer parallax, and smooth camera forward glide on portal entry; adapts particle/shard budgets between `high` and `balanced`.
- `ProceduralBackdrop.tsx`: Implements all 6 presets (`gold-torus`, `obsidian-monolith`, `neural-lattice`, `orbital-rings`, `voxel-cluster`, `crystal-polyhedron`) strictly in obsidian, `#C5A059` gold, and `#F5F5F7` white.
- `GlbModelViewer.tsx`: Lazy loads `.glb`/`.gltf` via `useGLTF` (Draco enabled), normalizes bounding box to unit radius before applying `Bg3dConfig` (`scale`, `posX/Y/Z`, `rotSpeed`, `lightIntensity`), wrapped in a React ErrorBoundary that gracefully falls back to `obsidian-monolith`.
- `JdnIntroPortal.tsx`: Interactive accessible overlay synchronized with `LogoA3D` hover state, revealing monochrome social icons (matching `jdn.mp4`) and subtle `CLICK TO ENTER` hint.
- `AdamSettingsBar.tsx`: Centered dark-glass floating pill (`[Home | Audio | Menu =]`) expanding the numbered overlay menu & settings controls.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/components/intro-and-nav.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/three src/components/intro src/components/nav tests/components/intro-and-nav.test.tsx
git commit -m "feat: add persistent 3D CosmicStage, clickable 3D Logo 2 JDN intro, and Adam Settings bar"
```

---

### Task 8: Home Page (`/`) — All 7 Sections & Public Layout Shell

**Files:**
- Create: `src/components/layout/PublicShell.tsx`
- Create: `src/components/layout/PatrickFooter.tsx`
- Create: `src/components/home/HeroSection.tsx`
- Create: `src/components/home/ShowreelSection.tsx`
- Create: `src/components/home/ProjectsListSection.tsx`
- Create: `src/components/home/CapabilitiesSection.tsx`
- Create: `src/components/home/ExperienceSection.tsx`
- Create: `src/components/home/LetsGetToWorkSection.tsx`
- Create: `src/app/(public)/layout.tsx`, `src/app/(public)/page.tsx`
- Test: `tests/components/home-sections.test.tsx`

**Interfaces:**
- Consumes: `src/lib/repositories/*`, `src/lib/store/portfolio-store.ts`, `CosmicStage`, `Inline3DCanvas`, `JdnIntroPortal`, `AdamSettingsBar`.
- Produces: Complete `/` Home route rendering live SQLite data (`export const dynamic = 'force-dynamic'`).

- [ ] **Step 1: Write failing component tests (`tests/components/home-sections.test.tsx`)**

Test assertions:
1. `HeroSection` renders `Adam Rizky Febrian`, availability badge when enabled, 3-line headline (without narrow job title), and zero CV download buttons.
2. `ProjectsListSection` filters rows accurately by `All`, `Web`, `Android`, `Game Dev`, `AI & Design`; hovering a row displays its preview & calls `setHoveredProject(project)`; clearing hover calls `setHoveredProject(null)`.
3. `CapabilitiesSection` renders all 4 numbered DOCK9 cards (`01/04`–`04/04`).
4. `ExperienceSection` renders work engagements with no education section or CV link.
5. `LetsGetToWorkSection` submits valid form payload to `POST /api/contact`, shows confirmation state, and shows validation error on bad input.
6. `PatrickFooter` renders giant `adamrizky.` wordmark, hides Fiverr/Upwork links when empty, and renders them when URLs are provided.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/components/home-sections.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement all Home sections, `PatrickFooter`, `PublicShell`, and `(public)/layout.tsx` + `page.tsx`**

Implement each section strictly within the 4-color palette:
- `HeroSection`: Staggered Patrick 3-line kinetic headline with subtle hover displacement, pulsing `#C5A059` availability pill, concise intro bio, gold CTA (`Let's Get to Work`) + `Explore Work ->`.
- `ShowreelSection`: Adam-style framed `16:9` player with IntersectionObserver play/pause, custom minimal play/mute/fullscreen overlay, and refined kinetic canvas fallback when `showreelUrl` is empty.
- `ProjectsListSection`: Patrick hairline rows dimmed (`#8A8A93`) at rest, brightening to `#FFFFFF`/`#C5A059` on hover with NZN left date + center floating preview + right title + 3D background sync via `setHoveredProject`.
- `CapabilitiesSection`: DOCK9 `END-TO-END, OR ANYWHERE IN BETWEEN.` headline + Framer Motion scroll-linked fanned card deck (`01/04`–`04/04`), falling back to flat horizontal scroll on mobile or reduced motion.
- `ExperienceSection`: Minimal gold-accented vertical timeline.
- `LetsGetToWorkSection`: DOCK9 atmospheric CTA with configurable Portrait photo / lazy `Inline3DCanvas` 3D character `.glb` / procedural guardian backdrop + dark-glass Contact Form with hidden honeypot field.
- `PatrickFooter`: 3 clean columns (`Website`, `Socials`, `Freelance`), full-width `adamrizky.` wordmark, copyright, and discreet `/admin` link.

- [ ] **Step 4: Run test and typecheck to verify pass**

Run: `npx vitest run tests/components/home-sections.test.tsx; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/layout src/components/home src/app/\(public\) tests/components/home-sections.test.tsx
git commit -m "feat: implement Home page sections combining Patrick, NZN, DOCK9, Adam, and JDN references"
```

---

### Task 9: Fragmented Work Archive (`/work`) & Project Case Study Page (`/projects/[slug]`)

**Files:**
- Create: `src/components/work/WorkArchiveClient.tsx`
- Create: `src/app/(public)/work/page.tsx`
- Create: `src/components/projects/ProjectDetailClient.tsx`
- Create: `src/app/(public)/projects/[slug]/page.tsx`
- Test: `tests/components/work-and-detail.test.tsx`

**Interfaces:**
- Consumes: `src/lib/repositories/projects.ts`, `usePortfolioStore`, `Inline3DCanvas`.
- Produces: `/work` (NZN fragmented vertical-scrolling parallax editorial feed over dark galaxy + Compact Grid toggle) and `/projects/[slug]` (deep-linkable case study with inspectable orbitable 3D showcase and sanitized Markdown).

- [ ] **Step 1: Write failing tests (`tests/components/work-and-detail.test.tsx`)**

Test assertions:
1. `WorkArchiveClient` defaults to `Fragmented` mode rendering oversized indices (`01`, `02`...) and fragmented image tiles, switches cleanly to `Compact Grid`, filters by discipline (`web`, `android`, `game`, `ai-design`), and updates `hoveredProject` on cluster hover.
2. `ProjectDetailClient` renders project title, date, category, live/repo links, metrics, sanitized Markdown body (confirming `<script>alert(1)</script>` and `<img onerror=...>` are stripped — Review Focus #4), single `Inline3DCanvas` with `orbitEnabled`, and Next/Previous links.
3. Visiting `/projects/[slug]` clears `hoveredProject` in `CosmicStage` so the 3D model is never rendered twice simultaneously.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/components/work-and-detail.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `/work` and `/projects/[slug]`**

In `WorkArchiveClient`, arrange asymmetric staggered collage clusters vertically with gentle Framer Motion scroll-depth parallax (disabled when `effectiveReducedMotion`) and automatic slice fallback when a project has only a cover image. In `ProjectDetailClient`, render `caseStudyMd` through `react-markdown` + `rehype-sanitize` and mount `Inline3DCanvas` with `OrbitControls` toggle (`enableZoom={false}` by default until user activates Inspect 3D so page scroll is never hijacked!). Return `notFound()` in `projects/[slug]/page.tsx` for missing/unpublished slugs.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run tests/components/work-and-detail.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/work src/components/projects src/app/\(public\)/work src/app/\(public\)/projects tests/components/work-and-detail.test.tsx
git commit -m "feat: add NZN-style fragmented /work archive and deep-linkable /projects/[slug] case studies"
```

---

### Task 10: Admin Dashboard (`/admin`) with Live 3D Studio, Media Uploader & Contact Inbox

**Files:**
- Create: `src/lib/uploads/client.ts` (two-step `uploadAssetViaIntent` client helper)
- Create: `src/components/admin/AdminSidebar.tsx`
- Create: `src/components/admin/UploadDropzone.tsx`
- Create: `src/components/admin/Live3DStudio.tsx`
- Create: `src/components/admin/ProjectFormModal.tsx`
- Create: `src/app/admin/login/page.tsx`
- Create: `src/app/admin/layout.tsx`
- Create: `src/app/admin/page.tsx`
- Create: `src/app/admin/projects/page.tsx`
- Create: `src/app/admin/profile/page.tsx`
- Create: `src/app/admin/content/page.tsx`
- Create: `src/app/admin/messages/page.tsx`
- Test: `tests/components/admin-studio.test.tsx`

**Interfaces:**
- Consumes: All `/api/admin/*` endpoints, `requireAdminSession()`, `Inline3DCanvas` / R3F preview viewport.
- Produces:
  - `uploadAssetViaIntent(file: File, kind: UploadKind, folder: string, onProgress?: (pct: number) => void): Promise<{ url: string; storageKey: string }>` in `src/lib/uploads/client.ts`
  - Complete `/admin` CMS managing Projects (+ Live 3D Studio + NZN fragmented gallery multi-upload), Site Profile/Showreel/CTA Portrait-or-3D/Fiverr-Upwork, Capabilities & Experience, and Contact Inbox.

- [ ] **Step 1: Write failing tests (`tests/components/admin-studio.test.tsx`)**

Test assertions:
1. `uploadAssetViaIntent` calls `POST /api/admin/uploads/intent` → `PUT <uploadUrl>` → `POST /api/admin/uploads/finalize` in exact sequence and surfaces server `400` validation messages (e.g. external `.gltf` URI error).
2. `Live3DStudio` updates `bg3dConfig` immutably when adjusting `scale`, `posX/Y/Z`, `rotSpeed`, `lightIntensity` sliders, switches between `glb` / `preset` / `none`, and resets transforms via `Reset Transform`.
3. `ProjectFormModal` validates required fields and submits create/update payloads including `fragments` array and `bg3dConfig`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/components/admin-studio.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement Admin login, server-guarded layout, UploadDropzone, Live3DStudio, and all 5 Admin modules**

Style `/admin` cleanly in the same obsidian/charcoal/gold/white visual system with clear inline tips (e.g., *"Export from Blender as single-file `.glb` (<= 25 MB) for best performance"*). Ensure `/admin/layout.tsx` checks `getAdminSession()` server-side and redirects unauthenticated users to `/admin/login`. Include instant live 3D transform sliders in both `ProjectFormModal` (for NZN project 3D backgrounds) and `/admin/profile` (when `ctaBackdropType === 'glb'` for Adam's 3D character in *Let's Get to Work*).

- [ ] **Step 4: Run test and typecheck to verify pass**

Run: `npx vitest run tests/components/admin-studio.test.tsx; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/uploads src/components/admin src/app/admin tests/components/admin-studio.test.tsx
git commit -m "feat: add authenticated /admin CMS with Live 3D Studio, two-step media uploader, and Contact Inbox"
```

---

### Task 11: End-to-End Playwright Verification, Quality Audit & Production Build Gate

**Files:**
- Create: `playwright.config.ts`
- Create: `tests/e2e/portfolio.spec.ts`
- Modify: `package.json` (add `test:e2e` script)

**Interfaces:**
- Consumes: Complete running Next.js application (`npm run build && npm run start`).
- Produces: Passing unit, integration, lint, typecheck, production build, and Playwright E2E verification across desktop and mobile (`390x844`).

- [ ] **Step 1: Write Playwright E2E suite (`tests/e2e/portfolio.spec.ts`)**

Cover critical user & admin journeys:
1. Root `/` displays JDN 3D `A` Intro -> hover reveals social links (`Email`, `GitHub`, `LinkedIn`) -> click enters Home -> Adam Settings pill opens, toggles Audio, switches 3D Quality to `Off` (verifying CSS fallback) and back, and triggers Replay Intro.
2. Home category filter (`All` → `AI & Design` → `All`), hover project row preview, navigate to `/work` -> toggle `Fragmented` / `Compact Grid` -> open `/projects/[slug]` directly in a fresh context verifying JDN Intro is bypassed (Review Focus #5).
3. Submit Contact Form on Home -> confirm success toast -> log in at `/admin/login` -> confirm message appears in `/admin/messages` -> create a temporary project in `/admin/projects` with procedural 3D preset -> confirm live visibility on `/work` -> delete test project & test message.
4. Mobile viewport (`390x844`) check on `/` and `/work`: zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`) and zero uncaught `pageerror` / console errors.

- [ ] **Step 2: Run full quality verification gates**

Run:
```powershell
npm run typecheck; npm run lint; npm test; npm run build; npx playwright test
```
Expected: Every gate exits `0` with all unit, integration, build, and E2E tests passing cleanly.

- [ ] **Step 3: Inspect final screenshots/UI states and commit**

```powershell
git add playwright.config.ts tests/e2e package.json
git commit -m "test: add Playwright E2E verification across intro, 3D showcase, work archive, and admin CMS"
```
