import { expect, test } from '@playwright/test';

test('combined coverage, URL history and keyboard code tabs stay usable', async ({ page }) => {
  await page.route('https://raw.githubusercontent.com/**', (route) => route.fulfill({ json: { articles: [], feeds: [] } }));
  await page.goto('/?country=ca&category=all&format=rich');
  await expect(page.locator('.endpoint-address > a')).toHaveAttribute('href', /data\/ca\/all_headlines\.json$/);
  await page.getByRole('combobox', { name: 'API section' }).selectOption('science');
  await expect(page.locator('.endpoint-address > a')).toHaveAttribute('href', /ca\/science_headlines\.json$/);
  await page.goBack();
  await expect(page.getByRole('combobox', { name: 'API section' })).toHaveValue('all');
  const tabs = page.getByRole('tablist', { name: 'Code language' });
  await tabs.getByRole('tab', { name: 'JavaScript', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Python', exact: true })).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Python', exact: true })).toBeVisible();
  await page.keyboard.press('End');
  await expect(tabs.getByRole('tab', { name: 'JSON response', exact: true })).toHaveAttribute('aria-selected', 'true');
});

test('invalid publisher links are excluded and a failed payload preserves the last edition', async ({ page }) => {
  let failed = false;
  await page.route('https://raw.githubusercontent.com/**', (route) => route.fulfill({ json:
    route.request().url().endsWith('/status.json') ? { status: 'ok', feeds: [] } : {
      status: failed ? 'error' : 'ok',
      articles: [
        { title: 'Local transport report', url: 'https://publisher.example/report' },
        { title: 'Credential-bearing link', url: 'https://user:password@publisher.example/private' },
      ],
    },
  }));
  await page.goto('/');
  await page.getByRole('tab', { name: 'JSON response', exact: true }).click();
  await expect(page.getByRole('tabpanel', { name: 'JSON response', exact: true })).toContainText('Local transport report');
  await expect(page.getByRole('tabpanel', { name: 'JSON response', exact: true })).not.toContainText('Credential-bearing link');
  await expect(page.getByRole('link', { name: /Credential-bearing link/ })).toHaveCount(0);
  failed = true;
  await page.getByRole('button', { name: 'Refresh feed', exact: true }).click();
  await expect(page.locator('.api-error')).toContainText('Showing the last loaded response.');
  await expect(page.getByRole('tabpanel', { name: 'JSON response', exact: true })).toContainText('Local transport report');
});
