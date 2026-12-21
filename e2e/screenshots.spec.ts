// Regenerates the README screenshots. Skipped unless SCREENSHOTS=1:
//   SCREENSHOTS=1 bun run e2e e2e/screenshots.spec.ts
import { expect, type Page, test } from '@playwright/test';

test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to regenerate docs/screenshots');
test.use({ viewport: { width: 430, height: 900 }, colorScheme: 'light' });

/** A simple flower drawn on a canvas, so the screenshots need no third-party photo. */
async function samplePhoto(page: Page): Promise<Buffer> {
  const dataUrl = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 800;
    c.height = 800;
    const ctx = c.getContext('2d')!;
    const sky = ctx.createLinearGradient(0, 0, 0, 800);
    sky.addColorStop(0, '#bfe3f2');
    sky.addColorStop(1, '#f6f1e4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 800, 800);
    ctx.strokeStyle = '#3f8f29';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(400, 420);
    ctx.quadraticCurveTo(380, 620, 410, 800);
    ctx.stroke();
    ctx.fillStyle = '#479b37';
    ctx.beginPath();
    ctx.ellipse(310, 640, 90, 36, -0.5, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(400, 330);
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = i % 2 ? '#e24874' : '#ee546e';
      ctx.beginPath();
      ctx.ellipse(0, -120, 70, 125, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const centre = ctx.createRadialGradient(400, 330, 10, 400, 330, 80);
    centre.addColorStop(0, '#ffd600');
    centre.addColorStop(1, '#e5a00d');
    ctx.fillStyle = centre;
    ctx.beginPath();
    ctx.arc(400, 330, 80, 0, Math.PI * 2);
    ctx.fill();
    return c.toDataURL('image/png');
  });
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

test('README screenshots', async ({ page }) => {
  await page.goto('/new');
  await page
    .locator('#library')
    .setInputFiles({ name: 'flower.png', mimeType: 'image/png', buffer: await samplePhoto(page) });
  await page.getByPlaceholder('e.g. Rose Pattern').fill('Spring flower');
  await page.getByRole('button', { name: 'Save design' }).click();

  // New designs open in the Edit tab.
  await page.getByRole('slider', { name: 'Max thread colors' }).fill('10');
  await expect(page.getByText(/10 colors|9 colors|8 colors/)).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'docs/screenshots/settings.png' });
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await expect(page.getByText(/Thread colors/)).toBeVisible();
  await page.getByLabel('Symbols').check();
  await page.screenshot({ path: 'docs/screenshots/pattern.png' });

  await page.getByRole('link', { name: 'Print', exact: true }).click();
  await expect(page.getByRole('columnheader', { name: 'Skeins' })).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/print.png' });

  await page.getByRole('navigation').getByRole('link', { name: 'Collection' }).click();
  await expect(page.locator('collection-page a.tile')).toHaveCount(1);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/collection.png' });
});
