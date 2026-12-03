import { Marked, type Tokens } from 'marked';
import DOMPurify from 'dompurify';

/** GitHub-flavored Markdown options shared by the converter. */
const GFM_OPTIONS = {
  gfm: true,
  breaks: true,
} as const;

export interface TocHeading {
  depth: number;
  id: string;
  text: string;
}

export interface DocumentStats {
  characters: number;
  words: number;
  lines: number;
  paragraphs: number;
  headings: number;
  codeBlocks: number;
  links: number;
  tables: number;
  taskLists: number;
}

export interface ConversionResult {
  /** Output HTML honoring the sanitize option (for copy/download). */
  html: string;
  /** Always-sanitized HTML safe for the live preview pane. */
  previewHtml: string;
  /** Standalone styled HTML document for copy/download. */
  standaloneDocument: string;
  /** Extracted table of contents (depth, anchor id, plain text). */
  toc: TocHeading[];
  /** Document statistics of the source Markdown. */
  stats: DocumentStats;
  /** Best-effort count of HTML tags removed by sanitization. */
  sanitizedCount: number;
}

const FENCE_RE = /^\s*(```+|~~~+)/;
const ATX_RE = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const SETEXT_RE = /^\s{0,3}(=+|-+)\s*$/;

interface PurifyInstance {
  sanitize(dirty: string, config?: Record<string, unknown>): string;
}

/**
 * Get a working DOMPurify instance, or null when no DOM is available (SSR).
 * dompurify's default export is a ready instance in the browser but a
 * factory in Node, so handle both shapes.
 */
function getDomPurify(): PurifyInstance | null {
  if (typeof window === 'undefined') return null;
  const d = DOMPurify as unknown;
  if (typeof d === 'function') {
    const inst = (d as (w: Window) => PurifyInstance | null)(window);
    return inst && typeof inst.sanitize === 'function' ? inst : null;
  }
  if (d && typeof (d as PurifyInstance).sanitize === 'function') {
    return d as PurifyInstance;
  }
  return null;
}

/** Plain-text-ish line: not empty, fence, heading, blockquote, list, code or HTML. */
function isParagraphLine(line: string): boolean {
  return (
    line.trim().length > 0 &&
    !FENCE_RE.test(line) &&
    !ATX_RE.test(line) &&
    !SETEXT_RE.test(line) &&
    !/^\s{0,3}>/.test(line) &&
    !/^\s{0,3}[-*+]\s+/.test(line) &&
    !/^\s{0,3}\d+\.\s+/.test(line) &&
    !/^\s{0,3}`{3,}/.test(line) &&
    !/^\s{0,3}<\w/.test(line)
  );
}

/**
 * Collect headings (ATX and setext) in document order, skipping fenced code
 * blocks. Shared by the renderer (for `id` attributes) and the table of
 * contents so anchor ids always match.
 */
export function collectHeadings(markdown: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const seen = new Map<string, number>();
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? '';
    const fence = line.match(FENCE_RE);
    if (fence) {
      const fenceMatch = fence[1] ?? '';
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[0] ?? '';
        fenceLen = fenceMatch.length;
      } else if (
        line.trim().length >= fenceLen &&
        line.trim().replace(/[^`~]/g, '') === line.trim() &&
        line.trim()[0] === fenceChar
      ) {
        inFence = false;
      }
      continue;
    }
    if (inFence) continue;
    const atx = line.match(ATX_RE);
    if (atx) {
      headings.push(makeHeading((atx[1] ?? '').length, atx[2] ?? '', seen));
      continue;
    }
    if (SETEXT_RE.test(line) && i > 0 && isParagraphLine(lines[i - 1] ?? '')) {
      const depth = line.trim()[0] === '=' ? 1 : 2;
      headings.push(makeHeading(depth, (lines[i - 1] ?? '').trim(), seen));
    }
  }
  return headings;
}

function makeHeading(depth: number, text: string, seen: Map<string, number>): TocHeading {
  return { depth, id: slugifyHeading(text, seen), text };
}

/**
 * Build a GitHub-style heading id: lowercase, alphanumerics + hyphens,
 * deduplicated with a `-1`, `-2` suffix for repeated headings.
 */
export function slugifyHeading(text: string, seen: Map<string, number>): string {
  const base =
    text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section';
  const n = seen.get(base) ?? 0;
  seen.set(base, n + 1);
  return n === 0 ? base : `${base}-${n}`;
}

/**
 * Convert Markdown source to HTML with GFM support, unique heading ids,
 * optional sanitization and document statistics. 100% client-side.
 */
export function convertMarkdown(
  markdown: string,
  options: { sanitize: boolean }
): ConversionResult {
  const headings = collectHeadings(markdown);
  let cursor = 0;

  const marked = new Marked();
  marked.use({
    ...GFM_OPTIONS,
    renderer: {
      heading(
        this: { parser: { parseInline: (t: Tokens.Heading['tokens']) => string } },
        token: Tokens.Heading
      ) {
        const text = token.tokens ? this.parser.parseInline(token.tokens) : token.text;
        const id = headings[cursor]?.id ?? slugifyHeading(text, new Map());
        cursor += 1;
        return `<h${token.depth} id="${id}">${text}</h${token.depth}>\n`;
      },
    },
  });

  let rawHtml: string;
  try {
    rawHtml = marked.parse(markdown, { async: false }) as string;
  } catch {
    rawHtml = `<p>${escapeHtml(markdown)}</p>`;
  }

  let sanitizedCount = 0;
  // The live preview is ALWAYS sanitized so arbitrary Markdown cannot inject
  // scripts into the tool. The `sanitize` option governs the copy/download output.
  const previewHtml = sanitizeHtml(rawHtml, (n) => (sanitizedCount = n));
  const html = options.sanitize ? previewHtml : rawHtml;

  return {
    html,
    previewHtml,
    standaloneDocument: buildStandaloneDocument(markdown, previewHtml),
    toc: headings,
    stats: computeStats(markdown, rawHtml),
    sanitizedCount,
  };
}

/** Run DOMPurify and report how many tags were removed; falls back to raw input when no DOM is available. */
function sanitizeHtml(raw: string, onCount: (removed: number) => void): string {
  const purify = getDomPurify();
  if (!purify) return raw;
  try {
    const sanitized = purify.sanitize(raw, { ADD_ATTR: ['target', 'rel'] });
    if (typeof sanitized !== 'string') return raw;
    onCount(countRemovedNodes(raw, sanitized));
    return sanitized;
  } catch {
    onCount(0);
    return raw;
  }
}

/** Best-effort count of elements removed by sanitization (tag count delta). */
export function countRemovedNodes(raw: string, sanitized: string): number {
  const countTags = (value: string): number => (value.match(/<[a-z][a-z0-9-]*/gi) ?? []).length;
  return Math.max(0, countTags(raw) - countTags(sanitized));
}

/** Escape plain text for safe HTML embedding. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Compute document statistics from the Markdown source and rendered HTML. */
export function computeStats(markdown: string, html: string): DocumentStats {
  const words = (markdown.trim().match(/\S+/g) ?? []).length;
  return {
    characters: markdown.length,
    words,
    lines: markdown.split(/\r?\n/).length,
    paragraphs: (html.match(/<p[\s>]/g) ?? []).length,
    headings: (html.match(/<h[1-6][\s>]/g) ?? []).length,
    codeBlocks: (html.match(/<pre>/g) ?? []).length,
    links: (html.match(/<a[\s>]/g) ?? []).length,
    tables: (html.match(/<table[\s>]/g) ?? []).length,
    taskLists: (markdown.match(/^\s*[-*+]\s+\[( |x|X)\]\s/gm) ?? []).length,
  };
}

/** Inline preview styles applied to the two-pane preview surface. */
export const PREVIEW_CSS = `
.md-preview { font-family: -apple-system, system-ui, 'Segoe UI', sans-serif; line-height: 1.65; color: #1f2937; font-size: 15px; word-wrap: break-word; }
.md-preview h1, .md-preview h2, .md-preview h3, .md-preview h4, .md-preview h5, .md-preview h6 { margin: 1.4em 0 0.6em; font-weight: 700; line-height: 1.25; scroll-margin-top: 1rem; }
.md-preview h1 { font-size: 1.9em; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.3em; }
.md-preview h2 { font-size: 1.5em; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.3em; }
.md-preview h3 { font-size: 1.25em; }
.md-preview p, .md-preview ul, .md-preview ol, .md-preview blockquote, .md-preview pre, .md-preview table { margin: 0 0 1em; }
.md-preview ul { list-style: disc; padding-left: 1.6em; }
.md-preview ol { list-style: decimal; padding-left: 1.6em; }
.md-preview li { margin: 0.25em 0; }
.md-preview li input[type='checkbox'] { margin-right: 0.5em; accent-color: #10b981; }
.md-preview blockquote { border-left: 4px solid #10b981; background: rgba(16, 185, 129, 0.07); padding: 0.5em 1em; margin-left: 0; color: #374151; border-radius: 0 0.25rem 0.25rem 0; }
.md-preview code { background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 0.3rem; padding: 0.1em 0.35em; font-size: 0.88em; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.md-preview pre { background: #0f172a; color: #e2e8f0; border-radius: 0.5rem; padding: 1em 1.2em; overflow-x: auto; }
.md-preview pre code { background: transparent; border: 0; padding: 0; color: inherit; font-size: 0.85em; }
.md-preview pre code[class*='language-']::before { content: attr(class); display: block; margin-bottom: 0.6em; padding-bottom: 0.4em; border-bottom: 1px solid #334155; font-size: 0.75em; letter-spacing: 0.05em; text-transform: uppercase; color: #64748b; }
.md-preview table { border-collapse: collapse; width: 100%; display: block; overflow-x: auto; }
.md-preview th, .md-preview td { border: 1px solid #d1d5db; padding: 0.45em 0.8em; text-align: left; }
.md-preview th { background: #f3f4f6; font-weight: 600; }
.md-preview a { color: #0284c7; text-decoration: underline; }
.md-preview img { max-width: 100%; border-radius: 0.375rem; }
.md-preview hr { border: 0; border-top: 2px solid #e5e7eb; margin: 1.6em 0; }
.md-preview del { color: #9ca3af; }
`;

/**
 * Build a complete standalone HTML document with embedded styles so the
 * downloaded file renders the converted Markdown without any dependencies.
 */
export function buildStandaloneDocument(markdown: string, html: string): string {
  const title =
    collectHeadings(markdown).find((h) => h.depth === 1)?.text ??
    markdown
      .split(/\r?\n/)
      .find((l) => l.trim())
      ?.slice(0, 60) ??
    'Converted Document';
  const docCss = `${PREVIEW_CSS}
body { margin: 0; background: #ffffff; color: #111827; }
.page { max-width: 800px; margin: 0 auto; padding: 2.5rem 1.5rem 4rem; }
.md-preview { color: #111827; }
`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>${docCss}</style>
</head>
<body>
<main class="page md-preview">
${html}
</main>
</body>
</html>`;
}
