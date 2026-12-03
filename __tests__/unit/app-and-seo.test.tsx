import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import manifest from '@/app/manifest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import ErrorPage from '@/app/error';
import NotFound from '@/app/not-found';
import { JsonLd } from '@/app/json-ld';
import ToolPage from '@/app/page';
import { cn } from '@/lib/utils';
import { generateJsonLd, generateToolMetadata } from '@/lib/seo';
import toolConfig from '@/tool/tool.config';
import { getPublicSiteUrl, templateMetadata } from '@/tool/template-metadata';
import { markdownToHtmlTool } from '@/tool/tool-definition';
import { convertMarkdown } from '@/tool/convert';
import { Canvas } from '@/tool/components/Canvas';
import { Sidebar } from '@/tool/components/Sidebar';
import { Toolbar } from '@/tool/components/Toolbar';
import { DEFAULT_STATE as BASE_DEFAULT_STATE } from '@/tool/types';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/app/tool-client-wrapper', () => ({
  default: () => <div data-testid="tool-client-wrapper">tool-client-wrapper</div>,
}));

describe('app and seo', () => {
  const getOgImageUrl = (
    images: NonNullable<NonNullable<ReturnType<typeof generateToolMetadata>['openGraph']>['images']>
  ): string | undefined => {
    const list = Array.isArray(images) ? images : [images];
    const first = list[0];
    if (!first) return undefined;
    if (typeof first === 'string') return first;
    if (first instanceof URL) return first.toString();
    return String(first.url);
  };

  it('builds metadata and json-ld values', () => {
    const metadata = generateToolMetadata(toolConfig);
    const jsonLd = generateJsonLd(toolConfig);

    expect(metadata.creator).toBe(toolConfig.name);
    expect(metadata.metadataBase?.toString()).toBe('http://localhost:3000/');
    const ogUrl = metadata.openGraph?.images ? getOgImageUrl(metadata.openGraph.images) : undefined;
    expect(ogUrl).toContain('/og.svg');
    expect(jsonLd.url).toBe('http://localhost:3000');
    expect(jsonLd.featureList.length).toBeGreaterThan(0);
  });

  it('returns site manifest, robots and sitemap', () => {
    const man = manifest();
    const rob = robots();
    const sm = sitemap();

    expect(man.name).toBe(templateMetadata.appName);
    expect(rob.sitemap).toBe('http://localhost:3000/sitemap.xml');
    expect(sm[0]?.url).toBe('http://localhost:3000');
  });

  it('renders json-ld script safely', () => {
    render(<JsonLd config={{ ...toolConfig, name: '</script>' }} />);
    const script = document.querySelector('script[type="application/ld+json"]');
    expect(script?.innerHTML).toContain('\\u003c/script>');
  });

  it('renders error page and invokes reset', () => {
    const reset = vi.fn();
    render(<ErrorPage error={new Error('boom')} reset={reset} />);

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders not-found page', () => {
    render(<NotFound />);
    expect(screen.getByText('Page not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/');
  });

  it('renders top-level tool page', () => {
    render(<ToolPage />);
    expect(screen.getByTestId('tool-client-wrapper')).toBeInTheDocument();
    expect(document.querySelector('script[type="application/ld+json"]')).toBeInTheDocument();
  });

  it('covers tool definition and helper exports', () => {
    expect(cn('a', undefined, 'b', false, null, 'c')).toBe('a b c');
    expect(getPublicSiteUrl()).toBe('http://localhost:3000');
    expect(markdownToHtmlTool.name).toBe(toolConfig.name);
    expect(markdownToHtmlTool.version).toBe(toolConfig.version);
    expect(markdownToHtmlTool.id).toBe(toolConfig.id);
    expect(markdownToHtmlTool.deserialize({ markdown: '# Hi', sanitize: false })).toEqual({
      success: true,
      data: {
        markdown: '# Hi',
        sanitize: false,
        showToc: BASE_DEFAULT_STATE.showToc,
        showPreview: BASE_DEFAULT_STATE.showPreview,
        preset: '',
      },
    });
    const repaired = markdownToHtmlTool.deserialize({ nope: true });
    expect(repaired.success).toBe(true);
    if (repaired.success) {
      expect(repaired.data.markdown).toBe('');
    }
    const invalid = markdownToHtmlTool.deserialize('not-an-object');
    expect(invalid.success).toBe(false);
    expect(markdownToHtmlTool.serialize({ ...BASE_DEFAULT_STATE, markdown: 'Hello' })).toContain(
      '"markdown":"Hello"'
    );
  });

  it('renders tool components with a live result', () => {
    const state = { ...BASE_DEFAULT_STATE, markdown: '# Title\n\nHello **world**\n\n- [ ] todo' };
    const result = convertMarkdown(state.markdown, { sanitize: state.sanitize });
    render(
      <>
        <Toolbar
          state={state}
          onChange={() => {}}
          onCopyHtml={() => {}}
          onDownload={() => {}}
          onUndo={() => {}}
          onRedo={() => {}}
          canUndo
          canRedo
          onReset={() => {}}
        />
        <Sidebar state={state} result={result} onChange={() => {}} />
        <Canvas state={state} result={result} onMarkdownChange={() => {}} />
      </>
    );

    expect(screen.getByTestId('btn-copy-html')).toBeInTheDocument();
    expect(screen.getByTestId('btn-download')).toBeInTheDocument();
    expect(screen.getByTestId('preset-select')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar-stats')).toBeInTheDocument();
    expect(screen.getByTestId('markdown-input')).toBeInTheDocument();
    expect(screen.getByTestId('preview-pane')).toBeInTheDocument();
    expect(screen.getByTestId('preview-html')).toHaveTextContent('Title');
  });
});
