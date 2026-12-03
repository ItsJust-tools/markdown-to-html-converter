import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ReactNode } from 'react';
import ToolClient from '@/app/tool-client';
import ToolClientWrapper from '@/app/tool-client-wrapper';

const toolState = {
  markdown: '# Hello\n\nWorld',
  sanitize: true,
  showToc: true,
  showPreview: true,
  preset: '',
};

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="dynamic-tool-client">dynamic-tool-client</div>,
}));

const mockSetData = vi.fn();
const mockToast = vi.fn();
const mockHandleExport = vi.fn();
const mockImport = vi.fn();

vi.mock('@itsjust/core', () => ({
  ToolShell: ({ toolbar, sidebar, canvas, statusBar }: Record<string, unknown>) => (
    <div>
      <div>{toolbar as ReactNode}</div>
      <div>{sidebar as ReactNode}</div>
      <div>{canvas as ReactNode}</div>
      <div>{statusBar as ReactNode}</div>
    </div>
  ),
  ImportExport: ({ onShare }: { onShare?: () => void }) => (
    <button type="button" onClick={onShare}>
      trigger-share
    </button>
  ),
  useTool: () => ({
    state: {
      data: toolState,
      setData: mockSetData,
      isDirty: false,
      lastSaved: 'just now',
      canUndo: true,
      canRedo: false,
      undo: vi.fn(),
      redo: vi.fn(),
    },
    toast: mockToast,
    supportedFormats: ['json'],
    handleExport: mockHandleExport,
    importFromFile: mockImport,
    isImporting: false,
  }),
}));

vi.mock('@/tool', () => ({
  toolConfig: {
    id: 'markdown-to-html-converter',
    name: 'Markdown to HTML Converter',
    version: '1.0.0',
    features: { sidebar: true },
    theme: { brand: 'Markdown to HTML Converter' },
  },
  templateBaseVersion: '1.1.0',
  Canvas: ({ state }: { state: Record<string, unknown> }) => (
    <div>canvas:{String(state.markdown)}</div>
  ),
  Toolbar: () => <div>toolbar</div>,
  Sidebar: () => <div>sidebar</div>,
  markdownToHtmlTool: {
    serialize: (s: unknown) => JSON.stringify(s),
    deserialize: () => ({ success: true, data: toolState }),
  },
  convertMarkdown: (markdown: string) => ({
    html: `<p>${markdown}</p>`,
    previewHtml: `<p>${markdown}</p>`,
    standaloneDocument: `<!doctype html><html><body><p>${markdown}</p></body></html>`,
    stats: {
      characters: markdown.length,
      words: 1,
      lines: 1,
      paragraphs: 1,
      headings: 1,
      codeBlocks: 0,
      links: 0,
      tables: 0,
      taskLists: 0,
    },
    toc: [],
    sanitizedCount: 0,
  }),
}));

vi.mock('@/tool/types', () => ({
  EMPTY_STATE: {
    markdown: '',
    sanitize: true,
    showToc: true,
    showPreview: true,
    preset: '',
  },
}));

describe('app client and help page', () => {
  beforeEach(() => {
    mockSetData.mockReset();
    mockToast.mockReset();
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    Object.defineProperty(navigator, 'share', {
      writable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    window.history.replaceState(null, '', 'http://localhost:3000/?state=e30%3D');
  });

  it('renders dynamic tool client wrapper', () => {
    render(<ToolClientWrapper />);
    expect(screen.getByTestId('dynamic-tool-client')).toBeInTheDocument();
  });

  it('renders the tool shell with toolbar, sidebar and canvas', () => {
    render(<ToolClient />);
    expect(screen.getByText('toolbar')).toBeInTheDocument();
    expect(screen.getByText('sidebar')).toBeInTheDocument();
    expect(screen.getByText(/canvas:/)).toBeInTheDocument();
  });

  it('handles share flow in tool client', async () => {
    render(<ToolClient />);

    expect(screen.getByText('toolbar')).toBeInTheDocument();
    fireEvent.click(screen.getByText('trigger-share'));

    expect(mockToast).toHaveBeenCalled();
  });

  it('shows word/heading counts in the status bar', () => {
    render(<ToolClient />);
    expect(screen.getByText(/1 words · 1 headings/)).toBeInTheDocument();
  });
});
