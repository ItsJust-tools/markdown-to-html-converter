import { test, expect } from '@playwright/test';
import { readFileSync } from 'fs';
import { join } from 'path';

// E2E coverage for the Markdown to HTML Converter.
// The expected page title is derived from src/tool/tool.config.ts so this
// stays valid across renames.

function configuredToolName(): string {
  const cfg = readFileSync(join(process.cwd(), 'src/tool/tool.config.ts'), 'utf-8');
  const m = cfg.match(/name:\s*'([^']+)'/);
  return m ? m[1] : '';
}

test('tool loads with its configured title', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.goto('/');
  const title = await page.title();
  expect(title.length).toBeGreaterThan(0);
  const name = configuredToolName();
  if (name.length > 0) {
    expect(title).toContain(name);
  }
  expect(errors).toEqual([]);
});

test('tool renders main content area', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  // The ToolShell header and the tool toolbar both expose role="toolbar",
  // so scope to the tool's own toolbar.
  await expect(page.getByRole('toolbar', { name: 'Markdown converter actions' })).toBeVisible();
});

test('renders the default welcome document in the live preview', async ({ page }) => {
  await page.goto('/');
  const preview = page.getByTestId('preview-html');
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('Markdown to HTML');
  await expect(page.getByTestId('preview-html').locator('h1')).toBeVisible();
});

test('converts typed markdown into styled html', async ({ page }) => {
  await page.goto('/');
  const input = page.getByTestId('markdown-input');
  await expect(input).toBeVisible();
  await input.fill(
    '# Heading One\n\nSome **bold** text and a [link](https://example.com).\n\n| A | B |\n| - | - |\n| 1 | 2 |'
  );

  const preview = page.getByTestId('preview-html');
  await expect(preview).toContainText('Heading One');
  await expect(preview.locator('strong')).toContainText('bold');
  await expect(preview.locator('table')).toBeVisible();
  const h1 = preview.locator('h1');
  await expect(h1).toHaveAttribute('id', 'heading-one');
});

test('sanitized preview strips script injection', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('markdown-input').fill('Hi <script>alert(1)</script> there');
  const preview = page.getByTestId('preview-html');
  await expect(preview.locator('script')).toHaveCount(0);
});

test('toolbar toggles update the preview and toc', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  // Table of contents is visible by default for the welcome doc.
  await expect(page.getByTestId('toc-nav')).toBeVisible();
  // Hide the preview -> preview pane disappears.
  await page.getByTestId('btn-preview').click();
  await expect(page.getByTestId('preview-pane')).toHaveCount(0);
  await page.getByTestId('btn-preview').click();
  await expect(page.getByTestId('preview-pane')).toBeVisible();
});

test('sample preset select loads a new document', async ({ page }) => {
  await page.goto('/');
  const select = page.getByTestId('preset-select');
  await expect(select).toBeVisible();
  await select.selectOption({ label: 'GFM Features' });
  await expect(page.getByTestId('preview-html')).toContainText('GitHub Flavored Markdown');
});
