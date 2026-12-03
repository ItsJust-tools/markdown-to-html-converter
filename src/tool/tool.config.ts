import type { ToolConfig } from '@itsjust/core';

export const toolConfig: ToolConfig = {
  id: 'markdown-to-html-converter',
  name: 'Markdown to HTML Converter',
  description:
    'Convert Markdown into clean, styled HTML with a live two-pane editor and GitHub-flavored Markdown support for tables, task lists, strikethrough and autolinks, with fenced code blocks, heading IDs, table of contents, sanitization, document statistics, and copy or download of a standalone styled document — fully client-side.',
  version: '1.0.0',
  exportFormats: ['json'],
  features: {
    export: true,
    autoSave: true,
    undoRedo: true,
    sidebar: true,
    statusBar: true,
    darkMode: true,
  },
  theme: {
    accent: '#10b981',
    accentHover: '#059669',
    accentSubtle: 'rgba(16, 185, 129, 0.12)',
    brand: 'Markdown → HTML',
    icon: '📝',
  },
  shortcuts: [
    {
      title: 'Converter',
      shortcuts: [
        { keys: 'T', label: 'Toggle table of contents' },
        { keys: 'D', label: 'Download standalone HTML' },
        { keys: 'L', label: 'Toggle live preview' },
        { keys: 'S', label: 'Toggle sanitization' },
      ],
    },
  ],
};

export default toolConfig;
