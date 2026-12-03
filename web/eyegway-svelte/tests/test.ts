import { expect, test, type Page } from '@playwright/test';

/**
 * Collect uncaught page errors and keep the pages away from any real hub server: every
 * request to the default REST host fails, as it would with no server running.
 */
async function preparePage(page: Page): Promise<Error[]> {
	const errors: Error[] = [];
	page.on('pageerror', (error) => errors.push(error));
	await page.route('http://localhost:55221/**', (route) => route.abort());
	return errors;
}

test('index page loads its theme and layout', async ({ page }) => {
	const errors = await preparePage(page);
	const theme = page.waitForResponse((response) => response.url().includes('/themes/'));
	const layout = page.waitForResponse((response) => response.url().includes('/layouts/'));

	await page.goto('/');

	expect((await theme).ok()).toBe(true);
	expect((await layout).ok()).toBe(true);
	await expect(page.getByRole('img', { name: 'Logo' })).toBeVisible();
	expect(errors).toEqual([]);
});

test('developers page renders its form', async ({ page }) => {
	const errors = await preparePage(page);

	await page.goto('/developers');

	await expect(page.getByText('Developers Tools')).toBeVisible();
	await expect(page.getByPlaceholder('Hub Name')).toBeVisible();
	expect(errors).toEqual([]);
});
