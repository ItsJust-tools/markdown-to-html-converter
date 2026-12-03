# Markdown to HTML Converter

Paste Markdown, get clean styled HTML — instantly. A 100% client-side, GitHub-flavored Markdown converter with a live two-pane editor.

**Live:** [markdown-to-html-converter.itsjust.tools](https://markdown-to-html-converter.itsjust.tools)

## Features

- **Live two-pane editor** — edit Markdown on the left, watch the styled preview render on the right in real time (toggle with `L`)
- **GitHub Flavored Markdown** — tables, task lists, strikethrough, autolinks, blockquotes, fenced code blocks with language labels
- **Heading anchors** — every heading gets a GitHub-style `id`, with automatic `-1`, `-2` deduplication for repeated titles
- **Table of contents** — headings are extracted into a clickable TOC that tracks the rendered document (toggle with `T`)
- **Sanitization** — the preview is always sanitized with DOMPurify so pasted Markdown cannot inject scripts; the Copy/Download output can optionally keep raw HTML (toggle with `S`)
- **Document statistics** — words, characters, lines, paragraphs, headings, code blocks, links, tables and task lists, live in the sidebar
- **Copy HTML** — put the converted HTML on your clipboard (`C` via toolbar)
- **Download HTML** — save a standalone, fully styled HTML document that renders anywhere with zero dependencies (`D`)
- **Sample documents** — three built-in examples: Getting Started, GFM Features and Release Notes
- **Shareable state** — compressed share URLs, `.itsjust.json` import/export, autosave, undo/redo
- **100% client-side** — nothing is ever uploaded; your text stays in your browser

## Keyboard shortcuts

| Key                       | Action                     |
| ------------------------- | -------------------------- |
| `T`                       | Toggle table of contents   |
| `D`                       | Download standalone HTML   |
| `L`                       | Toggle live preview        |
| `S`                       | Toggle output sanitization |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / Redo                |
| `Ctrl+B`                  | Toggle sidebar             |
| `Ctrl+?`                  | Show shortcuts             |

## Development

```bash
npm ci
npm run build -w @itsjust/core   # build shared core first
npm run dev
npm test
```

## Deployment

```bash
docker build -t itsjust-markdown-to-html-converter .
docker run -p 3000:3000 itsjust-markdown-to-html-converter
```
