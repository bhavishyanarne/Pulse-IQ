import { useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  ClipboardList,
  Download,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Sun,
  X,
} from 'lucide-react';
import {
  createReadingApi,
  deleteReadingApi,
  downloadArchiveBlob,
  fetchReadings,
} from './api/pulseClient';
import CodeArchiveView from './components/CodeArchiveView';
import LedgerView from './components/LedgerView';
import LogReadingModal from './components/LogReadingModal';
import OverviewView from './components/OverviewView';
import WaveformLabView from './components/WaveformLabView';
import { INITIAL_READINGS } from './data/initialReadings';
import type { CreateReadingInput, NavSection, PulseReading } from './types/pulse';

const STORAGE_KEY_THEME = 'pulse_iq_theme_v1';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'waveform', label: 'Waveform Lab', icon: Activity },
  { id: 'ledger', label: 'Session Ledger', icon: ClipboardList },
  { id: 'code', label: 'Code & Zip Export', icon: Archive },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [readings, setReadings] = useState<PulseReading[]>(INITIAL_READINGS);
  const [loadingReadings, setLoadingReadings] = useState(true);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  useEffect(() => {
    let active = true;
    fetchReadings()
      .then((rows) => {
        if (active) {
          setReadings(rows);
        }
      })
      .catch(() => {
        // Keep fallback readings if backend is offline
      })
      .finally(() => {
        if (active) {
          setLoadingReadings(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAddReading = async (input: CreateReadingInput) => {
    const created = await createReadingApi(input);
    setReadings((prev) => [created, ...prev]);
  };

  const handleDeleteReading = async (id: string) => {
    await deleteReadingApi(id);
    setReadings((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDownloadFullZip = async () => {
    setDownloadingAll(true);
    try {
      const blob = await downloadArchiveBlob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'pulse-iq-code.zip';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setActiveSection('code');
    } finally {
      setDownloadingAll(false);
    }
  };

  const activeNavMeta = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const handleSelectNav = (id: NavSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      <aside className="hidden md:flex md:w-64 md:shrink-0 flex-col justify-between border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div>
          <div className="h-16 px-6 border-b border-slate-200 dark:border-slate-800 flex items-center">
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                handleSelectNav('overview');
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
            >
              Pulse IQ
            </a>
          </div>

          <nav aria-label="Primary workspace navigation" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/avatar_pulse_analyst_1796714390089.jpg"
              alt="Dr. Elena Vance"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-slate-200 dark:bg-slate-800"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                Dr. Elena Vance
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Physiology Lead
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <span>{isDark ? 'Light Appearance' : 'Dark Appearance'}</span>
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between z-10">
            <div>
              <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  Pulse IQ
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                <span>{isDark ? 'Light Appearance' : 'Dark Appearance'}</span>
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm whitespace-nowrap truncate">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">Pulse IQ</span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setLogModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Reading</span>
              <span className="sm:hidden">Log</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadFullZip()}
              disabled={downloadingAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingAll ? 'Packaging...' : 'Download Code (.zip)'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1360px] w-full mx-auto">
          {loadingReadings && activeSection === 'overview' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewView
                  readings={readings}
                  onNavigate={setActiveSection}
                  onOpenLogModal={() => setLogModalOpen(true)}
                />
              )}
              {activeSection === 'waveform' && <WaveformLabView />}
              {activeSection === 'ledger' && (
                <LedgerView
                  readings={readings}
                  onDelete={handleDeleteReading}
                  onOpenLogModal={() => setLogModalOpen(true)}
                />
              )}
              {activeSection === 'code' && <CodeArchiveView />}
            </>
          )}
        </main>
      </div>

      <LogReadingModal
        isOpen={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        onSave={handleAddReading}
      />
    </div>
  );
}
