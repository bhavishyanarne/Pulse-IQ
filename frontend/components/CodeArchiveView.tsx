import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  RefreshCw,
  Search,
} from 'lucide-react';
import { downloadArchiveBlob, fetchSourceTree } from '../api/pulseClient';
import { formatBytes } from '../data/initialReadings';
import type { SourceFileEntry, SourceTreeResponse } from '../types/pulse';

type LayerFilter = 'All' | 'Frontend' | 'Backend' | 'Database' | 'Config & Docs';

export default function CodeArchiveView() {
  const [tree, setTree] = useState<SourceTreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePath, setActivePath] = useState<string>('frontend/App.tsx');
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [layerFilter, setLayerFilter] = useState<LayerFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [includeAssets, setIncludeAssets] = useState(true);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const loadSourceTree = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSourceTree();
      setTree(data);
      setSelectedPaths(new Set(data.files.map((f) => f.path)));
      if (data.files.length > 0 && !data.files.some((f) => f.path === activePath)) {
        setActivePath(data.files[0].path);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch project source tree.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSourceTree();
  }, []);

  const visibleFiles = useMemo(() => {
    if (!tree) return [];
    const q = searchQuery.trim().toLowerCase();
    return tree.files.filter((file) => {
      if (!includeAssets && file.isBinary) return false;
      if (layerFilter !== 'All') {
        if (layerFilter === 'Config & Docs') {
          if (file.category !== 'Config & Docs' && file.category !== 'Assets') return false;
        } else if (file.category !== layerFilter) {
          return false;
        }
      }
      if (!q) return true;
      return file.path.toLowerCase().includes(q) || file.category.toLowerCase().includes(q);
    });
  }, [tree, searchQuery, includeAssets, layerFilter]);

  const activeFile: SourceFileEntry | undefined = useMemo(() => {
    if (!tree) return undefined;
    return tree.files.find((f) => f.path === activePath) ?? visibleFiles[0];
  }, [tree, activePath, visibleFiles]);

  const selectedList = useMemo(() => {
    if (!tree) return [];
    return tree.files.filter(
      (f) => selectedPaths.has(f.path) && (includeAssets || !f.isBinary)
    );
  }, [tree, selectedPaths, includeAssets]);

  const selectedBytes = useMemo(
    () => selectedList.reduce((sum, f) => sum + f.size, 0),
    [selectedList]
  );

  const toggleFileSelection = (filePath: string) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(filePath)) next.delete(filePath);
      else next.add(filePath);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (!tree) return;
    setSelectedPaths(new Set(tree.files.map((f) => f.path)));
  };

  const handleClearSelection = () => {
    setSelectedPaths(new Set());
  };

  const handleCopyContent = async (file: SourceFileEntry) => {
    if (!file.content) return;
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedPath(file.path);
      window.setTimeout(() => setCopiedPath(null), 1600);
    } catch {
      // Clipboard write unavailable in restricted context
    }
  };

  const handleDownloadZip = async () => {
    if (selectedList.length === 0) return;
    setDownloading(true);
    try {
      const allSelected = tree && selectedList.length === tree.files.length && includeAssets;
      const blob = await downloadArchiveBlob({
        includeAssets,
        paths: allSelected ? undefined : selectedList.map((f) => f.path),
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'pulse-iq-code.zip';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      const zip = new JSZip();
      const folder = zip.folder('pulse-iq');
      if (folder) {
        for (const item of selectedList) {
          if (item.content !== undefined) {
            folder.file(item.path, item.content);
          }
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'pulse-iq-code.zip';
        anchor.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
        <div className="h-96 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
      </div>
    );
  }

  if (error || !tree) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Unable to load project source files
        </h2>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {error ?? 'Source archive endpoint did not respond.'}
        </p>
        <button
          type="button"
          onClick={() => void loadSourceTree()}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const lines = activeFile?.content ? activeFile.content.split('\n') : [];

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Packaged Files
          </div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {selectedList.length} / {tree.totalFiles} files
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Frontend · Backend · Database · Config
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Uncompressed Payload
          </div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {formatBytes(selectedBytes)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Complete runnable codebase
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Archive Output
            </div>
            <div className="mt-1.5 text-sm font-mono font-medium text-slate-900 dark:text-slate-100">
              pulse-iq-code.zip
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleDownloadZip()}
            disabled={downloading || selectedList.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Packaging...' : 'Download .zip'}
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden min-h-[560px]">
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['All', 'Frontend', 'Backend', 'Database', 'Config & Docs'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLayerFilter(tab)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    layerFilter === tab
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter project files..."
                aria-label="Filter project files"
                className="w-full pl-9 pr-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="font-medium text-sky-600 dark:text-sky-400 hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  Clear
                </button>
              </div>
              <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeAssets}
                  onChange={(e) => setIncludeAssets(e.target.checked)}
                  className="rounded border-slate-300 accent-sky-600"
                />
                <span>Assets</span>
              </label>
            </div>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 overflow-y-auto max-h-[480px] flex-1">
            {visibleFiles.map((file) => {
              const isSelected = selectedPaths.has(file.path);
              const isActive = activeFile?.path === file.path;

              return (
                <li
                  key={file.path}
                  className={`flex items-center gap-3 px-4 py-2.5 text-xs transition-colors ${
                    isActive
                      ? 'bg-sky-50/80 dark:bg-sky-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleFileSelection(file.path)}
                    aria-label={`Include ${file.path} in zip`}
                    className="rounded border-slate-300 accent-sky-600 shrink-0"
                  />
                  <button
                    type="button"
                    onClick={() => setActivePath(file.path)}
                    className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {file.isBinary ? (
                        <ImageIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span
                        className={`font-mono truncate ${
                          isActive
                            ? 'font-semibold text-sky-700 dark:text-sky-300'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {file.path}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                      {file.category} · {formatBytes(file.size)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="lg:col-span-7 flex flex-col min-w-0">
          {activeFile ? (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/30">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeFile.path}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {activeFile.category}
                    <span aria-hidden="true"> · </span>
                    {formatBytes(activeFile.size)}
                    {!activeFile.isBinary && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{lines.length} lines</span>
                      </>
                    )}
                  </div>
                </div>

                {!activeFile.isBinary && activeFile.content && (
                  <button
                    type="button"
                    onClick={() => void handleCopyContent(activeFile)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                  >
                    {copiedPath === activeFile.path ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy File
                      </>
                    )}
                  </button>
                )}
              </div>

              {activeFile.isBinary ? (
                <div className="p-8 flex-1 flex flex-col items-center justify-center text-center bg-slate-50/40 dark:bg-slate-950/20">
                  {activeFile.path.startsWith('src/assets/') ? (
                    <img
                      src={`/${activeFile.path}`}
                      alt={activeFile.path}
                      referrerPolicy="no-referrer"
                      className="w-40 h-40 object-cover rounded-xl border border-slate-200 dark:border-slate-800"
                    />
                  ) : (
                    <ImageIcon className="w-10 h-10 text-slate-400" />
                  )}
                  <p className="mt-4 text-xs font-mono text-slate-600 dark:text-slate-400">
                    Binary asset · {formatBytes(activeFile.size)} · Included in pulse-iq-code.zip
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-auto max-h-[500px] bg-slate-950 text-slate-200 p-4 text-xs font-mono leading-relaxed">
                  <table className="w-full border-collapse">
                    <tbody>
                      {lines.map((line, idx) => (
                        <tr key={idx} className="hover:bg-slate-900/70">
                          <td className="pr-4 text-right select-none text-slate-600 tabular-nums w-10 align-top">
                            {idx + 1}
                          </td>
                          <td className="whitespace-pre text-slate-200">{line || ' '}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500">
              Select a file from the project tree to inspect its source code.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
