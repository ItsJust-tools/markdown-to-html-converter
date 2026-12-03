'use client';

import React from 'react';
import { PRESET_OPTIONS } from '../ui-shared';
import { stateFromPreset, type ToolState } from '../types';

interface ToolbarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onCopyHtml: () => void;
  onDownload: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onReset: () => void;
}

const btn =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ' +
  'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800';
const btnActive =
  'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-900/40 dark:text-emerald-200';
const btnPrimary =
  'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-500 dark:bg-emerald-600 dark:hover:bg-emerald-500';

export const Toolbar: React.FC<ToolbarProps> = ({
  state,
  onChange,
  onCopyHtml,
  onDownload,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onReset,
}) => {
  return (
    <div
      className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
      role="toolbar"
      aria-label="Markdown converter actions"
    >
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Sample document">
        <label htmlFor="preset-select" className="sr-only">
          Sample document
        </label>
        <select
          id="preset-select"
          value={state.preset}
          onChange={(e) => {
            const value = e.target.value;
            if (value === '') {
              onChange({ ...state, preset: '' });
              return;
            }
            onChange(
              stateFromPreset(value, {
                sanitize: state.sanitize,
                showToc: state.showToc,
                showPreview: state.showPreview,
              })
            );
          }}
          className={`${btn} cursor-pointer`}
          data-testid="preset-select"
        >
          <option value="">Sample documents…</option>
          {PRESET_OPTIONS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Edit">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          className={`${btn} disabled:cursor-not-allowed disabled:opacity-40`}
          data-testid="btn-undo"
        >
          ↶ Undo
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          className={`${btn} disabled:cursor-not-allowed disabled:opacity-40`}
          data-testid="btn-redo"
        >
          ↷ Redo
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="View">
        <button
          type="button"
          aria-pressed={state.sanitize}
          onClick={() => onChange({ ...state, sanitize: !state.sanitize })}
          title="Toggle sanitization (S)"
          className={`${btn} ${state.sanitize ? btnActive : ''}`}
          data-testid="btn-sanitize"
        >
          Sanitize
        </button>
        <button
          type="button"
          aria-pressed={state.showToc}
          onClick={() => onChange({ ...state, showToc: !state.showToc })}
          title="Toggle table of contents (T)"
          className={`${btn} ${state.showToc ? btnActive : ''}`}
          data-testid="btn-toc"
        >
          Contents
        </button>
        <button
          type="button"
          aria-pressed={state.showPreview}
          onClick={() => onChange({ ...state, showPreview: !state.showPreview })}
          title="Toggle live preview (L)"
          className={`${btn} ${state.showPreview ? btnActive : ''}`}
          data-testid="btn-preview"
        >
          Preview
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Output">
        <button
          type="button"
          onClick={onCopyHtml}
          aria-label="Copy HTML to clipboard"
          title="Copy HTML to clipboard"
          className={btn}
          data-testid="btn-copy-html"
        >
          Copy HTML
        </button>
        <button
          type="button"
          onClick={onDownload}
          aria-label="Download standalone HTML document"
          title="Download standalone HTML (D)"
          className={`${btn} ${btnPrimary}`}
          data-testid="btn-download"
        >
          ⬇ Download HTML
        </button>
        <button
          type="button"
          onClick={onReset}
          aria-label="Clear and reset editor"
          title="Clear / reset"
          className={btn}
          data-testid="btn-reset"
        >
          Reset
        </button>
      </div>
    </div>
  );
};
