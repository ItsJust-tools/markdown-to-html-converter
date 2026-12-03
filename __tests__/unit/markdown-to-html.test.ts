import { describe, it, expect } from 'vitest';
import {
  collectHeadings,
  convertMarkdown,
  countRemovedNodes,
  computeStats,
  escapeHtml,
  slugifyHeading,
  buildStandaloneDocument,
} from '@/tool/convert';
import {
  serializeState,
  deserializeState,
  roundTrips,
  markdownToHtmlTool,
} from '@/tool/tool-definition';
import {
  DEFAULT_STATE,
  EMPTY_STATE,
  PRESETS,
  presetById,
  stateFromPreset,
  type ToolState,
} from '@/tool/types';
import { isState, PRESET_OPTIONS } from '@/tool/ui-shared';

describe('slugifyHeading', () => {
  it('produces github-style slugs', () => {
    const seen = new Map<string, number>();
    expect(slugifyHeading('Hello World', seen)).toBe('hello-world');
    expect(slugifyHeading('Ünïcode & Symbols!', seen)).toBe('ünïcode-symbols');
    expect(slugifyHeading('  Spaced   Out  ', seen)).toBe('spaced-out');
  });

  it('deduplicates repeated headings with numeric suffixes', () => {
    const seen = new Map<string, number>();
    expect(slugifyHeading('Intro', seen)).toBe('intro');
    expect(slugifyHeading('Intro', seen)).toBe('intro-1');
    expect(slugifyHeading('INTRO', seen)).toBe('intro-2');
  });

  it('falls back to section for empty slugs', () => {
    const seen = new Map<string, number>();
    expect(slugifyHeading('!!!', seen)).toBe('section');
  });
});

describe('collectHeadings', () => {
  it('collects ATX and setext headings in order with ids', () => {
    const md = [
      '# Title',
      '',
      'Setext H1',
      '=======',
      '',
      '## Sub',
      '',
      'Text with a #not heading inside a paragraph line.',
    ].join('\n');
    const headings = collectHeadings(md);
    expect(headings.map((h) => h.depth)).toEqual([1, 1, 2]);
    expect(headings[0]?.id).toBe('title');
    expect(headings[0]?.text).toBe('Title');
    expect(headings[1]?.id).toBe('setext-h1');
    expect(headings[2]?.text).toBe('Sub');
  });

  it('skips headings inside fenced code blocks', () => {
    const md = '```\n# not a heading\n```\n\n# Real';
    const headings = collectHeadings(md);
    expect(headings).toHaveLength(1);
    expect(headings[0]?.id).toBe('real');
  });
});

describe('convertMarkdown', () => {
  it('converts GFM markdown with heading ids and preview html', () => {
    const md = [
      '# Release Notes',
      '',
      'Hello **bold** and [link](https://example.com) plus autolink https://openclaw.ai',
      '',
      '| A | B |',
      '| - | - |',
      '| 1 | 2 |',
      '',
      '- [x] done',
      '- [ ] todo',
      '',
      '~~struck~~',
    ].join('\n');
    const result = convertMarkdown(md, { sanitize: true });

    expect(result.html).toContain('<h1 id="release-notes">Release Notes</h1>');
    expect(result.html).toContain('<strong>bold</strong>');
    expect(result.html).toContain('<table');
    expect(result.html).toContain('type="checkbox"');
    expect(result.html).toContain('<del>struck</del>');
    expect(result.html).toContain('https://example.com');
    expect(result.toc).toHaveLength(1);
    expect(result.toc[0]).toEqual({ depth: 1, id: 'release-notes', text: 'Release Notes' });
    expect(result.toc.length).toBe(1);
    expect(result.stats.headings).toBe(1);
    expect(result.stats.tables).toBe(1);
    expect(result.stats.taskLists).toBe(2);
    expect(result.stats.links).toBeGreaterThanOrEqual(2);
    expect(result.standaloneDocument).toContain('<!DOCTYPE html>');
    expect(result.standaloneDocument).toContain('Release Notes');
  });

  it('renders fenced code blocks with language labels', () => {
    const md = '```js\nconst x = 1;\n```';
    const result = convertMarkdown(md, { sanitize: true });
    expect(result.html).toContain('<pre><code');
    expect(result.html).toContain('language-js');
    expect(result.stats.codeBlocks).toBe(1);
  });

  it('keeps raw html in output when sanitize is off but sanitizes the preview', () => {
    const md = 'Hello <script>alert(1)</script> world';
    const result = convertMarkdown(md, { sanitize: false });
    expect(result.html).toContain('<script>');
    expect(result.previewHtml).not.toContain('<script>');
    expect(result.sanitizedCount).toBeGreaterThan(0);
  });

  it('sanitizes copy/download output when sanitize is on', () => {
    const md = 'Hello <script>alert(1)</script> world';
    const result = convertMarkdown(md, { sanitize: true });
    expect(result.html).not.toContain('<script>');
  });

  it('handles empty input', () => {
    const result = convertMarkdown('', { sanitize: true });
    expect(result.html).toBe('');
    expect(result.toc).toEqual([]);
    expect(result.stats.words).toBe(0);
    expect(result.standaloneDocument).toContain('Converted Document');
  });

  it('assigns unique ids to duplicate headings', () => {
    const md = '# Intro\n\nBody\n\n# Intro';
    const result = convertMarkdown(md, { sanitize: true });
    expect(result.html).toContain('id="intro"');
    expect(result.html).toContain('id="intro-1"');
    expect(result.toc.map((h) => h.id)).toEqual(['intro', 'intro-1']);
  });

  it('builds standalone document title from first non-empty line when no h1', () => {
    const doc = buildStandaloneDocument('Some plain text\nmore', '<p>x</p>');
    expect(doc).toContain('<title>Some plain text</title>');
  });
});

describe('countRemovedNodes', () => {
  it('counts tag removals', () => {
    expect(countRemovedNodes('<div><script></script></div>', '<div></div>')).toBe(1);
    // closing tags are not counted; removals are measured on opening tags
    expect(countRemovedNodes('<div><a></a><a></a></div>', '<div></div>')).toBe(2);
    expect(countRemovedNodes('<p>plain</p>', '<p>plain</p>')).toBe(0);
    expect(countRemovedNodes('', '')).toBe(0);
  });
});

describe('escapeHtml', () => {
  it('escapes all html special characters', () => {
    expect(escapeHtml('<a href="x">&\'</a>')).toBe(
      '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;'
    );
  });
});

describe('computeStats', () => {
  it('computes word, line, paragraph and structure counts', () => {
    const md = 'one two three\n\nfour five';
    const html =
      '<p>one two three</p>\n<p>four five</p>\n<h2>x</h2>\n<pre><code></code></pre>\n<a href="#">l</a>\n<table><tr><td>c</td></tr></table>';
    const stats = computeStats(md, html);
    expect(stats.words).toBe(5);
    expect(stats.characters).toBe(md.length);
    expect(stats.lines).toBe(3);
    expect(stats.paragraphs).toBe(2);
    expect(stats.headings).toBe(1);
    expect(stats.codeBlocks).toBe(1);
    expect(stats.links).toBe(1);
    expect(stats.tables).toBe(1);
    expect(stats.taskLists).toBe(0);
  });

  it('handles empty markdown without crashing', () => {
    const stats = computeStats('', '');
    expect(stats.words).toBe(0);
    expect(stats.lines).toBe(1);
  });
});

describe('tool-definition state', () => {
  it('serializes to compact json with all fields', () => {
    const state: ToolState = {
      markdown: '# T',
      sanitize: false,
      showToc: true,
      showPreview: false,
      preset: 'gfm',
    };
    const json = serializeState(state);
    expect(json).toContain('"markdown":"# T"');
    expect(json).toContain('"sanitize":false');
    expect(json).toContain('"preset":"gfm"');
    expect(roundTrips(state)).toBe(true);
  });

  it('deserializes valid partial payloads with defaults', () => {
    const result = deserializeState({ markdown: 'x', sanitize: 1, showToc: 'yes' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.markdown).toBe('x');
      expect(result.data.sanitize).toBe(EMPTY_STATE.sanitize);
      expect(result.data.showToc).toBe(EMPTY_STATE.showToc);
    }
  });

  it('rejects non-object payloads', () => {
    for (const bad of ['str', 42, null, [], undefined]) {
      const result = deserializeState(bad);
      expect(result.success).toBe(false);
    }
  });

  it('recovers from invalid preset ids and truncates oversized markdown', () => {
    const result = deserializeState({ preset: 'nope', markdown: 'a'.repeat(2_000_000) });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.preset).toBe('');
      expect(result.data.markdown).toHaveLength(1_000_000);
    }
  });

  it('exposes tool metadata and round-trips default state', () => {
    expect(markdownToHtmlTool.initialState.markdown).toBe(DEFAULT_STATE.markdown);
    expect(roundTrips(DEFAULT_STATE)).toBe(true);
  });
});

describe('presets', () => {
  it('exposes three distinct presets', () => {
    expect(PRESETS.map((p) => p.id)).toEqual(['welcome', 'gfm', 'document']);
    for (const preset of PRESETS) {
      expect(preset.markdown.length).toBeGreaterThan(10);
    }
  });

  it('stateFromPreset returns a preset state or defaults for unknown ids', () => {
    const gfm = stateFromPreset('gfm');
    expect(gfm.preset).toBe('gfm');
    expect(gfm.markdown).toBe(PRESETS.find((p) => p.id === 'gfm')?.markdown);
    const unknown = stateFromPreset('nope');
    expect(unknown.preset).toBe('nope');
    expect(unknown.markdown).toBe(EMPTY_STATE.markdown);
  });

  it('presetById resolves known ids', () => {
    expect(presetById('welcome')?.label).toBeTruthy();
    expect(presetById('missing')).toBeUndefined();
  });

  it('keeps toggles from the keep argument in stateFromPreset', () => {
    const next = stateFromPreset('gfm', { sanitize: false, showPreview: false });
    expect(next.sanitize).toBe(false);
    expect(next.showPreview).toBe(false);
    expect(next.preset).toBe('gfm');
  });
});

describe('ui-shared', () => {
  it('maps presets to options and guards state shape', () => {
    expect(PRESET_OPTIONS.map((o) => o.id)).toEqual(['welcome', 'gfm', 'document']);
    expect(isState({ ...DEFAULT_STATE })).toBe(true);
    expect(isState({ markdown: 123 })).toBe(false);
    expect(isState(null)).toBe(false);
    expect(isState('str')).toBe(false);
    expect(isState([])).toBe(false);
  });
});
