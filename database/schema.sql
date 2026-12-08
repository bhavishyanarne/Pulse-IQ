CREATE TABLE IF NOT EXISTS pulse_readings (
  id TEXT PRIMARY KEY,
  recorded_date TEXT NOT NULL,
  hrv_ms INTEGER NOT NULL,
  resting_hr INTEGER NOT NULL,
  sleep_hours REAL NOT NULL,
  rem_pct INTEGER NOT NULL,
  deep_pct INTEGER NOT NULL,
  strain REAL NOT NULL,
  readiness_pct INTEGER NOT NULL,
  cognitive_load TEXT NOT NULL CHECK (cognitive_load IN ('Low', 'Moderate', 'High')),
  status TEXT NOT NULL CHECK (status IN ('Optimal', 'Balanced', 'Strained')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pulse_readings_date
  ON pulse_readings (recorded_date DESC);
