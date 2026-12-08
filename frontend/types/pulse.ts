export type ReadinessStatus = 'Optimal' | 'Balanced' | 'Strained';

export type CognitiveLoad = 'Low' | 'Moderate' | 'High';

export type NavSection = 'overview' | 'waveform' | 'ledger' | 'code';

export interface PulseReading {
  id: string;
  date: string;
  hrvMs: number;
  restingHr: number;
  sleepHours: number;
  remPct: number;
  deepPct: number;
  strain: number;
  readinessPct: number;
  cognitiveLoad: CognitiveLoad;
  status: ReadinessStatus;
  notes: string;
}

export interface CreateReadingInput {
  date: string;
  hrvMs: number;
  restingHr: number;
  sleepHours: number;
  remPct: number;
  deepPct: number;
  strain: number;
  cognitiveLoad: CognitiveLoad;
  notes: string;
}

export interface SourceFileEntry {
  path: string;
  size: number;
  category: string;
  isBinary: boolean;
  content?: string;
}

export interface SourceTreeResponse {
  projectName: string;
  totalFiles: number;
  totalBytes: number;
  files: SourceFileEntry[];
}
