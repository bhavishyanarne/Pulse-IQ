import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { computeReadiness } from '../data/initialReadings';
import type { CognitiveLoad, CreateReadingInput } from '../types/pulse';

interface LogReadingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: CreateReadingInput) => Promise<void>;
}

export default function LogReadingModal({ isOpen, onClose, onSave }: LogReadingModalProps) {
  const [date, setDate] = useState('2026-12-08');
  const [hrvMs, setHrvMs] = useState(72);
  const [restingHr, setRestingHr] = useState(51);
  const [sleepHours, setSleepHours] = useState(7.5);
  const [remPct, setRemPct] = useState(23);
  const [deepPct, setDeepPct] = useState(20);
  const [strain, setStrain] = useState(11.5);
  const [cognitiveLoad, setCognitiveLoad] = useState<CognitiveLoad>('Moderate');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const preview = computeReadiness({
    hrvMs,
    restingHr,
    sleepHours,
    strain,
    cognitiveLoad,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      await onSave({
        date,
        hrvMs,
        restingHr,
        sleepHours,
        remPct,
        deepPct,
        strain,
        cognitiveLoad,
        notes: notes.trim() || 'Manual biometric check-in recorded.',
      });
      setNotes('');
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save biometric reading.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-reading-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 id="log-reading-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Log Biometric Check-In
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Calculated Readiness: {preview.readinessPct}% · {preview.status}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          {saveError && (
            <div className="px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
              {saveError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reading-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Date
              </label>
              <input
                id="reading-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="reading-load" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Cognitive Load
              </label>
              <select
                id="reading-load"
                value={cognitiveLoad}
                onChange={(e) => setCognitiveLoad(e.target.value as CognitiveLoad)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              >
                <option value="Low">Low</option>
                <option value="Moderate">Moderate</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="reading-hrv" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                HRV (ms)
              </label>
              <input
                id="reading-hrv"
                type="number"
                min={10}
                max={250}
                required
                value={hrvMs}
                onChange={(e) => setHrvMs(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="reading-rhr" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Resting HR (bpm)
              </label>
              <input
                id="reading-rhr"
                type="number"
                min={30}
                max={160}
                required
                value={restingHr}
                onChange={(e) => setRestingHr(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="reading-sleep" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Sleep (hrs)
              </label>
              <input
                id="reading-sleep"
                type="number"
                step="0.1"
                min={0.5}
                max={18}
                required
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="reading-rem" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                REM (%)
              </label>
              <input
                id="reading-rem"
                type="number"
                min={0}
                max={60}
                required
                value={remPct}
                onChange={(e) => setRemPct(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="reading-deep" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Deep (%)
              </label>
              <input
                id="reading-deep"
                type="number"
                min={0}
                max={60}
                required
                value={deepPct}
                onChange={(e) => setDeepPct(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="reading-strain" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Strain (0–21)
              </label>
              <input
                id="reading-strain"
                type="number"
                step="0.1"
                min={0}
                max={21}
                required
                value={strain}
                onChange={(e) => setStrain(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reading-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Session Notes
            </label>
            <textarea
              id="reading-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Training load, sleep quality, or recovery context..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-medium transition-colors"
            >
              {saving ? 'Saving...' : 'Save Check-In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
