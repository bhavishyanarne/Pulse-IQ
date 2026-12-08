import { getDatabase } from './connection.ts';

export type CognitiveLoadValue = 'Low' | 'Moderate' | 'High';
export type ReadinessStatusValue = 'Optimal' | 'Balanced' | 'Strained';

export interface StoredPulseReading {
  id: string;
  date: string;
  hrvMs: number;
  restingHr: number;
  sleepHours: number;
  remPct: number;
  deepPct: number;
  strain: number;
  readinessPct: number;
  cognitiveLoad: CognitiveLoadValue;
  status: ReadinessStatusValue;
  notes: string;
}

interface ReadingRow {
  id: string;
  recorded_date: string;
  hrv_ms: number;
  resting_hr: number;
  sleep_hours: number;
  rem_pct: number;
  deep_pct: number;
  strain: number;
  readiness_pct: number;
  cognitive_load: CognitiveLoadValue;
  status: ReadinessStatusValue;
  notes: string;
}

function mapRow(row: ReadingRow): StoredPulseReading {
  return {
    id: row.id,
    date: row.recorded_date,
    hrvMs: row.hrv_ms,
    restingHr: row.resting_hr,
    sleepHours: row.sleep_hours,
    remPct: row.rem_pct,
    deepPct: row.deep_pct,
    strain: row.strain,
    readinessPct: row.readiness_pct,
    cognitiveLoad: row.cognitive_load,
    status: row.status,
    notes: row.notes,
  };
}

export function countReadings(): number {
  const db = getDatabase();
  const row = db.prepare('SELECT COUNT(*) as total FROM pulse_readings').get() as { total: number };
  return Number(row?.total ?? 0);
}

export function findAllReadings(): StoredPulseReading[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT id, recorded_date, hrv_ms, resting_hr, sleep_hours, rem_pct, deep_pct,
              strain, readiness_pct, cognitive_load, status, notes
       FROM pulse_readings
       ORDER BY recorded_date DESC, created_at DESC`
    )
    .all() as unknown as ReadingRow[];
  return rows.map(mapRow);
}

export function insertReading(reading: StoredPulseReading): StoredPulseReading {
  const db = getDatabase();
  const stmt = db.prepare(
    `INSERT INTO pulse_readings (
       id, recorded_date, hrv_ms, resting_hr, sleep_hours, rem_pct, deep_pct,
       strain, readiness_pct, cognitive_load, status, notes
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  stmt.run(
    reading.id,
    reading.date,
    reading.hrvMs,
    reading.restingHr,
    reading.sleepHours,
    reading.remPct,
    reading.deepPct,
    reading.strain,
    reading.readinessPct,
    reading.cognitiveLoad,
    reading.status,
    reading.notes
  );

  return reading;
}

export function deleteReadingById(id: string): boolean {
  const db = getDatabase();
  const result = db.prepare('DELETE FROM pulse_readings WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}
