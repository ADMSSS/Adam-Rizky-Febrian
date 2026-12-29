# Design Specification: Adam Rizky Febrian — Multidisciplinary 3D Portfolio & Admin CMS

**Date:** 2026-12-28  
**Owner:** Adam Rizky Febrian  
**Status:** Approved  
**Target Workspace:** `c:\Users\MyBook Hype AMD\Documents\Latihan\Portofolio`

---

## 1. Intent & The Why

Adam Rizky Febrian needs an Awwwards-caliber personal portfolio website that accomplishes two complementary goals simultaneously:

1. **Personal Branding & Creative Exploration:** Stand out memorably through an atmospheric 3D cosmic aesthetic, tactile interactions, and sculptural presentation of multidisciplinary work.
2. **Conversion for Recruiters & Freelance Clients:** Communicate engineering/creative craft clearly, provide deep shareable case studies per project, outline capabilities/services concisely, and offer a frictionless contact flow.

Adam works across four distinct disciplines—**Web & Software**, **Android & Mobile**, **Game Dev & 3D**, and **AI & Visual Design (including AI Image generation/creative workflows)**—and intentionally avoids locking himself into a single narrow job title. All four areas must stand side by side as equal pillars under one cohesive personal brand.

Because Adam continuously ships new projects and custom 3D visuals, the portfolio must include a **built-in Admin Dashboard (`/admin`)** where he can publish/update projects, upload custom `.glb`/`.gltf` 3D background models with live framing controls, manage fragmented work gallery images, update his showreel and "Let's Get to Work" portrait/3D character backdrop, and read incoming contact form messages without touching code.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Unify the best structural and interactive elements from 5 curated design references (`jdn`, `patrick`, `nzn`, `dock9`, `adam`) into **one cohesive visual language** bound by a strict 4-color palette.
- Deliver an iconic clickable **3D extruded gold `A` logo** (derived strictly from Logo 2—the asymmetrical `A` with the centered diamond, with the underline and "ADAM" text removed) as the interactive JDN cosmic entry portal.
- Maintain a **single persistent WebGL 3D dark-galaxy canvas** that transitions seamlessly from the Intro Portal into the Hero, switches per-project 3D objects on hover (NZN-style), and supports the fragmented `/work` archive.
- Provide a full **English (`EN`)** site with hybrid architecture: immersive scrolling Home page + fragmented `/work` archive + deep-linkable `/projects/[slug]` case studies + authenticated `/admin` CMS.
- Run **100% locally out of the box** (SQLite + local file storage + seeded realistic sample projects & procedural 3D scenes) while isolating DB and Storage behind modular adapters for effortless migration to Supabase / Cloudflare R2 + Vercel later.

### Non-Goals
- **No CV/Resume PDF download button.**
- **No Education timeline section.**
- **No Blog / Writing / Articles section.**
- **No Testimonials section.**
- **No Multi-language toggle** (English only).
- **No Multi-user accounts or public registration** (single owner Admin only).
- **No mandatory external cloud accounts/API keys required to run locally.**

### Anti-Goals (Failure Conditions Even If Code Works)
- **Patchwork feel:** Sections looking like 5 mismatched websites glued together (especially leaking white backgrounds from Patrick/NZN/Adam into the dark cosmic world).
- **GPU overload / browser crashes:** Mounting separate WebGL contexts per section, loading unbounded `.glb` files eagerly, or leaving mobile/low-end laptops frozen without a performance fallback.
- **Recruiter friction:** An unskippable, sluggish intro screen that blocks direct project links (`/projects/[slug]`, `/work`) or confuses visitors on how to enter.
- **Unframed 3D uploads:** Allowing `.glb` uploads in Admin without live preview/transform controls, causing wildly oversized or off-center models on the public site.
- **Unsafe uploads / admin endpoints:** Unauthenticated mutations, path traversal on uploaded filenames, or unvalidated contact form spam.

---

## 3. Brand Identity, 4-Color System & Typography

### Brand Identity
- **Display Name:** `Adam Rizky Febrian`
- **Intro 3D Logo:** Reconstructed vector & 3D extruded mesh of **Logo 2** (`A` monogram only: thin left stroke, bold angled right stroke with top-left negative-space notch, floating diamond centered inside; **no** horizontal divider and **no** `"A D A M"` text underneath).
  - **Source Reference Asset in Repo:** `docs/superpowers/specs/assets/logo-2-source.png`
  - **Exact Normalized SVG Path Geometry (`viewBox="0 0 828 900"`, centered at `(414, 450)` for `THREE.ExtrudeGeometry`):**
    - Right bold leg: `M 414 0 L 828 900 L 704 900 L 354 128 Z`
    - Left slender leg: `M 336 170 L 358 222 L 48 900 L 0 900 Z`
    - Center floating diamond: `M 376 546 L 496 614 L 376 680 L 256 614 Z`
  - **Note on Design References:** Section 5 of this document is the authoritative specification synthesized directly from the user's 5 recorded design references (`jdn`, `patrick`, `nzn`, `dock9`, `adam`) and 3 screenshots; no external video files are required by the builder.
- **Hero Positioning:** **No single narrow job title** (do not label him solely as "Web Developer" or "AI Engineer"). Use a minimalist, medium-agnostic 3-line kinetic headline (editable in Admin), e.g., `Crafting Code,` / `Interactive Worlds` / `& Applied AI`.
- **Footer Giant Wordmark:** `adamrizky.` (editable in Admin Site Settings; trailing period accented in gold).
- **Primary Contact & Social Links:**
  - Email: `adamrizkypublik230205@gmail.com`
  - GitHub: `https://github.com/ADMSSS`
  - LinkedIn: `https://www.linkedin.com/in/adam-rizky`
  - Optional Freelance Links: `Fiverr`, `Upwork` (stored in Admin Site Settings; automatically hidden when empty and shown once populated).

### Strict 4-Color Palette
All surfaces, accents, 3D lighting, and UI controls stay strictly within these 4 color families:

| Role | Token Name | Hex Values | Usage |
| :--- | :--- | :--- | :--- |
| **1. Primary (Utama)** | Obsidian Black | `#050507` (void), `#0A0A0D` (base) | Global cosmic backdrop, main page void, deepest surfaces |
| **2. Sub-Primary 1 (Emas)** | Champagne Gold *(sampled from Logo 2)* | `#C5A059` (primary), `#E0BF7A` (specular/hover highlight) | 3D extruded `A` logo, active indices, availability pulse, DOCK9 CTA & pills, 3D rim lighting |
| **3. Sub-Primary 2 (Putih)** | Crisp White | `#F5F5F7` (body/headings), `#FFFFFF` (active hover) | Primary typography, brightened active project titles, giant footer wordmark |
| **4. Supporting Neutral** | Cosmic Slate / Charcoal | `#14141A` (glass surface), `#26262F` (hairline borders), `#8A8A93` (muted copy) | Floating pills, dropdown panels, Patrick project dividers, dimmed inactive rows & metadata |

### Unified Typography System
One single typographic system applies across all sections (Intro, Hero, Projects, Work Archive, Capabilities, Experience, CTA, Footer, Case Studies) to maintain visual unity:
- **Display / Headlines:** Geometric-editorial sans-serif (e.g., `Syne` or `Space Grotesk` via `next/font/google`) for Patrick-style hero, project row titles, DOCK9 uppercase headlines, NZN oversized archive indices, and footer wordmark.
- **Body / UI Copy:** Clean modern humanist/neo-grotesque sans (`Inter` or `Plus Jakarta Sans`).
- **Technical Mono:** Monospace (`JetBrains Mono`) for dates (`01 / 2026`), card indices (`01/04`), category pills, and Admin metrics.

---

## 4. Architectural Approaches & Decision

### Considered Approaches
1. **Approach 1 (Selected): Next.js App Router (TypeScript) + Single Persistent WebGL Canvas (`@react-three/fiber` + Three.js) + Framer Motion & Lenis Smooth Scroll + SQLite (Prisma) + Modular Storage/Repository Layer**
   - *Pros:* One shared WebGL context behind the entire public experience eliminates visual seams between JDN Intro → Patrick Hero → NZN 3D Project Hover → NZN Fragmented `/work`, prevents browser WebGL context exhaustion, and gives smooth GPU camera choreography. SQLite + local disk media service works immediately with zero external setup, while clean `Repository` and `StorageProvider` interfaces allow swapping to Supabase Postgres + Supabase Storage / Cloudflare R2 via environment variables when deploying to Vercel.
   - *Trade-offs:* Requires disciplined scene state management (a lightweight client store synchronizing DOM scroll/hover state to the 3D scene) and careful disposal/caching of lazy-loaded `.glb` meshes.
2. **Approach 2 (Rejected): Independent `<Canvas>` Instances Per Section**
   - *Pros:* Slightly simpler isolated component code.
   - *Trade-offs:* Visual cuts/seams between sections, repeated shader/starfield initialization, high risk of hitting Chromium's active WebGL context cap (especially alongside `/admin`'s Live 3D Previewer).

### Runtime & Media Architecture Details
- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS v4).
- **Database:** SQLite via Prisma ORM (`file:./data/portfolio.db`). All DB access passes through repository modules (`src/lib/repositories/*`) so changing to PostgreSQL (Supabase) requires updating only `DATABASE_URL` and Prisma datasource provider.
- **WebGL Context Budget *(Architect Call)*:**
  - **1 Persistent Root Canvas (`CosmicStage`)** powers the global obsidian galaxy, the JDN 3D `A` intro portal, and Home/Work per-project NZN 3D hover backdrops across public routes.
  - **At most 1 lazy-mounted inline `<Canvas>`** (IntersectionObserver-gated, unmounted when off-screen or when `graphicsQuality === 'off'`) is permitted for dedicated interactive inline 3D slots: (a) the `"Let's Get to Work"` 3D `.glb` character backdrop on Home (only when `ctaBackdropType === 'glb'` and scrolled into view), and (b) the `/projects/[slug]` drag-to-orbit 3D showcase. Total concurrent WebGL contexts are strictly capped at `<= 2`, avoiding Lenis/scissor-rect conflicts while staying safely below browser WebGL limits.
- **File Storage Adapter (`src/lib/storage/`) & Two-Step Direct-Upload Contract *(Architect Call)*:**
  - Because Vercel serverless Route Handlers enforce a 4.5 MB request body limit while 3D `.glb` files (up to 25 MB) and showreel videos (up to 80 MB) exceed that limit, **all Admin uploads use a two-step upload-intent contract** from day one so swapping `STORAGE_DRIVER=local` → `s3`/`supabase` requires **zero Admin UI rewrites**:
    1. `POST /api/admin/uploads/intent` — validates declared kind (`image | model3d | video`), extension, MIME, and size; returns `{ uploadId, uploadUrl, method, storageKey, expiresAt }`.
    2. Client streams file directly via `PUT <uploadUrl>` (to `PUT /api/admin/uploads/local/[uploadId]` on local/VPS disk, or directly to a presigned Supabase Storage / Cloudflare R2 URL in cloud mode).
    3. `POST /api/admin/uploads/finalize` — verifies actual file size & magic bytes/schema on disk/object, commits the asset URL, and cleans up failed/orphaned temp files.
  - Default Local Driver (`STORAGE_DRIVER=local`): Saves finalized uploads outside `public/` into `./data/uploads/<folder>/<uuid>.<ext>` and serves them through `GET /api/media/[...path]` with strict path normalization, correct MIME types (`model/gltf-binary`, `video/mp4`, `image/webp`, etc.), `Cache-Control`, and HTTP `Range` request support for smooth video streaming. (Serving via route handler guarantees newly uploaded files work identically in both `next dev` and `next start` without Next.js static-asset caching pitfalls.)
  - Cloud-ready contract (`STORAGE_DRIVER=s3` / `supabase`): Clean adapter hook documented in `.env.example` for future Vercel deployment.

---

## 5. User Experience & Section-by-Section Specification

### 5.1 Global Layer 0: Persistent 3D Cosmic Canvas (`CosmicStage`)
- Fixed full-viewport canvas behind public routes (`/`, `/work`, `/projects/[slug]`; paused/unmounted on `/admin` so Admin's dedicated Live 3D Previewer has full GPU headroom).
- **Base Atmosphere (JDN-inspired):** Deep obsidian void (`#050507`), multi-depth starfield particles, subtle dark floating polygonal obsidian shards, faint geometric constellation lines, and warm Champagne Gold (`#C5A059`) + cool white point lights with gentle pointer parallax and scroll-linked camera drift.
- **Per-Project Supporting 3D Stage (NZN-inspired):**
  - When hovering a project row on Home or hovering a cluster on `/work`, `CosmicStage` smoothly transitions in that project's configured 3D backdrop object behind the content:
    - Either a **lazy-loaded, cached single-file `.glb` / self-contained `.gltf` model** (with Draco decoder support and automatic bounding-box normalization before applying Admin's `scale`, `posX/Y/Z`, `rotSpeed`, `lightIntensity`), OR
    - One of 6 built-in **high-craft procedural 3D presets** (`gold-torus`, `obsidian-monolith`, `neural-lattice`, `orbital-rings`, `voxel-cluster`, `crystal-polyhedron`) tinted strictly in obsidian, brushed gold, and white.
  - Exiting hover smoothly fades/recedes the object back into the galaxy.
  - *(Architect Call)* On `/projects/[slug]`, Layer 0 `CosmicStage` stays pure obsidian-gold galaxy atmosphere so the project's `.glb` model is rendered **only once** inside Section 5.6's dedicated drag-to-orbit showcase (avoiding double GPU memory and visual overlap).
- **Performance & Accessibility Modes:**
  - `High`: Full DPR (capped at 2), starfield, shards, constellation lines, full 3D models & soft bloom/rim lighting.
  - `Balanced` (default on mobile/touch or lower-power GPUs): DPR capped at 1.25, reduced particle count, lightweight materials.
  - `Off`: Unmounts WebGL canvas entirely and displays a refined CSS obsidian-and-gold radial nebula backdrop.

### 5.2 Entry Layer: JDN Cosmic Intro Portal
- **Trigger & Bypass Rules:**
  - Active on initial visit to `/` in a browser session (`sessionStorage` flag `portal_entered`).
  - **Automatically bypassed** when opening deep links (`/work`, `/projects/[slug]`, `/admin`) or when returning to `/` within the same session (unless user triggers **Replay Intro** from Adam's Settings menu).
- **Visual & Interaction:**
  - Full-viewport dark cosmic galaxy with the **clickable 3D extruded metallic gold `A` logo** (Logo 2 geometry, beveled `THREE.ExtrudeGeometry`, floating central diamond) suspended center-screen.
  - **Hovering the 3D `A` logo:**
    - Subtle golden rim glow intensifies, the center diamond gently elevates/rotates, and a sleek row of monochrome social icons (**Email**, **GitHub**, **LinkedIn**, plus **Fiverr/Upwork** if configured) reveals right beneath the logo (matching `jdn.mp4` `00:00:30–00:00:33`).
    - Subtle minimal caption appears (`CLICK TO ENTER`).
  - **Clicking the 3D `A` logo** (or pressing `Enter`/`Space` on an accessible overlay button, or clicking the social links directly without entering):
    - Triggers an optional crystalline chime (if audio enabled), smoothly flies the 3D camera forward (~850ms eased transition), fades out the portal overlay, and unveils the scrolling Home page.

### 5.3 Floating Top Control & Settings Pill (Adam Perlis-inspired)
- Fixed top-center dark translucent pill (`#14141A/85`, `1px solid #26262F`, backdrop blur):
  - **Home Icon button:** Smooth-scrolls to top or navigates to `/`.
  - **Audio Toggle button:** Toggles lightweight procedural Web Audio API soundscape (subtle UI hover/click micro-tones + optional ultra-soft deep-space ambient hum; default **Off** on first load per browser autoplay etiquette).
  - **Menu / Settings button (`=` / `×`):** Expands a centered dark-glass overlay card containing:
    - **Numbered Navigation:** `01 Home`, `02 Work Archive (/work)`, `03 Capabilities`, `04 Experience`, `05 Contact`.
    - **Settings Controls:**
      - `Audio`: Off / On
      - `3D Graphics`: High / Balanced / Off (persisted in `localStorage`)
      - `Motion`: Auto / Reduced (honors `prefers-reduced-motion`)
      - `Replay Intro`: Returns to the JDN 3D `A` entry portal

### 5.4 Home Page (`/`) — Vertical Scroll Flow

1. **Hero & Intro (Patrick Minimalist on JDN Galaxy):**
   - Status Pill at top-left: pulsing gold dot + availability label from Admin (default: `Available for Work & Freelance`).
   - Oversized minimalist asymmetric 3-line display headline (Patrick's staggered layout with subtle hover kinetic letter/word response, zero single-discipline box).
   - Compact editorial intro block below: `"Hi, I'm Adam Rizky Febrian."` + concise multidisciplinary intro across Web, Android, Game Dev, and AI/Visual Design + primary gold CTA pill (`Let's Get to Work`) + secondary ghost link (`View All Work ->`).

2. **Video Preview / Showreel Section (Adam-inspired):**
   - Full-width edge-to-edge cinema container framed cleanly inside the dark palette with subtle glass chrome.
   - Auto-plays muted looping showreel when scrolled into view (pauses when off-screen to save CPU), with clean minimal play/pause, mute/unmute, timeline scrubber, and fullscreen controls.
   - If Adam has not yet uploaded a showreel video in `/admin`, displays an interactive stylized kinetic showreel preview canvas ("Showreel Preview — Upload your reel in Admin") so the section still looks sharp and purposeful out of the box.

3. **Selected Projects List (Patrick + NZN Hybrid):**
   - Header (`SELECTED WORK`) + Category Filter Pills: `All`, `Web`, `Android`, `Game Dev`, `AI & Design`.
   - Full-width stacked rows separated by crisp `1px` `#26262F` hairline borders (Patrick).
   - Each row displays:
     - **Left:** Project date & index (e.g. `01 / 2026` in mono, dimmed `#8A8A93`, turns `#C5A059` gold on hover — NZN).
     - **Center:** Smooth floating preview card (project cover image or muted video preview) that pops into focus when the row is hovered/focused (Patrick + NZN).
     - **Right:** Bold project title + discipline tag (dimmed `#8A8A93` at rest, brightens to `#FFFFFF` on hover — Patrick).
     - **Background 3D Layer (NZN):** Hovering a row activates that project's uploaded `.glb` model or procedural 3D preset in the dark galaxy behind the active row!
   - Clicking any row navigates to `/projects/[slug]`.
   - Below the list: pill button `Explore Fragmented Archive ->` linking to `/work`.

4. **Capabilities & Freelance Services (DOCK9-inspired):**
   - Eyebrow (`CAPABILITIES` in `#C5A059` mono) + bold uppercase display headline (`END-TO-END, OR ANYWHERE IN BETWEEN.`) + brief intro line.
   - **Scroll-driven / interactive fanned horizontal card track** displaying the 4 numbered capability cards (`01/04` to `04/04`) with subtle organic tilt/rotation on desktop (touch-scrollable clean cards on mobile & reduced-motion):
     - `01/04` — **Web & Software Engineering**
     - `02/04` — **Android & Mobile Apps**
     - `03/04` — **Game Dev & 3D Interactive**
     - `04/04` — **AI & Visual Design**
   - Styled strictly in obsidian/charcoal cards with gold numbering, crisp white titles, and concise scope bullets (all editable in `/admin`).

5. **Experience Timeline (Work & Selected Engagements Only):**
   - Minimal editorial list with gold vertical accent line & hairline rows: Period (mono), Role/Scope, Organization/Client, concise impact summary.
   - Strictly excludes education history and CV download buttons.

6. **"Let's Get to Work." Hire CTA & Interactive Contact Form (DOCK9 + Face / 3D Character Backdrop):**
   - Wide atmospheric dark-framed section inspired by DOCK9's bottom CTA:
     - **Backdrop Layer (configurable in `/admin`):** Renders either Adam's uploaded **portrait photo** (with moody obsidian gradient vignette so left/right text stays high-contrast) OR his uploaded **3D character `.glb` avatar** (subtle cursor-tracking idle turn in WebGL) OR a sleek default gold-wireframe geometric bust/sculpture placeholder.
     - **Left Column:** Gold eyebrow (`COLLABORATE`), bold headline (`LET'S GET TO WORK.`), crisp, professional 1–2 sentence pitch, plus direct copy-email chip (`adamrizkypublik230205@gmail.com`).
     - **Right Column:** Translucent dark-glass **Interactive Contact Form** (`Name`, `Email`, `Discipline / Inquiry Type`, `Message`, hidden honeypot field). Validates client & server with Zod, rate-limits abuse, stores in SQLite `ContactMessage` table (immediately visible in `/admin` Inbox), optionally sends notification email if `RESEND_API_KEY` or SMTP env vars are configured, and displays crisp confirmation feedback.

7. **Editorial Footer (Patrick-inspired):**
   - Top hairline divider over `#050507`.
   - 3 structured link columns:
     - **Website:** Home, Work Archive, Capabilities, Experience, Contact
     - **Socials:** Email, GitHub (`ADMSSS`), LinkedIn (`adam-rizky`)
     - **Freelance:** Fiverr, Upwork (auto-hidden if URL blank in Admin) + Direct Inquiry link
   - **Giant Full-Width Wordmark** spanning container width: `adamrizky.` (white with gold period, editable in Admin).
   - Minimal bottom legal bar (`© 2026 Adam Rizky Febrian. All rights reserved.`) + subtle low-contrast Admin entry link (`/admin`).

### 5.5 Work Archive Page (`/work` — NZN Fragmented Editorial Canvas on JDN Galaxy)
- Renders over the persistent dark 3D galaxy canvas (NOT white).
- Top sticky sub-bar: Category Filter Pills (`All`, `Web`, `Android`, `Game Dev`, `AI & Design`) + Layout mode toggle (`Fragmented` default / `Compact Grid` for quick scanning & accessibility).
- **Fragmented Mode (NZN-inspired) *(Architect Call)*:** Implemented as a **vertical-scrolling asymmetric spatial parallax editorial feed** (working cleanly with Lenis smooth scroll, sticky filters, keyboard Tab navigation, and mobile touch — rather than a 2D infinite drag-pan canvas). Each project renders as a deconstructed multi-column collage cluster with subtle scroll-depth & pointer parallax:
  - Oversized index number (`01`, `02`, `03`...) in bold display type
  - 2–4 staggered/cropped visual fragments (uploaded per-project in Admin; falls back cleanly to cover image splits if only 1 cover exists)
  - Project title, date, category badge, and circular gold/white arrow CTA (`->`) linking to `/projects/[slug]`.
- Hovering a cluster illuminates that project's 3D object subtly in the galaxy backdrop.

### 5.6 Project Case Study Page (`/projects/[slug]`)
- Direct deep-linkable page (bypasses JDN intro).
- **Header:** Back to Work link, Category pill, Date, Display Title, Impact Tagline, Live Demo & GitHub Repo buttons.
- **Interactive 3D Stage Showcase:** Displays the project's `.glb` model or procedural 3D preset in a dedicated inspectable stage (with optional drag-to-orbit toggle) alongside the primary cover media.
- **Case Study Body:** Rendered safely from structured Markdown (`react-markdown` + sanitization) covering Problem/Context, Technical Architecture / Process, Tech Stack chips, Key Highlights/Metrics (`label + value` pairs), and full fragmented media gallery.
- **Footer Navigation:** Next / Previous project links.

---

## 6. Admin Dashboard (`/admin`) Specification

### Authentication & Security
- Route `/admin/login`: Clean dark-gold login screen.
- Credentials configured via `.env.local`: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` (bcrypt hash, with optional `ADMIN_PASSWORD` dev fallback documented clearly for local setup) and `ADMIN_SESSION_SECRET`.
- Issues signed `HttpOnly`, `SameSite=Lax`, `Secure` (in production) JWT session cookie via `jose` (7-day expiry, logout clears cookie).
- Next.js Middleware & server-side route guards block all `/admin/*` (except `/admin/login`) and `/api/admin/*` endpoints when unauthenticated.
- Login endpoint protected by sliding-window rate limiting.

### Admin Modules
1. **Overview & Quick Stats:** Total projects (published/draft), unread contact messages count, storage usage summary, quick link to view live site.
2. **Projects Manager (`/admin/projects`):**
   - Table/list with search, category filter, order priority, `Featured on Home` toggle, `Published / Draft` toggle, Edit, Delete.
   - **Project Editor Form:**
     - Metadata: Title, Slug, Display Date (`e.g. 2026-03` / `MAR 2026`), Category (`web | android | game | ai-design`), Short Summary, Tech Stack tags, Metrics (`[{ label, value }]`), Live URL, Repo URL, Markdown Case Study content.
     - Cover Media: Upload cover image (`.webp`/`.png`/`.jpg`) or short preview video (`.mp4`/`.webm`).
     - **Fragmented Gallery Uploader (NZN `/work`):** Upload, reorder, and delete multiple fragment images per project.
     - **Live 3D Background Studio:**
       - Mode: `Upload .glb / .gltf` | `Procedural Preset` (6 presets) | `None`.
       - Upload dropzone (`.glb`/`.gltf`, max 25 MB, validated magic bytes/schema).
       - Embedded live Three.js preview viewport replicating the dark galaxy lighting, paired with interactive sliders: `Scale` (`0.1`–`5.0`), `Offset X/Y/Z` (`-3` to `+3`), `Auto-Rotate Speed` (`0`–`3`), and `Gold Rim Light Intensity` (`0`–`3`), plus a `Reset Transform` button.
3. **Site Profile & Media (`/admin/profile`):**
   - Display Name, Footer Wordmark, Availability Badge (enabled toggle + text), Hero 3-line headline strings, About bio text.
   - **Showreel Video Uploader** (`.mp4`/`.webm`, max 80 MB, plus optional poster image).
   - **"Let's Get to Work" Backdrop Manager:** Mode (`Portrait Image` | `3D Character .glb` | `Default Procedural`), file uploader, live preview (with transform sliders if 3D `.glb`), CTA headline & subtitle.
   - Social & Freelance Links: Email, GitHub, LinkedIn, Fiverr, Upwork.
4. **Capabilities & Experience (`/admin/content`):**
   - CRUD + ordering for DOCK9 Capabilities cards (default 4 seeded).
   - CRUD + ordering for Experience Timeline entries.
5. **Contact Inbox (`/admin/messages`):**
   - View incoming messages from the Contact Form, filter `All / Unread / Archived`, click to expand details, quick `Reply via Email` (`mailto:`), mark read/unread, archive, or delete.

---

## 7. Core Data Model (Prisma / SQLite)

- **`Project`**: `id`, `slug` (unique), `title`, `displayDate`, `sortOrder`, `category` (`web | android | game | ai-design`), `summary`, `caseStudyMd`, `techStackJson`, `metricsJson`, `liveUrl`, `repoUrl`, `coverUrl`, `coverType` (`image | video`), `fragmentsJson` (array of uploaded fragment image URLs & optional crop/aspect hints), `bg3dType` (`glb | preset | none`), `bg3dModelUrl`, `bg3dPreset`, `bg3dConfigJson` (`scale`, `posX`, `posY`, `posZ`, `rotSpeed`, `lightIntensity`), `featured`, `published`, `createdAt`, `updatedAt`.
- **`Capability`**: `id`, `indexLabel` (e.g. `01/04`), `title`, `description`, `tagsJson`, `sortOrder`.
- **`Experience`**: `id`, `period`, `role`, `organization`, `summary`, `sortOrder`.
- **`SiteSettings`** (singleton row `id = "default"`): `displayName`, `footerWordmark`, `availabilityEnabled`, `availabilityText`, `heroLine1`, `heroLine2`, `heroLine3`, `aboutBio`, `showreelUrl`, `showreelPosterUrl`, `ctaHeadline`, `ctaSubcopy`, `ctaBackdropType` (`image | glb | procedural`), `ctaBackdropUrl`, `ctaBackdrop3dConfigJson`, `email`, `githubUrl`, `linkedinUrl`, `fiverrUrl`, `upworkUrl`, `updatedAt`.
- **`ContactMessage`**: `id`, `name`, `email`, `inquiryType`, `message`, `status` (`unread | read | archived`), `createdAt`.

---

## 8. Seed Data & Out-of-the-Box Experience

Running the seed script populates:
- `SiteSettings` with Adam Rizky Febrian's real identity, email, GitHub (`ADMSSS`), LinkedIn (`adam-rizky`), empty Fiverr/Upwork slots ready to fill, crisp multidisciplinary Hero copy, and availability badge active.
- **4 Realistic Showcase Projects** (1 per discipline: `Web`, `Android`, `Game Dev`, `AI & Design`), each with distinct procedural 3D backdrops, crisp cover art & fragmented gallery assets, realistic tech stacks, metrics, and full Markdown case studies so every feature (Home Patrick+NZN hover, `/work` fragmented canvas, `/projects/[slug]` 3D case study, `/admin` editing) works impressively on first launch.
- **4 DOCK9 Capability cards** (`01/04` Web & Software, `02/04` Android & Mobile, `03/04` Game Dev & 3D, `04/04` AI & Visual Design).
- **3 Sample Experience Timeline entries** ready for Adam to customize in `/admin`.

---

## 9. Security, Validation & Quality Guardrails

- **Upload Validation & 3D Format Policy *(Architect Call)*:** Server validates MIME type + file extension + file signatures on finalize, enforcing size limits (Images <= 10 MB, 3D models <= 25 MB, Video <= 80 MB).
  - **3D Models:** Accepts **single-file binary `.glb`** (verified via binary `glTF` magic header `0x46546C67`) and **self-contained embedded `.gltf`** (verified as valid JSON whose `buffers[*].uri` and `images[*].uri`, if present, use `data:` URIs only — external relative `.bin`/texture URIs are explicitly rejected with a clear Admin UI prompt advising single-file `.glb` export from Blender). This guarantees single-file storage integrity and eliminates external-URI/path-traversal vectors.
  - Stored filenames are strictly generated UUIDs + whitelisted extension (never raw user filenames).
- **Path Safety:** `GET /api/media/[...path]` resolves canonical paths inside `./data/uploads` and rejects any traversal attempt (`..`, absolute paths, symlinks outside root).
- **Input Validation & XSS Prevention:** All API payloads validated with `zod`; Markdown rendered safely without raw unsanitized HTML injection.
- **Rate Limiting & Anti-Spam:** Sliding-window IP rate limiting on `/api/contact` (e.g. 5 req/15 min) and `/api/admin/login` (e.g. 10 req/15 min), plus hidden honeypot field on Contact Form.
- **Testing & Verification Plan:** Unit tests (Vitest) for validation schemas, storage path safety, auth session helpers, and repositories; integration tests for public & admin API routes; Playwright E2E checks covering Intro portal hover/click entry, Settings toggles, Home project hover + filter, `/work` fragmented toggle, Case Study deep link, Contact Form submission, and Admin login + project creation.

---

## 10. Decisions Left to the Builder

The implementation builder has freedom to finalize:
- Exact Google Font pairing within the editorial display + clean sans + mono structure.
- Exact Three.js shader math, particle counts, and lighting rigs for `High` vs `Balanced` quality tiers.
- Exact Web Audio API oscillator/filter recipes for the subtle hover/click/ambient tones.
- Exact Tailwind utility tokens, Framer Motion spring curves, responsive mobile breakpoints, and internal `src/` component file decomposition.
