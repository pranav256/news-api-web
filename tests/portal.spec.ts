import { test, expect } from '@playwright/test';
import { CATEGORIES, COUNTRIES } from '../lib/news';

test.beforeEach(async ({ context }) => {
  await context.route('https://raw.githubusercontent.com/**', (route) => {
    const parts = new URL(route.request().url()).pathname.split('/');
    const country = parts.at(-2);
    const category = parts.at(-1)!.replace(/(?:_headlines)?\.json$/, '');
    return route.fulfill({
      json:
        category === 'status'
          ? {
              status: 'ok',
              feeds: COUNTRIES.flatMap(({ code }) =>
                CATEGORIES.map((category) => ({
                  country: code,
                  category,
                  status: 'updated',
                  articles_count: 12,
                })),
              ),
            }
          : {
              country,
              category,
              articles: Array.from({ length: 12 }, (_, index) => ({
                title: `Regional report ${index + 1}`,
                description: 'A local transport update from the fixture edition.',
                url: `https://publisher.example/${country}/${category}/${index + 1}`,
                source: { name: 'Fixture Gazette' },
              })),
            },
    });
  });
});

test('feed selections, code, response inspection and health remain synchronized', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('.endpoint-address > a')).toHaveAttribute('href', /in\/all.json$/);
  await expect(page.locator('.reader-main, .hero-terminal')).toHaveCount(0);
  await expect(page.locator('header .news-mark')).toBeVisible();
  await expect(page.locator('.edition-band, .eyebrow')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Report an issue', exact: false })).toHaveAttribute('href', 'mailto:pranav628@proton.me?subject=news-api%20issue');
  for (const width of [390, 1440, 1728]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.getByRole('combobox', { name: 'API country' }).selectOption('us');
  await page.getByRole('combobox', { name: 'API section' }).selectOption('business');
  await page.getByRole('button', { name: 'With metadata', exact: true }).click();
  await expect(page.locator('.endpoint-address > a')).toHaveAttribute(
    'href',
    /data\/us\/business_headlines.json$/,
  );
  for (const language of ['cURL', 'JavaScript', 'Python', 'Go']) {
    await page.getByRole('tab', { name: language, exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: language, exact: true })).toContainText(
      'data/us/business_headlines.json',
    );
    await page.getByRole('button', { name: 'Copy code', exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      'data/us/business_headlines.json',
    );
  }
  await page.getByRole('tab', { name: 'JSON response', exact: true }).click();
  await page.getByRole('button', { name: 'Copy JSON', exact: true }).click();
  const preview = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(preview.country).toBe('us');
  expect(preview.category).toBe('business');
  expect(preview.articles).toHaveLength(1);
  await page
    .getByRole('group', { name: 'Feed health region' })
    .getByRole('button', { name: 'All regions', exact: true })
    .click();
  await expect(page.locator('.feed-select')).toHaveCount(40);
  await page
    .locator('.feed-select')
    .filter({ hasText: /US\s*Technology/ })
    .click();
  await expect(page.locator('.feed-detail h3')).toHaveText('Technology');
  await page.getByRole('button', { name: 'Explore this feed', exact: true }).click();
  await expect(page.locator('.endpoint-address > a')).toHaveAttribute(
    'href',
    /data\/us\/technology_headlines.json$/,
  );
  expect(errors).toEqual([]);
});

test('theme, keyboard navigation and a failed refresh preserve usable content', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Refresh feed', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  const desktopDark = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    paper: getComputedStyle(document.body).backgroundImage,
    paperSize: getComputedStyle(document.body).backgroundSize,
    card: getComputedStyle(document.querySelector('.api-config')!).backgroundColor,
  }));
  expect(desktopDark.background).toBe('rgb(11, 13, 15)');
  expect(desktopDark.paper).toContain('nearblack-paper.webp');
  expect(desktopDark.paperSize).toBe('100% auto');
  expect(desktopDark.card).toBe('rgb(20, 23, 26)');
  expect(await page.evaluate(async () => (await fetch('/nearblack-paper.webp')).status)).toBe(200);
  await page.setViewportSize({ width: 320, height: 1000 });
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundImage)).toContain(
    'nearblack-paper-mobile.webp',
  );
  expect(await page.evaluate(async () => (await fetch('/nearblack-paper-mobile.webp')).status)).toBe(200);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  expect(await page.evaluate(() => document.activeElement?.closest('nav')?.id)).toBe(
    'primary-navigation',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe(
    'auto',
  );
  await page.getByRole('tab', { name: 'JSON response', exact: true }).click();
  await expect(page.getByRole('tabpanel', { name: 'JSON response', exact: true })).toContainText('Regional report 1');
  const url = await page.locator('.endpoint-address > a').getAttribute('href');
  await page.route(url!, (route) => route.abort());
  await page.getByRole('button', { name: 'Refresh feed', exact: true }).click();
  await expect(page.locator('.api-error')).toContainText(
    'Showing the last loaded response.',
  );
  await expect(page.getByRole('tabpanel', { name: 'JSON response', exact: true })).toContainText('Regional report 1');
  await page.unroute(url!);
  await page.getByRole('button', { name: 'Try again', exact: true }).first().click();
  await expect(page.locator('.api-error')).toHaveCount(0);
});

test('a blocked connection shows actionable errors without fabricated stories', async ({
  page,
}) => {
  await page.route('https://raw.githubusercontent.com/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('.api-error')).toBeVisible();
  await expect(page.locator('#status .inline-error')).toBeVisible();
  await expect(page.locator('.article-card')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Refresh feed', exact: true })).toBeEnabled();
});

test('retained-feed totals only appear when a refresh actually kept previous feeds', async ({ page }) => {
  let retained: number | undefined;
  await page.route('**/status.json', (route) => route.fulfill({ json: {
    status: 'partial', feeds_updated: 40, feeds_retained: retained, feeds: [],
  } }));
  for (retained of [undefined, 0, 3]) {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Refresh status', exact: true })).toBeEnabled();
    const metric = page.locator('.health-metric').filter({ hasText: 'Feeds kept after a failed refresh' });
    if (retained) {
      await expect(metric).toContainText('3');
    } else {
      await expect(metric).toHaveCount(0);
    }
  }
});

test('pending responses preserve the workbench layout at mobile and desktop widths', async ({
  context,
}) => {
  for (const width of [390, 1440]) {
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 1000 });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('https://raw.githubusercontent.com/**/in/all.json', async (route) => {
      await gate;
      await route.fallback();
    });
    await page.goto('http://127.0.0.1:3102');
    await page.getByRole('tab', { name: 'JSON response', exact: true }).click();
    await expect(page.locator('.response-state')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const before = await page
      .locator('.api-studio').evaluate((element) => element.getBoundingClientRect().height);
    release();
    await expect(page.getByRole('tabpanel', { name: 'JSON response', exact: true })).toContainText('Regional report 1');
    const after = await page
      .locator('.api-studio').evaluate((element) => element.getBoundingClientRect().height);
    expect(Math.abs(after - before)).toBeLessThan(1);
    await page.close();
  }
});

test('enlarged text keeps the workbench and feed details within the page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Refresh feed', exact: true })).toBeEnabled();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const selector of ['.hero-copy', '.format-field', '.status-filter', '.detail-heading']) {
      const fits = await page.locator(selector).evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= innerWidth && element.scrollWidth <= element.clientWidth + 1;
      });
      expect(fits, `${selector} at ${width}px with 200% text`).toBe(true);
    }
  }
});
