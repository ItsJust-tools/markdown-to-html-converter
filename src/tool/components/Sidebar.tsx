'use client';

import React from 'react';
import { PRESETS, stateFromPreset, type ToolState } from '../types';
import { type ConversionResult } from '../convert';

interface SidebarProps {
  state: ToolState;
  result: ConversionResult;
  onChange: (next: ToolState) => void;
}

const toggleBtn =
  'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ' +
  'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800';
const toggleOn = 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-900/40';
const badgeOn = 'bg-emerald-600 text-white dark:bg-emerald-500';
const badgeOff = 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300';

export const Sidebar: React.FC<SidebarProps> = ({ state, result, onChange }) => {
  const stats = result.stats;
  const statsItems: Array<[string, number | string]> = [
    ['Characters', stats.characters],
    ['Words', stats.words],
    ['Lines', stats.lines],
    ['Paragraphs', stats.paragraphs],
    ['Headings', stats.headings],
    ['Code blocks', stats.codeBlocks],
    ['Links', stats.links],
    ['Tables', stats.tables],
    ['Task items', stats.taskLists],
  ];

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3 text-sm">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Sample documents
        </h3>
        <ul className="space-y-1" aria-label="Sample documents">
          {PRESETS.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() =>
                  onChange(
                    state.preset === p.id
                      ? { ...state, preset: '' }
                      : stateFromPreset(p.id, {
                          sanitize: state.sanitize,
                          showToc: state.showToc,
                          showPreview: state.showPreview,
                        })
                  )
                }
                aria-pressed={state.preset === p.id}
                data-testid={`sidebar-preset-${p.id}`}
                className={`${toggleBtn} ${state.preset === p.id ? toggleOn : ''}`}
              >
                <span className="flex flex-col">
                  <span className="font-medium">{p.label}</span>
                  <span className="text-[11px] font-normal text-gray-500 dark:text-gray-400">
                    {p.description}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Options
        </h3>
        <ul className="space-y-1" aria-label="Conversion options">
          <li>
            <button
              type="button"
              aria-pressed={state.sanitize}
              onClick={() => onChange({ ...state, sanitize: !state.sanitize })}
              data-testid="sidebar-sanitize"
              className={`${toggleBtn} ${state.sanitize ? toggleOn : ''}`}
            >
              <span>Sanitize output</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  state.sanitize ? badgeOn : badgeOff
                }`}
              >
                {state.sanitize ? 'ON' : 'OFF'}
              </span>
            </button>
          </li>
          <li>
            <button
              type="button"
              aria-pressed={state.showToc}
              onClick={() => onChange({ ...state, showToc: !state.showToc })}
              data-testid="sidebar-toc"
              className={`${toggleBtn} ${state.showToc ? toggleOn : ''}`}
            >
              <span>Show table of contents</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  state.showToc ? badgeOn : badgeOff
                }`}
              >
                {state.showToc ? 'ON' : 'OFF'}
              </span>
            </button>
          </li>
          <li>
            <button
              type="button"
              aria-pressed={state.showPreview}
              onClick={() => onChange({ ...state, showPreview: !state.showPreview })}
              data-testid="sidebar-preview"
              className={`${toggleBtn} ${state.showPreview ? toggleOn : ''}`}
            >
              <span>Show live preview</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  state.showPreview ? badgeOn : badgeOff
                }`}
              >
                {state.showPreview ? 'ON' : 'OFF'}
              </span>
            </button>
          </li>
        </ul>
        {state.sanitize && result.sanitizedCount > 0 && (
          <p
            className="mt-2 text-[11px] text-amber-600 dark:text-amber-400"
            data-testid="sidebar-sanitized-count"
          >
            Sanitization removed {result.sanitizedCount} element(s) from the output.
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Document statistics
        </h3>
        <dl className="grid grid-cols-2 gap-1.5" data-testid="sidebar-stats">
          {statsItems.map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-900"
            >
              <dt className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {label}
              </dt>
              <dd className="text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-auto">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Keyboard shortcuts
        </h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li className="flex justify-between gap-2">
            <span>Undo / Redo</span>
            <kbd className="font-mono text-[11px] text-gray-500 dark:text-gray-400">
              Ctrl+Z / Ctrl+Shift+Z
            </kbd>
          </li>
          <li className="flex justify-between gap-2">
            <span>Table of contents</span>
            <kbd className="font-mono text-[11px] text-gray-500 dark:text-gray-400">T</kbd>
          </li>
          <li className="flex justify-between gap-2">
            <span>Download HTML</span>
            <kbd className="font-mono text-[11px] text-gray-500 dark:text-gray-400">D</kbd>
          </li>
          <li className="flex justify-between gap-2">
            <span>Live preview</span>
            <kbd className="font-mono text-[11px] text-gray-500 dark:text-gray-400">L</kbd>
          </li>
          <li className="flex justify-between gap-2">
            <span>Sanitize</span>
            <kbd className="font-mono text-[11px] text-gray-500 dark:text-gray-400">S</kbd>
          </li>
          <li className="flex justify-between gap-2">
            <span>Shortcuts list</span>
            <kbd className="font-mono text-[11px] text-gray-500 dark:text-gray-400">Ctrl+?</kbd>
          </li>
        </ul>
        <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">
          Preview styles are embedded in the standalone document so it renders identically anywhere.
        </p>
      </section>
    </div>
  );
};
