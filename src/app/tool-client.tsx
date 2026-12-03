'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { ToolShell, useTool, ImportExport, type ToolbarActions } from '@itsjust/core';
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import {
  toolConfig,
  templateBaseVersion,
  Canvas,
  Toolbar,
  Sidebar,
  markdownToHtmlTool,
  convertMarkdown,
} from '@/tool';
import { EMPTY_STATE, type ToolState } from '@/tool/types';

type ShortcutKey = 't' | 'd' | 'l' | 's';

/** Map a keyboard event to a shortcut key, or null when it should be ignored. */
function shortcutKey(
  event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>
): ShortcutKey | null {
  if (event.metaKey || event.ctrlKey || event.altKey) return null;
  switch (event.key.toLowerCase()) {
    case 't':
      return 't';
    case 'd':
      return 'd';
    case 'l':
      return 'l';
    case 's':
      return 's';
    default:
      return null;
  }
}

export default function ToolClient() {
  const ToolShellCompat = ToolShell as unknown as ComponentType<Record<string, unknown>> & {
    Toolbar?: ComponentType<{ children?: ReactNode }>;
    Body?: ComponentType<{ children?: ReactNode }>;
    Sidebar?: ComponentType<{ children?: ReactNode }>;
    Canvas?: ComponentType<{ children?: ReactNode }>;
    StatusBar?: ComponentType<{ children?: ReactNode }>;
  };
  const canvasRef = useRef<HTMLDivElement>(null);
  const tool = useTool<ToolState>(markdownToHtmlTool, canvasRef);
  const setToolData = tool.state.setData;
  const showToast = tool.toast;
  const [isSharing, setIsSharing] = useState(false);
  const hasLoadedSharedState = useRef(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth > 768 && toolConfig.features.sidebar
  );

  const title = toolConfig.name;
  const state = tool.state.data;
  const { canUndo, canRedo, undo, redo } = tool.state;

  // Debounced conversion keeps the preview responsive on large documents.
  const result = useMemo(
    () => convertMarkdown(state.markdown, { sanitize: state.sanitize }),
    [state.markdown, state.sanitize]
  );

  const setMarkdown = useCallback(
    (markdown: string) => setToolData((prev) => ({ ...prev, markdown, preset: '' })),
    [setToolData]
  );

  // ── Actions ──────────────────────────────────────────────────────────────
  const doCopyHtml = useCallback(async () => {
    if (!state.markdown.trim()) {
      showToast('Nothing to copy — add some Markdown first', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(result.html);
      showToast('HTML copied to clipboard', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to copy HTML';
      showToast(message, 'error');
    }
  }, [showToast, state.markdown, result.html]);

  const doDownload = useCallback(() => {
    if (!state.markdown.trim()) {
      showToast('Nothing to download — add some Markdown first', 'error');
      return;
    }
    const blob = new Blob([result.standaloneDocument], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Standalone HTML downloaded', 'success');
  }, [showToast, state.markdown, result.standaloneDocument]);

  const doReset = useCallback(() => {
    setToolData((prev) => ({
      ...EMPTY_STATE,
      sanitize: prev.sanitize,
      showToc: prev.showToc,
      showPreview: prev.showPreview,
    }));
  }, [setToolData]);

  // Latest values mirrored into refs so one stable window listener can react
  // to every key without re-subscribing on each render. Refs are refreshed in
  // an effect because React 19 forbids ref writes during render.
  const stateRef = useRef(state);
  const doDownloadRef = useRef(doDownload);
  useEffect(() => {
    stateRef.current = state;
    doDownloadRef.current = doDownload;
  }, [state, doDownload]);

  // ── Real keyboard shortcut handlers (no fake hotkeys) ─────────────────────
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = shortcutKey(event);
      if (!key) return;
      event.preventDefault();
      switch (key) {
        case 't':
          setToolData((p) => ({ ...p, showToc: !p.showToc }));
          break;
        case 'l':
          setToolData((p) => ({ ...p, showPreview: !p.showPreview }));
          break;
        case 's':
          setToolData((p) => ({ ...p, sanitize: !p.sanitize }));
          break;
        case 'd':
          doDownloadRef.current();
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setToolData]);

  // ── Shared-URL hydration ──────────────────────────────────────────────────
  useEffect(() => {
    if (hasLoadedSharedState.current) return;
    hasLoadedSharedState.current = true;
    const params = new URLSearchParams(window.location.search);
    const encodedState = params.get('state');
    if (!encodedState) return;
    try {
      const serialized = decompressFromEncodedURIComponent(encodedState);
      if (!serialized) throw new Error('Invalid shared URL');
      const parsed: unknown = JSON.parse(serialized);
      const deserialized = markdownToHtmlTool.deserialize(parsed);
      if (!deserialized.success) throw new Error(deserialized.error);
      setToolData(deserialized.data);
      showToast('Loaded document from shared URL', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load shared URL';
      showToast(message, 'error');
    }
  }, [setToolData, showToast]);

  const handleShare = useCallback(async () => {
    setIsSharing(true);
    try {
      const serialized = markdownToHtmlTool.serialize(stateRef.current);
      const encodedState = compressToEncodedURIComponent(serialized);
      if (!encodedState) throw new Error('Failed to encode state for URL');
      const url = new URL(window.location.href);
      url.searchParams.set('state', encodedState);
      url.searchParams.set('tool', toolConfig.id);
      window.history.replaceState(null, '', url.toString());

      const shareUrl = url.toString();
      if (navigator.share) {
        try {
          await navigator.share({ title, url: shareUrl });
          showToast('Shared URL ready', 'success');
          return;
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') return;
        }
      }
      await navigator.clipboard.writeText(shareUrl);
      showToast('Share URL copied to clipboard', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create share URL';
      showToast(message, 'error');
    } finally {
      setIsSharing(false);
    }
  }, [showToast, title]);

  const toolbarActions = useMemo<ToolbarActions>(
    () => ({
      onUndo: canUndo ? undo : undefined,
      onRedo: canRedo ? redo : undefined,
      canUndo,
      canRedo,
      onExport: tool.handleExport,
      onReset: doReset,
      supportedFormats: tool.supportedFormats,
    }),
    [canUndo, canRedo, undo, redo, tool.handleExport, tool.supportedFormats, doReset]
  );

  const toolbarContent = (
    <>
      <Toolbar
        state={state}
        onChange={(next) => setToolData(() => next)}
        onCopyHtml={() => void doCopyHtml()}
        onDownload={doDownload}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        onReset={doReset}
      />
      <ImportExport
        formats={tool.supportedFormats}
        onExport={tool.handleExport}
        onImport={tool.importFromFile}
        isImporting={tool.isImporting}
        onShare={handleShare}
        isSharing={isSharing}
      />
    </>
  );

  const sidebarContent = (
    <Sidebar state={state} result={result} onChange={(next) => setToolData(() => next)} />
  );

  const canvasContent = (
    <div ref={canvasRef} className="h-full min-h-0">
      <Canvas state={state} result={result} onMarkdownChange={setMarkdown} />
    </div>
  );

  const statusBarContent = (
    <>
      <span
        className={`status-slot status-slot-state ${tool.state.isDirty ? 'status-unsaved' : 'status-saved'}`}
      >
        {tool.state.isDirty ? (
          <>
            <span className="status-saving-dot" />
            Unsaved
          </>
        ) : tool.state.lastSaved ? (
          <>Saved {tool.state.lastSaved}</>
        ) : (
          'Ready'
        )}
      </span>
      <span className="status-slot">
        {result.stats.words} words · {result.stats.headings} headings
      </span>
      <span className="status-slot">{state.sanitize ? 'Sanitized' : 'Raw output'}</span>
      <span className="status-slot status-slot-tool-version">Tool v{toolConfig.version}</span>
      <span className="status-slot status-slot-template-version">
        Template v{templateBaseVersion}
      </span>
    </>
  );

  const hasLegacySections = Boolean(
    ToolShellCompat.Toolbar &&
    ToolShellCompat.Body &&
    ToolShellCompat.Sidebar &&
    ToolShellCompat.Canvas &&
    ToolShellCompat.StatusBar
  );

  return (
    <ToolShellCompat
      config={toolConfig}
      actions={toolbarActions}
      sidebarOpen={sidebarOpen}
      onSidebarChange={setSidebarOpen}
      toolbar={toolbarContent}
      sidebar={sidebarContent}
      canvas={canvasContent}
      statusBar={statusBarContent}
    >
      {hasLegacySections
        ? (() => {
            const ToolbarSection = ToolShellCompat.Toolbar as ComponentType<{
              children?: ReactNode;
            }>;
            const BodySection = ToolShellCompat.Body as ComponentType<{ children?: ReactNode }>;
            const SidebarSection = ToolShellCompat.Sidebar as ComponentType<{
              children?: ReactNode;
            }>;
            const CanvasSection = ToolShellCompat.Canvas as ComponentType<{
              children?: ReactNode;
            }>;
            const StatusBarSection = ToolShellCompat.StatusBar as ComponentType<{
              children?: ReactNode;
            }>;
            return (
              <>
                <ToolbarSection>{toolbarContent}</ToolbarSection>
                <BodySection>
                  <SidebarSection>{sidebarContent}</SidebarSection>
                  <CanvasSection>{canvasContent}</CanvasSection>
                </BodySection>
                <StatusBarSection>{statusBarContent}</StatusBarSection>
              </>
            );
          })()
        : null}
    </ToolShellCompat>
  );
}
