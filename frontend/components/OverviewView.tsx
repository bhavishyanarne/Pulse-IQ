import { useMemo, useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import type { NavSection, PulseReading } from '../types/pulse';

interface OverviewViewProps {
  readings: PulseReading[];
  onNavigate: (section: NavSection) => void;
  onOpenLogModal: () => void;
}

type RangeFilter = '7d' | '14d' | 'all';

function statusTextClass(status: PulseReading['status']): string {
  switch (status) {
    case 'Optimal':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'Balanced':
      return 'text-amber-700 dark:text-amber-400';
    case 'Strained':
      return 'text-rose-700 dark:text-rose-400';
  }
}

export default function OverviewView({
  readings,
  onNavigate,
  onOpenLogModal,
}: OverviewViewProps) {
  const [range, setRange] = useState<RangeFilter>('14d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sortedDesc = useMemo(
    () => [...readings].sort((a, b) => b.date.localeCompare(a.date)),
    [readings]
  );

  const chartSeries = useMemo(() => {
    const asc = [...sortedDesc].reverse();
    if (range === '7d') return asc.slice(-7);
    if (range === '14d') return asc.slice(-14);
    return asc;
  }, [sortedDesc, range]);

  const latest = sortedDesc[0];

  const baselines = useMemo(() => {
    if (sortedDesc.length === 0) {
      return { avgHrv: 0, avgRhr: 0, avgSleep: 0, avgReadiness: 0 };
    }
    const sum = sortedDesc.reduce(
      (acc, r) => ({
        hrv: acc.hrv + r.hrvMs,
        rhr: acc.rhr + r.restingHr,
        sleep: acc.sleep + r.sleepHours,
        readiness: acc.readiness + r.readinessPct,
      }),
      { hrv: 0, rhr: 0, sleep: 0, readiness: 0 }
    );
    const n = sortedDesc.length;
    return {
      avgHrv: sum.hrv / n,
      avgRhr: sum.rhr / n,
      avgSleep: sum.sleep / n,
      avgReadiness: sum.readiness / n,
    };
  }, [sortedDesc]);

  if (!latest) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          No telemetry readings recorded
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Log your first resting heart rate, HRV, and sleep session to unlock readiness trends and recovery baselines.
        </p>
        <button
          type="button"
          onClick={onOpenLogModal}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Log First Entry
        </button>
      </div>
    );
  }

  const hrvDelta = latest.hrvMs - baselines.avgHrv;
  const rhrDelta = latest.restingHr - baselines.avgRhr;

  const svgWidth = 760;
  const svgHeight = 260;
  const padLeft = 42;
  const padRight = 42;
  const padTop = 20;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const hrvValues = chartSeries.map((d) => d.hrvMs);
  const rhrValues = chartSeries.map((d) => d.restingHr);
  const minHrv = Math.max(20, Math.min(...hrvValues) - 8);
  const maxHrv = Math.max(minHrv + 20, Math.max(...hrvValues) + 8);
  const minRhr = Math.max(35, Math.min(...rhrValues) - 5);
  const maxRhr = Math.max(minRhr + 12, Math.max(...rhrValues) + 5);

  const getX = (i: number) =>
    chartSeries.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (i / (chartSeries.length - 1)) * plotW;

  const getHrvY = (val: number) =>
    padTop + plotH - ((val - minHrv) / (maxHrv - minHrv)) * plotH;

  const getRhrY = (val: number) =>
    padTop + plotH - ((val - minRhr) / (maxRhr - minRhr)) * plotH;

  const hrvPath = chartSeries
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getHrvY(d.hrvMs).toFixed(1)}`)
    .join(' ');

  const hrvAreaPath =
    chartSeries.length > 1
      ? `${hrvPath} L ${getX(chartSeries.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const rhrPath = chartSeries
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getRhrY(d.restingHr).toFixed(1)}`)
    .join(' ');

  const baselineY = getHrvY(baselines.avgHrv);
  const activePoint = hoveredIdx !== null ? chartSeries[hoveredIdx] : chartSeries[chartSeries.length - 1];

  const sleepTotalHours = Math.floor(latest.sleepHours);
  const sleepTotalMins = Math.round((latest.sleepHours - sleepTotalHours) * 60);
  const lightPct = Math.max(0, 100 - latest.remPct - latest.deepPct);

  return (
    <div className="space-y-6">
      <section aria-label="Latest biometric summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            HRV (RMSSD)
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums">
              {latest.hrvMs} ms
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span className={hrvDelta >= 0 ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-amber-700 dark:text-amber-400 font-medium'}>
              {hrvDelta >= 0 ? `+${hrvDelta.toFixed(1)}` : hrvDelta.toFixed(1)} ms
            </span>
            <span aria-hidden="true"> · </span>
            <span>vs {baselines.avgHrv.toFixed(0)} ms baseline</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Resting Heart Rate
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums">
              {latest.restingHr} bpm
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span className={rhrDelta <= 0 ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-amber-700 dark:text-amber-400 font-medium'}>
              {rhrDelta > 0 ? `+${rhrDelta.toFixed(1)}` : rhrDelta.toFixed(1)} bpm
            </span>
            <span aria-hidden="true"> · </span>
            <span>vs {baselines.avgRhr.toFixed(0)} bpm baseline</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Recovery Readiness
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums">
              {latest.readinessPct}%
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span className={`font-medium ${statusTextClass(latest.status)}`}>
              {latest.status}
            </span>
            <span aria-hidden="true"> · </span>
            <span>Strain {latest.strain.toFixed(1)} / 21</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sleep Duration
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums">
              {sleepTotalHours}h {String(sleepTotalMins).padStart(2, '0')}m
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span>{latest.remPct}% REM</span>
            <span aria-hidden="true"> · </span>
            <span>{latest.deepPct}% Deep</span>
            <span aria-hidden="true"> · </span>
            <span>{latest.date}</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Autonomic Trend: HRV & Resting Heart Rate
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {activePoint.date}
                <span aria-hidden="true"> · </span>
                HRV {activePoint.hrvMs} ms
                <span aria-hidden="true"> · </span>
                RHR {activePoint.restingHr} bpm
                <span aria-hidden="true"> · </span>
                Readiness {activePoint.readinessPct}% ({activePoint.status})
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start sm:self-auto">
              {(['7d', '14d', 'all'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    range === key
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {key === '7d' ? '7 Days' : key === '14d' ? '14 Days' : 'All'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-64 select-none"
              role="img"
              aria-label="HRV and Resting Heart Rate trend chart"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="hrvFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284C7" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#0284C7" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padTop + t * plotH;
                const hrvLabel = Math.round(maxHrv - t * (maxHrv - minHrv));
                const rhrLabel = Math.round(maxRhr - t * (maxRhr - minRhr));
                return (
                  <g key={t}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {hrvLabel}
                    </text>
                    <text
                      x={svgWidth - padRight + 8}
                      y={y + 4}
                      textAnchor="start"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {rhrLabel}
                    </text>
                  </g>
                );
              })}

              <line
                x1={padLeft}
                y1={baselineY}
                x2={svgWidth - padRight}
                y2={baselineY}
                stroke="#0284C7"
                strokeOpacity="0.4"
                strokeDasharray="4 4"
                strokeWidth="1"
              />

              {hrvAreaPath && <path d={hrvAreaPath} fill="url(#hrvFill)" />}
              <path
                d={hrvPath}
                fill="none"
                stroke="#0284C7"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={rhrPath}
                fill="none"
                stroke="#D97706"
                strokeWidth="2"
                strokeDasharray="5 3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {chartSeries.map((point, idx) => {
                const cx = getX(idx);
                const cyHrv = getHrvY(point.hrvMs);
                const cyRhr = getRhrY(point.restingHr);
                const isHovered = hoveredIdx === idx;
                const showTick =
                  chartSeries.length <= 8 ||
                  idx === 0 ||
                  idx === chartSeries.length - 1 ||
                  idx % 3 === 0;

                return (
                  <g key={point.id}>
                    {isHovered && (
                      <line
                        x1={cx}
                        y1={padTop}
                        x2={cx}
                        y2={padTop + plotH}
                        stroke="currentColor"
                        className="text-slate-300 dark:text-slate-700"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cyHrv}
                      r={isHovered ? 5 : 3}
                      className="fill-sky-600 dark:fill-sky-400 stroke-white dark:stroke-slate-900"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={cx}
                      cy={cyRhr}
                      r={isHovered ? 4.5 : 2.5}
                      className="fill-amber-600 dark:fill-amber-400 stroke-white dark:stroke-slate-900"
                      strokeWidth="1.5"
                    />
                    {showTick && (
                      <text
                        x={cx}
                        y={svgHeight - 10}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                      >
                        {point.date.slice(5)}
                      </text>
                    )}
                    <rect
                      x={cx - Math.max(10, plotW / Math.max(chartSeries.length * 2, 2))}
                      y={padTop}
                      width={Math.max(20, plotW / Math.max(chartSeries.length, 1))}
                      height={plotH}
                      fill="transparent"
                      className="cursor-crosshair"
                      onMouseEnter={() => setHoveredIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-5">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 bg-sky-600 inline-block" aria-hidden="true" />
                HRV RMSSD (ms, left axis)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 inline-block" aria-hidden="true" />
                Resting HR (bpm, right axis)
              </span>
            </div>
            <span className="font-mono tabular-nums">
              Mean HRV: {baselines.avgHrv.toFixed(1)} ms
            </span>
          </div>
        </section>

        <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Sleep & Autonomic Balance
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Latest stage distribution and recovery capacity
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300">REM Sleep</span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {latest.remPct}% · {((latest.sleepHours * latest.remPct) / 100).toFixed(1)} hrs
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-600 dark:bg-sky-500 rounded-full"
                    style={{ width: `${latest.remPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Deep Slow-Wave</span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {latest.deepPct}% · {((latest.sleepHours * latest.deepPct) / 100).toFixed(1)} hrs
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full"
                    style={{ width: `${latest.deepPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Light Sleep</span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {lightPct}% · {((latest.sleepHours * lightPct) / 100).toFixed(1)} hrs
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-slate-400 dark:bg-slate-500 rounded-full"
                    style={{ width: `${lightPct}%` }}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Cardiovascular Strain</span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {latest.strain.toFixed(1)} / 21.0
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{ width: `${Math.min(100, (latest.strain / 21) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Cognitive Load: <span className="font-medium text-slate-900 dark:text-slate-100">{latest.cognitiveLoad}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('waveform')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 whitespace-nowrap"
            >
              Inspect Waveform
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Biometric Check-Ins
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Persisted in SQLite database across sessions
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ledger')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 whitespace-nowrap shrink-0"
          >
            Full Ledger ({readings.length})
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-950/40">
                <th className="py-2.5 px-6">Date</th>
                <th className="py-2.5 px-4 text-right">HRV (ms)</th>
                <th className="py-2.5 px-4 text-right">RHR (bpm)</th>
                <th className="py-2.5 px-4 text-right">Sleep</th>
                <th className="py-2.5 px-4 text-right">Readiness</th>
                <th className="py-2.5 px-4">State</th>
                <th className="py-2.5 px-6">Session Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {sortedDesc.slice(0, 5).map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="py-3 px-6 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                    {row.date}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {row.hrvMs} ms
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {row.restingHr} bpm
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {row.sleepHours.toFixed(1)} hrs
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {row.readinessPct}%
                  </td>
                  <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${statusTextClass(row.status)}`}>
                    {row.status}
                  </td>
                  <td className="py-3 px-6 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                    {row.notes || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
