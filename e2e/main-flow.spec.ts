import { expect, test } from '@playwright/test';

const PHOTO = 'public/icons/icon-512.png';

test('create a design, tune it, stitch, print, delete with undo, and back up', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const response = await page.goto('/');
  expect(response?.headers()['content-security-policy']).toContain("script-src 'self'");
  // Everything is stored in the browser, so a fresh one starts empty.
  await expect(page.getByText('No designs yet')).toBeVisible();

  // Create
  await page.getByRole('navigation').getByRole('link', { name: 'New Design' }).click();
  await page.locator('#library').setInputFiles(PHOTO);
  await page.getByPlaceholder('e.g. Rose Pattern').fill('Heart');
  await page.getByRole('button', { name: 'Save design' }).click();

  // A new design opens in the Edit tab, with a live preview.
  await expect(page).toHaveURL(/\/design\/[0-9a-f-]{36}\/edit$/);
  await expect(page.getByRole('heading', { name: 'Heart' })).toBeVisible();
  await expect(page.getByText(/60 × 60 stitches · \d+ colors/)).toBeVisible();

  // Tune: fewer colours, then save. Saving shows the pattern.
  await page.getByRole('slider', { name: 'Max thread colors' }).fill('3');
  await expect(page.getByText(/60 × 60 stitches · [23] colors/)).toBeVisible();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(/\/design\/[0-9a-f-]{36}$/);

  // Thread colours are in a collapsed accordion below the settings.
  const threads = page.getByText(/Thread colors \([23]\)/);
  await expect(threads).toBeVisible();
  await expect(page.getByText('DMC', { exact: false }).first()).toBeHidden();
  await threads.click();
  await expect(page.getByText(/stitches/).nth(1)).toBeVisible();

  // The chart starts fitted to the screen: fully visible, no scrolling inside it.
  const fits = await page.locator('pattern-grid').evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(fits).toBe(true);

  // Tabs: Original shows the photo, Edit goes to the settings.
  await page.getByRole('link', { name: 'Original' }).click();
  await expect(page).toHaveURL(/\?view=original$/);
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.getByRole('link', { name: 'Pattern', exact: true }).click();

  // Stitch: tick off a row and check it is saved.
  await page.getByRole('button', { name: 'Stitch', exact: true }).click();
  // The hint pushes the chart down; measure after it appears.
  await expect(page.getByText(/Tap or drag over stitches/)).toBeVisible();
  const grid = page.locator('pattern-grid canvas');
  const box = (await grid.boundingBox())!;
  await page.mouse.move(box.x + 4, box.y + 4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 4, box.y + 4, { steps: 10 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  // Back in view mode once the progress is saved.
  await expect(page.getByRole('button', { name: 'Stitch', exact: true })).toBeVisible();
  await expect(page.getByText(/· [1-9][\d.]* % stitched/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/· [1-9][\d.]* % stitched/)).toBeVisible();

  // Print view lists every thread with a skein estimate.
  await page.getByRole('link', { name: 'Print', exact: true }).click();
  await expect(page.getByRole('columnheader', { name: 'Skeins' })).toBeVisible();
  await expect(page.getByText(/page 1 of 1/)).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();

  // Delete, then undo.
  await page.getByTitle('Delete design').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText('Deleted "Heart"')).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.locator('collection-page a.tile')).toHaveCount(1);

  // Back up, delete, and restore from the backup file.
  await page.getByRole('navigation').getByRole('link', { name: 'Settings' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export all designs' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^brodera-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const backup = await download.path();
  await page.getByRole('navigation').getByRole('link', { name: 'Collection' }).click();
  await page.locator('collection-page a.tile').click();
  await page.getByTitle('Delete design').click();
  await expect(page.getByText('No designs yet')).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Settings' }).click();
  await page.locator('#import').setInputFiles(backup);
  await expect(page.getByText('Imported 1 designs.')).toBeVisible();
  await page.locator('#import').setInputFiles(backup);
  await expect(page.getByText('Imported 0 designs. 1 were already here.')).toBeVisible();

  // Designs survive a reload, with their progress.
  await page.reload();
  await page.getByRole('navigation').getByRole('link', { name: 'Collection' }).click();
  await page.locator('collection-page a.tile').click();
  await expect(page.getByText(/· [1-9][\d.]* % stitched/)).toBeVisible();

  expect(errors).toEqual([]);
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto('/new');
  await expect(page.getByPlaceholder('e.g. Rose Pattern')).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByRole('button', { name: 'Export all designs' })).toBeVisible();
  await context.setOffline(false);
});

test('a file that is not a backup is refused', async ({ page }) => {
  await page.goto('/settings');
  await page
    .locator('#import')
    .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByText('Could not import the file: The file is not a Brodera backup')).toBeVisible();
});
