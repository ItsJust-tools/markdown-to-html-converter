export interface Preset {
  id: string;
  label: string;
  description: string;
  markdown: string;
}

export interface ToolState {
  /** Raw Markdown source in the editor pane. */
  markdown: string;
  /** Sanitize the converted HTML (strips scripts/event handlers). */
  sanitize: boolean;
  /** Show the table of contents panel in the preview pane. */
  showToc: boolean;
  /** Show the live rendered preview (false = editor only). */
  showPreview: boolean;
  /** Currently selected sample preset id. */
  preset: string;
}

export const EMPTY_STATE: ToolState = {
  markdown: '',
  sanitize: true,
  showToc: true,
  showPreview: true,
  preset: '',
};

export const PRESETS: Preset[] = [
  {
    id: 'welcome',
    label: 'Getting Started',
    description: 'Headings, emphasis, links and a quote',
    markdown: `# Markdown to HTML

Paste **GitHub-flavored Markdown** on the left — clean, styled HTML appears on the right *instantly*.

Everything runs in your browser. Nothing is uploaded.

> Tip: press \`Ctrl+Z\` / \`Ctrl+Shift+Z\` to undo and redo edits, or open the shortcuts list with \`Ctrl+?\`.

Try the **Sample documents** in the toolbar to load a richer example.
`,
  },
  {
    id: 'gfm',
    label: 'GFM Features',
    description: 'Tables, task lists, strikethrough, autolinks, code',
    markdown: `# GitHub Flavored Markdown

## Task List

- [x] Live two-pane editor
- [x] Tables, strikethrough, autolinks
- [ ] Your next idea

## Table

| Feature      | Status | Notes                        |
| ------------ | :----: | ---------------------------- |
| Tables       |   ✅   | Aligned columns              |
| Task lists   |   ✅   | Rendered as checkboxes       |
| Strikethrough|   ✅   | ~~Like this~~                |
| Autolinks    |   ✅   | https://itsjust.tools        |

## Fenced Code

\`\`\`js
function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet('world'));
\`\`\`

Inline code: \`npm run build\` and ~~deprecated syntax~~.
`,
  },
  {
    id: 'document',
    label: 'Release Notes',
    description: 'A full document with headings and links',
    markdown: `# Release Notes — v1.0.0

## Overview

The Markdown to HTML Converter ships with a complete set of document
features. This sample exercises the heading anchor system.

## New Features

- Fenced code blocks with language tags
- Heading IDs with automatic deduplication
- Table of contents extraction
- Document statistics
- Copy HTML and standalone download

### Performance

Conversion is fully client-side and debounced, so the preview stays
responsive even on large documents.

### Links

Read the [usage guide](https://example.com/guide) or file an issue at
https://example.com/issues.

## Changelog

1. Added table of contents
2. Added document statistics
3. Fixed heading deduplication

> Breaking change: none in this release.
`,
  },
];

export function presetById(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

export function stateFromPreset(id: string, keep: Partial<ToolState> = {}): ToolState {
  const preset = presetById(id);
  return {
    ...EMPTY_STATE,
    preset: id,
    markdown: preset?.markdown ?? '',
    ...keep,
  };
}

export const DEFAULT_STATE: ToolState = stateFromPreset('welcome');
