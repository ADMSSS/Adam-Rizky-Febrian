import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const E2E_ADMIN_EMAIL = 'e2e-admin@example.test';
const E2E_ADMIN_PASSWORD = 'e2e-isolated-test-pass-9876';
const SHOTS_DIR = process.env.E2E_SHOTS_DIR || '';

async function captureShot(
  page: import('@playwright/test').Page,
  name: string,
  fullPage = false
): Promise<void> {
  if (!SHOTS_DIR) return;
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  await page.screenshot({
    path: path.join(SHOTS_DIR, `${name}.png`),
    fullPage,
  });
}

test.describe('Adam Rizky Febrian Portfolio E2E', () => {
  test('JDN intro -> hover socials -> enter Home -> Adam settings -> Home filter & hover -> /work -> deep link bypass', async ({
    page,
    browser,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    // 1. JDN Intro active on first visit to /
    const enterBtn = page.getByRole('button', { name: /enter portfolio/i });
    await expect(enterBtn).toBeVisible();
    await enterBtn.hover();
    await expect(page.getByRole('link', { name: 'GitHub' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Email' })).toBeVisible();
    await page.waitForTimeout(350);
    await captureShot(page, '01-jdn-intro-hover');

    // Enter scrolling portfolio
    await enterBtn.click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForTimeout(450);
    await captureShot(page, '02-home-desktop', true);

    // 2. Adam Floating Settings Bar
    await page.getByRole('button', { name: /open menu/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(
      dialog.getByRole('link', { name: /work archive/i })
    ).toBeVisible();
    await page.waitForTimeout(350);
    await captureShot(page, '03-adam-settings-menu');

    const qualityGroup = dialog.getByRole('group', { name: /3d graphics/i });
    await qualityGroup.getByRole('button', { name: /^Off$/i }).click();
    await expect(page.getByTestId('cosmic-css-fallback')).toBeVisible();
    await qualityGroup.getByRole('button', { name: /^High$/i }).click();
    await page.keyboard.press('Escape');

    // 3. Home category filter + Patrick/NZN row
    await page.getByRole('tab', { name: 'AI & Design' }).click();
    await expect(page.getByRole('heading', { name: /lumen synthesis/i })).toBeVisible();
    await page.getByRole('tab', { name: 'All' }).click();

    // 4. Navigate to NZN Fragmented /work
    await page.getByRole('link', { name: /explore fragmented work archive/i }).click();
    await page.waitForURL('**/work');
    await expect(page.getByTestId('work-fragmented-view')).toBeVisible();
    await captureShot(page, '04-work-fragmented');

    await page.getByRole('button', { name: /compact grid/i }).click();
    await expect(page.getByTestId('work-compact-grid')).toBeVisible();

    // 5. Deep link in fresh browser context bypasses JDN intro immediately
    const freshContext = await browser.newContext();
    const deepPage = await freshContext.newPage();
    await deepPage.goto('/projects/aether-commerce-engine');
    await expect(
      deepPage.getByRole('button', { name: /enter portfolio/i })
    ).toHaveCount(0);
    await expect(
      deepPage.getByRole('heading', { level: 1, name: /aether commerce/i })
    ).toBeVisible();
    await captureShot(deepPage, '05-case-study-detail');
    await freshContext.close();

    expect(pageErrors).toEqual([]);
  });

  test('Contact form submission -> Admin login -> Inbox verification -> Admin project CRUD -> cleanup', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await page.getByRole('button', { name: /enter portfolio/i }).click();

    // Submit contact form
    const uniqueEmail = `e2e-${Date.now()}@example.org`;
    await page.getByLabel(/your name/i).fill('E2E Recruiter');
    await page.getByLabel(/^email address$/i).fill(uniqueEmail);
    await page.getByLabel(/message/i).fill('Testing the interactive contact inbox flow end to end.');
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(page.getByText(/message received/i)).toBeVisible();

    // Admin login
    await page.goto('/admin');
    await page.waitForURL('**/admin/login**');
    await page.getByLabel(/admin email/i).fill(E2E_ADMIN_EMAIL);
    await page.getByLabel(/password/i).fill(E2E_ADMIN_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/admin');
    await expect(page.getByRole('heading', { name: /adam rizky febrian studio/i })).toBeVisible();

    // Verify message in Inbox and clean up
    await page.goto('/admin/messages');
    await expect(page.getByText(uniqueEmail)).toBeVisible();
    await page.getByRole('button', { name: /delete message from e2e recruiter/i }).first().click();

    // Create temporary project via Admin Projects & Live 3D Studio, verify on /work, then delete
    await page.goto('/admin/projects');
    await page.getByRole('button', { name: /new project/i }).click();
    await captureShot(page, '06-admin-live-3d-studio');

    const slug = `e2e-proj-${Date.now()}`;
    await page.getByLabel(/^title$/i).fill('E2E Galaxy Toy');
    await page.getByLabel(/url slug/i).fill(slug);
    await page.getByLabel(/short summary/i).fill('Temporary E2E project with procedural 3D backdrop.');
    await page.getByRole('button', { name: /create project/i }).click();
    await expect(page.getByText('E2E Galaxy Toy')).toBeVisible();

    await page.goto('/work');
    await expect(page.getByText('E2E Galaxy Toy')).toBeVisible();

    // Delete temporary project
    await page.goto('/admin/projects');
    await page.getByRole('button', { name: /delete e2e galaxy toy/i }).click();
    await expect(page.getByText('E2E Galaxy Toy')).toHaveCount(0);

    expect(pageErrors).toEqual([]);
  });

  test('Mobile 390x844 layout has zero horizontal overflow on / and /work', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await page.getByRole('button', { name: /enter portfolio/i }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForTimeout(750);
    await captureShot(page, '07-mobile-390-home');

    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(homeOverflow).toBe(false);

    await page.goto('/work');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const workOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(workOverflow).toBe(false);

    expect(errors).toEqual([]);
    await context.close();
  });
});
