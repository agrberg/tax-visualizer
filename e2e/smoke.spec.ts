import { expect, test, type Page } from '@playwright/test';
import { syntheticReturnPdf } from './syntheticReturn.ts';

function watchPage(page: Page) {
  const origins = new Set<string>();
  const violations: string[] = [];
  page.on('request', (request) => origins.add(new URL(request.url()).origin));
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) violations.push(message.text());
  });
  return { origins, violations };
}

async function expectOnlyOwnOrigin(page: Page, { origins, violations }: ReturnType<typeof watchPage>) {
  expect(violations).toEqual([]);
  expect([...origins]).toEqual([new URL(page.url()).origin]);
}

test('the page loads with a strict content security policy and no outside request', async ({ page }) => {
  const watched = watchPage(page);

  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');

  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
    'content',
    /default-src 'self'/,
  );
  await expectOnlyOwnOrigin(page, watched);
});

test('importing a 1040 PDF reads it under the content security policy with no outside request', async ({ page }) => {
  const watched = watchPage(page);

  await page.goto('');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'synthetic-1040.pdf',
    mimeType: 'application/pdf',
    buffer: syntheticReturnPdf(),
  });

  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByLabel('Wages / earned income')).toHaveValue(/118,?000/);
  await page.waitForLoadState('networkidle');
  await expectOnlyOwnOrigin(page, watched);
});

test('a demo 1040 linked from the page imports under the content security policy with no outside request', async ({
  page,
}) => {
  const watched = watchPage(page);

  await page.goto('');
  const demoLink = page.getByRole('link', { name: '2025 demo 1040' });
  const demoPdf = await page.request.get((await demoLink.getAttribute('href'))!);
  expect(demoPdf.ok()).toBe(true);
  await page.locator('input[type="file"]').setInputFiles({
    name: '1040-2025.pdf',
    mimeType: 'application/pdf',
    buffer: await demoPdf.body(),
  });

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Wages / earned income')).toHaveValue(/50,?000/);
  await page.waitForLoadState('networkidle');
  await expectOnlyOwnOrigin(page, watched);
});
