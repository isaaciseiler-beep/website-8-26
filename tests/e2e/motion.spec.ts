import { expect, test } from '@playwright/test';
import { standInPhotos } from './photos';

test('photo viewer holds its image, supports rapid navigation, and restores focus', async ({ page }) => {
  await standInPhotos(page);
  await page.goto('/photos');
  await page.getByRole('button', { name: /^Open .* album$/ }).or(page.getByRole('link', { name: /^Open .* album$/ })).first().click();
  const photo = page.getByRole('button', { name: /^Open .* photograph 1$/ });
  await photo.click();
  await expect(page.locator('.photo-preview-image').first()).toBeVisible();
  await page.getByRole('button', { name: 'Next photograph', exact: true }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { name: /Photograph 3 of/ })).toBeVisible();
  await expect(page.locator('.photo-preview-stage')).toHaveAttribute('aria-busy', 'false');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The viewer closes onto the photograph it was showing.
  await expect(page.getByRole('button', { name: /^Open .* photograph 3$/ })).toBeFocused();
});
