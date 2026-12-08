import type { CognitiveLoad, PulseReading, ReadinessStatus } from '../types/pulse';

export const INITIAL_READINGS: PulseReading[] = [
  {
    id: 'r-2026-12-07',
    date: '2026-12-07',
    hrvMs: 78,
    restingHr: 49,
    sleepHours: 7.9,
    remPct: 24,
    deepPct: 21,
    strain: 11.4,
    readinessPct: 89,
    cognitiveLoad: 'Low',
    status: 'Optimal',
    notes: 'Morning baseline steady after zone-2 aerobic session.',
  },
  {
    id: 'r-2026-12-06',
    date: '2026-12-06',
    hrvMs: 74,
    restingHr: 50,
    sleepHours: 7.6,
    remPct: 23,
    deepPct: 20,
    strain: 13.8,
    readinessPct: 85,
    cognitiveLoad: 'Moderate',
    status: 'Optimal',
    notes: 'Threshold intervals tolerated well; rapid HR recovery.',
  },
  {
    id: 'r-2026-12-05',
    date: '2026-12-05',
    hrvMs: 63,
    restingHr: 54,
    sleepHours: 6.5,
    remPct: 19,
    deepPct: 16,
    strain: 16.2,
    readinessPct: 68,
    cognitiveLoad: 'High',
    status: 'Balanced',
    notes: 'Late flight arrival reduced slow-wave sleep window.',
  },
  {
    id: 'r-2026-12-04',
    date: '2026-12-04',
    hrvMs: 56,
    restingHr: 57,
    sleepHours: 6.1,
    remPct: 17,
    deepPct: 14,
    strain: 17.4,
    readinessPct: 58,
    cognitiveLoad: 'High',
    status: 'Strained',
    notes: 'Elevated sympathetic tone following back-to-back lab sprints.',
  },
];

export function computeReadiness(params: {
  hrvMs: number;
  restingHr: number;
  sleepHours: number;
  strain: number;
  cognitiveLoad: CognitiveLoad;
}): { readinessPct: number; status: ReadinessStatus } {
  const hrvScore = Math.min(40, Math.max(8, ((params.hrvMs - 30) / 70) * 40));
  const rhrScore = Math.min(25, Math.max(5, ((72 - params.restingHr) / 28) * 25));
  const sleepScore = Math.min(25, Math.max(5, (params.sleepHours / 8.5) * 25));
  const strainPenalty = Math.max(0, (params.strain - 12) * 1.1);
  const loadPenalty = params.cognitiveLoad === 'High' ? 6 : params.cognitiveLoad === 'Moderate' ? 2 : 0;

  const raw = Math.round(hrvScore + rhrScore + sleepScore + 10 - strainPenalty - loadPenalty);
  const readinessPct = Math.min(99, Math.max(25, raw));

  let status: ReadinessStatus = 'Balanced';
  if (readinessPct >= 80) status = 'Optimal';
  else if (readinessPct < 65) status = 'Strained';

  return { readinessPct, status };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
