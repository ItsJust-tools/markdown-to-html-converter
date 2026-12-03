'use client';

import React from 'react';
import { PREVIEW_CSS, type ConversionResult } from '../convert';
import type { ToolState } from '../types';

interface CanvasProps {
  state: ToolState;
  result: ConversionResult;
  onMarkdownChange: (markdown: string) => void;
}

/**
 * Two-pane editor: raw Markdown on the left, live styled preview on the
 * right. The whole surface is the tool canvas (full-space layout) and the
 * preview styles are injected so the rendered document looks like the
 * standalone download.
 */
export const Canvas: React.FC<CanvasProps> = ({ state, result, onMarkdownChange }) => {
  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="tool-canvas">
      <style>{PREVIEW_CSS}</style>
      <div
        className={`grid min-h-0 flex-1 gap-0 overflow-hidden ${
          state.showPreview ? 'md:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        <section className="flex min-h-0 flex-col border-r border-gray-200 dark:border-gray-800">
          <header className="flex items-center justify-between border-b border-gray-200 px-3 py-2 dark:border-gray-800">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Markdown
            </h2>
            <span className="text-[11px] tabular-nums text-gray-400 dark:text-gray-500">
              {result.stats.words} words · {result.stats.lines} lines
            </span>
          </header>
          <div className="min-h-0 flex-1 p-2">
            <textarea
              value={state.markdown}
              onChange={(e) => onMarkdownChange(e.target.value)}
              placeholder="Type or paste Markdown here…"
              aria-label="Markdown input"
              data-testid="markdown-input"
              spellCheck={false}
              className="h-full min-h-[200px] w-full resize-none rounded-lg border border-gray-200 bg-white p-3 font-mono text-sm leading-relaxed text-gray-900 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-emerald-500"
            />
          </div>
        </section>

        {state.showPreview && (
          <section className="flex min-h-0 flex-col">
            <header className="flex items-center justify-between border-b border-gray-200 px-3 py-2 dark:border-gray-800">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Preview
              </h2>
              <span className="text-[11px] text-gray-400 dark:text-gray-500">
                {state.sanitize ? 'sanitized' : 'raw output'}
              </span>
            </header>
            <div className="flex min-h-0 flex-1">
              {state.showToc && result.toc.length > 0 && (
                <nav
                  className="hidden w-48 shrink-0 overflow-y-auto border-r border-gray-200 p-2 lg:block dark:border-gray-800"
                  aria-label="Table of contents"
                  data-testid="toc-nav"
                >
                  <ul className="space-y-0.5 text-xs">
                    {result.toc.map((h) => (
                      <li key={h.id} style={{ paddingLeft: `${(h.depth - 1) * 0.75}rem` }}>
                        <a
                          href={`#${h.id}`}
                          className="block truncate rounded px-1.5 py-1 text-gray-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-gray-300 dark:hover:bg-emerald-900/30 dark:hover:text-emerald-300"
                          data-testid={`toc-link-${h.id}`}
                        >
                          {h.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
              <div
                className="min-h-0 flex-1 overflow-y-auto p-4"
                role="region"
                aria-label="Rendered HTML preview"
                data-testid="preview-pane"
              >
                {state.markdown.trim() ? (
                  <div
                    className="md-preview"
                    data-testid="preview-html"
                    dangerouslySetInnerHTML={{ __html: result.previewHtml }}
                  />
                ) : (
                  <p className="text-sm text-gray-400 dark:text-gray-500">
                    The rendered HTML will appear here as you type.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
